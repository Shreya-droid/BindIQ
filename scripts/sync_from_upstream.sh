#!/usr/bin/env bash
set -euo pipefail

# Safely sync verified code, evidence, and WAL-safe SQLite snapshot from a
# sibling TF-data-Explorer workspace into BindIQ without overwriting
# collaborators' changes, BindIQ-specific files (.git, README.md, .gitignore),
# or triggering Git pushes/deployments.
#
# Usage:
#   ./scripts/sync_from_upstream.sh            # Dry-run preview (default)
#   ./scripts/sync_from_upstream.sh --apply    # Apply changes locally (requires clean Git tree)

BINDIQ_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEFAULT_UPSTREAM="$(cd "$BINDIQ_DIR/../TF-data-Explorer" 2>/dev/null && pwd || true)"
UPSTREAM_DIR="${UPSTREAM_DIR:-$DEFAULT_UPSTREAM}"
APPLY=false

if [[ "${1:-}" == "--apply" ]]; then
  APPLY=true
fi

if [[ -z "$UPSTREAM_DIR" || ! -d "$UPSTREAM_DIR/backend" || ! -d "$UPSTREAM_DIR/frontend" ]]; then
  echo "ERROR: Upstream directory not found. Set UPSTREAM_DIR=/path/to/TF-data-Explorer." >&2
  exit 1
fi

if [[ "$APPLY" == true && -d "$BINDIQ_DIR/.git" ]]; then
  if [[ -n "$(git -C "$BINDIQ_DIR" status --porcelain)" ]]; then
    echo "ERROR: BindIQ working tree has uncommitted changes. Commit or stash collaborator/local work before --apply." >&2
    exit 1
  fi
  if git -C "$BINDIQ_DIR" rev-parse --verify origin/main >/dev/null 2>&1; then
    LOCAL_HEAD="$(git -C "$BINDIQ_DIR" rev-parse HEAD)"
    REMOTE_HEAD="$(git -C "$BINDIQ_DIR" rev-parse origin/main)"
    if [[ "$LOCAL_HEAD" != "$REMOTE_HEAD" ]] && ! git -C "$BINDIQ_DIR" merge-base --is-ancestor "$REMOTE_HEAD" "$LOCAL_HEAD"; then
      echo "ERROR: Local main is behind origin/main. Pull/rebase collaborators' commits before --apply." >&2
      exit 1
    fi
  fi
fi

RSYNC_FLAGS=(-av --itemize-changes)
if [[ "$APPLY" == false ]]; then
  RSYNC_FLAGS+=(--dry-run)
  echo "[DRY-RUN] Previewing changes from $UPSTREAM_DIR -> $BINDIQ_DIR"
else
  echo "[APPLY] Syncing changes from $UPSTREAM_DIR -> $BINDIQ_DIR"
fi

rsync "${RSYNC_FLAGS[@]}" \
  --exclude '.git/' \
  --exclude 'README.md' \
  --exclude '.gitignore' \
  --exclude 'node_modules/' \
  --exclude '.next/' \
  --exclude '.venv/' \
  --exclude '__pycache__/' \
  --exclude '.pytest_cache/' \
  --exclude 'backups/' \
  --exclude '*.db-wal' \
  --exclude '*.db-shm' \
  --exclude '*.db-journal' \
  --exclude 'backend/data/tf_explorer.db' \
  --exclude 'tsconfig.tsbuildinfo' \
  --exclude '.DS_Store' \
  --exclude '.env' \
  --exclude '.env.local' \
  --exclude '.env.*.local' \
  --exclude 'scripts/sync_from_upstream.sh' \
  "$UPSTREAM_DIR/" "$BINDIQ_DIR/"

if [[ "$APPLY" == true ]]; then
  "$UPSTREAM_DIR/backend/.venv/bin/python" -c "
import sqlite3
src = sqlite3.connect('$UPSTREAM_DIR/backend/data/tf_explorer.db')
dst = sqlite3.connect('$BINDIQ_DIR/backend/data/tf_explorer.db')
src.backup(dst)
dst.close()
src.close()
print('WAL-safe SQLite snapshot synced to $BINDIQ_DIR/backend/data/tf_explorer.db')
"
  echo "Done. Review 'git status' and 'git diff' in $BINDIQ_DIR before committing."
else
  echo "[DRY-RUN] Re-run with --apply to apply file changes and WAL-safe DB snapshot."
fi
