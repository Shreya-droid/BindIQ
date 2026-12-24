# Evidence Gaps and Validation Report — TF Data Explorer v1.1.0 (Phase 1)

## 1. Remaining Evidence Gaps (`NR` / `Unverified` Items)
1. **BPNet Total Parameter Count (`NR`):** `BP-net.pdf` and `bp net supplementary.pdf` report layer channels (`64`) and kernel widths (`25`, `3`) but do not state a single total parameter count. Could be derived from exact Keras model summary if needed in Phase 3, or retained as `NR`.
2. **BERT-TFBS & TFBS-Finder Exact Downstream CNN Kernel/Channel Counts (`NR` in PDF text):** Both papers describe the CNN/CBAM/MCBAM/MSCA block topology in text and figures, but exact filter counts and kernel sizes are in their Python model definitions (`ZX1998-12/BERT-TFBS` and `NimishaGhosh/TFBS-Finder`) or figure labels.
3. **Original DNABERT (2021) Local PDF Mislabeling:** `~/Downloads/IITR INTERN/DNABERT PAPER.pdf` is actually the **2026 *Scientific Reports* published version of TFBS-Finder** (`10.1038/s41598-026-37483-1`), not Ji et al. (2021) `10.1093/bioinformatics/btab083`. DNABERT specs were verified from `HF DNA_bert_6 config.json`, `jerryji1993/DNABERT` README, and `dnabert2.pdf` Tables 3–4; original 2021 ChIP-seq fine-tuning split details remain `Unverified` locally without the Ji et al. 2021 PDF.
4. **TransBind Downstream Head Parameter Count (`NR`) & Protein-Level DBP Summary (`Incomplete`):** `transBIND.pdf` specifies `3` Inception V2 blocks + `128 -> 32` dense layers (ProtT5-XL-UniRef50 frozen), without a single downstream parameter total; `TRANSBIND SUPPLEMENTARY DATATABLE.xlsx` (`Figure 2a/2b/3a`) can be parsed in Phase 3 if per-figure values are desired.
5. **Virtual ChIP-seq Bitbucket Repository (`404`):** `https://bitbucket.org/hoffmanlab/virchip` (linked on `hoffmanlab.org/proj/virchip/`) returns `404`. Use the live project page (`https://www.hoffmanlab.org/proj/virchip/`) and official Zenodo v1.0.0 software archive (`https://zenodo.org/records/1066928`).

## 2. File Integrity & Safety Validation
- All 7 deliverables in `TF_Data_Explorer_v1.1_Evidence/` generated and validated (valid JSON/CSV).
- `frontend/` and `backend/` Git trees, `tf_explorer.db`, `v1.0.0-frontend`, and `v1.0.0-backend` remain completely untouched.
