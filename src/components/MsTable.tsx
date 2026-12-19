import { useEffect, useRef, useState } from 'react';
import { Crosshair, Clock, Activity, AlertTriangle } from 'lucide-react';
import type { Lap100msData, LapRecord, MicroFrame60 } from '../types/telemetry';
import { fmtMs, inferInputState, l9MicroNote, zoneForRelMs } from '../utils/format';

interface Props {
  activeLap: LapRecord;
  lapData: Lap100msData | null;
  refData: Lap100msData | null;
  refLapNo: number;
  yaw100ms: number[];
  l9Micro60fps: MicroFrame60[];
  currentMs: number;
  onSeekMs: (ms: number) => void;
}

type Mode = '1s' | '100ms' | '60fps';

export function MsTable({
  activeLap,
  lapData,
  refData,
  refLapNo,
  yaw100ms,
  l9Micro60fps,
  currentMs,
  onSeekMs,
}: Props) {
  const [mode, setMode] = useState<Mode>(() => {
    try {
      const m = localStorage.getItem('pacebox_ms_mode') as Mode;
      return m === '100ms' || m === '60fps' ? m : '1s';
    } catch {
      return '1s';
    }
  });
  const [filter, setFilter] = useState(() => {
    try {
      return localStorage.getItem('pacebox_ms_filter') || '';
    } catch {
      return '';
    }
  });
  const [autoFollow, setAutoFollow] = useState(() => {
    try {
      return localStorage.getItem('pacebox_ms_follow') !== 'false';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('pacebox_ms_mode', mode);
      localStorage.setItem('pacebox_ms_filter', filter);
      localStorage.setItem('pacebox_ms_follow', String(autoFollow));
    } catch {
      // ignore
    }
  }, [mode, filter, autoFollow]);
  const scrollBoxRef = useRef<HTMLDivElement | null>(null);
  const activeRowRef = useRef<HTMLTableRowElement | null>(null);

  // Scroll ONLY inside the inner table container — NEVER hijack window scroll / push video off-screen!
  useEffect(() => {
    if (!autoFollow) return;
    const box = scrollBoxRef.current;
    const row = activeRowRef.current;
    if (!box || !row) return;
    const targetTop = row.offsetTop - box.clientHeight / 2 + row.offsetHeight / 2;
    box.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
  }, [Math.floor(currentMs / (mode === '1s' ? 1000 : mode === '100ms' ? 200 : 80)), autoFollow, mode]);

  const f = filter.trim().toLowerCase();
  const relMs = currentMs - activeLap.startMs;

  return (
    <div className="card" style={{ marginTop: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
        <div className="vc-group">
          <button
            className={`btn btn-icon ${mode === '1s' ? 'btn-active' : ''}`}
            onClick={() => setMode('1s')}
            title="1-Second Summary View"
            aria-label="1-Second View"
          >
            <Clock size={13} /> <span className="mono">1s</span>
          </button>
          <button
            className={`btn btn-icon ${mode === '100ms' ? 'btn-active' : ''}`}
            onClick={() => setMode('100ms')}
            title="100 ms (Milliseconds) Raw View"
            aria-label="100 ms Raw View"
          >
            <Activity size={13} /> <span className="mono">100ms{lapData ? ` (${lapData.pts.length})` : ''}</span>
          </button>
          <button
            className={`btn btn-icon btn-crash ${mode === '60fps' ? 'btn-active' : ''}`}
            onClick={() => setMode('60fps')}
            title="60 FPS (Frames Per Second) Lap 9 Crash Micro-Timeline"
            aria-label="60 FPS Lap 9 Crash"
          >
            <AlertTriangle size={13} /> <span className="mono">60fps ({l9Micro60fps.length})</span>
          </button>
        </div>

        <div className="vc-group">
          <button
            className={`btn btn-icon ${autoFollow ? 'btn-active' : ''}`}
            onClick={() => setAutoFollow((v) => !v)}
            title={autoFollow ? 'Auto-scroll follow ON (click to pause)' : 'Auto-scroll follow OFF'}
            aria-label="Toggle auto-scroll follow"
          >
            <Crosshair size={14} />
          </button>
          <input
            type="text"
            className="ctrl-sel"
            placeholder="Filter (T7, BRAKE, IMPACT)..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            style={{ minWidth: 205 }}
          />
        </div>
      </div>

      {mode === '60fps' ? (
        <div className="tbl-scroll" ref={scrollBoxRef}>
          <table className="data-tbl">
            <thead>
              <tr>
                <th>Video Time (ms — Milliseconds)</th>
                <th>L9 Offset</th>
                <th>Diff (Frame Motion Difference)</th>
                <th>Luma (Brightness)</th>
                <th>20 ms RMS (Root Mean Square)</th>
                <th>Hi-Freq (High-Frequency Scrape)</th>
                <th>Dom Hz (Dominant Hertz)</th>
                <th>Event</th>
                <th>Micro-Analysis</th>
              </tr>
            </thead>
            <tbody>
              {l9Micro60fps.map((row) => {
                const [tMs, diff, luma, rms, hi, hz] = row;
                const info = l9MicroNote(tMs);
                if (f && !`${info.tag} ${info.note} ${tMs}`.toLowerCase().includes(f)) return null;
                const isNow = Math.abs(currentMs - tMs) < 18;
                const isImpact = ['FIRST CONTACT', 'PEAK IMPACT', 'CHASSIS THUD', 'REBOUND'].includes(info.tag);
                return (
                  <tr
                    key={tMs}
                    ref={isNow ? activeRowRef : null}
                    className={`${isNow ? 'row-active' : isImpact ? 'row-impact' : ''}`}
                    onClick={() => onSeekMs(tMs)}
                    title="Click to jump video to this exact 1/60s frame"
                  >
                    <td className="mono"><strong>{fmtMs(tMs)}</strong></td>
                    <td className="mono">+{tMs - 434436} ms</td>
                    <td className="mono">{diff.toFixed(2)}</td>
                    <td className="mono">{luma.toFixed(1)}</td>
                    <td className="mono">{rms.toFixed(3)}</td>
                    <td className="mono">{hi.toFixed(2)}</td>
                    <td className="mono">{hz.toFixed(0)} Hz</td>
                    <td><span className={`pill ${info.isCrash ? 'p-crash' : 'p-warn'}`}>{info.tag}</span></td>
                    <td style={{ fontSize: 11.5, color: 'var(--text-soft)' }}>{info.note}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : !lapData ? (
        <div className="muted" style={{ padding: 14, fontSize: 13 }}>
          Select Lap <strong>L1–L10</strong> above to inspect second-by-second or 100 ms rows (or click <strong>60 fps L9 Crash</strong>).
        </div>
      ) : (
        <div className="tbl-scroll" ref={scrollBoxRef}>
          <table className="data-tbl">
            <thead>
              <tr>
                <th>Elapsed (ms — Milliseconds)</th>
                <th>Video Time</th>
                <th>Corner</th>
                <th>RMS (Root Mean Square)</th>
                <th>Δ (Delta vs Ref)</th>
                <th>Dom Hz (Hertz)</th>
                <th>Hi-Freq (Wind/Scrub)</th>
                <th>Yaw (R=Right / L=Left)</th>
                <th>State (WOT=Wide Open Throttle)</th>
                <th>Coaching Cue</th>
              </tr>
            </thead>
            <tbody>
              {mode === '1s'
                ? Array.from({ length: Math.ceil(lapData.dur_ms / 1000) }).map((_, s) => {
                    const a = s * 1000;
                    const b = Math.min(lapData.dur_ms, (s + 1) * 1000);
                    const sub = lapData.pts.filter((p) => p[0] >= a && p[0] < b);
                    if (!sub.length) return null;
                    const avgR = sub.reduce((acc, x) => acc + x[1], 0) / sub.length;
                    const minR = Math.min(...sub.map((x) => x[1]));
                    const maxR = Math.max(...sub.map((x) => x[1]));
                    const avgHz = sub.reduce((acc, x) => acc + x[2], 0) / sub.length;
                    const avgHi = sub.reduce((acc, x) => acc + x[3], 0) / sub.length;
                    const prevSub = s > 0 ? lapData.pts.filter((p) => p[0] >= (s - 1) * 1000 && p[0] < s * 1000) : sub;
                    const prevAvg = prevSub.reduce((acc, x) => acc + x[1], 0) / prevSub.length;
                    const rSub = refData && refLapNo !== lapData.lap ? refData.pts.filter((p) => p[0] >= a && p[0] < b) : [];
                    const refAvg = rSub.length ? rSub.reduce((acc, x) => acc + x[1], 0) / rSub.length : null;
                    const mid = Math.round((a + b) / 2);
                    const [zName, cue] = zoneForRelMs(mid, lapData.lap);
                    const [stLbl, stCls] = inferInputState(avgR, prevAvg, lapData.lap, mid);
                    if (f && !`${zName} ${stLbl} ${cue} ${s}`.toLowerCase().includes(f)) return null;
                    const yIdx = Math.min(yaw100ms.length - 1, Math.max(0, Math.round((lapData.lap === 9 && mid > 29500 ? mid - 25983 : mid) / 100)));
                    const yv = yaw100ms[yIdx] ?? 0;
                    const isNow = relMs >= a && relMs < b;
                    const pct = Math.max(5, Math.min(100, ((avgR - 0.25) / 0.25) * 100));
                    const col = avgR >= 0.43 ? '#00e676' : avgR >= 0.4 ? '#38bdf8' : avgR >= 0.37 ? '#ffb300' : '#ff3d57';
                    return (
                      <tr
                        key={s}
                        ref={isNow ? activeRowRef : null}
                        className={isNow ? 'row-active' : ''}
                        onClick={() => onSeekMs(lapData.start_ms + a)}
                      >
                        <td className="mono">
                          <strong>{String(s).padStart(2, '0')}.000–{(b / 1000).toFixed(3).padStart(6, '0')}s</strong>
                          <span className="sub-d">{a.toLocaleString()}–{b.toLocaleString()} ms</span>
                        </td>
                        <td className="mono muted">{fmtMs(lapData.start_ms + a)}</td>
                        <td><strong>{zName}</strong></td>
                        <td className="mono">
                          <div className="rbar">
                            <div className="rbar-bg"><div className="rbar-fg" style={{ width: `${pct}%`, background: col }} /></div>
                            {avgR.toFixed(3)}
                          </div>
                          <span className="sub-d">min {minR.toFixed(3)} / max {maxR.toFixed(3)}</span>
                        </td>
                        <td className={`mono ${refAvg === null ? 'muted' : avgR - refAvg >= 0.015 ? 'c-green' : avgR - refAvg <= -0.015 ? 'c-red' : 'muted'}`}>
                          {refAvg === null ? '—' : `${avgR - refAvg >= 0 ? '+' : ''}${(avgR - refAvg).toFixed(3)}`}
                        </td>
                        <td className="mono">{avgHz.toFixed(0)} Hz</td>
                        <td className="mono muted">{avgHi.toFixed(2)}</td>
                        <td className="mono">{yv > 0.15 ? 'R ' : yv < -0.15 ? 'L ' : '| '}{yv >= 0 ? '+' : ''}{yv.toFixed(2)}</td>
                        <td><span className={`pill ${stCls}`}>{stLbl}</span></td>
                        <td style={{ fontSize: 11.5, color: 'var(--text-soft)' }}>{cue}</td>
                      </tr>
                    );
                  })
                : lapData.pts.map(([ms, rms, hz, hi], i) => {
                    const prev = lapData.pts[Math.max(0, i - 1)][1];
                    const [zName, cue] = zoneForRelMs(ms, lapData.lap);
                    const [stLbl, stCls] = inferInputState(rms, prev, lapData.lap, ms);
                    if (f && !`${zName} ${stLbl} ${ms}`.toLowerCase().includes(f)) return null;
                    const refR = refData && refLapNo !== lapData.lap && i < refData.pts.length ? refData.pts[i][1] : null;
                    const yIdx = Math.min(yaw100ms.length - 1, Math.max(0, Math.round((lapData.lap === 9 && ms > 29500 ? ms - 25983 : ms) / 100)));
                    const yv = yaw100ms[yIdx] ?? 0;
                    const isNow = relMs >= ms && relMs < ms + 100;
                    const pct = Math.max(5, Math.min(100, ((rms - 0.25) / 0.25) * 100));
                    const col = rms >= 0.43 ? '#00e676' : rms >= 0.4 ? '#38bdf8' : rms >= 0.37 ? '#ffb300' : '#ff3d57';
                    return (
                      <tr
                        key={ms}
                        ref={isNow ? activeRowRef : null}
                        className={isNow ? 'row-active' : ''}
                        onClick={() => onSeekMs(lapData.start_ms + ms)}
                      >
                        <td className="mono"><strong>+{(ms / 1000).toFixed(3)}s</strong><span className="sub-d">{ms.toLocaleString()} ms</span></td>
                        <td className="mono muted">{fmtMs(lapData.start_ms + ms)}</td>
                        <td>{zName}</td>
                        <td className="mono">
                          <div className="rbar">
                            <div className="rbar-bg"><div className="rbar-fg" style={{ width: `${pct}%`, background: col }} /></div>
                            {rms.toFixed(4)}
                          </div>
                        </td>
                        <td className={`mono ${refR === null ? 'muted' : rms - refR >= 0.02 ? 'c-green' : rms - refR <= -0.02 ? 'c-red' : 'muted'}`}>
                          {refR === null ? '—' : `${rms - refR >= 0 ? '+' : ''}${(rms - refR).toFixed(3)}`}
                        </td>
                        <td className="mono">{hz.toFixed(1)} Hz</td>
                        <td className="mono muted">{hi.toFixed(2)}</td>
                        <td className="mono">{yv > 0.15 ? 'R ' : yv < -0.15 ? 'L ' : '| '}{yv >= 0 ? '+' : ''}{yv.toFixed(2)}</td>
                        <td><span className={`pill ${stCls}`}>{stLbl}</span></td>
                        <td style={{ fontSize: 11.2, color: 'var(--muted)' }}>{cue}</td>
                      </tr>
                    );
                  })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
