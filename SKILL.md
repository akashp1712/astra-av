---
name: astra-av
description: Lets the agent hear voice-agent call recordings and watch UI bug screen recordings with gpt-6.3-astra. Use "astra-av voice" to evaluate a call recording (.wav, .mp3, .m4a) for talk-overs, dead air, tone mismatches and noise that transcripts miss. Use "astra-av repro" to turn a bug video (.mp4, .mov, .webm) into BUG_REPRO.md with the failing timestamp and repro steps. Needs OPENAI_API_KEY.
license: MIT
metadata:
  author: akashp1712
  version: "0.1.0"
---

# astra-av

Audio and video understanding for coding agents.

## Pick the command

| The user gives you | Run |
|---|---|
| A voice-agent call recording, or asks "how did this call go?" | `npx -y github:akashp1712/astra-av voice <call> [--transcript <file>] [--context "<what the agent does>"]` |
| A screen recording of a UI bug | `npx -y github:akashp1712/astra-av repro <video> --onecue [--context "<branch, page, browser>"]` |

Check that `OPENAI_API_KEY` is set first. If it isn't, ask the user. Never print or write the key.

## After `voice`

1. Summarise the verdict, the high-severity findings and how many issues a transcript would miss.
2. Map each fix to the user's stack (turn-detection or endpointing settings, filler phrases before tool calls, prompt changes, TTS voice settings) and offer to make the code change.
3. For CI, `--fail-on needs_work` exits with code 2.

## After `repro`

1. Read `BUG_REPRO.md`, starting with "Prompt for your coding agent".
2. Reproduce the bug yourself before changing code. The report comes from a model watching a video: evidence, not truth.
3. Fix it, add a test for the repro steps, and update or delete the `.onecue/memories/` note once the fix lands.

## Notes

- voice scores 6 dimensions 0-100 (pass >= 80, warn 50-79, fail < 50): turn_taking, latency_and_dead_air, prosody_and_tone, audio_clarity, task_resolution, ai_slop (human naturalness: scripted AI tells like 'Certainly! I'd be delighted to assist!'). Gate one with --min-dimension id=n (exit 2 when below).
- repro scores 6 UI dimensions 0-100 (pass >= 80, warn 50-79, fail < 50): visual_stability, interaction_responsiveness, state_consistency, error_handling, flow_completion, ai_slop (design craft: generic AI-generated UI tells). Gate one with --min-dimension id=n (exit 2 when below). A clean recording returns severity none.
- Recordings are sent to OpenAI. Uploaded files are deleted after the run unless `--keep-file`.
- `astra-av demo` shows sample output for both commands without an API key.
