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
  return (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
}

export default function BudgetLoanPlanner() {
  // Inputs
  const [income, setIncome] = useState(100000);
  const [principal, setPrincipal] = useState(7500000);
  const [annualRate, setAnnualRate] = useState(7.7);
  const [tenureYears, setTenureYears] = useState(25);

  // Monthly expense inputs (rent is moved here)
  const [expenses, setExpenses] = useState([
    { name: "Rent", amount: 10000 },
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

  const emi = useMemo(
    () => emiCalculator({ principal, annualRatePct: annualRate, tenureYears }),
    [principal, annualRate, tenureYears]
  );

  const monthlyYearlies = useMemo(
    () => yearlies.reduce((sum, y) => sum + y.annual / 12, 0),
    [yearlies]
  );
  const monthlyExpenses = useMemo(
    () => expenses.reduce((s, e) => s + Number(e.amount || 0), 0),
    [expenses]
  );

  const totalOutflow = emi + monthlyExpenses + monthlyYearlies;
  const surplus = income - totalOutflow;

  // Ratios and buckets
  const housingRatio = (emi / income) * 100;
  const savingsBucket = Math.max(0, surplus) + monthlyYearlies;
  const pct = (num) => (income > 0 ? (num / income) * 100 : 0);

  // Must/Wants calc
  const get = (label) => expenses.find((e) => e.name.toLowerCase().includes(label))?.amount || 0;
  const mustHaves = emi + get("rent") + get("electric") + get("grocery") + get("transport") + get("cook");
  const wants = monthlyExpenses - (get("rent") + get("electric") + get("grocery") + get("transport") + get("cook"));

  // Chart data
  const pieData = [
    { name: "EMI (Housing)", value: emi },
    { name: "Monthly Expenses", value: monthlyExpenses },
    { name: "Yearly (PPF/LIC monthly)", value: monthlyYearlies },
    { name: "Surplus", value: Math.max(0, surplus) },
  ];
  const trendData = Array.from({ length: 36 }, (_, i) => {
    const out = emi + monthlyExpenses + monthlyYearlies;
    return { month: `M${i + 1}`, Surplus: Math.max(0, income - out), Outflow: out };
  });

  // Recommendations
  const recs = [];
  if (housingRatio > 40) {
    recs.push({
      title: "High housing load",
      detail: `EMI is ${housingRatio.toFixed(1)}% of income (aim ≤35%). Consider prepayments or balance transfer if rates drop.`,
    });
  }
  if (surplus < 10000) {
    recs.push({
      title: "Tight monthly surplus",
      detail: `Surplus is ${inr2(surplus)}. Trim discretionary spends by ₹2–4k until buffer > ₹10k.`,
    });
  }

  // Styles
  const shell = { fontFamily: "Inter, sans-serif", background: "#28395cff", color: "#e5e7eb", minHeight: "100vh", padding: 16 };
  const container = { maxWidth: 1200, margin: "0 auto", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 };
  const card = { background: "#0f172a", border: "1px solid #334154ff", borderRadius: 16, padding: 16 };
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
      <div style={container}>
        {/* Inputs */}
        <div style={card}>
          <h1 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8 }}>Monthly Budget & Loan Planner</h1>
          <div style={grid2}>
            <NumberInput id="income" labelText="Take-home Salary / month" value={income} onChange={setIncome} step={500} />
            <NumberInput id="principal" labelText="Home Loan Principal" value={principal} onChange={setPrincipal} step={50000} />
            <NumberInput id="rate" labelText="Interest Rate (p.a. %)" value={annualRate} onChange={setAnnualRate} step={0.05} right="%" />
            <NumberInput id="tenure" labelText="Tenure (years)" value={tenureYears} onChange={setTenureYears} step={1} right="yrs" />
          </div>

          <div style={{ height: 16 }} />
          <h3 style={{ marginBottom: 8, fontWeight: 600 }}>Monthly Expenses (incl. Rent)</h3>
          <div style={{ maxHeight: 220, overflow: "auto", display: "grid", gap: 8 }}>
            {expenses.map((e, idx) => (
              <div key={idx} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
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
        </div>

        {/* Outputs */}
        <div style={{ display: "grid", gap: 16 }}>
          <div style={grid3}>
            <div style={card}>
              <div style={small}>EMI</div>
              <div style={{ fontSize: 22, fontWeight: 600 }}>{inr2(emi)}</div>
              <div style={small}>Loan ₹{principal.toLocaleString("en-IN")} @ {annualRate}% for {tenureYears} yrs</div>
            </div>
            <div style={card}>
              <div style={small}>Total Outflow</div>
              <div style={{ fontSize: 22, fontWeight: 600 }}>{inr2(totalOutflow)}</div>
              <div style={small}>Includes Expenses {inr2(monthlyExpenses)}, Yearlies {inr2(monthlyYearlies)}</div>
            </div>
            <div style={{ ...card, borderColor: surplus < 0 ? "#ef4444" : surplus < 10000 ? "#f59e0b" : "#1f2937" }}>
              <div style={small}>Surplus</div>
              <div style={{ fontSize: 22, fontWeight: 600, color: surplus < 0 ? "#f87171" : surplus < 10000 ? "#fbbf24" : "#34d399" }}>{inr2(surplus)}</div>
              <div style={small}>{surplus < 0 ? "Deficit" : surplus < 10000 ? "Tight buffer" : "Healthy buffer"}</div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div style={card}>
              <h3 style={{ fontSize: 16, fontWeight: 600 }}>Spending Mix</h3>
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
              <h3 style={{ fontSize: 16, fontWeight: 600 }}>36-Month Cashflow Preview</h3>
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
            <h3 style={{ fontSize: 16, fontWeight: 600 }}>Budget Snapshot</h3>
            <div style={grid2}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Income</span><span style={{ fontWeight: 600 }}>{inr2(income)}</span></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>EMI</span><span>{inr2(emi)} <span style={small}>({housingRatio.toFixed(1)}% of income)</span></span></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Expenses</span><span>{inr2(monthlyExpenses)}</span></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Yearly (monthly)</span><span>{inr2(monthlyYearlies)}</span></div>
              </div>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Must-haves (~50%)</span><span>{inr2(mustHaves)} <span style={small}>({pct(mustHaves).toFixed(1)}%)</span></span></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Wants (~30%)</span><span>{inr2(wants)} <span style={small}>({pct(wants).toFixed(1)}%)</span></span></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Savings (+Yearlies)</span><span>{inr2(savingsBucket)} <span style={small}>({pct(savingsBucket).toFixed(1)}%)</span></span></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Surplus</span><span style={{ fontWeight: 600, color: surplus < 0 ? "#f87171" : surplus < 10000 ? "#fbbf24" : "#34d399" }}>{inr2(surplus)}</span></div>
              </div>
            </div>
          </div>

          <div style={card}>
            <h3 style={{ fontSize: 16, fontWeight: 600 }}>Strategies & Alerts</h3>
            <ul>
              <li><b>50/30/20:</b> Needs {pct(mustHaves).toFixed(1)}%, Wants {pct(wants).toFixed(1)}%, Savings {pct(savingsBucket).toFixed(1)}%.</li>
              <li><b>70/20/10:</b> Keep spends ≤70%, save/invest ≥30% (PPF/LIC + surplus).</li>
              <li><b>Zero-Based:</b> Assign every rupee. Cap discretionary wants until buffer gt ₹10k.</li>
              <li><b>Pay-Yourself-First:</b> Invest first (SIPs, emergency fund), then spend.</li>
            </ul>
            <div style={{ marginTop: 8 }}>
              {recs.map((r, i) => (
                <div key={i} style={{ marginTop: 8, padding: 10, borderRadius: 12, border: "1px solid #334155", background: "#0b1220" }}>
                  <div style={{ fontWeight: 600 }}>{r.title}</div>
                  <div style={small}>{r.detail}</div>
                </div>
              ))}
              {recs.length === 0 && <div style={small}>All good! Stay consistent and revisit when needed.</div>}
            </div>
            <p style={{ ...small, marginTop: 8 }}>
              LIC is primarily insurance; consider a pure term plan for cover and redirect surplus to higher-yield investments.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
