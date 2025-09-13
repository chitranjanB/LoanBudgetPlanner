import React, { useMemo, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

/**
 * Fully self‑contained React component with no external UI libraries.
 * (Only depends on `recharts` for charts.)
 *
 * How to use:
 *  - Drop this into a Vite/CRA project as BudgetLoanPlanner.jsx
 *  - Ensure `recharts` is installed: npm i recharts
 */

function inr(n) {
  if (!isFinite(n)) return "₹0";
  return n.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
}
function inr2(n) {
  if (!isFinite(n)) return "₹0.00";
  return n.toLocaleString("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function emiCalculator({ principal, annualRatePct, tenureYears }) {
  const r = (annualRatePct / 100) / 12;
  const n = tenureYears * 12;
  if (r === 0) return principal / n;
  const emi = principal * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
  return emi;
}

export default function BudgetLoanPlanner() {
  // Inputs
  const [income, setIncome] = useState(100000);
  const [principal, setPrincipal] = useState(7500000);
  const [annualRate, setAnnualRate] = useState(7.7);
  const [tenureYears, setTenureYears] = useState(25);

  // Rent
  const [rent, setRent] = useState(10000);
  const [rentMonths, setRentMonths] = useState(24);

  // Monthly expense inputs
  const [expenses, setExpenses] = useState([
    { name: "Grocery", amount: 5000 },
    { name: "Electricity", amount: 500 },
    { name: "Cook", amount: 3000 },
    { name: "Transport", amount: 2000 },
    { name: "Pocket", amount: 5000 },
    { name: "Shopping", amount: 5000 },
  ]);

  // Yearly items amortized monthly
  const [yearlies, setYearlies] = useState([
    { name: "PPF", annual: 5000 },
    { name: "LIC (Life Insurance)", annual: 50000 },
  ]);

  const emi = useMemo(() => emiCalculator({ principal, annualRatePct: annualRate, tenureYears }), [principal, annualRate, tenureYears]);

  // Timeline selection
  const [month, setMonth] = useState(1); // 1..36

  const monthlyYearlies = useMemo(() => yearlies.reduce((sum, y) => sum + (y.annual / 12), 0), [yearlies]);
  const monthlyExpenses = useMemo(() => expenses.reduce((s, e) => s + Number(e.amount || 0), 0), [expenses]);
  const thisMonthRent = month <= rentMonths ? rent : 0;

  const totalOutflow = useMemo(() => emi + monthlyExpenses + monthlyYearlies + thisMonthRent, [emi, monthlyExpenses, monthlyYearlies, thisMonthRent]);
  const surplus = useMemo(() => income - totalOutflow, [income, totalOutflow]);

  // Ratios and buckets
  const housingOnly = emi;
  const housingRatio = (housingOnly / income) * 100;
  const savingsNow = Math.max(0, surplus);
  const savingsInclYearlies = savingsNow + (yearlies.reduce((s, y) => s + y.annual, 0) / 12);
  const savingsRatioInclYearlies = (savingsInclYearlies / income) * 100;

  const get = (label) => (expenses.find(e => e.name.toLowerCase().includes(label))?.amount || 0);
  const mustHaves = thisMonthRent + emi + get("electric") + get("grocery") + get("transport") + get("cook");
  const wants = monthlyExpenses - (get("electric") + get("grocery") + get("transport") + get("cook"));
  const savingsBucket = Math.max(0, surplus) + monthlyYearlies;
  const pct = (num) => (income > 0 ? (num / income) * 100 : 0);

  // Chart data
  const pieData = [
    { name: "EMI (Housing)", value: emi },
    { name: "Rent", value: thisMonthRent },
    { name: "Monthly Expenses", value: monthlyExpenses },
    { name: "Yearly (PPF/LIC monthly)", value: monthlyYearlies },
    { name: "Surplus", value: Math.max(0, surplus) },
  ];
  const trendData = Array.from({ length: 36 }, (_, i) => {
    const m = i + 1;
    const rentActive = m <= rentMonths ? rent : 0;
    const out = emi + monthlyExpenses + monthlyYearlies + rentActive;
    return { month: `M${m}`, Surplus: Math.max(0, income - out), Outflow: out };
  });

  // Recommendations
  const recs = [];
  if (housingRatio > 40) {
    recs.push({
      title: "High housing load",
      detail: `EMI is ${housingRatio.toFixed(1)}% of income (aim \u2264 35%). Consider prepayments after rent ends, or explore balance transfer in 6–12 months if rates drop.`,
    });
  }
  if (savingsRatioInclYearlies < 20 && month <= rentMonths) {
    recs.push({ title: "Savings below 20% while renting", detail: `Savings (incl. PPF/LIC) is ${savingsRatioInclYearlies.toFixed(1)}%. Trim \"Pocket\"/\"Shopping\" by \u20B91–2k each to push buffer toward \u20B910k.` });
  } else if (month <= rentMonths) {
    recs.push({ title: "On track despite rent", detail: `Hold wants steady and prepare a SIP that increases by the rent amount from M${rentMonths + 1}.` });
  }
  if (month > rentMonths) {
    recs.push({ title: "Rent ended: redirect cashflow", detail: `From M${rentMonths + 1}, channel freed \u20B9${rent.toLocaleString("en-IN")} into prepayment, emergency fund (~${inr(Math.ceil((emi + monthlyExpenses + monthlyYearlies) * 6 / 1000) * 1000)}), and investments.` });
  }
  if (surplus < 10000 && month <= rentMonths) {
    recs.push({ title: "Tight monthly surplus", detail: `Surplus is ${inr2(surplus)}. Use zero‑based budgeting and shave discretionary spends by \u20B92–4k until buffer > \u20B910k.` });
  }

  // Styles (minimal, framework‑agnostic)
  const shell = {
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif",
    background: "#0b1220",
    color: "#e5e7eb",
    minHeight: "100vh",
    padding: 16,
  };
  const container = { maxWidth: 1200, margin: "0 auto", display: "grid", gridTemplateColumns: "1fr 2fr", gap: 16 };
  const card = { background: "#0f172a", border: "1px solid #1f2937", borderRadius: 16, padding: 16 };
  const input = { width: "100%", padding: "8px 10px", background: "#0b1220", color: "#e5e7eb", border: "1px solid #374151", borderRadius: 10 };
  const label = { fontSize: 12, color: "#94a3b8", marginBottom: 6, display: "block" };
  const grid2 = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 };
  const grid3 = { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 };
  const small = { fontSize: 12, color: "#94a3b8" };

  const NumberInput = ({ id, labelText, value, onChange, step = 100, min = 0, right = "₹" }) => (
    <div>
      <label htmlFor={id} style={label}>{labelText}</label>
      <div style={{ position: "relative" }}>
        <input id={id} type="number" min={min} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} style={input} />
        <span style={{ position: "absolute", right: 10, top: 8, fontSize: 12, color: "#94a3b8" }}>{right}</span>
      </div>
    </div>
  );

  return (
    <div style={shell}>
      <div style={{ ...container, gridTemplateColumns: "1fr 2fr" }}>
        {/* Inputs */}
        <div style={card}>
          <h1 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8 }}>Monthly Budget & Loan Planner</h1>
          <div style={grid2}>
            <NumberInput id="income" labelText="Take‑home Salary / month" value={income} onChange={setIncome} step={500} />
            <NumberInput id="principal" labelText="Home Loan Principal" value={principal} onChange={setPrincipal} step={50000} />
            <NumberInput id="rate" labelText="Interest Rate (p.a. %)" value={annualRate} onChange={setAnnualRate} step={0.05} right="%" />
            <NumberInput id="tenure" labelText="Tenure (years)" value={tenureYears} onChange={setTenureYears} step={1} right="yrs" />
          </div>
          <div style={{ height: 8 }} />
          <div style={grid2}>
            <NumberInput id="rent" labelText="House Rent / month" value={rent} onChange={setRent} step={500} />
            <NumberInput id="rentMonths" labelText="Rent Duration (months)" value={rentMonths} onChange={setRentMonths} step={1} right="mo" />
          </div>

          <div style={{ height: 16 }} />
          <h3 style={{ marginBottom: 8, fontWeight: 600 }}>Monthly Expenses</h3>
          <div style={{ maxHeight: 220, overflow: "auto", display: "grid", gap: 8 }}>
            {expenses.map((e, idx) => (
              <div key={idx} style={{ display: "grid", gridTemplateColumns: "3fr 1fr", gap: 8 }}>
                <input value={e.name} onChange={(ev) => { const arr = [...expenses]; arr[idx] = { ...arr[idx], name: ev.target.value }; setExpenses(arr); }} style={input} />
                <input type="number" value={e.amount} onChange={(ev) => { const arr = [...expenses]; arr[idx] = { ...arr[idx], amount: Number(ev.target.value) }; setExpenses(arr); }} style={input} />
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <button onClick={() => setExpenses([...expenses, { name: "New Expense", amount: 0 }])} style={{ ...input, width: "auto", padding: "6px 10px" }}>+ Add</button>
            <button onClick={() => expenses.length > 0 && setExpenses(expenses.slice(0, -1))} style={{ ...input, width: "auto", padding: "6px 10px" }}>− Remove</button>
          </div>

          <div style={{ height: 16 }} />
          <h3 style={{ marginBottom: 8, fontWeight: 600 }}>Yearly Items (amortized monthly)</h3>
          <div style={{ maxHeight: 160, overflow: "auto", display: "grid", gap: 8 }}>
            {yearlies.map((y, idx) => (
              <div key={idx} style={{ display: "grid", gridTemplateColumns: "3fr 1fr", gap: 8 }}>
                <input value={y.name} onChange={(ev) => { const arr = [...yearlies]; arr[idx] = { ...arr[idx], name: ev.target.value }; setYearlies(arr); }} style={input} />
                <input type="number" value={y.annual} onChange={(ev) => { const arr = [...yearlies]; arr[idx] = { ...arr[idx], annual: Number(ev.target.value) }; setYearlies(arr); }} style={input} />
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <button onClick={() => setYearlies([...yearlies, { name: "New Yearly", annual: 0 }])} style={{ ...input, width: "auto", padding: "6px 10px" }}>+ Add</button>
            <button onClick={() => yearlies.length > 0 && setYearlies(yearlies.slice(0, -1))} style={{ ...input, width: "auto", padding: "6px 10px" }}>− Remove</button>
          </div>

          <div style={{ height: 16 }} />
          <label style={label}>Month in Timeline (1–36):</label>
          <input type="range" min={1} max={36} step={1} value={month} onChange={(e) => setMonth(Number(e.target.value))} style={{ width: "100%" }} />
          <div style={small}>Viewing: <b>M{month}</b> {month <= rentMonths ? "(Rent active)" : "(No rent)"}</div>
        </div>

        {/* Outputs */}
        <div style={{ display: "grid", gap: 16 }}>
          <div style={{ ...grid3 }}>
            <div style={card}>
              <div style={small}>EMI</div>
              <div style={{ fontSize: 22, fontWeight: 600 }}>{inr2(emi)}</div>
              <div style={small}>Loan ₹{principal.toLocaleString("en-IN")} @ {annualRate}% for {tenureYears} yrs</div>
            </div>
            <div style={card}>
              <div style={small}>Total Outflow (M{month})</div>
              <div style={{ fontSize: 22, fontWeight: 600 }}>{inr2(totalOutflow)}</div>
              <div style={small}>{thisMonthRent>0?`Includes Rent ${inr2(thisMonthRent)}`:"No Rent"}, Expenses {inr2(monthlyExpenses)}, Yearlies {inr2(monthlyYearlies)}</div>
            </div>
            <div style={{ ...card, borderColor: surplus < 0 ? "#ef4444" : surplus < 10000 ? "#f59e0b" : "#1f2937" }}>
              <div style={small}>Surplus (M{month})</div>
              <div style={{ fontSize: 22, fontWeight: 600, color: surplus < 0 ? "#f87171" : surplus < 10000 ? "#fbbf24" : "#34d399" }}>{inr2(surplus)}</div>
              <div style={small}>{surplus < 0 ? "Deficit: trim wants or defer annuals" : surplus < 10000 ? "Tight buffer (<₹10k)" : "Healthy buffer"}</div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div style={card}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <h3 style={{ fontSize: 16, fontWeight: 600 }}>Spending Mix (M{month})</h3>
              </div>
              <div style={{ height: 220 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={90} label>
                      {pieData.map((_, idx) => (<Cell key={idx} />))}
                    </Pie>
                    <Tooltip formatter={(v) => inr2(v)} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div style={card}>
              <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>36‑Month Cashflow Preview</h3>
              <div style={{ height: 220 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip formatter={(v) => inr2(v)} />
                    <Legend />
                    <Line type="monotone" dataKey="Surplus" strokeWidth={2} />
                    <Line type="monotone" dataKey="Outflow" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div style={card}>
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Budget Snapshot (M{month})</h3>
            <div style={{ ...grid2 }}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Income</span><span style={{ fontWeight: 600 }}>{inr2(income)}</span></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>EMI</span><span>{inr2(emi)} <span style={small}>({housingRatio.toFixed(1)}% of income)</span></span></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Rent</span><span>{inr2(thisMonthRent)}</span></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Monthly Expenses</span><span>{inr2(monthlyExpenses)}</span></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Yearly (monthly)</span><span>{inr2(monthlyYearlies)}</span></div>
              </div>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Must‑haves (~50%)</span><span>{inr2(mustHaves)} <span style={small}>({pct(mustHaves).toFixed(1)}%)</span></span></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Wants (~30%)</span><span>{inr2(wants)} <span style={small}>({pct(wants).toFixed(1)}%)</span></span></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Savings (+Yearlies)</span><span>{inr2(savingsBucket)} <span style={small}>({pct(savingsBucket).toFixed(1)}%)</span></span></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Surplus</span><span style={{ fontWeight: 600, color: surplus < 0 ? "#f87171" : surplus < 10000 ? "#fbbf24" : "#34d399" }}>{inr2(surplus)}</span></div>
              </div>
            </div>
            <p style={{ ...small, marginTop: 8 }}>
              With the current inputs, monthly outflow in M{month} is <b>{inr2(totalOutflow)}</b>, leaving a {surplus < 0 ? "deficit" : "surplus"} of <b>{inr2(surplus)}</b>. When rent ends after M{rentMonths}, your buffer improves by <b>{inr2(rent)}</b> per month — redirect it to prepayments or SIPs.
            </p>
          </div>

          <div style={card}>
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Strategies & Alerts</h3>
            <ul>
              <li><b>50/30/20:</b> Needs {pct(mustHaves).toFixed(1)}%, Wants {pct(wants).toFixed(1)}%, Savings {pct(savingsBucket).toFixed(1)}%.</li>
              <li><b>70/20/10:</b> Keep total spends ≤70%, save/invest ≥30% combined (PPF/LIC monthly + surplus). From M{rentMonths + 1}, increase SIP by ₹{rent.toLocaleString("en-IN")}.</li>
              <li><b>Zero‑Based:</b> Assign every rupee. Cap Pocket/Shopping temporarily to lift buffer above ₹10k.</li>
              <li><b>Pay‑Yourself‑First:</b> On salary day: (a) emergency fund top‑up, (b) investments, then (c) wants.</li>
            </ul>
            <div style={{ marginTop: 8 }}>
              {recs.map((r, i) => (
                <div key={i} style={{ marginTop: 8, padding: 10, borderRadius: 12, border: "1px solid #334155", background: "#0b1220" }}>
                  <div style={{ fontWeight: 600 }}>{r.title}</div>
                  <div style={small}>{r.detail}</div>
                </div>
              ))}
              {recs.length === 0 && <div style={small}>All good! Keep allocations steady and revisit when circumstances change.</div>}
            </div>
            <p style={{ ...small, marginTop: 8 }}>
              LIC is primarily insurance; consider a pure term plan for cover and use surplus for higher‑yield investments once rent ends.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
