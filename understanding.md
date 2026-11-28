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

## 6. Current state (28 Nov, 15:12 IST)

| Piece | State |
|---|---|
| Offline practice runs with the A33 fixes (bug1 to bug4) | 80.9, 73.6, 70.1, 76.8 (average 75.4); the earlier code averaged 69.1 over five runs |
| Questions in those runs | about 88; none wrong or hallucinated in the offline judge |
| Jobs still failing under current rules | travel-day meeting (S21), sharing news (S23), late-night message (S20) |
| Pushed | up to `fd14c58`; the A33 and A34 fixes are local only |
| To do | review MEMORY.md, push, re-export sessions, Hawk Eye submit, form, tell an organizer about the Opus review sessions |

Test runs: start `python -m harness.proxy --port 8787`, run the server with
`OPENAI_BASE_URL=http://127.0.0.1:8787/v1`, add `--proxy http://127.0.0.1:8787` to the harness.

### How it works

1. **Intake:** structured events map to rows with no LLM call. Free text goes through an injection
   regex, then one LLM extraction call.
2. **Gate and store:** SQLite `facts` table in memory. No vector DB: embeddings sit in the table and
   are compared with NumPy. The user's facts win; conflicting content from others is a `claim`.
3. **Update:** a new value closes the old row and adds a new one.
4. **Forget:** request written to `todo.md`, LLM plans deletions and rewrites of shared facts, a term
   scan and an LLM audit remove leftovers, rows are deleted, `todo.md` is cleared last.
5. **Recall:** tag 0.3, BM25 0.3, embeddings 0.4; top 8 rows; one LLM call answers.

### Remaining problems

| # | Problem |
|---|---|
| 1 | `/act` is often over-cautious; attribution bug fixed |
| 2 | `derived_from`, summaries and linking of related changes are missing |
| 3 | Plans get no end date; repeated RSVPs do not close the earlier one |
| 4 | Abstention relies only on the answering model |
| 5 | Tier and low-weight noise are ignored at recall; most facts are stored low-weight |
| 6 | With no marker kept, `/act` cannot tell that backlog items in the mock world were forgotten |
| 7 | Practice misses: the low-salience and routine-exception questions |
| 8 | Messages with several pasted blocks could exceed 2 model calls |

### Found while diagramming (28 Nov, not fixed)

Reproduced with a stubbed model:

- A new value under the same subject and predicate closes the old one, even if both are true
  (a second allergy closes the first).
- Different predicate names (`lives_in`, `moved_to`) leave both values current.
- A typed forget flags derived facts instead of deleting them (differs from D10).
- A paste with no lead-in phrase or long quotes counts as the user's own words.

From reading the code: tier is never used in recall or jobs; repeating an unconfirmed value does
not confirm it; a failed extraction is not retried. Table rows 2, 3 and 5 above are partly out of
date.

### Demo UI (added 12:50)

Next.js in `ui/` (chat and `/admin`), calling `demo.py`, which uses the same `MemorySystem`.
Run `python demo.py`, then `cd ui && npm install && npm run build && npm start`, and open
http://127.0.0.1:3000. It runs outside Docker. Latest practice score: **63.0 / 100**
(`runs/proxy5`: questions 77.1, actions 41.9).

## 7. Before submitting

- **API key in session logs:** `.env` was read and edited in this coding session, so the raw
  session file contains the key. Scrub it (and personal details) from `prompt_history/` before
  committing to the public repo.
- Confirm Hawk Eye reports READY (README step 3).
- Pick exactly one track.
- `.dockerignore` excludes `.venv/` but the local folder is `venv/`, so it would be copied into
  the image. Rename it or check with an organizer before editing that file.
- Stray folders named `$HOME`, `-Force` and `cd` are in the repo root, probably from running
  PowerShell commands in bash. Check them before removing.
- Run `python scripts/check_submission.py . --live http://localhost:8000`.
- Fill `MEMORY.md`, add the README section, push, run `hawk-eye-collector submit`, send the form.
- Code freeze: **17:00 IST**.

## 8. Next steps

1. Decide how `/act` stays safe (D-open-5), then build it.
2. Docker build and submission check.
3. `MEMORY.md`, README, `prompt_history/` (scrub the API key).
4. Demo UI if time remains.

## 9. Commands (Windows)

```powershell
python scripts\smoke_test.py
python server.py
python -m harness.run --system http://localhost:8000 --data data/dev/persona_a --world auto --judge offline --out runs/try1
docker compose up --build -d
```
