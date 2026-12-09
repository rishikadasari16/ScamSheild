from pathlib import Path
import pandas as pd

DATA_PATH = Path("data/raw/paysim.csv")

if not DATA_PATH.exists():
    raise SystemExit(f"Dataset not found: {DATA_PATH}")

print("Reading PaySim dataset...")

df = pd.read_csv(DATA_PATH, nrows=5)

required = [
    "step", "type", "amount", "nameOrig", "oldbalanceOrg",
    "newbalanceOrig", "nameDest", "oldbalanceDest",
    "newbalanceDest", "isFraud", "isFlaggedFraud"
]

missing = set(required) - set(df.columns)

if missing:
    raise SystemExit(f"Missing columns: {sorted(missing)}")

print("\nDataset structure verified!")
print("Columns:", len(df.columns))
print("Sample rows:")
print(df.head().to_string(index=False))
