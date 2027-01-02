---
name: generate-voice
description: Make ElevenLabs Vietnamese voice clips for new or changed story lines. Start it only when the user asks, after the user reviews the dialog.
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
- Never edit or delete voices in the account.
- Dialect words come from the story text, not from the voice.

## API key

- In a cloud session, save a network secret for host `api.elevenlabs.io` with header `xi-api-key`. The proxy adds it.
- On a local computer, set the environment variable `ELEVENLABS_API_KEY`, or put it in the `.env` file. Never open or print `.env`.
- The key needs these permissions: Text to Speech (access), Voices (write), Voice Generation (access). Sound Effects (access) is for later use.

## Choose a voice

Do these steps only if a `voiceId` is empty, or the user wants a new voice.

1. Suggest the region and the voice description in text. Take the facts from the husband profile document.
2. Wait for the user to say yes. Then write `region` and `voiceDescription` into the voice sheet.
3. Check the library voices for that region: `npm run audio:generate -- --voices`.
4. If a library voice fits, ask the user to add it to the account. Then make samples: `npm run audio:generate -- --sample husband_01.wife --voice <voiceId>`.
5. If no voice fits, ask the user to approve voice design. Design costs credits.
6. Only after a yes, run `npm run audio:generate -- --design husband_01.wife`.
7. Give the files in `voice-samples/` to the user. Wait for the user to choose.
8. Ask the user to approve the save.
9. For a designed voice, run `npm run audio:generate -- --save-voice husband_01.wife --generated <id>`. For a library voice, write the `voiceId` into the voice sheet.

The `sampleText` of a voice sheet must have 100 to 1000 characters for design.

To replace a voice, get the approval of the user, then clear `voiceId`.

Central accents (Nghe An, Hue) are not proven. Test them with samples before you choose.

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

- Add `"voicePack": "level_00"` (the folder name) to the level `meta.json`.
- Tests: update `introAudio.test.ts` and `confrontationAudio.test.ts`.
- Level download: no change. `src/bootstrap/levelMedia.ts` reads the voice manifests.

To set pauses and tags for one line, add `delivery.<level>.<id>` to the voice sheet file. It replaces the mood tag. Keep the words of the story line.

To change voice settings for one mood, add `moodSettings.<mood>` to a voice sheet. It is merged over `voiceSettings` and does not mark saved clips outdated.

Folders use only the level number. A second husband with the same level number needs a new folder layout first.
