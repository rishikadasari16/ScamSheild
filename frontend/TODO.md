# Scam Shield delivery outcomes

## Responsive product shell and navigation
- [ ] The application renders a professional shell with SCAM SHIELD branding, collapsible responsive sidebar, Overview, Score a Payment, Transaction Monitor, Model Performance, and How It Works navigation, system/API status, settings control, profile placeholder, breadcrumb, theme toggle, notification control, keyboard-accessible buttons, and smooth page transitions.

## Overview fraud intelligence dashboard
- [ ] The Overview page displays the welcome/system context, current model/API status, metric cards for total transactions analyzed, fraud detected, fraud detection rate, and average risk score; any unavailable metric is explicitly marked unavailable rather than presented as fabricated real data.
- [ ] The Overview page includes grounded or clearly labelled sample activity data, recent/high-risk/blocked transaction sections, and charts for activity over time, fraud versus legitimate distribution, transaction type distribution, and risk-level distribution.

## Score a Payment experience
- [ ] The Score a Payment page provides required fields for transaction type (`TRANSFER`, `CASH_OUT`, `PAYMENT`, `CASH_IN`, `DEBIT`), amount, step, sender previous balance, and receiver previous balance.
- [ ] The scoring form rejects missing required values and negative amount, step, or balances, then calls the real FastAPI `POST /api/score` endpoint only after the user clicks Analyze Transaction.
- [ ] The scoring experience shows loading and API error states, displays the actual response including risk score, decision, latency, request ID, reasons, transaction summary, and recommended action, and never fabricates a successful response or SHAP reason.
- [ ] The score result uses an animated circular gauge and decision colors for Approve, Step-up Verification, and Block. High-risk and normal example buttons populate the specified inputs without automatically submitting; Custom Transaction resets to an editable form.
- [ ] Transaction types outside TRANSFER and CASH_OUT visibly explain the backend auto-approval behavior when the returned API response provides that context.

## Transaction Monitor
- [ ] The monitor displays transaction stream rows with type, amount, risk score, decision, timestamp, and status; supports search, decision/type filters, amount/risk sorting, row detail inspection, high-risk highlighting, and pause/resume.
- [ ] The monitor connects to `GET /api/stream` only when available and clearly labels local simulation mode when the backend stream endpoint is unavailable; simulated rows are never presented as real backend transactions.

## Model Performance and methodology
- [ ] Model Performance requests available `/api/metrics` and `/api/threshold-curve` data and shows clean unavailable states for missing endpoints instead of invented metrics.
- [ ] Model Performance can render available PR-AUC, precision, recall, F1, confusion matrix, precision-recall, feature importance, threshold, and fraud/legitimate visualizations, with an interactive threshold control when supported.
- [ ] The page explains lower versus higher threshold trade-offs and includes PaySim/synthetic-data, real-world generalization, and decision-support limitations.
- [ ] How It Works presents a visual pipeline for Transaction Input, Feature Engineering, Machine Learning Prediction, Risk Scoring, Decision Engine, and Explainability, plus feature engineering, methodology, dataset, architecture, and limitations.

## API, quality, and delivery
- [ ] API code is centralized in `src/services/api.ts`, uses `VITE_API_BASE_URL`, typed request/response interfaces, timeouts, connection checks, loading/error/empty states, and does not modify the existing Python backend.
- [ ] The frontend has no broken routes, TypeScript/build errors, or console errors; `public/manus-routes.json` lists all five application routes; desktop, tablet, and mobile layouts remain usable.
