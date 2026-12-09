import time
import uuid
import joblib
import pandas as pd
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from ml.features import prepare_features

app = FastAPI(title="Scam Shield API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_PATH = Path("artifacts/model.joblib")
model = joblib.load(MODEL_PATH) if MODEL_PATH.exists() else None


class Payment(BaseModel):
    type: str
    amount: float = Field(ge=0)
    step: int = Field(ge=0)
    oldbalanceOrg: float = Field(ge=0)
    oldbalanceDest: float = Field(ge=0)


@app.get("/api/health")
def health():
    return {"status": "ok", "model_loaded": model is not None}


@app.post("/api/score")
def score_payment(payment: Payment):
    if model is None:
        raise HTTPException(status_code=503, detail="Model not trained")

    start = time.perf_counter()
    transaction = payment.model_dump()
    transaction["newbalanceOrig"] = 0
    transaction["newbalanceDest"] = 0
    transaction["nameOrig"] = "API_USER"
    transaction["nameDest"] = "API_DEST"
    transaction["isFraud"] = 0
    transaction["isFlaggedFraud"] = 0

    if transaction["type"] not in ["TRANSFER", "CASH_OUT"]:
        return {
            "risk_score": 0,
            "decision": "Approve",
            "reasons": ["No fraud observed for this type in training data"],
            "latency_ms": round((time.perf_counter() - start) * 1000, 2),
            "request_id": str(uuid.uuid4()),
        }

    df = pd.DataFrame([transaction])
    features = prepare_features(df)
    probability = float(model.predict_proba(features)[0, 1])

    risk_score = round(probability * 100)

    if probability >= 0.90:
        decision = "Block"
    elif probability >= 0.30:
        decision = "Step-up verification"
    else:
        decision = "Approve"

    reasons = []
    if transaction["amount"] >= transaction["oldbalanceOrg"]:
        reasons.append("Transaction drains the available sender balance")
    if transaction["oldbalanceDest"] == 0:
        reasons.append("Destination account has a zero previous balance")
    if transaction["amount"] / (transaction["oldbalanceOrg"] + 1) > 1:
        reasons.append("Payment amount exceeds the sender's previous balance")
    if transaction["amount"] > 200000:
        reasons.append("Transaction amount is unusually large")

    if not reasons:
        reasons.append("No major risk indicators detected")

    return {
        "risk_score": risk_score,
        "decision": decision,
        "reasons": reasons[:5],
        "latency_ms": round((time.perf_counter() - start) * 1000, 2),
        "request_id": str(uuid.uuid4()),
    }
