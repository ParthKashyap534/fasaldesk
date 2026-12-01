import os
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

gemini_client = genai.Client(api_key=GEMINI_API_KEY)

KNOWLEDGE_DOCS = [
    {
        "topic": "FSSAI & Vendor Compliance Rules",
        "source": "FasalDesk Compliance Manual v2.1",
        "content": (
            "All fresh produce vendors, FPOs, and sabzi mandi aggregators selling on FasalDesk must hold a valid "
            "14-digit FSSAI Registration or State/Central License. Vendors supplying bulk lots to commercial hotels "
            "and restaurants must also provide a valid GSTIN or Mandi Samiti License for tax-compliant invoicing. "
            "Produce must be free from artificial ripening agents like calcium carbide and synthetic wax coatings."
        ),
    },
    {
        "topic": "Commercial Fleet & Cold-Chain Legalities",
        "source": "FasalDesk Logistics SOP",
        "content": (
            "Delivery partners operating pickup trucks, tempos, or refrigerated vans must submit a valid Commercial "
            "Driving License (LMV-TR or HMV), Commercial Vehicle Registration Certificate (RC), and active third-party "
            "or comprehensive motor insurance. For multi-stop hotel pickups, vehicles must be sanitized before loading "
            "and must broadcast live GPS checkpoints at every vendor stop."
        ),
    },
    {
        "topic": "Tomato Post-Harvest Handling & Shelf Life",
        "source": "ICAR Horticulture Cold-Chain Guide",
        "content": (
            "Fresh red and breaker-stage tomatoes have high respiration rates and bruise easily in gunny bags. "
            "Always transport tomatoes in stackable Ventilated Plastic Crates (20-25 kg max per crate) to prevent "
            "compression damage. Optimal storage temperature is 12°C to 15°C at 85-90% relative humidity, extending "
            "shelf life to 7-10 days. Avoid afternoon transit above 34°C without ventilated crates."
        ),
    },
    {
        "topic": "Leafy Greens & Capsicum Transit Protection",
        "source": "ICAR Horticulture Cold-Chain Guide",
        "content": (
            "Leafy vegetables such as spinach, coriander, and fenugreek lose moisture rapidly and wilt within 6 hours "
            "at ambient temperatures above 30°C. Schedule deliveries in the Early Kitchen slot (06:00 AM - 08:00 AM) "
            "using perforated liners inside ventilated crates or cold-chain boxes at 2°C to 5°C. Capsicum requires "
            "7°C to 10°C and must never be packed in tight jute sacks."
        ),
    },
    {
        "topic": "Onion, Potato & Root Crop Storage Norms",
        "source": "APMC Mandi Quality Standards",
        "content": (
            "Cured onions and potatoes tolerate ambient transport well in breathable mesh or gunny bags, provided "
            "they are kept dry and away from direct rain or high humidity. Onions require 65-70% relative humidity "
            "with strong airflow to prevent neck rot and sprouting. Potatoes should be stored in dark, cool conditions "
            "(8°C to 12°C) to prevent greening and solanine buildup."
        ),
    },
    {
        "topic": "Alphonso Mango & Pomegranate Ripening & Packaging",
        "source": "APEDA Fruit Export & Hotel Supply Guide",
        "content": (
            "Alphonso and Kesar mangoes must be harvested at 75-80% maturity and packed in cushioned corrugated "
            "cardboard cartons with paper dividers to avoid sap burn and bruising. Store at 13°C to avoid chilling "
            "injury. Pomegranates have a sturdy rind and last 2-3 weeks in ventilated cartons at 7°C to 10°C."
        ),
    },
    {
        "topic": "Hotel & Bulk Buyer Procurement & Settlement Policy",
        "source": "FasalDesk Marketplace Terms",
        "content": (
            "Hotels, resorts, and individual household buyers can combine produce from multiple verified vendors "
            "into a single Zomato-style scheduled delivery slot. Payouts to vendors and delivery partners are settled "
            "directly via verified UPI ID or NEFT/IMPS bank transfer upon confirmed delivery at the buyer's gate."
        ),
    },
]


def embed_text(text: str) -> list[float]:
    res = gemini_client.models.embed_content(
        model="gemini-embedding-001",
        contents=text,
        config=types.EmbedContentConfig(output_dimensionality=768),
    )
    return res.embeddings[0].values


def run_ingestion():
    conn = psycopg2.connect(DATABASE_URL, cursor_factory=RealDictCursor)
    try:
        with conn.cursor() as cur:
            print("1. Enabling pgvector extension in Neon PostgreSQL...")
            cur.execute("CREATE EXTENSION IF NOT EXISTS vector;")

            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS knowledge_chunks (
                    id SERIAL PRIMARY KEY,
                    topic VARCHAR(150) NOT NULL,
                    source VARCHAR(150) NOT NULL,
                    content TEXT NOT NULL,
                    embedding vector(768) NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
                """
            )
            cur.execute("TRUNCATE TABLE knowledge_chunks RESTART IDENTITY;")

            print("2. Generating 768-dim Gemini Embeddings & Storing in Neon pgvector...")
            for doc in KNOWLEDGE_DOCS:
                full_text = f"{doc['topic']} ({doc['source']}): {doc['content']}"
                vec = embed_text(full_text)
                vec_str = "[" + ",".join(f"{x:.6f}" for x in vec) + "]"
                cur.execute(
                    """
                    INSERT INTO knowledge_chunks (topic, source, content, embedding)
                    VALUES (%s, %s, %s, %s::vector)
                    """,
                    (doc["topic"], doc["source"], doc["content"], vec_str),
                )
                print(f"   Indexed: {doc['topic']}")

        conn.commit()
        print("3. RAG Knowledge Base successfully indexed in Neon PostgreSQL!")
    finally:
        conn.close()


if __name__ == "__main__":
    run_ingestion()