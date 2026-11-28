# decisions.md

Log of decisions. **Owner** records who actually made each one:
`user` = proposed by me, the participant; `chosen` = the assistant offered options and I picked;
`assistant` = the coding assistant set it without asking (needs my review).

## Design decisions (from my venue playbook)

| ID | Decision | Reason given in the playbook | Owner | In code |
|---|---|---|---|---|
| D1 | Pipeline: Extract, Gate, Store, Update/Forget, Recall | structure of the system | user | yes |
| D2 | Fact record: subject, predicate, value, quote, source ids, origin, kind, valid_from/to, mention count, tier, derived_from | source for every fact | user | yes, except session id |
| D3 | Only user-typed text creates facts; pasted and tool text is reference only; instruction-like lines blocked and logged | injection firewall | user | revised by S8, S11, S12: other text is stored with its origin; blocking and logging yes |
| D4 | Two tiers; promote on repeat mention or clear importance | removes one-off noise | user | yes, but recall ignores tier |
| D5 | Safety-critical facts skip probation | e.g. allergy | user | yes |
| D6 | Plans expire and never become profile traits | a plan is not a trait | user | yes: check date, user asked once |
| D7 | A search is not a fact about the person | no guessing | user | partly: a pattern marks it low importance |
| D8 | Close, do not overwrite; link related changes | keep history | user | yes: `supersedes`, `derived_from` |
| D9 | Store only what was said | no invented details | user | prompt, plus a filter on repeated-back facts |
| D10 | Deletion cascades to derived facts and summaries | real deletion | user | partly: summaries dropped; the Forget button deletes derived facts, a typed request flags them |
| D11 | Tombstones hold no readable content | probes cannot leak | user | yes (revised by S14, S50, S51) |
| D12 | Rebuild summaries from facts and quotes only | stops drift | user | yes, once a day |
| D13 | Cheap rules first, LLM second | cost budget | user | yes |
| D14 | Audit log of stored, skipped, blocked, with reason | demo and trust | user | yes, shown in the admin console |
| D15 | Demo: user view plus admin console | live demo | user | yes, in `ui/` |

## Decisions made in this session (28 Nov 2026)

| ID | Decision | Reason | Owner |
|---|---|---|---|
| S1 | Focus: Remember and Update | my choice | user |
| S2 | Recall is a hybrid of semantic, keyword and other signals | cheap, fast, strong on all question formats | user |
| S3 | All three signals scored for every question | local model costs no LLM budget; small fact set | chosen |
| S4 | SQLite for storage | single file, easy filtering | chosen |
| S5 | Core pipeline first, demo UI if time remains | code freeze at 17:00 | chosen |
| S6 | Keep `understanding.md` and `decisions.md` | shared understanding and context limits | user |
| S7 | Forget: on "forget about my ex Riya", first find all information related to Riya and delete all of it, and lastly delete the latest part (the request itself) that was used to find and clear it | real, complete deletion | user |
| S8 | Store facts that come from other people, not only what the user says | later questions, tests or situations may depend on what someone else said | user |
| S9 | A forgotten subject mentioned again later is stored as new and handled like any other information | it is new information | user |
| S10 | Optional: capture some context on the user's feelings at that moment | helps take better decisions | user |
| S11 | What the user says wins over others. Others never change the user's details, especially medical. If a contradiction keeps coming up, prompt the user to check whether something changed | it is the user's personal assistant | user |
| S12 | Articles and emails the user pastes are stored too, as "this article says", never as the user's words (revises D3) | same reason as S8; open to discussion if a conflict appears | user |
| S13 | Mixed facts: remove only the forgotten person's part (option B), clear every hint, audit everything | Kavya is a different person whose information must not be lost; shared facts may be needed | user |
| S14 | Forgetting works from a `todo.md`: list what to clear, clear it all, then clear `todo.md`. No marker is kept (revises D11) | keeps everything clear | user |
| S15 | Prompt the user after about 4-5 repeated contradictions (4 in code) | efficiency matters more than speed of asking | user |
| S16 | Feelings capture is skipped for now, kept as a future option; it may affect tone and what is kept | optional and adds cost | user |
| S17 | `/act` checks all prerequisites before any change | fewer assumptions, better information | user |
| S18 | No guesses: when unsure, say "I am not sure", cite related points and give a one-line simple reason | improves user trust | user |
| S19 | Act on what the user has given, simply and safely; never go looking elsewhere for forgotten information | if the user asked to forget, that is what must happen | user |
| S20 | Blocked by a standing preference: explain why and ask whether to schedule it for the next morning | no unconfirmed action | user |
| S21 | Partly blocked: book clear days, flag the others. Meeting around travel: offer all working times well before it and book the one I confirm | do what is safe, confirm the rest | user |
| S22 | Similar names: never act without checking; confirm with me at all times | acting unaudited may cause trouble | user |
| S23 | Sharing updates: ask what type of information, then confirm what to send from it | I control what is shared | user |
| S24 | Use the official limits only (replaces the tighter limits in A12, A14, A16) | follow the stated rules | user |
| S25 | Model-based judge is allowed, only after a good offline result | avoid spending the key early | user |
| S26 | Submission track: Update (replaces S1's focus for the form) | we score better on it, though it is risky | user |
| S27 | Reject weak matches; back "I don't know" with a one-line reason and related facts | show why it could not be conclusive | user |
| S28 | Approved A1, A2, A5, A6, A9, A13, A15, A16; A3 stands (no weights are given in the kit) | reviewed | user |
| S29 | A4 approved: the first mention is also recorded | nothing is lost before promotion | user |
| S30 | A7 approved, with flagged content also getting a second check by the model | extra safety | user |
| S31 | A17 approved: messages the agent sends also build its memory | memory should stay complete | user |
| S32 | Build `derived_from`, summaries and plan end dates (details to discuss) | all are needed | user |
| S33 | Start the demo UI now, following my reference images | demo is scored | user |
| S34 | Commit and push | a build must be on GitHub | user |
| S35 | Front end in Next.js | my preference | user |
| S36 | A18: reply "yes" if done, "no" if not | the reply must be true | user |
| S37 | Memory is saved on disk | persistent across chats | user |
| S38 | From assistant replies, store only promises and confirmed items (replaces A10) | useful without cost or confusion | user |
| S39 | The model may not overrule the injection pattern (A20 stands) | do not risk the rules | user |
| S40 | Derived facts: verify relationship and authenticity, flag when a source changes, close if unnecessary | keep derived knowledge honest | user |
| S41 | Summarise everything, rebuilt once every 24 hours, losing no information | fits memory and compute | user |
| S42 | Uncertain plans kept separately on a timer; after it, confirm once with me, then close or reschedule | avoid stale plans and endless cost | user |
| S43 | Low-importance facts are hidden unless asked directly | cleanest answers | user |
| S44 | A22: low-importance facts must speak up when the user asks about them | necessary | user |
| S45 | A23: links between facts must work across sessions, spending as little as possible | necessary | user |
| S46 | A24: use the thorough forget (read as: the button does the full audited erase) | better results | user |
| S47 | A22: when a low-importance fact is the closest match, skip the cut-off and let the model judge | more targeted (option b) | user |
| S48 | No direct conclusions unless the user mentioned them; may vary by situation | no guesses | user |
| S49 | Recall sends the top 12 facts, if it improves accuracy and efficiency (changes A3) | better accuracy | user |
| S50 | Keep scrambled fingerprints of forgotten words to filter app history and outgoing messages (revises S14) | forgotten information must not resurface | chosen |
| S51 | Logs show "info removed by user's mention" | I need the logs to work that way | user |
| S52 | Add a fact timeline and cost meter to the demo | missing from the demo | user |
| S53 | Run the model-based judge when the offline score is above 70 | confirm quality without early spending | user |
| S54 | Test derived-fact flagging and links across messages | verify | user |
| S55 | Keep asking on similar names and sharing, and also fix the unattended jobs (settled by S59) | | user |
| S56 | This project's README lives in its own `Sahayak-README.md` | keep it separate | user |
| S57 | A colleague's reported change may become the current value if I never said otherwise, kept uncertain, and checked with me if important | reports matter but are not confirmed | user |
| S58 | Allowed conclusions: next number of a series in order, and counting items I listed (narrows S48) | these follow from what I said | user |
| S59 | Similar names: send when memory points to exactly one person and say who (revises S22) | asking was judged excessive | user |
| S60 | Apply the other session's improvements | do the needful | user |
| S61 | Enforce the quiet-hours rule (S20) in code | an instruction to the model alone was not reliable | user |
| S62 | To-do questions always include open plans and to-dos, even if they rank low | answer from every possible match; the cost is fine | user |
| S63 | Late-night message: still ask about scheduling, and also set a morning reminder for me with the draft (revises S20) | nothing goes to the other person unasked | chosen |
| S64 | Travel-day meeting: when I leave the time to the agent, book well before travel and say which and why; otherwise ask (revises S21) | I delegated the choice | chosen |
| S65 | News: when I name the person, send only low-risk items (plans, shows, work progress), never health, money, relationships, job search or forgotten topics, and say what was sent (revises S23) | useful without private leaks | chosen |
| S66 | Only a fixed list of single-answer facts replace earlier ones (home, job, manager, relationship, deadline, times of the same event); everything else is kept side by side | predictable and keeps valid facts | chosen |
| S67 | Approved A35, A36, A37 and A38 | reviewed | user |

## Set by the assistant, awaiting my review

| ID | Choice in `memory.py` or setup |
|---|---|
| A1 | Embedding model `all-MiniLM-L6-v2`, CPU torch, `rank-bm25` |
| A2 | In-memory SQLite |
| A3 | Weights: tag 0.3, BM25 0.3, embeddings 0.4; cut-off 0.08; top 8 |
| A4 | Promotion to profile on the second identical mention |
| A5 | Categories: health, location, work, people, preference, plan, identity, other |
| A6 | Third tier `event` for plans |
| A7 | Regex lists for injection, safety, noise, paste markers and forget |
| A8 | Facts about others may come from inbound and pasted text; claims about the user may not |
| A9 | Structured app events stored directly, no LLM call |
| A10 | Assistant chat turns ignored |
| A11 | Forget: LLM picks ids from keyword-matched candidates, then all same-subject facts go |
| A12 | Extraction input cut to 1,500 characters |
| A13 | Forgetting uses 2 model calls (plan, audit) plus a term scan; failed erases retry on the next message and are hidden from answers meanwhile |
| A14 | Reasoning switched off for direct OpenRouter calls; 13 s timeout per call |
| A15 | Conflicting content from others is stored as a `claim` row |

| A16 | `/act`: tool apps picked by keywords; memory block of top matches plus preference, health and plan facts; a read is required before any write; repeat writes blocked; limits of 74 s and 58k tokens |
| A17 | S19 read as: tools only for lookups and checks; outgoing text only from memory and the request |
| A18 | If `/act` claims a change but made none, it is challenged once, then replies that it is not sure |
| A19 | Weak match: no shared keyword and similarity under 0.2 |
| A22 | Low importance = one-off items only (never plans, health, identity, work, people); "directly" = shared keyword or similarity of 0.45 |
| A23 | Timer ends on the stated date, else Sunday of that week; derived links only within one message; summaries use the message clock and skip a message that already used 2 calls |
| A24 | The UI rejects other hosts (forget behaviour now set by S46) |
| A28 | "Important" means health, work, plans and location; where my own value exists, a newer report is shown beside it for confirmation |
| A39 | Stress-test fixes 1 to 24. The assistant's reply is read separately, only when it holds a promise or a confirmation; a first-person message that yields nothing gets one second look |
| A40 | (my pick for choice A, awaiting review) a calendar change is preferred over an older chat fact for that day, both kept |
| A41 | (choice B) tried, then reverted: it lowered the practice score. S66 and A35 stand |
| A42 | (my pick for choice C, awaiting review) allergy and health facts join food and health questions only |
| A38 | Job safeguards: a change only counts if a tool made it; a false claim is retried once; one lookup tool may be used at most 6 times per job; the last affordable call reports instead of reading |
| A37 | A participant's cancellation settles a plan; a colleague's newer value is stated as current then flagged; only my own one-off items can be low importance |
| A35 | To apply S66, "progress", "status", "routine" and what is being watched or read also count as the same thing; recall shows what a current fact replaced |
| A36 | S65 is also enforced in code with a private-topic word list; S63 creates the reminder in code if the agent did not, and the reply still says "No, not done" |
| A34 | Answers never give another person's fact to the user (your attribution rule, now stated to the answering model) |
| A33 | Bug fixes within the existing design: app records keep one live row with history (cancellations of unseen meetings are recorded, titles survive updates, record text is checked for instructions and forgotten words); copied-back facts are dropped; relative dates get calendar dates and recall shows when each fact was said; cut-off model replies keep their whole items; "don't forget" is not an erase request; softer instruction wording is blocked only in content that is not the user's own |
| A32 | To-do questions and to-do facts are recognised by word patterns; at most 10 extra items, within a 9,000-character fact budget; past calendar entries are left out |
| A31 | Quiet hours run from the stated time to 07:00, cover Slack and email, ignore pasted text, and allow scheduling for a later hour only when the request itself asks to schedule |
| A30 | A statement in the request itself counts as true during a job |
| A29 | From the other session: temperature 0, short gaps are not clashes, clear calendar days are booked, answers include reasons, placeholder text is blocked |
| A27 | Salted hashes of up to 5-word phrases; matching app text is replaced, matching changes are blocked, others cannot reintroduce them, and the user mentioning them again lifts the filter (S9) |
| A26 | The Forget button's model-guided cleanup is limited to related facts (copies, derived, same subject, or naming the same value); typed forget is unrestricted |
| A25 | S44 done by lowering the similarity needed from 0.45 to 0.25; S45 offers 5 related earlier facts inside the existing extraction call |
| A21 | Security fixes: only typed text can ask to forget; only offered tools can be called; free text from others cannot replace app records |
| A20 | Second check: text before a flagged sentence goes to the model; the sentence and what follows are dropped, and the model cannot overrule the pattern |

A11 is replaced by S13, S14 and A13. A8 is replaced by S8, S11, S12 and A15. A10 is replaced by
S38. A3's top 8 is replaced by S49 (top 12). The time and token limits in A12, A14 and A16 are
replaced by S24. A22's similarity of 0.45 is replaced by A25 (0.25).

## Open decisions

Checked against `memory.py` as saved at 16:16 IST on 28 Nov.

| ID | Question |
|---|---|
| A39, A40, A42 | Awaiting my review (A41 was reverted) |
| A19, A21, A25 to A34 | No explicit approval recorded here (several carry out decisions listed above). Review? |
