# PaceBox

Minimal, mobile-responsive go-karting telemetry and onboard video review studio built with React, Vite, and TypeScript. Designed to sync onboard video playback down to the frame (`~16.68 ms` at `59.938 FPS (Frames Per Second)`) with RaceFacer timing splits, `100 ms (Milliseconds)` audio/yaw traces, track corner breakdowns, and per-lap image carousels — organized chronologically by date and venue.

---

## Features

### 1. Date & Venue Session Selector (Landing Screen)
- Opens on a clean, neutral selector grouping sessions by **ISO (International Organization for Standardization)** date (`dateIso`).
- Filter by **Date**, **Venue / Track**, free-text search (driver, lap time, video filename), and toggle **Newest First / Oldest First**.
- Tap any session row to open its synced Studio; tap the header Back (`←`) icon anytime to return to the selector.

### 2. Synchronized Onboard Video Player
- Single mounted `<video>` element shared across tabs and scroll positions — zero remount, pause, or re-buffer when floating/docking or switching views.
- **Strict Lap Lock (ON by default):** playback and seeking stay clamped inside the selected lap's Start/Finish window so video never drifts into the previous or next lap.
- **Independent Start / End Buffers:** quick `0s / ±5s / ±10s` pills plus separate `Start` (`0s / -5s / -10s`) and `End` (`0s / +5s / +10s`) custom dropdowns with a visual bounded lap scrubber bar.
- **Muted by default:** speaker icon button and `M` shortcut toggle mute (persisted in `localStorage`).
- **Frame-level controls:** `-1s`, `-100ms`, previous/next frame (`~16.68 ms`), `+100ms`, `+1s`, playback speed (`0.1x`–`2x`), `Loop`, and one-click `Zap` jump to the Lap 9 impact frame (`07:24.289`).
- **Floating Draggable Window:** auto-floats into a corner window on scroll (`scrollY > 340`) or across other tabs, with drag handle, `SM / MD / LG` size toggles, minimize/expand, and dock button. Docks cleanly along the bottom on screens `≤ 640px`.

### 3. Live Track Map & Synchronized Telemetry
- **Interactive Track Map (`T1–T16 = Turn 1–16`):** live marker dot sweeps along the onboard-verified circuit schematic synced to the video playhead; click any corner pin to jump directly to that corner inside the active lap. Includes a toggle to compare against the uploaded aerial reference (`IMG_9435.jpg`, flagged for Instagram's `"AI content"` label and disconnected tyre-wall segments).
- **`100 ms` Engine/Wind Waveform & Yaw Chart:** click or drag anywhere to seek video to the exact millisecond. Supports **`Full Lap`**, **`±6s`**, and **`±2.5s`** zoom windows plus dashed reference-lap overlay (`L4`, `L5`, `L6 PB`, `L7`, `L8`, `L10`).
- **Three-Mode Synced Telemetry Table:**
  - **`1s` View:** complete second-by-second breakdown with `min / max / avg RMS (Root Mean Square)`, `Δ (Delta)` vs. reference lap, dominant `Hz (Hertz)`, high-frequency energy, yaw, inferred input state, and coaching cue.
  - **`100 ms` Raw View:** all `512–771` samples per lap (`100 ms` stride).
  - **`60 fps` Lap 9 Crash Micro-Timeline:** `283` exact frame-by-frame rows around the Turn 4 tyre-barrier impact (`Diff`, `Luma`, `20 ms RMS`, `Hi-Freq`, `Dom Hz`).
  - Inner-only auto-scroll (`Follow` toggle via crosshair icon) — scrolls inside the table container without hijacking page scroll or pushing the video off-screen.

### 4. Laps 1–11 Carousels, Corners & Action Plan
- **Laps (`OUT → L11`):** separate individual `960×540` images (zero stitched overview contact sheets), clickable bottom dot-and-timestamp markers, lap time / `Avg Speed` / delta / video window readout directly below, `S1–S3 (Sector 1–3)` chips, simple **`Best` / `Wrong`** boxes, lightbox zoom, and icon Play button to scrub the video to that exact frame.
- **Corners (`T1–T16`):** individual photo for **every numbered turn (`T1` through `T16`, including both halves of chicanes `T5/T6` and `T11/T12`)** with **perspective racing lines drawn directly on the real tarmac** (Best Line green `2 KW` lane + Your Line amber/red dashed + apex dots + `Best Line` / `Your Line` / `2 KW Width` toggles — never an imaginary track layout!), simple **`Best` / `Wrong / How to Improve`** notes, and `100 ms` telemetry tables.
- **Sectors & Plan:** podium standings, interactive lap progression chart, **Speed Breakdown** card (editable `Track Length` custom `<Select />` syncing across all tabs), **Achievable Full-Session Time (`L1–L10`) & Single-Lap Targets**, **3 visual Sector Cards (`S1–S3`)** showing **all 16 turn photos** with a **`Lines on Photos` / `Clean Photos`** toggle, compact `S1–S3` times & speeds table, **`All Laps — Best vs. Wrong`**, **`All Turns (T1–T16) — Best, Wrong & How to Improve`** (with all turn photos), **`Top Mistakes`** with photos, and **`How to Improve Next Session`** checklist with drill photos.
- **Proofs:** RaceFacer screenshots, aerial map reference, side-by-side apex comparisons (`L4 / L6 PB / L7 / L10` and `L6 PB vs L9 Crash`), and `11× S/F (Start/Finish)` sync verification.

### 5. UI Conventions
- Plain minimal neutral **Dark & Light** theme (toggle in header), mobile responsive down to phone widths.
- Icon-first controls using `lucide-react` with `title` / `aria-label` tooltips — **zero emojis**.
- Reusable custom **`<Select />`** dropdown component across all 6 dropdowns (keyboard nav, click-outside close, automatic upward opening inside the floating video window).
- Full forms in brackets for acronyms across the UI (`PB (Personal Best)`, `S/F (Start/Finish)`, `WOT (Wide Open Throttle)`, `RMS (Root Mean Square)`, `Hz (Hertz)`, `FPS (Frames Per Second)`, `ms (Milliseconds)`, `CW (Clockwise)`, `CCW (Counter-Clockwise)`, `GPS (Global Positioning System)`, `σ (Std. Deviation)`, `Δ (Delta)`, `Opt (Optimal)`).

### 6. Full Refresh State Persistence
Refreshing the browser restores your exact position from `localStorage`:
- `pacebox_state_v1`: `sessionId`, `tab`, `selectedLapNo`, `currentMs`, `playbackRate`, `loopLap`, `lockLap`, `prePadSec`, `postPadSec`, `refLapNo`, `manualFloat`, `scrollY`.
- `pacebox_theme`: `dark` or `light`.
- `pacebox_muted`: `true` (default) or `false`.
- `pacebox_ms_mode`, `pacebox_ms_filter`, `pacebox_ms_follow`: telemetry table view state.
- `pacebox_chart_zoom`: waveform zoom window.
- `pacebox_car_<id>`: active slide index per carousel.
- `kartdrome_plan_<sessionId>`: checked action-plan drills per session.

*(First visit with empty `localStorage` opens cleanly on the Date & Venue Session Selector.)*

---

## Included Session Summary (`2026-12-19 · 19:14 h`)
- **Venue / Category:** Pune Kartdrome — Pro Karts
- **Driver:** Soham Sahare (**P1 — Position 1**, `11` laps, clean air all session)
- **PB (Personal Best):** `00:51.113` (Lap 6, `04:39.69 → 05:30.80`) — `-0.372s` ahead of P2 Subodh (`00:51.485`), `-0.498s` ahead of P3 Ayush (`00:51.611`)
- **Clean-Lap Consistency (`L4–L8`):** `51.534s` mean (`σ = 0.363s`); sub-52 laps (`L4, L5, L6, L8`) mean `51.400s` (`σ = 0.232s`)
- **Opt (Optimal) 3-Sector Sum (`L4–L10` bests):** `00:50.93s` (`S1: 10.83` L7 + `S2: 22.73` L5/L6 + `S3: 17.37` L4)
- **Achievable Time (if time not lost):** proven single-lap **`00:50.93s`** (`−0.183s` vs. `L6 PB`); clean-execution ceiling **`49.8–50.2s`**; 10-lap total drops from `09:10.231` to **`08:44.248`** (no L9 crash, `−25.983s`), **`08:40.455`** (`L4–L10` @ PB, `−29.776s`), or **`08:39.174`** (`L4–L10` @ Opt `50.93s`, `−31.057s`).
- **Speed & GPS Check (`gpsAvailable: false`):** Original DJI MP4 embeds `djmd` (gyro/exposure) only — zero GPS speed track. Default `850 m` listed config gives **PB avg `59.87 km/h`**, **Clean `L4–L8` avg `59.38 km/h`**, **Session `L1–L10` avg `55.61 km/h`** (`58.21 km/h` excl. L9), **Est. top `76.6–82.6 km/h`** (`650 m` older layout ref: PB avg `45.78 km/h`, est. top `58.6–63.2 km/h`).
- **Key Incident (Lap 9, `01:17.096`, `+25.983s`):** Turn 4 wide entry (`07:22.290`) → dusty outside marbles + extra left lock (`07:23.290–.806`) → first contact (`07:24.289`, `diff 28.00`) → peak impact (`07:24.306`, `diff 31.25`) → chassis thud (`07:24.406`, `RMS 0.465`) → rebound (`.489–.506`).
- **S/F (Start/Finish) Sync Anchor:** `t0 = 00:14.100` (`±0.05s` verified across all 11 crossings).

---

## Quick Start

```bash
cd /Users/sohamsahare/Desktop/delta-ai/kartdrome-react
npm install
npm run dev
```

Open **`http://localhost:5173`** (or your LAN URL printed in the terminal for mobile testing).

### Available Scripts
| Script | Purpose |
|---|---|
| `npm run dev` | Typechecks, builds with Rollup (`--configLoader native`), and serves via `vite preview` on port `5173` (`--host`) with HTTP `206 Partial Content` video range seeking. |
| `npm run dev:hmr` | Standard Vite HMR (Hot Module Replacement) dev server. *(Only use if `kartdrome-react` is moved outside `delta-ai/`; see note below.)* |
| `npm run build` | Runs `tsc -b && vite build --configLoader native` into `dist/`. |
| `npm run preview` | Serves `dist/` locally on port `4173`. |
| `npm run typecheck` | Runs `tsc --noEmit` with strict TypeScript checking. |

> **Why `--configLoader native` and Rollup in `dev`?** The parent folder `/Users/sohamsahare/Desktop/delta-ai/package.json` is actually a bash script (`#!/bin/bash`), not JSON. `esbuild` walks upward looking for ancestor `package.json` files and fails inside `delta-ai/`. Running `tsc -b && vite build --configLoader native && vite preview` bypasses `esbuild` without modifying anything in the parent directory. Move `kartdrome-react/` outside `delta-ai/` (e.g. `~/Desktop/pacebox`) if you want instant HMR with `npm run dev:hmr`.

---

## Keyboard Shortcuts (Inside a Session)
| Key | Action |
|---|---|
| `Space` | Play / Pause video |
| `←` / `→` | Step `-1` / `+1` frame (`~16.68 ms`) |
| `Shift + ←` / `→` | Step `-1s` / `+1s` |
| `M` | Toggle Mute / Unmute |
| `↑` / `↓` / `Enter` / `Esc` | Navigate custom `<Select />` dropdowns |

---

## Project Structure

```text
kartdrome-react/
├── index.html                           # Page title & viewport metadata
├── package.json                         # Scripts & dependencies (pacebox)
├── tsconfig.json                        # Strict TypeScript config
├── vite.config.mjs                      # Vite React plugin config
├── public/
│   ├── assets/                          # 86 individual 960x540 frames & proof images
│   └── video/session.mp4                # 960x540 60fps proxy (APFS-cloned, HTTP 206 seekable)
└── src/
    ├── main.tsx                         # React entry point
    ├── index.css                        # Minimal dark/light design tokens & responsive layout
    ├── App.tsx                          # Shared state, video clock, lap lock, persistence
    ├── types/telemetry.ts               # Strict TypeScript interfaces (SessionData, etc.)
    ├── utils/format.ts                  # Time formatting, corner zones, input-state proxy
    ├── data/sessions/
    │   ├── index.ts                     # Date-wise auto-sorting & grouping registry
    │   ├── pune-kartdrome-2026-12-19.json
    │   ├── ADD_SESSION_GUIDE.md         # 3-step manual registration guide
    │   └── ADD_SESSION_PROMPT.md        # Reusable copy-paste prompt for new sessions
    └── components/
        ├── Select.tsx                   # Custom accessible dropdown component
        ├── SessionsByDate.tsx           # Landing date/venue selector & archive
        ├── VideoPlayer.tsx              # Docked/floating synced video player + lap scrubber
        ├── TrackMap.tsx                 # Interactive SVG schematic with live kart marker
        ├── TelemetryChart.tsx           # Zoomable 100 ms waveform + yaw scrubber
        ├── MsTable.tsx                  # 1s / 100 ms / 60 fps tables with inner auto-scroll
        ├── LapCarousel.tsx              # Individual-frame carousel + bottom dot markers
        ├── CornerDeepDive.tsx           # T1–T16 cards + 100 ms corner timing tables
        └── OverviewAndPlan.tsx          # Podium, progression chart, matrices & checklist
```

---

## Adding Future Sessions (Date-Wise)
1. Copy the new `960×540` proxy video to `public/video/<session-id>.mp4` and individual frames to `public/assets/<session-id>/`.
2. Add `src/data/sessions/<session-id>.json` matching `SessionData` (see [ADD_SESSION_GUIDE.md](src/data/sessions/ADD_SESSION_GUIDE.md) or paste [ADD_SESSION_PROMPT.md](src/data/sessions/ADD_SESSION_PROMPT.md) into a new chat with your next video & RaceFacer screenshots).
3. Import and push it into `RAW_SESSIONS` in [src/data/sessions/index.ts](src/data/sessions/index.ts). Sessions auto-sort chronologically and group by date and venue.

---

## Telemetry Accuracy & Caveats
- Rental Pro Karts do not log CAN-bus brake/throttle pedal sensors or `25 Hz` **GPS (Global Positioning System)** telemetry.
- Input states (`WOT`, `BUILDING`, `FAST LIFT`, `LIFT / TURN`, `BRAKE / APEX`) and corner timing points (`lift_ms`, `min_ms`, `pickup_ms`) are **proxies inferred from measured `16 kHz` engine + wind audio RMS, dominant exhaust `Hz`, and `59.938 FPS` optical-flow yaw**, anchored to RaceFacer's 3-decimal transponder lap splits.
- The track schematic shows the verified **turn sequence (`T1–T16`)** and relative timing, not GPS-scaled geometry.

---

## Deployment Note (Vercel)
- **`pacebox.vercel.app`** returned `HTTP 404 DEPLOYMENT_NOT_FOUND` when checked (confirm availability in your Vercel dashboard when claiming the project).
- Do **not** bundle a `550 MB` local MP4 directly inside a Vercel static deploy (`public/video/session.mp4` is gitignored).
- **Recommended fix for the `404 (session.mp4)` error on Vercel:**
  1. Upload `public/video/session.mp4` to **Cloudflare R2** (free 10 GB + zero egress fees, supports HTTP `206` byte-range seeking), AWS S3, or Backblaze B2 with public read access.
  2. In Vercel **Project Settings → Environment Variables**, add `VITE_VIDEO_BASE_URL=https://<your-bucket-public-domain>` and redeploy. `resolveVideoUrl()` automatically rewrites `/video/session.mp4` → `https://<your-bucket-public-domain>/session.mp4`.
  3. **No cloud bucket yet?** PaceBox also shows an **Open local MP4** fallback button on `404` so you can pick your local MP4 directly in the browser with zero upload.
