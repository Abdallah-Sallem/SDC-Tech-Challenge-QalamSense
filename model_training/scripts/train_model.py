from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any, Dict

import joblib
import numpy as np
import pandas as pd
from sklearn.calibration import CalibratedClassifierCV
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    balanced_accuracy_score,
    classification_report,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler


NON_FEATURE_COLUMNS = {"subject_id", "class_id", "label", "source_language"}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Train a calibrated dyslexia classifier on ETDD70 subject-level features."
    )
    parser.add_argument(
        "--features-csv",
        type=Path,
        default=Path("model_training/outputs/etdd70_subject_features.csv"),
        help="Path to subject-level features CSV.",
    )
    parser.add_argument(
        "--artifact-dir",
        type=Path,
        default=Path("model_training/artifacts"),
        help="Output directory for model artifact and metrics.",
    )
    parser.add_argument(
        "--test-size",
        type=float,
        default=0.25,
        help="Holdout ratio for evaluation.",
    )
    parser.add_argument(
        "--random-state",
        type=int,
        default=42,
        help="Random seed for reproducibility.",
    )
    return parser.parse_args()


def to_builtin(value: Any) -> Any:
    if isinstance(value, dict):
        return {key: to_builtin(inner) for key, inner in value.items()}
    if isinstance(value, list):
        return [to_builtin(item) for item in value]
    if isinstance(value, (np.floating, np.integer)):
        return value.item()
    return value


def main() -> None:
    args = parse_args()

    features_csv = args.features_csv.resolve()
    if not features_csv.exists():
        raise FileNotFoundError(f"Features CSV not found: {features_csv}")

    frame = pd.read_csv(features_csv)
    if "class_id" not in frame.columns:
        raise ValueError("Expected class_id column in features CSV.")

    feature_columns = [
        column for column in frame.columns if column not in NON_FEATURE_COLUMNS
    ]
    if not feature_columns:
        raise ValueError("No feature columns found for model training.")

    X = frame[feature_columns]
    y = frame["class_id"].astype(int)

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=args.test_size,
        random_state=args.random_state,
        stratify=y,
    )

    base_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
            (
                "classifier",
                LogisticRegression(max_iter=3000, class_weight="balanced"),
            ),
        ]
    )

    min_samples_per_class = int(y_train.value_counts().min())
    cv_folds = max(2, min(5, min_samples_per_class))

    model = CalibratedClassifierCV(estimator=base_pipeline, method="sigmoid", cv=cv_folds)
    model.fit(X_train, y_train)

    y_prob = model.predict_proba(X_test)[:, 1]
    y_pred = (y_prob >= 0.5).astype(int)

    metrics: Dict[str, Any] = {
        "n_rows": len(frame),
        "n_features": len(feature_columns),
        "n_train": len(y_train),
        "n_test": len(y_test),
        "train_prior": float(y_train.mean()),
        "test_prior": float(y_test.mean()),
        "accuracy": float(accuracy_score(y_test, y_pred)),
        "balanced_accuracy": float(balanced_accuracy_score(y_test, y_pred)),
        "roc_auc": float(roc_auc_score(y_test, y_prob)),
        "average_precision": float(average_precision_score(y_test, y_prob)),
        "classification_report": classification_report(y_test, y_pred, output_dict=True),
    }

    artifact = {
        "model": model,
        "feature_columns": feature_columns,
        "train_prior": float(y_train.mean()),
        "source_language": "cs-CZ",
    }

    artifact_dir = args.artifact_dir.resolve()
    artifact_dir.mkdir(parents=True, exist_ok=True)

    model_path = artifact_dir / "czech_dyslexia_model.joblib"
    metrics_path = artifact_dir / "czech_training_metrics.json"

    joblib.dump(artifact, model_path)
    metrics_path.write_text(json.dumps(to_builtin(metrics), indent=2), encoding="utf-8")

    print(f"Saved model artifact: {model_path}")
    print(f"Saved metrics report: {metrics_path}")
    print(
        f"Evaluation -> accuracy={metrics['accuracy']:.4f}, "
        f"balanced_accuracy={metrics['balanced_accuracy']:.4f}, "
        f"roc_auc={metrics['roc_auc']:.4f}"
    )


if __name__ == "__main__":
    main()