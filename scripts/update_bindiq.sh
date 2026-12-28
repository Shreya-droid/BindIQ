#!/usr/bin/env bash
set -euo pipefail

# BindIQ One-Command Update & Verification Workflow
# Safely syncs verified updates from TF-data-Explorer -> BindIQ without touching
# TF-data-Explorer, silently overwriting collaborators' work, or auto-pushing.
#
# Modes:
#   ./scripts/update_bindiq.sh             # Dry-run: fetch, conflict check, preview diff
#   ./scripts/update_bindiq.sh --apply     # Sync files + WAL-safe DB, run all tests & scans (no commit/push)
#   ./scripts/update_bindiq.sh --publish   # Apply (or resume --apply), verify, prompt to commit & push

BINDIQ_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEFAULT_UPSTREAM="$(cd "$BINDIQ_DIR/../TF-data-Explorer" 2>/dev/null && pwd || true)"
UPSTREAM_DIR="${UPSTREAM_DIR:-$DEFAULT_UPSTREAM}"
APPLY_MARKER="$BINDIQ_DIR/.git/BINDIQ_APPLY_PENDING"

MODE="dry-run"
case "${1:-}" in
  ""|"--dry-run") MODE="dry-run" ;;
  "--apply") MODE="apply" ;;
  "--publish") MODE="publish" ;;
  *)
    echo "Usage: $0 [--dry-run | --apply | --publish]" >&2
    exit 1
    ;;
esac

if [[ -z "$UPSTREAM_DIR" || ! -d "$UPSTREAM_DIR/backend" || ! -d "$UPSTREAM_DIR/frontend" ]]; then
  echo "ERROR: Upstream directory not found. Set UPSTREAM_DIR=/path/to/TF-data-Explorer." >&2
  exit 1
fi

PYTHON_BIN="$UPSTREAM_DIR/backend/.venv/bin/python"
if [[ ! -x "$PYTHON_BIN" ]]; then
  PYTHON_BIN="$(command -v python3)"
fi

LOCAL_EMAIL="$(git -C "$BINDIQ_DIR" config user.email || echo "")"
RESUME_APPLIED=false
if [[ "$MODE" == "publish" && -f "$APPLY_MARKER" ]]; then
  RESUME_APPLIED=true
fi

echo "=== 1. FETCH & COLLABORATOR CHANGE CHECK ==="
if [[ -n "$(git -C "$BINDIQ_DIR" status --porcelain)" ]]; then
  if [[ "$MODE" == "dry-run" ]]; then
    echo "NOTE: BindIQ working tree has local uncommitted changes (allowed in dry-run, blocked in --apply):"
    git -C "$BINDIQ_DIR" status --short
  elif [[ "$RESUME_APPLIED" == true ]]; then
    echo "Resuming previously verified --apply changes for --publish..."
  else
    echo "ERROR: BindIQ working tree has uncommitted changes. Commit or stash before syncing." >&2
    git -C "$BINDIQ_DIR" status --short >&2
    exit 1
  fi
fi

env -u http_proxy -u https_proxy -u HTTP_PROXY -u HTTPS_PROXY -u ALL_PROXY -u all_proxy \
  git -C "$BINDIQ_DIR" fetch origin main

BEHIND_CNT="$(git -C "$BINDIQ_DIR" rev-list --count HEAD..origin/main)"
COLLAB_REMOTE_FILES=""
if [[ "$BEHIND_CNT" -gt 0 ]]; then
  echo "WARNING: origin/main has $BEHIND_CNT new collaborator commit(s):"
  git -C "$BINDIQ_DIR" log --oneline HEAD..origin/main
  COLLAB_REMOTE_FILES="$(git -C "$BINDIQ_DIR" diff --name-only HEAD..origin/main)"
else
  echo "Up to date with origin/main (0 collaborator commits ahead)."
fi

RSYNC_EXCLUDES=(
  --exclude '.git/'
  --exclude '/README.md'
  --exclude '.gitignore'
  --exclude 'node_modules/'
  --exclude '.next/'
  --exclude '.venv/'
  --exclude '__pycache__/'
  --exclude '.pytest_cache/'
  --exclude 'backups/'
  --exclude '*.db-wal'
  --exclude '*.db-shm'
  --exclude '*.db-journal'
  --exclude 'backend/data/tf_explorer.db'
  --exclude 'backend/scripts/scientific_extraction/'
  --exclude 'scripts/scientific_extraction/intermediate_evidence/'
  --exclude 'tsconfig.tsbuildinfo'
  --exclude '.DS_Store'
  --exclude '.env'
  --exclude '.env.local'
  --exclude '.env.*.local'
  --exclude 'scripts/sync_from_upstream.sh'
  --exclude 'scripts/update_bindiq.sh'
  --exclude '--screenshots-dir/'
  --exclude 'SCIENTIFIC_AUDIT_MATRIX_v1.csv'
  --exclude 'SCIENTIFIC_AUDIT_MATRIX_v2.csv'
  --exclude 'SCIENTIFIC_AUDIT_MATRIX_v3.csv'
)

if [[ "$RESUME_APPLIED" == false ]]; then
  echo "=== 2. PROPOSED UPSTREAM CHANGES & CONFLICT CHECK ==="
  DRY_OUT="$(rsync -rlpD --checksum --itemize-changes --dry-run "${RSYNC_EXCLUDES[@]}" "$UPSTREAM_DIR/" "$BINDIQ_DIR/")"
  if [[ -z "$DRY_OUT" ]]; then
    echo "No file differences detected between $UPSTREAM_DIR and $BINDIQ_DIR."
  else
    echo "$DRY_OUT"
  fi

  # Check 2a: Unpulled collaborator commits on origin/main vs proposed rsync changes
  if [[ "$BEHIND_CNT" -gt 0 && -n "$DRY_OUT" ]]; then
    CONFLICTS=""
    while IFS= read -r cf; do
      [[ -z "$cf" ]] && continue
      if echo "$DRY_OUT" | grep -qF "$cf"; then
        CONFLICTS+="$cf"$'\n'
      fi
    done <<< "$COLLAB_REMOTE_FILES"
    if [[ -n "$CONFLICTS" ]]; then
      echo "ERROR: Potential conflict with unpulled collaborator-modified files on origin/main:" >&2
      echo "$CONFLICTS" >&2
      echo "Run 'git -C $BINDIQ_DIR pull --rebase origin main' and resolve conflicts manually first." >&2
      exit 1
    fi
  fi

  # Check 2b: Previously merged collaborator-owned files in BindIQ history vs proposed rsync overwrites
  if [[ -n "$DRY_OUT" && -n "$LOCAL_EMAIL" ]]; then
    MERGED_COLLAB_CONFLICTS=""
    ITEM_RE='^[<>c]f'
    while IFS= read -r line; do
      # Only inspect regular file updates (rsync itemize starts with >f or <f or cf)
      [[ "$line" =~ $ITEM_RE ]] || continue
      rel_path="${line#* }"
      if git -C "$BINDIQ_DIR" ls-files --error-unmatch "$rel_path" >/dev/null 2>&1; then
        last_email="$(git -C "$BINDIQ_DIR" log -1 --format='%ae' -- "$rel_path" 2>/dev/null || echo "")"
        if [[ -n "$last_email" && "$last_email" != "$LOCAL_EMAIL" ]]; then
          MERGED_COLLAB_CONFLICTS+="$rel_path (last edited by $last_email)"$'\n'
        fi
      fi
    done <<< "$DRY_OUT"
    if [[ -n "$MERGED_COLLAB_CONFLICTS" ]]; then
      echo "ERROR: Refusing to overwrite previously merged collaborator-modified file(s):" >&2
      echo "$MERGED_COLLAB_CONFLICTS" >&2
      echo "Merge those collaborator changes into $UPSTREAM_DIR or resolve manually before syncing." >&2
      exit 1
    fi
  fi

  if [[ "$MODE" == "dry-run" ]]; then
    echo "=== DRY-RUN COMPLETE ==="
    echo "No files modified, committed, or pushed. Run '$0 --apply' to sync & verify locally."
    exit 0
  fi

  if [[ "$BEHIND_CNT" -gt 0 ]]; then
    echo "Pulling non-conflicting collaborator commits (git pull --ff-only origin main)..."
    env -u http_proxy -u https_proxy -u HTTP_PROXY -u HTTPS_PROXY -u ALL_PROXY -u all_proxy \
      git -C "$BINDIQ_DIR" pull --ff-only origin main
  fi

  echo "=== 3. APPLYING SYNC & WAL-SAFE SQLITE SNAPSHOT ==="
  rsync -rlpD --checksum --itemize-changes "${RSYNC_EXCLUDES[@]}" "$UPSTREAM_DIR/" "$BINDIQ_DIR/"
  "$PYTHON_BIN" -c "
import sqlite3
src = sqlite3.connect('$UPSTREAM_DIR/backend/data/tf_explorer.db')
dst = sqlite3.connect('$BINDIQ_DIR/backend/data/tf_explorer.db')
src.backup(dst)
dst.close()
src.close()
"
  touch "$APPLY_MARKER"
fi

echo "=== 4. DATABASE INTEGRITY, REPRODUCIBILITY & BACKEND TESTS ==="
(
  cd "$BINDIQ_DIR/backend"
  "$PYTHON_BIN" -c "
import os, sqlite3, tempfile
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.database import Base
from app.migrations import run_migrations
from app.seed.seed_data import seed_database

c_live = sqlite3.connect('$BINDIQ_DIR/backend/data/tf_explorer.db')
assert c_live.execute('PRAGMA integrity_check').fetchone()[0] == 'ok'
assert c_live.execute('PRAGMA foreign_key_check').fetchall() == []

tmp_db = tempfile.NamedTemporaryFile(suffix='.db', delete=False).name
eng = create_engine(f'sqlite:///{tmp_db}', connect_args={'check_same_thread': False})
Base.metadata.create_all(bind=eng)
run_migrations(eng)
Session = sessionmaker(bind=eng)
with Session() as db:
    seed_database(db)
c_reg = sqlite3.connect(tmp_db)
for t in ['papers','computational_models','transcription_factors','datasets','model_architecture_specs','model_evaluations','model_tf_association','model_dataset_association','model_paper_association']:
    assert c_reg.execute(f'SELECT COUNT(*) FROM {t}').fetchone()[0] == c_live.execute(f'SELECT COUNT(*) FROM {t}').fetchone()[0], f'Mismatch in {t}'
c_reg.close(); c_live.close(); os.remove(tmp_db)
print('DB integrity + from-scratch regeneration: PASS')
"
  "$PYTHON_BIN" -m pytest -q
)

echo "=== 5. FRONTEND VALIDATION & BUILD ==="
(
  cd "$BINDIQ_DIR/frontend"
  npx tsc --noEmit
  npm run lint
  npm run build -- --webpack
)

echo "=== 6. SENSITIVE FILE & CREDENTIAL SCAN ==="
SENSITIVE="$(find "$BINDIQ_DIR" -maxdepth 4 -not -path '*/.git*' -not -path '*/node_modules*' -not -path '*/.next*' \( -name '.env*' ! -name '.env.example' -o -name '*.pem' -o -name '*.key' -o -name '*.db-wal' -o -name '*.db-shm' \))"
if [[ -n "$SENSITIVE" ]]; then
  echo "ERROR: Sensitive/temporary files detected:" >&2
  echo "$SENSITIVE" >&2
  exit 1
fi
if grep -rn -E "(ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,})" "$BINDIQ_DIR" --exclude-dir=.git --exclude-dir=node_modules --exclude-dir=.next --exclude-dir=__pycache__ --exclude-dir=.pytest_cache >/dev/null 2>&1; then
  echo "ERROR: Potential credential pattern detected!" >&2
  exit 1
fi
echo "Sensitive file & credential scan: PASS"

echo "=== 7. SUMMARY OF CHANGES IN BINdiQ ==="
git -C "$BINDIQ_DIR" status --short
git -C "$BINDIQ_DIR" diff --stat

if [[ "$MODE" == "apply" ]]; then
  echo "Apply & verification complete. Review changes above, then run '$0 --publish' when ready to approve commit & push."
  exit 0
fi

if [[ -z "$(git -C "$BINDIQ_DIR" status --porcelain)" ]]; then
  rm -f "$APPLY_MARKER"
  echo "Nothing to commit."
  exit 0
fi

read -r -p "Approve commit & push to Shreya-droid/BindIQ (main)? [y/N]: " CONFIRM
if [[ ! "$CONFIRM" =~ ^[Yy]$ ]]; then
  echo "Aborted by user. Local changes remain in $BINDIQ_DIR."
  exit 0
fi

read -r -p "Commit message: " COMMIT_MSG
COMMIT_MSG="${COMMIT_MSG:-Sync verified updates from TF-data-Explorer}"
git -C "$BINDIQ_DIR" add -A
git -C "$BINDIQ_DIR" commit -m "$COMMIT_MSG"
rm -f "$APPLY_MARKER"
env -u http_proxy -u https_proxy -u HTTP_PROXY -u HTTPS_PROXY -u ALL_PROXY -u all_proxy \
  git -C "$BINDIQ_DIR" push origin main

LOCAL_SHA="$(git -C "$BINDIQ_DIR" rev-parse HEAD)"
REMOTE_SHA="$(env -u http_proxy -u https_proxy -u HTTP_PROXY -u HTTPS_PROXY -u ALL_PROXY -u all_proxy git -C "$BINDIQ_DIR" ls-remote origin main | awk '{print $1}')"
if [[ "$LOCAL_SHA" != "$REMOTE_SHA" ]]; then
  echo "ERROR: Remote verification mismatch! local=$LOCAL_SHA remote=$REMOTE_SHA" >&2
  exit 1
fi
echo "=== PUSH VERIFIED: $LOCAL_SHA ==="
