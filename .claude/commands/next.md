---
description: Do the next unchecked task in agensi-pemasaran/PLAN.md, run the tests, and tick it off
---

Do the next task in the Agensi Pemasaran build plan. One task per run, no more.

## 1. Find the task

- Read `agensi-pemasaran/PLAN.md`. The next task is the first line that starts
  with `- [ ]`, in file order (so 19b comes after 19).
- If every task is ticked, say so and stop.
- Read the plan's "Decisions this plan rests on" section, the parts of
  `agensi-pemasaran/GDD.md` the task refers to, and `CLAUDE.md`. The GDD is the
  source of truth for rules, numbers and on-screen names.

## 2. Tasks that need the user

If the task or its Test line is marked "(needs you)" or "(needs your
go-ahead)":

- Do every part that does not need the user (write the code, the script, the
  page, the instructions).
- Then stop and say exactly what the user has to do or decide, step by step.
- Do not tick the task until the user has done their part and the Test line
  passes. Never commit, push or publish without the user saying so.

## 3. Build it

- Do what the task says and nothing from later tasks.
- Add the tests the task's **Test** line asks for to `agensi-pemasaran/tests.js`.
- Follow `CLAUDE.md`: student-facing text in plain Bahasa Indonesia, phones
  first, light graphics. `engine.js` must stay free of page and network code,
  and must never be loaded by the student game.

## 4. Test it

- Run `node tests.js` from inside `agensi-pemasaran/`. Every test must pass,
  old ones included, and the exit code must be 0.
- Then check everything else the task's **Test** line asks for. For a page,
  open it in the browser through the `lab-kelas` preview server
  (`.claude/launch.json`) at phone width and check it for real.
- If a test fails, fix the code and run again. Never make a test pass by
  loosening it, deleting it, or changing an expected number that comes from
  the GDD. If the GDD and the code disagree and the GDD looks wrong, stop and
  ask.

## 5. Tick it off

Only when the whole Test line passes:

- Change that task's `- [ ]` to `- [x]` in `agensi-pemasaran/PLAN.md`. Tick
  only this one task.
- If the task changed a rule or a number, update `GDD.md` to match.

If the task cannot be finished, leave it unticked.

## 6. Report

Finish with a short report:

- which task was done, and whether it is ticked;
- what was built, with the files;
- the test result (how many passed, and what else was checked);
- anything that did not go to plan, or anything the user must do;
- the next task, in one line.

Do not start the next task.
