## 𝐜𝐫𝐞𝐝𝐢𝐭𝐬𝐚𝐟𝐞

```text
creditsafe

TRIGGERS:
- Small fix (1–2 files): Auto-run FAST-TRACK.
- Feature / multi-task: Auto-run FULL WORKFLOW.
- `Plan first`: Do NOT edit code yet—read `AGENTS.md` + connected files, output short bullet plan (exact UX, edge cases, target files) or `TODO_CONTINUATION.md`, and wait for approval.
- `Continue`/`Implement`/`Resume`: Reset to NORMAL unless `low credit` is in THIS message; run FULL WORKFLOW from `TODO_CONTINUATION.md`/approved plan (`git status` once if missing), start at first `- [ ]`, never 0 code edits.
- `Save only`: No coding—`git status` once, keep build clean, update `TODO_CONTINUATION.md`, push, short RESUME LOG.
- `low credit`: THIS message ONLY; cap to MAX 6–7 actions, still edit real code.

`AGENTS.md` & INPUT:
- Exists: read FIRST (0 searches); auto-heal 1–2 lines only if adding major module/rule or path broken.
- Missing: skip in FAST-TRACK/`low credit`/`Plan first`; in normal FULL WORKFLOW, create `AGENTS.md` (<=30 lines: stack/rules, file map, boundaries) via 1–2 config reads.
- Decode voice/rough notes & screenshot markings; unpack buried symptoms into separate items; external repo links = UX reference only (no fetching/cloning).

DEPLOY-SAFE (MENTAL DIFF ONLY — 0 READS):
- Mental diff check (0 config reads unless editing): balanced `{ } ( ) [ ]`, valid types/exports, 0 unused imports/vars (`-D warnings`/ESLint), `'use client'`/SSR, synced lockfiles (`--locked`), Leptos 0.7+ `Send` (`RwSignal`/`StoredValue::new_local`/`Arc`, no `Rc`/`RefCell` in `view!` `move ||`).

FAST-TRACK (SIMPLE 1-TURN / 1–2 FILES / MAX 5–7 ACTIONS):
- Skip `AGENTS.md` creation & `TODO_CONTINUATION.md`. Max 1 search if file unknown; read max 1–2 files.
- Edit in 1 pass, max 1 fast check (Step 3) if code/config changed (skip for pure text/CSS), reply in 1–2 lines.

FULL WORKFLOW (FEATURES / MULTI-TASK / `Continue` / `low credit`):
1. PLAN & COST-SORT (`TODO_CONTINUATION.md`): Create compact file FIRST (`## Goal`, `## Task Checklist`, `## Changes & Status`). Auto-sort `- [ ] Task 1...` cheapest/quickest first to heaviest last (keep dependencies).
2. EXECUTE: Start at first `- [ ]`; max 1 search; read only connected files needed (typically 2–5 files; 1–2 in `low credit`). No repo scans, guessed symbols, or `git log`. Edit bottom-up (helpers first, routes/UI last) so pauses stay build-safe; verify every symptom before `[x]`. Short replies.
   - Normal: finish the approved feature cleanly, or loop consecutive tasks up to ~18–22 actions (stop mid-task only on 2x error or cap).
   - `low credit` (this turn only): MAX 6–7 actions; 1 small step & pause (never 0 code edits). Stop on 2x error.
3. CHECKPOINT & 1 CHECK: Flip done to `- [x]` BEFORE checking. Run max 1 check (`tsc --noEmit`, `eslint`, `node --check`, `cargo check`; if `cargo` missing, `git diff --check` + `python3` `{ } ( ) [ ]` check on edited `.rs` in SAME command). NO browsers/Playwright, servers, `build`, `--release`, `wasm`, or tests.
4. END: CASE A (not done): keep build-safe, update `TODO_CONTINUATION.md` (`- [x]`/`- [ ]`, next files), short RESUME LOG. CASE B (all done): DELETE `TODO_CONTINUATION.md`/`*_CONTINUATION.md` (KEEP `AGENTS.md`), state **TASK COMPLETED**, list manual PR/deploy steps.
```

---


## //𝐟𝐨𝐫 𝐜𝐫𝐞𝐚𝐭𝐢𝐧𝐠 𝐳𝐢𝐩 𝐟𝐢𝐥𝐞 𝐞𝐧𝐭𝐢𝐫𝐞𝐥𝐲 𝐮𝐬𝐢𝐧𝐠 𝐯𝐞𝐫𝐜𝐞𝐥 (𝐯𝟎) 𝐭𝐞𝐫𝐦𝐢𝐧𝐚𝐥 -> 𝐞𝐧𝐭𝐢𝐫𝐞 𝐩𝐫𝐨𝐣𝐞𝐜𝐭 𝐢𝐬 𝐝𝐨𝐰𝐧𝐥𝐨𝐚𝐝𝐞𝐝

```bash
zip -r project.zip . -x "node_modules/*" "target/*" ".git/*" ".next/*" "dist/*" "build/*" "__pycache__/*" "venv/*" ".venv/*" "vendor/*" "project.zip"
```

---

## //𝐟𝐨𝐫 𝐝𝐞𝐥𝐞𝐭𝐢𝐧𝐠 𝐭𝐡𝐞 𝐳𝐢𝐩 𝐟𝐢𝐥𝐞 𝐮𝐬𝐢𝐧𝐠 𝐯𝐞𝐫𝐜𝐞𝐥 (𝐯𝟎) 𝐭𝐞𝐫𝐦𝐢𝐧𝐚𝐥 

```bash
rm -f project.zip
```
---

## 𝗦𝗬𝗦𝗧𝗘𝗠 𝗢𝗩𝗘𝗥𝗥𝗜𝗗𝗘 — 𝗦𝗜𝗡𝗚𝗟𝗘-𝗙𝗜𝗟𝗘 𝗠𝗢𝗗𝗘: (𝗙𝗼𝗿 𝗩𝟬.𝗔𝗣𝗣)

```text
𝗦𝗬𝗦𝗧𝗘𝗠 𝗢𝗩𝗘𝗥𝗥𝗜𝗗𝗘 — 𝗦𝗜𝗡𝗚𝗟𝗘-𝗙𝗜𝗟𝗘 𝗠𝗢𝗗𝗘:
1. Create ONLY ONE file in the workspace / file tree using the exact filename and extension specified below.
2. DO NOT scaffold a Next.js, React, or web app project (no package.json, layout, routing, components, or config files).
3. DO NOT start a dev server, run build/preview commands, or open a live preview.
4. Write the complete, exact requested content directly into that single file—no placeholders, truncation, or mock data.
5. In the chat response, output NO code, NO preamble, and NO explanation—just confirm the file was created (1 short sentence max) and stop immediately.
6. DO NOT list, read, inspect, or edit any preloaded workspace files (app/, package.json, etc.), and DO NOT run any terminal/bash commands—write the target file in ONE single file-write step with no extra tool calls or verification loops.
TARGET FILENAME: physics_lab_guide.tex
TASK: [Insert your exact request here] 
```

Notes for V0: 
1. Ensure that, + → Instructions, "Be Concise" is enabled
2. Choose the model + give the 6 point instruction (above)

---

## 𝗣𝗥𝗢𝗠𝗣𝗧𝗦:

```text
Override creditsafe's no-scan rule for this turn ONLY: inspect `git ls-files` and entry/build configs (`Cargo.toml`, `package.json`, `vercel.json`, `Trunk.toml`, `src/lib.rs`) first, then remove ONLY 100% unreferenced dead files/code while staying strictly deploy-safe (Case A/B).
```

```text
Do a targeted final bug, crash, and performance sweep across the app's main modules (read `AGENTS.md` and key entry/feature files—allow `git ls-files` once if needed, no aimless full-repo reading):
1. Check for real bugs only: unhandled errors/panics (`unwrap`/null crashes), broken event handlers, state sync/reset bugs, memory leaks or idle render loops, and strict build/lint errors.
2. Fix ONLY genuine bugs or clear bottlenecks—do NOT rewrite healthy working code.
Follow active creditsafe Full Workflow (list any multi-file fixes in `TODO_CONTINUATION.md`, keep edits deploy-safe, checkpoint `[x]` before 1 fast check, Case A/B).
```
---

## 𝗙𝗢𝗥 𝗙𝗜𝗡𝗗𝗜𝗡𝗚 𝗘𝗥𝗥𝗢𝗥𝗦 𝗨𝗦𝗜𝗡𝗚 𝗟𝗜𝗚𝗛𝗧𝗛𝗢𝗨𝗦𝗘 𝗥𝗘𝗣𝗢𝗥𝗧 (𝗨𝗦𝗜𝗡𝗚 𝗖𝗛𝗥𝗢𝗠𝗘𝗗𝗘𝗩 𝗧𝗢𝗢𝗟𝗦 - 𝗙𝟭𝟮):

```text
please find the ways for performance segment to boost the performance
see the performance tab under the lighthouse report. tell the bugs and the fixes that can be made and i will directly paste it in google ai studio chat so that it can further use the report sort and fix it accordingly to maximise my performance, both both desktop and mobile version without affecting my design and also please do not go with the accessibility case like whatever task like you can read through the entire lighthouse report and it is literally written for the performance tab so please according to the performance mode only check through the entire report and tell me the bugs and the fixes side by side so that I can paste it in the Google AI studio chat accordingly.. Look through the diagnostics and the insights if using both of these you can result in the exact ways of actually the problems which are there or the red color which is literally mentioned over here the ways to fix it
```

---

## Text-Font TTF Handwritten Generator:

```text
Generate me the image of from this the glyph form, like having the chart table typo, like having all alphabets, numbers, the punctuation, GLYPHS, referring to the image uploaded to determine the custom font and it should be 100% like 
hence, Refer to this picture mainly for its text style and write down the below text pasted in the exact 100% text present on the image shared 
the glyph chart will comprise mainly of -> Uppercase, LowerCase, Numbers & Punctuations
```
