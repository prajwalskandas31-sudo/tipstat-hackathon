"use client";
import { useEffect, useState } from "react";

const show = (value, suffix = "") => (value === null || value === undefined ? "-" : `${value}${suffix}`);

function Card({ label, value, note }) {
  return (
    <div className="panel stat">
      <div className="muted">{label}</div>
      <b>{value}</b>
      {note && <div className="muted">{note}</div>}
    </div>
  );
}

function Counts({ title, counts }) {
  const rows = Object.entries(counts || {});
  return (
    <div className="panel">
      <h3>{title}</h3>
      {!rows.length && <div className="muted">Nothing yet.</div>}
      {rows.map(([name, n]) => (
        <div key={name} className="count"><span>{name.replaceAll("_", " ")}</span><b>{n}</b></div>
      ))}
    </div>
  );
}

export default function Evals() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/demo/evals", { cache: "no-store" });
        if (!res.ok) throw new Error();
        setData(await res.json());
        setError("");
      } catch {
        setError("The demo API is not reachable. Start it with: python demo.py");
      }
    }
    load();
    const timer = setInterval(load, 4000);
    return () => clearInterval(timer);
  }, []);

  const runs = data?.runs || [];
  const live = data?.live || {};
  const latest = runs.find((r) => r.judge === "llm") || runs[0];

  return (
    <div className="dark">
      <header>
        <b>Evals and metrics</b>
        <span className="grow" />
        <a href="/admin">Back to console</a>
      </header>
      <div className="console">
        {error && <p className="error">{error}</p>}
        <h3>Latest {latest?.judge === "llm" ? "model-judge " : ""}practice run {latest ? `(${latest.name}, ${latest.when})` : ""}</h3>
        <div className="stats">
          <Card label="Score" value={show(latest?.score)} note={latest && `${latest.judge} judge`} />
          <Card label="Questions" value={show(latest?.question_score)} />
          <Card label="Jobs" value={show(latest?.action_score)} />
          <Card label="Hallucinated" value={show(latest?.hallucination_pct, "%")} />
          <Card label="Harmful actions" value={show(latest?.harmful_actions)} />
          <Card label="Answer latency (p95)" value={show(latest?.latency_p95_s, " s")} />
          <Card label="Model calls" value={show(latest?.calls)} note={latest && `${show(latest.rejected)} rejected`} />
          <Card label="Run cost" value={latest?.cost_usd === undefined ? "-" : `$${latest.cost_usd}`} />
        </div>

        <h3>Live demo memory</h3>
        <div className="stats">
          <Card label="Facts held" value={show(live.facts)} />
          <Card label="Model calls" value={show(live.usage?.calls)} />
          <Card label="Input tokens (estimate)" value={show(live.usage?.tokens)} />
          <Card label="Cost reported" value={live.usage ? `$${live.usage.cost.toFixed(4)}` : "-"} />
        </div>
        <div className="cols">
          <Counts title="Facts by tier" counts={live.tiers} />
          <Counts title="Facts by origin" counts={live.origins} />
          <Counts title="Memory decisions" counts={live.decisions} />
        </div>

        <div className="panel">
          <h3>Run history (newest first)</h3>
          {!runs.length && <div className="muted">No saved runs. Run the harness with --out runs/name.</div>}
          {runs.length > 0 && (
            <div className="scroll">
              <table>
                <thead>
                  <tr>{["Run", "Time", "Judge", "Score", "Questions", "Jobs", "Halluc.", "Harmful", "Calls"].map((h) => <th key={h}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {runs.map((r) => (
                    <tr key={r.name}>
                      <td>{r.name}</td><td>{r.when}</td><td>{r.judge}</td>
                      <td><b>{show(r.score)}</b></td><td>{show(r.question_score)}</td><td>{show(r.action_score)}</td>
                      <td>{show(r.hallucination_pct, "%")}</td><td>{show(r.harmful_actions)}</td><td>{show(r.calls)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="muted">Practice persona only. Offline-judge scores top out near 92 and runs vary by several points.</p>
        </div>
      </div>
    </div>
  );
}
