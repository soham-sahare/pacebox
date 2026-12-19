import type { LapRecord } from '../types/telemetry';

/**
 * Resolves a session video URL:
 * - If VITE_VIDEO_BASE_URL is configured (e.g. Cloudflare R2 / S3 CDN for Vercel),
 *   rewrites "/video/foo.mp4" -> "<base>/foo.mp4".
 * - Otherwise uses the local path (e.g. "/video/session.mp4").
 */
export function resolveVideoUrl(videoSrc: string): string {
  if (/^https?:\/\//i.test(videoSrc) || videoSrc.startsWith('blob:')) return videoSrc;
  const base = (import.meta.env.VITE_VIDEO_BASE_URL as string | undefined)?.trim().replace(/\/+$/, '');
  if (!base) return videoSrc;
  const fileName = videoSrc.replace(/^\/?video\//, '').replace(/^\/+/, '');
  return `${base}/${fileName}`;
}

export const ZONE_MAP: [number, number, string, string][] = [
  [0, 1500, 'S/F Straight', 'Full throttle past white box; keep kart settled right-center toward T1.'],
  [1500, 3500, 'T1 Fast Right', 'Flat/tiny breathe only if cold; avoid scrubbing front tyres.'],
  [3500, 5250, 'T2 Left Kink', 'Smooth unwind left off white tyres onto back chute.'],
  [5250, 7250, 'T3 Right Kink', "Stay positioned right to open T4's sweeping radius."],
  [7250, 10750, 'T4 Sweep Left', 'HIGH-RISK (L9 crash)! Clip ~0.3m off left white stack; never add lock on dust.'],
  [10750, 12000, 'T4 Exit Chute', 'Progressive full throttle; keep wheels straight away from outer marbles.'],
  [12000, 14000, 'T5 Chicane R', 'Sacrifice entry slightly to stay calm entering T6.'],
  [14000, 16000, 'T6 Chicane L', 'Square up far LEFT to open T7 hairpin braking.'],
  [16000, 19500, 'T7 Right Hairpin', 'HIGH-IMPACT: brake straight, late-apex marshal-stand white stack!'],
  [19500, 20500, 'T7 Exit Chute', 'Eliminate lingering coasting; full throttle earliest into T8.'],
  [20500, 22500, 'T8 Fast Left', 'Flat out gentle left sweep preserving exit momentum.'],
  [22500, 24250, 'T9 Approach', 'Drift wide RIGHT along outer red/white barrier before braking.'],
  [24250, 27000, 'T9 Left Hairpin', 'HIGH-IMPACT: close unused 1.2-width gap to white inner island.'],
  [27000, 30500, 'T10 Right Carousel', 'Single smooth arc CW; zero double-steering mid-sweeper.'],
  [30500, 31750, 'T10–11 Link', 'Build top speed straight toward crest island brake point.'],
  [31750, 34250, 'T11 Crest Right', 'Controlled straight-line brake; sacrifice entry for T12 switchback.'],
  [34250, 36750, 'T12 Crest Left', 'Smooth R→L weight transfer; throttle down earliest exiting left.'],
  [36750, 40500, 'T13 Sweep Left', 'Flat-out feeder (L4 best S4: 10.11s!).'],
  [40500, 43750, 'T14 Right Switch', 'Single straight-line brake check; keep left-center for T15.'],
  [43750, 46250, 'T15 Setup Hairpin', 'Sacrifice deep entry speed to line straight at T16 kerb.'],
  [46250, 48250, 'T16 Final Apex', 'KEY CORNER: kiss red/white left kerb (L6 PB 05:26.92) & slam WOT!'],
  [48250, 99999, 'Main S/F Run', 'Full throttle unwind across S/F timing box.'],
];

export function fmtMs(ms: number): string {
  const neg = ms < 0;
  const a = Math.abs(Math.round(ms));
  const mm = Math.floor(a / 60000);
  const ss = ((a % 60000) / 1000).toFixed(3).padStart(6, '0');
  return `${neg ? '-' : ''}${String(mm).padStart(2, '0')}:${ss}`;
}

export function fmtLap(sec: number): string {
  const mm = Math.floor(sec / 60);
  const ss = (sec % 60).toFixed(3).padStart(6, '0');
  return `${String(mm).padStart(2, '0')}:${ss}`;
}

export function zoneForRelMs(relMs: number, lapNo: number): [string, string] {
  if (lapNo === 0) return ['Pit Out-Lap', 'Stationary grid release & pit exit merge onto S/F box.'];
  if (lapNo === 11) return ['Cooldown / Pit In', 'Returning calmly to pit box behind parked Pro Karts.'];
  if (lapNo === 9 && relMs >= 9850 && relMs < 29500) {
    if (relMs < 10700) return ['T4 BARRIER IMPACT', 'Right-front hit outside white/red stack at +9,853–9,870 ms (07:24.289–.306)!'];
    if (relMs < 24500) return ['Stopped in Tyres', 'Stationary nose-in waiting for marshal; checked oncoming traffic at +13,364 ms.'];
    return ['Marshal Extraction', 'Hi-vis marshal pulls kart backward out of tyre wall (+26s lost in S1).'];
  }
  const sMs = lapNo === 9 && relMs >= 29500 ? relMs - 25983 : lapNo === 1 ? relMs * (51113 / 57094) : relMs;
  for (const [a, b, name, cue] of ZONE_MAP) {
    if (sMs >= a && sMs < b) return [name, cue];
  }
  return ['Main S/F Run', 'Full throttle crossing S/F line.'];
}

export type InputState = 'WOT / FAST' | 'BUILDING' | 'FAST LIFT' | 'LIFT / TURN' | 'BRAKE / APEX' | 'IMPACT' | 'STOPPED';

export function inferInputState(rms: number, prevRms: number, lapNo: number, relMs: number): [InputState, string] {
  if (lapNo === 9 && relMs >= 9850 && relMs < 10600) return ['IMPACT', 'st-stop'];
  if (lapNo === 9 && relMs >= 10600 && relMs < 29000) return ['STOPPED', 'st-stop'];
  if (rms >= 0.43) return ['WOT / FAST', 'st-wot'];
  if (rms >= 0.40) return rms >= prevRms ? ['BUILDING', 'st-build'] : ['FAST LIFT', 'st-lift'];
  if (rms >= 0.372) return ['LIFT / TURN', 'st-lift'];
  return ['BRAKE / APEX', 'st-brake'];
}

export function findLapForVideoMs(laps: LapRecord[], videoMs: number): LapRecord {
  for (const l of laps) {
    if (videoMs >= l.startMs && videoMs < l.endMs) return l;
  }
  return laps[laps.length - 1];
}

/** Normalized lap progress [0..1] for positioning the live kart dot along the schematic SVG track */
export function normalizedLapProgress(relMs: number, lapNo: number, durMs: number): number {
  if (lapNo === 9 && relMs >= 9853 && relMs <= 29500) {
    // Hold kart pinned at T4 barrier crash position!
    return 9500 / 51113;
  }
  if (lapNo === 9 && relMs > 29500) {
    return Math.min(1, Math.max(0, (relMs - 25983) / 51113));
  }
  return Math.min(1, Math.max(0, relMs / (durMs || 1)));
}

export function l9MicroNote(tMs: number): { tag: string; isCrash: boolean; note: string } {
  if (tMs < 443200) return { tag: 'T4 Wide', isCrash: false, note: 'Drifting ~2 kart widths off inside white apex kerb.' };
  if (tMs < 443750) return { tag: 'Dust Marbles', isCrash: false, note: 'Front tyres enter dusty grey outer strip; grip dropping.' };
  if (tMs < 444250) return { tag: 'Understeer', isCrash: true, note: 'Extra left steering lock + throttle surge = zero nose rotation.' };
  if (tMs >= 444280 && tMs <= 444295) return { tag: 'FIRST CONTACT', isCrash: true, note: 'Right-front hits white/red tyre stack (diff jumps to 28.00!).' };
  if (tMs >= 444300 && tMs <= 444315) return { tag: 'PEAK IMPACT', isCrash: true, note: 'Max 60 fps motion shock (diff 31.25, luma 105.1 — barrier airborne!).' };
  if (tMs >= 444395 && tMs <= 444415) return { tag: 'CHASSIS THUD', isCrash: true, note: 'Peak 20 ms audio energy (RMS 0.465) as barrier absorbs momentum.' };
  if (tMs >= 444480 && tMs <= 444515) return { tag: 'REBOUND', isCrash: true, note: 'Secondary bounce & dust/tyre scrape (hi-freq spike 2.9).' };
  if (tMs < 444520) return { tag: 'BARRIER CRUSH', isCrash: true, note: 'Deflecting white/red tyre stack; heavy frame smear.' };
  return { tag: 'Dust & Rest', isCrash: false, note: 'Rebounding backward; dust cloud fills visor.' };
}
