# TorqueTalk in VideoAI

VideoAI uses the local TorqueTalkHindi repository at `../TorqueTalkHindi` by default. Set `TORQUE_TALK_DIR` before starting the sidecar if it lives elsewhere.

## In the app

- Existing comparison and spotlight projects appear in the Projects library with vehicle artwork. Open a card to play its original MP4 and inspect its narration scenes.
- New project → TorqueTalk creates a manual car or bike comparison template. This step uses no generative AI credits.
- Edit narration in the Script tab. Generate Video runs TorqueTalk's own Remotion renderer. Changed narration triggers scene voice generation first.
- In the Voice tab, choose Edge TTS, Sarvam, or ElevenLabs and enter a voice ID. Edge TTS is the default. A changed voice is applied on the next render.

TorqueTalk's native comparison and spotlight compositions remain in the TorqueTalk repository. New comparison projects start with one sample feature round and placeholder image paths; fill out the project JSON and assets for a finished comparison. Spotlight creation is not yet exposed in VideoAI, though existing spotlight projects can be opened and rendered.

## Sidecar routes

- `GET /torque/projects` lists supported projects.
- `POST /torque/create-comparison` creates a manual comparison via the TorqueTalk CLI.
- `POST /torque/render` synchronizes narration and renders with the native CLI.
- `GET /torque/media/{slug}/{filename}` serves only the project MP4 or images in `assets/`.

Run `./run_studio.sh` in VideoAI, then open `http://127.0.0.1:3000/`. The sidecar listens at `http://127.0.0.1:8765/`.
