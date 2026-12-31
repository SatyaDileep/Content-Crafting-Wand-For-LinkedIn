# My LinkedIn Wand — Launch Video (Remotion)

90-second, `1920×1080` @ 30fps launch video built with your real 2× retina screenshots.

## Preview & Render
```bash
cd video
npm run studio   # interactive timeline preview
npm run still    # quick single-frame PNG check (out/preview.png)
npm run render   # full H.264 MP4 export (out/launch.mp4)
```

## Syncing Your Voiceover (Later)
1. Record your voiceover reading the 7-act script (~90 seconds, calm pace) as `voiceover.mp3`, `.wav`, or `.m4a`.
2. Drop the file into `video/public/voiceover.mp3` (git-ignored automatically).
3. In `video/src/timeline.ts`:
   - Change `VOICEOVER_FILE = null` → `VOICEOVER_FILE = "voiceover.mp3"`.
   - Adjust each act's `durationSec` to match your natural pauses.
4. Run `npm run render` to export the synced `out/launch.mp4`.
