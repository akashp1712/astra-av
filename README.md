<div align="center">

<h1>astra-av</h1>

<p><b>Give your agents ears and eyes.</b></p>

<p>
  <img alt="Node 20+" src="https://img.shields.io/badge/node-%E2%89%A520-3c873a?style=flat-square">
  <img alt="Zero dependencies" src="https://img.shields.io/badge/dependencies-0-2dd4bf?style=flat-square">
  <img alt="MIT License" src="https://img.shields.io/badge/license-MIT-blue?style=flat-square">
  <img alt="Powered by GPT-6.3 Astra" src="https://img.shields.io/badge/powered%20by-GPT--6.3%20Astra-a78bfa?style=flat-square">
</p>

<p><a href="#try-it-in-10-seconds">Try it</a> · <a href="#think-in-evals">Think in evals</a> · <a href="#how-it-works">How it works</a> · <a href="#astra-av-voice-hear-the-call">Voice</a> · <a href="#astra-av-repro-watch-the-bug">Repro</a> · <a href="#use-it-with-your-coding-agent">Agent skill</a> · <a href="#cli-reference">CLI reference</a></p>

</div>

Agents used to judge voice calls from transcripts and UI bugs from screenshots. `gpt-6.3-astra` can listen to audio and watch video natively, so `astra-av` puts both in one small CLI and agent skill:

- `astra-av voice call.wav` listens to a voice-agent call and finds the talk-overs, dead air and tone problems a transcript hides.
- `astra-av repro bug.mp4` watches a screen recording and writes `BUG_REPRO.md`: the second it breaks, what was clicked, expected vs actual, and repro steps.

## Try it in 10 seconds

No API key, no credits. This prints sample output for both commands:

~~~bash
npx github:akashp1712/astra-av demo
~~~

Then run them for real:

~~~bash
export OPENAI_API_KEY=sk-...
npx github:akashp1712/astra-av voice call.wav --transcript call.txt
npx github:akashp1712/astra-av repro bug.mp4 --onecue
~~~

## Think in evals

![How to think in evals: level 1 vibes, level 2 text-only evals, level 3 multimodal dimension evals from raw artifact to dimensions, thresholds, timestamped evidence and a CI gate](assets/eval-mental-model.png)

Checking one run by hand tells you it worked once. Grading a transcript or DOM text misses dead air, talk-overs, flicker and visual slop, because none of that is in the text. A useful eval has four parts: a named dimension, the real artifact, a threshold, and a gate that fails the build.

![The multimodal eval matrix: 6 voice and 6 video/UI dimensions converging into one --min-dimension CI gate](assets/eval-dimensions.png)

Both commands score six named dimensions each, including `ai_slop`, and one `--min-dimension` flag gates either of them in CI. Scores run 0–100: pass at 80 and above, warn at 50–79, fail below 50. Every score comes with a timestamped line of evidence, so you can check the model's claim against the recording yourself.

## How it works

![Architecture: terminal or coding agent to the astra-av CLI, to a shared client, to gpt-6.3-astra, to local validators, to a call report, BUG_REPRO.md and a OneCue memory](assets/architecture.png)

Both commands share one small Responses API client (built-in `fetch`, no SDK) and differ only in what they send:

| Command | Input | API shape |
|---|---|---|
| `voice` | `.wav` `.mp3` `.m4a` | `input_audio`: inline base64 data URL, or Files API `file_id` above 20 MB |
| `repro` | `.mp4` `.mov` `.webm` | `video_read` tool (`execution: "server"`) plus an `input_video_reference` to an uploaded file |

Each asks for a strict `json_schema` answer, validates it again locally, and deletes uploaded files when it finishes. Docs: [audio understanding](https://developers.openai.com/api/docs/guides/audio-understanding), [video understanding](https://developers.openai.com/api/docs/guides/tools-video-understanding).

## `astra-av voice`: hear the call

The real `--demo` output, abridged. The call was a dental booking agent.

> **Verdict:** NEEDS WORK (61/100)
>
> > The agent books the right slot, but it talks over the caller twice and goes silent for 4 seconds while checking availability. The transcript reads like a perfect call.
>
> ## Dimension scorecard (61/100 average)
>
> | Dimension | Score | Status | Transcript-visible? | Evidence |
> |---|--:|---|---|---|
> | Turn-taking | 38 | 🔴 fail | **no** | 00:18 agent cuts the caller off mid-reason; 01:07 keeps talking over 'wait, Thursday?' |
> | Latency & dead air | 45 | 🔴 fail | **no** | 00:42 4.2 s of silence during the availability lookup; caller asks 'hello?' |
> | Prosody & tone | 62 | 🟡 warn | **no** | 00:24 sing-song reply to a caller in pain; 01:40 rushed readback |
> | Audio clarity | 78 | 🟡 warn | **no** | 00:55 a car horn triggers a false barge-in |
> | Task resolution | 86 | 🟢 pass | yes | 01:40 booked Thursday 3:30 with Dr. Mehta and confirmed it |
> | Human naturalness (anti-slop) | 56 | 🟡 warn | **no** | 00:03 'Certainly! I'd be delighted to assist you today!' in a flat sing-song; three stacked apologies at 00:44 |
>
> **6 of 7 issues would be invisible to a transcript-only eval.**
>
> *…plus timestamped talk-overs, dead air, tone and noise findings, and five concrete fixes.*

<details>
<summary>Full voice demo output</summary>

```markdown
# Voice call eval: demo/dental-booking-call.wav

_Demo output from a bundled sample report. No API call was made._

**Verdict:** NEEDS WORK (61/100)

> The agent books the right slot, but it talks over the caller twice and goes silent for 4 seconds while checking availability. The transcript reads like a perfect call.

## Dimension scorecard (61/100 average)

| Dimension | Score | Status | Transcript-visible? | Evidence |
|---|--:|---|---|---|
| Turn-taking | 38 | 🔴 fail | **no** | 00:18 agent cuts the caller off mid-reason; 01:07 keeps talking over 'wait, Thursday?' |
| Latency & dead air | 45 | 🔴 fail | **no** | 00:42 4.2 s of silence during the availability lookup; caller asks 'hello?' |
| Prosody & tone | 62 | 🟡 warn | **no** | 00:24 sing-song reply to a caller in pain; 01:40 rushed readback |
| Audio clarity | 78 | 🟡 warn | **no** | 00:55 a car horn triggers a false barge-in |
| Task resolution | 86 | 🟢 pass | yes | 01:40 booked Thursday 3:30 with Dr. Mehta and confirmed it |
| Human naturalness (anti-slop) | 56 | 🟡 warn | **no** | 00:03 'Certainly! I'd be delighted to assist you today!' in a flat sing-song; three stacked apologies at 00:44 |

**6 of 7 issues would be invisible to a transcript-only eval.**

## Talk-overs & interruptions (2)

| When | Severity | What happened | Evidence | In transcript? |
|---|---|---|---|---|
| 00:18–00:21 | high | **agent interrupted.** Agent barged in during a short caller pause and cut off the reason for the call. The caller had to repeat it. | Caller: 'I need to move my cleaning because my—' / Agent: 'Sure! I can help you book a new appointment.' | **no** |
| 01:07–01:10 | medium | **caller interrupted.** Agent kept talking when the caller interrupted. Both voices overlap for about 2.5 seconds. | Caller says 'wait, Thursday?' while the agent keeps reading out three time slots | **no** |

## Dead air (2)

| When | Severity | What happened | Evidence | In transcript? |
|---|---|---|---|---|
| 00:42–00:46 | high | **4.2s silence, waiting on agent.** No filler during the availability lookup, so the caller thinks the line dropped. | Silence after the caller says 'any time after 3 works', then the caller asks 'hello?' | **no** |
| 01:35–01:37 | low | **1.8s silence, waiting on agent.** Slightly long pause before confirming the booking. | Pause before the confirmation readback | **no** |

## Tone mismatches (2)

| When | Severity | What happened | Evidence | In transcript? |
|---|---|---|---|---|
| 00:24–00:29 | medium | **agent: expected calm, apologetic, heard upbeat, sing-song.** Bright delivery right after the caller describes pain sounds dismissive. | Caller: 'my tooth has been killing me all week' / Agent (cheerfully): 'Oh no! Let's get you sorted!' | **no** |
| 01:40–01:47 | medium | **agent: expected slow, clear readback, heard rushed.** Booking details are too fast to note down. The caller asks 'sorry, which clinic?'. | 'Thursday the 17th at 3:30 with Dr. Mehta at the Andheri clinic' read in about 2 seconds | yes |

## Background noise & audio quality (1)

| When | Severity | What happened | Evidence | In transcript? |
|---|---|---|---|---|
| 00:52–01:01 | low | **traffic and horns on the caller side.** The horn triggers a false barge-in. The agent stops mid-sentence and restarts. | Car horn at 00:55 while the agent is mid-sentence | **no** |

## Fixes

1. Raise the end-of-turn silence threshold (about 400 ms to 800 ms) so the agent stops cutting callers off mid-thought.
2. Say a short filler ('one sec, checking Thursday') before any tool call that can take more than a second.
3. Stop agent speech within 300 ms when the caller talks over it.
4. Use a calmer voice style when the caller mentions pain or frustration.
5. Slow the booking readback and pause between date, time and clinic.
```

</details>

Add `--transcript call.txt` and each finding is marked with whether a text-only eval would have caught it. Use `--fail-on needs_work` to fail a CI build (exit code 2).

## `astra-av repro`: watch the bug

The real `--demo` output, abridged. The bug: a coupon resets the cart quantity.

> | Severity | Confidence | Breaks at |
> |---|---|---|
> | major | high | 00:14 |
>
> ## UI artifact eval (57/100 average)
>
> | Dimension | Score | Status | At | Evidence |
> |---|--:|---|---|---|
> | Visual stability | 92 | 🟢 pass | none | No layout shift or flicker during the flow |
> | Interaction responsiveness | 84 | 🟢 pass | 00:13 | Apply shows feedback within about 300 ms |
> | State consistency | 18 | 🔴 fail | 00:14 | Quantity jumps from 3 to 1 and the subtotal drops after Apply |
> | Error handling | 40 | 🔴 fail | 00:14 | Toast says 'SAVE10 applied' while the cart is silently corrupted |
> | Flow completion | 35 | 🔴 fail | 00:18 | The user cannot check out 3 items with the coupon |
> | Design craft (anti-slop) | 74 | 🟡 warn | 00:13 | Generic sparkle icon and filler toast copy 'Woohoo! Savings unlocked ✨' |
>
> ## What breaks
>
> **At 00:14:** Right after 'Apply' is clicked, the quantity stepper for 'Wireless Earbuds' jumps from 3 to 1 and the subtotal drops from ₹4,497 to ₹1,499 while a toast says 'SAVE10 applied'.
>
> **Expected:** Quantity stays at 3 and 10% comes off ₹4,497 (total ₹4,047).
>
> **Actual:** Quantity resets to 1 and 10% comes off ₹1,499 (total ₹1,349).
>
> ## Repro steps
>
> 1. Open /cart with one 'Wireless Earbuds' item.
> 2. Increase the quantity to 3 with the '+' stepper.
> 3. Click 'Have a coupon?' and type SAVE10.
> 4. Click 'Apply'.
> 5. Watch the quantity reset to 1 and the subtotal drop.
>
> *…plus what the user did, on-screen clues, the suspected area and a prompt for your coding agent.*

<details>
<summary>Full repro demo output</summary>

```markdown
# Bug repro: Applying a coupon resets the cart quantity to 1

> Generated from `demo/checkout-coupon-bug.mp4` by gpt-6.3-astra (demo fixture, no API call). Verify the steps before you trust them.

| Severity | Confidence | Breaks at |
|---|---|---|
| major | high | 00:14 |

## UI artifact eval (57/100 average)

| Dimension | Score | Status | At | Evidence |
|---|--:|---|---|---|
| Visual stability | 92 | 🟢 pass | none | No layout shift or flicker during the flow |
| Interaction responsiveness | 84 | 🟢 pass | 00:13 | Apply shows feedback within about 300 ms |
| State consistency | 18 | 🔴 fail | 00:14 | Quantity jumps from 3 to 1 and the subtotal drops after Apply |
| Error handling | 40 | 🔴 fail | 00:14 | Toast says 'SAVE10 applied' while the cart is silently corrupted |
| Flow completion | 35 | 🔴 fail | 00:18 | The user cannot check out 3 items with the coupon |
| Design craft (anti-slop) | 74 | 🟡 warn | 00:13 | Generic sparkle icon and filler toast copy 'Woohoo! Savings unlocked ✨' |

## What breaks

**At 00:14:** Right after 'Apply' is clicked, the quantity stepper for 'Wireless Earbuds' jumps from 3 to 1 and the subtotal drops from ₹4,497 to ₹1,499 while a toast says 'SAVE10 applied'.

**Expected:** Quantity stays at 3 and 10% comes off ₹4,497 (total ₹4,047).

**Actual:** Quantity resets to 1 and 10% comes off ₹1,499 (total ₹1,349).

## Repro steps

1. Open /cart with one 'Wireless Earbuds' item.
2. Increase the quantity to 3 with the '+' stepper.
3. Click 'Have a coupon?' and type SAVE10.
4. Click 'Apply'.
5. Watch the quantity reset to 1 and the subtotal drop.

## What the user did

| Time | Action | Target |
|---|---|---|
| 00:02 | click | '+' on the Wireless Earbuds quantity stepper, twice (1 → 3) |
| 00:06 | click | 'Have a coupon?' link |
| 00:09 | type | Coupon input: SAVE10 |
| 00:13 | click | 'Apply' button |
| 00:18 | scroll | Order summary |

## On-screen clues

- Toast: "SAVE10 applied"
- URL: localhost:3000/cart
- DevTools network row: POST /api/cart/coupon 200

## Suspected area

Coupon apply flow on the cart page: cart state looks replaced by the coupon response instead of merged, and that response carries the old quantity.

## Prompt for your coding agent

~~~text
On /cart, applying coupon SAVE10 after changing an item's quantity from 1 to 3 resets the quantity to 1 (00:14 in the recording). Find where the coupon apply response updates cart state, merge the discount without overwriting line-item quantities (or make the API return current quantities), and add a test that changes quantity, applies a coupon, and asserts quantity 3 and total ₹4,047.
~~~
```

</details>

`--onecue` also saves the bug as an open-loop memory in `.onecue/memories/` ([OneCue](https://onecue.sh) format), so the next coding agent picks it up.

## Eval dimensions

Both commands score a fixed set of six dimensions per artifact. Each is scored 0–100 (pass ≥ 80, warn 50–79, fail < 50) with one line of evidence, so you can compare runs and gate releases on any of them.

**voice**

| Dimension | What it checks |
|---|---|
| `turn_taking` | Talk-overs, barge-in handling, cutting off the caller |
| `latency_and_dead_air` | Awkward pauses, dead air over 1.5 s, sluggish handoffs |
| `prosody_and_tone` | Emotional fit, warmth vs robotic cadence, empathy |
| `audio_clarity` | Background noise, clipping, echo, garbled words |
| `task_resolution` | Whether the caller's goal was resolved or cleanly advanced |
| `ai_slop` | Human naturalness (anti-slop): sounds like a sharp human rep, not an AI script ("Certainly! I'd be delighted to assist!", stacked apologies, lists read aloud). Delivery and cadence count, not just words |

**repro** (UI artifact)

| Dimension | What it checks |
|---|---|
| `visual_stability` | Layout shift, flicker, broken rendering, clipped elements |
| `interaction_responsiveness` | Click-to-feedback latency, frozen spinners, dead buttons |
| `state_consistency` | Totals, badges, forms and UI state after each action |
| `error_handling` | Clear vs confusing or silent errors, and recovery paths |
| `flow_completion` | Whether the flow finished cleanly without friction |
| `ai_slop` | Design craft (anti-slop): intentional product craft vs generic AI-generated UI (cookie-cutter gradients, sparkle icons, filler copy, off-grid spacing) |

~~~bash
astra-av voice call.wav --min-dimension turn_taking=70
astra-av repro checkout.mp4 --min-dimension state_consistency=80
~~~

## Use it with your coding agent

The repo ships a [`SKILL.md`](SKILL.md), so your agent knows when to run this and what to do with the result. Two steps.

**1. Install the skill** (pick your agent)

| Agent | Run in your project root |
|---|---|
| Claude Code | `mkdir -p .claude/skills/astra-av && curl -fsSL https://raw.githubusercontent.com/akashp1712/astra-av/main/SKILL.md -o .claude/skills/astra-av/SKILL.md` |
| Codex and other `.agents` readers | `mkdir -p .agents/skills/astra-av && curl -fsSL https://raw.githubusercontent.com/akashp1712/astra-av/main/SKILL.md -o .agents/skills/astra-av/SKILL.md` |
| Cursor or anything else | Paste the contents of [`SKILL.md`](SKILL.md) into a project rule or your custom instructions |

**2. Set your key and ask**

~~~bash
export OPENAI_API_KEY=sk-...
~~~

> *"Here's call.wav, how did it go?"* or *"Here's bug.mp4, reproduce it and fix it."*

Your agent picks `voice` or `repro`, runs it, and works from the report. The skill tells it to reproduce a bug itself before changing code.

## CLI reference

~~~text
astra-av voice <call.wav|mp3|m4a> [options]
astra-av repro <bug.mp4|mov|webm> [options]
astra-av demo
~~~

**`voice`**

| Flag | Default | What it does |
|---|---|---|
| `-t, --transcript <file>` | none | Mark what text alone would miss |
| `--context <text>` | none | What the agent is supposed to do |
| `-f, --format <md\|json>` | `md` | Output format |
| `-o, --out <file>` | none | Also write the report to a file |
| `--fail-on <needs_work\|fail>` | off | Exit code 2 at or below this verdict |
| `--min-dimension <id=n,...>` | off | Exit code 2 when a dimension scores below n |
| `--upload <auto\|always\|never>` | `auto` | Files API vs inline (auto uploads above 20 MB) |

**`repro`**

| Flag | Default | What it does |
|---|---|---|
| `--context <text>` | none | What the video doesn't show: branch, account, browser |
| `-o, --out <file>` | `BUG_REPRO.md` | Where to write the report |
| `--onecue` | off | Also save a OneCue open-loop memory |
| `-f, --format <md\|json>` | `md` | What to print to stdout |
| `-q, --quiet` | off | Don't print the report |
| `--min-dimension <id=n,...>` | off | Exit code 2 when a UI dimension scores below n |

**Both:** `--keep-file` (keep uploaded files), `--model <id>` (default `gpt-6.3-astra`), `--demo` (sample output, no key), `-h, --help`. Reads `OPENAI_API_KEY` from the environment. Recordings are uploaded to OpenAI, so keep secrets off screen and out of calls you test with.

## Standalone versions

- [**astra-voice-eval**](https://github.com/akashp1712/astra-voice-eval): just the voice eval
- [**screenrec-bug-repro**](https://github.com/akashp1712/screenrec-bug-repro): just the bug repro

## Development

~~~bash
git clone https://github.com/akashp1712/astra-av
cd astra-av
npm test         # node --test, zero dependencies
npm run demo
~~~

Node.js 20 or newer. No runtime dependencies: built-in `fetch`, `FormData` and `node:test`.

## License

MIT © [Akash Panchal](https://akashpanchal.com)
