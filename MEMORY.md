# MEMORY.md

Track: **Update**. The design started from my own playbook and a coding assistant wrote the code.
[decisions.md](decisions.md) logs every choice and its owner: proposed by me, picked by me from the
assistant's options, or set by the assistant.

## 1. What I store, and what I throw away
- Facts the user states, facts from other people, app events, and pasted articles or emails. Each
  keeps its origin and quote, so "said by someone else" never reads as "the user said".
- From the assistant's own replies: only promises and things the user confirmed, plus changes the
  agent actually made.
- What the user says wins. Others can add an unconfirmed **claim**, never change the user's
  details. A newer report from someone else replaces a value the user never stated, marked
  unconfirmed, and important ones are checked with the user. After 4 contradictions the user is
  asked whether something changed.
- Instruction-like text is never obeyed or stored: the flagged sentence and what follows are
  dropped, and the model cannot overrule that rule.
- One-off items are marked low importance and stay hidden unless asked about directly.

## 2. How it is stored
SQLite on disk. One `facts` table: subject, predicate, value, quote, source message and time,
origin, stated or inferred, category, tier (probation, profile, event), mention count, validity
window, status, superseded id, derived-from ids, plan check date, low-importance flag, embedding.
No vector database: a few hundred rows are compared exactly, and a deletion has one place to act.
A new fact starts on probation and is promoted on repeat mention; safety and identity facts go
straight to the profile. Plans never become profile traits.

## 3. What happens at recall time
Questions about what is pending also include open plans and to-dos, however low they rank.
Tag match (0.3), BM25 (0.3) and local `all-MiniLM-L6-v2` similarity (0.4) score every fact; the top
12 go to one model call with their validity, source and any summary. With no shared keyword and low
similarity the system refuses without a model call. When facts cannot settle a question it says "I
don't know", gives one line why, and lists related facts.

## 4. How a fact changes
- **Close, don't overwrite:** the old value gets an end point, the new one links back to it.
- **What replaces what:** only single-answer facts (home, job, manager, relationship, deadline,
  progress, a new time for the same event) replace; other facts are kept side by side.
- **Derived facts** are linked to their sources (verified against the quote, across messages).
  When a source changes they are flagged, then kept or closed at the daily review.
- **Uncertain plans** run on a timer (stated date, else end of week). Afterwards the user is asked
  once whether it is done, cancelled or moved.
- **Summaries** are rebuilt about once every 24 hours from facts and quotes, never from older
  summaries, and dropped as soon as a source changes.

## 5. What a delete removes
The request goes into `todo.md`. Facts mainly about the target, including indirect hints, are
deleted; shared facts are rewritten without it, so other people's information survives. A word
scan and a second model audit remove leftovers, derived facts are flagged, affected summaries are
dropped, SQLite overwrites the freed space, and `todo.md` is removed last. Only salted fingerprints of
the forgotten words are kept, to filter app history and outgoing changes; the log reads "info
removed by user's mention". A
failed erase retries and stays hidden meanwhile. Only the user's own typed words can request it.

## 6. The agent
Before any change it checks cancellations, clashes (including commitments only memory knows),
standing preferences, the exact person or item, duplicates and the latest value. It never guesses. Blocked by quiet hours, it sends nothing,
sets me a morning reminder with the draft and asks whether to schedule it. Partly blocked, it does
the clear items and flags the rest. On a travel day it books a time well before travel only when I
left the choice to it. Asked to share my news with a named person, it sends only plans, shows and
work progress, never health, money, relationships or job search. With similar names it acts only
when memory points to exactly one person, and says who. Quiet hours are enforced in code. A read is required before a write, only offered tools run, and every reply starts "Yes, done" or
"No, not done" from what actually changed.

## 7. Cost
Up to 2 model calls per message (structured app events need none), 1 per answer, up to 12 per
job; a retried erase or several pasted blocks in one message could exceed 2. The latest practice run
used 102 calls, about $0.024, with no call rejected by the gateway.

## 8. Tools I coded with
Claude Code with `claude-sonnet-5` and `claude-sonnet-5-5`. Session transcripts are in `session_logs/` and `prompt_history/`.
Disclosure: a security-review plugin in my coding tool ran automatically after some commits on
28 Nov on `claude-opus-5-5`, which the rules do not allow. It only read code and reported: it
edited no files. It suggested fixes, several of which the `claude-sonnet-5-5` session applied. It
came to light during the session export and I disabled it right away. Its sessions are included in
`prompt_history/`.

## 9. With another day
- Practice score on the final code with the model-based judge: 98.7 / 100 in one run (questions
  98.0, jobs 99.7, nothing hallucinated or harmful). Earlier model-judge runs today scored 68 to 95
  as the code changed, and offline keyword-judge runs of the final code scored 86 to 87. The hidden
  persona is longer and harder.
- Counting across several progress notes can come up short.
- A news message can still mention the recipient's own health, such as a get-well wish.
- The daily review can keep a derived fact that deserves closing.
- Fingerprints match words, so a reworded mention of something forgotten can slip through.
- Injection detection is pattern-based, so unusual wording could pass the first check.
- Feelings capture is left for later; the demo has no summaries view.
