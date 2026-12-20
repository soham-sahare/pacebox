import { useEffect, useState } from 'react';
import { Check, PlayCircle } from 'lucide-react';
import type { ClipRange, SessionData } from '../types/telemetry';
import { fmtLap } from '../utils/format';
import { Select } from './Select';
import { TurnPhotoOverlay } from './TurnPhotoOverlay';

interface Props {
  session: SessionData;
  trackLen: number;
  onChangeTrackLen: (len: number) => void;
  onJumpVideo: (videoMs: number, clip?: ClipRange) => void;
}

export function OverviewAndPlan({ session, trackLen, onChangeTrackLen, onJumpVideo }: Props) {
  const storageKey = `kartdrome_plan_${session.id}`;
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || '{}');
    } catch {
      return {};
    }
  });

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(checked));
  }, [checked, storageKey]);

  const timedLaps = session.laps.filter((l) => l.lapNumber >= 1 && l.lapNumber <= 10);
  const l6 = session.laps.find((l) => l.lapNumber === 6)!;
  const speedOf = (durSec: number) => (trackLen / durSec) * 3.6;
  const pbSpeed = speedOf(l6.durMs / 1000);
  const totalTimedSec = timedLaps.reduce((a, l) => a + l.durMs / 1000, 0);
  const noL9Laps = timedLaps.filter((l) => l.lapNumber !== 9);
  const l4to8Laps = timedLaps.filter((l) => l.lapNumber >= 4 && l.lapNumber <= 8);
  const sub52Laps = timedLaps.filter((l) => [4, 5, 6, 8].includes(l.lapNumber));
  const avgAllSpeed = ((trackLen * timedLaps.length) / totalTimedSec) * 3.6;
  const avgExclL9Speed = ((trackLen * noL9Laps.length) / noL9Laps.reduce((a, l) => a + l.durMs / 1000, 0)) * 3.6;
  const avgL4L8Speed = ((trackLen * l4to8Laps.length) / l4to8Laps.reduce((a, l) => a + l.durMs / 1000, 0)) * 3.6;
  const avgSub52Speed = ((trackLen * sub52Laps.length) / sub52Laps.reduce((a, l) => a + l.durMs / 1000, 0)) * 3.6;
  const optSpeed = speedOf(session.stats.optimalSectorSum);
  const pbSec = l6.durMs / 1000;
  const optSec = session.stats.optimalSectorSum;
  const flyingLaps = timedLaps.filter((l) => l.lapNumber >= 4);
  const warmupLaps = timedLaps.filter((l) => l.lapNumber < 4);
  const warmupSec = warmupLaps.reduce((a, l) => a + l.durMs / 1000, 0);
  const l9 = timedLaps.find((l) => l.lapNumber === 9);
  const l9SavedVsPb = l9 ? Math.max(0, l9.durMs / 1000 - pbSec) : 0;
  const l9SavedVsClean = l9 ? Math.max(0, l9.durMs / 1000 - session.stats.cleanAvgL4L8) : 0;
  const totalNoL9Clean = totalTimedSec - l9SavedVsClean;
  const totalNoL9Pb = totalTimedSec - l9SavedVsPb;
  const flyingLostVsPb = flyingLaps.reduce((a, l) => a + Math.max(0, l.durMs / 1000 - pbSec), 0);
  const totalFlyingAtPb = totalTimedSec - flyingLostVsPb;
  const flyingLostVsOpt = flyingLaps.reduce((a, l) => a + Math.max(0, l.durMs / 1000 - optSec), 0);
  const totalFlyingAtOpt = totalTimedSec - flyingLostVsOpt;
  const ceilParts = session.stats.targetCeiling.match(/\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  const ceilLo = ceilParts.length >= 1 ? Math.min(...ceilParts) : null;
  const ceilHi = ceilParts.length >= 2 ? Math.max(...ceilParts) : ceilLo;
  const pbToOptBridge = [0, 1, 2]
    .map((i) => ({
      sector: `S${i + 1}`,
      owner: session.stats.optimalSectorOwners[i],
      gain: l6.sectors[i] - session.stats.optimalSectors[i],
    }))
    .filter((x) => x.gain >= 0.005);
  const bestS = [0, 1, 2].map((i) =>
    Math.min(...timedLaps.filter((l) => l.lapNumber >= 4 && l.lapNumber !== 9).map((l) => l.sectors[i]))
  );
  const sectorDefs = [
    {
      idx: 0,
      id: 'S1',
      name: 'Sector 1 · S/F → T4',
      sub: 'Opening sweepers & T4 fast left',
      cornerIds: ['T1', 'T2', 'T3', 'T4'],
    },
    {
      idx: 1,
      id: 'S2',
      name: 'Sector 2 · T4 → T12',
      sub: 'Chicanes & hairpins (T5–T6, T7, T9, T11–T12)',
      cornerIds: ['T5-T6', 'T7', 'T8', 'T9', 'T10', 'T11-T12'],
    },
    {
      idx: 2,
      id: 'S3',
      name: 'Sector 3 · T12 → S/F',
      sub: 'Exit flow & final T16 launch',
      cornerIds: ['T13', 'T14', 'T15', 'T16'],
    },
  ];

  // Progression SVG chart
  const W = 680;
  const H = 240;
  const pL = 46;
  const pR = 22;
  const pT = 20;
  const pB = 32;
  const xOf = (i: number) => pL + (i / (timedLaps.length - 1)) * (W - pL - pR);
  const yOf = (sec: number) => pT + ((58.5 - Math.max(50, Math.min(58.5, sec))) / 8.5) * (H - pT - pB);
  const poly = timedLaps.map((l, i) => `${xOf(i).toFixed(1)},${yOf(l.durMs / 1000).toFixed(1)}`).join(' ');

  const doneCount = session.actionPlan.filter((a) => checked[a.id]).length;
  const [secView, setSecView] = useState<'photo' | 'line'>('photo');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="kpi-row">
        <div className="kpi"><div className="kl">Session Date</div><div className="kv mono c-cyan" style={{ fontSize: 17 }}>{session.dateDisplay}</div><div className="ks">{session.timeDisplay} &middot; {session.track}</div></div>
        <div className="kpi k-green"><div className="kl">PB (Personal Best · L6)</div><div className="kv mono c-green">{session.bestLapStr}</div><div className="ks">{session.position} &middot; {session.totalLaps} Laps</div></div>
        <div className="kpi"><div className="kl">Gap to P2 / P3 (Position 2/3)</div><div className="kv mono">-0.372s</div><div className="ks">Subodh 51.485 &middot; Ayush 51.611</div></div>
        <div className="kpi"><div className="kl">L4–L8 Avg / σ (Std. Deviation)</div><div className="kv mono">{session.stats.cleanAvgL4L8.toFixed(3)}s</div><div className="ks">σ = {session.stats.cleanStdevL4L8.toFixed(3)}s (sub-52: 51.400s)</div></div>
        <div className="kpi k-amber"><div className="kl">Opt (Optimal 3-Sector Sum)</div><div className="kv mono c-amber">00:{session.stats.optimalSectorSum.toFixed(2)}</div><div className="ks">Best S1–S3 (Sector 1–3) from L4–L10</div></div>
        <div className="kpi"><div className="kl">Target Ceiling</div><div className="kv mono c-cyan">{session.stats.targetCeiling}</div><div className="ks">Fixing T16, T7, T9 &amp; T11–T12</div></div>
        <div className="kpi k-red"><div className="kl">Lap 9 Incident Loss</div><div className="kv mono c-red">+{(session.stats.l9LossMs / 1000).toFixed(3)}s</div><div className="ks">T4 barrier @ 07:24.289</div></div>
      </div>

      <div className="two-col">
        <div className="card">
          <strong style={{ fontSize: 14.5 }}>Lap-Time Progression (click node to watch lap)</strong>
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block', marginTop: 10 }}>
            <rect x={xOf(3)} y={pT} width={xOf(7) - xOf(3)} height={H - pT - pB} fill="rgba(0,230,118,0.06)" />
            {[51, 52, 53, 54, 55, 56, 57, 58].map((s) => (
              <g key={s}>
                <line x1={pL} y1={yOf(s)} x2={W - pR} y2={yOf(s)} stroke="var(--grid-line)" strokeWidth="1" />
                <text x={pL - 6} y={yOf(s) + 3} fill="#7d90ac" fontSize="9.5" textAnchor="end" fontFamily="ui-monospace, monospace">{s}s</text>
              </g>
            ))}
            <line x1={pL} y1={yOf(51.113)} x2={W - pR} y2={yOf(51.113)} stroke="#00e676" strokeDasharray="4 4" strokeWidth="1.2" opacity="0.7" />
            <line x1={pL} y1={yOf(51.485)} x2={W - pR} y2={yOf(51.485)} stroke="#38bdf8" strokeDasharray="4 4" strokeWidth="1.2" opacity="0.7" />
            <polyline points={poly} fill="none" stroke="#38bdf8" strokeWidth="2.4" />
            {timedLaps.map((l, i) => {
              const cx = xOf(i);
              const cy = yOf(l.durMs / 1000);
              const col = l.lapNumber === 6 ? '#00e676' : l.lapNumber === 9 ? '#ff3d57' : '#38bdf8';
              return (
                <g key={l.id} style={{ cursor: 'pointer' }} onClick={() => onJumpVideo(l.startMs)}>
                  <circle cx={cx} cy={cy} r={l.lapNumber === 6 ? 6.5 : 5} fill={col} stroke="#070a0f" strokeWidth="2" />
                  <text x={cx} y={l.lapNumber === 9 ? cy + 15 : cy - 9} fill={col} fontSize="9" fontWeight="700" textAnchor="middle" fontFamily="ui-monospace, monospace">
                    {l.lapNumber === 9 ? '77.1s' : (l.durMs / 1000).toFixed(2)}
                  </text>
                  <text x={cx} y={H - 8} fill="#9fb0c8" fontSize="10.5" fontWeight="700" textAnchor="middle" fontFamily="ui-monospace, monospace">L{l.lapNumber}</text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="card">
          <strong style={{ fontSize: 14.5 }}>RaceFacer Podium &amp; Clean-Air Note</strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
            {session.podium.map((p) => (
              <div
                key={p.pos}
                style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '10px 12px', borderRadius: 10, border: `1px solid ${p.pos === 1 ? 'rgba(0,230,118,0.5)' : 'var(--border)'}`,
                  background: p.pos === 1 ? 'rgba(0,230,118,0.06)' : 'var(--surface-2)',
                }}
              >
                <div>
                  <strong>P{p.pos} &middot; {p.name}</strong>
                  <div className="muted" style={{ fontSize: 11.5 }}>{p.laps} Laps &middot; Pro Karts</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className={`mono ${p.pos === 1 ? 'c-green' : ''}`} style={{ fontWeight: 800 }}>{p.time}</div>
                  <div className="mono muted" style={{ fontSize: 11 }}>{p.gap}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="callout co-green" style={{ marginTop: 12 }}>
            <strong>Zero Traffic All Session:</strong> Every timed lap ran in pure clean air — and your 4 sub-52 laps averaged <strong>51.400s</strong> (quicker than P2&rsquo;s best!).
          </div>
        </div>
      </div>

      {/* Speed Summary Card (exact avg speeds from track length + honest estimated peak/hairpin ranges) */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <div>
            <strong style={{ fontSize: 14.5 }}>Speed Breakdown (km/h — Kilometers Per Hour)</strong>
            <div className="muted" style={{ fontSize: 11.5 }}>
              {session.gpsAvailable
                ? 'Measured directly from embedded GPS (Global Positioning System).'
                : 'No GPS (Global Positioning System) in DJI MP4 (only djmd gyro/exposure metadata — no GPS/gpx/CAMM track). Averages are exact from RaceFacer lap time / track length; top & hairpin speeds are estimates.'}
            </div>
          </div>
          <Select
            value={trackLen}
            onChange={onChangeTrackLen}
            ariaLabel="Track length in meters"
            align="right"
            options={[
              { value: 650, label: 'Track: 650 m (older ref)' },
              { value: 750, label: 'Track: 750 m' },
              { value: 850, label: 'Track: 850 m (listed)' },
              { value: 950, label: 'Track: 950 m (long)' },
            ]}
          />
        </div>

        <div className="kpi-row" style={{ marginBottom: 0 }}>
          <div className="kpi">
            <div className="kl">Est. (Estimated) Top Speed</div>
            <div className="kv mono c-amber">{(pbSpeed * 1.28).toFixed(1)}–{(pbSpeed * 1.38).toFixed(1)}</div>
            <div className="ks">km/h &middot; 1.28×–1.38× PB avg</div>
          </div>
          <div className="kpi">
            <div className="kl">PB (Personal Best) Avg · L6</div>
            <div className="kv mono c-green">{pbSpeed.toFixed(2)}</div>
            <div className="ks">km/h &middot; {l6.lapTime}</div>
          </div>
          <div className="kpi">
            <div className="kl">Clean Avg (L4–L8)</div>
            <div className="kv mono">{avgL4L8Speed.toFixed(2)}</div>
            <div className="ks">km/h &middot; Sub-52: {avgSub52Speed.toFixed(2)}</div>
          </div>
          <div className="kpi">
            <div className="kl">Session Avg (L1–L10)</div>
            <div className="kv mono">{avgAllSpeed.toFixed(2)}</div>
            <div className="ks">km/h &middot; Excl. L9: {avgExclL9Speed.toFixed(2)}</div>
          </div>
          <div className="kpi">
            <div className="kl">Est. Hairpin Min (T7/T9)</div>
            <div className="kv mono">{(pbSpeed * 0.45).toFixed(1)}–{(pbSpeed * 0.55).toFixed(1)}</div>
            <div className="ks">km/h &middot; 0.45×–0.55× PB avg</div>
          </div>
          <div className="kpi">
            <div className="kl">Distance &amp; Opt (Optimal) Avg</div>
            <div className="kv mono c-cyan">{optSpeed.toFixed(2)}</div>
            <div className="ks">km/h @ {session.stats.optimalSectorSum.toFixed(2)}s &middot; {((trackLen * timedLaps.length) / 1000).toFixed(2)} km</div>
          </div>
        </div>

        <div className="muted" style={{ fontSize: 11.5, marginTop: 10 }}>
          Podium avg comparison at <strong>{trackLen} m</strong>: P1 Soham <strong className="mono c-green">{pbSpeed.toFixed(2)} km/h</strong> &middot;{' '}
          P2 Subodh <strong className="mono">{speedOf(session.podium[1].timeMs / 1000).toFixed(2)} km/h</strong> &middot;{' '}
          P3 Ayush <strong className="mono">{speedOf(session.podium[2].timeMs / 1000).toFixed(2)} km/h</strong>.
        </div>

        {/* All Track-Length Presets Comparison (click any row to switch active length across all tabs) */}
        <div className="tbl-scroll" style={{ maxHeight: 'none', marginTop: 10 }}>
          <table className="data-tbl">
            <thead>
              <tr>
                <th>Track Length Preset</th>
                <th>Est. Top (1.28–1.38×)</th>
                <th>Hairpin Min (0.45–0.55×)</th>
                <th>PB Avg (L6)</th>
                <th>Clean (L4–L8)</th>
                <th>Excl. L9</th>
                <th>All L1–L10</th>
                <th>Opt Avg</th>
                <th>Distance</th>
              </tr>
            </thead>
            <tbody>
              {[650, 750, 850, 950].map((len) => {
                const sp = (sec: number) => (len / sec) * 3.6;
                const lPb = sp(pbSec);
                const lClean = ((len * l4to8Laps.length) / l4to8Laps.reduce((a, l) => a + l.durMs / 1000, 0)) * 3.6;
                const lNo9 = ((len * noL9Laps.length) / noL9Laps.reduce((a, l) => a + l.durMs / 1000, 0)) * 3.6;
                const lAll = ((len * timedLaps.length) / totalTimedSec) * 3.6;
                const lOpt = sp(optSec);
                const isSel = len === trackLen;
                return (
                  <tr
                    key={len}
                    className={isSel ? 'row-pb' : ''}
                    onClick={() => onChangeTrackLen(len)}
                    title={`Click to use ${len} m across all tabs`}
                  >
                    <td className="mono">
                      <strong>{len} m</strong>{' '}
                      {len === 850 && <span className="muted">(listed)</span>}
                      {len === 650 && <span className="muted">(older ref)</span>}
                      {isSel && <span className="pill p-pb" style={{ marginLeft: 4 }}>ACTIVE</span>}
                    </td>
                    <td className="mono c-amber">{(lPb * 1.28).toFixed(1)}–{(lPb * 1.38).toFixed(1)}</td>
                    <td className="mono">{(lPb * 0.45).toFixed(1)}–{(lPb * 0.55).toFixed(1)}</td>
                    <td className="mono c-green">{lPb.toFixed(2)}</td>
                    <td className="mono">{lClean.toFixed(2)}</td>
                    <td className="mono">{lNo9.toFixed(2)}</td>
                    <td className="mono">{lAll.toFixed(2)}</td>
                    <td className="mono c-cyan">{lOpt.toFixed(2)}</td>
                    <td className="mono muted">{((len * timedLaps.length) / 1000).toFixed(2)} km</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="muted" style={{ fontSize: 11.5, marginTop: 8 }}>
          <strong>Track-length nuance:</strong> Pune Kartdrome is listed at <strong>850 m</strong>, while older references cite <strong>650 m</strong>.
          At 650 m, est. top speed (<strong>58.6–63.2 km/h</strong>) matches typical Pro Kart rental specs (<strong>55–65 km/h</strong>) more closely than 850 m (<strong>76.6–82.6 km/h</strong>). Click any row above to switch all tabs live.
        </div>
      </div>

      {/* Achievable Time Card (if time not lost) */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          <div>
            <strong style={{ fontSize: 14.5 }}>Achievable Time (If Time Not Lost)</strong>
            <div className="muted" style={{ fontSize: 11.5 }}>
              Built from verified S1–S3 (Sector 1–3) bests, L4–L10 flying-lap deltas vs. PB (Personal Best), and ranked corner mistakes.
            </div>
          </div>
          <span className="pill p-info mono">PB {l6.lapTime} &rarr; Opt {fmtLap(optSec)}</span>
        </div>

        <div className="kpi-row">
          <div className="kpi">
            <div className="kl">Proven Achievable (Opt Sum)</div>
            <div className="kv mono c-purple">{fmtLap(optSec)}</div>
            <div className="ks">&minus;{(pbSec - optSec).toFixed(3)}s vs PB &middot; {optSpeed.toFixed(2)} km/h</div>
          </div>
          <div className="kpi">
            <div className="kl">Target Ceiling (Zero Mistakes)</div>
            <div className="kv mono c-green">{session.stats.targetCeiling}</div>
            <div className="ks">
              {ceilLo && ceilHi
                ? `${speedOf(ceilHi).toFixed(2)}–${speedOf(ceilLo).toFixed(2)} km/h @ ${trackLen} m`
                : 'Theoretical clean-execution pace'}
            </div>
          </div>
          <div className="kpi">
            <div className="kl">10-Lap Actual Total</div>
            <div className="kv mono">{fmtLap(totalTimedSec)}</div>
            <div className="ks">Avg {(totalTimedSec / timedLaps.length).toFixed(3)}s / lap</div>
          </div>
          {l9 && (
            <div className="kpi">
              <div className="kl">Without L9 Crash (L9 = PB)</div>
              <div className="kv mono c-amber">{fmtLap(totalNoL9Pb)}</div>
              <div className="ks">&minus;{l9SavedVsPb.toFixed(3)}s saved &middot; Avg {(totalNoL9Pb / timedLaps.length).toFixed(3)}s</div>
            </div>
          )}
          <div className="kpi">
            <div className="kl">Clean L4–L10 @ PB Pace</div>
            <div className="kv mono">{fmtLap(totalFlyingAtPb)}</div>
            <div className="ks">&minus;{flyingLostVsPb.toFixed(3)}s saved &middot; Avg {(totalFlyingAtPb / timedLaps.length).toFixed(3)}s</div>
          </div>
          <div className="kpi">
            <div className="kl">Clean L4–L10 @ Opt Pace</div>
            <div className="kv mono c-cyan">{fmtLap(totalFlyingAtOpt)}</div>
            <div className="ks">&minus;{flyingLostVsOpt.toFixed(3)}s saved &middot; Avg {(totalFlyingAtOpt / timedLaps.length).toFixed(3)}s</div>
          </div>
        </div>

        <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
          Achievable Full-Session Time (10 Timed Laps, L1–L10) &amp; Single-Lap Targets
        </div>
        <div className="tbl-scroll" style={{ maxHeight: 'none' }}>
          <table className="data-tbl">
            <thead>
              <tr>
                <th>Scenario</th>
                <th>Achievable Time</th>
                <th>Time Saved</th>
                <th>Avg km/h ({trackLen} m)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Actual Session (L1–L10)</strong></td>
                <td className="mono">{fmtLap(totalTimedSec)}<span className="sub-d">avg {(totalTimedSec / timedLaps.length).toFixed(3)}s/lap</span></td>
                <td className="mono muted">BASE</td>
                <td className="mono">{avgAllSpeed.toFixed(2)}</td>
              </tr>
              {l9 && (
                <tr>
                  <td><strong>No L9 Crash</strong> (L9 = L4–L8 clean avg {session.stats.cleanAvgL4L8.toFixed(3)}s)</td>
                  <td className="mono">{fmtLap(totalNoL9Clean)}<span className="sub-d">avg {(totalNoL9Clean / timedLaps.length).toFixed(3)}s/lap</span></td>
                  <td className="mono c-green">&minus;{l9SavedVsClean.toFixed(3)}s</td>
                  <td className="mono">{((trackLen * timedLaps.length) / totalNoL9Clean * 3.6).toFixed(2)}</td>
                </tr>
              )}
              {l9 && (
                <tr>
                  <td><strong>No L9 Crash</strong> (L9 = L6 PB {pbSec.toFixed(3)}s)</td>
                  <td className="mono">{fmtLap(totalNoL9Pb)}<span className="sub-d">avg {(totalNoL9Pb / timedLaps.length).toFixed(3)}s/lap</span></td>
                  <td className="mono c-green">&minus;{l9SavedVsPb.toFixed(3)}s</td>
                  <td className="mono">{((trackLen * timedLaps.length) / totalNoL9Pb * 3.6).toFixed(2)}</td>
                </tr>
              )}
              <tr>
                <td><strong>All Flying Laps (L4–L10) @ L6 PB</strong> (no L7/L9/L10 spikes)</td>
                <td className="mono">{fmtLap(totalFlyingAtPb)}<span className="sub-d">avg {(totalFlyingAtPb / timedLaps.length).toFixed(3)}s/lap</span></td>
                <td className="mono c-green">&minus;{flyingLostVsPb.toFixed(3)}s</td>
                <td className="mono">{((trackLen * timedLaps.length) / totalFlyingAtPb * 3.6).toFixed(2)}</td>
              </tr>
              <tr>
                <td><strong>All Flying Laps (L4–L10) @ Opt</strong> ({fmtLap(optSec)}, keeps L1–L3 warm-up)</td>
                <td className="mono">{fmtLap(totalFlyingAtOpt)}<span className="sub-d">avg {(totalFlyingAtOpt / timedLaps.length).toFixed(3)}s/lap</span></td>
                <td className="mono c-green">&minus;{flyingLostVsOpt.toFixed(3)}s</td>
                <td className="mono">{((trackLen * timedLaps.length) / totalFlyingAtOpt * 3.6).toFixed(2)}</td>
              </tr>
              <tr className="row-pb">
                <td><strong>Single-Lap Proven Best (Opt Sector Sum)</strong></td>
                <td className="mono c-purple">{fmtLap(optSec)}<span className="sub-d">single lap</span></td>
                <td className="mono c-green">&minus;{(pbSec - optSec).toFixed(3)}s vs PB</td>
                <td className="mono c-purple">{optSpeed.toFixed(2)}</td>
              </tr>
              {ceilLo && ceilHi && (
                <tr>
                  <td><strong>Single-Lap Clean Ceiling</strong> (zero remaining corner errors)</td>
                  <td className="mono c-green">{session.stats.targetCeiling}<span className="sub-d">single lap</span></td>
                  <td className="mono c-green">&minus;{(pbSec - ceilHi).toFixed(2)} to &minus;{(pbSec - ceilLo).toFixed(2)}s vs PB</td>
                  <td className="mono c-green">{speedOf(ceilHi).toFixed(2)}–{speedOf(ceilLo).toFixed(2)}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {pbToOptBridge.length > 0 && (
          <div className="muted" style={{ fontSize: 11.5, marginTop: 10, display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div>
              <strong>Per-lap flying loss vs. PB ({l6.lapTime}, L4–L10):</strong>{' '}
              {flyingLaps.map((l, i) => (
                <span key={l.id}>
                  {i > 0 ? ' · ' : ''}
                  {l.label} <strong className={`mono ${l.lapNumber === 9 ? 'c-red' : ''}`}>+{Math.max(0, l.durMs / 1000 - pbSec).toFixed(3)}s</strong>
                </span>
              ))}{' '}
              = <strong className="mono">&minus;{flyingLostVsPb.toFixed(3)}s</strong> total lost (L1–L3 cold-tyre warm-up kept: <span className="mono">{warmupSec.toFixed(3)}s</span>, avg <span className="mono">{(warmupSec / Math.max(1, warmupLaps.length)).toFixed(3)}s</span>/lap).
            </div>
            <div>
              <strong>Where the &minus;{(pbSec - optSec).toFixed(3)}s PB &rarr; Opt gain sits:</strong>{' '}
              {pbToOptBridge.map((b, i) => (
                <span key={b.sector}>
                  {i > 0 ? ' + ' : ''}
                  {b.sector} <strong className="mono">&minus;{b.gain.toFixed(2)}s</strong> ({b.owner})
                </span>
              ))}
              . Note: ranked mistakes #1/#2 (T16/T7) already match L6 PB; clean ceiling combines fixing the remaining gaps on L6 itself (T4, T9, T11–T12, T8/T15 mini-coast).
            </div>
          </div>
        )}
      </div>

      {/* Visual 3-Sector Overview (S1, S2, S3) with real corner/turn/chicane photos */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          <div>
            <strong style={{ fontSize: 14.5 }}>3 Sectors — All 16 Turns &amp; Chicanes (S1–S3)</strong>
            <div className="muted" style={{ fontSize: 11.5 }}>
              Every single turn (T1–T16) with racing lines drawn directly on the real onboard photos. Tap any photo to play that clip.
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm ${secView === 'photo' ? 'btn-active' : ''}`}
              onClick={() => setSecView('photo')}
            >
              Lines on Photos
            </button>
            <button
              type="button"
              className={`btn btn-sm ${secView === 'line' ? 'btn-active' : ''}`}
              onClick={() => setSecView('line')}
            >
              Clean Photos
            </button>
            <span className="pill p-info mono">Opt 00:{session.stats.optimalSectorSum.toFixed(2)}</span>
          </div>
        </div>

        <div className="sec-card-grid">
          {sectorDefs.map((sec) => {
            const pbVal = l6.sectors[sec.idx];
            const bestVal = session.stats.optimalSectors[sec.idx];
            const owner = session.stats.optimalSectorOwners[sec.idx];
            const corners = sec.cornerIds
              .map((id) => session.corners.find((c) => c.id === id))
              .filter((c): c is NonNullable<typeof c> => !!c);
            return (
              <div key={sec.id} className="sec-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <strong style={{ fontSize: 13.5 }}>{sec.name}</strong>
                    <div className="muted" style={{ fontSize: 11 }}>{sec.sub}</div>
                  </div>
                  <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <div className="mono c-green" style={{ fontSize: 14, fontWeight: 700 }}>{bestVal.toFixed(2)}s</div>
                    <div className="mono muted" style={{ fontSize: 10 }}>Best ({owner}) · PB {pbVal.toFixed(2)}s</div>
                  </div>
                </div>
                <div className="sec-thumb-grid">
                  {corners.map((c) => {
                    const showOverlay = secView === 'photo';
                    const entries =
                      c.extraImages && c.extraImages.length > 0
                        ? c.extraImages.map((ei) => ({ id: ei.label, src: ei.src, ms: ei.videoMs, endMs: ei.videoMs + 2000 }))
                        : [{ id: c.id, src: c.image ?? '', ms: l6.startMs + c.l6StartMs, endMs: Math.min(l6.endMs, l6.startMs + c.l6EndMs + 1000) }];
                    return entries.map((e) => (
                      <div key={e.id} style={{ position: 'relative' }}>
                        <TurnPhotoOverlay
                          turnId={e.id}
                          compact
                          defaultLines={showOverlay}
                          showControls={false}
                          onPlay={() =>
                            onJumpVideo(e.ms, {
                              label: `L6 ${e.id}`,
                              startMs: Math.max(l6.startMs, e.ms - 1200),
                              endMs: e.endMs,
                            })
                          }
                        />
                      </div>
                    ));
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Verified S1-S3 Heatmap */}
      <div className="card">
        <strong style={{ fontSize: 14.5 }}>3-Sector Times &amp; Speeds (S1–S3, click row to watch lap)</strong>{' '}
        <span className="pill p-info mono" style={{ marginLeft: 8 }}>{session.dateDisplay} &middot; {session.timeDisplay}</span>
        <div className="tbl-scroll" style={{ marginTop: 10, maxHeight: 'none' }}>
          <table className="data-tbl">
            <thead>
              <tr>
                <th>Lap</th><th>RaceFacer</th><th>Avg km/h ({trackLen} m)</th><th>Video Window</th>
                <th>S1 (Sector 1: S/F→T4)</th><th>S2 (Sector 2: T4→T12)</th><th>S3 (Sector 3: T12→S/F)</th>
              </tr>
            </thead>
            <tbody>
              {timedLaps.map((l) => {
                const lv = speedOf(l.durMs / 1000);
                const dv = lv - pbSpeed;
                return (
                <tr key={l.id} className={l.lapNumber === 6 ? 'row-pb' : l.lapNumber === 9 ? 'row-crash' : ''} onClick={() => onJumpVideo(l.startMs)}>
                  <td><strong>{l.label}</strong> {l.lapNumber === 6 && <span className="pill p-pb">PB</span>} {l.lapNumber === 9 && <span className="pill p-crash">CRASH</span>}</td>
                  <td className="mono">{fmtLap(l.durMs / 1000)}<span className="sub-d">{l.delta}</span></td>
                  <td className={`mono ${l.lapNumber === 6 ? 'c-green' : l.lapNumber === 9 ? 'c-red' : ''}`}>
                    {lv.toFixed(2)}<span className="sub-d">{l.lapNumber === 6 ? 'BASE' : `${dv >= 0 ? '+' : ''}${dv.toFixed(2)}`}</span>
                  </td>
                  <td className="mono muted">{l.videoWindow}</td>
                  {l.sectors.map((val, i) => {
                    const d = val - l6.sectors[i];
                    const isBest = l.lapNumber >= 4 && l.lapNumber !== 9 && Math.abs(val - bestS[i]) < 0.005;
                    const cls = isBest ? 'cell-best' : l.lapNumber === 9 && i === 0 ? 'cell-crash' : d >= 0.4 && l.lapNumber >= 4 ? 'cell-slow' : '';
                    return (
                      <td key={i} className={`mono ${cls}`}>
                        {val.toFixed(2)}<span className="sub-d">{l.lapNumber === 6 ? 'BASE' : `${d >= 0 ? '+' : ''}${d.toFixed(2)}`}</span>
                      </td>
                    );
                  })}
                </tr>
              );
              })}
              <tr style={{ background: 'rgba(192,132,252,0.12)', fontWeight: 700, cursor: 'default' }}>
                <td colSpan={4} className="c-purple">Optimal 3-Sector Sum (L4–L10 Bests = 00:{session.stats.optimalSectorSum.toFixed(2)} · {optSpeed.toFixed(2)} km/h)</td>
                {session.stats.optimalSectors.map((v, i) => (
                  <td key={i} className="mono c-purple">{v.toFixed(2)}<span className="sub-d">{session.stats.optimalSectorOwners[i]}</span></td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* All-Laps Did Best vs Needs Update Matrix */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          <strong style={{ fontSize: 14.5 }}>All Laps — Best vs. Wrong (OUT → L11)</strong>
          <span className="pill p-info mono">{session.dateDisplay} &middot; {session.timeDisplay}</span>
        </div>
        <div className="tbl-scroll" style={{ maxHeight: 'none' }}>
          <table className="data-tbl">
            <thead>
              <tr>
                <th>Lap</th>
                <th>Time / Window</th>
                <th>Best</th>
                <th>Wrong</th>
              </tr>
            </thead>
            <tbody>
              {session.laps.map((l) => (
                <tr
                  key={l.id}
                  className={l.lapNumber === 6 ? 'row-pb' : l.lapNumber === 9 ? 'row-crash' : ''}
                  onClick={() => onJumpVideo(l.startMs)}
                  title={`Click to watch ${l.label}`}
                >
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <strong>{l.label}</strong>
                    {l.lapNumber === 6 && <span className="pill p-pb" style={{ marginLeft: 5 }}>PB</span>}
                    {l.lapNumber === 9 && <span className="pill p-crash" style={{ marginLeft: 5 }}>CRASH</span>}
                  </td>
                  <td className="mono" style={{ whiteSpace: 'nowrap' }}>
                    {l.lapTime}
                    <span className="sub-d">{l.videoWindow}</span>
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--text-soft)', minWidth: 230 }}>{l.good}</td>
                  <td style={{ fontSize: 12, color: 'var(--text-soft)', minWidth: 250 }}>{l.wrong}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* All-Corners Did Best vs Needs Update Matrix */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          <strong style={{ fontSize: 14.5 }}>All Turns (T1–T16) — Best, Wrong &amp; How to Improve</strong>
          <span className="muted" style={{ fontSize: 11.5 }}>Click any row to watch on PB lap</span>
        </div>
        <div className="tbl-scroll" style={{ maxHeight: 'none' }}>
          <table className="data-tbl">
            <thead>
              <tr>
                <th>Photos</th>
                <th>Turn</th>
                <th>Type</th>
                <th>Best</th>
                <th>Wrong / How to Improve</th>
              </tr>
            </thead>
            <tbody>
              {session.corners.map((c) => (
                <tr
                  key={c.id}
                  onClick={() =>
                    onJumpVideo(l6.startMs + c.l6StartMs, {
                      label: `L6 ${c.id}`,
                      startMs: Math.max(l6.startMs, l6.startMs + c.l6StartMs - 1000),
                      endMs: Math.min(l6.endMs, l6.startMs + c.l6EndMs + 1000),
                    })
                  }
                >
                  <td style={{ width: c.extraImages ? 108 : 108 }}>
                    {c.extraImages && c.extraImages.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {c.extraImages.map((ei) => (
                          <img key={ei.src} src={ei.src} alt={`${ei.label}`} className="tbl-corner-thumb" loading="lazy" />
                        ))}
                      </div>
                    ) : c.image ? (
                      <img src={c.image} alt={`${c.id} ${c.name}`} className="tbl-corner-thumb" loading="lazy" />
                    ) : null}
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <strong className="mono">{c.id}</strong>
                    <span className="sub-d">{c.dir}</span>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <span className={`pill ${c.type === 'HIGH-RISK' ? 'p-crash' : c.type === 'HIGH-IMPACT' ? 'p-pb' : c.type === 'Chicane' ? 'p-info' : 'p-muted'}`}>{c.type}</span>
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--text-soft)', minWidth: 230 }}>{c.didBest}</td>
                  <td style={{ fontSize: 12, color: 'var(--text-soft)', minWidth: 250 }}>{c.needsUpdate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ranked Mistakes + Action Plan */}
      <div className="two-col">
        <div className="card">
          <strong style={{ fontSize: 15 }}>Top Mistakes (Time Lost Per Lap)</strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
            {session.mistakes.map((m) => (
              <div key={m.rank} style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 10, padding: '11px 12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span><strong className="mono c-cyan">#{m.rank}</strong> <strong>{m.title}</strong> <span className="pill p-muted">{m.corner}</span></span>
                  <span className={`mono ${m.color === 'red' ? 'c-red' : m.color === 'amber' ? 'c-amber' : 'c-cyan'}`} style={{ fontWeight: 800, fontSize: 12 }}>{m.cost}</span>
                </div>
                <div className="mbar-bg"><div className={`mbar-fg mbar-${m.color}`} style={{ width: `${m.pct}%` }} /></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'nowrap' }}>
                  {m.image && (
                    <img
                      src={m.image}
                      alt={`${m.corner} view`}
                      className="item-thumb"
                      loading="lazy"
                      onClick={() => {
                        const isL9Crash = m.rank === 5;
                        onJumpVideo(isL9Crash ? 442290 : m.seekMs - 2000, {
                          label: `#${m.rank} ${m.corner}`,
                          startMs: isL9Crash ? 442290 : Math.max(0, m.seekMs - 2000),
                          endMs: isL9Crash ? 446000 : m.seekMs + 2500,
                        });
                      }}
                      title={`Click to play ${m.corner} clip`}
                    />
                  )}
                  <p style={{ fontSize: 12.2, color: 'var(--text-soft)', flex: 1 }}>{m.desc}</p>
                  <button
                    className="btn btn-icon"
                    onClick={() => {
                      const isL9Crash = m.rank === 5;
                      onJumpVideo(isL9Crash ? 442290 : m.seekMs - 2000, {
                        label: `#${m.rank} ${m.corner}`,
                        startMs: isL9Crash ? 442290 : Math.max(0, m.seekMs - 2000),
                        endMs: isL9Crash ? 446000 : m.seekMs + 2500,
                      });
                    }}
                    title={`Play only ${m.corner} mistake clip`}
                    aria-label={`Play ${m.corner} mistake clip`}
                  >
                    <PlayCircle size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <strong style={{ fontSize: 15 }}>How to Improve Next Session</strong>
            <span className="mono c-green" style={{ fontSize: 12, fontWeight: 700 }}>{doneCount} / {session.actionPlan.length} done</span>
          </div>
          <div className="mbar-bg" style={{ marginBottom: 14 }}>
            <div className="mbar-fg" style={{ width: `${(doneCount / session.actionPlan.length) * 100}%`, background: 'linear-gradient(90deg, var(--cyan), var(--green))' }} />
          </div>
          {session.actionPlan.map((a) => {
            const done = !!checked[a.id];
            return (
              <div key={a.id} className="plan-item" onClick={() => setChecked((p) => ({ ...p, [a.id]: !p[a.id] }))}>
                <div className={`pbox ${done ? 'done' : ''}`}>{done ? <Check size={13} /> : null}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 3 }}>
                    <span className="pill p-pb">{a.tag}</span>
                    <span className="mono c-green" style={{ fontSize: 11.5, fontWeight: 700 }}>{a.gain}</span>
                  </div>
                  <strong style={{ fontSize: 13.5, textDecoration: done ? 'line-through' : 'none', color: done ? 'var(--muted)' : 'var(--text)' }}>{a.title}</strong>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6 }}>
                    {a.image && (
                      <img
                        src={a.image}
                        alt={`${a.tag} visual cue`}
                        className="item-thumb"
                        loading="lazy"
                        onClick={(e) => {
                          e.stopPropagation();
                          onJumpVideo(Math.max(0, a.seekMs - 2000), {
                            label: `${a.tag} Cue`,
                            startMs: Math.max(0, a.seekMs - 2000),
                            endMs: a.seekMs + 2500,
                          });
                        }}
                        title={`Click to play ${a.tag} cue clip`}
                      />
                    )}
                    <div style={{ flex: 1 }}>
                      <p style={{ fontSize: 12, color: 'var(--text-soft)' }}>{a.detail}</p>
                      <button
                        className="btn btn-icon"
                        style={{ marginTop: 6 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onJumpVideo(Math.max(0, a.seekMs - 2000), {
                            label: `${a.tag} Cue`,
                            startMs: Math.max(0, a.seekMs - 2000),
                            endMs: a.seekMs + 2500,
                          });
                        }}
                        title={`Play only ${a.tag} cue clip`}
                        aria-label={`Play ${a.tag} cue clip`}
                      >
                        <PlayCircle size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
