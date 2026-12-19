import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, PlayCircle } from 'lucide-react';
import type { CarouselSlide, ClipRange, LapRecord } from '../types/telemetry';

interface Props {
  title?: string;
  sessionDate?: string;
  trackLengthMeters?: number;
  slides: CarouselSlide[];
  lap?: LapRecord;
  onJumpVideo?: (videoMs: number, clip?: ClipRange) => void;
}

export function LapCarousel({ title, sessionDate, trackLengthMeters = 850, slides, lap, onJumpVideo }: Props) {
  const storageKey = lap ? `pacebox_car_${lap.id}` : title ? `pacebox_car_${title.slice(0, 20)}` : '';
  const [idx, setIdx] = useState(() => {
    if (!storageKey) return 0;
    try {
      const v = Number(localStorage.getItem(storageKey));
      return Number.isInteger(v) && v >= 0 && v < slides.length ? v : 0;
    } catch {
      return 0;
    }
  });
  useEffect(() => {
    if (!storageKey) return;
    try {
      localStorage.setItem(storageKey, String(idx));
    } catch {
      // ignore
    }
  }, [idx, storageKey]);
  const [lbOpen, setLbOpen] = useState(false);

  const cur = slides[idx] || slides[0];
  if (!cur) return null;
  const move = (d: number) => setIdx((i) => (i + d + slides.length) % slides.length);

  return (
    <div className="car-wrap" style={lap?.lapNumber === 6 ? { borderColor: 'rgba(0,230,118,0.55)' } : lap?.lapNumber === 9 ? { borderColor: 'rgba(255,61,87,0.55)' } : undefined}>
      {title && (
        <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', background: 'var(--surface-2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {lap && (
              <span
                className="mono"
                style={{
                  fontWeight: 800,
                  padding: '4px 9px',
                  borderRadius: 7,
                  fontSize: 13,
                  background: lap.lapNumber === 6 ? 'var(--green)' : lap.lapNumber === 9 ? 'var(--red)' : 'var(--surface-2)',
                  color: lap.lapNumber === 6 ? '#04140a' : lap.lapNumber === 9 ? '#fff' : 'var(--text)',
                }}
              >
                {lap.label}
              </span>
            )}
            <strong style={{ fontSize: 15 }}>{title}</strong>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {sessionDate && <span className="pill p-info mono">{sessionDate}</span>}
            {lap && (
              <span className={`pill ${lap.lapNumber === 6 ? 'p-pb' : lap.lapNumber === 9 ? 'p-crash' : lap.lapNumber === 4 || lap.lapNumber === 8 ? 'p-good' : 'p-info'}`}>
                {lap.badge}
              </span>
            )}
          </div>
        </div>
      )}

      <div className="car-stage">
        <img src={cur.src} alt={cur.caption} onClick={() => setLbOpen(true)} />
        <button className="car-nav car-prev" onClick={() => move(-1)} aria-label="Previous slide">
          <ChevronLeft size={20} />
        </button>
        <button className="car-nav car-next" onClick={() => move(1)} aria-label="Next slide">
          <ChevronRight size={20} />
        </button>
        <span className="car-count mono">{idx + 1} / {slides.length}</span>
      </div>

      {/* Bottom dot-and-label markers */}
      <div className="car-markers" role="tablist">
        {slides.map((s, i) => (
          <button
            key={s.src}
            className={`m-btn ${i === idx ? 'active' : ''} ${s.isCrash ? 'm-crash' : ''}`}
            onClick={() => setIdx(i)}
            role="tab"
            aria-selected={i === idx}
          >
            <span className="dot" />
            <span>{s.tag} &middot; {s.timeStr}</span>
          </button>
        ))}
      </div>

      {/* Timing & video window strip directly below */}
      <div className="car-meta">
        {lap ? (
          <>
            <div className="ro-cell">
              <span className="ro-lbl">Lap Time</span>
              <span className={`ro-val mono ${lap.lapNumber === 6 ? 'c-green' : lap.lapNumber === 9 ? 'c-red' : ''}`}>{lap.lapTime}</span>
            </div>
            {lap.lapNumber >= 1 && lap.lapNumber <= 10 && (
              <div className="ro-cell">
                <span className="ro-lbl">Avg Speed ({trackLengthMeters} m)</span>
                <span className="ro-val mono">{((trackLengthMeters / (lap.durMs / 1000)) * 3.6).toFixed(2)} km/h</span>
              </div>
            )}
            <div className="ro-cell">
              <span className="ro-lbl">vs PB (Personal Best: 00:51.113)</span>
              <span className="ro-val mono">{lap.delta}</span>
            </div>
            <div className="ro-cell">
              <span className="ro-lbl">Lap Video Window</span>
              <span className="ro-val mono c-cyan">{lap.videoWindow}</span>
            </div>
          </>
        ) : null}
        {sessionDate && (
          <div className="ro-cell">
            <span className="ro-lbl">Session Date</span>
            <span className="ro-val mono c-cyan" style={{ fontSize: 12 }}>{sessionDate}</span>
          </div>
        )}
        <div className="ro-cell">
          <span className="ro-lbl">Current Slide Time</span>
          <span className="ro-val mono c-amber">{cur.timeStr}</span>
        </div>
      </div>

      <div className="car-cap">
        <span>{cur.caption}</span>
        {onJumpVideo && typeof cur.videoMs === 'number' && cur.videoMs > 0 && (
          <button
            className="btn btn-primary btn-icon"
            onClick={() =>
              onJumpVideo(cur.videoMs!, {
                label: `${lap ? lap.label + ' ' : ''}${cur.tag}`,
                startMs: Math.max(0, cur.videoMs! - 2000),
                endMs: cur.videoMs! + 2000,
              })
            }
            title={`Play only ${cur.tag} clip around ${cur.timeStr}`}
            aria-label={`Play ${cur.tag} clip around ${cur.timeStr}`}
          >
            <PlayCircle size={15} />
          </button>
        )}
      </div>

      <div className="car-thumbs">
        {slides.map((s, i) => (
          <button key={s.src} className={`cth ${i === idx ? 'active' : ''}`} onClick={() => setIdx(i)}>
            <img src={s.src} alt={s.tag} loading="lazy" />
            <span>{s.tag}</span>
          </button>
        ))}
      </div>

      {lap && (
        <div style={{ padding: '12px 14px', borderTop: '1px solid var(--border)', background: 'transparent' }}>
          {lap.sectors.length === 5 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
              {['S1 (Sector 1: S/F→T4)', 'S2 (Sector 2: T4→T9)', 'S3 (Sector 3: T9→T12)', 'S4 (Sector 4: T12→T15)', 'S5 (Sector 5: T15→S/F)'].map((lbl, i) => (
                <span key={lbl} className="pill p-muted mono">
                  <span className="muted">{lbl}:</span>{' '}
                  <strong style={{ color: 'var(--text)' }}>{lap.sectors[i].toFixed(2)}s</strong>
                </span>
              ))}
            </div>
          )}
          <p style={{ fontSize: 13.2, color: 'var(--text-soft)' }}>{lap.summary}</p>
          <div className="gw-grid">
            <div className="gw-box gw-good">
              <div className="c-green" style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 3 }}>Did Best</div>
              {lap.good}
            </div>
            <div className="gw-box gw-wrong">
              <div className="c-amber" style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 3 }}>Needs Update</div>
              {lap.wrong}
            </div>
          </div>
        </div>
      )}

      {lbOpen && (
        <div className="lb-bg" onClick={(e) => e.target === e.currentTarget && setLbOpen(false)}>
          <button className="lb-x" onClick={() => setLbOpen(false)}>&times;</button>
          <img src={cur.src} alt={cur.caption} />
          <div style={{ marginTop: 12, textAlign: 'center', maxWidth: 900, fontSize: 14 }}>
            <span className="mono c-amber" style={{ fontWeight: 700, marginRight: 10 }}>{cur.timeStr}</span>
            {cur.caption}
          </div>
        </div>
      )}
    </div>
  );
}
