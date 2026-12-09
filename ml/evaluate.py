import json
import joblib
import pandas as pd
from pathlib import Path
from sklearn.metrics import (
    confusion_matrix,
    precision_recall_curve,
    precision_score,
    recall_score,
    f1_score
)
from features import prepare_features

df = pd.read_csv("data/raw/paysim.csv")
df = df[df["type"].isin(["TRANSFER", "CASH_OUT"])].sort_values("step").reset_index(drop=True)

X = prepare_features(df).reset_index(drop=True)
y = df["isFraud"].astype(int).reset_index(drop=True)

unique_steps = sorted(df["step"].unique())
cutoff = unique_steps[int(len(unique_steps) * 0.85)]
test_mask = df["step"] > cutoff

X_test = X[test_mask].reset_index(drop=True)
y_test = y[test_mask].reset_index(drop=True)

model = joblib.load("artifacts/model.joblib")
probabilities = model.predict_proba(X_test)[:, 1]

threshold = 0.5
predictions = (probabilities >= threshold).astype(int)

tn, fp, fn, tp = confusion_matrix(y_test, predictions).ravel()

precision, recall, thresholds = precision_recall_curve(y_test, probabilities)

metrics = {
    "threshold": threshold,
    "true_positives": int(tp),
    "false_positives": int(fp),
    "true_negatives": int(tn),
    "false_negatives": int(fn),
    "precision": float(precision_score(y_test, predictions, zero_division=0)),
    "recall": float(recall_score(y_test, predictions, zero_division=0)),
    "f1": float(f1_score(y_test, predictions, zero_division=0))
}

Path("artifacts").mkdir(exist_ok=True)

with open("artifacts/evaluation.json", "w") as f:
    json.dump(metrics, f, indent=2)

with open("artifacts/pr_curve.json", "w") as f:
    json.dump({
        "precision": precision.tolist(),
        "recall": recall.tolist()
    }, f)

print(json.dumps(metrics, indent=2))
print("\nEvaluation artifacts saved successfully!")
