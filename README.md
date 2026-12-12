# astra-av

**Give your agents ears and eyes.**

Until now, agents judged voice calls from transcripts and UI bugs from screenshots. `gpt-6.3-astra` can listen to audio and watch video natively, so `astra-av` puts both in one tiny CLI and agent skill:

- `astra-av voice call.wav` listens to a voice-agent call and finds the talk-overs, dead air and tone problems a transcript hides.
- `astra-av repro bug.mp4` watches a screen recording and writes `BUG_REPRO.md`: the second it breaks, what was clicked, expected vs actual, and repro steps.

~~~bash
npx github:akashp1712/astra-av demo
~~~

The demo prints sample output for both, with no API key and no credits spent.

## Quickstart

~~~bash
export OPENAI_API_KEY=sk-...

npx github:akashp1712/astra-av voice call.wav --transcript call.txt
npx github:akashp1712/astra-av repro bug.mp4 --onecue
~~~

## `astra-av voice`: hear the call

**Verdict:** NEEDS WORK (61/100)

> The agent books the right slot, but it talks over the caller twice and goes silent for 4 seconds while checking availability. The transcript reads like a perfect call.

**6 of 7 issues would be invisible to a transcript-only eval.**

## Dead air (2)

| When | Severity | What happened | Evidence | In transcript? |
|---|---|---|---|---|
| 00:42–00:46 | high | **4.2s silence, waiting on agent.** No filler during the availability lookup, so the caller thinks the line dropped. | Silence after the caller says 'any time after 3 works', then the caller asks 'hello?' | **no** |

## Tone mismatches (2)

| When | Severity | What happened | Evidence | In transcript? |
|---|---|---|---|---|
| 00:24–00:29 | medium | **agent: expected calm, apologetic, heard upbeat, sing-song.** Bright delivery right after the caller describes pain sounds dismissive. | Caller: 'my tooth has been killing me all week' / Agent (cheerfully): 'Oh no! Let's get you sorted!' | **no** |

## Fixes

1. Raise the end-of-turn silence threshold (about 400 ms to 800 ms) so the agent stops cutting callers off mid-thought.
2. Say a short filler ('one sec, checking Thursday') before any tool call that can take more than a second.
...

Flags: `--transcript`, `--context`, `--format md|json`, `--out`, `--fail-on needs_work|fail` (exit code 2 for CI), `--upload auto|always|never`, `--keep-file`, `--model`, `--demo`. Formats: `.wav`, `.mp3`, `.m4a`.

## `astra-av repro`: watch the bug

# Bug repro: Applying a coupon resets the cart quantity to 1

| Severity | Confidence | Breaks at |
|---|---|---|
| major | high | 00:14 |

**At 00:14:** Right after 'Apply' is clicked, the quantity stepper for 'Wireless Earbuds' jumps from 3 to 1 and the subtotal drops from ₹4,497 to ₹1,499 while a toast says 'SAVE10 applied'.

**Expected:** Quantity stays at 3 and 10% comes off ₹4,497 (total ₹4,047).
**Actual:** Quantity resets to 1 and 10% comes off ₹1,499 (total ₹1,349).

## Repro steps

1. Open /cart with one 'Wireless Earbuds' item.
2. Increase the quantity to 3 with the '+' stepper.
3. Click 'Have a coupon?' and type SAVE10.
4. Click 'Apply'.
5. Watch the quantity reset to 1 and the subtotal drop.

## Prompt for your coding agent

On /cart, applying coupon SAVE10 after changing an item's quantity from 1 to 3 resets the
quantity to 1 (00:14 in the recording). Find where the coupon apply response updates cart
state, merge the discount without overwriting line-item quantities, and add a test ...

Flags: `--context`, `--out` (default `BUG_REPRO.md`), `--onecue`, `--format md|json`, `--quiet`, `--keep-file`, `--model`, `--demo`. Formats: `.mp4`, `.mov`, `.webm`.

`--onecue` saves the bug as an open-loop memory in `.onecue/memories/` ([OneCue](https://onecue.sh) format) so the next coding agent picks it up.

## Use it as an agent skill

~~~bash
npx skills add akashp1712/astra-av
~~~

Or copy [`SKILL.md`](SKILL.md) to `.claude/skills/astra-av/SKILL.md` (Claude Code) or `.agents/skills/astra-av/SKILL.md`. Your agent can then evaluate a call recording or turn a bug video into a repro by itself.

## How it works

One small Responses API client (built-in `fetch`, no SDK) and two workflows:

| | Input | API shape |
|---|---|---|
| `voice` | `.wav` / `.mp3` / `.m4a` | `input_audio` item (inline base64 data URL, or Files API `file_id` above 20 MB) |
| `repro` | `.mp4` / `.mov` / `.webm` | `video_read` tool (`execution: "server"`) + `input_video_reference` to an uploaded file |

Both ask for a strict `json_schema` output, validate it again locally, and delete uploaded files when they finish (unless `--keep-file`). Docs: [audio understanding](https://developers.openai.com/api/docs/guides/audio-understanding), [video understanding](https://developers.openai.com/api/docs/guides/tools-video-understanding).

~~~text
src/
  client.js      Files + Responses API, output extraction
  validate.js    strict-schema validator
  voice.js       audio eval: schema, request, report
  repro.js       video repro: schema, request, BUG_REPRO.md, OneCue memory
  cli.js         astra-av voice | repro | demo
~~~

## Standalone versions

- [astra-voice-eval](https://github.com/akashp1712/astra-voice-eval): just the voice eval
- [screenrec-bug-repro](https://github.com/akashp1712/screenrec-bug-repro): just the bug repro

## Development

~~~bash
git clone https://github.com/akashp1712/astra-av
cd astra-av
npm test        # node --test, zero dependencies
npm run demo
~~~

Requires Node.js 20 or newer. No runtime dependencies: built-in `fetch`, `FormData` and `node:test`.

## License

MIT © Akash Panchal
