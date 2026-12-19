import { useEffect, useRef, useState } from 'react';
import { Map as MapIcon, Image as ImageIcon } from 'lucide-react';
import type { ClipRange, CornerInfo, LapRecord } from '../types/telemetry';
import { normalizedLapProgress } from '../utils/format';

interface Props {
  corners: CornerInfo[];
  activeLap: LapRecord;
  sessionDate: string;
  currentMs: number;
  onSeekMs: (ms: number, clip?: ClipRange) => void;
}

const TRACK_D = `M 150 325 L 300 325
  C 360 325, 390 315, 420 290
  C 450 265, 470 255, 510 260
  C 565 268, 610 275, 650 245
  C 705 205, 690 120, 620 95
  C 575 78, 540 120, 505 125
  C 465 130, 460 70, 420 62
  C 375 55, 360 110, 330 140
  C 300 170, 255 155, 225 110
  C 190 60, 115 70, 95 125
  C 78 175, 130 200, 175 190
  C 220 180, 260 215, 235 255
  C 210 295, 165 245, 120 255
  C 78 265, 68 325, 150 325 Z`;

export function TrackMap({ corners, activeLap, sessionDate, currentMs, onSeekMs }: Props) {
  const pathRef = useRef<SVGPathElement | null>(null);
  const [dotPos, setDotPos] = useState({ x: 215, y: 325 });
  const [showIgMap, setShowIgMap] = useState(false);

  const relMs = Math.max(0, currentMs - activeLap.startMs);
  const progress =
    activeLap.lapNumber >= 1 && activeLap.lapNumber <= 10
      ? normalizedLapProgress(relMs, activeLap.lapNumber, activeLap.durMs)
      : 0;

  useEffect(() => {
    const path = pathRef.current;
    if (!path) return;
    const total = path.getTotalLength();
    // Offset slightly because S/F line sits near x=215 (~65px into path starting at x=150)
    const sfOffset = 65;
    const pt = path.getPointAtLength((sfOffset + progress * total) % total);
    setDotPos({ x: pt.x, y: pt.y });
  }, [progress]);

  const jumpCorner = (c: CornerInfo) => {
    // Jump inside currently selected lap (or L6 PB if on out-lap / pit-in)
    if (activeLap.lapNumber >= 1 && activeLap.lapNumber <= 10) {
      const scaled =
        activeLap.lapNumber === 9 && c.l6StartMs > 10000
          ? c.l6StartMs + 25983
          : activeLap.lapNumber === 1
            ? c.l6StartMs * (57094 / 51113)
            : c.l6StartMs;
      onSeekMs(activeLap.startMs + scaled);
    } else {
      onSeekMs(279687 + c.l6StartMs);
    }
  };

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <div>
          <strong style={{ fontSize: 13.5 }}>Track Map (T1–T16 = Turn 1–16)</strong>{' '}
          <span className="pill p-info mono" style={{ marginLeft: 4 }}>{sessionDate}</span>
          <div className="muted" style={{ fontSize: 11 }}>
            Click any pin to seek video &middot; Dot moves live with playhead
          </div>
        </div>
        <button
          className={`btn btn-icon ${showIgMap ? 'btn-active' : ''}`}
          onClick={() => setShowIgMap((v) => !v)}
          title={showIgMap ? 'Show schematic track map' : 'Show uploaded Instagram aerial map'}
          aria-label={showIgMap ? 'Show schematic track map' : 'Show uploaded aerial map'}
        >
          {showIgMap ? <MapIcon size={14} /> : <ImageIcon size={14} />}
        </button>
      </div>

      {showIgMap ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <img
            src="/assets/aerial_track_map.jpg"
            alt="Uploaded Pune Kartdrome aerial IG post"
            style={{ width: '100%', borderRadius: 9, border: '1px solid var(--border)' }}
          />
          <div className="callout" style={{ fontSize: 11.5 }}>
            <strong>Note:</strong> IMG_9435.jpg carries Instagram&rsquo;s <strong>&ldquo;AI content&rdquo;</strong> badge and shows disconnected dead-end tyre walls. Corner pins &amp; live tracking use our onboard-verified Lap 6 sequence schematic.
          </div>
        </div>
      ) : (
        <svg viewBox="0 0 760 390" width="100%" style={{ display: 'block', background: 'var(--chart-bg)', borderRadius: 10, border: '1px solid var(--border)', flex: 1 }}>
          <g stroke="var(--grid-line)" strokeWidth="1">
            <line x1="0" y1="95" x2="760" y2="95" />
            <line x1="0" y1="195" x2="760" y2="195" />
            <line x1="0" y1="295" x2="760" y2="295" />
            <line x1="190" y1="0" x2="190" y2="390" />
            <line x1="380" y1="0" x2="380" y2="390" />
            <line x1="570" y1="0" x2="570" y2="390" />
          </g>

          <path d={TRACK_D} fill="none" stroke="#253249" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
          <path ref={pathRef} d={TRACK_D} fill="none" stroke="#38bdf8" strokeWidth="2.2" strokeDasharray="6 6" opacity="0.85" />

          {/* S/F line */}
          <line x1="215" y1="308" x2="215" y2="342" stroke="#00e676" strokeWidth="5" />
          <text x="215" y="362" fill="var(--green)" fontSize="10" fontWeight="700" textAnchor="middle" fontFamily="ui-monospace, monospace">
            S/F (Start/Finish) · 00:14.100
          </text>

          {/* L9 crash indicator */}
          <g transform="translate(658, 120)" style={{ cursor: 'pointer' }} onClick={() => onSeekMs(442290, { label: 'L9 Impact', startMs: 442290, endMs: 446000 })}>
            <circle r="15" fill="rgba(255,61,87,0.28)" stroke="#ff3d57" strokeWidth="2" />
            <text y="4" fill="#ff6b7f" fontSize="9.5" fontWeight="900" textAnchor="middle">L9 HIT</text>
          </g>

          {/* Corner clickable pins */}
          {corners.map((c) => {
            const isNow =
              activeLap.lapNumber >= 1 &&
              activeLap.lapNumber <= 10 &&
              relMs >= c.l6StartMs &&
              relMs < c.l6EndMs &&
              activeLap.lapNumber !== 9;
            const label = c.id.replace('T', '');
            const fill = c.id === 'T16' ? '#0d2b1c' : c.impact === 'high' ? '#3a121b' : '#1b2639';
            const stroke = isNow ? '#00e676' : c.id === 'T16' ? '#00e676' : c.impact === 'high' ? '#ff3d57' : c.impact === 'medium' ? '#ffb300' : '#38bdf8';
            return (
              <g key={c.id} style={{ cursor: 'pointer' }} onClick={() => jumpCorner(c)}>
                <title>{c.id}: {c.name} (click to jump video)</title>
                <circle cx={c.cx} cy={c.cy} r={label.length > 2 ? 13 : 10.5} fill={fill} stroke={stroke} strokeWidth={isNow ? 3 : 2} />
                <text x={c.cx} y={c.cy + 3.5} fill="#fff" fontSize={label.length > 2 ? 7.5 : 8.5} fontWeight="800" textAnchor="middle" fontFamily="ui-monospace, monospace">
                  {label}
                </text>
              </g>
            );
          })}

          {/* LIVE KART DOT */}
          {activeLap.lapNumber >= 1 && activeLap.lapNumber <= 10 && (
            <g transform={`translate(${dotPos.x}, ${dotPos.y})`}>
              <circle r="13" fill="rgba(0,230,118,0.28)" />
              <circle r="7" fill={activeLap.lapNumber === 9 && relMs >= 9850 && relMs < 29500 ? '#ff3d57' : '#00e676'} stroke="#fff" strokeWidth="2.2" />
            </g>
          )}
          <text x="748" y="382" textAnchor="end" fill="var(--muted)" fontSize="9.5" fontStyle="italic">
            *Onboard-verified turn sequence (not GPS — Global Positioning System — scale)
          </text>
        </svg>
      )}
    </div>
  );
}
