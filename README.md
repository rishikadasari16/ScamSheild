# Scam Shield

**Explainable digital payment fraud intelligence powered by XGBoost, TreeSHAP, FastAPI, SQLite, and React.**

[![Python](https\://img.shields.io/badge/Python-3.10%2B-3776AB?style=flat-square&logo=python&logoColor=white)](https\://www.python.org/)

[![XGBoost](https\://img.shields.io/badge/XGBoost-Classifier-EB5E28?style=flat-square)](https\://xgboost.readthedocs.io/)

[![SHAP](https\://img.shields.io/badge/SHAP-TreeExplainer-6B4FBB?style=flat-square)](https\://shap.readthedocs.io/)

[![FastAPI](https\://img.shields.io/badge/FastAPI-REST%20API-009688?style=flat-square&logo=fastapi&logoColor=white)](https\://fastapi.tiangolo.com/)

[![SQLite](https\://img.shields.io/badge/SQLite-Audit%20Store-003B57?style=flat-square&logo=sqlite&logoColor=white)](https\://www.sqlite.org/)

[![React](https\://img.shields.io/badge/React-TypeScript%20%2B%20Vite-61DAFB?style=flat-square&logo=react&logoColor=111827)](https\://react.dev/)

---
## Overview

Digital payment systems must screen high-volume transfers rapidly while minimizing false declines on legitimate customers and giving fraud analysts clear justification for flagged transactions. Relying solely on opaque risk scores or post-transaction balance checks leads to poor operational trust and misleading offline metrics.

**Scam Shield** is a full-stack payment fraud scoring and explainability platform built on the **PaySim** mobile-money simulation schema. It pairs a leakage-free **XGBoost** classifier with **TreeSHAP** feature attributions, a validation-calibrated three-tier decision engine (**Approve**, **Step-up verification**, **Block**), batch CSV scoring, SQLite audit persistence, and a dark-first fintech security console.

---
## Key Features

- **Single-Payment Scoring (`POST /api/score`)**: Evaluates individual transactions using 10 pre-transaction features, maps fraud probability to a `0–100` risk score, assigns a policy decision (`Approve`, `Step-up verification`, or `Block`), and returns per-transaction TreeSHAP drivers in plain English.

- **Automatic Policy Routing**: Scores eligible `TRANSFER` and `CASH_OUT` transactions through XGBoost; routes `PAYMENT`, `CASH_IN`, and `DEBIT` transactions through an automatic-approval policy (zero fraud occurred for those types in PaySim).

- **Batch CSV Scoring & Export (`POST /api/score/batch`)**: Accepts UTF-8 CSV uploads up to `SCAMSHIELD_BATCH_MAX_ROWS` (default `5,000` rows), runs vectorized probability scoring, reports per-row validation errors, and returns JSON summaries or downloadable `scamshield_batch_results.csv`.

- **SQLite Telemetry & Audit Trail (`backend/database.py`)**: Persists every scored payment and batch row in `scored_transactions` with `request_id`, `transaction_id`, `decision`, `latency_ms`, and `shap_contributions_json`.

- **Five-Page Fintech Security Console (`frontend/`)**:

  - **Overview (`/`)**: Live SQLite KPIs, decision/type/risk-band distributions, and recent transaction activity.

  - **Score a Payment (`/score`)**: Interactive form, synthetic preset loaders (`GET /api/examples`), animated `0–100` risk gauge, SHAP breakdown, and batch CSV scorer.

  - **Transaction Monitor (`/monitor`)**: Live stream from `GET /api/stream` with search, filtering, sorting, and detail drawer (explicitly switches to clearly labelled local simulation rows if the backend stream is unavailable).

  - **Model Performance (`/performance`)**: Held-out test metrics (`PR-AUC`, precision, recall, F1, confusion matrix), PR curve, global SHAP importance, and an interactive validation threshold slider (`0.01–0.99`).

  - **How It Works (`/how-it-works`)**: Visual breakdown of the six-stage scoring pipeline, leakage prevention rules, and dataset limitations.

---
## System Architecture

```mermaid

flowchart LR

    UI["React + TypeScript Console\n(frontend/src/pages/* :3000)"] -->|"REST JSON / CSV FormData\n(frontend/src/services/api.ts)"| API["FastAPI Service\n(backend/main.py :8000)"]

    API --> ENG["FraudScoringEngine\n(backend/scoring.py)"]

    ENG --> FEAT["Pre-Transaction Features\n(ml/features.py)"]

    FEAT --> XGB["XGBoost Pipeline\n(artifacts/model.joblib)"]

    ENG --> SHAP["Cached TreeExplainer\n(Per-Request SHAP)"]

    API --> DB[("SQLite Audit DB\ndata/scamshield.db")]

    API --> ART[("Evaluation & SHAP Artifacts\nartifacts/*.json")]
### **Prediction & Decision Flow**

1. **Input Validation (`backend/schemas.py`)**: `PaymentRequest` validates non-negative `amount`, `step`, `oldbalanceOrg`, `oldbalanceDest`, and transaction `type`.
2. **Scope Routing (`backend/scoring.py`)**: `PAYMENT`, `CASH_IN`, and `DEBIT` transactions receive `Approve` (`risk_score = 0`, `explanation_source = "policy"`, `model_scored = False`). Eligible `TRANSFER` and `CASH_OUT` transactions proceed to ML inference.
3. **Scoring & Threshold Policy**:      
   - `probability < 0.30` → **Approve**
   - `0.30 <= probability < 0.90` → **Step-up verification**
   - `probability >= 0.90` → **Block**
4. **Local Explanation & Persistence**: `shap.TreeExplainer` explains single-transaction predictions, groups one-hot `type__*` attributions under `type`, formats top 3–4 signed drivers, and logs the record to SQLite (`scored_transactions`).

---
## **Machine Learning Methodology**
### **Dataset and Source**

- **Dataset**: **PaySim** synthetic mobile-money transaction dataset (`data/raw/paysim.csv`), simulating 743 hourly steps across `TRANSFER`, `CASH_OUT`, `PAYMENT`, `CASH_IN`, and `DEBIT` operations.
- **Repository inclusion**: Because `paysim.csv` is ~493.5 MB (exceeding GitHub's 100 MB file limit), it should not be pushed directly to GitHub (add `data/raw/*.csv` to a root `.gitignore`). Pre-trained model and evaluation artifacts (`artifacts/model.joblib` and `artifacts/*.json`) are designed to run inference and metrics immediately without needing the raw CSV.
### **Data Preprocessing & Leakage Prevention**

- **Transaction filtering**: Restricts training and evaluation to `ELIGIBLE_TYPES = ("TRANSFER", "CASH_OUT")` (`ml/features.py`), sorted chronologically by `step`.
- **Leakage exclusion (`LEAKAGE_COLUMNS`)**: Explicitly excludes post-transaction balances (`newbalanceOrig`, `newbalanceDest`), rule flags (`isFlaggedFraud`), and account IDs (`nameOrig`, `nameDest`) so the model sees only information available prior to transaction settlement.
- **Pipeline transforms (`ml/train.py`)**: `ColumnTransformer` applying `OneHotEncoder(handle_unknown="ignore")` to `type`, and `SimpleImputer(strategy="median")` + `StandardScaler()` to numeric features.
### **Feature Engineering**

Ten pre-transaction features are constructed in `ml/features.py`:

| Feature                   | Definition                                  |
| ------------------------- | ------------------------------------------- |
| `type`                    | Transaction type (`TRANSFER` or `CASH_OUT`) |
| `amount`                  | Raw transaction amount                      |
| `log_amount`              | `log1p(clip(amount, 0))`                    |
| `hour_of_day`             | `step % 24`                                 |
| `day`                     | `step // 24`                                |
| `oldbalanceOrg`           | Sender balance before transaction           |
| `oldbalanceDest`          | Receiver balance before transaction         |
| `amount_to_balance_ratio` | `amount / (oldbalanceOrg + 1.0)`            |
| `drains_account`          | `1` if `amount >= oldbalanceOrg` else `0`   |
| `dest_balance_zero`       | `1` if `oldbalanceDest == 0` else `0`       |
### **Chronological Splitting & Class Imbalance**

- **No random shuffling across time (`ml/splits.py`)**: Split chronologically by `step` (70% / 15% / 15% of unique time steps):      
  - **Train (`steps 1–520`)**: `2,653,729` rows (`5,781` fraud cases)
  - **Validation (`steps 521–631`)**: `78,701` rows (`1,180` fraud cases)
  - **Test (`steps 632–743`)**: `37,979` rows (`1,252` fraud cases)
- **Class imbalance handling**: Handled algorithmically via `class_weight="balanced"` in Logistic Regression and `scale_pos_weight = (negatives / positives)` in `XGBClassifier`. Synthetic oversampling (such as SMOTE) is **not** used.
### **Model Training & Evaluation**

Two candidate models are trained and compared by **Validation PR-AUC** (`average_precision_score`) in `ml/train.py`:

| Model                              | Key Configuration                                                                                                                             | Validation PR-AUC |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| **Logistic Regression** (baseline) | `class_weight="balanced"`, `max_iter=1000`                                                                                                    | `0.9110`          |
| **XGBoost** (`selected_model`)     | `n_estimators=300`, `max_depth=6`, `learning_rate=0.08`, `subsample=0.8`, `colsample_bytree=0.8`, `tree_method="hist"`, `eval_metric="aucpr"` | **`0.9935`**      |

Held-out **Test Split (`steps 632–743`, `37,979` rows, `1,252` fraud)** metrics from `artifacts/evaluation.json`:

| Metric / Operating Point                             | Observed Value                                                            |
| ---------------------------------------------------- | ------------------------------------------------------------------------- |
| **Test PR-AUC**                                      | **`0.9958`**                                                              |
| **Threshold `0.50` — Precision / Recall / F1**       | `0.9506` / `0.9992` / `0.9743` (`TP=1,251`, `FP=65`, `TN=36,662`, `FN=1`) |
| **Block Threshold `0.90` — Precision / Recall / F1** | `0.9527` / `0.9976` / `0.9746` (`TP=1,249`, `FP=62`, `TN=36,665`, `FN=3`) |
| **Max Recall at Precision ≥ 90% (Test PR Curve)**    | `1.0000` (at precision `0.9001`, threshold `0.0019`)                      |

---
## **Explainability (SHAP)**

- **Global Feature Importance (`ml/explain.py`, `artifacts/shap_summary.json`)**: `shap.TreeExplainer` evaluated across `500` chronological test samples ranks the top global drivers by mean `|SHAP|`:      
  1. `num__amount_to_balance_ratio` (`6.3457`)
  2. `num__oldbalanceOrg` (`2.0280`)
  3. `num__amount` (`1.4892`)
  4. `num__oldbalanceDest` (`1.2347`)
  5. `num__drains_account` (`0.9883`)
- **Per-Transaction Explanations (`backend/scoring.py`)**: On `POST /api/score`, the cached `TreeExplainer` computes exact feature attributions for the request, aggregates `type__*` one-hot columns, and formats the top 3–4 contributors into human-readable risk drivers (`explanation_source: "shap"`).
- **Batch Mode Note**: `POST /api/score/batch` runs vectorized XGBoost scoring with rule-based highlight reasons (`Transaction drains sender prior balance`, `Receiver prior balance is zero`) rather than per-row SHAP for throughput.

---
## **Screenshots**

> UI screenshots have not been captured or committed to this repository yet. Recommended captures to add under `docs/screenshots/`:
>
> - `docs/screenshots/overview.png` — Overview telemetry dashboard
> - `docs/screenshots/score-payment.png` — Single-payment risk gauge & SHAP driver breakdown
> - `docs/screenshots/transaction-monitor.png` — SQLite transaction stream & detail drawer
> - `docs/screenshots/model-performance.png` — Held-out PR curve, confusion matrix & threshold calibration

---
## **Tech Stack**

| Layer                   | Technologies                                                          |
| ----------------------- | --------------------------------------------------------------------- |
| **ML & Explainability** | Python 3.10+, XGBoost, scikit-learn, SHAP, Pandas, NumPy, Joblib      |
| **Backend & Storage**   | FastAPI, Uvicorn, Pydantic v2, `python-multipart`, SQLite (`sqlite3`) |
| **Frontend**            | React, TypeScript, Vite, Recharts, Framer Motion, Lucide React        |

---
## **Project Structure**

```
text
```

ScamSheild/

├── artifacts/

│   ├── model.joblib                # Trained XGBoost preprocessing + classifier pipeline

│   ├── evaluation.json             # Held-out test metrics and operating-policy evaluation

│   ├── metrics.json                # Baseline vs. XGBoost validation PR-AUC + test summary

│   ├── pr_curve.json               # Downsampled precision-recall curve points

│   ├── shap_summary.json           # Global mean |SHAP| feature importance (500 test rows)

│   ├── split_boundaries.json       # Chronological step boundaries and split counts

│   └── threshold_curve.json        # Validation metrics across thresholds 0.01–0.99

├── backend/

│   ├── config.py                   # Environment-driven Settings dataclass

│   ├── database.py                 # SQLite TransactionRepository & analytics queries

│   ├── main.py                     # FastAPI factory, middleware, REST & batch endpoints

│   ├── schemas.py                  # Pydantic request/response contracts

│   └── scoring.py                  # FraudScoringEngine, policy routing, cached TreeExplainer

├── ml/

│   ├── check_data.py               # Verifies PaySim CSV schema

│   ├── features.py                 # Leakage-free feature engineering & eligible type filter

│   ├── splits.py                   # Chronological 70/15/15 split by step

│   ├── train.py                    # Trains Logistic Regression vs. XGBoost & saves model

│   ├── evaluate.py                 # Computes validation threshold curve & test evaluation

│   └── explain.py                  # Computes global TreeSHAP summary on test split

├── frontend/

│   ├── src/

│   │   ├── components/             # AppShell layout and reusable UI primitives

│   │   ├── pages/                  # Overview, ScorePayment, TransactionMonitor, ModelPerformance, HowItWorks

│   │   ├── services/api.ts         # Typed API client with timeouts and optional endpoint probing

│   │   └── types.ts                # Shared TypeScript interfaces

│   ├── .env.example                # VITE_API_BASE_URL template

│   └── package.json

├── data/

│   └── raw/                    # Place paysim.csv here when retraining/re-evaluating

└── requirements.txt            # Python dependencies

---
## **Installation and Setup**
### **Prerequisites**

- **Python** 3.10+
- **Node.js** 18+ and **pnpm** (or **npm**)
### **1. Backend Setup (from repository root)**

```
powershell
```

python -m venv .venv

.\.venv\Scripts\Activate.ps1

pip install -r requirements.txt

*(On macOS/Linux: `source .venv/bin/activate` and `pip install -r requirements.txt`.)*
### **2. Frontend Setup (from `frontend/`)**

```
powershell
```

cd frontend

Copy-Item .env.example .env

pnpm install

*(If using npm instead of pnpm, run `npm install`.)*

---
## **Environment Variables and Configuration**

The backend and frontend work locally out of the box with default values. Copy `frontend/.env.example` to `frontend/.env` to set `VITE_API_BASE_URL`, and optionally export any `SCAMSHIELD_*` backend variables in your shell without committing `.env` files:

| Variable                    | Default                     | Purpose                                                                 |
| --------------------------- | --------------------------- | ----------------------------------------------------------------------- |
| `SCAMSHIELD_MODEL_PATH`     | `artifacts/model.joblib`    | Path to serialized `scikit-learn`/`XGBoost` pipeline                    |
| `SCAMSHIELD_ARTIFACTS_DIR`  | `artifacts`                 | Directory containing evaluation, threshold, PR, and SHAP JSON artifacts |
| `SCAMSHIELD_DB_PATH`        | `data/scamshield.db`        | SQLite database file path created automatically at startup              |
| `SCAMSHIELD_CORS_ORIGINS`   | `http://127.0.0.1:3000,...` | Comma-separated allowed browser origins (`3000` and `5173`)             |
| `SCAMSHIELD_BATCH_MAX_ROWS` | `5000`                      | Maximum CSV rows accepted per `/api/score/batch` request                |
| `SCAMSHIELD_LOG_LEVEL`      | `INFO`                      | Backend logging verbosity                                               |
| `VITE_API_BASE_URL`         | `http://127.0.0.1:8000`     | FastAPI base URL read by `frontend/src/services/api.ts`                 |

---
## **How to Run the Application**
### **Run the Backend & Frontend Locally**

1. **Start the FastAPI backend** (from repository root):
   ```
   powershell
   ```
   uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000

   Swagger API docs will be available at **`http://127.0.0.1:8000/docs`**.
2. **Start the React frontend** (in a second terminal from `frontend/`):
   ```
   powershell
   ```
   cd frontend

   pnpm dev

   Open **`http://localhost:3000`** in your browser.
### **Optional: Retrain & Re-evaluate on PaySim**

If you download the PaySim dataset (`paysim.csv`, Kaggle Mobile Money Simulation) and place it at `data/raw/paysim.csv`:

```
powershell
```

python ml\check_data.py

python ml\train.py

python ml\evaluate.py

python ml\explain.py

---
## **API Documentation**

| Method | Endpoint                            | Description                                                                                                                   |
| ------ | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/api/health`                       | Model load status, SHAP readiness, SQLite health, eligible types, and policy thresholds                                       |
| `POST` | `/api/score`                        | Score a single payment (`type`, `amount`, `step`, `oldbalanceOrg`, `oldbalanceDest`), explain via TreeSHAP, and log to SQLite |
| `POST` | `/api/score/batch?format=json|csv` | Batch-score a UTF-8 CSV file (up to `5,000` rows) and return JSON or downloadable CSV                                         |
| `GET`  | `/api/metrics`                      | Held-out test metrics, confusion matrix, PR curve points, global SHAP importance, and split boundaries                        |
| `GET`  | `/api/threshold-curve`              | Validation-set metrics across thresholds `0.01` to `0.99`                                                                     |
| `GET`  | `/api/examples`                     | Synthetic preset payloads for testing high-risk, low-risk, and policy-routed flows                                            |
| `GET`  | `/api/stream?limit=50`              | Recent scored transactions from SQLite (`1–500` rows)                                                                         |
| `GET`  | `/api/analytics`                    | Aggregate SQLite KPIs, decision/type/risk-band distributions, and latest 24-point activity timeline                           |

---
## **Model Performance and Limitations**

- **Synthetic Dataset Caveat**: PaySim is a synthetic mobile-money simulation dataset. High benchmark scores (`0.9958` test PR-AUC) reflect patterns in simulated transactions and **do not** establish real-world banking or card-network performance.
- **Transaction Type Scope**: Only `TRANSFER` and `CASH_OUT` transactions are scored by XGBoost; `PAYMENT`, `CASH_IN`, and `DEBIT` always return `Approve` (`0.0` probability) under policy.
- **Decision-Support Only**: Risk scores and SHAP attributions are decision-support signals, not proof of fraud.
- **Current Repository Gaps**:      
  - No automated backend or frontend test suite (`tests/` is currently empty).
  - No user authentication or rate limiting on API endpoints; telemetry uses a single local SQLite file (`data/scamshield.db`).
  - `matplotlib`, `seaborn`, and `jupyter` are listed in `requirements.txt` for exploratory work, though no `.ipynb` notebooks are committed yet.
  - No root `.gitignore`, root `.env.example`, or `LICENSE` file is currently present in the project (adding a root `.gitignore` excluding `.venv/`, `data/raw/*.csv`, `data/*.db`, and `frontend/node_modules/`, plus an **MIT License**, is recommended before pushing).

---
## **Future Improvements**

- Add `pytest` unit/API integration tests (covering scoring, SHAP fallback, batch CSV validation, and SQLite persistence) and Vitest frontend component tests.
- Capture and commit UI screenshots under `docs/screenshots/`.
- Add probability calibration (e.g., isotonic/Platt scaling) and drift monitoring across incoming score distributions.
- Add API authentication, role-based analyst review workflows (confirming true/false positives in SQLite), and an explicit open-source `LICENSE`.

---
## **Author and Contact**
