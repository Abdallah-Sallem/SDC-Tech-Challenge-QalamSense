# Qalam Sense - SDC Tech Challenge

Qalam Sense is an assistive reading platform designed to support students with dyslexia through adaptive reading experiences, eye-tracking analytics, and educator/parent dashboards.

This repository now includes:
- The web application (React + TypeScript + Vite)
- A reproducible model-training pipeline for the ETDD70 Czech eye-tracking dataset in folder `13332134`
- A French-target calibration flow for deployment to French-reading cohorts

## 1) Project Scope

Qalam Sense focuses on:
- Student reading support with dynamic adaptation settings
- Teacher and parent visibility into reading sessions and progress
- AI-assisted dyslexia risk classification from eye-movement metrics

## 2) Repository Structure

Key folders:
- `src/` -> Frontend and core application logic
- `docs/` -> Architecture, API, privacy, and DPIA docs
- `13332134/` -> ETDD70 dataset package (Czech language)
- `model_training/` -> Data prep, model training, and French calibration

Model-training specific structure:
- `model_training/scripts/build_training_dataset.py`
- `model_training/scripts/train_model.py`
- `model_training/scripts/calibrate_to_french.py`
- `model_training/configs/french_calibration.yaml`
- `model_training/requirements.txt`
- `model_training/outputs/`
- `model_training/artifacts/`

## 3) Dataset Context (Folder 13332134)

The ETDD70 dataset in `13332134` contains:
- 70 Czech participants (35 dyslexic, 35 non-dyslexic)
- 250 Hz eye-tracking signals
- Reading tasks:
	- T1_Syllables
	- T4_Meaningful_Text
	- T5_Pseudo_Text
- Labels in `13332134/dyslexia_class_label.csv`
- Trial-level metrics files in `13332134/data/data/*_metrics.csv`

## 4) Model Training and French Calibration Workflow

### Step A - Create environment and install dependencies

```powershell
Set-Location "c:\Users\Lenovo\Documents\IEEE\SDC\baya_final"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r model_training\requirements.txt
```

### Step B - Build subject-level training table from ETDD70 metrics

```powershell
python model_training\scripts\build_training_dataset.py \
	--dataset-root 13332134 \
	--output-csv model_training\outputs\etdd70_subject_features.csv
```

Output:
- `model_training/outputs/etdd70_subject_features.csv`

### Step C - Train and calibrate base Czech model

```powershell
python model_training\scripts\train_model.py \
	--features-csv model_training\outputs\etdd70_subject_features.csv \
	--artifact-dir model_training\artifacts
```

Outputs:
- `model_training/artifacts/czech_dyslexia_model.joblib`
- `model_training/artifacts/czech_training_metrics.json`

### Step D - Calibrate model package for French deployment

```powershell
python model_training\scripts\calibrate_to_french.py \
	--model-artifact model_training\artifacts\czech_dyslexia_model.joblib \
	--calibration-config model_training\configs\french_calibration.yaml \
	--output-artifact model_training\artifacts\french_calibrated_package.joblib \
	--features-csv model_training\outputs\etdd70_subject_features.csv \
	--scored-output model_training\outputs\french_calibrated_scores.csv
```

Outputs:
- `model_training/artifacts/french_calibrated_package.joblib`
- `model_training/outputs/french_calibrated_scores.csv`

Calibration design:
- Feature-space scaling/offset profiles for language transfer
- Prior-probability shift from balanced train prior to French target prevalence
- Task-label mapping from Czech task IDs to French-readable labels

## 5) Run the Web App

```powershell
pnpm install
pnpm dev
```

Default local URL:
- `http://localhost:5173/`

## 6) Publishing to GitHub (Requested Remote)

If `origin` is already defined, update it first; otherwise add it.

```powershell
git remote set-url origin https://github.com/Abdallah-Sallem/SDC-Tech-Challenge-QalamSense.git
git branch -M main
git push -u origin main
```

If there is no `origin` yet:

```powershell
git remote add origin https://github.com/Abdallah-Sallem/SDC-Tech-Challenge-QalamSense.git
git branch -M main
git push -u origin main
```

## 7) Ethics and Data Governance

- This project processes sensitive educational and behavioral data.
- Use anonymization/minimization policies before exporting logs or sharing artifacts.
- Follow repository privacy guidance in `docs/PRIVACY.md` and assessment notes in `docs/DPIA.md`.

## 8) Citation

If you use ETDD70 in publications:

- Dostalova et al. (2024), ETDD70: Eye-tracking dyslexia dataset, Zenodo.
- Sedmidubsky et al. (2024), SISAP proceedings.

