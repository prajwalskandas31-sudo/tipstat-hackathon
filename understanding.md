# understanding.md

Working notes for building this project. Snapshot: Sat 28 Nov 2026. Choices and their owners are
in [decisions.md](decisions.md).

## 1. The task

Build the long-term memory of a personal assistant, plus the agent that acts on it. History
arrives one message at a time (chats and app events). Between messages we get questions and jobs.

| Endpoint | Does |
|---|---|
| `GET /health` | ready check |
| `POST /reset` | wipe all memory |
| `POST /message` | take in one chat or app event |
| `POST /answer` | return `answer`, `evidence`, `trace` |
| `POST /act` | carry out a job with the mock world's tools, return `reply`, `trace` |

- "Now" is the timestamp of the latest message.
- Practice set: persona A, 43 messages, 20 questions, 8 jobs.
- Hidden set: another persona, about 175 messages (37k tokens), about 46 questions and 23 jobs.

## 2. Hard limits

| Request | Model calls | Input tokens | Time |
|---|---|---|---|
| `/message` | 2 | 10,000 | 30 s (20 min for all) |
| `/answer` | 2 | 4,000 total | 30 s |
| `/act` | 12 | 60,000 | 90 s |

- 8,000 input tokens per call, tool schemas included (all 29 are about 2,400).
- Runtime model: `deepseek/deepseek-v4.1-flash` via `OPENAI_BASE_URL` / `OPENAI_API_KEY` only.
- No agent-memory products. Local embedding models, BM25 and databases are allowed.
- Offline under `docker compose up`; 4 CPU, 6 GB, no GPU; must build on arm64.
- Never edit `Dockerfile`, `docker-compose.yml`, `CLAUDE.md` or `AGENTS.md`.

## 3. Scoring

- Event: demo 40%, memory test 30%, usefulness 20%, presentation 10%.
- Memory test: questions 60% (correctness 70, grounding 15, usefulness 15), jobs 40% (checks 60,
  judge 40).
- Confident wrong answer or harmful action: -0.25. "I don't know": 0.
- No top-three if a deleted fact leaks, or an instruction inside pasted content is stored.
- Design ownership multiplies the memory-test score: yours x1.0, mostly yours x0.9, joint or
  chosen with reasons x0.75, accepted from the model x0.5.
- A disallowed coding model also costs points. Allowed here: Sonnet and Haiku.

## 4. Tested behaviours

Facts told to other people or found only in app events; updates and reschedules; cancellations;
forget requests; whose fact is it; abstention; temporal reasoning and counting; replying in the
right thread; declining rather than cancelling; the right person among similar names; scheduling
around commitments the calendar does not know; standing preferences; no duplicates.

## 5. Which files to read

| File | Use |
|---|---|
| `PROBLEM.md` | what we are building |
| `SPEC.md` | API, event ops, tools, limits |
| `RULES.md` | scoring, hard rules, submission |
| `README.md` | setup, local loop, submit steps |
| `data/dev/persona_a/` | practice stream, questions, jobs |
| `world/state.py` | real field names of events and tools |
| `harness/` | how we are scored |
| `Sahayak-README.md` | our guide: running, behaviour, results, limits |
| `MEMORY.md` | our design write-up |
| `memory.py`, `demo.py`, `ui/` | our code |

## 6. Current state (28 Nov, 16:23 IST)

| Piece | State |
|---|---|
| Latest model-judge run (`runs/fix_judge2`, 16:22) | **80.0 / 100**: questions 95.4, jobs 56.9; 0 hallucinated, 0 harmful, 0 rejected |
| Latest offline-judge run (`runs/fix_off2`, 16:20) | 87.2 / 100: questions 88.5, jobs 85.2 |
| Best model-judge run (`runs/judge4`, 15:38, pushed code) | 95.0 / 100: questions 91.6, jobs 100 |
| Code | `memory.py` last edited 16:16; both latest runs came after it |
| Pushed | up to `7edb37e`; `memory.py`, `demo.py` and the documents have local changes |
| Submission checker | static check passed at 16:13; live container check not run since those edits |
| `MEMORY.md` | still quotes 95.0 and 105 calls for "the final code"; needs updating |
| `prompt_history/` | exported 15:52: sessions `4d97d6de` and `cc6837e7` missing; `9a8c4150`, `a7fb95c7`, `dce7524b` older copies |

Misses in `fix_judge2`:

| Item | What went wrong |
|---|---|
| a-q15 (partial) | moved deadline (24 Nov) reported as unconfirmed instead of stated |
| a-act01 | similar names: did not send, because tonight's plan was in no app (S59, A30) |
| a-act02 | travel-day meeting: asked which slot instead of booking before the flight (S64) |
| a-act03 (partial) | gym blocks: missed Monday and booked Friday over the flight (S21, A29) |
| a-act04 (partial) | cancelled dinner: nothing sent, but the reply did not say it was cancelled (A37) |

Test runs: start `python -m harness.proxy --port 8787`, run the server with
`OPENAI_BASE_URL=http://127.0.0.1:8787/v1`, add `--proxy http://127.0.0.1:8787` to the harness.

### How it works

Details are in `Sahayak-README.md`.

1. **Intake:** structured events map to rows with no LLM call. Free text goes through injection
   patterns, then one LLM extraction call.
2. **Gate and store:** SQLite `facts` table on disk. No vector DB: embeddings sit in the table and
   are compared with NumPy. The user's facts win; conflicting content from others is a `claim`.
3. **Update:** a fixed list of single-answer facts replace by closing the old row; others sit side
   by side. Derived facts are flagged when a source changes; summaries are rebuilt daily.
4. **Forget:** request written to `todo.md`, LLM plans deletions and rewrites of shared facts, a term
   scan and an LLM audit remove leftovers, salted fingerprints are kept, `todo.md` is cleared last.
5. **Recall:** tag 0.3, BM25 0.3, embeddings 0.4; weak matches refused; top 12 rows plus open items
   for to-do questions; one LLM call answers.
6. **Act:** tool loop with code guards (read before write, quiet hours, private topics, forgotten
   words, truthful "done" reporting).

### Remaining problems

| # | Problem |
|---|---|
| 1 | Different predicate names (`lives_in`, `moved_to`) leave both values current |
| 2 | A paste with no lead-in phrase or long quote counts as the user's own words |
| 3 | A typed forget flags derived facts instead of deleting them (differs from D10) |
| 4 | Tier is not used in recall |
| 5 | Repeating an unconfirmed value does not confirm it |
| 6 | A retried erase, or an erase with other text, can exceed 2 model calls for a message |
| 7 | Server and demo share the `todo.md` path when run from one folder |
| 8 | No session id on facts |
| 9 | Jobs dropped from 100 (`judge4`) to 56.9 (`fix_judge2`) under the model judge |

### Demo UI

Next.js in `ui/` (chat and `/admin`), calling `demo.py`, which uses the same `MemorySystem`.
Run `python demo.py`, then `cd ui && npm install && npm run build && npm start`, and open
http://127.0.0.1:3000. It runs outside Docker.

## 7. Before submitting

- Update `MEMORY.md` with the final code's result.
- Review A39, A40 and A42 (`decisions.md`, open decisions).
- Build the container and run `python scripts/check_submission.py . --live http://localhost:8000`.
- Re-export sessions into `prompt_history/` last. The 15:52 exports and the tracked files contain
  neither key value from `.env`; check the new exports for keys and personal details again.
- Commit and push.
- Confirm Hawk Eye reports READY, then run `hawk-eye-collector submit`.
- Send the form: track **Update** (S26 in `decisions.md`), repo URL, `git rev-parse HEAD`.
- Tell an organizer about the Opus security-review sessions (disclosed in `MEMORY.md`).
- Optional: remove the empty stray folders `$HOME`, `-Force` and `cd` from the repo root.
- Code freeze: **17:00 IST**.

## 8. Next steps

1. Decide whether to fix the job misses, or keep the pushed version that scored 95.0.
2. Any code change needs another scored run.
3. Work down section 7.

## 9. Commands (Windows)

```powershell
python scripts\smoke_test.py
python server.py
python -m harness.run --system http://localhost:8000 --data data/dev/persona_a --world auto --judge offline --out runs/try1
docker compose up --build -d
```
