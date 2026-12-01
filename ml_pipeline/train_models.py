import os
import joblib
import numpy as np
import pandas as pd
import xgboost as xgb
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.metrics import mean_squared_error, mean_absolute_percentage_error, roc_auc_score, brier_score_loss

os.makedirs("models", exist_ok=True)

# 38+ Indian Vegetables, Leafy Greens, Spices & Fruits with realistic ₹/kg base rates & perishability
PRODUCE_CATALOG = {
    # Vegetables
    "Tomato (Tamatar)": {"base_kg": 24, "perishability": 0.85, "category": "Vegetables"},
    "Potato (Aloo)": {"base_kg": 18, "perishability": 0.20, "category": "Vegetables"},
    "Onion (Pyaz)": {"base_kg": 22, "perishability": 0.25, "category": "Vegetables"},
    "Okra (Bhindi)": {"base_kg": 38, "perishability": 0.78, "category": "Vegetables"},
    "Cauliflower (Phool Gobhi)": {"base_kg": 32, "perishability": 0.68, "category": "Vegetables"},
    "Cabbage (Patta Gobhi)": {"base_kg": 20, "perishability": 0.55, "category": "Vegetables"},
    "Brinjal (Baingan)": {"base_kg": 28, "perishability": 0.65, "category": "Vegetables"},
    "Bottle Gourd (Lauki)": {"base_kg": 22, "perishability": 0.60, "category": "Vegetables"},
    "Bitter Gourd (Karela)": {"base_kg": 42, "perishability": 0.62, "category": "Vegetables"},
    "Ridge Gourd (Turai)": {"base_kg": 34, "perishability": 0.70, "category": "Vegetables"},
    "Capsicum (Shimla Mirch)": {"base_kg": 46, "perishability": 0.65, "category": "Vegetables"},
    "Green Chilli (Hari Mirch)": {"base_kg": 48, "perishability": 0.60, "category": "Vegetables"},
    "Green Peas (Matar)": {"base_kg": 55, "perishability": 0.72, "category": "Vegetables"},
    "Carrot (Gajar)": {"base_kg": 30, "perishability": 0.45, "category": "Vegetables"},
    "Radish (Mooli)": {"base_kg": 18, "perishability": 0.55, "category": "Vegetables"},
    "Cucumber (Kheera)": {"base_kg": 24, "perishability": 0.74, "category": "Vegetables"},
    "Pumpkin (Kaddu)": {"base_kg": 20, "perishability": 0.30, "category": "Vegetables"},
    "French Beans": {"base_kg": 52, "perishability": 0.70, "category": "Vegetables"},
    "Taro Root (Arbi)": {"base_kg": 36, "perishability": 0.32, "category": "Vegetables"},
    "Drumstick (Sahjan)": {"base_kg": 58, "perishability": 0.58, "category": "Vegetables"},

    # Leafy Greens & Herbs
    "Spinach (Palak)": {"base_kg": 20, "perishability": 0.95, "category": "Leafy Greens"},
    "Fenugreek Leaves (Methi)": {"base_kg": 26, "perishability": 0.94, "category": "Leafy Greens"},
    "Coriander Leaves (Hara Dhaniya)": {"base_kg": 35, "perishability": 0.96, "category": "Leafy Greens"},
    "Mint Leaves (Pudina)": {"base_kg": 40, "perishability": 0.95, "category": "Leafy Greens"},

    # Spices & Aromatics
    "Ginger (Adrak)": {"base_kg": 85, "perishability": 0.28, "category": "Spices"},
    "Garlic (Lehsun)": {"base_kg": 135, "perishability": 0.18, "category": "Spices"},
    "Lemon (Nimbu)": {"base_kg": 65, "perishability": 0.42, "category": "Spices"},
    "Cumin (Jeera)": {"base_kg": 250, "perishability": 0.05, "category": "Spices"},

    # Fruits
    "Alphonso Mango (Aam)": {"base_kg": 140, "perishability": 0.78, "category": "Fruits"},
    "Kesar Mango (Aam)": {"base_kg": 115, "perishability": 0.76, "category": "Fruits"},
    "Banana (Kela)": {"base_kg": 36, "perishability": 0.80, "category": "Fruits"},
    "Apple (Seb)": {"base_kg": 130, "perishability": 0.40, "category": "Fruits"},
    "Pomegranate (Anar)": {"base_kg": 95, "perishability": 0.35, "category": "Fruits"},
    "Papaya (Papita)": {"base_kg": 34, "perishability": 0.75, "category": "Fruits"},
    "Watermelon (Tarbooz)": {"base_kg": 22, "perishability": 0.65, "category": "Fruits"},
    "Grapes (Angoor)": {"base_kg": 78, "perishability": 0.82, "category": "Fruits"},
    "Guava (Amrood)": {"base_kg": 44, "perishability": 0.68, "category": "Fruits"},
    "Orange (Santra)": {"base_kg": 54, "perishability": 0.48, "category": "Fruits"},
}


def generate_horticulture_dataset(n_samples: int = 6000, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)

    corridors = ["Udaipur", "Chittorgarh", "Kota", "Jaipur", "Jodhpur", "Nashik", "Indore"]
    grades = ["Grade A", "Grade B", "Export Premium"]
    packagings = ["Ventilated Crates", "Cold-Chain Box", "Gunny Bags", "Cardboard Cartons"]
    time_slots = [
        "06:00 AM - 08:00 AM (Early Kitchen)",
        "08:00 AM - 11:00 AM (Morning)",
        "04:00 PM - 07:00 PM (Evening)",
    ]

    crop_names = rng.choice(list(PRODUCE_CATALOG.keys()), size=n_samples)
    corridor_arr = rng.choice(corridors, size=n_samples)
    grade_arr = rng.choice(grades, size=n_samples, p=[0.55, 0.30, 0.15])
    pkg_arr = rng.choice(packagings, size=n_samples, p=[0.42, 0.20, 0.23, 0.15])
    slot_arr = rng.choice(time_slots, size=n_samples)

    month_arr = rng.integers(1, 13, size=n_samples)
    day_of_week = rng.integers(0, 7, size=n_samples)
    arrival_kg = rng.uniform(2000, 45000, size=n_samples)
    distance_km = rng.uniform(5, 320, size=n_samples)
    ambient_temp_c = rng.uniform(16, 44, size=n_samples)
    order_qty_kg = rng.uniform(1, 250, size=n_samples)

    base_kg_prices = np.array([PRODUCE_CATALOG[c]["base_kg"] for c in crop_names], dtype=float)
    perishability = np.array([PRODUCE_CATALOG[c]["perishability"] for c in crop_names], dtype=float)

    grade_mult = np.where(grade_arr == "Export Premium", 1.22, np.where(grade_arr == "Grade A", 1.0, 0.85))
    seasonal_mult = np.where(np.isin(month_arr, [5, 6, 7, 8]), 1.16, np.where(np.isin(month_arr, [12, 1, 2]), 0.92, 1.0))
    weekend_mult = np.where(np.isin(day_of_week, [4, 5, 6]), 1.06, 1.0)
    supply_effect = 1.0 - 0.12 * ((arrival_kg - 22000) / 23000.0)
    transport_per_kg = distance_km * 0.008

    noise = rng.normal(0, base_kg_prices * 0.035)
    spot_price_kg = np.maximum(
        6.0,
        base_kg_prices * grade_mult * seasonal_mult * weekend_mult * supply_effect + transport_per_kg + noise,
    )

    pkg_risk = np.select(
        [pkg_arr == "Cold-Chain Box", pkg_arr == "Ventilated Crates", pkg_arr == "Cardboard Cartons", pkg_arr == "Gunny Bags"],
        [-1.35, -0.55, 0.15, 1.15],
        default=0.0,
    )
    slot_heat_risk = np.where(slot_arr == "04:00 PM - 07:00 PM (Evening)", 0.55, np.where(slot_arr == "08:00 AM - 11:00 AM (Morning)", 0.15, -0.45))

    risk_logit = (
        -2.6
        + 2.4 * perishability
        + 0.0075 * distance_km
        + 0.085 * (ambient_temp_c - 24.0)
        + pkg_risk
        + slot_heat_risk
        + rng.normal(0, 0.35, size=n_samples)
    )
    spoilage_prob_true = 1.0 / (1.0 + np.exp(-risk_logit))
    spoiled_label = (rng.uniform(0, 1, size=n_samples) < spoilage_prob_true).astype(int)

    return pd.DataFrame(
        {
            "crop": crop_names,
            "corridor": corridor_arr,
            "grade": grade_arr,
            "packaging": pkg_arr,
            "time_slot": slot_arr,
            "month": month_arr,
            "day_of_week": day_of_week,
            "arrival_kg": np.round(arrival_kg, 1),
            "distance_km": np.round(distance_km, 1),
            "ambient_temp_c": np.round(ambient_temp_c, 1),
            "order_qty_kg": np.round(order_qty_kg, 1),
            "perishability_index": perishability,
            "spot_price_per_kg": np.round(spot_price_kg, 2),
            "spoiled": spoiled_label,
        }
    )


def train_and_export():
    print("1. Building FasalDesk 38-Crop Per-Kg Horticultural Dataset (6,000 records)...")
    df = generate_horticulture_dataset(n_samples=6000)

    # Model 1: Per-Kg Mandi Price Forecaster
    price_cat_cols = ["crop", "corridor", "grade"]
    price_num_cols = ["month", "day_of_week", "arrival_kg", "distance_km", "perishability_index"]

    price_preprocessor = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), price_cat_cols),
            ("num", "passthrough", price_num_cols),
        ]
    )

    X_price = df[price_cat_cols + price_num_cols]
    y_price = df["spot_price_per_kg"]

    Xp_train, Xp_test, yp_train, yp_test = train_test_split(X_price, y_price, test_size=0.20, random_state=42)
    Xp_train_enc = price_preprocessor.fit_transform(Xp_train)
    Xp_test_enc = price_preprocessor.transform(Xp_test)

    price_model = xgb.XGBRegressor(
        n_estimators=240,
        max_depth=5,
        learning_rate=0.06,
        subsample=0.85,
        colsample_bytree=0.85,
        random_state=42,
    )
    price_model.fit(Xp_train_enc, yp_train)

    price_preds = price_model.predict(Xp_test_enc)
    rmse = float(np.sqrt(mean_squared_error(yp_test, price_preds)))
    mape = float(mean_absolute_percentage_error(yp_test, price_preds) * 100)
    print(f"2. [Per-Kg Mandi Price Model] Test RMSE: ₹{rmse:.2f}/kg | Test MAPE: {mape:.2f}%")

    # Model 2: Transit Freshness & Spoilage Classifier
    spoil_cat_cols = ["crop", "packaging", "time_slot"]
    spoil_num_cols = ["distance_km", "ambient_temp_c", "order_qty_kg", "perishability_index"]

    spoil_preprocessor = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), spoil_cat_cols),
            ("num", "passthrough", spoil_num_cols),
        ]
    )

    X_spoil = df[spoil_cat_cols + spoil_num_cols]
    y_spoil = df["spoiled"]

    Xs_train, Xs_test, ys_train, ys_test = train_test_split(
        X_spoil, y_spoil, test_size=0.20, stratify=y_spoil, random_state=42
    )
    Xs_train_enc = spoil_preprocessor.fit_transform(Xs_train)
    Xs_test_enc = spoil_preprocessor.transform(Xs_test)

    spoilage_model = xgb.XGBClassifier(
        n_estimators=180,
        max_depth=4,
        learning_rate=0.05,
        subsample=0.85,
        colsample_bytree=0.85,
        eval_metric="logloss",
        random_state=42,
    )
    spoilage_model.fit(Xs_train_enc, ys_train)

    spoil_probs = spoilage_model.predict_proba(Xs_test_enc)[:, 1]
    roc_auc = float(roc_auc_score(ys_test, spoil_probs))
    brier = float(brier_score_loss(ys_test, spoil_probs))
    print(f"3. [Freshness Safety Model] Test ROC-AUC: {roc_auc:.4f} | Brier Score: {brier:.4f}")

    spoil_feature_names = list(spoil_preprocessor.get_feature_names_out())

    bundle = {
        "price_model": price_model,
        "price_preprocessor": price_preprocessor,
        "price_cat_cols": price_cat_cols,
        "price_num_cols": price_num_cols,
        "spoilage_model": spoilage_model,
        "spoilage_preprocessor": spoil_preprocessor,
        "spoil_cat_cols": spoil_cat_cols,
        "spoil_num_cols": spoil_num_cols,
        "spoil_feature_names": spoil_feature_names,
        "crop_metadata": PRODUCE_CATALOG,
        "metrics": {
            "price_rmse_kg": round(rmse, 2),
            "price_mape": round(mape, 2),
            "spoilage_roc_auc": round(roc_auc, 4),
            "spoilage_brier": round(brier, 4),
            "training_samples": len(df),
            "total_crops": len(PRODUCE_CATALOG),
        },
    }

    out_path = os.path.join("models", "fasaldesk_ml_bundle.joblib")
    joblib.dump(bundle, out_path)
    print(f"4. Saved updated Per-Kg ML bundle ({len(PRODUCE_CATALOG)} crops) to {out_path}")


if __name__ == "__main__":
    train_and_export()