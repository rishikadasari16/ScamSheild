import numpy as np
import pandas as pd

FEATURE_COLUMNS = [
    "type",
    "amount",
    "log_amount",
    "hour_of_day",
    "day",
    "oldbalanceOrg",
    "oldbalanceDest",
    "amount_to_balance_ratio",
    "drains_account",
    "dest_balance_zero",
]

def prepare_features(df: pd.DataFrame) -> pd.DataFrame:
    """Build features using information available before the transaction."""
    X = df.copy()

    X = X[X["type"].isin(["TRANSFER", "CASH_OUT"])].copy()

    X["log_amount"] = np.log1p(X["amount"])
    X["hour_of_day"] = X["step"] % 24
    X["day"] = X["step"] // 24

    X["amount_to_balance_ratio"] = (
        X["amount"] / (X["oldbalanceOrg"] + 1)
    )

    X["drains_account"] = (
        X["amount"] >= X["oldbalanceOrg"]
    ).astype(int)

    X["dest_balance_zero"] = (
        X["oldbalanceDest"] == 0
    ).astype(int)

    return X[FEATURE_COLUMNS]


def prepare_target(df: pd.DataFrame) -> pd.Series:
    """Return fraud labels for eligible transaction types."""
    eligible = df["type"].isin(["TRANSFER", "CASH_OUT"])
    return df.loc[eligible, "isFraud"].astype(int).reset_index(drop=True)
