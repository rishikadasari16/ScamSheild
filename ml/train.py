from pathlib import Path
import json
import pandas as pd
import joblib

from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, precision_score, recall_score, f1_score
from xgboost import XGBClassifier

from features import prepare_features

DATA_PATH = Path("data/raw/paysim.csv")
ARTIFACTS = Path("artifacts")
ARTIFACTS.mkdir(exist_ok=True)

if not DATA_PATH.exists():
    raise SystemExit("PaySim dataset not found.")

print("Loading PaySim dataset...")
df = pd.read_csv(DATA_PATH)
df = df[df["type"].isin(["TRANSFER", "CASH_OUT"])].copy()
df = df.sort_values("step").reset_index(drop=True)

X = prepare_features(df).reset_index(drop=True)
y = df["isFraud"].astype(int).reset_index(drop=True)

steps = df["step"].to_numpy()
train_end = int(len(df) * 0.70)
val_end = int(len(df) * 0.85)

train_mask = steps <= sorted(set(steps))[int(len(set(steps)) * 0.70) - 1]
val_mask = (steps > steps[train_mask].max()) & (steps <= sorted(set(steps))[int(len(set(steps)) * 0.85) - 1])
test_mask = steps > sorted(set(steps))[int(len(set(steps)) * 0.85) - 1]

X_train, y_train = X[train_mask], y[train_mask]
X_val, y_val = X[val_mask], y[val_mask]
X_test, y_test = X[test_mask], y[test_mask]

print("Train:", len(X_train), "Fraud:", int(y_train.sum()))
print("Validation:", len(X_val), "Fraud:", int(y_val.sum()))
print("Test:", len(X_test), "Fraud:", int(y_test.sum()))

if min(y_train.sum(), y_val.sum(), y_test.sum()) == 0:
    raise SystemExit("A time split contains no fraud cases. Review split boundaries.")

numeric = [c for c in X.columns if c != "type"]
preprocessor = ColumnTransformer([
    ("type", OneHotEncoder(handle_unknown="ignore"), ["type"]),
    ("num", Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scale", StandardScaler())
    ]), numeric)
])

models = {
    "logistic_regression": Pipeline([
        ("prep", preprocessor),
        ("model", LogisticRegression(class_weight="balanced", max_iter=1000))
    ]),
    "xgboost": Pipeline([
        ("prep", preprocessor),
        ("model", XGBClassifier(
            n_estimators=300,
            max_depth=6,
            learning_rate=0.08,
            subsample=0.8,
            colsample_bytree=0.8,
            scale_pos_weight=max(1, int((y_train == 0).sum() / max(1, (y_train == 1).sum()))),
            tree_method="hist",
            eval_metric="aucpr",
            n_jobs=-1,
            random_state=42
        ))
    ])
}

results = {}
best_model = None
best_score = -1

for name, model in models.items():
    print(f"\nTraining {name}...")
    model.fit(X_train, y_train)

    val_prob = model.predict_proba(X_val)[:, 1]
    score = average_precision_score(y_val, val_prob)

    results[name] = {"validation_pr_auc": float(score)}
    print(f"{name} validation PR-AUC: {score:.5f}")

    if score > best_score:
        best_score = score
        best_model = model
        best_name = name

test_prob = best_model.predict_proba(X_test)[:, 1]

results["selected_model"] = best_name
results["test"] = {
    "pr_auc": float(average_precision_score(y_test, test_prob)),
    "precision_at_0_5": float(precision_score(y_test, test_prob >= 0.5, zero_division=0)),
    "recall_at_0_5": float(recall_score(y_test, test_prob >= 0.5, zero_division=0)),
    "f1_at_0_5": float(f1_score(y_test, test_prob >= 0.5, zero_division=0)),
    "test_rows": int(len(y_test)),
    "test_fraud": int(y_test.sum())
}

joblib.dump(best_model, ARTIFACTS / "model.joblib")
with open(ARTIFACTS / "metrics.json", "w") as f:
    json.dump(results, f, indent=2)

print("\nSelected model:", best_name)
print(json.dumps(results, indent=2))
print("\nModel and metrics saved in artifacts/")
