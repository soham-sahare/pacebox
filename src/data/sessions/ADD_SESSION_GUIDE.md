# Adding a New Karting Session (Date-Wise)

To add another video + RaceFacer timing session (e.g. `DJI_20261219192948_0082_D.MP4` or any future date):

1. **Copy media files into `public/`**
   - Compressed proxy video: `public/video/<session-id>.mp4`
   - Extracted individual frames: `public/assets/<session-id>/...`

2. **Create a new session JSON in `src/data/sessions/<session-id>.json`**
   Follow the `SessionData` TypeScript schema in `src/types/telemetry.ts`. Be sure to include:
   ```json
   {
     "id": "pune-kartdrome-2026-12-20-1915",
     "track": "Pune Kartdrome",
     "category": "Pro Karts",
     "dateIso": "2026-12-20T19:15:00+05:30",
     "dateDisplay": "20 Dec 2026",
     "timeDisplay": "19:15 h",
     "videoSrc": "/video/pune-kartdrome-2026-12-20-1915.mp4"
   }
   ```

3. **Register it in `src/data/sessions/index.ts`**
   Import the JSON and add it to `RAW_SESSIONS`. The app **automatically sorts and groups all sessions chronologically by `dateIso`**, tracks PB progression across dates, and isolates action-plan checklists per session.
