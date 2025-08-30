"use client";
import React, { useMemo, useState } from "react";

function money(n: number) {
  return n.toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}
function roundToIncrement(value: number, increment = 25) {
  return Math.round(value / increment) * increment;
}
function pickBand(area: number): "small" | "medium" | "large" {
  if (area <= 400) return "small";
  if (area > 1200) return "large";
  return "medium";
}

// tables
const RATE_TABLE = {
  beginner:   { small: 1.25, medium: 1.0,  large: 0.85 },
  emerging:   { small: 3.50, medium: 3.0,  large: 2.5  },
  midcareer:  { small: 7.00, medium: 6.0,  large: 5.0  },
  established:{ small:14.00, medium:12.0,  large:10.0  },
  marquee:    { small: 0.00, medium: 0.0,  large: 0.0  }, // set per-piece later
} as const;

const DEMAND_K = { low: 0.95, normal: 1.0, high: 1.1 } as const;
const COMPLEXITY_K = { simple: 1.0, typical: 1.1, intricate: 1.2 } as const;

const COMMISSION = { direct: 0.0, gallery: 0.5, "co-op": 0.3, online: 0.35 } as const;

export default function ArtPricingCalculatorApp() {
  // core inputs
  const [width, setWidth] = useState(16);
  const [height, setHeight] = useState(20);
  const [hours, setHours] = useState(12);
  const [hourly, setHourly] = useState(25);
  const [materials, setMaterials] = useState(40);

  // selects
  const [tier, setTier] = useState<keyof typeof RATE_TABLE>("emerging");
  const [demand, setDemand] = useState<keyof typeof DEMAND_K>("normal");
  const [complexity, setComplexity] = useState<keyof typeof COMPLEXITY_K>("typical");
  const [channel, setChannel] = useState<keyof typeof COMMISSION>("gallery");

  // market slider
  const [marketMultiplier, setMarketMultiplier] = useState(0.90);

  // calc
  const area = useMemo(() => width * height, [width, height]);
  const band = pickBand(area);
  const ratePerIn2 = tier === "marquee" ? 0 : RATE_TABLE[tier][band];
  const sizePrice = ratePerIn2 * area;

  const floor = materials * 2 + hours * hourly;
  const base = Math.max(sizePrice, floor);

  // APPLY demand, market, complexity
  const adjusted = base * DEMAND_K[demand] * marketMultiplier * COMPLEXITY_K[complexity];

  // prices (rounded)
  const directPrice = roundToIncrement(adjusted, 25);
  const commissionRate = COMMISSION[channel];
  const channelPrice = roundToIncrement(adjusted / (1 - commissionRate), 25);

  function exportCSV() {
    const rows = [
      ["Width (in)","Height (in)","Area (in²)","Band","Tier","Rate ($/in²)","Size Price",
       "Hours","Hourly","Materials","Floor","Base",
       "Demand k","Market","Complexity k","Adjusted",
       "Channel","Commission","Direct Price","Channel Price"],
      [
        width, height, area, band, tier, ratePerIn2, sizePrice,
        hours, hourly, materials, floor, base,
        DEMAND_K[demand], marketMultiplier.toFixed(2), COMPLEXITY_K[complexity], adjusted,
        channel, commissionRate, directPrice, channelPrice
      ]
    ];
    const csv = rows.map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "art_pricing_result.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="ap-wrap">
      <header className="ap-header">
        <div className="ap-title">
          <span className="ap-emoji">🎨</span>
          <h1>Art Pricing Calculator</h1>
        </div>
        <p className="ap-sub">
          Size-band rates • time + materials floor • demand • market • complexity • channel commission
        </p>
      </header>

      <section className="ap-grid">
        {/* Left: Inputs */}
        <div className="ap-card">
          <div className="ap-form-row">
            <div className="ap-field">
              <label>Width (in)</label>
              <input type="number" min={1} value={width} onChange={(e)=>setWidth(Number(e.target.value)||0)} />
            </div>
            <div className="ap-field">
              <label>Height (in)</label>
              <input type="number" min={1} value={height} onChange={(e)=>setHeight(Number(e.target.value)||0)} />
            </div>
          </div>

          <div className="ap-form-row">
            <div className="ap-field">
              <label>Hours</label>
              <input type="number" min={0} value={hours} onChange={(e)=>setHours(Number(e.target.value)||0)} />
            </div>
            <div className="ap-field">
              <label>Hourly rate ($)</label>
              <input type="number" min={0} value={hourly} onChange={(e)=>setHourly(Number(e.target.value)||0)} />
            </div>
          </div>

          <div className="ap-form-row">
            <div className="ap-field">
              <label>Materials ($)</label>
              <input type="number" min={0} value={materials} onChange={(e)=>setMaterials(Number(e.target.value)||0)} />
            </div>
            <div className="ap-field ap-note">
              <small>Floor = (materials × 2) + (hours × hourly). We take the higher of size price and floor.</small>
            </div>
          </div>

          {/* Tier & Demand */}
          <div className="ap-form-row">
            <div className="ap-field">
              <label>Artist tier</label>
              <select value={tier} onChange={(e)=>setTier(e.target.value as keyof typeof RATE_TABLE)}>
                <option value="beginner">Beginner</option>
                <option value="emerging">Emerging</option>
                <option value="midcareer">Mid-career</option>
                <option value="established">Established</option>
                <option value="marquee">Marquee (custom)</option>
              </select>
            </div>
            <div className="ap-field">
              <label>Demand</label>
              <select value={demand} onChange={(e)=>setDemand(e.target.value as keyof typeof DEMAND_K)}>
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          {/* NEW: Complexity */}
          <div className="ap-form-row">
            <div className="ap-field">
              <label>Complexity</label>
              <select value={complexity} onChange={(e)=>setComplexity(e.target.value as keyof typeof COMPLEXITY_K)}>
                <option value="simple">Simple</option>
                <option value="typical">Typical</option>
                <option value="intricate">Intricate</option>
              </select>
            </div>

            {/* Channel (commission) */}
            <div className="ap-field">
              <label>Channel</label>
              <select value={channel} onChange={(e)=>setChannel(e.target.value as keyof typeof COMMISSION)}>
                <option value="direct">Direct</option>
                <option value="gallery">Gallery</option>
                <option value="co-op">Co-op</option>
                <option value="online">Online</option>
              </select>
            </div>
          </div>

          {/* Market + CSV */}
          <div className="ap-form-row">
            <div className="ap-field">
              <label>Market multiplier (regional)</label>
              <input
                type="range"
                min={0.7}
                max={1.3}
                step={0.01}
                value={marketMultiplier}
                onChange={(e)=>setMarketMultiplier(Number(e.target.value))}
              />
              <small className="ap-badge">{marketMultiplier.toFixed(2)}×</small>
            </div>
            <div className="ap-field">
              <label>&nbsp;</label>
              <button type="button" className="ap-btn" onClick={exportCSV}>Export CSV</button>
            </div>
          </div>
        </div>

        {/* Right: Output */}
        <div className="ap-card">
          <div className="ap-result-top">
            <div className="ap-badge">
              {width}×{height}″ • {area} in² • {band}
            </div>
          </div>

          <dl className="ap-kv">
            <dt>Rate used</dt>
            <dd>{ratePerIn2 ? `$${ratePerIn2.toFixed(2)}/in²` : "Custom"}</dd>

            <dt>Size-based price</dt><dd>{money(sizePrice)}</dd>
            <dt>Time + materials floor</dt><dd>{money(floor)}</dd>
            <dt>Base (max of above)</dt><dd>{money(base)}</dd>

            <dt>Demand × Market × Complexity</dt>
            <dd>{DEMAND_K[demand]}×{marketMultiplier.toFixed(2)}×{COMPLEXITY_K[complexity]} </dd>

            <dt>Adjusted</dt><dd className="ap-strong">{money(adjusted)}</dd>

            <dt>Commission rate</dt><dd>{(commissionRate * 100).toFixed(0)}%</dd>
          </dl>

          <div className="ap-price-cards">
            <div className="ap-price-card">
              <div className="ap-cap">Direct price</div>
              <div className="ap-big">{money(directPrice)}</div>
            </div>
            <div className="ap-price-card">
              <div className="ap-cap">{channel} price</div>
              <div className="ap-big">{money(channelPrice)}</div>
            </div>
          </div>

          <p className="ap-footnote">
            Tip: set Market to 1.00 for national pricing; try Complexity “intricate” for highly detailed work.
          </p>
        </div>
      </section>
    </main>
  );
}






