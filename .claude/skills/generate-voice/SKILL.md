---
name: generate-voice
description: Make ElevenLabs Vietnamese voice clips for new or changed story lines. Start it only after the user reviews the dialog.
disable-model-invocation: true
---

# Generate voice clips

Source of the voices: `audio-masters/voice-profiles.json` (one voice sheet for each persona).

## Rules

- Do not change story data to fit the audio.
- Do not recreate existing clips. Use `--replace-legacy` with `--ids` only if the user approves those ids. One persona then has two voices.
- Never ask for the API key in chat. Never write the key into a file.
- Write facts in a voice sheet only if the husband profile document states them.
- Do not change `voiceId`, `model`, `seed`, or settings without the approval of the user.

## API key

- In a cloud session, save a network secret for host `api.elevenlabs.io` with header `xi-api-key`. The proxy adds it.
- On a local computer, set the environment variable `ELEVENLABS_API_KEY`.

## Choose a voice

Do these steps only if a `voiceId` is empty, or the user wants a new voice.

1. Run `npm run audio:generate -- --voices`.
2. If a voice is from the voice library, ask the user to add it to the account.
3. Make samples: `npm run audio:generate -- --sample husband_01.wife --voice <voiceId>`.
4. Give the files in `voice-samples/` to the user.
5. Wait for the user to choose.
6. Write the `voiceId` into the voice sheet.

## Generate

1. Check that each speaker in the new lines has a voice sheet. If a speaker has none, stop and ask the user.
2. Do a dry run: `npm run audio:generate -- level_01`. Omit the level for all levels.
3. Read the spoken text. If digits or short forms remain, add them to `pronunciation`, and do the dry run again.
4. Show the user the lines and the character count.
5. Wait for the user to say yes.
6. Run `npm run audio:generate -- level_01 --run`. To limit the run, add `--ids id1,id2`.
7. Run `npm run audio:encode -- level_01`.
8. Report the saved clips, the blocked lines, and the outdated clips.
9. Ask the user to listen.

If a run stops with an error, fix the cause and run it again. Saved clips are not made again.

If the user rejects an ElevenLabs clip, fix the pronunciation or the voice sheet. Then run again with `--ids` for that clip.

## New level with no audio folder

The script creates the folders and the manifest. The game does not play the clips until you wire the level:

- Intro: add the case id to `INTRO_AUDIO_DIRS` in `src/features/game-flow/introAudio.ts`.
- Confrontation: add the case id to `LEVEL_AUDIO_DIRS` in `src/features/wife-notebook/confrontationAudio.ts`.
- Tests: update `introAudio.test.ts` and `confrontationAudio.test.ts` next to those files.
- Offline cache: no change. `scripts/pwa-plugin.ts` caches all built files.

Level 0 has no voice clips today.

Folders use only the level number. A second husband with the same level number needs a new folder layout first.
