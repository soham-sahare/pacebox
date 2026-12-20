# PaceBox — Reusable Prompt for Adding a New Session

Copy and paste the block below into a new chat whenever you have a new go-karting video and RaceFacer screenshots. Fill in the bracketed fields under **Inputs**.

---

```markdown
Add a new karting session into my existing **PaceBox** React + Vite + TypeScript app at `/Users/sohamsahare/Desktop/delta-ai/kartdrome-react`.

### Inputs (fill these in before sending)
- **Onboard Video Path:** `[e.g. /Users/sohamsahare/Downloads/KartDrome/DJI_20261219192948_0082_D.MP4]`
- **Session Date & Time (IST):** `[e.g. 2026-12-19 at 19:29 h]`
- **Venue / Track:** `[e.g. Pune Kartdrome]`
- **Category:** `[e.g. Pro Karts]`
- **Driver Name:** `[e.g. Soham Sahare]`
- **RaceFacer Screenshots Attached:** Rankings screenshot, Lap-by-Lap splits screenshot, optional aerial track map screenshot
- **RaceFacer Summary (optional backup):**
  - Position / PB / Total Laps: `[e.g. P1, 00:50.812, 12 Laps]`
  - Top 3: `[paste names & times]`
  - Lap-by-Lap Splits: `[paste L1..Last]`

### Required Pipeline & Processing Rules
1. **Do NOT overwrite or break existing sessions** (keep `pune-kartdrome-2026-12-19.json` and its assets intact). Give this session a unique ID `<venue-slug>-YYYY-MM-DD-HHMM`.
2. **Inspect video, check GPS metadata & create fast proxy** (use macOS `mdls`, `cv2`, `avconvert`, `afconvert` — `ffmpeg` may not be installed):
   - Convert the 4K/original MP4 to a `960x540` proxy via `avconvert --preset Preset960x540`, then APFS-clone (`cp -c`) it to `public/video/<session-id>.mp4`.
   - Extract mono 16 kHz WAV via `afconvert -f WAVE -d LEI16@16000 -c 1` for engine/wind RMS and dominant frequency (`65–360 Hz`) telemetry.
   - Check the **original** MP4 binary/atoms for embedded GPS speed telemetry (`GPS`, `gpx`, `CAMM`, vs. gyro-only `djmd`). Set `gpsAvailable: true` **only** if real GPS speed tracks exist; otherwise set `gpsAvailable: false`.
   - Record the venue's listed circuit length in `trackLengthMeters` (if multiple configs or older references exist, pick the listed current length as default and mention alternate lengths in the reply — e.g. `850 m` listed vs. `650 m` older layout).
3. **Verify exact Start/Finish sync (`t0Ms`)**:
   - Visually match the physical Start/Finish timing line/box across **every single lap crossing** (Out-lap through Pit-In) to within ±0.05s against RaceFacer's 3-decimal splits.
4. **Verify Track Map & Corner Sequence**:
   - Check any uploaded aerial map for AI-generated/edited artifacts (e.g. Instagram `"AI content"` labels or disconnected tyre walls). Do NOT blindly pin corners onto morphed geometry — anchor corner numbering (`T1..TN`), directions (`L/R`), and chicanes directly to the fastest clean onboard lap + optical-flow yaw trace.
5. **Compute Second-by-Second & Millisecond Telemetry**:
   - **100 ms grid** for every timed lap (`[rel_ms, rms, dom_hz, hi_energy]`), plus resampled 100 ms optical-flow yaw for the fastest lap.
   - **3-sector splits (`S1, S2, S3` — keep it simple, never more than 3 sectors)** across all timed laps; visually verify match frames and honestly flag any low-correlation match. Calculate the Optimal 3-Sector Sum from verified clean laps.
   - **Corner-level 100 ms metrics** (`lift_ms`, `min_ms`, `min_rms`, `pickup_ms`, `off_dur_ms`, `mean_rms`) for the key braking/hairpin/launch corners.
   - **60 fps (`~16.68 ms/frame`) micro-analysis** for any crash, spin, off-track, or big mistake lap (frame-to-frame `diff`, `luma`, 20 ms audio RMS, high-freq scrape energy), pinpointing exact contact/peak frames.
   - **Speed metrics (`v = d / t * 3.6`, km/h):** calculate exact average speeds from `trackLengthMeters` and RaceFacer splits for every timed lap (`L1..LN`), PB lap avg, clean-lap avg, sub-second-bucket avg, full session avg (incl. and excl. crash/incident laps), podium P1/P2/P3 avg, Optimal sector sum avg, and total distance (km). When `gpsAvailable: false`, **never** fabricate exact peak/corner speeds — show honest estimated ranges (`1.28x–1.38x` PB avg for straight top speed, `0.45x–0.55x` PB avg for tight hairpins) and cross-check against published rental/pro kart specs for that venue.
   - **Achievable time (if time not lost):** compute both **single-lap achievable** (Optimal Sector Sum from clean verified sectors + `PB → Opt` sector bridge + `targetCeiling` range when remaining corner errors are removed, taking care not to double-count mistakes already solved on the PB lap) and **full-session achievable** (actual total timed duration vs. without crash/incident lap, flying laps at PB pace, and flying laps at Optimal pace, showing exact seconds saved and updated avg km/h).
   - **Racing lines drawn directly ON real onboard turn photos (`TurnPhotoOverlay.tsx`):** do **NOT** draw racing lines on an imaginary top-down track schematic! Visually inspect every real `960x540` turn photo and trace perspective image-space coordinates (`opt` Best Line green `2 KW` tapered ribbon + `act` Your Line amber/red dashed + optional `dangerPoint` + short plain-English note) directly onto the real asphalt between the actual tyres and kerbs. Keep `TrackMap` as turn order only.
   - Clearly label audio RMS / optical yaw as measured **proxies**, not CAN-bus pedal or GPS telemetry.
6. **Extract Individual Keyframes (NO stitched grid sheets in UI)**:
   - Save separate `960x540` JPEG frames under `public/assets/<session-id>/` for:
     - Out-lap, every timed lap `L1..LN` (S/F + key corners/chicanes/apexes), **every single numbered turn (`T1..TN`, including BOTH halves of every chicane via `extraImages`, e.g. `T5` + `T6`, `T11` + `T12`)** attached as `image` / `extraImages` on every `corner`, `mistake`, and `actionPlan` entry so **`Sectors & Plan`** and **`Corners`** show real photos of every single turn! Extra 16.7 ms-anchored frames for any crash/incident lap, and Return to Pit Box.
     - Reference proofs (Rankings, Lap Splits, Track Map) and side-by-side corner/sync comparisons.
   - Use **ASCII-only text** in OpenCV badges (never UTF-8 em-dashes, which render as `???`).
   - Visually inspect several extracted frames (especially impact & apex badges) before finishing.
7. **Register Session Data (Date-Wise)**:
   - Create `src/data/sessions/<session-id>.json` matching `SessionData` in `src/types/telemetry.ts`, including `track`, `category`, `trackLengthMeters`, `gpsAvailable`, `dateIso` (ISO 8601), `dateDisplay` (e.g. `20 Dec 2026`), `timeDisplay` (e.g. `19:30 h`), and `videoSrc: "/video/<session-id>.mp4"`.
   - Import and append it to `RAW_SESSIONS` in `src/data/sessions/index.ts` (sessions auto-sort and group by date and venue).
   - Write **every lap (`OUT → Pit-In`)**, **every corner & chicane**, **every mistake (`tenths/lap`)**, and **every next-session drill** using **short, simple, everyday words** clearly split into **`Best`**, **`Wrong`**, and **`How to Improve`** (avoid heavy racing jargon like "terminal understeer", "weight-transfer snap", "marbles", "scrubbing front tyres" — say plain things like "front tyres lost grip and slid into the wall", "turned the wheel too hard and slowed down", "brake a bit earlier so you exit faster"). Keep all exact timestamps, speeds, and lap times!

### App UX Rules to Preserve
- **Minimal dark & light theme** — neutral surfaces, no heavy colors, no gradients/orbs, never mention "liquid glass".
- **Icons, zero emojis, minimal button text, custom dropdowns** — use `lucide-react` icons (with `title` / `aria-label` tooltips) instead of emojis or wordy text on action buttons, and always use the custom `<Select />` component (never native `<select>`).
- **Expand every acronym in brackets** — e.g. `PB (Personal Best)`, `S/F (Start/Finish)`, `WOT (Wide Open Throttle)`, `RMS (Root Mean Square)`, `Hz (Hertz)`, `FPS (Frames Per Second)`, `ms (Milliseconds)`, `CW (Clockwise)`, `CCW (Counter-Clockwise)`, `GPS (Global Positioning System)`, `km/h (Kilometers Per Hour)`, `Est. (Estimated)`, `σ (Standard Deviation)`, `Δ (Delta)`, `Opt (Optimal)`, `T1–TN (Turn 1–N)`, `S1–S3 (Sector 1–3)`.
- **First screen & branding** — keep the date & venue Session Selector as the landing view with the `PaceBox` Concept D logo (`PaceBoxLogo.tsx` + favicons).
- **Mobile responsive** on narrow phone viewports.
- **Video defaults**: muted by default (`M` toggles), strict **Lap Lock ON** with `0s / ±5s / ±10s` pre/post-roll buffers, **clip-focused playback** (`clipRange`) when jumping from a corner/mistake/cue/slide, floating draggable window on scroll/other tabs, full `localStorage` state persistence across refresh, and inner-only telemetry table scrolling (no `scrollIntoView` page hijack).
- **Every numbered turn (`T1–TN`) has a real photo**, zero stitched grid sheets, clickable bottom dot-and-timestamp markers and `Play` video jump buttons.
- **Simple, plain English labels & coaching**: always use **`Best`**, **`Wrong`**, and **`How to Improve`** (avoid dense jargon in UI headings and coaching text).
- **Speed, Achievable Time, 3 Sectors & `2 KW` Racing Lines**: keep `OverviewAndPlan` on **3 sectors only (`S1, S2, S3`)**, Speed Breakdown (`Track Length` custom `<Select />` syncing across all tabs), Achievable Full-Session Time + Single-Lap targets, `Corner Photos` / `2 KW Lines` toggle, and all-turn photos inside `All Turns`, `Top Mistakes`, and `How to Improve Next Session`.
- **Never modify parent `../package.json`**; keep `--configLoader native` in Vite scripts.
- **Never commit `*.mp4` files** (keep `public/video/*.mp4` gitignored; deploy video via Cloudflare R2 + `VITE_VIDEO_BASE_URL` or use the local MP4 picker fallback).

### Verification Checklist
- Run `npm run typecheck` (`0` errors) and `npm run build` inside `/Users/sohamsahare/Desktop/delta-ai/kartdrome-react`.
- Confirm `trackLengthMeters` and `gpsAvailable` are accurately populated in the new session JSON.
- Verify every image path referenced in the new session JSON exists on disk under `public/assets/<session-id>/` and zero `overview_` grid sheets are referenced.
- Verify the new video returns `HTTP 206 Partial Content` on a byte-range request via `vite preview`.
- Report the new session's headline findings (PB cause, optimal sector sum, achievable single-lap & full-session times with time saved, GPS check result, exact per-lap/clean/session/podium/optimal avg speeds + honest estimated top/hairpin speed ranges, biggest mistakes in tenths, any incident timestamps, and exact files added).
```
