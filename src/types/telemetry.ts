export interface ClipRange {
  label: string;
  startMs: number;
  endMs: number;
}

export interface PodiumEntry {
  pos: number;
  name: string;
  laps: number;
  time: string;
  timeMs: number;
  gap: string;
}

export interface CarouselSlide {
  src: string;
  timeStr: string;
  videoMs?: number;
  tag: string;
  isCrash?: boolean;
  caption: string;
}

export interface LapRecord {
  id: string;
  lapNumber: number;
  label: string;
  title: string;
  badge: string;
  lapTime: string;
  delta: string;
  videoWindow: string;
  startMs: number;
  endMs: number;
  durMs: number;
  sectors: number[];
  tags: string[];
  summary: string;
  good: string;
  wrong: string;
  slides: CarouselSlide[];
}

export interface CornerRacingLine {
  shape: 'sweeper' | 'hairpin' | 'chicane' | 'launch';
  trackWidthKw: number;
  /** Lateral distance in Kart Widths (0 = inner/left edge, 5 = outer/right edge) at [entry, brake/turnIn, apex, exit] */
  opt: [number, number, number, number];
  /** Actual observed lateral distance (KW) at [entry, brake/turnIn, apex, exit] */
  act: [number, number, number, number];
  actualLabel: string;
  dustOutside?: boolean;
  apexGapLabel: string;
  entryPos: string;
  brakePos: string;
  apexPos: string;
  exitPos: string;
}

export interface CornerInfo {
  id: string;
  name: string;
  dir: string;
  type: string;
  impact: 'high' | 'medium' | 'low';
  l6StartMs: number;
  l6EndMs: number;
  cx: number;
  cy: number;
  entry: string;
  brake: string;
  apex: string;
  steer: string;
  exit: string;
  didBest?: string;
  needsUpdate?: string;
  image?: string;
  /** Individual photos when a corner entry groups two numbered turns (e.g. T5 & T6, T11 & T12) */
  extraImages?: { label: string; src: string; videoMs: number }[];
  racingLine?: CornerRacingLine;
}

export interface MistakeItem {
  rank: number;
  title: string;
  corner: string;
  cost: string;
  pct: number;
  color: 'red' | 'amber' | 'cyan';
  seekMs: number;
  desc: string;
  image?: string;
}

export interface ActionItem {
  id: string;
  tag: string;
  gain: string;
  title: string;
  seekMs: number;
  detail: string;
  image?: string;
}

export interface CornerMsStat {
  lift_ms: number;
  min_ms: number;
  min_rms: number;
  pickup_ms: number;
  off_dur_ms: number;
  mean_rms: number;
}

export interface Lap100msData {
  lap: number;
  start_ms: number;
  dur_ms: number;
  /** [rel_ms, rms, dom_hz, hi_energy] */
  pts: [number, number, number, number][];
}

/** [video_ms, frame_diff, luma, rms20, hi_energy, dom_hz] */
export type MicroFrame60 = [number, number, number, number, number, number];

export interface SessionData {
  id: string;
  title: string;
  track: string;
  category: string;
  /** Official track length in meters (editable in UI if venue lists multiple configs) */
  trackLengthMeters?: number;
  /** True only if source video/file embeds real GPS speed telemetry */
  gpsAvailable?: boolean;
  driver: string;
  /** Sortable ISO 8601 timestamp, e.g. "2026-12-19T19:14:00+05:30" */
  dateIso: string;
  /** Human-readable date, e.g. "19 Dec 2026" */
  dateDisplay: string;
  /** Session clock time, e.g. "19:14 h" */
  timeDisplay: string;
  date: string;
  position: string;
  bestLapMs: number;
  bestLapStr: string;
  totalLaps: number;
  videoSrc: string;
  videoSourceName: string;
  videoDurationMs: number;
  fps: number;
  t0Ms: number;
  podium: PodiumEntry[];
  stats: {
    cleanAvgL4L8: number;
    cleanStdevL4L8: number;
    sub52Avg: number;
    sub52Stdev: number;
    optimalSectorSum: number;
    optimalSectors: number[];
    optimalSectorOwners: string[];
    targetCeiling: string;
    l9LossMs: number;
  };
  proofs: CarouselSlide[];
  comparisons: CarouselSlide[];
  laps: LapRecord[];
  corners: CornerInfo[];
  mistakes: MistakeItem[];
  actionPlan: ActionItem[];
  cornerMs: Record<string, Record<string, CornerMsStat>>;
  laps100ms: Record<string, Lap100msData>;
  l6Yaw100ms: number[];
  l9Micro60fps: MicroFrame60[];
}
