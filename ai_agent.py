import os
import re
import time
import uuid
import json
import html as html_lib
import base64
import secrets
import string
import traceback
from decimal import Decimal
from datetime import date, datetime, timezone, timedelta
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.base import MIMEBase
from email import encoders

import joblib
import numpy as np
import pandas as pd
import xgboost as xgb
import bcrypt
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google import genai
from google.genai import types
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build

load_dotenv()

app = FastAPI(title="FasalDesk Smart Produce & Support AI Engine")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DATABASE_URL = os.getenv("DATABASE_URL", "")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET", "")

gemini_client = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None

GEMINI_MODELS = [
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-2.0-flash",
]

MODEL_PATH = os.path.join("models", "fasaldesk_ml_bundle.joblib")
ML_BUNDLE = joblib.load(MODEL_PATH) if os.path.exists(MODEL_PATH) else None


def generate_with_fallback(contents, config=None):
    if not gemini_client:
        raise RuntimeError("GEMINI_API_KEY is missing in .env")

    last_err = None
    for model_name in GEMINI_MODELS:
        for attempt in range(2):
            try:
                return gemini_client.models.generate_content(
                    model=model_name,
                    contents=contents,
                    config=config,
                )
            except Exception as e:
                last_err = e
                err_str = str(e)
                if any(code in err_str for code in ("503", "UNAVAILABLE", "429", "RESOURCE_EXHAUSTED", "DEADLINE_EXCEEDED")):
                    time.sleep(0.5 * (attempt + 1))
                    continue
                if any(code in err_str for code in ("404", "NOT_FOUND", "not supported")):
                    break
                raise
    raise last_err


def get_db():
    if not DATABASE_URL:
        raise RuntimeError("DATABASE_URL is missing in .env")
    dsn = DATABASE_URL
    if "neon.tech" in dsn and "sslmode=" not in dsn:
        sep = "&" if "?" in dsn else "?"
        dsn = f"{dsn}{sep}sslmode=require"
    return psycopg2.connect(dsn, cursor_factory=RealDictCursor, connect_timeout=10)


def serialize_value(val):
    if isinstance(val, Decimal):
        return float(val)
    if isinstance(val, (date, datetime)):
        return val.isoformat()
    return val


def clean_rows(rows):
    return [{k: serialize_value(v) for k, v in dict(row).items()} for row in rows]


def get_ist_timestamp() -> str:
    ist = timezone(timedelta(hours=5, minutes=30))
    return datetime.now(ist).strftime("%d %b %Y, %I:%M %p IST")


def safe_float(val, default: float) -> float:
    try:
        if val is None or val == "":
            return default
        num = float(val)
        return num if np.isfinite(num) else default
    except (TypeError, ValueError):
        return default


def get_gmail_service(conn):
    with conn.cursor() as cur:
        cur.execute("SELECT value FROM system_settings WHERE key = 'gmail_refresh_token'")
        row = cur.fetchone()
        if not row:
            raise RuntimeError("GMAIL_NOT_CONNECTED")
        refresh_token = row["value"]

    creds = Credentials(
        token=None,
        refresh_token=refresh_token,
        token_uri="https://oauth2.googleapis.com/token",
        client_id=GOOGLE_CLIENT_ID,
        client_secret=GOOGLE_CLIENT_SECRET,
        scopes=["https://www.googleapis.com/auth/gmail.send"],
    )
    return build("gmail", "v1", credentials=creds)


def send_templated_email(conn, to_email: str, subject: str, html_body: str, attachment: dict = None):
    service = get_gmail_service(conn)
    msg = MIMEMultipart("mixed")
    msg["From"] = "FasalDesk <fasaldesk.ops@gmail.com>"
    msg["To"] = to_email
    msg["Reply-To"] = "fasaldesk.ops@gmail.com"
    msg["Subject"] = subject
    msg["X-Entity-Ref-ID"] = str(uuid.uuid4())

    alt_part = MIMEMultipart("alternative")
    stripped = re.sub(r"<br\s*/?>", "\n", html_body, flags=re.IGNORECASE)
    stripped = re.sub(r"</p>|</div>|</li>|</tr>", "\n", stripped, flags=re.IGNORECASE)
    stripped = re.sub(r"<[^>]+>", " ", stripped)
    plain_text = re.sub(r"[ \t]+", " ", html_lib.unescape(stripped))
    plain_text = re.sub(r"\n{3,}", "\n\n", plain_text).strip()

    alt_part.attach(MIMEText(plain_text, "plain", "utf-8"))
    alt_part.attach(MIMEText(html_body, "html", "utf-8"))
    msg.attach(alt_part)

    if attachment and attachment.get("bytes"):
        part = MIMEBase("application", "octet-stream")
        part.set_payload(attachment["bytes"])
        encoders.encode_base64(part)
        part.add_header(
            "Content-Disposition",
            f'attachment; filename="{attachment.get("filename", "document.pdf")}"',
        )
        msg.attach(part)

    raw = base64.urlsafe_b64encode(msg.as_bytes()).decode("utf-8")
    service.users().messages().send(userId="me", body={"raw": raw}).execute()


def generate_portal_password(length: int = 10) -> str:
    alphabet = string.ascii_uppercase + string.digits
    code = "".join(secrets.choice(alphabet) for _ in range(length))
    return f"FD-{code[:5]}-{code[5:]}"


CROP_ALIASES = {
    "tamatar": "Tomato (Tamatar)",
    "tomato": "Tomato (Tamatar)",
    "aloo": "Potato (Aloo)",
    "potato": "Potato (Aloo)",
    "pyaz": "Onion (Pyaz)",
    "onion": "Onion (Pyaz)",
    "bhindi": "Okra (Bhindi)",
    "okra": "Okra (Bhindi)",
    "gobhi": "Cauliflower (Phool Gobhi)",
    "cauliflower": "Cauliflower (Phool Gobhi)",
    "patta gobhi": "Cabbage (Patta Gobhi)",
    "cabbage": "Cabbage (Patta Gobhi)",
    "baingan": "Brinjal (Baingan)",
    "brinjal": "Brinjal (Baingan)",
    "lauki": "Bottle Gourd (Lauki)",
    "karela": "Bitter Gourd (Karela)",
    "turai": "Ridge Gourd (Turai)",
    "shimla": "Capsicum (Shimla Mirch)",
    "capsicum": "Capsicum (Shimla Mirch)",
    "mirch": "Green Chilli (Hari Mirch)",
    "chilli": "Green Chilli (Hari Mirch)",
    "matar": "Green Peas (Matar)",
    "peas": "Green Peas (Matar)",
    "gajar": "Carrot (Gajar)",
    "carrot": "Carrot (Gajar)",
    "mooli": "Radish (Mooli)",
    "kheera": "Cucumber (Kheera)",
    "cucumber": "Cucumber (Kheera)",
    "kaddu": "Pumpkin (Kaddu)",
    "palak": "Spinach (Palak)",
    "spinach": "Spinach (Palak)",
    "methi": "Fenugreek Leaves (Methi)",
    "dhaniya": "Coriander Leaves (Hara Dhaniya)",
    "coriander": "Coriander Leaves (Hara Dhaniya)",
    "pudina": "Mint Leaves (Pudina)",
    "adrak": "Ginger (Adrak)",
    "ginger": "Ginger (Adrak)",
    "lehsun": "Garlic (Lehsun)",
    "garlic": "Garlic (Lehsun)",
    "nimbu": "Lemon (Nimbu)",
    "lemon": "Lemon (Nimbu)",
    "jeera": "Cumin (Jeera)",
    "aam": "Alphonso Mango (Aam)",
    "mango": "Alphonso Mango (Aam)",
    "kela": "Banana (Kela)",
    "banana": "Banana (Kela)",
    "seb": "Apple (Seb)",
    "apple": "Apple (Seb)",
    "anar": "Pomegranate (Anar)",
    "pomegranate": "Pomegranate (Anar)",
    "papita": "Papaya (Papita)",
    "papaya": "Papaya (Papita)",
    "tarbooz": "Watermelon (Tarbooz)",
    "watermelon": "Watermelon (Tarbooz)",
    "angoor": "Grapes (Angoor)",
    "grapes": "Grapes (Angoor)",
    "amrood": "Guava (Amrood)",
    "guava": "Guava (Amrood)",
    "santra": "Orange (Santra)",
    "orange": "Orange (Santra)",
}


def normalize_crop_name(raw_crop: str) -> str:
    if not ML_BUNDLE:
        return "Tomato (Tamatar)"
    meta = ML_BUNDLE["crop_metadata"]
    low = (raw_crop or "").strip().lower()
    if not low:
        return "Tomato (Tamatar)"
    for k in meta.keys():
        if low == k.lower() or low in k.lower() or k.lower() in low:
            return k
    for key, val in CROP_ALIASES.items():
        if key in low and val in meta:
            return val
    return "Tomato (Tamatar)"


def extract_all_crops(text: str) -> list[str]:
    if not ML_BUNDLE:
        return ["Tomato (Tamatar)"]
    meta = ML_BUNDLE["crop_metadata"]
    low = (text or "").lower()
    found = []
    for key, canonical in CROP_ALIASES.items():
        if re.search(rf"\b{re.escape(key)}s?\b", low) and canonical in meta and canonical not in found:
            found.append(canonical)
    return found


def run_price_forecast(
    crop: str = "Tomato (Tamatar)",
    corridor: str = "Udaipur",
    grade: str = "Grade A",
    arrival_kg: float = 22000.0,
    distance_km: float = 40.0,
    target_date_str: str = "",
) -> dict:
    if not ML_BUNDLE:
        raise RuntimeError("Rate model not loaded. Run python ml_pipeline/train_models.py first.")

    matched_crop = normalize_crop_name(crop)
    clean_corridor = (corridor or "Udaipur").strip() or "Udaipur"
    clean_grade = (grade or "Grade A").strip() or "Grade A"
    clean_arrival = safe_float(arrival_kg, 22000.0)
    clean_dist = safe_float(distance_km, 40.0)

    perish = ML_BUNDLE["crop_metadata"][matched_crop]["perishability"]
    today = date.today()
    day_names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

    rows = []
    dates_list = []
    for offset in range(7):
        d = today + timedelta(days=offset)
        dates_list.append(d)
        rows.append(
            {
                "crop": matched_crop,
                "corridor": clean_corridor,
                "grade": clean_grade,
                "month": d.month,
                "day_of_week": d.weekday(),
                "arrival_kg": clean_arrival,
                "distance_km": clean_dist,
                "perishability_index": float(perish),
            }
        )

    df_in = pd.DataFrame(rows)
    X_enc = ML_BUNDLE["price_preprocessor"].transform(df_in)
    preds = ML_BUNDLE["price_model"].predict(X_enc)

    curve = []
    for d, p in zip(dates_list, preds):
        val = round(float(p), 2)
        curve.append(
            {
                "date": d.isoformat(),
                "day_name": day_names[d.weekday()],
                "predicted_per_kg": val,
            }
        )

    today_rate = curve[0]["predicted_per_kg"]
    target_idx = 3
    if target_date_str:
        for idx, item in enumerate(curve):
            if item["date"] == target_date_str:
                target_idx = idx
                break

    target_item = curve[target_idx]
    pct_change = round(((target_item["predicted_per_kg"] - today_rate) / max(today_rate, 1.0)) * 100, 1)

    if pct_change > 2.0:
        buyer_advice = f"Rates may rise +{pct_change}% by {target_item['day_name']}. Good time to lock today's ₹{today_rate}/kg rate."
        vendor_advice = f"Mandi demand looks stronger (+{pct_change}%) toward {target_item['day_name']}; consider splitting your harvest slots."
    elif pct_change < -2.0:
        buyer_advice = f"Rates may ease {pct_change}% by {target_item['day_name']}. You can schedule bulk delivery later this week."
        vendor_advice = f"Higher mandi arrivals expected ({pct_change}% dip); list today's stock early for better returns."
    else:
        buyer_advice = "Mandi prices look steady over the next 7 days. Schedule delivery as per your kitchen requirement."
        vendor_advice = "Steady mandi rates across the week; Grade-A ventilated crate packing attracts faster orders."

    return {
        "crop": matched_crop,
        "corridor": clean_corridor,
        "grade": clean_grade,
        "today_rate_per_kg": today_rate,
        "target_date": target_item["date"],
        "target_rate_per_kg": target_item["predicted_per_kg"],
        "pct_change": pct_change,
        "buyer_advice": buyer_advice,
        "vendor_advice": vendor_advice,
        "seven_day_curve": curve,
    }


def run_spoilage_assessment(
    crop: str = "Tomato (Tamatar)",
    packaging: str = "Ventilated Crates",
    time_slot: str = "06:00 AM - 08:00 AM (Early Kitchen)",
    distance_km: float = 40.0,
    ambient_temp_c: float = 30.0,
    order_qty_kg: float = 25.0,
) -> dict:
    if not ML_BUNDLE:
        raise RuntimeError("Freshness model not loaded. Run python ml_pipeline/train_models.py first.")

    matched_crop = normalize_crop_name(crop)
    clean_pkg = (packaging or "Ventilated Crates").strip() or "Ventilated Crates"
    clean_slot = (time_slot or "06:00 AM - 08:00 AM (Early Kitchen)").strip()
    clean_dist = safe_float(distance_km, 40.0)
    clean_temp = safe_float(ambient_temp_c, 30.0)
    clean_qty = safe_float(order_qty_kg, 25.0)

    perish = ML_BUNDLE["crop_metadata"][matched_crop]["perishability"]

    df_in = pd.DataFrame(
        [
            {
                "crop": matched_crop,
                "packaging": clean_pkg,
                "time_slot": clean_slot,
                "distance_km": clean_dist,
                "ambient_temp_c": clean_temp,
                "order_qty_kg": clean_qty,
                "perishability_index": float(perish),
            }
        ]
    )

    X_enc = ML_BUNDLE["spoilage_preprocessor"].transform(df_in)
    prob = float(ML_BUNDLE["spoilage_model"].predict_proba(X_enc)[0, 1])
    risk_pct = round(prob * 100, 1)
    freshness_safe_pct = round(max(5.0, 100.0 - risk_pct), 1)

    feature_names = ML_BUNDLE["spoil_feature_names"]
    dmat = xgb.DMatrix(X_enc, feature_names=feature_names)
    contribs = ML_BUNDLE["spoilage_model"].get_booster().predict(dmat, pred_contribs=True)[0][:-1]

    top_idx = np.argsort(np.abs(contribs))[::-1][:4]
    factors = []
    for idx in top_idx:
        raw_name = feature_names[idx].replace("num__", "").replace("cat__", "").replace("_", " ").title()
        val = round(float(contribs[idx]), 2)
        factors.append(
            {
                "factor": raw_name,
                "impact": val,
                "status": "Needs Care" if val > 0 else "Freshness Protected",
            }
        )

    if freshness_safe_pct >= 75:
        band = "High Freshness Safe"
        mitigation = "Great transit setup! Produce will arrive crisp and fresh in your chosen morning slot."
    elif freshness_safe_pct >= 50:
        band = "Moderate Care Needed"
        mitigation = "Use stackable Ventilated Crates (max 20-22 kg per crate) and avoid afternoon heat delays."
    else:
        band = "Extra Cooling Recommended"
        mitigation = "Switch from Gunny Bags to Ventilated Crates or Cold-Chain Box and choose the 06:00 AM - 08:00 AM Early Kitchen slot."

    return {
        "crop": matched_crop,
        "freshness_safe_pct": freshness_safe_pct,
        "spoilage_risk_pct": risk_pct,
        "safety_band": band,
        "mitigation": mitigation,
        "key_factors": factors,
    }


DEFAULT_STORAGE_GUIDES = [
    {
        "id": 1,
        "topic": "Summer Crates & Soft Vegetables Handling",
        "source": "FasalDesk Post-Harvest Care",
        "content": "Pack tomatoes, okra (bhindi), and capsicum in stackable ventilated plastic crates (max 20-22 kg per crate) at 12-15°C. Avoid gunny bags in summer to prevent heat bruising.",
    },
    {
        "id": 2,
        "topic": "Leafy Greens (Palak, Methi, Dhaniya) Cooling",
        "source": "FasalDesk Cold-Chain Guide",
        "content": "Pre-cool leafy greens quickly after harvest, store at 2-4°C with high humidity, and schedule morning delivery in the 06:00 AM - 08:00 AM slot.",
    },
    {
        "id": 3,
        "topic": "Vendor & Fleet Compliance Requirements",
        "source": "FasalDesk Onboarding Policy",
        "content": "Vendors require a 14-digit FSSAI license and GST/Mandi/FPO ID; delivery partners require a Commercial DL and Vehicle RC.",
    },
]


def run_semantic_rag_search(query_text: str, top_k: int = 3) -> dict:
    chunks = []
    if gemini_client:
        try:
            emb_res = gemini_client.models.embed_content(
                model="gemini-embedding-001",
                contents=query_text,
                config=types.EmbedContentConfig(output_dimensionality=768),
            )
            arr = np.array(emb_res.embeddings[0].values, dtype=float)
            norm = np.linalg.norm(arr)
            if norm > 0:
                arr = arr / norm
            vec_str = "[" + ",".join(f"{x:.6f}" for x in arr.tolist()) + "]"

            conn = get_db()
            try:
                with conn.cursor() as cur:
                    cur.execute(
                        """
                        SELECT id, topic, source, content,
                               ROUND((1 - (embedding <=> %s::vector))::numeric, 4) AS similarity
                        FROM knowledge_chunks
                        ORDER BY embedding <=> %s::vector ASC
                        LIMIT %s
                        """,
                        (vec_str, vec_str, top_k),
                    )
                    chunks = clean_rows(cur.fetchall())
            finally:
                conn.close()
        except Exception:
            chunks = []

    if not chunks:
        chunks = DEFAULT_STORAGE_GUIDES[:top_k]

    context_block = "\n\n".join([f"[{c['topic']} - {c['source']}]: {c['content']}" for c in chunks])
    try:
        synth = generate_with_fallback(
            contents=(
                "You are FasalDesk's Produce Quality & Compliance Advisor. "
                "Answer clearly in simple, practical English without any technical jargon.\n\n"
                f"Guidelines:\n{context_block}\n\nUser Question: {query_text}"
            ),
            config=types.GenerateContentConfig(temperature=0.2),
        )
        answer_text = synth.text or chunks[0]["content"]
    except Exception:
        answer_text = "\n\n".join([f"• {c['topic']}: {c['content']}" for c in chunks])

    return {
        "query": query_text,
        "answer": answer_text,
        "guides": chunks,
    }


def dispatch_welcome_email_for_user(user_id: int, is_returning: bool = False) -> dict:
    conn = get_db()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT * FROM users WHERE id = %s", (user_id,))
            user = cur.fetchone()
            if not user:
                return {"sent": False, "error": "User not found"}

        safe_name = html_lib.escape(user["name"] or "Member")
        role_title = {
            "buyer": "Buyer (Hotel, Kitchen & Household)",
            "vendor": "Produce Vendor (Farmer, FPO & Mandi Supplier)",
            "delivery": "Delivery Partner (Fleet & Logistics)",
        }.get(user["role"], "Member")

        now_ist = get_ist_timestamp()
        status_badge = "Verified Member" if user["admin_verified"] else "Explorer Mode (Free Preview)"

        if is_returning:
            subject = f"Welcome Back to FasalDesk, {user['name']}!"
            badge_text = "WELCOME BACK TO FASALDESK"
            headline = f"Welcome back, {safe_name}!"
            intro_line = (
                f"You signed in to your <strong>{role_title}</strong> workspace on <strong>{now_ist}</strong>. "
                "Your live fresh produce market, per-kg mandi rate guide, and scheduled deliveries are ready."
            )
        else:
            subject = f"Welcome to FasalDesk, {user['name']}!"
            badge_text = "WELCOME TO FASALDESK"
            headline = f"Welcome to FasalDesk, {safe_name}!"
            intro_line = (
                f"Your Google sign-in succeeded on <strong>{now_ist}</strong>, and your <strong>{role_title}</strong> workspace is now ready."
            )

        html = f"""
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 580px; margin: 0 auto; background: #ffffff; border: 1.5px solid #cfe6d4; border-radius: 16px; overflow: hidden;">
          <div style="background: #15803d; padding: 20px 26px; color: #ffffff;">
            <div style="font-size: 11px; font-weight: 700; letter-spacing: 0.8px; opacity: 0.9;">{badge_text}</div>
            <div style="font-size: 22px; font-weight: 800; margin-top: 4px;">FasalDesk Fresh Produce Exchange</div>
          </div>
          <div style="padding: 26px; color: #163322;">
            <h2 style="margin: 0 0 10px; font-size: 19px; color: #133220;">{headline}</h2>
            <p style="margin: 0 0 16px; font-size: 14.5px; line-height: 1.65; color: #365242;">{intro_line}</p>
            <div style="background: #f3faf5; border: 1px solid #cce5d2; border-radius: 12px; padding: 14px 18px; margin-bottom: 18px;">
              <div style="font-size: 12px; color: #52705e; font-weight: 700; text-transform: uppercase;">Workspace Summary</div>
              <p style="margin: 6px 0 0; font-size: 14px; color: #133220;">
                <strong>Workspace Role:</strong> {role_title}<br/>
                <strong>Account Status:</strong> {status_badge}<br/>
                <strong>Sign-In Time:</strong> {now_ist}
              </p>
            </div>
            <p style="margin: 18px 0 0; font-size: 13.5px; color: #52705e; border-top: 1px solid #e4efe7; padding-top: 14px;">
              Need help anytime? Open <strong>Your Support AI</strong> inside your dashboard or reply to this email.<br/><br/>
              Best regards,<br/>
              <strong style="color: #15803d;">FasalDesk Operations Team</strong>
            </p>
          </div>
        </div>
        """

        send_templated_email(conn, user["email"], subject, html)
        return {"sent": True, "to": user["email"], "type": "welcome_back" if is_returning else "welcome"}
    except Exception as e:
        return {"sent": False, "error": str(e)}
    finally:
        conn.close()


def dispatch_legalities_email_for_user(user_id: int) -> dict:
    conn = get_db()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT * FROM users WHERE id = %s", (user_id,))
            user = cur.fetchone()
            if not user:
                return {"sent": False, "error": "User not found"}

        role = user["role"]
        safe_name = html_lib.escape(user["name"] or "Member")
        raw_company = user["company_name"] or "Your Organization"
        safe_company = html_lib.escape(raw_company)
        email = user["email"]
        now_ist = get_ist_timestamp()

        if role == "vendor":
            subject = f"FasalDesk Vendor Verification Checklist — {raw_company}"
            html = f"""
            <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 580px; margin: 0 auto; background: #ffffff; border: 1.5px solid #cfe6d4; border-radius: 16px; overflow: hidden;">
              <div style="background: #15803d; padding: 18px 24px; color: #ffffff;">
                <div style="font-size: 11px; font-weight: 700; letter-spacing: 0.8px;">VENDOR VERIFICATION CHECKLIST</div>
                <div style="font-size: 20px; font-weight: 800; margin-top: 4px;">FasalDesk Member Onboarding</div>
              </div>
              <div style="padding: 24px; color: #163322; font-size: 14.5px; line-height: 1.65;">
                <p>Hello <strong>{safe_name}</strong>,</p>
                <p>We received your profile details for <strong>{safe_company}</strong> ({now_ist}). Please upload your FSSAI License, GST/Mandi/FPO Certificate, and ID proof in Step 2 of your dashboard.</p>
                <p style="margin-top: 18px; color: #52705e;">Best regards,<br/><strong style="color: #15803d;">FasalDesk Compliance Team</strong></p>
              </div>
            </div>
            """
        elif role == "delivery":
            subject = f"FasalDesk Delivery Partner Legalities — {raw_company}"
            html = f"""
            <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 580px; margin: 0 auto; background: #ffffff; border: 1.5px solid #bae6fd; border-radius: 16px; overflow: hidden;">
              <div style="background: #0284c7; padding: 18px 24px; color: #ffffff;">
                <div style="font-size: 11px; font-weight: 700; letter-spacing: 0.8px;">DELIVERY PARTNER CHECKLIST</div>
                <div style="font-size: 20px; font-weight: 800; margin-top: 4px;">FasalDesk Fleet Onboarding</div>
              </div>
              <div style="padding: 24px; color: #163322; font-size: 14.5px; line-height: 1.65;">
                <p>Hello <strong>{safe_name}</strong>,</p>
                <p>Thank you for registering <strong>{safe_company}</strong> ({now_ist}). Please upload your Commercial Driving License (DL) and Vehicle RC in Step 2 of your dashboard.</p>
                <p style="margin-top: 18px; color: #52705e;">Best regards,<br/><strong style="color: #0284c7;">FasalDesk Fleet Operations</strong></p>
              </div>
            </div>
            """
        else:
            subject = f"Verified Buyer Membership Active — {raw_company}"
            html = f"""
            <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 580px; margin: 0 auto; background: #ffffff; border: 1.5px solid #cfe6d4; border-radius: 16px; overflow: hidden;">
              <div style="background: #15803d; padding: 18px 24px; color: #ffffff;">
                <div style="font-size: 11px; font-weight: 700; letter-spacing: 0.8px;">VERIFIED MEMBER ACTIVATED</div>
                <div style="font-size: 20px; font-weight: 800; margin-top: 4px;">FasalDesk Fresh Produce Exchange</div>
              </div>
              <div style="padding: 24px; color: #163322; font-size: 14.5px; line-height: 1.65;">
                <p>Hello <strong>{safe_name}</strong>,</p>
                <p>Your buyer membership for <strong>{safe_company}</strong> is now verified and active on FasalDesk ({now_ist}).</p>
                <p style="margin-top: 18px; color: #52705e;">Best regards,<br/><strong style="color: #15803d;">FasalDesk Operations Team</strong></p>
              </div>
            </div>
            """

        send_templated_email(conn, email, subject, html)
        return {"sent": True, "to": email}
    except Exception as e:
        return {"sent": False, "error": str(e)}
    finally:
        conn.close()


class UserEvent(BaseModel):
    user_id: int
    is_returning: bool = False


class DocumentVerifyEvent(BaseModel):
    document_id: int


class PriceForecastRequest(BaseModel):
    crop: str = "Tomato (Tamatar)"
    corridor: str = "Udaipur"
    grade: str = "Grade A"
    arrival_kg: float = 22000.0
    distance_km: float = 40.0
    target_date: str = ""


class SpoilageRiskRequest(BaseModel):
    crop: str = "Tomato (Tamatar)"
    packaging: str = "Ventilated Crates"
    time_slot: str = "06:00 AM - 08:00 AM (Early Kitchen)"
    distance_km: float = 40.0
    ambient_temp_c: float = 30.0
    order_qty_kg: float = 25.0


class RagSearchRequest(BaseModel):
    query: str
    top_k: int = 3


class ChatMessageItem(BaseModel):
    sender: str
    text: str


class ChatRequest(BaseModel):
    message: str
    role: str = "visitor"
    user_id: int | None = None
    history: list[ChatMessageItem] = []


@app.get("/health")
def health():
    return {"status": "ok", "service": "FasalDesk Smart Produce & Support AI", "ml_loaded": ML_BUNDLE is not None}


@app.get("/agent/ml/status")
def ml_and_rag_status():
    return {"ready": ML_BUNDLE is not None, "supported_crops": list(ML_BUNDLE["crop_metadata"].keys()) if ML_BUNDLE else []}


@app.post("/agent/ml/predict-price")
def api_predict_price(req: PriceForecastRequest):
    return run_price_forecast(req.crop, req.corridor, req.grade, req.arrival_kg, req.distance_km, req.target_date)


@app.post("/agent/ml/predict-spoilage")
def api_predict_spoilage(req: SpoilageRiskRequest):
    return run_spoilage_assessment(req.crop, req.packaging, req.time_slot, req.distance_km, req.ambient_temp_c, req.order_qty_kg)


@app.post("/agent/rag/search")
def api_rag_search(req: RagSearchRequest):
    return run_semantic_rag_search(req.query, req.top_k)


@app.post("/agent/send-welcome-email")
def send_welcome_email(payload: UserEvent):
    return dispatch_welcome_email_for_user(payload.user_id, is_returning=payload.is_returning)


@app.post("/agent/send-legalities-email")
def send_legalities_email(payload: UserEvent):
    return dispatch_legalities_email_for_user(payload.user_id)


@app.post("/agent/verify-document")
def verify_document_with_ai(payload: DocumentVerifyEvent):
    conn = get_db()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT d.*, u.name, u.email, u.role, u.company_name, u.gst_or_fpo_id, u.location, u.business_size
                FROM verification_documents d
                JOIN users u ON d.user_id = u.id
                WHERE d.id = %s
                """,
                (payload.document_id,),
            )
            doc = cur.fetchone()
            if not doc:
                raise HTTPException(status_code=404, detail="Document not found")

        file_bytes = base64.b64decode(doc["file_base64"])
        mime_type = doc["mime_type"] or "application/pdf"
        safe_name = html_lib.escape(doc["name"] or "Applicant")
        raw_company = doc["company_name"] or "Your Organization"
        safe_company = html_lib.escape(raw_company)

        prompt = f"""
        Inspect the attached uploaded document for a {doc['role'].upper()} applicant.
        Name: {doc['name']}, Organization: {raw_company}, Declared ID: {doc['gst_or_fpo_id']}, Type: {doc['doc_type']}.
        Verify it is a legible license, certificate, RC, or official ID.
        Respond ONLY in valid JSON:
        {{"approved": true or false, "extracted_id": "visible ID or Not clearly visible", "reason": "1-2 sentence explanation"}}
        """

        ai_response = generate_with_fallback(
            contents=[types.Part.from_bytes(data=file_bytes, mime_type=mime_type), prompt],
            config=types.GenerateContentConfig(response_mime_type="application/json"),
        )

        raw_json = re.sub(r"^```(?:json)?|```$", "", (ai_response.text or "").strip(), flags=re.MULTILINE).strip()
        try:
            verdict = json.loads(raw_json)
        except Exception:
            verdict = {"approved": False, "extracted_id": "Not clearly visible", "reason": "Could not read document clearly."}

        approved = bool(verdict.get("approved", False))
        reason = str(verdict.get("reason", "Document review completed."))
        extracted_id = str(verdict.get("extracted_id", ""))

        with conn.cursor() as cur:
            cur.execute(
                "UPDATE verification_documents SET ai_status = %s, ai_remarks = %s, extracted_id = %s WHERE id = %s",
                ("approved" if approved else "rejected", reason, extracted_id, doc["id"]),
            )
            if approved:
                plain_password = generate_portal_password()
                pw_hash = bcrypt.hashpw(plain_password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")
                cur.execute(
                    "UPDATE users SET admin_verified = TRUE, is_verified = TRUE, password_hash = %s, verification_note = %s WHERE id = %s",
                    (pw_hash, f"Verified ({extracted_id}): {reason}", doc["user_id"]),
                )
                conn.commit()
                confirm_html = f"""
                <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #86efac; border-radius: 14px; padding: 22px;">
                  <h3 style="color: #15803d;">Verified Member Approved — {safe_company}</h3>
                  <p>Hello <strong>{safe_name}</strong>, your membership is now active.</p>
                  <p><strong>Login Email:</strong> {html_lib.escape(doc['email'])}<br/><strong>Portal Password:</strong> {plain_password}</p>
                </div>
                """
                send_templated_email(conn, doc["email"], f"FasalDesk Verified Member Approved — {raw_company}", confirm_html)
            else:
                cur.execute("UPDATE users SET verification_note = %s WHERE id = %s", (f"Document Update Needed: {reason}", doc["user_id"]))
                conn.commit()

        return {"approved": approved, "reason": reason, "extracted_id": extracted_id}
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        conn.close()


def build_local_fallback_reply(user_msg: str, user_id: int | None, role: str) -> str:
    low = user_msg.lower()

    if any(k in low for k in ("verif", "status", "account", "profile", "document", "fssai", "license", "rc")):
        if not user_id:
            return "Hello! Please sign in with Google, then click 'Become a Verified Member' to complete your profile and verification."
        conn = get_db()
        try:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT name, role, upi_id, profile_completed, admin_verified FROM users WHERE id = %s",
                    (user_id,),
                )
                prof = cur.fetchone()
                cur.execute(
                    "SELECT doc_type, ai_status, ai_remarks FROM verification_documents WHERE user_id = %s ORDER BY created_at DESC LIMIT 3",
                    (user_id,),
                )
                docs = cur.fetchall()
            if not prof:
                return "Hello! Please refresh your workspace to load your account status."
            status_str = "Verified Member (Active)" if prof["admin_verified"] else "Explorer Mode (Pending Verification)"
            lines = [
                f"Hello {prof['name']}! Here is your current verification status:",
                f"• Role: {prof['role'].upper()}",
                f"• Status: {status_str}",
                f"• Profile & UPI Details: {'Completed' if prof['profile_completed'] else 'Pending'}",
            ]
            if docs:
                for d in docs:
                    lines.append(f"• Document ({d['doc_type']}): {d['ai_status'].upper()} — {d['ai_remarks'] or 'Reviewed'}")
            elif not prof["admin_verified"]:
                lines.append("• Next Step: Open 'Become a Verified Member' in the top tabs to complete Step 1 and upload your document.")
            return "\n".join(lines)
        finally:
            conn.close()

    if any(k in low for k in ("order", "track", "gps", "delivery", "pickup", "route", "fd-")):
        if not user_id:
            return "Hello! Please sign in to view your scheduled orders and live delivery updates."
        conn = get_db()
        try:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT o.order_code, o.status, COALESCE(o.quantity_kg, o.quantity_quintals) AS quantity_kg,
                           o.total_amount, o.scheduled_date, o.scheduled_time, o.live_location_text, p.title
                    FROM orders o JOIN products p ON o.product_id = p.id
                    WHERE o.buyer_id = %s OR o.vendor_id = %s OR o.delivery_partner_id = %s
                    ORDER BY o.created_at DESC LIMIT 5
                    """,
                    (user_id, user_id, user_id),
                )
                rows = cur.fetchall()
            if not rows:
                return "Hello! You have no scheduled orders yet. Browse 'Fresh Market' to order from 500g to bulk kg."
            lines = ["Here are your recent scheduled orders:"]
            for r in rows:
                lines.append(f"• {r['order_code']} — {r['title']} ({r['quantity_kg']} kg) | ₹{r['total_amount']} | {r['live_location_text'] or r['status']}")
            return "\n".join(lines)
        finally:
            conn.close()

    if any(k in low for k in ("crate", "summer", "fresh", "spoil", "pack", "storage", "store", "temp", "heat")):
        crops = extract_all_crops(user_msg) or ["Tomato (Tamatar)"]
        assess = run_spoilage_assessment(crop=crops[0], packaging="Ventilated Crates", ambient_temp_c=34.0)
        return (
            f"Best Crate & Summer Handling Tips ({assess['crop']}):\n\n"
            f"• Safe Arrival Score: {assess['freshness_safe_pct']}% ({assess['safety_band']})\n"
            f"• Recommended Crates: Stackable Ventilated Plastic Crates (max 20–22 kg per crate) or Cold-Chain Boxes; avoid gunny bags in hot weather.\n"
            f"• Best Slot: 06:00 AM - 08:00 AM (Early Kitchen) to avoid afternoon heat.\n"
            f"• Tip: {assess['mitigation']}"
        )

    matched_crops = extract_all_crops(user_msg)
    if not matched_crops:
        matched_crops = ["Tomato (Tamatar)", "Okra (Bhindi)", "Onion (Pyaz)", "Potato (Aloo)"]

    lines = ["Hello! Here are today's fair mandi rates (₹ / kg) and 3-day outlook (Udaipur Corridor):"]
    for c in matched_crops[:4]:
        fc = run_price_forecast(crop=c, corridor="Udaipur", grade="Grade A")
        trend = f"+{fc['pct_change']}%" if fc["pct_change"] >= 0 else f"{fc['pct_change']}%"
        lines.append(f"• {fc['crop']}: ₹{fc['today_rate_per_kg']} / kg today (3-day outlook: ₹{fc['target_rate_per_kg']} / kg, {trend})")
    first_fc = run_price_forecast(crop=matched_crops[0], corridor="Udaipur", grade="Grade A")
    lines.append(f"\nTip: {first_fc['vendor_advice'] if role == 'vendor' else first_fc['buyer_advice']}")
    return "\n".join(lines)


@app.post("/agent/chat")
def support_chatbot(payload: ChatRequest):
    user_msg = (payload.message or "").strip()
    if not user_msg:
        return {"reply": "Hello! Please ask about today's per-kg vegetable & fruit rates, crate tips, or order tracking."}

    current_user_id = payload.user_id
    current_role = payload.role or "visitor"

    def check_seven_day_mandi_rates(crop: str = "Tomato (Tamatar)", corridor: str = "Udaipur", grade: str = "Grade A") -> dict:
        """Get Today and 7-day mandi price trend in ₹/kg and practical buying/selling advice."""
        return run_price_forecast(crop=crop or "Tomato (Tamatar)", corridor=corridor or "Udaipur", grade=grade or "Grade A")

    def check_freshness_and_transit_safety(crop: str = "Tomato (Tamatar)", packaging: str = "Ventilated Crates", ambient_temp_c: float = 30.0) -> dict:
        """Check freshness safety score (%) and packaging/timing tips for safe produce delivery."""
        return run_spoilage_assessment(crop=crop or "Tomato (Tamatar)", packaging=packaging or "Ventilated Crates", ambient_temp_c=safe_float(ambient_temp_c, 30.0))

    def lookup_storage_and_compliance_guide(question: str) -> dict:
        """Look up cold-chain storage temperatures, crate tips, and FSSAI/fleet document guidelines."""
        return run_semantic_rag_search(query_text=question or "fresh vegetable storage tips", top_k=3)

    try:
        system_instruction = (
            "You are 'Your Support AI' on FasalDesk. Never use technical jargon (no XGBoost, TreeSHAP, SHAP, pgvector, RAG). "
            "Always quote prices in ₹/kg and use clean 'Hello'/'Welcome' greetings."
        )
        conversation_contents = [
            types.Content(role="user", parts=[types.Part.from_text(text=user_msg)])
        ]
        response = generate_with_fallback(
            contents=conversation_contents,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                tools=[check_seven_day_mandi_rates, check_freshness_and_transit_safety, lookup_storage_and_compliance_guide],
                temperature=0.25,
            ),
        )
        return {"reply": response.text or build_local_fallback_reply(user_msg, current_user_id, current_role)}
    except Exception:
        return {"reply": build_local_fallback_reply(user_msg, current_user_id, current_role)}