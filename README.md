# FasalDesk — Fresh Produce Marketplace & Smart Mandi Exchange

**FasalDesk** is a full-stack agricultural produce marketplace and logistics platform connecting farmers, FPOs, and mandi vendors directly with hotels, commercial kitchens, households, and fleet delivery partners across India.

---

## Key Features

- **Role-Based Workspaces:** Dedicated dashboards for **Buyers** (Hotels, Kitchens & Households), **Produce Vendors** (Farmers & Mandi Suppliers), **Delivery Partners**, and **Operations Admin**.
- **Hybrid Per-Kg Mandi Rate Guide:** Combines live Government APMC mandi rates (`data.gov.in` / Agmarknet) and verified vendor averages with a 7-day price trend forecast across 38+ Indian vegetables, leafy greens, spices, and fruits.
- **Transit Freshness & Storage Advisor:** Evaluates produce shelf-life safety based on crop perishability, crate packaging (Ventilated Crates vs. Cold-Chain Box), ambient temperature, and morning delivery windows.
- **Automated Document Verification & Onboarding:** Verifies vendor compliance documents (FSSAI License, GST/Mandi/FPO ID) and fleet documents (Commercial DL, Vehicle RC), automatically issuing portal credentials and HTML email notifications via Gmail OAuth.
- **Multi-Vendor Scheduled Ordering & Live Tracking:** Supports flexible ordering from **500g to bulk kg** across multiple vendors in a single scheduled slot (`06:00 AM – 08:00 AM` Early Kitchen and afternoon/evening windows) with live delivery status updates.
- **Your Support AI Assistant:** Built-in conversational assistant that helps buyers, vendors, and drivers check live `₹/kg` rates, crate guidelines, order tracking, and verification status in plain English.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, Vite, JavaScript, Responsive CSS |
| **Backend API** | Node.js, Express.js, JWT Authentication, Google OAuth 2.0 |
| **AI & Forecasting Service** | Python, FastAPI, Uvicorn, Google Gemini API, Scikit-Learn, XGBoost |
| **Database** | PostgreSQL (Neon Serverless) |
| **External Integrations** | Govt. of India Agmarknet APMC API (`data.gov.in`), Gmail API |

---

## System Architecture

```text
React Client (Vite :5173)
        │
        ▼
Node.js + Express Gateway (:5000) ────► Neon PostgreSQL (Users, Produce, Orders, Docs)
        │
        ▼
Python FastAPI Service (:8000)
   ├── Hybrid Mandi Price Forecaster (Agmarknet APMC + ML 7-Day Curve)
   ├── Transit Freshness & Packaging Safety Scorer
   ├── Automated Document Verifier & Gmail Notification Engine
   └── Support AI Assistant (Zero-Downtime Local + Cloud Failover)