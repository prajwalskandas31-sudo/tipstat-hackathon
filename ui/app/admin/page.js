"use client";
import { useState } from "react";
import { post, useDemoState } from "../../lib/demo";

const STAGES = [
  ["extract", "Extract", "Pull candidate facts"],
  ["gate", "Gate", "Store, claim or block"],
  ["store", "Store", "Quote, source, tier"],
  ["update", "Update", "Close old facts, forget"],
  ["recall", "Recall", "Pick relevant facts"],
];
const COLOUR = {
  stored: "green", stored_low_weight: "grey", stored_claim: "amber", reinforced: "blue", blocked: "red",
  updated: "blue", cancelled: "blue", deleted: "red", pending: "amber", error: "red",
};
const TABS = {
  All: () => true,
  Profile: (f) => f.tier === "profile",
  Probation: (f) => f.tier === "probation",
  Events: (f) => f.tier === "event",
  Claims: (f) => f.status === "claim",
  History: (f) => f.valid_to,
};

function Meter({ label, used, limit }) {
  return (
    <div className="meter">
      <span className="muted">{label}: {used} of {limit}</span>
      <progress value={Math.min(used, limit)} max={limit} />
    </div>
  );
}

function Timeline({ facts, chosen }) {
  const f = facts.find((x) => x.id === chosen);
  if (!f) return <div className="muted">Click a memory to see its history.</div>;
  const chain = facts.filter((x) => x.subject === f.subject && x.predicate === f.predicate);
  return (
    <ol className="timeline">
      {chain.map((x) => (
        <li key={x.id} className={x.valid_to || x.status === "claim" ? "old" : "now"}>
          <b>{x.value}</b>
          <div className="muted">
            {x.source_message_id} · {x.source_ts?.slice(0, 16).replace("T", " ")}
            {x.valid_to ? ` · until ${x.valid_to}` : x.status === "claim" ? " · unconfirmed claim" : ` · ${x.status}`}
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function Admin() {
  const [chosen, setChosen] = useState(null);
  const { state, offline, load } = useDemoState();
  const [tab, setTab] = useState("All");
  const [question, setQuestion] = useState("");
  const [probe, setProbe] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const inc = state.incoming || {};
  const logs = inc.logs || [];
  const used = [...(inc.recalled || []), ...((probe?.trace || []).map((t) => t.id).filter(Boolean))];
  const blocked = logs.some((l) => l.decision === "blocked");
  const hit = {
    extract: Boolean(inc.id),
    gate: logs.length > 0,
    store: (inc.added || []).length > 0,
    update: logs.some((l) => l.stage === "update" || l.stage === "forget"),
    recall: used.length > 0,
  };

  async function run(path, body) {
    setBusy(true);
    const result = await post(path, body);
    setError(result.error || "");
    await load();
    setBusy(false);
    return result;
  }

  return (
    <div className="dark">
      <header>
        <b>Memory Admin Console</b>
        <span className="tag red">{offline ? "offline" : "live"}</span>
        <span className="muted">{inc.id ? `message ${inc.id}` : "idle"}</span>
        <span className="grow" />
        <a href="/admin/evals">Evals and metrics</a>
        <button disabled={busy} onClick={() => { setProbe(null); run("/demo/replay", {}); }}>⇥ Step practice message</button>
        <button disabled={busy} onClick={() => { setProbe(null); run("/demo/reset", {}); }}>Reset</button>
      </header>
      <div className="console">
        {error && <p className="error">{error}</p>}
        <div className="panel">
          <h3>Incoming message · origin-tagged</h3>
          {!inc.id && <span className="muted">Waiting for a message...</span>}
          {inc.typed && <><span className="tag green">typed</span> {inc.typed} </>}
          {inc.pasted && <><span className="tag amber">pasted</span> {inc.pasted}</>}
        </div>
        <div className="stages">
          {STAGES.map(([key, name, text]) => (
            <div key={key} className={`panel stage${hit[key] ? " done" : ""}${key === "gate" && blocked ? " blocked" : ""}`}>
              <b>{name}</b>
              <div className="muted">{text}</div>
            </div>
          ))}
        </div>
        <div className="panel meters">
          <h3>Cost meter</h3>
          <Meter label="This message: model calls" used={inc.calls || 0} limit={2} />
          <Meter label="This message: input tokens" used={inc.tokens || 0} limit={10000} />
          <span className="muted">
            Run total: {state.usage.calls} calls · ~{state.usage.tokens} input tokens
            {state.usage.cost > 0 && ` · $${state.usage.cost.toFixed(4)} reported by the gateway`}
          </span>
        </div>
        <form className="panel" onSubmit={async (e) => {
          e.preventDefault();
          if (question.trim()) setProbe(await run("/demo/ask", { question }));
        }}>
          <div className="row">
            <input placeholder="Probe: ask the memory a question" value={question} onChange={(e) => setQuestion(e.target.value)} />
            <button disabled={busy}>Ask</button>
          </div>
          {probe?.answer && <div className="fact">{probe.answer}</div>}
          {(probe?.evidence || []).map((e, i) => <div key={i} className="muted">{e.message_id}: “{e.text}”</div>)}
        </form>
        <div className="cols">
          <div className="panel">
            <h3>Gate decisions · this message</h3>
            {!logs.length && <div className="muted">No decisions for this message.</div>}
            {logs.map((l) => {
              const detail = JSON.parse(l.detail || "{}");
              const f = state.facts.find((x) => x.id === (detail.new_id || detail.id));
              return (
                <div key={l.id} className="fact">
                  {f && <div>{f.subject} {f.predicate}: {f.value}<div className="muted">origin {f.origin} · {f.kind} · {f.category}</div></div>}
                  <span className={`tag ${COLOUR[l.decision] || "grey"}`}>{l.decision.replaceAll("_", " ")}</span> {l.reason}
                </div>
              );
            })}
          </div>
          <div className="panel">
            <h3>Memory store</h3>
            <div className="row wrap">
              {Object.keys(TABS).map((name) => (
                <button key={name} className={tab === name ? "on" : ""} onClick={() => setTab(name)}>{name}</button>
              ))}
            </div>
            {state.facts.filter(TABS[tab]).reverse().map((f) => (
              <div key={f.id} onClick={() => setChosen(f.id)} className={`fact${(inc.added || []).includes(f.id) ? " new" : ""}${f.valid_to ? " closed" : ""}${used.includes(f.id) ? " used" : ""}`}>
                <div>{f.subject} · {f.predicate}: {f.value}</div>
                <div className="muted">
                  “{f.quote}” · {f.source_message_id} · {f.kind} · {f.tier}
                  {f.valid_to && ` · until ${f.valid_to}`}
                  {f.status !== "active" && ` · ${f.status}`}
                </div>
              </div>
            ))}
          </div>
          <div className="panel">
            <h3>Fact timeline</h3>
            <Timeline facts={state.facts} chosen={chosen} />
            <h3>Audit log</h3>
            <div className="log">
              {[...state.logs].reverse().map((l) => <div key={l.id}>{l.message_id} {l.decision.toUpperCase()} · {l.reason}</div>)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
