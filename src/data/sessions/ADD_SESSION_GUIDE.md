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
     "trackLengthMeters": 850,
     "gpsAvailable": false,
     "dateIso": "2026-12-20T19:15:00+05:30",
     "dateDisplay": "20 Dec 2026",
     "timeDisplay": "19:15 h",
     "videoSrc": "/video/pune-kartdrome-2026-12-20-1915.mp4"
   }
   ```

   **Speed & GPS fields:**
   - `trackLengthMeters`: default circuit length in meters (used to compute exact average speeds via `v = (trackLengthMeters / lapSeconds) * 3.6` km/h across the Speed Breakdown card, Sector Heatmap `Avg km/h` column, and per-lap carousel readout). Users can also switch between `650 / 750 / 850 / 950 m` live via the custom `Track Length` dropdown in `Sectors & Plan` (saved per session in `localStorage` under `pacebox_len_<session-id>`).
   - `gpsAvailable`: set `true` **only** if the source video/file contains embedded GPS (Global Positioning System) speed telemetry (`GPS`/`gpx`/`CAMM` atoms — **not** gyro-only DJI `djmd`). When `false`, PaceBox clearly flags peak top speed (`1.28×–1.38×` PB avg) and hairpin minimum speed (`0.45×–0.55×` PB avg) as **Est. (Estimated)** ranges rather than measured values.
   - `stats.optimalSectorSum`, `stats.optimalSectors` (**3 sectors only: `S1, S2, S3`**), `stats.optimalSectorOwners`, `stats.cleanAvgL4L8`, and `stats.targetCeiling`: automatically drive the **Achievable Time (If Time Not Lost)** card (proven Opt single-lap sum, `PB → Opt` sector bridge, clean-execution target ceiling, and full-session time-saved scenarios).
   - `corners[].image`, `corners[].extraImages` (when a chicane groups two turns, e.g. `T5` & `T6`, `T11` & `T12`), `mistakes[].image`, and `actionPlan[].image`: attach individual `960×540` frames for **every numbered turn (`T1–TN`)** so **`Sectors & Plan`** and **`Corners`** show real photos of every single turn and chicane.
   - `src/components/TurnPhotoOverlay.tsx` (`PHOTO_LINES`): trace perspective `opt` (green Best Line `2 KW` lane) and `act` (amber/red Your Line) **directly onto the real `960×540` onboard turn photos** — never onto an imaginary top-down track shape. Keep `TrackMap` as a turn-order pin map only.
   - **Plain, simple writing style**: use **`Best`**, **`Wrong`**, and **`How to Improve`** labels with short, everyday driver wording (no dense racing jargon) while keeping exact timestamps, speeds, and lap deltas.

3. **Register it in `src/data/sessions/index.ts`**
   Import the JSON and add it to `RAW_SESSIONS`. The app **automatically sorts and groups all sessions chronologically by `dateIso`**, tracks PB progression across dates, and isolates action-plan checklists per session.
