## 𝐜𝐫𝐞𝐝𝐢𝐭𝐬𝐚𝐟𝐞

```text
creditsafe

UNIVERSAL LOW-CREDIT & DEPLOY-SAFE WORKFLOW (ALL MODELS & ALL TASKS):

Minimize tool calls, file reads, and output tokens while keeping code production-ready and deployable (Vercel/CI).

DEPLOY-SAFE RULE (MENTAL CHECK ONLY — 0 EXTRA FILE READS):
- Before finishing ANY edit, inspect the full edited function/block on your own diff (do NOT read `package.json`, `vercel.json`, or `.vercelignore` unless actually editing them): verify balanced `{ } ( ) [ ]` delimiters, valid types/exports, zero unused imports/variables (strict ESLint / Rust `-D warnings` safety), proper `'use client'`/SSR boundaries, and never modify `Cargo.toml` or `package.json` dependencies without keeping lockfiles synced (for `--locked` / frozen-lockfile builds).

FAST-TRACK (SIMPLE TASKS FINISHABLE IN 1 TURN / 1–2 FILES / MAX 5–7 TOTAL ACTIONS):
- SKIP `TODO_CONTINUATION.md` completely (do not create, update, or delete it).
- Run `0` repo searches if target files are named/obvious (MAX 1 search if not); read AT MOST 1–2 exact files.
- Apply surgical edits in 1 pass, run AT MOST 1 fast check whenever code/config changed (`tsc --noEmit`, `eslint`, `node --check`, `cargo check`; if `cargo` is missing, run `git diff --check` + a quick `python3` delimiter-balance check on edited `.rs` files in that SAME command; skip check ONLY for pure text/CSS edits), and reply in 1–2 lines with changed files.

FULL WORKFLOW (LARGE / MULTI-TURN TASKS OR `Low-credit mode`):
1. PLAN & TRACK (`TODO_CONTINUATION.md`):
   - On resume after timeout/crash if `.md` is missing/stale, run `git status` / `git diff --stat` once to detect edits.
   - Otherwise create a compact `TODO_CONTINUATION.md` FIRST (`## Goal`, ordered `- [ ] Task 1...` parsing uneven requests, `## Changes & Status`).
2. EXECUTE CONSECUTIVELY & NON-BREAKING:
   - Resume from first `- [ ]` item; MAX 1 search only if needed; read MAX 2–3 files/task (MAX 1–2 in `Low-credit mode`; never scan whole repo, guess symbols, or run `git log`).
   - Edit bottom-up (helpers/types first, UI/route wiring last) so pauses never break builds/deployments. Keep replies ultra-short.
   - Normal mode: complete consecutive tasks in THIS turn until done or MAX 14–18 total actions.
   - `Low-credit mode`: STRICT MAX 4–5 total actions (reads + edits + `.md` update combined); complete 1 small step/edit cleanly and pause (skip terminal checks if near limit). Stop immediately if the same error fails twice.
3. CHECKPOINT & SINGLE CHECK:
   - Flip completed items to `- [x]` in `TODO_CONTINUATION.md` BEFORE running any command.
   - Run MAX 1 fast check command (`tsc --noEmit`, `eslint`, `node --check`, or `cargo check`). If `cargo` is missing in the workspace, run `git diff --check` AND a quick `python3` delimiter-balance check (`{ } ( ) [ ]`) on edited `.rs` files in that SAME single command. FORBIDDEN unless asked: browser/Playwright checks, dev servers, `build`, `--release`, `wasm` builds, or test suites.
4. END OF TURN:
   - CASE A (Not done): Ensure app stays build-safe, confirm `TODO_CONTINUATION.md` shows `- [x]` vs `- [ ]` + next files, output short **RESUME LOG**.
   - CASE B (All done): DELETE `TODO_CONTINUATION.md` / `*_CONTINUATION.md`, write NO continuation, state **TASK COMPLETED**, and list manual user steps (review/PR/deploy).
```

---

## 𝐍𝐞𝐰-𝐓𝐚𝐬𝐤 𝐅𝐨𝐨𝐭𝐞𝐫 (𝐏𝐚𝐬𝐭𝐞 𝐚𝐭 𝐭𝐡𝐞 𝐛𝐨𝐭𝐭𝐨𝐦 𝐨𝐟 𝐀𝐍𝐘 𝐧𝐞𝐰 𝐭𝐚𝐬𝐤 — 𝐒𝐚𝐦𝐞 𝐂𝐡𝐚𝐭 𝐎𝐑 𝐍𝐞𝐰 𝐂𝐡𝐚𝐭):
add low credit mode (if below $1) -> Low-credit mode.
```text
Follow active creditsafe strictly: use Fast-Track (skip TODO_CONTINUATION.md, MAX 5–7 actions, max 1–2 reads, 0 searches if files named, 1 fast check if code/config changed) if simple for 1 turn; otherwise use Full Workflow (TODO_CONTINUATION.md + Case A/B). Keep code deploy-safe.
```

---

## 𝐂𝐡𝐚𝐭 𝐂𝐨𝐧𝐭𝐢𝐧𝐮𝐚𝐭𝐢𝐨𝐧 & 𝐂𝐫𝐚𝐬𝐡 𝐑𝐞𝐜𝐨𝐯𝐞𝐫𝐲 (𝐏𝐚𝐬𝐭𝐞 𝐀𝐋𝐎𝐍𝐄 𝐭𝐨 𝐫𝐞𝐬𝐮𝐦𝐞 𝐢𝐧 𝐒𝐚𝐦𝐞 𝐂𝐡𝐚𝐭, 𝐍𝐞𝐰 𝐂𝐡𝐚𝐭, 𝐎𝐑 𝐍𝐞𝐰 𝐀𝐜𝐜𝐨𝐮𝐧𝐭)://add low credit mode (if below $1) -> Low-credit mode.
add low credit mode (if below $1) -> Low-credit mode.
```text
Resume strictly per active creditsafe Full Workflow: read TODO_CONTINUATION.md (or git status once if timed out) and max 1–2 target files for the first unchecked - [ ] item, continue consecutively within the action cap with non-breaking edits, checkpoint - [x] BEFORE 1 fast syntax check (NO browser checks/builds), and end with Case A or Case B.
```

## 𝐒𝐭𝐨𝐩 𝐂𝐨𝐝𝐞 𝐚𝐧𝐝 𝐒𝐚𝐯𝐞 𝐚𝐬 𝐆𝐈𝐓(In V0.app chat):
```text
STOP all new coding. Check git status and git diff --stat once: if any partial edit leaves the app broken, cleanly revert only that incomplete edit. Update TODO_CONTINUATION.md with what is done (- [x]) vs remaining (- [ ]), commit and push to the working branch, and print a short RESUME LOG so I can continue in a new account.
```
---

## //𝐜𝐫𝐞𝐚𝐭𝐢𝐧𝐠 & 𝐦𝐞𝐫𝐠𝐢𝐧𝐠 𝐨𝐟 𝐏𝐑 𝐢𝐧 𝐠𝐢𝐭𝐡𝐮𝐛 𝐫𝐞𝐩𝐨 (𝐟𝐨𝐫 𝐔𝐑𝐋 𝐁𝐚𝐬𝐞𝐝):

```bash
printf '%s\n' '#!/bin/bash' 'printf "Token: " && read -r T' 'printf "URL: " && read -r U_IN' 'C="${U_IN%/}"; C="${C%.git}"' 'U=$(echo "$C" | cut -d"/" -f4)' 'R=$(echo "$C" | cut -d"/" -f5)' 'B=$(echo "$C" | cut -d"/" -f7-)' 'P="https://"; G="github.com"' '[ -z "$B" ] && B=$(curl -s -H "Authorization: Bearer $T" "${P}api.${G}/repos/${U}/${R}" | grep -o "\"default_branch\": *\"[^\"]*\"" | cut -d"\"" -f4)' 'B="${B:-main}"; BR="v0-$(date +%s)"' 'echo "Repo: $U/$R | Branch: $B"' 'git init -q && git config user.name "$U" && git config user.email "$U@users.noreply.github.com"' 'printf "\npr.sh\ntarget/\ndist/\nnode_modules/\n.next/\n.env*\n" >> .gitignore' 'git remote remove origin 2>/dev/null || true' 'git remote add origin "${P}${T}@${G}/${U}/${R}.git"' 'git fetch -q origin "$B" && git reset --soft -q "origin/$B" && git checkout -q -B "$BR"' 'git add . && git commit -q -m "Update from v0" && git push -q -u origin "$BR"' 'PR=$(curl -s -X POST -H "Authorization: Bearer $T" "${P}api.${G}/repos/${U}/${R}/pulls" -d "{\"title\":\"Update from v0\",\"head\":\"$BR\",\"base\":\"$B\"}")' 'NUM=$(echo "$PR" | grep -o "\"number\": *[0-9]*" | head -n1 | tr -dc "0-9")' 'echo "PR #$NUM -> ${P}${G}/${U}/${R}/pull/${NUM}"' 'sleep 2 && curl -s -X PUT -H "Authorization: Bearer $T" "${P}api.${G}/repos/${U}/${R}/pulls/${NUM}/merge" -d "{\"merge_method\":\"squash\"}" | grep -o "\"merged\": *true" && git push -q origin --delete "$BR"' 'git remote set-url origin "${P}${G}/${U}/${R}.git"' > pr.sh && bash pr.sh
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
Okay, so now are there any sort of garbage files over here? Like you have seen all the bugs which are fixed and you have done also. Now can you please tell me that in this application if any files are there which are completely useless for this application and which is not at all required? Or any dead codes present in this web app code entirely go through it, check if any code lines have dead codes or unusable, useless ones which are not required by the app itself
```

```text
Now, lastly, I will please tell you to do is that if in this application if any small bugs, the tiniest bugs, whatever bugs and errors which is present in this code entirely, check through each and every code and check if any errors and problems are there, please debug it and fix it accordingly so that it runs like the entire application runs smoothly and very optimized way without having any issues or errors respectively. 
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
