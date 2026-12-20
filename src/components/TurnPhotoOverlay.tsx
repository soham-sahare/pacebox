import { useEffect, useState } from 'react';
import { PlayCircle } from 'lucide-react';

export interface PhotoLineSpec {
  /** Image src under /assets/ (960x540) */
  src: string;
  label: string;
  /** Best (optimal) racing line points [x,y] in 960x540 image space: [bottom/near, mid, apex/far] */
  opt: [[number, number], [number, number], [number, number]];
  /** Your actual driven line [x,y] in 960x540 image space */
  act: [[number, number], [number, number], [number, number]];
  /** Optional danger marker (e.g. L9 outside wall/dust on T4) */
  dangerPoint?: { x: number; y: number; text: string };
  /** Short plain-English callout placed near apex gap */
  note: string;
  isDanger?: boolean;
  /** Near/mid/far half-width in pixels for the 2-KW (Kart Width) perspective ribbon */
  ribbonHalfW?: [number, number, number];
}

/**
 * Exact 960x540 image-space perspective lines traced directly onto the real
 * Pune Kartdrome onboard frames (L6 PB photos + L9 crash note on T4).
 */
export const PHOTO_LINES: Record<string, PhotoLineSpec> = {
  T1: {
    src: '/assets/l6_t1.jpg',
    label: 'T1',
    opt: [[355, 310], [400, 210], [488, 130]],
    act: [[425, 305], [418, 212], [462, 134]],
    note: 'Stay tight left -> aim right',
  },
  T2: {
    src: '/assets/l6_t2.jpg',
    label: 'T2',
    opt: [[545, 308], [462, 224], [496, 182]],
    act: [[478, 302], [488, 226], [516, 184]],
    note: 'Cut closer to left white tyres',
  },
  T3: {
    src: '/assets/l6_t3.jpg',
    label: 'T3',
    opt: [[425, 318], [505, 218], [548, 160]],
    act: [[522, 312], [534, 216], [516, 162]],
    note: 'Hold right to set up T4',
  },
  T4: {
    src: '/assets/l6_t4.jpg',
    label: 'T4',
    opt: [[668, 306], [428, 206], [434, 158]],
    act: [[635, 300], [608, 206], [568, 174]],
    dangerPoint: { x: 690, y: 210, text: 'DUST / L9 WALL' },
    note: 'L9 slid wide onto dust!',
    isDanger: true,
    ribbonHalfW: [54, 30, 12],
  },
  T5: {
    src: '/assets/l6_t5.jpg',
    label: 'T5',
    opt: [[340, 310], [448, 212], [500, 148]],
    act: [[465, 304], [486, 212], [492, 150]],
    note: 'Start wide left before T5',
  },
  T6: {
    src: '/assets/l6_t6.jpg',
    label: 'T6',
    opt: [[668, 302], [518, 206], [508, 152]],
    act: [[576, 298], [550, 208], [528, 154]],
    note: 'Hug left white stack -> T7',
  },
  T7: {
    src: '/assets/l6_t7.jpg',
    label: 'T7',
    opt: [[305, 298], [590, 198], [594, 134]],
    act: [[432, 290], [472, 198], [562, 134]],
    note: 'L7/L10: 2.5 KW wide!',
    ribbonHalfW: [54, 30, 12],
  },
  T8: {
    src: '/assets/l6_t8.jpg',
    label: 'T8',
    opt: [[692, 306], [462, 210], [438, 162]],
    act: [[598, 302], [526, 210], [458, 164]],
    note: 'Hug red left tyres, full gas',
  },
  T9: {
    src: '/assets/l6_t9.jpg',
    label: 'T9',
    opt: [[686, 304], [358, 206], [380, 160]],
    act: [[586, 302], [494, 206], [398, 164]],
    note: 'L6 left ~1.2 KW gap!',
    ribbonHalfW: [58, 34, 14],
  },
  T10: {
    src: '/assets/l6_t10.jpg',
    label: 'T10',
    opt: [[342, 306], [528, 200], [552, 152]],
    act: [[442, 300], [488, 204], [532, 154]],
    note: 'Hold tighter right arc',
  },
  T11: {
    src: '/assets/l6_t11.jpg',
    label: 'T11',
    opt: [[402, 302], [492, 206], [516, 166]],
    act: [[345, 298], [442, 206], [492, 166]],
    note: 'Brake earlier by CREST sign',
  },
  T12: {
    src: '/assets/l6_t12.jpg',
    label: 'T12',
    opt: [[462, 290], [588, 202], [634, 152]],
    act: [[402, 294], [508, 206], [608, 152]],
    note: 'Clip right stack, early gas',
  },
  T13: {
    src: '/assets/l6_t13.jpg',
    label: 'T13',
    opt: [[638, 298], [492, 200], [476, 150]],
    act: [[558, 296], [520, 200], [488, 152]],
    note: 'Full gas sweeping left',
  },
  T14: {
    src: '/assets/l6_t14.jpg',
    label: 'T14',
    opt: [[342, 296], [472, 198], [508, 152]],
    act: [[450, 292], [486, 198], [498, 154]],
    note: 'Clean check for T15',
  },
  T15: {
    src: '/assets/l6_t15.jpg',
    label: 'T15',
    opt: [[352, 292], [606, 180], [688, 124]],
    act: [[462, 288], [548, 184], [642, 126]],
    note: 'Aim straight at T16 kerb',
  },
  T16: {
    src: '/assets/l6_t16.jpg',
    label: 'T16',
    opt: [[680, 296], [462, 200], [450, 140]],
    act: [[638, 296], [596, 202], [506, 146]],
    note: 'Non-PB laps went ~1.5 KW wide!',
    ribbonHalfW: [54, 30, 12],
  },
};

function quadAt(pts: [[number, number], [number, number], [number, number]], t: number): [number, number] {
  const [p0, p1, p2] = pts;
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
}

function ribbonPath(
  pts: [[number, number], [number, number], [number, number]],
  halfW: [number, number, number]
): { poly: string; leftEdge: string; rightEdge: string; centerD: string } {
  const [p0, p1, p2] = pts;
  const [w0, w1, w2] = halfW;
  // Perspective horizontal offsets (camera is aligned nearly upright with road plane)
  const L0 = [p0[0] - w0, p0[1]];
  const R0 = [p0[0] + w0, p0[1]];
  const L1 = [p1[0] - w1, p1[1]];
  const R1 = [p1[0] + w1, p1[1]];
  const L2 = [p2[0] - w2, p2[1]];
  const R2 = [p2[0] + w2, p2[1]];
  const poly = `M ${L0[0]} ${L0[1]} Q ${L1[0]} ${L1[1]} ${L2[0]} ${L2[1]} L ${R2[0]} ${R2[1]} Q ${R1[0]} ${R1[1]} ${R0[0]} ${R0[1]} Z`;
  const leftEdge = `M ${L0[0]} ${L0[1]} Q ${L1[0]} ${L1[1]} ${L2[0]} ${L2[1]}`;
  const rightEdge = `M ${R0[0]} ${R0[1]} Q ${R1[0]} ${R1[1]} ${R2[0]} ${R2[1]}`;
  const centerD = `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
  return { poly, leftEdge, rightEdge, centerD };
}

interface Props {
  turnId: string;
  compact?: boolean;
  onPlay?: () => void;
  showControls?: boolean;
  defaultLines?: boolean;
}

export function TurnPhotoOverlay({ turnId, compact = false, onPlay, showControls = true, defaultLines = true }: Props) {
  const spec = PHOTO_LINES[turnId];
  const [showBest, setShowBest] = useState(defaultLines);
  const [showYours, setShowYours] = useState(defaultLines);
  const [showWidth, setShowWidth] = useState(defaultLines);

  useEffect(() => {
    setShowBest(defaultLines);
    setShowYours(defaultLines);
    setShowWidth(defaultLines);
  }, [defaultLines]);

  if (!spec) return null;

  const baseW: [number, number, number] = spec.ribbonHalfW ?? [54, 30, 12];
  const best = ribbonPath(spec.opt, baseW);
  const actCol = spec.isDanger ? '#ff3d57' : '#ffb300';
  const actD = `M ${spec.act[0][0]} ${spec.act[0][1]} Q ${spec.act[1][0]} ${spec.act[1][1]} ${spec.act[2][0]} ${spec.act[2][1]}`;
  const apexOpt = quadAt(spec.opt, 0.5);
  const apexAct = quadAt(spec.act, 0.5);

  // Keep callout pill safely inside 960x540 bounds
  const midX = Math.max(150, Math.min(810, (apexOpt[0] + apexAct[0]) / 2));
  const midY = Math.max(76, Math.min(460, Math.min(apexOpt[1], apexAct[1]) - 36));
  const noteW = Math.min(340, spec.note.length * 8.4 + 26);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {showControls && !compact && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
            <button type="button" className={`btn btn-sm ${showBest ? 'btn-active' : ''}`} onClick={() => setShowBest((v) => !v)}>
              Best Line
            </button>
            <button type="button" className={`btn btn-sm ${showYours ? 'btn-active' : ''}`} onClick={() => setShowYours((v) => !v)}>
              {spec.isDanger ? 'L9 Crash Line' : 'Your Line'}
            </button>
            <button type="button" className={`btn btn-sm ${showWidth ? 'btn-active' : ''}`} onClick={() => setShowWidth((v) => !v)}>
              2 KW Width
            </button>
          </div>
          {onPlay && (
            <button type="button" className="btn btn-icon" onClick={onPlay} title={`Play ${spec.label} clip`} aria-label={`Play ${spec.label} clip`}>
              <PlayCircle size={14} />
            </button>
          )}
        </div>
      )}

      <div
        className="turn-photo-stage"
        onClick={onPlay}
        title={onPlay ? `Click to play ${spec.label} video clip` : spec.label}
        style={{ cursor: onPlay ? 'pointer' : 'default' }}
      >
        <img src={spec.src} alt={`${spec.label} onboard with racing line`} loading="lazy" />

        <svg viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" className="turn-photo-svg">
          {/* Best Line 2-KW (Kart Width) perspective ribbon drawn directly on the asphalt */}
          {showBest && showWidth && (
            <>
              <path d={best.poly} fill="rgba(0,230,118,0.22)" stroke="none" />
              <path d={best.leftEdge} fill="none" stroke="rgba(0,230,118,0.75)" strokeWidth="2.4" strokeDasharray="10 7" />
              <path d={best.rightEdge} fill="none" stroke="rgba(0,230,118,0.75)" strokeWidth="2.4" strokeDasharray="10 7" />
            </>
          )}

          {/* Best Line center guide + target apex circle */}
          {showBest && (
            <>
              <path d={best.centerD} fill="none" stroke="#00e676" strokeWidth={compact ? 5.5 : 4.5} strokeLinecap="round" />
              <circle cx={apexOpt[0]} cy={apexOpt[1]} r={compact ? 9 : 7} fill="#00e676" stroke="#070a0f" strokeWidth="2.5" />
            </>
          )}

          {/* Your Actual / L9 Crash Line */}
          {showYours && (
            <>
              <path d={actD} fill="none" stroke={actCol} strokeWidth={compact ? 5.5 : 4.5} strokeDasharray="14 9" strokeLinecap="round" />
              <circle cx={apexAct[0]} cy={apexAct[1]} r={compact ? 8 : 6.5} fill={actCol} stroke="#070a0f" strokeWidth="2.2" />
              {!compact && (
                <line x1={apexOpt[0]} y1={apexOpt[1]} x2={apexAct[0]} y2={apexAct[1]} stroke="#f8fafc" strokeWidth="2.2" strokeDasharray="5 4" opacity="0.9" />
              )}
            </>
          )}

          {/* Danger / Dust marker on T4 */}
          {spec.dangerPoint && !compact && (
            <g transform={`translate(${spec.dangerPoint.x}, ${spec.dangerPoint.y})`}>
              <circle r="13" fill="rgba(255,61,87,0.3)" stroke="#ff3d57" strokeWidth="2.5" />
              <text x="0" y="-19" fill="#ff6b7f" fontSize="15" fontWeight="900" textAnchor="middle" stroke="#070a0f" strokeWidth="3.5" paintOrder="stroke">
                {spec.dangerPoint.text}
              </text>
            </g>
          )}

          {/* Clear callout badge */}
          {!compact && (showBest || showYours) && (
            <g transform={`translate(${midX}, ${midY})`}>
              <rect x={-noteW / 2} y="-17" width={noteW} height="30" rx="7" fill="rgba(10,12,16,0.84)" stroke={actCol} strokeWidth="1.6" />
              <text y="3" fill="#f8fafc" fontSize="14.5" fontWeight="700" textAnchor="middle" fontFamily="ui-monospace, monospace">
                {spec.note}
              </text>
            </g>
          )}

          {/* Compact bottom label */}
          {compact && (
            <g>
              <rect x="12" y="486" width="120" height="40" rx="8" fill="rgba(10,12,16,0.82)" />
              <text x="26" y="513" fill="#f8fafc" fontSize="22" fontWeight="800" fontFamily="ui-monospace, monospace">
                {spec.label}
              </text>
            </g>
          )}

          {/* Compact legend pill bottom-right on full view */}
          {!compact && (
            <g transform="translate(944, 520)">
              <rect x="-350" y="-22" width="350" height="28" rx="6" fill="rgba(10,12,16,0.78)" />
              <line x1="-336" y1="-8" x2="-308" y2="-8" stroke="#00e676" strokeWidth="4" />
              <text x="-301" y="-3" fill="#e2e8f0" fontSize="12.5" fontWeight="700">Best (2 KW lane)</text>
              <line x1="-172" y1="-8" x2="-144" y2="-8" stroke={actCol} strokeWidth="4" strokeDasharray="7 4" />
              <text x="-137" y="-3" fill="#e2e8f0" fontSize="12.5" fontWeight="700">{spec.isDanger ? 'L9 Crash path' : 'Your actual path'}</text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
