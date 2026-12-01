import { useState, useEffect, useRef } from 'react';
import './App.css';

// 38+ Indian Vegetables, Leafy Greens, Spices & Fruits with curated studio photos & category mapping
const INDIAN_PRODUCE_LIST = [
  // Vegetables
  { name: 'Tomato (Tamatar)', category: 'Vegetables', photo: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=600&q=80', color: '#ef4444' },
  { name: 'Potato (Aloo)', category: 'Vegetables', photo: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=600&q=80', color: '#d97706' },
  { name: 'Onion (Pyaz)', category: 'Vegetables', photo: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?auto=format&fit=crop&w=600&q=80', color: '#9333ea' },
  { name: 'Okra (Bhindi)', category: 'Vegetables', photo: 'https://images.unsplash.com/photo-1425543103986-22abb7d7e8d2?auto=format&fit=crop&w=600&q=80', color: '#16a34a' },
  { name: 'Cauliflower (Phool Gobhi)', category: 'Vegetables', photo: 'https://images.unsplash.com/photo-1568584711075-3d021a7c3ca3?auto=format&fit=crop&w=600&q=80', color: '#15803d' },
  { name: 'Cabbage (Patta Gobhi)', category: 'Vegetables', photo: 'https://images.unsplash.com/photo-1594282486552-05b4d80fbb9f?auto=format&fit=crop&w=600&q=80', color: '#22c55e' },
  { name: 'Brinjal (Baingan)', category: 'Vegetables', photo: 'https://images.unsplash.com/photo-1615484477778-ca3b77940c25?auto=format&fit=crop&w=600&q=80', color: '#6b21a8' },
  { name: 'Bottle Gourd (Lauki)', category: 'Vegetables', photo: 'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?auto=format&fit=crop&w=600&q=80', color: '#4ade80' },
  { name: 'Bitter Gourd (Karela)', category: 'Vegetables', photo: 'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?auto=format&fit=crop&w=600&q=80', color: '#15803d' },
  { name: 'Ridge Gourd (Turai)', category: 'Vegetables', photo: 'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?auto=format&fit=crop&w=600&q=80', color: '#16a34a' },
  { name: 'Capsicum (Shimla Mirch)', category: 'Vegetables', photo: 'https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?auto=format&fit=crop&w=600&q=80', color: '#16a34a' },
  { name: 'Green Chilli (Hari Mirch)', category: 'Vegetables', photo: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=600&q=80', color: '#15803d' },
  { name: 'Green Peas (Matar)', category: 'Vegetables', photo: 'https://images.unsplash.com/photo-1587735243615-c03f25aaff15?auto=format&fit=crop&w=600&q=80', color: '#22c55e' },
  { name: 'Carrot (Gajar)', category: 'Vegetables', photo: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=600&q=80', color: '#f97316' },
  { name: 'Radish (Mooli)', category: 'Vegetables', photo: 'https://images.unsplash.com/photo-1590868309235-ea34bed7bd7f?auto=format&fit=crop&w=600&q=80', color: '#e11d48' },
  { name: 'Cucumber (Kheera)', category: 'Vegetables', photo: 'https://images.unsplash.com/photo-1604977042946-1eecc30f269e?auto=format&fit=crop&w=600&q=80', color: '#16a34a' },
  { name: 'Pumpkin (Kaddu)', category: 'Vegetables', photo: 'https://images.unsplash.com/photo-1570586437263-ab629fccc818?auto=format&fit=crop&w=600&q=80', color: '#ea580c' },
  { name: 'French Beans', category: 'Vegetables', photo: 'https://images.unsplash.com/photo-1567375698348-5d9d5ae99de0?auto=format&fit=crop&w=600&q=80', color: '#15803d' },
  { name: 'Taro Root (Arbi)', category: 'Vegetables', photo: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=600&q=80', color: '#92400e' },
  { name: 'Drumstick (Sahjan)', category: 'Vegetables', photo: 'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?auto=format&fit=crop&w=600&q=80', color: '#16a34a' },

  // Leafy Greens
  { name: 'Spinach (Palak)', category: 'Leafy Greens', photo: 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=600&q=80', color: '#15803d' },
  { name: 'Fenugreek Leaves (Methi)', category: 'Leafy Greens', photo: 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=600&q=80', color: '#16a34a' },
  { name: 'Coriander Leaves (Hara Dhaniya)', category: 'Leafy Greens', photo: 'https://images.unsplash.com/photo-1588879460618-9249e7d947d1?auto=format&fit=crop&w=600&q=80', color: '#16a34a' },
  { name: 'Mint Leaves (Pudina)', category: 'Leafy Greens', photo: 'https://images.unsplash.com/photo-1628556270448-4d4e4148e1b1?auto=format&fit=crop&w=600&q=80', color: '#059669' },

  // Spices & Aromatics
  { name: 'Ginger (Adrak)', category: 'Spices', photo: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=600&q=80', color: '#d97706' },
  { name: 'Garlic (Lehsun)', category: 'Spices', photo: 'https://images.unsplash.com/photo-1540148426945-6cf22a6b2383?auto=format&fit=crop&w=600&q=80', color: '#78716c' },
  { name: 'Lemon (Nimbu)', category: 'Spices', photo: 'https://images.unsplash.com/photo-1590502593747-42a996133562?auto=format&fit=crop&w=600&q=80', color: '#eab308' },
  { name: 'Cumin (Jeera)', category: 'Spices', photo: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=600&q=80', color: '#92400e' },

  // Fruits
  { name: 'Alphonso Mango (Aam)', category: 'Fruits', photo: 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=600&q=80', color: '#f59e0b' },
  { name: 'Kesar Mango (Aam)', category: 'Fruits', photo: 'https://images.unsplash.com/photo-1601493700631-2b16ec4b4716?auto=format&fit=crop&w=600&q=80', color: '#f97316' },
  { name: 'Banana (Kela)', category: 'Fruits', photo: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=600&q=80', color: '#eab308' },
  { name: 'Apple (Seb)', category: 'Fruits', photo: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=600&q=80', color: '#dc2626' },
  { name: 'Pomegranate (Anar)', category: 'Fruits', photo: 'https://images.unsplash.com/photo-1615485925600-97237c4fc1ec?auto=format&fit=crop&w=600&q=80', color: '#be123c' },
  { name: 'Papaya (Papita)', category: 'Fruits', photo: 'https://images.unsplash.com/photo-1517282009859-f000ec3b26fe?auto=format&fit=crop&w=600&q=80', color: '#ea580c' },
  { name: 'Watermelon (Tarbooz)', category: 'Fruits', photo: 'https://images.unsplash.com/photo-1589984662646-e7b2e4962f18?auto=format&fit=crop&w=600&q=80', color: '#e11d48' },
  { name: 'Grapes (Angoor)', category: 'Fruits', photo: 'https://images.unsplash.com/photo-1537640538966-79f369143f8f?auto=format&fit=crop&w=600&q=80', color: '#65a30d' },
  { name: 'Guava (Amrood)', category: 'Fruits', photo: 'https://images.unsplash.com/photo-1536511132770-e5058c7e8c46?auto=format&fit=crop&w=600&q=80', color: '#22c55e' },
  { name: 'Orange (Santra)', category: 'Fruits', photo: 'https://images.unsplash.com/photo-1547514701-42782101795e?auto=format&fit=crop&w=600&q=80', color: '#f97316' },
];

function getDefaultStudioPhoto(title) {
  const low = (title || '').toLowerCase();
  const found = INDIAN_PRODUCE_LIST.find(
    (item) => item.name.toLowerCase() === low || low.includes(item.name.split(' ')[0].toLowerCase())
  );
  return found ? found.photo : INDIAN_PRODUCE_LIST[0].photo;
}

function makeFallbackSvgDataUrl(label) {
  const safe = (label || 'Fresh Produce').slice(0, 26);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360">
    <rect width="600" height="360" fill="#e7f6eb"/>
    <circle cx="300" cy="155" r="64" fill="#15803d"/>
    <path d="M300 91 C315 62 348 64 358 84 C334 94 316 94 300 91 Z" fill="#22c55e"/>
    <text x="300" y="268" font-family="Arial, sans-serif" font-size="24" font-weight="bold" fill="#122e1e" text-anchor="middle">${safe}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function BrandLeafIcon({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <circle cx="22" cy="30" r="11" fill="#16A34A" />
      <circle cx="42" cy="30" r="11" fill="#15803D" />
      <circle cx="32" cy="22" r="13" fill="#22C55E" />
    </svg>
  );
}

// =========================================================================
// CLEAN, JARGON-FREE SMART INSIGHT VIEWS (7-DAY RATE, FRESHNESS, STORAGE)
// =========================================================================
function SevenDayRateForecastView({ defaultCrop = 'Tomato (Tamatar)' }) {
  const [crop, setCrop] = useState(defaultCrop);
  const [corridor, setCorridor] = useState('Udaipur');
  const [grade, setGrade] = useState('Grade A');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchForecast = async (c = crop, city = corridor, gr = grade) => {
    setLoading(true);
    try {
      const res = await fetch('/api/ai/predict-price', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ crop: c, corridor: city, grade: gr }),
      });
      if (res.ok) setResult(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForecast();
  }, []);

  const maxRate = result ? Math.max(...result.seven_day_curve.map((x) => x.predicted_per_kg), 1) : 1;

  return (
    <div className="panel-card">
      <div className="brand-badge">LIVE PER-KG MANDI RATE GUIDE</div>
      <h3>7-Day Mandi Rate Forecast (₹ / kg)</h3>
      <p className="muted">Check today's fair per-kg mandi rate and expected 7-day movement across major supply mandis.</p>

      <div className="form-grid-2">
        <div className="form-group">
          <label>Vegetable or Fruit</label>
          <select
            value={crop}
            onChange={(e) => {
              setCrop(e.target.value);
              fetchForecast(e.target.value, corridor, grade);
            }}
          >
            {INDIAN_PRODUCE_LIST.map((item) => (
              <option key={item.name} value={item.name}>{item.name}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Mandi City</label>
          <select
            value={corridor}
            onChange={(e) => {
              setCorridor(e.target.value);
              fetchForecast(crop, e.target.value, grade);
            }}
          >
            {['Udaipur', 'Chittorgarh', 'Kota', 'Jaipur', 'Jodhpur', 'Nashik', 'Indore'].map((city) => (
              <option key={city}>{city}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Quality Grade</label>
          <select
            value={grade}
            onChange={(e) => {
              setGrade(e.target.value);
              fetchForecast(crop, corridor, e.target.value);
            }}
          >
            <option>Grade A</option>
            <option>Export Premium</option>
            <option>Grade B</option>
          </select>
        </div>
      </div>

      {loading && <p className="muted">Checking latest 7-day mandi rates...</p>}

      {result && (
        <div className="lot-meta" style={{ marginTop: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 12, color: '#526e5d', fontWeight: 700 }}>TODAY'S FAIR MANDI RATE</div>
              <div style={{ fontSize: 25, fontWeight: 800, color: '#14532d' }}>₹{result.today_rate_per_kg} / kg</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: '#526e5d', fontWeight: 700 }}>EXPECTED 3-DAY RATE ({result.target_date})</div>
              <div style={{ fontSize: 25, fontWeight: 800 }}>
                ₹{result.target_rate_per_kg} / kg{' '}
                <span className={`status-badge ${result.pct_change > 0 ? 'warn' : ''}`}>
                  {result.pct_change >= 0 ? `+${result.pct_change}%` : `${result.pct_change}%`}
                </span>
              </div>
            </div>
          </div>

          <div className="success-banner" style={{ marginBottom: 14 }}>
            <div><strong>For Buyers:</strong> {result.buyer_advice}</div>
            <div style={{ marginTop: 4 }}><strong>For Vendors:</strong> {result.vendor_advice}</div>
          </div>

          {result.seven_day_curve.map((pt) => (
            <div key={pt.date} className="forecast-bar-row">
              <strong>{pt.date.slice(5)} ({pt.day_name})</strong>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${Math.round((pt.predicted_per_kg / maxRate) * 100)}%` }} />
              </div>
              <span style={{ textAlign: 'right', fontWeight: 800 }}>₹{pt.predicted_per_kg} / kg</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function FreshnessCheckView() {
  const [form, setForm] = useState({
    crop: 'Tomato (Tamatar)',
    packaging: 'Ventilated Crates',
    time_slot: '06:00 AM - 08:00 AM (Early Kitchen)',
    distance_km: 40,
    ambient_temp_c: 30,
  });
  const [result, setResult] = useState(null);

  const checkSafety = async (nextForm = form) => {
    const res = await fetch('/api/ai/predict-spoilage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nextForm),
    });
    if (res.ok) setResult(await res.json());
  };

  useEffect(() => {
    checkSafety();
  }, []);

  return (
    <div className="split-2col">
      <div className="panel-card">
        <div className="brand-badge">TRANSIT & PACKAGING CHECKER</div>
        <h3>Freshness &amp; Safe Arrival Check</h3>
        <p className="muted">Choose your produce, crate type, and delivery slot to see how fresh your order will arrive.</p>

        <div className="form-group">
          <label>Select Produce</label>
          <select
            value={form.crop}
            onChange={(e) => {
              const nf = { ...form, crop: e.target.value };
              setForm(nf);
              checkSafety(nf);
            }}
          >
            {INDIAN_PRODUCE_LIST.map((item) => (
              <option key={item.name} value={item.name}>{item.name}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Crate / Packaging Type</label>
          <select
            value={form.packaging}
            onChange={(e) => {
              const nf = { ...form, packaging: e.target.value };
              setForm(nf);
              checkSafety(nf);
            }}
          >
            <option>Ventilated Crates</option>
            <option>Cold-Chain Box</option>
            <option>Cardboard Cartons</option>
            <option>Gunny Bags</option>
          </select>
        </div>

        <div className="form-group">
          <label>Delivery Time Slot</label>
          <select
            value={form.time_slot}
            onChange={(e) => {
              const nf = { ...form, time_slot: e.target.value };
              setForm(nf);
              checkSafety(nf);
            }}
          >
            <option>06:00 AM - 08:00 AM (Early Kitchen)</option>
            <option>08:00 AM - 11:00 AM (Morning)</option>
            <option>04:00 PM - 07:00 PM (Evening)</option>
          </select>
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label>Route Distance (km)</label>
            <input
              type="number"
              value={form.distance_km}
              onChange={(e) => {
                const nf = { ...form, distance_km: Number(e.target.value) };
                setForm(nf);
                checkSafety(nf);
              }}
            />
          </div>
          <div className="form-group">
            <label>Weather Temperature (°C)</label>
            <input
              type="number"
              value={form.ambient_temp_c}
              onChange={(e) => {
                const nf = { ...form, ambient_temp_c: Number(e.target.value) };
                setForm(nf);
                checkSafety(nf);
              }}
            />
          </div>
        </div>
      </div>

      <div className="panel-card" style={{ textAlign: 'center' }}>
        <div className="brand-badge">SAFE ARRIVAL SCORE</div>
        {result && (
          <>
            <div
              className="gauge-ring"
              style={{
                borderColor: result.freshness_safe_pct >= 75 ? '#15803d' : result.freshness_safe_pct >= 50 ? '#d97706' : '#dc2626',
              }}
            >
              <div style={{ fontSize: 28, fontWeight: 800 }}>{result.freshness_safe_pct}%</div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#526e5d' }}>Freshness Safe</div>
            </div>

            <span className={`status-badge ${result.freshness_safe_pct >= 75 ? '' : 'warn'}`}>{result.safety_band}</span>
            <p style={{ marginTop: 12, fontSize: 14, lineHeight: 1.6 }}>{result.mitigation}</p>

            <div style={{ textAlign: 'left', marginTop: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#526e5d', marginBottom: 8 }}>KEY QUALITY FACTORS:</div>
              {result.key_factors.map((f, idx) => (
                <div key={idx} className={`factor-chip ${f.status === 'Freshness Protected' ? 'safe' : 'warn'}`}>
                  <span>{f.factor}</span>
                  <strong>{f.status}</strong>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function StorageGuideView() {
  const [query, setQuery] = useState('How should fresh tomatoes and leafy greens be packed and stored in summer?');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const searchGuide = async (e, qOverride) => {
    if (e) e.preventDefault();
    const q = qOverride || query;
    if (!q.trim()) return;
    if (qOverride) setQuery(qOverride);
    setLoading(true);
    try {
      const res = await fetch('/api/ai/rag-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, top_k: 3 }),
      });
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="panel-card">
      <div className="brand-badge">COLD-CHAIN, PACKAGING & COMPLIANCE ADVISOR</div>
      <h3>Storage &amp; Quality Guide</h3>
      <p className="muted">Ask any question about vegetable shelf life, crate packing, FSSAI rules, or hotel settlement policies.</p>

      <form onSubmit={searchGuide}>
        <div className="form-group">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask about storage temperature, crate packing, or FSSAI documents..."
          />
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          {[
            'How to keep tomatoes and spinach fresh in hot weather?',
            'What documents do vendors and delivery drivers need?',
            'Best storage temperature for potatoes, onions, and mangoes?',
          ].map((tip) => (
            <button
              key={tip}
              type="button"
              className="btn-secondary"
              style={{ fontSize: 12, padding: '5px 11px' }}
              onClick={() => searchGuide(null, tip)}
            >
              {tip}
            </button>
          ))}
        </div>
        <button className="btn-primary" style={{ maxWidth: 230 }} disabled={loading}>
          {loading ? 'Finding Best Guidance...' : 'Get Storage & Quality Advice'}
        </button>
      </form>

      {data && (
        <div style={{ marginTop: 18 }}>
          <div className="success-banner" style={{ whiteSpace: 'pre-wrap' }}>
            <strong>Recommended Practice:</strong>
            <div style={{ marginTop: 6, fontWeight: 500 }}>{data.answer}</div>
          </div>
          <div className="form-grid-2">
            {data.guides.map((g) => (
              <div key={g.id} className="lot-meta">
                <strong>{g.topic}</strong>
                <div style={{ fontSize: 11.5, color: '#526e5d', marginBottom: 6 }}>{g.source}</div>
                <div>{g.content}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// FLOATING "YOUR SUPPORT AI" (ZERO TECHNICAL JARGON)
// =========================================================================
function YourSupportAI({ user }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: 'Hello! I am Your Support AI on FasalDesk. Ask me about today’s per-kg vegetable & fruit rates, freshness & crate tips, order tracking, or verification.',
    },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);

  const quickPrompts =
    user?.role === 'vendor'
      ? ["Today's Tomato & Bhindi rate per kg", 'Check my verification status', 'Best crates for summer delivery']
      : user?.role === 'buyer'
      ? ['Show fresh vegetables under ₹40/kg', '7-day Tomato rate trend in Udaipur', 'Track my scheduled orders']
      : user?.role === 'delivery'
      ? ['Show my active pickup stops', 'What license & RC files are needed?', 'Crate care tips for leafy greens']
      : ['Check today’s per-kg mandi rates', 'How to keep vegetables fresh in transit?', 'What documents do vendors need?'];

  const sendText = async (textToSend) => {
    const text = (textToSend || '').trim();
    if (!text || busy) return;
    const updatedHistory = [...messages, { sender: 'user', text }];
    setMessages(updatedHistory);
    setInput('');
    setBusy(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          role: user?.role || 'visitor',
          user_id: user?.id || null,
          history: updatedHistory.slice(-8),
        }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { sender: 'bot', text: data.reply }]);
    } catch {
      setMessages((prev) => [...prev, { sender: 'bot', text: 'Connection issue. Please try again in a moment.' }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button className="chatbot-fab" onClick={() => setOpen(!open)}>
        {open ? 'Close Support' : 'Your Support AI'}
      </button>
      {open && (
        <div className="chatbot-window">
          <div className="chatbot-header">
            <span>Your Support AI</span>
            <span style={{ fontSize: 11.5, opacity: 0.9 }}>● Online</span>
          </div>
          <div className="chatbot-messages">
            {messages.map((m, i) => (
              <div key={i} className={`chat-msg ${m.sender}`}>{m.text}</div>
            ))}
            {busy && <div className="chat-msg bot">Checking live rates &amp; details...</div>}
          </div>
          <div style={{ padding: '6px 10px', background: '#f1f8f2', borderTop: '1px solid #e1efe3', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {quickPrompts.map((qp, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => sendText(qp)}
                style={{
                  background: '#ffffff',
                  border: '1px solid #bce3c5',
                  borderRadius: 999,
                  padding: '4px 9px',
                  fontSize: 11,
                  fontWeight: 600,
                  color: '#166534',
                  cursor: 'pointer',
                }}
              >
                {qp}
              </button>
            ))}
          </div>
          <form
            className="chatbot-input-row"
            onSubmit={(e) => {
              e.preventDefault();
              sendText(input);
            }}
          >
            <input placeholder="Message Your Support AI..." value={input} onChange={(e) => setInput(e.target.value)} />
            <button className="btn-primary" style={{ width: 'auto', padding: '8px 14px' }}>Send</button>
          </form>
        </div>
      )}
    </>
  );
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('fd_token') || '');
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('fd_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [showPortalLogin, setShowPortalLogin] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [toast, setToast] = useState({ type: '', text: '' });

  // Membership Profile State
  const [profileForm, setProfileForm] = useState({
    buyer_type: 'hotel',
    company_name: '',
    business_size: '',
    gst_or_fpo_id: '',
    bank_account_no: '',
    ifsc_code: '',
    upi_id: '',
    address_line: '',
    city: '',
    state: 'Rajasthan',
    pincode: '',
    phone: '',
  });

  // Document Upload State
  const [docType, setDocType] = useState('FSSAI License Certificate');
  const [docFile, setDocFile] = useState(null);
  const [myDocs, setMyDocs] = useState([]);
  const [verifyingDoc, setVerifyingDoc] = useState(false);

  // Dashboard Data
  const [activeTab, setActiveTab] = useState('primary');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [adminData, setAdminData] = useState(null);
  const [gmailStatus, setGmailStatus] = useState({ connected: false, redirect_uri: '' });

  // Buyer Market Search, Category Filter & Per-Card Weight Pill Selection
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Produce');
  const [selectedMandi, setSelectedMandi] = useState('All Mandis');
  const [sortBy, setSortBy] = useState('date');
  const [selectedWeights, setSelectedWeights] = useState({});

  // Vendor Listing Form (with Auto Studio Photo + Optional Real Photo Click-to-Upload)
  const fileInputRef = useRef(null);
  const existingItemFileRef = useRef(null);
  const [editingPhotoProductId, setEditingPhotoProductId] = useState(null);
  const [fairRateHint, setFairRateHint] = useState(null);

  const [newLot, setNewLot] = useState({
    title: 'Tomato (Tamatar)',
    category: 'Vegetables',
    variety: 'Fresh Harvest',
    grade: 'Grade A',
    available_date: new Date().toISOString().split('T')[0],
    packaging_type: 'Ventilated Crates',
    price_per_kg: '24',
    min_order_kg: 0.5,
    available_kg: '120',
    mandi_location: 'Udaipur',
    image_url: getDefaultStudioPhoto('Tomato (Tamatar)'),
    isCustomPhoto: false,
  });

  // Buyer Basket & Scheduled Delivery
  const [cart, setCart] = useState([]);
  const [scheduleDate, setScheduleDate] = useState(new Date().toISOString().split('T')[0]);
  const [scheduleTime, setScheduleTime] = useState('06:00 AM - 08:00 AM (Early Kitchen)');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [orderNotes, setOrderNotes] = useState('');

  // Delivery Partner Live Checkpoint
  const [checkpointInput, setCheckpointInput] = useState({});

  const notify = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast({ type: '', text: '' }), 5000);
  };

  const authHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const loadUserAndData = async (activeToken = token) => {
    if (!activeToken) return;
    const headers = { Authorization: `Bearer ${activeToken}` };
    try {
      const meRes = await fetch('/api/auth/me', { headers });
      if (!meRes.ok) return handleLogout();
      const me = await meRes.json();
      setUser(me);
      localStorage.setItem('fd_user', JSON.stringify(me));

      setProfileForm({
        buyer_type: me.buyer_type || 'hotel',
        company_name: me.company_name || '',
        business_size: me.business_size || '',
        gst_or_fpo_id: me.gst_or_fpo_id || '',
        bank_account_no: me.bank_account_no || '',
        ifsc_code: me.ifsc_code || '',
        upi_id: me.upi_id || '',
        address_line: me.address_line || '',
        city: me.city || '',
        state: me.state || 'Rajasthan',
        pincode: me.pincode || '',
        phone: me.phone || '',
      });

      if (me.location) setDeliveryAddress(me.location);
      if (me.city) setNewLot((prev) => ({ ...prev, mandi_location: me.city }));
      if (me.role === 'delivery') setDocType('Commercial Driving License (DL)');

      const [prodRes, ordRes, docRes] = await Promise.all([
        fetch('/api/products', { headers }),
        fetch('/api/orders', { headers }),
        fetch('/api/documents/mine', { headers }),
      ]);
      if (prodRes.ok) setProducts(await prodRes.json());
      if (ordRes.ok) setOrders(await ordRes.json());
      if (docRes.ok) setMyDocs(await docRes.json());

      if (me.role === 'admin') {
        const [admRes, gmailRes] = await Promise.all([
          fetch('/api/admin/overview', { headers }),
          fetch('/api/admin/gmail/status', { headers }),
        ]);
        if (admRes.ok) setAdminData(await admRes.json());
        if (gmailRes.ok) setGmailStatus(await gmailRes.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchFairRateForVendorCrop = async (cropName, cityName) => {
    try {
      const res = await fetch('/api/ai/predict-price', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ crop: cropName, corridor: cityName || 'Udaipur', grade: 'Grade A' }),
      });
      if (res.ok) {
        const d = await res.json();
        setFairRateHint(d.today_rate_per_kg);
      }
    } catch {}
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get('token');
    const gmailConnected = params.get('gmail');
    if (urlToken) {
      localStorage.setItem('fd_token', urlToken);
      setToken(urlToken);
      window.history.replaceState({}, '', '/');
      loadUserAndData(urlToken);
      fetchFairRateForVendorCrop('Tomato (Tamatar)', 'Udaipur');
      return;
    }
    if (gmailConnected === 'connected') {
      notify('success', 'Official Gmail (fasaldesk.ops@gmail.com) connected for automated welcome emails!');
      window.history.replaceState({}, '', '/');
    }
    if (token) {
      loadUserAndData(token);
      fetchFairRateForVendorCrop('Tomato (Tamatar)', 'Udaipur');
    }
  }, []);

  const startGoogleRoleLogin = async (role) => {
    try {
      const res = await fetch(`/api/auth/google/start?role=${role}`);
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } catch {
      setAuthError('Unable to start Google Sign-In');
    }
  };

  const handlePortalPasswordLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      localStorage.setItem('fd_token', data.token);
      localStorage.setItem('fd_user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      loadUserAndData(data.token);
    } catch (err) {
      setAuthError(err.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('fd_token');
    localStorage.removeItem('fd_user');
    setToken('');
    setUser(null);
    setAdminData(null);
  };

  const requireMembershipPrompt = (actionLabel) => {
    setActiveTab('membership');
    notify('error', `To ${actionLabel}, please complete your "Become a Verified Member" profile below.`);
  };

  const submitProfileCompletion = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/profile/complete', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(profileForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setUser(data.user);
      localStorage.setItem('fd_user', JSON.stringify(data.user));
      if (data.user.role === 'buyer') {
        notify('success', 'Your Verified Buyer Membership is now active! Confirmation email sent.');
        setActiveTab('primary');
      } else {
        notify('success', 'Details saved! Checklist sent to your Gmail. Now upload your document below.');
      }
      loadUserAndData();
    } catch (err) {
      notify('error', err.message);
    }
  };

  const handleDocumentUpload = async (e) => {
    e.preventDefault();
    if (!docFile) return notify('error', 'Please select a PDF or image file');
    setVerifyingDoc(true);
    try {
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(docFile);
      });

      const res = await fetch('/api/documents/upload', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          doc_type: docType,
          file_name: docFile.name,
          mime_type: docFile.type || 'application/pdf',
          file_base64: base64,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      if (data.verification?.approved) {
        notify('success', 'Verified Member Approved! Portal password & confirmation email sent to your Gmail.');
        setActiveTab('primary');
      } else {
        notify('error', `Review Note: ${data.verification?.reason}`);
      }
      setDocFile(null);
      loadUserAndData();
    } catch (err) {
      notify('error', err.message);
    } finally {
      setVerifyingDoc(false);
    }
  };

  // Vendor Crop Selection -> Automatic Studio Photo + Fair Per-Kg Rate Hint
  const handleVendorCropChange = (selectedTitle) => {
    const matched = INDIAN_PRODUCE_LIST.find((i) => i.name === selectedTitle);
    const autoPhoto = matched ? matched.photo : getDefaultStudioPhoto(selectedTitle);
    setNewLot((prev) => ({
      ...prev,
      title: selectedTitle,
      category: matched ? matched.category : prev.category,
      image_url: prev.isCustomPhoto ? prev.image_url : autoPhoto,
    }));
    fetchFairRateForVendorCrop(selectedTitle, newLot.mandi_location);
  };

  // Vendor Optional Click-to-Upload Real Stock Picture (for New Listing)
  const handleNewListingPhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setNewLot((prev) => ({ ...prev, image_url: reader.result, isCustomPhoto: true }));
      notify('success', 'Real stock photo attached! You can change it anytime by clicking the image.');
    };
    reader.readAsDataURL(file);
  };

  // Vendor Optional Click-to-Upload Real Stock Picture (for Already Listed Item)
  const handleExistingProductPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !editingPhotoProductId) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch(`/api/products/${editingPhotoProductId}/photo`, {
          method: 'PATCH',
          headers: authHeaders,
          body: JSON.stringify({ image_url: reader.result }),
        });
        if (res.ok) {
          notify('success', 'Updated with your real stock photo!');
          loadUserAndData();
        }
      } finally {
        setEditingPhotoProductId(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const submitNewLot = async (e) => {
    e.preventDefault();
    if (!user.admin_verified) return requireMembershipPrompt('publish produce availability');
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(newLot),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      notify('success', `${newLot.title} published at ₹${newLot.price_per_kg}/kg!`);
      setNewLot((prev) => ({
        ...prev,
        price_per_kg: '',
        available_kg: '',
        isCustomPhoto: false,
        image_url: getDefaultStudioPhoto(prev.title),
      }));
      loadUserAndData();
    } catch (err) {
      notify('error', err.message);
    }
  };

  const addToCartWithWeight = (lot) => {
    const chosenKg = selectedWeights[lot.id] || 1;
    setCart((prev) => {
      const exists = prev.find((i) => i.product_id === lot.id);
      if (exists) {
        return prev.map((i) =>
          i.product_id === lot.id ? { ...i, quantity_kg: Math.round((i.quantity_kg + chosenKg) * 100) / 100 } : i
        );
      }
      return [
        ...prev,
        {
          product_id: lot.id,
          title: lot.title,
          vendor_company: lot.vendor_company,
          mandi_location: lot.mandi_location,
          unit_price: Number(lot.price_per_kg),
          quantity_kg: chosenKg,
        },
      ];
    });
    notify('success', `Added ${chosenKg < 1 ? `${chosenKg * 1000}g` : `${chosenKg} kg`} of ${lot.title} to My Basket`);
  };

  const placeScheduledOrder = async (e) => {
    e.preventDefault();
    if (!user.admin_verified) return requireMembershipPrompt('confirm a scheduled order');
    try {
      const res = await fetch('/api/orders/batch', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          items: cart,
          delivery_address: deliveryAddress,
          scheduled_date: scheduleDate,
          scheduled_time: scheduleTime,
          notes: orderNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      notify('success', `Order ${data.batch_code} scheduled for ${scheduleDate} (${scheduleTime})!`);
      setCart([]);
      setOrderNotes('');
      setActiveTab('orders');
      loadUserAndData();
    } catch (err) {
      notify('error', err.message);
    }
  };

  const updateDeliveryLiveLocation = async (orderId, newStatus) => {
    if (!user.admin_verified) return requireMembershipPrompt('accept pickups and share live GPS');
    const manualText = checkpointInput[orderId] || '';
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const coordsText = manualText || `Live GPS (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`;
          await fetch(`/api/orders/${orderId}/status`, {
            method: 'PATCH',
            headers: authHeaders,
            body: JSON.stringify({
              status: newStatus,
              live_lat: pos.coords.latitude,
              live_lng: pos.coords.longitude,
              live_location_text: coordsText,
            }),
          });
          notify('success', 'Live GPS & delivery status updated!');
          loadUserAndData();
        },
        async () => {
          await fetch(`/api/orders/${orderId}/status`, {
            method: 'PATCH',
            headers: authHeaders,
            body: JSON.stringify({ status: newStatus, live_location_text: manualText || 'En route checkpoint updated' }),
          });
          notify('success', 'Delivery checkpoint updated!');
          loadUserAndData();
        }
      );
    }
  };

  // =========================================================================
  // 1. FRONT SIGN-IN SCREEN
  // =========================================================================
  if (!token || !user) {
    return (
      <>
        <div className="auth-wrap">
          <div className="auth-card">
            <div className="brand-badge">FARM-TO-KITCHEN &amp; HOUSEHOLD PRODUCE EXCHANGE</div>
            <div className="auth-title-row">
              <BrandLeafIcon size={36} />
              <h1>Fasal<span>Desk</span></h1>
            </div>
            <p className="muted">
              Sign in with your Google Account to explore live per-kg vegetable &amp; fruit rates, 7-day mandi forecasts, and scheduled multi-stop deliveries.
            </p>

            {authError && <div className="error-banner">{authError}</div>}

            {!showPortalLogin ? (
              <>
                <div className="role-entry-stack">
                  <button className="google-role-btn" onClick={() => startGoogleRoleLogin('buyer')}>
                    <div>
                      <div className="google-role-title">1. Login as Buyer</div>
                      <div className="google-role-sub">Hotels, Restaurant Kitchens &amp; Households</div>
                    </div>
                    <span className="google-pill">Continue with Google</span>
                  </button>

                  <button className="google-role-btn" onClick={() => startGoogleRoleLogin('vendor')}>
                    <div>
                      <div className="google-role-title">2. Login as Vendor</div>
                      <div className="google-role-sub">Farmers, FPOs &amp; Sabzi Mandi Suppliers</div>
                    </div>
                    <span className="google-pill">Continue with Google</span>
                  </button>

                  <button className="google-role-btn" onClick={() => startGoogleRoleLogin('delivery')}>
                    <div>
                      <div className="google-role-title">3. Login as Delivery Partner</div>
                      <div className="google-role-sub">Commercial Drivers &amp; Cold-Chain Fleet</div>
                    </div>
                    <span className="google-pill">Continue with Google</span>
                  </button>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, fontSize: 13 }}>
                  <span style={{ color: '#15803d', fontWeight: 700, cursor: 'pointer' }} onClick={() => setShowPortalLogin(true)}>
                    Login with Portal Password
                  </span>
                  <span style={{ color: '#92400e', fontWeight: 700, cursor: 'pointer' }} onClick={() => setShowPortalLogin(true)}>
                    Admin Control Panel →
                  </span>
                </div>
              </>
            ) : (
              <form onSubmit={handlePortalPasswordLogin}>
                <div className="form-group">
                  <label>Registered Email (or Admin ID)</label>
                  <input type="email" required value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Portal Password</label>
                  <input type="password" required value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} />
                </div>
                <button className="btn-primary">Sign In</button>
                <p style={{ textAlign: 'center', marginTop: 14, fontSize: 13 }}>
                  <span style={{ color: '#15803d', fontWeight: 700, cursor: 'pointer' }} onClick={() => setShowPortalLogin(false)}>
                    ← Back to 3-Role Google Sign-In
                  </span>
                </p>
              </form>
            )}
          </div>
        </div>
        <YourSupportAI user={null} />
      </>
    );
  }

  // =========================================================================
  // 2. DASHBOARD 4: ADMIN CONTROL PANEL
  // =========================================================================
  if (user.role === 'admin') {
    const s = adminData?.stats || {};
    return (
      <>
        <header className="topbar">
          <div className="topbar-left">
            <div className="logo-text"><BrandLeafIcon size={26} /> Fasal<span>Desk</span></div>
            <span className="role-pill">ADMIN CONTROL PANEL</span>
          </div>
          <div className="topbar-right">
            <div style={{ textAlign: 'right', fontSize: 12.5 }}>
              <strong>{user.name}</strong>
              <div style={{ color: '#526e5d' }}>{user.email}</div>
            </div>
            <button className="btn-secondary" onClick={handleLogout}>Logout</button>
          </div>
        </header>

        <main className="container">
          {toast.text && <div className={toast.type === 'error' ? 'error-banner' : 'success-banner'}>{toast.text}</div>}

          <div className="panel-card" style={{ background: gmailStatus.connected ? '#f0fdf4' : '#fffbeb', padding: '14px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <strong>{gmailStatus.connected ? 'Automated Email Dispatcher Active (fasaldesk.ops@gmail.com)' : 'Connect fasaldesk.ops@gmail.com for Automated Welcome & Verification Emails'}</strong>
                <div style={{ fontSize: 12, color: '#526e5d' }}>Callback URI: {gmailStatus.redirect_uri}</div>
              </div>
              <button
                className="btn-primary"
                style={{ maxWidth: 250 }}
                onClick={async () => {
                  const r = await fetch('/api/admin/gmail/auth-url', { headers: authHeaders });
                  const d = await r.json();
                  if (d.url) window.location.href = d.url;
                }}
              >
                {gmailStatus.connected ? 'Reconnect Gmail' : 'Connect fasaldesk.ops@gmail.com'}
              </button>
            </div>
          </div>

          <div className="kpi-grid">
            <div className="kpi-card"><div className="kpi-label">Total Users</div><div className="kpi-value">{s.total_google_signins || 0}</div><span className="kpi-sub">Google Sign-Ins</span></div>
            <div className="kpi-card"><div className="kpi-label">Verified Hotels</div><div className="kpi-value">{s.hotels || 0}</div><span className="kpi-sub">Hospitality Buyers</span></div>
            <div className="kpi-card"><div className="kpi-label">Verified Vendors</div><div className="kpi-value">{s.vendors || 0}</div><span className="kpi-sub">Farms &amp; Mandis</span></div>
            <div className="kpi-card"><div className="kpi-label">Active Drivers</div><div className="kpi-value">{s.delivery_partners || 0}</div><span className="kpi-sub">Verified Fleet</span></div>
            <div className="kpi-card"><div className="kpi-label">Total Volume</div><div className="kpi-value">₹{Number(s.gmv || 0).toLocaleString('en-IN')}</div><span className="kpi-sub">{s.total_orders || 0} Orders</span></div>
          </div>

          <div className="tabs">
            <button className={`tab-btn ${activeTab === 'primary' ? 'active' : ''}`} onClick={() => setActiveTab('primary')}>All Members &amp; Approvals</button>
            <button className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`} onClick={() => setActiveTab('orders')}>Scheduled Orders &amp; GPS</button>
            <button className={`tab-btn ${activeTab === 'produce' ? 'active' : ''}`} onClick={() => setActiveTab('produce')}>Live Produce Stock</button>
            <button className={`tab-btn ${activeTab === 'rates' ? 'active' : ''}`} onClick={() => setActiveTab('rates')}>7-Day Mandi Rates</button>
          </div>

          {activeTab === 'rates' && <SevenDayRateForecastView />}

          {activeTab === 'primary' && adminData && (
            <div className="admin-split">
              <div className="panel-card">
                <h3>Registered Members &amp; Verification Status</h3>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr><th>Role</th><th>Member Name</th><th>City</th><th>UPI Status</th><th>Verification</th></tr>
                    </thead>
                    <tbody>
                      {adminData.users.map((u) => (
                        <tr key={u.id}>
                          <td><span className="role-pill">{u.role}</span></td>
                          <td><strong>{u.company_name || u.name}</strong><br /><small>{u.email}</small></td>
                          <td>{u.city || '-'}</td>
                          <td>{u.upi_id ? <span className="status-badge">UPI Linked</span> : <span className="status-badge warn">Not Linked</span>}</td>
                          <td><span className={`status-badge ${u.admin_verified ? '' : 'warn'}`}>{u.admin_verified ? 'Verified Member' : 'Explorer Mode'}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="panel-card">
                <h3>Recent Compliance Approvals</h3>
                {adminData.documents.length === 0 ? (
                  <p className="muted">No documents uploaded yet.</p>
                ) : adminData.documents.map((d) => (
                  <div key={d.id} className="lot-meta" style={{ marginBottom: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>{d.doc_type}</strong>
                      <span className={`status-badge ${d.ai_status === 'approved' ? '' : 'warn'}`}>{d.ai_status}</span>
                    </div>
                    <div style={{ fontSize: 12.5, color: '#526e5d', marginTop: 4 }}>
                      Submitted by: <strong>{d.company_name || d.name}</strong> ({d.role})
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 12 }}>
                      <span>ID: {d.extracted_id || 'Pending'}</span>
                      <a href={`/api/admin/documents/${d.id}/download`} target="_blank" rel="noreferrer" style={{ color: '#15803d', fontWeight: 700 }}>
                        View File →
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'orders' && adminData && (
            <div className="panel-card">
              <h3>Scheduled Orders &amp; Live Driver GPS</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Order ID</th><th>Buyer</th><th>Produce &amp; Weight</th><th>Delivery Slot</th><th>Driver</th><th>Live Location</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {adminData.orders.map((o) => (
                      <tr key={o.id}>
                        <td><strong>{o.order_code}</strong></td>
                        <td>{o.buyer_company}</td>
                        <td>{o.product_title} ({o.quantity_kg} kg)</td>
                        <td>{o.scheduled_date?.slice(0, 10)} • {o.scheduled_time}</td>
                        <td>{o.delivery_company || 'Awaiting Driver'}</td>
                        <td><span className="status-badge transit">{o.live_location_text || 'Scheduled'}</span></td>
                        <td><span className="status-badge">{o.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'produce' && adminData && (
            <div className="panel-card">
              <h3>Live Vendor Produce Stock (₹ / kg)</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Date</th><th>Produce</th><th>Vendor</th><th>Rate (₹/kg)</th><th>Stock Left</th><th>Mandi</th></tr>
                  </thead>
                  <tbody>
                    {adminData.products.map((p) => (
                      <tr key={p.id}>
                        <td><strong>{p.available_date?.slice(0, 10)}</strong></td>
                        <td>{p.title}</td>
                        <td>{p.vendor_company}</td>
                        <td><strong>₹{p.price_per_kg} / kg</strong></td>
                        <td>{p.available_kg} kg</td>
                        <td>{p.mandi_location}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
        <YourSupportAI user={user} />
      </>
    );
  }

  // =========================================================================
  // 3. SHARED MEMBERSHIP & VERIFICATION VIEW (FOR BUYER, VENDOR, DELIVERY)
  // =========================================================================
  const renderMembershipView = () => (
    <div style={{ maxWidth: 780 }}>
      <div className="panel-card">
        <div className="brand-badge">STEP 1: OFFICIAL PROFILE &amp; UPI / BANK DETAILS</div>
        <h3>{user.admin_verified ? 'Your Verified Member Profile' : `Become a Verified ${user.role.toUpperCase()} Member`}</h3>
        <p className="muted">
          Complete your details below. We will save your profile and email the onboarding checklist to <strong>{user.email}</strong>.
        </p>

        <form onSubmit={submitProfileCompletion}>
          {user.role === 'buyer' && (
            <div className="form-group">
              <label>Buyer Category *</label>
              <select value={profileForm.buyer_type} onChange={(e) => setProfileForm({ ...profileForm, buyer_type: e.target.value })}>
                <option value="hotel">Hotel / Resort / Restaurant Kitchen</option>
                <option value="individual">Individual / Household Buyer</option>
              </select>
            </div>
          )}

          <div className="form-grid-2">
            <div className="form-group">
              <label>{user.role === 'buyer' && profileForm.buyer_type === 'individual' ? 'Full Name / Household Label *' : 'Shop / Hotel / Company / Fleet Name *'}</label>
              <input required value={profileForm.company_name} onChange={(e) => setProfileForm({ ...profileForm, company_name: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Mobile Number *</label>
              <input required placeholder="+91 98290 XXXXX" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Scale / Daily Requirement</label>
              <input placeholder="e.g. 60 Rooms / 15 Acres / 2 Vehicles / Family" value={profileForm.business_size} onChange={(e) => setProfileForm({ ...profileForm, business_size: e.target.value })} />
            </div>
            <div className="form-group">
              <label>FSSAI / GST / FPO / Commercial DL Number</label>
              <input placeholder="Enter registration or license ID" value={profileForm.gst_or_fpo_id} onChange={(e) => setProfileForm({ ...profileForm, gst_or_fpo_id: e.target.value })} />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label>UPI ID (For Payouts / Refunds) *</label>
              <input required placeholder="yourname@upi" value={profileForm.upi_id} onChange={(e) => setProfileForm({ ...profileForm, upi_id: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Bank Account Number</label>
              <input placeholder="Enter bank account number" value={profileForm.bank_account_no} onChange={(e) => setProfileForm({ ...profileForm, bank_account_no: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Bank IFSC Code</label>
              <input placeholder="e.g. SBIN0001234" value={profileForm.ifsc_code} onChange={(e) => setProfileForm({ ...profileForm, ifsc_code: e.target.value })} />
            </div>
            <div className="form-group">
              <label>City *</label>
              <input required placeholder="Udaipur" value={profileForm.city} onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })} />
            </div>
          </div>

          <div className="form-group">
            <label>Complete Street / Mandi / Hotel / Home Address *</label>
            <input required value={profileForm.address_line} onChange={(e) => setProfileForm({ ...profileForm, address_line: e.target.value })} />
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label>State *</label>
              <input required value={profileForm.state} onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Pincode *</label>
              <input required value={profileForm.pincode} onChange={(e) => setProfileForm({ ...profileForm, pincode: e.target.value })} />
            </div>
          </div>

          <button className="btn-primary">
            {user.role === 'buyer' ? 'Save & Activate Verified Buyer Membership' : 'Save Details & Receive Checklist Email'}
          </button>
        </form>
      </div>

      {(user.role === 'vendor' || user.role === 'delivery') && (
        <div className="panel-card">
          <div className="brand-badge">STEP 2: DOCUMENT VERIFICATION</div>
          <h3>Upload Required Documents</h3>
          <p className="muted">
            Upload your FSSAI License / GST / Mandi Certificate (Vendors) or Commercial Driving License &amp; Vehicle RC (Delivery Partners).
          </p>

          {user.verification_note && <div className="error-banner">{user.verification_note}</div>}

          <form onSubmit={handleDocumentUpload}>
            <div className="form-grid-2">
              <div className="form-group">
                <label>Document Type *</label>
                <select value={docType} onChange={(e) => setDocType(e.target.value)}>
                  {user.role === 'vendor' ? (
                    <>
                      <option>FSSAI License Certificate</option>
                      <option>GST / Mandi Samiti / FPO Certificate</option>
                      <option>Shop / Farm Identity Proof</option>
                    </>
                  ) : (
                    <>
                      <option>Commercial Driving License (DL)</option>
                      <option>Commercial Vehicle RC &amp; Insurance</option>
                      <option>Government ID Proof</option>
                    </>
                  )}
                </select>
              </div>
              <div className="form-group">
                <label>Select Document (PDF, JPG, PNG) *</label>
                <input type="file" accept=".pdf,image/*" required onChange={(e) => setDocFile(e.target.files[0])} />
              </div>
            </div>
            <button className="btn-primary" disabled={verifyingDoc || !user.profile_completed}>
              {!user.profile_completed ? 'Complete Step 1 Above First' : verifyingDoc ? 'Verifying Document...' : 'Submit Document for Verification'}
            </button>
          </form>

          {myDocs.length > 0 && (
            <div style={{ marginTop: 18 }}>
              <h4>Uploaded Documents</h4>
              {myDocs.map((d) => (
                <div key={d.id} className="lot-meta" style={{ marginBottom: 8 }}>
                  <strong>{d.doc_type}</strong> ({d.file_name}) — <span className="status-badge warn">{d.ai_status}</span>
                  {d.ai_remarks && <div style={{ marginTop: 4 }}>{d.ai_remarks}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  // =========================================================================
  // 4. DASHBOARD 1: BUYER WORKSPACE (4-COLUMN STUDIO GRID + 500G/1KG/5KG/10KG)
  // =========================================================================
  if (user.role === 'buyer') {
    const uniqueMandis = ['All Mandis', ...new Set(products.map((p) => p.mandi_location).filter(Boolean))];
    const filteredProducts = products
      .filter((p) => {
        const matchesSearch =
          !searchQuery.trim() ||
          p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (p.mandi_location || '').toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCat = selectedCategory === 'All Produce' || p.category === selectedCategory;
        const matchesMandi = selectedMandi === 'All Mandis' || p.mandi_location === selectedMandi;
        return matchesSearch && matchesCat && matchesMandi;
      })
      .sort((a, b) => {
        if (sortBy === 'price_low') return Number(a.price_per_kg) - Number(b.price_per_kg);
        if (sortBy === 'price_high') return Number(b.price_per_kg) - Number(a.price_per_kg);
        return 0;
      });

    const avgRate =
      products.length > 0
        ? Math.round(products.reduce((s, p) => s + Number(p.price_per_kg), 0) / products.length)
        : 32;
    const cartTotal = cart.reduce((sum, item) => sum + item.quantity_kg * item.unit_price, 0);

    return (
      <>
        <header className="topbar">
          <div className="topbar-left">
            <div className="logo-text"><BrandLeafIcon size={26} /> Fasal<span>Desk</span></div>
            <span className="role-pill">{user.admin_verified ? 'VERIFIED BUYER' : 'BUYER WORKSPACE'}</span>
          </div>
          <div className="topbar-right">
            <div style={{ textAlign: 'right', fontSize: 12.5 }}>
              <strong>{user.company_name || user.name}</strong>
              <div style={{ color: '#526e5d' }}>{user.email}</div>
            </div>
            <button className="btn-secondary" onClick={handleLogout}>Logout</button>
          </div>
        </header>

        <main className="container">
          {toast.text && <div className={toast.type === 'error' ? 'error-banner' : 'success-banner'}>{toast.text}</div>}

          <div className="workspace-header">
            <div>
              <h1>Hello, {user.name} 👋</h1>
              <div style={{ fontSize: 13.5, color: '#526e5d', marginTop: 2 }}>
                Fresh farm &amp; mandi arrivals priced transparently per kg • Order from 500g to bulk hotel quantities
              </div>
            </div>
            {!user.admin_verified && (
              <button className="btn-primary" style={{ maxWidth: 240 }} onClick={() => setActiveTab('membership')}>
                Become a Verified Member →
              </button>
            )}
          </div>

          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Available Mandis</div>
              <div className="kpi-value">{Math.max(1, uniqueMandis.length - 1)} Active</div>
              <span className="kpi-sub">Direct Farm &amp; Mandi</span>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Today's Avg Rate</div>
              <div className="kpi-value">₹{avgRate} / kg</div>
              <span className="kpi-sub">Live Corridor Rates</span>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">My Scheduled Basket</div>
              <div className="kpi-value">{cart.length} Items</div>
              <span className="kpi-sub">₹{cartTotal.toLocaleString('en-IN')} Total</span>
            </div>
          </div>

          <div className="tabs">
            <button className={`tab-btn ${activeTab === 'primary' ? 'active' : ''}`} onClick={() => setActiveTab('primary')}>Fresh Market</button>
            <button className={`tab-btn ${activeTab === 'rates' ? 'active' : ''}`} onClick={() => setActiveTab('rates')}>7-Day Rate Forecast</button>
            <button className={`tab-btn ${activeTab === 'freshness' ? 'active' : ''}`} onClick={() => setActiveTab('freshness')}>Freshness Check</button>
            <button className={`tab-btn ${activeTab === 'storage' ? 'active' : ''}`} onClick={() => setActiveTab('storage')}>Storage Guide</button>
            <button className={`tab-btn ${activeTab === 'cart' ? 'active' : ''}`} onClick={() => setActiveTab('cart')}>My Basket ({cart.length})</button>
            <button className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`} onClick={() => setActiveTab('orders')}>My Orders &amp; GPS ({orders.length})</button>
            <button className={`tab-btn verify-cta ${activeTab === 'membership' ? 'active' : ''}`} onClick={() => setActiveTab('membership')}>
              {user.admin_verified ? 'Verified Profile' : 'Become a Verified Member'}
            </button>
          </div>

          {activeTab === 'rates' && <SevenDayRateForecastView />}
          {activeTab === 'freshness' && <FreshnessCheckView />}
          {activeTab === 'storage' && <StorageGuideView />}
          {activeTab === 'membership' && renderMembershipView()}

          {activeTab === 'primary' && (
            <>
              <div className="market-toolbar">
                <input
                  placeholder="Search vegetables, fruits, leafy greens, mandi..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <select value={selectedMandi} onChange={(e) => setSelectedMandi(e.target.value)}>
                  {uniqueMandis.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                  <option value="date">Sort: Earliest Arrival</option>
                  <option value="price_low">Price: Low to High</option>
                  <option value="price_high">Price: High to Low</option>
                </select>
              </div>

              <div className="cat-pills">
                {['All Produce', 'Vegetables', 'Leafy Greens', 'Fruits', 'Spices'].map((cat) => (
                  <button
                    key={cat}
                    className={`cat-pill ${selectedCategory === cat ? 'active' : ''}`}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <h3 style={{ margin: '0 0 14px', fontSize: 18 }}>Today's &amp; Upcoming Fresh Arrivals</h3>

              {filteredProducts.length === 0 ? (
                <div className="panel-card">
                  <h3>No produce matching this filter</h3>
                  <p className="muted">Try switching category to "All Produce" or ask a verified vendor to list Today's harvest.</p>
                </div>
              ) : (
                <div className="produce-grid-4">
                  {filteredProducts.map((lot) => {
                    const activeWeight = selectedWeights[lot.id] || 1;
                    const displayImg = lot.image_url || getDefaultStudioPhoto(lot.title);
                    const safeScore = lot.packaging_type === 'Cold-Chain Box' ? 97 : lot.packaging_type === 'Ventilated Crates' ? 94 : 88;
                    return (
                      <div key={lot.id} className="produce-card">
                        <div>
                          <div className="produce-img-wrap">
                            <img
                              src={displayImg}
                              alt={lot.title}
                              onError={(e) => {
                                e.currentTarget.src = makeFallbackSvgDataUrl(lot.title);
                              }}
                            />
                            <span className="produce-date-tag">{lot.available_date?.slice(0, 10)}</span>
                          </div>
                          <div className="produce-body">
                            <h4 className="produce-title">{lot.title}</h4>
                            <div className="produce-rate-row">
                              <span className="produce-rate">₹{lot.price_per_kg} / kg</span>
                              <span className="fresh-badge">{safeScore}% Freshness Safe</span>
                            </div>
                            <div style={{ fontSize: 12, color: '#526e5d' }}>
                              {lot.vendor_company} • {lot.mandi_location} ({lot.available_kg} kg left)
                            </div>
                            <div className="weight-pills">
                              {[
                                { label: '500g', val: 0.5 },
                                { label: '1 kg', val: 1 },
                                { label: '5 kg', val: 5 },
                                { label: '10 kg', val: 10 },
                              ].map((w) => (
                                <button
                                  key={w.label}
                                  type="button"
                                  className={`weight-pill ${activeWeight === w.val ? 'active' : ''}`}
                                  onClick={() => setSelectedWeights({ ...selectedWeights, [lot.id]: w.val })}
                                >
                                  {w.label}
                                </button>
                              ))}
                            </div>
                            <button className="btn-primary" onClick={() => addToCartWithWeight(lot)}>
                              + Add to Basket (₹{Math.round(activeWeight * Number(lot.price_per_kg) * 100) / 100})
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {activeTab === 'cart' && (
            <div className="panel-card">
              <h3>My Scheduled Delivery Basket</h3>
              {cart.length === 0 ? (
                <p className="muted">Your basket is empty. Pick vegetables or fruits from Fresh Market first.</p>
              ) : (
                <form onSubmit={placeScheduledOrder}>
                  {cart.map((item, idx) => (
                    <div key={idx} className="lot-meta" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                      <div>
                        <strong>{item.title}</strong> from <em>{item.vendor_company}</em> ({item.mandi_location})
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <input
                          type="number"
                          step="0.5"
                          min="0.5"
                          style={{ width: 85 }}
                          value={item.quantity_kg}
                          onChange={(e) =>
                            setCart(cart.map((c, i) => (i === idx ? { ...c, quantity_kg: Math.max(0.5, Number(e.target.value)) } : c)))
                          }
                        />
                        <span>kg = <strong>₹{(Math.round(item.quantity_kg * item.unit_price * 100) / 100).toLocaleString('en-IN')}</strong></span>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '5px 10px', fontSize: 12 }}
                          onClick={() => setCart(cart.filter((_, i) => i !== idx))}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}

                  <div style={{ fontSize: 18, fontWeight: 800, color: '#14532d', margin: '14px 0' }}>
                    Basket Total: ₹{cartTotal.toLocaleString('en-IN')}
                  </div>

                  <div className="form-grid-2">
                    <div className="form-group">
                      <label>Delivery Date *</label>
                      <input type="date" required value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label>Delivery Time Slot *</label>
                      <select value={scheduleTime} onChange={(e) => setScheduleTime(e.target.value)}>
                        <option>06:00 AM - 08:00 AM (Early Kitchen)</option>
                        <option>08:00 AM - 11:00 AM (Morning)</option>
                        <option>04:00 PM - 07:00 PM (Evening)</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Drop Location / Kitchen Gate Address *</label>
                    <input required placeholder="Enter full delivery address" value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label>Handling / Gate Instructions (Optional)</label>
                    <input placeholder="e.g. Deliver at Hotel Kitchen Gate #2" value={orderNotes} onChange={(e) => setOrderNotes(e.target.value)} />
                  </div>
                  <button className="btn-primary" style={{ maxWidth: 320 }}>
                    {user.admin_verified ? 'Confirm Scheduled Order' : 'Confirm Order (Requires Verification)'}
                  </button>
                </form>
              )}
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="panel-card">
              <h3>My Scheduled Orders &amp; Live Driver GPS</h3>
              {orders.length === 0 ? (
                <p className="muted">No scheduled orders yet.</p>
              ) : orders.map((o) => (
                <div key={o.id} className="lot-meta" style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <strong>{o.order_code} • {o.product_title} ({o.quantity_kg} kg) — ₹{Number(o.total_amount).toLocaleString('en-IN')}</strong>
                    <span className="status-badge transit">{o.status.replace('_', ' ')}</span>
                  </div>
                  <div style={{ marginTop: 6 }}>
                    <strong>Slot:</strong> {o.scheduled_date?.slice(0, 10)} ({o.scheduled_time}) → {o.delivery_address}
                  </div>
                  <div style={{ marginTop: 6, color: '#0369a1', fontWeight: 700 }}>
                    Live Driver Status: {o.live_location_text || 'Scheduled - Awaiting Pickup'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
        <YourSupportAI user={user} />
      </>
    );
  }

  // =========================================================================
  // 5. DASHBOARD 2: VENDOR WORKSPACE (2-COLUMN STUDIO + CLICKABLE PHOTO UPLOAD)
  // =========================================================================
  if (user.role === 'vendor') {
    const myProducts = products.filter((p) => p.vendor_id === user.id);
    const estSales = myProducts.reduce((s, p) => s + Number(p.price_per_kg) * Number(p.available_kg), 0);

    return (
      <>
        <header className="topbar">
          <div className="topbar-left">
            <div className="logo-text"><BrandLeafIcon size={26} /> Fasal<span>Desk</span></div>
            <span className="role-pill">{user.admin_verified ? 'VERIFIED VENDOR' : 'VENDOR WORKSPACE (EXPLORER MODE)'}</span>
          </div>
          <div className="topbar-right">
            <div style={{ textAlign: 'right', fontSize: 12.5 }}>
              <strong>{user.company_name || user.name}</strong>
              <div style={{ color: '#526e5d' }}>{user.email}</div>
            </div>
            <button className="btn-secondary" onClick={handleLogout}>Logout</button>
          </div>
        </header>

        <main className="container">
          {toast.text && <div className={toast.type === 'error' ? 'error-banner' : 'success-banner'}>{toast.text}</div>}

          <div className="workspace-header">
            <div>
              <h1>Hello, {user.name} 👋</h1>
              <div style={{ fontSize: 13.5, color: '#526e5d', marginTop: 2 }}>
                Select any vegetable or fruit for an automatic photo—or click the photo anytime to upload your real stock picture
              </div>
            </div>
            {!user.admin_verified && (
              <button className="btn-primary" style={{ maxWidth: 240 }} onClick={() => setActiveTab('membership')}>
                Become a Verified Member →
              </button>
            )}
          </div>

          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Active Listings</div>
              <div className="kpi-value">{myProducts.length} Crops</div>
              <span className="kpi-sub">Today &amp; 7-Day Stock</span>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Stock Value</div>
              <div className="kpi-value">₹{Math.round(estSales).toLocaleString('en-IN')}</div>
              <span className="kpi-sub">Direct Mandi Payout</span>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Incoming Requests</div>
              <div className="kpi-value">{orders.length} Orders</div>
              <span className="kpi-sub">Hotel &amp; Home Buyers</span>
            </div>
          </div>

          <div className="tabs">
            <button className={`tab-btn ${activeTab === 'primary' ? 'active' : ''}`} onClick={() => setActiveTab('primary')}>My Produce &amp; Stock</button>
            <button className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`} onClick={() => setActiveTab('orders')}>Incoming Orders ({orders.length})</button>
            <button className={`tab-btn ${activeTab === 'rates' ? 'active' : ''}`} onClick={() => setActiveTab('rates')}>7-Day Rate Guide</button>
            <button className={`tab-btn ${activeTab === 'storage' ? 'active' : ''}`} onClick={() => setActiveTab('storage')}>Storage Guide</button>
            <button className={`tab-btn verify-cta ${activeTab === 'membership' ? 'active' : ''}`} onClick={() => setActiveTab('membership')}>
              {user.admin_verified ? 'Verified Profile' : 'Become a Verified Member'}
            </button>
          </div>

          {activeTab === 'rates' && <SevenDayRateForecastView defaultCrop={newLot.title} />}
          {activeTab === 'storage' && <StorageGuideView />}
          {activeTab === 'membership' && renderMembershipView()}

          {activeTab === 'primary' && (
            <div className="split-2col">
              {/* Left Panel: List Today or 7-Day Produce */}
              <div className="panel-card">
                <h3>List Today or 7-Day Produce</h3>
                <form onSubmit={submitNewLot}>
                  <div className="form-group">
                    <label>Select Vegetable or Fruit (38+ Indian Crops) *</label>
                    <select value={newLot.title} onChange={(e) => handleVendorCropChange(e.target.value)}>
                      {INDIAN_PRODUCE_LIST.map((item) => (
                        <option key={item.name} value={item.name}>{item.name} ({item.category})</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-grid-2">
                    <div className="form-group">
                      <label>Rate (₹ / kg) *</label>
                      <input
                        type="number"
                        step="0.5"
                        required
                        placeholder="e.g. 24"
                        value={newLot.price_per_kg}
                        onChange={(e) => setNewLot({ ...newLot, price_per_kg: e.target.value })}
                      />
                      {fairRateHint && (
                        <div
                          style={{ marginTop: 6, cursor: 'pointer' }}
                          onClick={() => setNewLot({ ...newLot, price_per_kg: String(Math.round(fairRateHint)) })}
                        >
                          <span className="status-badge">Today's Fair Mandi Rate: ₹{fairRateHint}/kg (Click to apply)</span>
                        </div>
                      )}
                    </div>

                    <div className="form-group">
                      <label>Available Stock (kg) *</label>
                      <input
                        type="number"
                        step="0.5"
                        required
                        placeholder="e.g. 120"
                        value={newLot.available_kg}
                        onChange={(e) => setNewLot({ ...newLot, available_kg: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-grid-2">
                    <div className="form-group">
                      <label>Available Date *</label>
                      <input type="date" required value={newLot.available_date} onChange={(e) => setNewLot({ ...newLot, available_date: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label>Crate / Packaging</label>
                      <select value={newLot.packaging_type} onChange={(e) => setNewLot({ ...newLot, packaging_type: e.target.value })}>
                        <option>Ventilated Crates</option>
                        <option>Cold-Chain Box</option>
                        <option>Cardboard Cartons</option>
                        <option>Gunny Bags</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Pickup Farm / Mandi Location *</label>
                    <input required value={newLot.mandi_location} onChange={(e) => setNewLot({ ...newLot, mandi_location: e.target.value })} />
                  </div>

                  {/* Automatic Studio Photo + Click to Upload Real Stock Picture */}
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#122e1e' }}>
                    Produce Photo Preview {newLot.isCustomPhoto ? '(Your Real Stock Photo)' : '(Auto Studio Photo)'}
                  </div>
                  <div className="photo-upload-box" onClick={() => fileInputRef.current?.click()}>
                    <img
                      src={newLot.image_url}
                      alt={newLot.title}
                      onError={(e) => {
                        e.currentTarget.src = makeFallbackSvgDataUrl(newLot.title);
                      }}
                    />
                    <div className="photo-upload-overlay">
                      <span className="photo-upload-pill">📷 Click Photo to Upload Real Stock Picture (Optional)</span>
                    </div>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleNewListingPhotoUpload}
                  />

                  <button className="btn-primary">
                    {user.admin_verified ? 'Submit Listing to Market' : 'Submit Listing (Requires Verification)'}
                  </button>
                </form>
              </div>

              {/* Right Panel: My Active Stock Today */}
              <div className="panel-card">
                <h3>My Active Stock Today</h3>
                <p className="muted" style={{ marginBottom: 14 }}>
                  Click any item's thumbnail photo to replace it with a real picture from your farm or shop.
                </p>

                <input
                  ref={existingItemFileRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleExistingProductPhotoUpload}
                />

                {myProducts.length === 0 ? (
                  <div className="lot-meta">No active produce listed yet. Use the left form to publish Today's stock!</div>
                ) : (
                  myProducts.map((p) => {
                    const pct = Math.min(100, Math.max(12, Math.round((Number(p.available_kg) / 150) * 100)));
                    return (
                      <div key={p.id} className="stock-item-row">
                        <div
                          className="stock-thumb-btn"
                          title="Click to upload real stock photo"
                          onClick={() => {
                            setEditingPhotoProductId(p.id);
                            existingItemFileRef.current?.click();
                          }}
                        >
                          <img
                            src={p.image_url || getDefaultStudioPhoto(p.title)}
                            alt={p.title}
                            onError={(e) => {
                              e.currentTarget.src = makeFallbackSvgDataUrl(p.title);
                            }}
                          />
                          <div className="stock-thumb-cam">Edit Photo</div>
                        </div>

                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <strong>{p.title}</strong>
                            <span style={{ fontSize: 12, fontWeight: 700, color: '#15803d' }}>{p.available_date?.slice(0, 10)}</span>
                          </div>
                          <div style={{ fontSize: 13, color: '#526e5d', margin: '3px 0 6px' }}>
                            <strong>₹{p.price_per_kg} / kg</strong> • {p.available_kg} kg left
                          </div>
                          <div className="bar-track" style={{ height: 8 }}>
                            <div className="bar-fill" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="panel-card">
              <h3>Incoming Scheduled Buyer Orders</h3>
              {orders.length === 0 ? (
                <p className="muted">No incoming orders yet.</p>
              ) : orders.map((o) => (
                <div key={o.id} className="lot-meta" style={{ marginBottom: 10 }}>
                  <strong>{o.order_code}</strong> • {o.product_title} ({o.quantity_kg} kg) — <strong>₹{Number(o.total_amount).toLocaleString('en-IN')}</strong>
                  <div>Buyer: {o.buyer_company} • Pickup Slot: {o.scheduled_date?.slice(0, 10)} ({o.scheduled_time})</div>
                </div>
              ))}
            </div>
          )}
        </main>
        <YourSupportAI user={user} />
      </>
    );
  }

  // =========================================================================
  // 6. DASHBOARD 3: DELIVERY PARTNER WORKSPACE (MULTI-STOP TIMELINE & MAP)
  // =========================================================================
  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <div className="logo-text"><BrandLeafIcon size={26} /> Fasal<span>Desk</span></div>
          <span className="role-pill">{user.admin_verified ? 'VERIFIED DELIVERY PARTNER' : 'DELIVERY PARTNER WORKSPACE'}</span>
        </div>
        <div className="topbar-right">
          <span className="status-badge" style={{ background: '#16a34a', color: '#ffffff', padding: '6px 12px' }}>
            ● Live GPS Sharing: ON
          </span>
          <button className="btn-secondary" onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <main className="container">
        {toast.text && <div className={toast.type === 'error' ? 'error-banner' : 'success-banner'}>{toast.text}</div>}

        <div className="workspace-header">
          <div>
            <h1>Hello, {user.name} 👋</h1>
            <div style={{ fontSize: 13.5, color: '#526e5d', marginTop: 2 }}>
              Multi-stop farm &amp; mandi pickups with live route checkpoints
            </div>
          </div>
          {!user.admin_verified && (
            <button className="btn-primary" style={{ maxWidth: 240 }} onClick={() => setActiveTab('membership')}>
              Become a Verified Member →
            </button>
          )}
        </div>

        <div className="tabs">
          <button className={`tab-btn ${activeTab === 'primary' ? 'active' : ''}`} onClick={() => setActiveTab('primary')}>Active Pickup Routes ({orders.length})</button>
          <button className={`tab-btn ${activeTab === 'storage' ? 'active' : ''}`} onClick={() => setActiveTab('storage')}>Crate &amp; Cold-Chain Guide</button>
          <button className={`tab-btn verify-cta ${activeTab === 'membership' ? 'active' : ''}`} onClick={() => setActiveTab('membership')}>
            {user.admin_verified ? 'Fleet & License Profile' : 'Become a Verified Member'}
          </button>
        </div>

        {activeTab === 'storage' && <StorageGuideView />}
        {activeTab === 'membership' && renderMembershipView()}

        {activeTab === 'primary' && (
          <div className="split-2col">
            <div className="panel-card">
              <h3>Scheduled Multi-Stop Pickup Routes</h3>
              {orders.length === 0 ? (
                <p className="muted">No scheduled pickup routes assigned right now.</p>
              ) : (
                orders.map((o) => {
                  let stops = [];
                  try { stops = JSON.parse(o.pickup_stops_json || '[]'); } catch {}
                  return (
                    <div key={o.id} className="lot-meta" style={{ marginBottom: 16 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                        <strong>Route #{o.order_code}</strong>
                        <span className="status-badge transit">{o.status.replace('_', ' ')}</span>
                      </div>

                      <div className="route-step">
                        <span className="route-dot" />
                        <strong>Pickup: {o.vendor_company} ({o.mandi_location})</strong>
                        <div style={{ fontSize: 12.5, color: '#526e5d' }}>Load {o.quantity_kg} kg {o.product_title}</div>
                      </div>

                      {stops.length > 1 && (
                        <div className="route-step">
                          <span className="route-dot orange" />
                          <strong>Multi-Stop Consolidated Basket</strong>
                          <div style={{ fontSize: 12.5, color: '#526e5d' }}>{stops.map((s) => s.vendor).join(' + ')}</div>
                        </div>
                      )}

                      <div className="route-step">
                        <span className="route-dot blue" />
                        <strong>Final Drop: {o.buyer_company}</strong>
                        <div style={{ fontSize: 12.5, color: '#526e5d' }}>{o.scheduled_date?.slice(0, 10)} • {o.scheduled_time} • {o.delivery_address}</div>
                      </div>

                      <div style={{ marginTop: 10 }}>
                        <input
                          placeholder="Enter current landmark (or click button for auto GPS)"
                          value={checkpointInput[o.id] || ''}
                          onChange={(e) => setCheckpointInput({ ...checkpointInput, [o.id]: e.target.value })}
                        />
                        <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                          <button className="btn-secondary" onClick={() => updateDeliveryLiveLocation(o.id, 'picked_up')}>Confirm Pickup</button>
                          <button className="btn-secondary" onClick={() => updateDeliveryLiveLocation(o.id, 'in_transit')}>Share Live GPS</button>
                          <button className="btn-primary" style={{ width: 'auto' }} onClick={() => updateDeliveryLiveLocation(o.id, 'delivered')}>Mark Delivered</button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div>
              <div className="panel-card" style={{ padding: 0, overflow: 'hidden' }}>
                <svg viewBox="0 0 520 230" width="100%" style={{ display: 'block', background: '#e8f4ec' }}>
                  <path d="M0 60 Q180 90 520 40" stroke="#ffffff" strokeWidth="10" fill="none" />
                  <path d="M90 0 Q140 120 110 230" stroke="#ffffff" strokeWidth="10" fill="none" />
                  <path d="M260 0 Q300 130 410 230" stroke="#ffffff" strokeWidth="8" fill="none" />
                  <path d="M125 65 L255 125 L385 165" stroke="#0284c7" strokeWidth="4.5" strokeDasharray="7 5" fill="none" />
                  <circle cx="125" cy="65" r="10" fill="#15803d" />
                  <text x="125" y="47" fontSize="12" fontWeight="bold" fill="#122e1e" textAnchor="middle">Stop 1: Farm</text>
                  <circle cx="255" cy="125" r="10" fill="#f59e0b" />
                  <text x="255" y="107" fontSize="12" fontWeight="bold" fill="#122e1e" textAnchor="middle">Stop 2: Mandi</text>
                  <circle cx="385" cy="165" r="11" fill="#0284c7" />
                  <text x="385" y="192" fontSize="12" fontWeight="bold" fill="#122e1e" textAnchor="middle">Final Drop: Buyer</text>
                </svg>
              </div>

              <div className="panel-card">
                <h3>Freshness &amp; Crate Care Checklist</h3>
                <div className="lot-meta">
                  <div>✓ Use stackable ventilated crates (max 22 kg per crate) for tomatoes &amp; soft vegetables.</div>
                  <div style={{ marginTop: 6 }}>✓ Keep leafy greens (Palak, Methi, Dhaniya) shaded from direct afternoon sunlight.</div>
                  <div style={{ marginTop: 6 }}>✓ Confirm crate weight &amp; seal with kitchen/buyer at gate handover.</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
      <YourSupportAI user={user} />
    </>
  );
}