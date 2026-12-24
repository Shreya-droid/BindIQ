# Scientific Evidence and Source References — TF Data Explorer v1.1.0

Traceability matrix for all 8 shortlisted models. Evidence statuses: `Reported`, `Derived`, `Variable`, `NR` (Not Reported), `NA` (Not Applicable), `Unverified`.

## 1. BPNet (`bpnet`)
- **Paper:** Avsec Ž et al. (2021), *Nature Genetics* 53:354–366, DOI `10.1038/s41588-021-00782-6`, PMID `33603233` (`BP-net.pdf` p.1–16; NCBI `esearch` + CrossRef). *(Corrects v1.0.0 Enformer DOI `10.1038/s41592-021-01252-x` / PMID `34363072`.)*
- **Architecture:** `1` initial conv layer (`64` filters, `25 bp`) + `9` dilated conv layers (`64` filters, `3 bp`, dilations `2^1..2^9`, residual skips, ReLU, no pooling) = `10` backbone conv layers (`Derived`), receptive field `±1,034 bp` (`2,069 bp`), input `1,000 bp` (`BP-net.pdf` p.2–3, p.14; `bp net supplementary.pdf` p.18).
- **Training & Eval:** Adam (`lr=0.004`, patience `5`), multinomial NLL + MSE count loss; `5-fold CV` + held-out test chr `1, 8, 9` (`BP-net.pdf` p.15–16). GEO `GSE137193` & Zenodo `3371215`/`3371163` (`BP-net.pdf` p.16).

## 2. Virtual ChIP-seq (`virtual_chipseq`)
- **Paper:** Karimzadeh M, Hoffman MM (2022), *Genome Biology* 23:126, DOI `10.1186/s13059-022-02690-2`, PMID `35681214`.
- **Architecture:** Supervised **MLP** (`VIRTUAL-ChIP-seq.pdf` p.16), NOT CNN-based hybrid. Tested `2, 5, 10, 50` hidden layers; per-factor selected (`23` TFs → `10` layers, `23` → `5` layers, `17` → `2` layers; `100` units/layer for `57/63` TFs; `tanh`/`rectifier`).
- **5 Input Features:** RNA-seq expression score, existing ChIP-seq binding evidence, chromatin accessibility (DNase-seq/ATAC-seq), PhastCons conservation, JASPAR motifs (`<=7`) (`VIRTUAL-ChIP-seq.pdf` p.5, p.14). New cell-type inference requires only RNA-seq + DNase/ATAC-seq (`p.3`).
- **Eval & Resources:** 4-fold CV (chr `5,10,15,20`) maximizing MCC; median auPR `0.51` (range `0.27–0.84`) across `36` TFs with median MCC `>0.3` (`p.11`). Official project page `https://www.hoffmanlab.org/proj/virchip/`; archived software v1.0.0 `https://zenodo.org/records/1066928`.

## 3. DNABERT (`dnabert`)
- **Paper:** Ji Y et al. (2021), *Bioinformatics* 37(15):2112–2120, DOI `10.1093/bioinformatics/btab083`, PMID `33538820`.
- **Architecture:** Encoder-only BERT (`12` blocks, `12` heads, `768` hidden, `3072` FFN, `512` tokens, `vocab_size=4,101` for `6-mer`, `86M–89M` params) (`HF DNA_bert_6 config.json`, `dnabert2.pdf` Table 3 p.8).
- **Eval:** GUE average `61.62` (`3-mer`) / `60.51` (`6-mer`), TF-H `64.17` / TF-M `56.43` (`dnabert2.pdf` Tables 3–4 p.8–9).

## 4. DNABERT-2 (`dnabert2`)
- **Paper:** Zhou Z et al. (2024), *ICLR 2024* / `arXiv:2306.15006`.
- **Architecture:** `12` encoder blocks, `12` heads, `768` hidden, `3072` FFN, BPE `vocab_size=4,096`, ALiBi (`alibi_starting_size=512`), FlashAttention, `117M` params (`dnabert2.pdf` p.2–5, Table 3; `HF DNABERT-2-117M config.json`).
- **Eval & Repo:** GUE 28-dataset average `66.80` (`67.77` with in-domain MLM), TF-H `70.10`, TF-M `67.99` (`dnabert2.pdf` Tables 3–4). Repo: `https://github.com/MAGICS-LAB/DNABERT_2`.

## 5. BERT-TFBS (`bert_tfbs`)
- **Paper:** Wang K et al. (2024), *Briefings in Bioinformatics* 25(3), `bbae195`, DOI `10.1093/bib/bbae195`.
- **Architecture:** Pretrained `DNABERT-2` (`12` blocks) + CNN (`Conv1` + `3` parallel 2-layer conv blocks + `Conv6`) + CBAM (`Channel -> Spatial`) + output (`BERT-TFBS PDF` p.3–4). AdamW `lr=1.5e-5`, `batch=32`, `15` epochs (`NyxBind PDF` p.5).
- **Eval:** On `165` ENCODE ChIP-seq datasets: Acc `0.851`, ROC-AUC `0.919`, PR-AUC `0.920` (`BERT-TFBS PDF` Tables 1–2 p.8–9). Repo: `https://github.com/ZX1998-12/BERT-TFBS`.

## 6. TFBS-Finder (`tfbs_finder`)
- **Paper:** Ghosh N, Dutta P, Santoni D (`arXiv:2502.01311`, 2025) & published journal version Dutta P, Ghosh N, Santoni D (*Scientific Reports*, Feb 2026, DOI `10.1038/s41598-026-37483-1`, local file `DNABERT PAPER.pdf`).
- **Architecture:** Pretrained `DNABERT` (`k=5` optimal) + CNN + MCBAM (spatial-before-channel) + MSCA + output (`TFBS-Finder PDF` p.2–4; `DNABERT PAPER.pdf` Table 1–2).
- **Eval:** On `165` ENCODE ChIP-seq datasets: Acc `0.930`, PR-AUC `0.961`, ROC-AUC `0.961` (`DNABERT PAPER.pdf` Table 2 p.3). Repo: `https://github.com/NimishaGhosh/TFBS-Finder`.

## 7. TransBind (`transbind`)
- **Paper:** Tahmid MT, Hasan AKMM, Bayzid MS (2025), *Communications Biology* 8:568, DOI `10.1038/s42003-025-07534-w`.
- **Scope:** **Protein-side** predictor (DNA-binding proteins DBP & DNA-binding residues DBR), NOT genomic TFBS.
- **Architecture:** Frozen `ProtT5-XL-UniRef50` (`1024-d` residue embeddings) + `3` stacked Inception V2 blocks (`18` conv + `6` pooling layers, `Derived`) + `2` dense layers (`128, 32`, ReLU, dropout `0.2`) + weighted BCE (`transBIND.pdf` p.3–4, p.11).
- **Eval & Resources:** DBR AUPR `0.873` (`PDNA-224`), `0.951` (`PDNA-316`), `0.906` (`PDNA-543`), `0.844` (`PDNA-41`); `PDNA-316` Acc `98.17%`, MCC `0.827`, AUC `0.970` (`transBIND.pdf` Tables 2–3 p.4). Zenodo code `14272818`, data `10215073`, web server `https://trans-bind-web-server-frontend.vercel.app/`.

## 8. NyxBind (`nyxbind`)
- **Paper:** Yang X et al. (2026), *Briefings in Bioinformatics* 27(2), `bbag182`, DOI `10.1093/bib/bbag182`.
- **Architecture:** `DNABERT-2` (`12` blocks, `768` hidden, `12` heads, `117M` params) + Stage-2 SMNRL contrastive learning (`690` ENCODE datasets, `160` TFs) + full FT or LoRA (`~0.14%` params), AdamW `lr=3e-5`, `batch=32`, `epochs=5` (`NyxBind.pdf` p.4–7).
- **Eval:** On `159` ENCODE ChIP-seq datasets: Full FT Acc `0.8888`, MCC `0.7727`, PR-AUC `0.9557`, ROC-AUC `0.9485`; LoRA Acc `0.8867`, MCC `0.7680` (`NyxBind.pdf` Tables 3–4 p.7). Repo: `https://github.com/ai4nucleome/NyxBind`.
