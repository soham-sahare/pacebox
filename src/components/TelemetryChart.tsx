import { useEffect, useRef, useState } from 'react';
import type { Lap100msData, LapRecord } from '../types/telemetry';
import { fmtMs, inferInputState, zoneForRelMs } from '../utils/format';
import { Select } from './Select';

interface Props {
  activeLap: LapRecord;
  sessionDate: string;
  trackLengthMeters?: number;
  lapData: Lap100msData | null;
  refData: Lap100msData | null;
  refLapNo: number;
  yaw100ms: number[];
  currentMs: number;
  onSeekMs: (ms: number) => void;
  onChangeRefLap: (lapNo: number) => void;
}

type ZoomWindow = 'full' | '12s' | '5s';

export function TelemetryChart({
  activeLap,
  sessionDate,
  trackLengthMeters = 850,
  lapData,
  refData,
  refLapNo,
  yaw100ms,
  currentMs,
  onSeekMs,
  onChangeRefLap,
}: Props) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [zoom, setZoom] = useState<ZoomWindow>(() => {
    try {
      const z = localStorage.getItem('pacebox_chart_zoom') as ZoomWindow;
      return z === '12s' || z === '5s' ? z : 'full';
    } catch {
      return 'full';
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('pacebox_chart_zoom', zoom);
    } catch {
      // ignore
    }
  }, [zoom]);
  const [dragging, setDragging] = useState(false);

  if (!lapData) {
    return (
      <div className="card" style={{ marginTop: 14 }}>
        <div className="muted" style={{ fontSize: 13 }}>
          Select any timed lap (<strong>L1–L10</strong>) to inspect the synchronized 100 ms waveform &amp; yaw chart.
        </div>
      </div>
    );
  }

  const relMs = Math.max(0, Math.min(lapData.dur_ms, currentMs - lapData.start_ms));
  const halfWin = zoom === '12s' ? 6000 : zoom === '5s' ? 2500 : lapData.dur_ms;
  let winStart = 0;
  let winEnd = lapData.dur_ms;
  if (zoom !== 'full') {
    winStart = Math.max(0, relMs - halfWin);
    winEnd = Math.min(lapData.dur_ms, winStart + halfWin * 2);
    winStart = Math.max(0, winEnd - halfWin * 2);
  }
  const winSpan = Math.max(100, winEnd - winStart);

  const W = 1100;
  const H = 225;
  const pL = 46;
  const pR = 16;
  const pT = 18;
  const plotH = 132;
  const yawTop = pT + plotH + 12;
  const yawH = 38;
  const plotW = W - pL - pR;

  const xOf = (ms: number) => pL + ((ms - winStart) / winSpan) * plotW;
  const yRms = (r: number) => pT + ((0.51 - Math.max(0.24, Math.min(0.51, r))) / (0.51 - 0.24)) * plotH;

  const visPts = lapData.pts.filter((p) => p[0] >= winStart && p[0] <= winEnd);
  const mainPoly = visPts.map((p) => `${xOf(p[0]).toFixed(1)},${yRms(p[1]).toFixed(1)}`).join(' ');

  const refPoly =
    refData && refLapNo !== lapData.lap
      ? refData.pts
          .filter((p) => p[0] >= winStart && p[0] <= winEnd)
          .map((p) => `${xOf(p[0]).toFixed(1)},${yRms(p[1]).toFixed(1)}`)
          .join(' ')
      : '';

  const yMid = yawTop + yawH / 2;
  const yawPts = yaw100ms
    .map((yv, i) => [i * 100, yv] as [number, number])
    .filter(([t]) => t >= winStart && t <= winEnd)
    .map(([t, yv]) => `${xOf(t).toFixed(1)},${(yMid - Math.max(-1, Math.min(1, yv)) * (yawH / 2 - 2)).toFixed(1)}`)
    .join(' ');

  const bands =
    lapData.lap === 9
      ? [[9850, 29500, 'rgba(255,61,87,0.18)', 'T4 CRASH / RECOVERY'] as const]
      : ([
          [7250, 10750, 'rgba(255,61,87,0.09)', 'T4'],
          [16000, 19500, 'rgba(255,179,0,0.09)', 'T7'],
          [24250, 27000, 'rgba(255,179,0,0.09)', 'T9'],
          [31750, 36750, 'rgba(56,189,248,0.08)', 'T11-12'],
          [46250, 48250, 'rgba(0,230,118,0.12)', 'T16'],
        ] as const);

  // Live point lookup
  const idx = Math.max(0, Math.min(lapData.pts.length - 1, Math.round(relMs / 100)));
  const curPt = lapData.pts[idx];
  const prevPt = lapData.pts[Math.max(0, idx - 1)];
  const refPt = refData && idx < refData.pts.length ? refData.pts[idx] : null;
  const dRms = refPt && refLapNo !== lapData.lap ? curPt[1] - refPt[1] : null;
  const [zoneName, zoneCue] = zoneForRelMs(curPt[0], lapData.lap);
  const [stLbl, stCls] = inferInputState(curPt[1], prevPt[1], lapData.lap, curPt[0]);
  const yIdx = Math.min(yaw100ms.length - 1, Math.max(0, Math.round((lapData.lap === 9 && curPt[0] > 29500 ? curPt[0] - 25983 : curPt[0]) / 100)));
  const yv = yaw100ms[yIdx] ?? 0;

  const seekFromClientX = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const xSvg = ((clientX - rect.left) / (rect.width || 1)) * W;
    const ratio = Math.max(0, Math.min(1, (xSvg - pL) / plotW));
    const targetRel = winStart + ratio * winSpan;
    onSeekMs(lapData.start_ms + Math.round(targetRel));
  };

  const ticks: number[] = [];
  const step = zoom === '5s' ? 500 : zoom === '12s' ? 1000 : 5000;
  const firstTick = Math.ceil(winStart / step) * step;
  for (let t = firstTick; t <= winEnd; t += step) ticks.push(t);

  return (
    <div className="card" style={{ marginTop: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
        <div>
          <strong style={{ fontSize: 13.5 }}>
            100 ms Engine/Wind Waveform &amp; Yaw — {activeLap.label} ({activeLap.lapTime})
          </strong>{' '}
          <span className="pill p-info mono" style={{ marginLeft: 4 }}>{sessionDate}</span>
          <span className="muted" style={{ fontSize: 11.5, marginLeft: 8 }}>
            Click or drag anywhere to seek video to exact millisecond
          </span>
        </div>
        <div className="vc-group">
          {(['full', '12s', '5s'] as ZoomWindow[]).map((z) => (
            <button key={z} className={`btn mono ${zoom === z ? 'btn-active' : ''}`} onClick={() => setZoom(z)}>
              {z === 'full' ? 'Full Lap' : `±${z === '12s' ? '6s' : '2.5s'}`}
            </button>
          ))}
          <Select
            value={refLapNo}
            onChange={onChangeRefLap}
            ariaLabel="Compare lap overlay"
            align="right"
            options={[
              { value: 6, label: 'Ref: L6 PB (Personal Best)' },
              { value: 4, label: 'Ref: L4 (51.310s)' },
              { value: 5, label: 'Ref: L5 (51.613s)' },
              { value: 7, label: 'Ref: L7 (52.074s)' },
              { value: 8, label: 'Ref: L8 (51.562s)' },
              { value: 10, label: 'Ref: L10 (52.799s)' },
              { value: 0, label: 'No Overlay' },
            ]}
          />
        </div>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        style={{
          display: 'block',
          background: 'var(--chart-bg)',
          border: '1px solid var(--border)',
          borderRadius: 10,
          cursor: 'crosshair',
          touchAction: 'none',
          userSelect: 'none',
        }}
        onPointerDown={(e) => {
          setDragging(true);
          e.currentTarget.setPointerCapture(e.pointerId);
          seekFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (dragging) seekFromClientX(e.clientX);
        }}
        onPointerUp={() => setDragging(false)}
      >
        {/* Corner bands */}
        {bands.map(([a, b, fill, lbl]) => {
          const ca = Math.max(a, winStart);
          const cb = Math.min(b, winEnd);
          if (cb <= ca) return null;
          const x = xOf(ca);
          const bw = xOf(cb) - x;
          return (
            <g key={lbl}>
              <rect x={x} y={pT} width={bw} height={plotH} fill={fill} />
              {bw > 24 && (
                <text x={x + bw / 2} y={pT + 11} fill="#9eb0ca" fontSize="9" fontWeight="700" textAnchor="middle">
                  {lbl}
                </text>
              )}
            </g>
          );
        })}

        {/* Horizontal grid */}
        {[0.28, 0.34, 0.4, 0.46].map((r) => (
          <g key={r}>
            <line x1={pL} y1={yRms(r)} x2={W - pR} y2={yRms(r)} stroke="var(--grid-line)" strokeWidth="1" />
            <text x={pL - 6} y={yRms(r) + 3} fill="#798ca8" fontSize="9.5" textAnchor="end" fontFamily="ui-monospace, monospace">
              {r.toFixed(2)}
            </text>
          </g>
        ))}

        {/* X ticks */}
        {ticks.map((t) => (
          <text key={t} x={xOf(t)} y={H - 4} fill="#798ca8" fontSize="9.5" textAnchor="middle" fontFamily="ui-monospace, monospace">
            {(t / 1000).toFixed(zoom === '5s' ? 1 : 0)}s
          </text>
        ))}

        {/* Yaw row */}
        <line x1={pL} y1={yMid} x2={W - pR} y2={yMid} stroke="var(--border)" strokeWidth="1" />
        <text x={pL - 6} y={yMid + 3} fill="#798ca8" fontSize="8.5" textAnchor="end">YAW</text>
        {yawPts && <polyline points={yawPts} fill="none" stroke="var(--purple)" strokeWidth="1.4" opacity="0.8" />}

        {/* Ref ghost RMS */}
        {refPoly && <polyline points={refPoly} fill="none" stroke="var(--amber)" strokeWidth="1.4" strokeDasharray="5 3" opacity="0.75" />}

        {/* Active lap RMS */}
        {mainPoly && (
          <polyline
            points={mainPoly}
            fill="none"
            stroke={lapData.lap === 6 ? 'var(--green)' : lapData.lap === 9 ? 'var(--red)' : 'var(--cyan)'}
            strokeWidth="2.1"
          />
        )}

        {/* Live playhead cursor */}
        <line x1={xOf(relMs)} y1={pT} x2={xOf(relMs)} y2={yawTop + yawH} stroke="var(--text)" strokeWidth="1.5" />
        <circle cx={xOf(relMs)} cy={yRms(curPt[1])} r="4.5" fill="var(--text)" stroke="var(--bg)" strokeWidth="1.5" />
      </svg>

      <div className="readout-grid">
        <div className="ro-cell">
          <span className="ro-lbl">Lap Elapsed</span>
          <span className="ro-val mono c-cyan">+{(relMs / 1000).toFixed(3)}s</span>
        </div>
        <div className="ro-cell">
          <span className="ro-lbl">Video Time</span>
          <span className="ro-val mono c-amber">{fmtMs(currentMs)}</span>
        </div>
        <div className="ro-cell">
          <span className="ro-lbl">Corner / Zone</span>
          <span className="ro-val">{zoneName}</span>
        </div>
        <div className="ro-cell">
          <span className="ro-lbl">RMS (Root Mean Square) · Δ (Delta)</span>
          <span className="ro-val mono">
            {curPt[1].toFixed(3)}{' '}
            {dRms !== null && (
              <span className={dRms >= 0.015 ? 'c-green' : dRms <= -0.015 ? 'c-red' : 'muted'} style={{ fontSize: 11 }}>
                ({dRms >= 0 ? '+' : ''}{dRms.toFixed(3)})
              </span>
            )}
          </span>
        </div>
        <div className="ro-cell">
          <span className="ro-lbl">Exhaust Freq (Hz — Hertz)</span>
          <span className="ro-val mono">{curPt[2].toFixed(0)} Hz</span>
        </div>
        <div className="ro-cell">
          <span className="ro-lbl">Yaw (R = Right / L = Left)</span>
          <span className="ro-val mono">
            {yv > 0.15 ? 'R ' : yv < -0.15 ? 'L ' : '| '}{yv >= 0 ? '+' : ''}{yv.toFixed(2)}
          </span>
        </div>
        <div className="ro-cell">
          <span className="ro-lbl">State (WOT = Wide Open Throttle)</span>
          <span className={`pill ${stCls}`}>{stLbl}</span>
        </div>
        <div className="ro-cell" title="Average lap speed from RaceFacer lap time and selected track length (km/h = Kilometers Per Hour)">
          <span className="ro-lbl">Lap Avg Speed ({trackLengthMeters} m)</span>
          <span className="ro-val mono">
            {((trackLengthMeters / (activeLap.durMs / 1000)) * 3.6).toFixed(2)} km/h
          </span>
        </div>
      </div>
      <div className="muted" style={{ fontSize: 11.5, marginTop: 7 }}>
        <strong style={{ color: 'var(--text)' }}>Cue:</strong> {zoneCue}{' '}
        <span style={{ opacity: 0.8 }}>
          | ms (Milliseconds) &middot; T (Turn) &middot; S/F (Start/Finish)
        </span>
      </div>
    </div>
  );
}
