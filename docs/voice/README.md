# Sample-call voices

Made with Gemini TTS (gemini-3.8-flash-tts). Agent voice Charon; callers Puck/Kore/Fenrir/Orus.
Each speaker is recorded separately (tts2.py), split into lines at the longest pauses (split.py), long pauses trimmed, and composed so the agent answers 0.15 s after the caller (compose.py). compose.py writes timing.json: paste each array into js/data/calls.js as `audio`.
Keys are read from a private file outside the repo; never commit keys.
