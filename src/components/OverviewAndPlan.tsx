import { useEffect, useState } from 'react';
import { Check, PlayCircle } from 'lucide-react';
import type { ClipRange, SessionData } from '../types/telemetry';
import { fmtLap } from '../utils/format';

interface Props {
  session: SessionData;
  onJumpVideo: (videoMs: number, clip?: ClipRange) => void;
}

export function OverviewAndPlan({ session, onJumpVideo }: Props) {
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
  const bestS = [0, 1, 2, 3, 4].map((i) =>
    Math.min(...timedLaps.filter((l) => l.lapNumber >= 4 && l.lapNumber !== 9).map((l) => l.sectors[i]))
  );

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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="kpi-row">
        <div className="kpi"><div className="kl">Session Date</div><div className="kv mono c-cyan" style={{ fontSize: 17 }}>{session.dateDisplay}</div><div className="ks">{session.timeDisplay} &middot; {session.track}</div></div>
        <div className="kpi k-green"><div className="kl">PB (Personal Best · L6)</div><div className="kv mono c-green">{session.bestLapStr}</div><div className="ks">{session.position} &middot; {session.totalLaps} Laps</div></div>
        <div className="kpi"><div className="kl">Gap to P2 / P3 (Position 2/3)</div><div className="kv mono">-0.372s</div><div className="ks">Subodh 51.485 &middot; Ayush 51.611</div></div>
        <div className="kpi"><div className="kl">L4–L8 Avg / σ (Std. Deviation)</div><div className="kv mono">{session.stats.cleanAvgL4L8.toFixed(3)}s</div><div className="ks">σ = {session.stats.cleanStdevL4L8.toFixed(3)}s (sub-52: 51.400s)</div></div>
        <div className="kpi k-amber"><div className="kl">Opt (Optimal Sector Sum)</div><div className="kv mono c-amber">00:{session.stats.optimalSectorSum.toFixed(2)}</div><div className="ks">Best S1–S5 (Sector 1–5) from L4–L10</div></div>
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

      {/* Verified S1-S5 Heatmap */}
      <div className="card">
        <strong style={{ fontSize: 14.5 }}>Frame-Matched Sector Telemetry (S1–S5, click row to watch lap)</strong>{' '}
        <span className="pill p-info mono" style={{ marginLeft: 8 }}>{session.dateDisplay} &middot; {session.timeDisplay}</span>
        <div className="tbl-scroll" style={{ marginTop: 10, maxHeight: 'none' }}>
          <table className="data-tbl">
            <thead>
              <tr>
                <th>Lap</th><th>RaceFacer</th><th>Video Window</th>
                <th>S1 (Sector 1: S/F→T4)</th><th>S2 (Sector 2: T4→T9)</th><th>S3 (Sector 3: T9→T12)</th><th>S4 (Sector 4: T12→T15)</th><th>S5 (Sector 5: T15→S/F)</th>
              </tr>
            </thead>
            <tbody>
              {timedLaps.map((l) => (
                <tr key={l.id} className={l.lapNumber === 6 ? 'row-pb' : l.lapNumber === 9 ? 'row-crash' : ''} onClick={() => onJumpVideo(l.startMs)}>
                  <td><strong>{l.label}</strong> {l.lapNumber === 6 && <span className="pill p-pb">PB</span>} {l.lapNumber === 9 && <span className="pill p-crash">CRASH</span>}</td>
                  <td className="mono">{fmtLap(l.durMs / 1000)}<span className="sub-d">{l.delta}</span></td>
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
              ))}
              <tr style={{ background: 'rgba(192,132,252,0.12)', fontWeight: 700, cursor: 'default' }}>
                <td colSpan={3} className="c-purple">Optimal Sector Sum (L4–L10 Bests = 00:{session.stats.optimalSectorSum.toFixed(2)})</td>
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
          <strong style={{ fontSize: 14.5 }}>All Laps — Did Best vs. Needs Update (OUT → L11)</strong>
          <span className="pill p-info mono">{session.dateDisplay} &middot; {session.timeDisplay}</span>
        </div>
        <div className="tbl-scroll" style={{ maxHeight: 'none' }}>
          <table className="data-tbl">
            <thead>
              <tr>
                <th>Lap</th>
                <th>Time / Window</th>
                <th>Did Best</th>
                <th>Needs Update</th>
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
          <strong style={{ fontSize: 14.5 }}>All Corners &amp; Chicanes — Did Best vs. Needs Update (T1–T16)</strong>
          <span className="muted" style={{ fontSize: 11.5 }}>Click any row to watch on PB lap</span>
        </div>
        <div className="tbl-scroll" style={{ maxHeight: 'none' }}>
          <table className="data-tbl">
            <thead>
              <tr>
                <th>Corner</th>
                <th>Type</th>
                <th>Did Best</th>
                <th>Needs Update</th>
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
          <strong style={{ fontSize: 15 }}>Ranked Driving Mistakes (Tenths / Lap)</strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
            {session.mistakes.map((m) => (
              <div key={m.rank} style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 10, padding: '11px 12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span><strong className="mono c-cyan">#{m.rank}</strong> <strong>{m.title}</strong> <span className="pill p-muted">{m.corner}</span></span>
                  <span className={`mono ${m.color === 'red' ? 'c-red' : m.color === 'amber' ? 'c-amber' : 'c-cyan'}`} style={{ fontWeight: 800, fontSize: 12 }}>{m.cost}</span>
                </div>
                <div className="mbar-bg"><div className={`mbar-fg mbar-${m.color}`} style={{ width: `${m.pct}%` }} /></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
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
            <strong style={{ fontSize: 15 }}>Next-Session Action Plan</strong>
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
                  <p style={{ fontSize: 12, color: 'var(--text-soft)', marginTop: 3 }}>{a.detail}</p>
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
            );
          })}
        </div>
      </div>
    </div>
  );
}
