import { useEffect, useRef, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, Repeat, Zap, PictureInPicture2, Minimize2, Maximize2, Pin, Volume2, VolumeX, Lock, Unlock, Upload } from 'lucide-react';
import type { ClipRange, LapRecord } from '../types/telemetry';
import { fmtMs, zoneForRelMs } from '../utils/format';
import { Select } from './Select';

interface Props {
  videoRef: React.RefObject<HTMLVideoElement>;
  videoSrc: string;
  sessionDate: string;
  fps: number;
  currentMs: number;
  activeLap: LapRecord;
  isPlaying: boolean;
  isMuted: boolean;
  playbackRate: number;
  loopLap: boolean;
  lockLap: boolean;
  clipRange: ClipRange | null;
  onClearClip: () => void;
  prePadSec: number;
  postPadSec: number;
  boundStartMs: number;
  boundEndMs: number;
  isFloating: boolean;
  onToggleFloat: () => void;
  onTogglePlay: () => void;
  onToggleMute: () => void;
  onToggleLock: () => void;
  onChangePrePad: (sec: number) => void;
  onChangePostPad: (sec: number) => void;
  onSeekMs: (ms: number) => void;
  onJumpVideo: (ms: number, clip?: import('../types/telemetry').ClipRange) => void;
  onChangeRate: (rate: number) => void;
  onToggleLoop: () => void;
  onLoadLocalFile: (file: File) => void;
  videoMissing: boolean;
  onVideoError: () => void;
  onVideoLoaded: () => void;
}

const RATES = [0.1, 0.25, 0.5, 1, 1.5, 2];
type FloatSize = 'sm' | 'md' | 'lg';

export function VideoPlayer({
  videoRef,
  videoSrc,
  sessionDate,
  fps,
  currentMs,
  activeLap,
  isPlaying,
  isMuted,
  playbackRate,
  loopLap,
  lockLap,
  clipRange,
  onClearClip,
  prePadSec,
  postPadSec,
  boundStartMs,
  boundEndMs,
  isFloating,
  onToggleFloat,
  onTogglePlay,
  onToggleMute,
  onToggleLock,
  onChangePrePad,
  onChangePostPad,
  onSeekMs,
  onJumpVideo,
  onChangeRate,
  onToggleLoop,
  onLoadLocalFile,
  videoMissing,
  onVideoError,
  onVideoLoaded,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const frameMs = 1000 / fps;
  const relMs = Math.max(0, currentMs - activeLap.startMs);
  const [zoneName] = zoneForRelMs(relMs, activeLap.lapNumber);

  const [size, setSize] = useState<FloatSize>('md');
  const [minimized, setMinimized] = useState(false);
  // Default floating anchor: bottom-right with clean margin
  const [pos, setPos] = useState<{ right: number; bottom: number }>({ right: 20, bottom: 20 });
  const dragRef = useRef<{ sx: number; sy: number; sr: number; sb: number } | null>(null);

  useEffect(() => {
    if (!isFloating) setMinimized(false);
  }, [isFloating]);

  const onDragStart = (e: React.PointerEvent) => {
    if (!isFloating) return;
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = { sx: e.clientX, sy: e.clientY, sr: pos.right, sb: pos.bottom };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onDragMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.sx;
    const dy = e.clientY - dragRef.current.sy;
    const maxR = Math.max(10, window.innerWidth - 220);
    const maxB = Math.max(10, window.innerHeight - 90);
    setPos({
      right: Math.max(8, Math.min(maxR, dragRef.current.sr - dx)),
      bottom: Math.max(8, Math.min(maxB, dragRef.current.sb - dy)),
    });
  };
  const onDragEnd = () => {
    dragRef.current = null;
  };

  const floatStyle = isFloating
    ? ({ right: `${pos.right}px`, bottom: `${pos.bottom}px` } as React.CSSProperties)
    : undefined;

  const rangeSpan = Math.max(100, boundEndMs - boundStartMs);
  const pct = (ms: number) => Math.max(0, Math.min(100, ((ms - boundStartMs) / rangeSpan) * 100));
  const lapLeftPct = pct(clipRange ? clipRange.startMs : activeLap.startMs);
  const lapWidthPct = Math.max(0, pct(clipRange ? clipRange.endMs : activeLap.endMs) - lapLeftPct);

  const onScrubClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / (r.width || 1)));
    onSeekMs(boundStartMs + ratio * rangeSpan);
  };

  return (
    <div
      className={`vid-card ${isFloating ? `vid-floating size-${size}` : ''}`}
      style={floatStyle}
    >
      {/* Minimal floating/docked window title bar */}
      <div
        className="vid-titlebar"
        onPointerDown={onDragStart}
        onPointerMove={onDragMove}
        onPointerUp={onDragEnd}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
          <span className="mac-dots">
            <span className="mac-dot md-red" />
            <span className="mac-dot md-amb" />
            <span className="mac-dot md-grn" />
          </span>
          <span className="mono" style={{ fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {isFloating ? 'Floating' : 'Onboard'} &middot;{' '}
            <span className={activeLap.lapNumber === 6 ? 'c-green' : activeLap.lapNumber === 9 ? 'c-red' : 'c-cyan'}>
              {activeLap.label}
            </span>{' '}
            <span className="muted">&middot; {sessionDate}</span>
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {isFloating && (
            <>
              {(['sm', 'md', 'lg'] as FloatSize[]).map((sz) => (
                <button
                  key={sz}
                  className={`btn btn-icon mono ${size === sz ? 'btn-active' : ''}`}
                  style={{ fontSize: 10, padding: '3px 7px' }}
                  onClick={() => setSize(sz)}
                  title={`Window size: ${sz.toUpperCase()}`}
                >
                  {sz.toUpperCase()}
                </button>
              ))}
              <button
                className="btn btn-icon"
                onClick={() => setMinimized((m) => !m)}
                title={minimized ? 'Expand player' : 'Minimize player'}
              >
                {minimized ? <Maximize2 size={12} /> : <Minimize2 size={12} />}
              </button>
            </>
          )}
          <button
            className={`btn btn-icon ${isFloating ? 'btn-active' : ''}`}
            onClick={onToggleFloat}
            title={isFloating ? 'Dock back into cockpit' : 'Float video window'}
            aria-label={isFloating ? 'Dock video window' : 'Float video window'}
          >
            {isFloating ? <Pin size={13} /> : <PictureInPicture2 size={13} />}
          </button>
        </div>
      </div>

      {/* Video surface stays mounted so playback & timestamp NEVER glitch */}
      <div className="vid-shell" style={minimized ? { display: 'none' } : undefined}>
        <video
          ref={videoRef}
          src={videoSrc}
          muted={isMuted}
          preload="metadata"
          playsInline
          onClick={onTogglePlay}
          onError={onVideoError}
          onLoadedMetadata={onVideoLoaded}
          style={{ cursor: 'pointer', opacity: videoMissing ? 0.15 : 1 }}
        />
        {videoMissing && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              padding: 16,
              textAlign: 'center',
              background: 'rgba(11,11,13,0.88)',
              color: '#f5f5f7',
            }}
          >
            <strong style={{ fontSize: 13 }}>Remote video not configured (404)</strong>
            <span style={{ fontSize: 11.5, color: '#a1a1aa', maxWidth: 340 }}>
              Set <code className="mono">VITE_VIDEO_BASE_URL</code> in Vercel (Cloudflare R2 / S3) or open your local MP4 directly below — zero upload required.
            </span>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={13} /> Open local MP4
            </button>
          </div>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="video/mp4,video/quicktime,video/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onLoadLocalFile(f);
            e.target.value = '';
          }}
        />
        <div className="vid-hud">
          <div className="hud-pill mono">
            <strong className={activeLap.lapNumber === 6 ? 'c-green' : activeLap.lapNumber === 9 ? 'c-red' : 'c-cyan'}>
              {activeLap.label}
            </strong>{' '}
            &middot; {zoneName}
          </div>
          <div className="hud-pill mono" style={{ textAlign: 'right' }}>
            <span className="c-amber">{fmtMs(currentMs)}</span>
            {!isFloating && (
              <span style={{ fontSize: 9.5, display: 'block', opacity: 0.78 }}>
                +{relMs.toFixed(0)} ms &middot; {playbackRate}×
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Bounded Lap / Clip Scrubber Bar */}
      <div className="vid-range-bar" style={minimized ? { display: 'none' } : undefined}>
        <div className="vid-scrubber" onClick={onScrubClick} title="Click to seek inside active window">
          {!clipRange && lockLap && (prePadSec > 0 || postPadSec > 0) && (
            <div className="vid-scrub-pad" style={{ left: 0, width: '100%' }} />
          )}
          <div className="vid-scrub-lap" style={{ left: `${lapLeftPct}%`, width: `${lapWidthPct}%` }} />
          <div className="vid-scrub-fill" style={{ width: `${pct(currentMs)}%` }} />
        </div>
        <div className="vid-scrub-labels mono">
          <span>
            {fmtMs(boundStartMs)}{!clipRange && lockLap && prePadSec > 0 ? ` (-${prePadSec}s)` : ''}
          </span>
          <span className={clipRange ? 'c-green' : lockLap ? 'c-cyan' : 'muted'} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            {clipRange ? (
              <>
                Clip: {clipRange.label}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onClearClip();
                  }}
                  title="Expand back to full lap"
                  aria-label="Expand back to full lap"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--muted)',
                    cursor: 'pointer',
                    fontSize: 11,
                    lineHeight: 1,
                    padding: '0 2px',
                  }}
                >
                  ×
                </button>
              </>
            ) : lockLap ? (
              `Locked: ${activeLap.label}`
            ) : (
              'Full Video (Unlocked)'
            )}
          </span>
          <span>
            {fmtMs(boundEndMs)}{!clipRange && lockLap && postPadSec > 0 ? ` (+${postPadSec}s)` : ''}
          </span>
        </div>
      </div>

      <div className="vid-controls">
        <div className="vc-group">
          <button
            className="btn btn-primary btn-icon"
            onClick={onTogglePlay}
            title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
          >
            {isPlaying ? <Pause size={14} /> : <Play size={14} />}
          </button>
          <button className="btn mono" onClick={() => onSeekMs(currentMs - 1000)} title="Back 1 second">-1s</button>
          {!isFloating && (
            <button className="btn mono" onClick={() => onSeekMs(currentMs - 100)} title="Back 100 milliseconds">-100ms</button>
          )}
          <button className="btn btn-icon" onClick={() => onSeekMs(currentMs - frameMs)} title="Previous frame (~16.7 ms)" aria-label="Previous frame">
            <SkipBack size={13} />
          </button>
          <button className="btn btn-icon" onClick={() => onSeekMs(currentMs + frameMs)} title="Next frame (~16.7 ms)" aria-label="Next frame">
            <SkipForward size={13} />
          </button>
          {!isFloating && (
            <button className="btn mono" onClick={() => onSeekMs(currentMs + 100)} title="Forward 100 milliseconds">+100ms</button>
          )}
          <button className="btn mono" onClick={() => onSeekMs(currentMs + 1000)} title="Forward 1 second">+1s</button>
        </div>

        <div className="vc-group">
          <button
            className={`btn btn-icon ${isMuted ? 'btn-crash' : ''}`}
            onClick={onToggleMute}
            title={isMuted ? 'Unmute audio (M)' : 'Mute audio (M)'}
            aria-label={isMuted ? 'Unmute video' : 'Mute video'}
          >
            {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
          <Select
            value={playbackRate}
            onChange={onChangeRate}
            ariaLabel="Playback speed"
            direction={isFloating ? 'up' : 'down'}
            align="right"
            compact={isFloating}
            options={RATES.map((r) => ({ value: r, label: `${r}x` }))}
          />
          <button
            className={`btn btn-icon ${lockLap ? 'btn-active' : ''}`}
            onClick={onToggleLock}
            title={lockLap ? `Locked to ${activeLap.label} (click to unlock full video)` : 'Unlocked — click to lock to active lap'}
            aria-label={lockLap ? 'Unlock lap playback' : 'Lock lap playback'}
          >
            {lockLap ? <Lock size={13} /> : <Unlock size={13} />}
          </button>
          {lockLap && !isFloating && (
            <>
              <Select
                value={prePadSec}
                onChange={onChangePrePad}
                ariaLabel="Pre-roll before lap start"
                title="Extra time before lap S/F (Start/Finish)"
                options={[
                  { value: 0, label: 'Start: 0s' },
                  { value: 5, label: 'Start: -5s' },
                  { value: 10, label: 'Start: -10s' },
                ]}
              />
              <Select
                value={postPadSec}
                onChange={onChangePostPad}
                ariaLabel="Post-roll after lap end"
                title="Extra time after lap S/F (Start/Finish)"
                align="right"
                options={[
                  { value: 0, label: 'End: 0s' },
                  { value: 5, label: 'End: +5s' },
                  { value: 10, label: 'End: +10s' },
                ]}
              />
            </>
          )}
          <button
            className={`btn btn-icon ${loopLap ? 'btn-active' : ''}`}
            onClick={onToggleLoop}
            title={loopLap ? 'Loop ON (click to disable)' : 'Loop active lap window'}
            aria-label="Loop active lap window"
          >
            <Repeat size={13} />
          </button>
          <button
            className="btn btn-icon btn-crash"
            onClick={() => onJumpVideo(444289, { label: 'L9 Impact', startMs: 442290, endMs: 446000 })}
            title="Play Lap 9 barrier impact clip (07:22.290 – 07:26.000)"
            aria-label="Play Lap 9 impact clip"
          >
            <Zap size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
