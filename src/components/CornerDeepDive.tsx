import { PlayCircle } from 'lucide-react';
import type { ClipRange, SessionData } from '../types/telemetry';
import { fmtMs } from '../utils/format';
import { TurnPhotoOverlay } from './TurnPhotoOverlay';

interface Props {
  session: SessionData;
  onJumpVideo: (videoMs: number, clip?: ClipRange) => void;
}

const CORNER_LABELS: [string, string, string][] = [
  ['T4', 'T4 (Turn 4) Sweeping Left', 'threshold RMS (Root Mean Square) 0.410 · L9 crash zone'],
  ['T7', 'T7 (Turn 7) Right Hairpin', 'threshold RMS (Root Mean Square) 0.395 · marshal-stand apex'],
  ['T9', 'T9 (Turn 9) Left Hairpin', 'threshold RMS (Root Mean Square) 0.395 · white island'],
  ['T11_12', 'T11–T12 (Turn 11–12) Crest Chicane', 'threshold RMS (Root Mean Square) 0.395 · S2→S3 transition rhythm'],
  ['T16', 'T16 (Turn 16) Final Launch', 'threshold RMS (Root Mean Square) 0.400 · earliest WOT (Wide Open Throttle) wins S3 (Sector 3)'],
];

export function CornerDeepDive({ session, onJumpVideo }: Props) {
  const l6Start = session.laps.find((l) => l.lapNumber === 6)?.startMs ?? 279687;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="corner-grid">
        {session.corners.map((c) => {
          const isDuo = !!(c.extraImages && c.extraImages.length > 0);
          return (
          <article key={c.id} className={`corner-card imp-${c.impact} ${isDuo ? 'span-2' : ''}`}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minWidth: 0 }}>
                <span className="mono" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 7, padding: '3px 9px', fontWeight: 800, fontSize: 13 }}>
                  {c.id}
                </span>
                <strong style={{ fontSize: 15 }}>{c.name}</strong>
                <span className={`pill ${c.type === 'HIGH-RISK' ? 'p-crash' : c.type === 'HIGH-IMPACT' ? 'p-pb' : c.type === 'Chicane' ? 'p-info' : 'p-muted'}`}>
                  {c.type}
                </span>
                <span className="pill p-muted">{c.dir === 'R' ? 'Right' : c.dir === 'L' ? 'Left' : c.dir}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                <span className="mono muted" style={{ fontSize: 11.5 }}>{fmtMs(l6Start + c.l6StartMs)}</span>
                <button
                  className="btn btn-icon"
                  onClick={() =>
                    onJumpVideo(l6Start + c.l6StartMs, {
                      label: `${c.id}`,
                      startMs: Math.max(l6Start, l6Start + c.l6StartMs - 1000),
                      endMs: l6Start + c.l6EndMs + 1000,
                    })
                  }
                  title={`Play only ${c.id} on Lap 6 Personal Best`}
                  aria-label={`Watch ${c.id}`}
                >
                  <PlayCircle size={15} />
                </button>
              </div>
            </div>
            {(c.image || c.extraImages) && (
              <div>
                {isDuo ? (
                  <div className="corner-duo-grid">
                    {c.extraImages!.map((ei) => (
                      <TurnPhotoOverlay
                        key={ei.label}
                        turnId={ei.label}
                        onPlay={() =>
                          onJumpVideo(ei.videoMs, {
                            label: ei.label,
                            startMs: Math.max(l6Start, ei.videoMs - 1500),
                            endMs: ei.videoMs + 2000,
                          })
                        }
                      />
                    ))}
                  </div>
                ) : (
                  <TurnPhotoOverlay
                    turnId={c.id}
                    onPlay={() =>
                      onJumpVideo(l6Start + c.l6StartMs, {
                        label: c.id,
                        startMs: Math.max(l6Start, l6Start + c.l6StartMs - 1000),
                        endMs: l6Start + c.l6EndMs + 1000,
                      })
                    }
                  />
                )}
              </div>
            )}
            <div className="cc-grid">
              <div className="cc-box"><b>Where to Start</b>{c.entry}</div>
              <div className="cc-box"><b>Braking &amp; Gas</b>{c.brake}</div>
              <div className="cc-box"><b>Turning Point</b>{c.apex}</div>
              <div className="cc-box"><b>Steering</b>{c.steer}</div>
              <div className="cc-box full"><b>Exit</b>{c.exit}</div>
            </div>
            {(c.didBest || c.needsUpdate) && (
              <div className="gw-grid">
                {c.didBest && (
                  <div className="gw-box gw-good">
                    <div className="c-green" style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>Best</div>
                    {c.didBest}
                  </div>
                )}
                {c.needsUpdate && (
                  <div className="gw-box gw-wrong">
                    <div className="c-amber" style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>Wrong / How to Improve</div>
                    {c.needsUpdate}
                  </div>
                )}
              </div>
            )}
          </article>
          );
        })}
      </div>

      {/* Exact 100 ms Corner Comparison Tables */}
      <div className="card">
        <h3 style={{ fontSize: 16, marginBottom: 4 }}>Corner-by-Corner 100 ms Lift / Apex / Pickup Telemetry</h3>
        <p className="muted" style={{ fontSize: 12.5, marginBottom: 12 }}>
          Click any row to jump the synced video player straight to that lap&rsquo;s exact corner apex millisecond.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {CORNER_LABELS.map(([key, title, sub]) => {
            const group = session.cornerMs[key];
            if (!group) return null;
            const bestMean = Math.max(...[4, 5, 6, 7, 8, 10].map((l) => group[String(l)].mean_rms));
            return (
              <div key={key} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 12, background: 'var(--surface-2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8, flexWrap: 'wrap', gap: 6 }}>
                  <strong style={{ fontSize: 13.5 }}>{title}</strong>
                  <span className="muted" style={{ fontSize: 11 }}>{sub}</span>
                </div>
                <div className="tbl-scroll" style={{ maxHeight: 'none' }}>
                  <table className="data-tbl" style={{ minWidth: 640 }}>
                    <thead>
                      <tr>
                        <th>Lap</th>
                        <th>Lift Onset (ms — Milliseconds)</th>
                        <th>Min RMS (Root Mean Square)</th>
                        <th>Pickup WOT (Wide Open Throttle)</th>
                        <th>Low-RMS Span (ms)</th>
                        <th>Mean RMS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[4, 5, 6, 7, 8, 10].map((l) => {
                        const r = group[String(l)];
                        const lapRec = session.laps.find((x) => x.lapNumber === l)!;
                        return (
                          <tr
                            key={l}
                            className={l === 6 ? 'row-pb' : ''}
                            onClick={() =>
                              onJumpVideo(lapRec.startMs + r.lift_ms, {
                                label: `L${l} ${title.split(' ')[0]}`,
                                startMs: Math.max(lapRec.startMs, lapRec.startMs + r.lift_ms - 800),
                                endMs: Math.min(lapRec.endMs, lapRec.startMs + r.pickup_ms + 1200),
                              })
                            }
                          >
                            <td>
                              <strong>L{l}</strong> {l === 6 && <span className="pill p-pb">PB</span>}
                            </td>
                            <td className="mono">{r.lift_ms.toLocaleString()} ms</td>
                            <td className="mono">{r.min_ms.toLocaleString()} ms <span className="muted">({r.min_rms.toFixed(3)})</span></td>
                            <td className="mono">{r.pickup_ms.toLocaleString()} ms</td>
                            <td className="mono">{r.off_dur_ms.toLocaleString()} ms</td>
                            <td className={`mono ${Math.abs(r.mean_rms - bestMean) < 0.0005 ? 'c-green' : ''}`}>{r.mean_rms.toFixed(3)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
