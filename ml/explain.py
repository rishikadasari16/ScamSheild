import json
import joblib
import pandas as pd
import shap
from pathlib import Path
from features import prepare_features

df = pd.read_csv("data/raw/paysim.csv")
df = df[df["type"].isin(["TRANSFER", "CASH_OUT"])].sort_values("step").reset_index(drop=True)

X = prepare_features(df).reset_index(drop=True)

unique_steps = sorted(df["step"].unique())
cutoff = unique_steps[int(len(unique_steps) * 0.85)]
X_test = X[df["step"] > cutoff].reset_index(drop=True)

model = joblib.load("artifacts/model.joblib")

preprocessor = model.named_steps["prep"]
classifier = model.named_steps["model"]

X_sample = X_test.sample(n=min(500, len(X_test)), random_state=42)
X_transformed = preprocessor.transform(X_sample)

feature_names = preprocessor.get_feature_names_out()

explainer = shap.TreeExplainer(classifier)
shap_values = explainer.shap_values(X_transformed)

importance = pd.DataFrame({
    "feature": feature_names,
    "importance": abs(shap_values).mean(axis=0)
}).sort_values("importance", ascending=False)

Path("artifacts").mkdir(exist_ok=True)

summary = {
    "global_importance": [
        {"feature": str(row.feature), "importance": float(row.importance)}
        for row in importance.head(10).itertuples()
    ]
}

with open("artifacts/shap_summary.json", "w") as f:
    json.dump(summary, f, indent=2)

print("SHAP analysis completed!")
print(importance.head(10).to_string(index=False))
