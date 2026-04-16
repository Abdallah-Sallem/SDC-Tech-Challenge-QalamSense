from __future__ import annotations

import argparse
import re
from pathlib import Path
from typing import Dict, Iterable, Tuple

import numpy as np
import pandas as pd


METRIC_FILE_PATTERN = re.compile(r"Subject_(?P<sid>\d+)_(?P<task>.+)_metrics\.csv$")

TRIAL_FEATURES = [
    "n_fix_trial",
    "sum_fix_dur_trial",
    "dwell_time_trial",
    "mean_fix_dur_trial",
    "n_sacc_trial",
    "sum_sacc_dur_trial",
    "mean_sacc_dur_trial",
    "mean_sacc_ampl_trial",
    "ratio_progress_regress_trial",
    "n_between_line_regress_trial",
    "n_within_line_regress_trial",
    "n_regress_trial",
    "n_progress_trial",
    "n_transit_trial",
]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Build a subject-level training table from ETDD70 metrics files."
    )
    parser.add_argument(
        "--dataset-root",
        type=Path,
        default=Path("13332134"),
        help="Path to ETDD70 dataset root folder.",
    )
    parser.add_argument(
        "--output-csv",
        type=Path,
        default=Path("model_training/outputs/etdd70_subject_features.csv"),
        help="Output CSV path for model training.",
    )
    parser.add_argument(
        "--preferred-aoi-kind",
        type=str,
        default="line",
        help="Preferred AOI granularity for selecting one representative row per trial.",
    )
    return parser.parse_args()


def discover_metrics_files(dataset_root: Path) -> list[Path]:
    data_dir = dataset_root / "data"
    if not data_dir.exists():
        raise FileNotFoundError(f"Expected dataset data folder not found: {data_dir}")
    return sorted(data_dir.rglob("*_metrics.csv"))


def parse_subject_and_task(path: Path) -> Tuple[str, str]:
    match = METRIC_FILE_PATTERN.search(path.name)
    if not match:
        raise ValueError(f"Unexpected metrics file naming format: {path.name}")
    return match.group("sid"), match.group("task")


def read_metrics_csv(path: Path) -> pd.DataFrame:
    encodings = ["utf-8", "utf-8-sig", "cp1250", "latin1"]

    last_error: Exception | None = None
    for encoding in encodings:
        try:
            return pd.read_csv(path, encoding=encoding)
        except UnicodeDecodeError as exc:
            last_error = exc
        except pd.errors.ParserError:
            try:
                return pd.read_csv(path, encoding=encoding, sep=";")
            except Exception as exc:
                last_error = exc

    if last_error is not None:
        raise last_error
    raise RuntimeError(f"Failed to read metrics CSV: {path}")


def extract_trial_vector(frame: pd.DataFrame, preferred_aoi_kind: str) -> Dict[str, float]:
    if frame.empty:
        return {feature: np.nan for feature in TRIAL_FEATURES}

    selected = frame
    if "aoi_kind" in frame.columns:
        preferred = frame[frame["aoi_kind"] == preferred_aoi_kind]
        if not preferred.empty:
            selected = preferred

    row = selected.iloc[0]
    vector: Dict[str, float] = {}
    for feature in TRIAL_FEATURES:
        if feature not in row.index:
            vector[feature] = float("nan")
            continue
        value = pd.to_numeric(row[feature], errors="coerce")
        vector[feature] = float(value) if pd.notna(value) else float("nan")
    return vector


def build_subject_feature_table(
    metric_files: Iterable[Path], preferred_aoi_kind: str
) -> pd.DataFrame:
    subject_records: Dict[str, Dict[str, float]] = {}

    for metric_file in metric_files:
        subject_id, task_name = parse_subject_and_task(metric_file)
        try:
            frame = read_metrics_csv(metric_file)
        except Exception as exc:
            print(f"Warning: skipping unreadable file {metric_file}: {exc}")
            continue

        trial_vector = extract_trial_vector(frame, preferred_aoi_kind=preferred_aoi_kind)

        subject_records.setdefault(subject_id, {})
        for feature_name, value in trial_vector.items():
            column_name = f"{task_name}__{feature_name}"
            subject_records[subject_id][column_name] = value

    feature_table = pd.DataFrame.from_dict(subject_records, orient="index")
    feature_table.index.name = "subject_id"
    feature_table = feature_table.reset_index()

    ordered_columns = ["subject_id"] + sorted(
        [column for column in feature_table.columns if column != "subject_id"]
    )
    return feature_table.loc[:, ordered_columns]


def load_labels(dataset_root: Path) -> pd.DataFrame:
    labels_path = dataset_root / "dyslexia_class_label.csv"
    if not labels_path.exists():
        raise FileNotFoundError(f"Label file not found: {labels_path}")

    labels = pd.read_csv(labels_path, dtype={"subject_id": str})
    required_columns = {"subject_id", "class_id", "label"}
    missing = required_columns - set(labels.columns)
    if missing:
        raise ValueError(f"Missing required label columns: {sorted(missing)}")

    labels["subject_id"] = labels["subject_id"].astype(str)
    return labels


def main() -> None:
    args = parse_args()
    dataset_root = args.dataset_root.resolve()
    output_csv = args.output_csv.resolve()

    metric_files = discover_metrics_files(dataset_root)
    if not metric_files:
        raise RuntimeError(f"No *_metrics.csv files found under {dataset_root}")

    labels = load_labels(dataset_root)
    features = build_subject_feature_table(
        metric_files=metric_files, preferred_aoi_kind=args.preferred_aoi_kind
    )

    dataset = labels.merge(features, on="subject_id", how="inner")
    dataset["source_language"] = "cs-CZ"
    dataset = dataset.sort_values("subject_id").reset_index(drop=True)

    missing_subjects = sorted(set(labels["subject_id"]) - set(dataset["subject_id"]))
    if missing_subjects:
        print(
            "Warning: these labeled subjects had no metrics rows and were dropped:",
            ", ".join(missing_subjects),
        )

    output_csv.parent.mkdir(parents=True, exist_ok=True)
    dataset.to_csv(output_csv, index=False)

    print(f"Saved training dataset: {output_csv}")
    print(f"Rows: {len(dataset)}")
    print(f"Columns: {len(dataset.columns)}")
    print(f"Metric files parsed: {len(metric_files)}")


if __name__ == "__main__":
    main()