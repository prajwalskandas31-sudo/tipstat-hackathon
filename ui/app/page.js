"use client";
import { useState } from "react";
import { post, useDemoState } from "../lib/demo";

const GROUPS = [
  ["Health & safety", (f) => f.category === "health"],
  ["Coming up", (f) => f.category === "plan"],
  ["Preferences", (f) => f.category === "preference"],
  ["About you", (f) => f.subject.toLowerCase() === "user"],
  ["People, work and more", () => true],
];

function Memories({ facts, onForget, busy }) {
  const [why, setWhy] = useState(null);
  let left = facts.filter((f) => !f.valid_to);
  const sections = GROUPS.map(([title, match]) => {
    const items = left.filter(match);
    left = left.filter((f) => !match(f));
    return [title, items];
  }).filter(([, items]) => items.length);

  return (
    <>
      <h1>🧠 My memories</h1>
      <p className="muted">What Sahayak remembers, and where each memory came from.</p>
      {!sections.length && <p className="muted">Nothing yet.</p>}
      {sections.map(([title, items]) => (
        <section key={title}>
          <h3>{title}</h3>
          {items.map((f) => {
            const old = facts.find((o) => o.id === f.supersedes);
            const who = f.origin === "user_typed" ? "you said" : f.author || f.origin;
            return (
              <div key={f.id} className="card">
                <div className="grow">
                  <b>{f.subject} · {f.predicate.replaceAll("_", " ")}: {f.value}</b>
                  <div className="muted">
                    From {f.source_message_id} · {who}: “{f.quote}”
                    {old && ` · previously ${old.value}`}
                    {f.status !== "active" && ` · ${f.status}`}
                  </div>
                  {why === f.id && (
                    <div className="chip">
                      Why I know this: {f.kind} in {f.source_message_id} at {f.source_ts}; tier {f.tier};
                      mentioned {f.mention_count} time(s).
                    </div>
                  )}
                </div>
                <button onClick={() => setWhy(why === f.id ? null : f.id)}>Why?</button>
                <button className="danger" disabled={busy} onClick={() => onForget(f.id)}>Forget</button>
              </div>
            );
          })}
        </section>
      ))}
    </>
  );
}

export default function Chat() {
  const { state, offline, load } = useDemoState();
  const [page, setPage] = useState("chat");
  const [text, setText] = useState("");
  const [pasted, setPasted] = useState("");
  const [showPaste, setShowPaste] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(path, body) {
    setBusy(true);
    const result = await post(path, body);
    setError(result.error || "");
    await load();
    setBusy(false);
  }

  function submit(event) {
    event.preventDefault();
    if (busy || !(text.trim() || pasted.trim())) return;
    run("/demo/send", { text, pasted });
    setText("");
    setPasted("");
    setShowPaste(false);
  }

  const memoryButton = (
    <button className={page === "memories" ? "on" : ""} onClick={() => setPage("memories")}>
      🧠 My memories
    </button>
  );

  return (
    <>
      <header>
        <div className="logo">S</div>
        <b>Sahayak</b>
        <span className="muted">your AI assistant</span>
        <span className="grow" />
        {memoryButton}
      </header>
      <div className="shell">
        <nav>
          <button className={page === "chat" ? "on" : ""} onClick={() => setPage("chat")}>Chat</button>
          {memoryButton}
        </nav>
        <main>
          {offline && <p className="error">The demo API is not reachable. Start it with: python demo.py</p>}
          {error && <p className="error">{error}</p>}
          {page === "memories" ? (
            <Memories facts={state.facts} busy={busy} onForget={(id) => run("/demo/forget", { id })} />
          ) : (
            <>
              {state.chat.map((m) => (
                <div key={m.id} className="turn">
                  <div className="me">
                    {m.user}
                    {m.pasted && <div className="paste">📋 {m.pasted}</div>}
                  </div>
                  <div className="bot">{m.reply}</div>
                  {m.saved.length > 0 && (
                    <button className="chip" onClick={() => setPage("memories")}>
                      🧠 Saved to memory: {m.saved.slice(0, 3).join(" · ")}
                    </button>
                  )}
                  {m.removed > 0 && <div className="chip">🧠 {m.removed} memories forgotten</div>}
                </div>
              ))}
              <form onSubmit={submit}>
                {showPaste && (
                  <textarea rows={3} placeholder="Paste an article or email here" value={pasted}
                    onChange={(e) => setPasted(e.target.value)} />
                )}
                <div className="row">
                  <button type="button" onClick={() => setShowPaste(!showPaste)}>📋 Paste</button>
                  <input placeholder="Message Sahayak..." value={text} onChange={(e) => setText(e.target.value)} />
                  <button disabled={busy}>{busy ? "..." : "Send"}</button>
                </div>
              </form>
            </>
          )}
        </main>
      </div>
    </>
  );
}
