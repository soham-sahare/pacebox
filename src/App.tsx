import { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, Images, Compass, Trophy, FileCheck2, Sun, Moon, PictureInPicture2, Pin, ArrowLeft, Calendar, AlertTriangle, Award } from 'lucide-react';
import { SESSIONS } from './data/sessions';
import type { ClipRange } from './types/telemetry';
import { findLapForVideoMs, fmtMs, resolveVideoUrl } from './utils/format';
import { PaceBoxLogo } from './components/PaceBoxLogo';
import { VideoPlayer } from './components/VideoPlayer';
import { TrackMap } from './components/TrackMap';
import { TelemetryChart } from './components/TelemetryChart';
import { MsTable } from './components/MsTable';
import { LapCarousel } from './components/LapCarousel';
import { CornerDeepDive } from './components/CornerDeepDive';
import { OverviewAndPlan } from './components/OverviewAndPlan';
import { SessionsByDate } from './components/SessionsByDate';

type Tab = 'sessions' | 'studio' | 'carousels' | 'corners' | 'overview' | 'proofs';
type Theme = 'dark' | 'light';

interface PersistedState {
  sessionId?: string;
  tab?: Tab;
  currentMs?: number;
  selectedLapNo?: number;
  playbackRate?: number;
  loopLap?: boolean;
  lockLap?: boolean;
  prePadSec?: number;
  postPadSec?: number;
  refLapNo?: number;
  manualFloat?: boolean | null;
  scrollY?: number;
  clipRange?: ClipRange | null;
}

const STATE_KEY = 'pacebox_state_v1';

function loadSavedState(): PersistedState {
  try {
    return JSON.parse(localStorage.getItem(STATE_KEY) || '{}') as PersistedState;
  } catch {
    return {};
  }
}

export default function App() {
  const [initial] = useState<PersistedState>(() => loadSavedState());

  const [sessionId, setSessionId] = useState(() => {
    const ok = SESSIONS.some((s) => s.id === initial.sessionId);
    return ok && initial.sessionId ? initial.sessionId : SESSIONS[0].id;
  });
  const session = SESSIONS.find((s) => s.id === sessionId) ?? SESSIONS[0];

  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return (localStorage.getItem('pacebox_theme') as Theme) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('pacebox_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Restore exact tab, lap, millisecond timestamp, buffer, speed, float state & scroll offset on refresh
  const [tab, setTab] = useState<Tab>(() => {
    const valid: Tab[] = ['sessions', 'studio', 'carousels', 'corners', 'overview', 'proofs'];
    return initial.tab && valid.includes(initial.tab) ? initial.tab : 'sessions';
  });
  const [currentMs, setCurrentMs] = useState<number>(() =>
    typeof initial.currentMs === 'number' && Number.isFinite(initial.currentMs) ? initial.currentMs : 279687
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem('pacebox_muted') !== 'false';
    } catch {
      return true;
    }
  });
  const [playbackRate, setPlaybackRate] = useState<number>(() => initial.playbackRate ?? 1);
  const [loopLap, setLoopLap] = useState<boolean>(() => initial.loopLap ?? false);
  const [lockLap, setLockLap] = useState<boolean>(() => initial.lockLap ?? true);
  const [prePadSec, setPrePadSec] = useState<number>(() => initial.prePadSec ?? 0);
  const [postPadSec, setPostPadSec] = useState<number>(() => initial.postPadSec ?? 0);
  const [selectedLapNo, setSelectedLapNo] = useState<number>(() => initial.selectedLapNo ?? 6);
  const [refLapNo, setRefLapNo] = useState<number>(() => initial.refLapNo ?? 6);
  const [clipRange, setClipRange] = useState<ClipRange | null>(() => initial.clipRange ?? null);
  const [trackLen, setTrackLen] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(`pacebox_len_${session.id}`));
      return [650, 750, 850, 950].includes(saved) ? saved : (session.trackLengthMeters ?? 850);
    } catch {
      return session.trackLengthMeters ?? 850;
    }
  });

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(`pacebox_len_${session.id}`));
      setTrackLen([650, 750, 850, 950].includes(saved) ? saved : (session.trackLengthMeters ?? 850));
    } catch {
      setTrackLen(session.trackLengthMeters ?? 850);
    }
  }, [session.id, session.trackLengthMeters]);

  const handleChangeTrackLen = useCallback(
    (len: number) => {
      setTrackLen(len);
      try {
        localStorage.setItem(`pacebox_len_${session.id}`, String(len));
      } catch {
        // ignore storage errors
      }
    },
    [session.id]
  );

  const [manualFloat, setManualFloat] = useState<boolean | null>(() =>
    initial.manualFloat === undefined ? null : initial.manualFloat
  );
  const [scrolledPast, setScrolledPast] = useState(() => (initial.scrollY ?? 0) > 340);
  const [localVideoUrls, setLocalVideoUrls] = useState<Record<string, string>>({});
  const [videoMissing, setVideoMissing] = useState(false);

  const effectiveVideoSrc = localVideoUrls[session.id] ?? resolveVideoUrl(session.videoSrc);

  useEffect(() => {
    setVideoMissing(false);
  }, [effectiveVideoSrc]);

  const handleLoadLocalFile = useCallback(
    (file: File) => {
      const url = URL.createObjectURL(file);
      setLocalVideoUrls((prev) => {
        if (prev[session.id]) URL.revokeObjectURL(prev[session.id]);
        return { ...prev, [session.id]: url };
      });
      setVideoMissing(false);
    },
    [session.id]
  );

  // Restore exact page scroll position once after mount
  useEffect(() => {
    if (typeof initial.scrollY === 'number' && initial.scrollY > 0) {
      const y = initial.scrollY;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => window.scrollTo({ top: y, behavior: 'auto' }));
      });
    }
  }, [initial.scrollY]);

  // Persist complete UI & video position across refreshes (throttled during playback + flushed on unload)
  const latestStateRef = useRef<PersistedState>({});
  latestStateRef.current = {
    sessionId,
    tab,
    currentMs,
    selectedLapNo,
    playbackRate,
    loopLap,
    lockLap,
    prePadSec,
    postPadSec,
    refLapNo,
    manualFloat,
    clipRange,
    scrollY: typeof window !== 'undefined' ? Math.round(window.scrollY) : 0,
  };

  useEffect(() => {
    const save = () => {
      try {
        localStorage.setItem(STATE_KEY, JSON.stringify({ ...latestStateRef.current, scrollY: Math.round(window.scrollY) }));
      } catch {
        // ignore storage errors
      }
    };
    const t = window.setTimeout(save, 180);
    window.addEventListener('beforeunload', save);
    document.addEventListener('visibilitychange', save);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('beforeunload', save);
      document.removeEventListener('visibilitychange', save);
    };
  }, [sessionId, tab, Math.round(currentMs / 250), selectedLapNo, playbackRate, loopLap, lockLap, prePadSec, postPadSec, refLapNo, manualFloat, clipRange]);

  useEffect(() => {
    let scrollTimer = 0;
    const onScroll = () => {
      setScrolledPast(window.scrollY > 340);
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        try {
          localStorage.setItem(STATE_KEY, JSON.stringify({ ...latestStateRef.current, scrollY: Math.round(window.scrollY) }));
        } catch {
          // ignore
        }
      }, 150);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(scrollTimer);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const inSession = tab !== 'sessions';
  const isFloating = inSession && (manualFloat !== null ? manualFloat : tab !== 'studio' || scrolledPast);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const selectedLapObj = session.laps.find((l) => l.lapNumber === selectedLapNo);
  const activeLap = lockLap && selectedLapObj ? selectedLapObj : findLapForVideoMs(session.laps, currentMs);
  const boundStartMs = clipRange
    ? Math.max(0, clipRange.startMs)
    : lockLap
      ? Math.max(0, activeLap.startMs - prePadSec * 1000)
      : 0;
  const boundEndMs = clipRange
    ? Math.min(session.videoDurationMs - 20, clipRange.endMs)
    : lockLap
      ? Math.min(session.videoDurationMs - 20, activeLap.endMs + postPadSec * 1000)
      : session.videoDurationMs - 20;
  const lapData = session.laps100ms[String(activeLap.lapNumber)] ?? null;
  const refData = refLapNo > 0 ? (session.laps100ms[String(refLapNo)] ?? null) : null;

  const handleSelectSession = useCallback((id: string) => {
    setSessionId(id);
    const target = SESSIONS.find((s) => s.id === id);
    if (target) {
      const pbLap = target.laps.find((l) => l.durMs === target.bestLapMs) ?? target.laps[0];
      if (pbLap) {
        setSelectedLapNo(pbLap.lapNumber);
        setCurrentMs(pbLap.startMs);
      }
    }
    setManualFloat(null);
    setClipRange(null);
    setTab('studio');
    window.scrollTo({ top: 0 });
  }, []);

  const seekMs = useCallback(
    (ms: number) => {
      const clamped = Math.max(boundStartMs, Math.min(boundEndMs, ms));
      setCurrentMs(clamped);
      if (videoRef.current) videoRef.current.currentTime = clamped / 1000;
    },
    [boundStartMs, boundEndMs]
  );

  const jumpToVideoMs = useCallback(
    (ms: number, clip?: ClipRange) => {
      const targetLap = findLapForVideoMs(session.laps, ms);
      setSelectedLapNo(targetLap.lapNumber);
      if (clip) {
        const cStart = Math.max(0, clip.startMs);
        const cEnd = Math.min(session.videoDurationMs - 20, clip.endMs);
        setClipRange({ label: clip.label, startMs: cStart, endMs: cEnd });
        const clamped = Math.max(cStart, Math.min(cEnd, ms));
        setCurrentMs(clamped);
        if (videoRef.current) videoRef.current.currentTime = clamped / 1000;
        return;
      }
      setClipRange(null);
      const lo = lockLap ? Math.max(0, targetLap.startMs - prePadSec * 1000) : 0;
      const hi = lockLap ? Math.min(session.videoDurationMs - 20, targetLap.endMs + postPadSec * 1000) : session.videoDurationMs - 20;
      const clamped = Math.max(lo, Math.min(hi, ms));
      setCurrentMs(clamped);
      if (videoRef.current) videoRef.current.currentTime = clamped / 1000;
    },
    [session.laps, session.videoDurationMs, lockLap, prePadSec, postPadSec]
  );

  const jumpVideoFromElsewhere = useCallback(
    (ms: number, clip?: ClipRange) => {
      const startTarget = clip ? clip.startMs : ms;
      jumpToVideoMs(startTarget, clip);
      if (videoRef.current && videoRef.current.paused) {
        videoRef.current.play().catch(() => {});
      }
    },
    [jumpToVideoMs]
  );

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      if ((clipRange || lockLap) && v.currentTime * 1000 >= boundEndMs - 30) {
        v.currentTime = boundStartMs / 1000;
        setCurrentMs(boundStartMs);
      }
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [clipRange, lockLap, boundStartMs, boundEndMs]);

  const toggleMute = useCallback(() => {
    setIsMuted((m) => {
      const next = !m;
      if (videoRef.current) videoRef.current.muted = next;
      try {
        localStorage.setItem('pacebox_muted', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = isMuted;
  }, [isMuted]);

  const handleToggleFloat = useCallback(() => {
    if (isFloating) {
      setManualFloat(false);
      if (tab === 'studio') window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setManualFloat(true);
    }
  }, [isFloating, tab]);

  useEffect(() => {
    if (tab === 'studio' && !scrolledPast && manualFloat === false) {
      setManualFloat(null);
    }
  }, [tab, scrolledPast, manualFloat]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const applyInitialTime = () => {
      if (Math.abs(v.currentTime * 1000 - currentMs) > 250) {
        v.currentTime = currentMs / 1000;
      }
      v.playbackRate = playbackRate;
      v.muted = isMuted;
    };
    if (v.readyState >= 1) {
      applyInitialTime();
    } else {
      v.addEventListener('loadedmetadata', applyInitialTime, { once: true });
    }
    let raf = 0;
    const tick = () => {
      const ms = v.currentTime * 1000;
      if ((clipRange || lockLap) && !v.paused && ms >= boundEndMs - 15) {
        if (loopLap) {
          v.currentTime = boundStartMs / 1000;
          setCurrentMs(boundStartMs);
        } else {
          v.pause();
          v.currentTime = boundEndMs / 1000;
          setCurrentMs(boundEndMs);
          return;
        }
      } else if (loopLap && !v.paused && ms >= activeLap.endMs - 20) {
        v.currentTime = activeLap.startMs / 1000;
        setCurrentMs(activeLap.startMs);
      } else {
        setCurrentMs(ms);
      }
      if (!v.paused) raf = requestAnimationFrame(tick);
    };
    const onPlay = () => {
      setIsPlaying(true);
      raf = requestAnimationFrame(tick);
    };
    const onPause = () => {
      setIsPlaying(false);
      cancelAnimationFrame(raf);
      setCurrentMs(v.currentTime * 1000);
    };
    const onSeeked = () => setCurrentMs(v.currentTime * 1000);
    v.addEventListener('play', onPlay);
    v.addEventListener('pause', onPause);
    v.addEventListener('seeked', onSeeked);
    return () => {
      cancelAnimationFrame(raf);
      v.removeEventListener('play', onPlay);
      v.removeEventListener('pause', onPause);
      v.removeEventListener('seeked', onSeeked);
    };
  }, [clipRange, loopLap, lockLap, boundStartMs, boundEndMs, activeLap.startMs, activeLap.endMs]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (!inSession) return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekMs(currentMs + (e.shiftKey ? 1000 : 1000 / session.fps));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekMs(currentMs - (e.shiftKey ? 1000 : 1000 / session.fps));
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        toggleMute();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inSession, currentMs, togglePlay, toggleMute, seekMs, session.fps]);

  const hidePlayer = !inSession || (tab !== 'studio' && !isFloating);

  return (
    <div>
      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <PaceBoxLogo size={28} />
            <div style={{ minWidth: 0 }}>
              <h1>{inSession ? `${session.track} · ${session.category}` : 'PaceBox'}</h1>
              <div className="brand-sub">
                {inSession ? (
                  <>
                    <span className="mono">{session.dateDisplay} &middot; {session.timeDisplay}</span>
                    <span>&middot;</span>
                    <span>{session.driver}</span>
                    <span>&middot;</span>
                    <strong className="mono c-green" title="Personal Best">{session.bestLapStr}</strong>
                    <span className="muted">(PB — Personal Best)</span>
                  </>
                ) : (
                  <span>Minimal karting telemetry &amp; onboard review</span>
                )}
              </div>
            </div>
          </div>

          <div className="header-actions">
            {inSession && (
              <>
                <button
                  className="btn btn-icon"
                  onClick={() => {
                    if (videoRef.current && !videoRef.current.paused) videoRef.current.pause();
                    setTab('sessions');
                  }}
                  title="Back to All Sessions"
                  aria-label="Back to All Sessions"
                >
                  <ArrowLeft size={14} />
                </button>
                <button
                  className={`btn btn-icon ${isFloating ? 'btn-active' : ''}`}
                  onClick={handleToggleFloat}
                  title={isFloating ? 'Dock video player' : 'Float video window'}
                  aria-label={isFloating ? 'Dock video player' : 'Float video window'}
                >
                  {isFloating ? <Pin size={14} /> : <PictureInPicture2 size={14} />}
                </button>
                <div className="header-clock">
                  <div className="hc-item">
                    <span className="hc-lbl">Video</span>
                    <span className="hc-val mono">{fmtMs(currentMs)}</span>
                  </div>
                  <div className="hc-item" style={{ borderLeft: '1px solid var(--border)', paddingLeft: 10 }}>
                    <span className="hc-lbl">Lap</span>
                    <span className={`hc-val mono ${activeLap.lapNumber === 6 ? 'c-green' : activeLap.lapNumber === 9 ? 'c-red' : ''}`}>
                      {activeLap.label}
                    </span>
                  </div>
                </div>
              </>
            )}

            <button
              className="btn btn-icon"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </button>
          </div>
        </div>

        {inSession && (
          <nav className="tabs-bar">
            <button className={`tab-btn ${tab === 'studio' ? 'active' : ''}`} onClick={() => setTab('studio')}>
              <Activity size={13} /> Studio
            </button>
            <button className={`tab-btn ${tab === 'carousels' ? 'active' : ''}`} onClick={() => setTab('carousels')}>
              <Images size={13} /> Laps 1–11
            </button>
            <button className={`tab-btn ${tab === 'corners' ? 'active' : ''}`} onClick={() => setTab('corners')}>
              <Compass size={13} /> Corners
            </button>
            <button className={`tab-btn ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>
              <Trophy size={13} /> Sectors &amp; Plan
            </button>
            <button className={`tab-btn ${tab === 'proofs' ? 'active' : ''}`} onClick={() => setTab('proofs')}>
              <FileCheck2 size={13} /> Proofs
            </button>
            <button className="tab-btn" onClick={() => { if (videoRef.current) videoRef.current.pause(); setTab('sessions'); }}>
              <Calendar size={13} /> All Sessions ({SESSIONS.length})
            </button>
          </nav>
        )}
      </header>

      <main className="main-wrap">
        {tab === 'sessions' && (
          <SessionsByDate
            sessions={SESSIONS}
            activeSessionId={session.id}
            onSelectSession={handleSelectSession}
          />
        )}

        {/* Keep Studio & single VideoPlayer DOM node mounted once a session is open */}
        <div style={!inSession ? { display: 'none' } : undefined}>
          {tab === 'studio' && (
            <div className="lap-strip">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {session.laps.map((l) => (
                  <button
                    key={l.id}
                    className={`lap-chip ${activeLap.id === l.id ? 'active' : ''} ${l.lapNumber === 6 ? 'chip-pb' : ''} ${l.lapNumber === 9 ? 'chip-crash' : ''}`}
                    onClick={() => jumpToVideoMs(l.startMs)}
                  >
                    {l.label}
                    {l.lapNumber === 6 && <Award size={11} style={{ marginLeft: 3, verticalAlign: -1 }} aria-label="Personal Best" />}
                    {l.lapNumber === 9 && <AlertTriangle size={11} style={{ marginLeft: 3, verticalAlign: -1 }} aria-label="Incident" />}
                    {l.lapNumber >= 1 && l.lapNumber <= 10 ? ` · ${(l.durMs / 1000).toFixed(2)}` : ''}
                  </button>
                ))}
              </div>
              <div className="vc-group">
                <span className="muted" style={{ fontSize: 11, fontWeight: 600 }}>Buffer:</span>
                {[0, 5, 10].map((sec) => (
                  <button
                    key={sec}
                    className={`btn mono ${lockLap && prePadSec === sec && postPadSec === sec ? 'btn-active' : ''}`}
                    onClick={() => {
                      setClipRange(null);
                      setLockLap(true);
                      setPrePadSec(sec);
                      setPostPadSec(sec);
                    }}
                  >
                    {sec === 0 ? '0s' : `±${sec}s`}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="cockpit" style={tab !== 'studio' ? { display: 'block' } : undefined}>
            {tab === 'studio' && isFloating && (
              <div className="vid-placeholder">
                <PictureInPicture2 size={22} />
                <strong style={{ color: 'var(--text)', fontSize: 13.5 }}>Video is floating</strong>
                <span style={{ fontSize: 12 }}>Drag its title bar, resize SM / MD / LG, or dock it back here.</span>
                <button className="btn btn-primary" onClick={() => { setManualFloat(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                  Dock Video
                </button>
              </div>
            )}

            <div style={hidePlayer ? { display: 'none' } : undefined}>
              <VideoPlayer
                videoRef={videoRef}
                videoSrc={effectiveVideoSrc}
                sessionDate={`${session.dateDisplay} · ${session.timeDisplay}`}
                fps={session.fps}
                currentMs={currentMs}
                activeLap={activeLap}
                isPlaying={isPlaying}
                isMuted={isMuted}
                playbackRate={playbackRate}
                loopLap={loopLap}
                lockLap={lockLap}
                clipRange={clipRange}
                onClearClip={() => setClipRange(null)}
                prePadSec={prePadSec}
                postPadSec={postPadSec}
                boundStartMs={boundStartMs}
                boundEndMs={boundEndMs}
                isFloating={isFloating}
                onToggleFloat={handleToggleFloat}
                onTogglePlay={togglePlay}
                onToggleMute={toggleMute}
                onToggleLock={() => {
                  setClipRange(null);
                  setLockLap((v) => !v);
                }}
                onChangePrePad={setPrePadSec}
                onChangePostPad={setPostPadSec}
                onSeekMs={seekMs}
                onJumpVideo={jumpToVideoMs}
                onChangeRate={setPlaybackRate}
                onToggleLoop={() => setLoopLap((v) => !v)}
                onLoadLocalFile={handleLoadLocalFile}
                videoMissing={videoMissing}
                onVideoError={() => setVideoMissing(true)}
                onVideoLoaded={() => setVideoMissing(false)}
              />
            </div>

            {tab === 'studio' && (
              <TrackMap
                corners={session.corners}
                activeLap={activeLap}
                sessionDate={session.dateDisplay}
                currentMs={currentMs}
                onSeekMs={jumpToVideoMs}
              />
            )}
          </div>

          {tab === 'studio' && (
            <>
              <TelemetryChart
                activeLap={activeLap}
                sessionDate={`${session.dateDisplay} · ${session.timeDisplay}`}
                trackLengthMeters={trackLen}
                lapData={lapData}
                refData={refData}
                refLapNo={refLapNo}
                yaw100ms={session.l6Yaw100ms}
                currentMs={currentMs}
                onSeekMs={seekMs}
                onChangeRefLap={setRefLapNo}
              />

              <MsTable
                activeLap={activeLap}
                lapData={lapData}
                refData={refData}
                refLapNo={refLapNo}
                yaw100ms={session.l6Yaw100ms}
                l9Micro60fps={session.l9Micro60fps}
                currentMs={currentMs}
                onSeekMs={jumpToVideoMs}
              />
            </>
          )}
        </div>

        {tab === 'carousels' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="callout">
              <strong>{session.dateDisplay} &middot; {session.timeDisplay}</strong> — Individual frames with bottom dot markers. Tap <strong>Play</strong> on any slide to scrub the floating video to that millisecond.
            </div>
            {session.laps.map((l) => (
              <LapCarousel
                key={l.id}
                title={l.title}
                sessionDate={`${session.dateDisplay} · ${session.timeDisplay}`}
                trackLengthMeters={trackLen}
                slides={l.slides}
                lap={l}
                onJumpVideo={jumpVideoFromElsewhere}
              />
            ))}
          </div>
        )}

        {tab === 'corners' && <CornerDeepDive session={session} onJumpVideo={jumpVideoFromElsewhere} />}
        {tab === 'overview' && (
          <OverviewAndPlan
            session={session}
            trackLen={trackLen}
            onChangeTrackLen={handleChangeTrackLen}
            onJumpVideo={jumpVideoFromElsewhere}
          />
        )}
        {tab === 'proofs' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 16 }}>
            <LapCarousel
              title="RaceFacer Proofs & Aerial Map"
              sessionDate={`${session.dateDisplay} · ${session.timeDisplay}`}
              slides={session.proofs}
            />
            <LapCarousel
              title="Side-by-Side Corner & Sync Proofs"
              sessionDate={`${session.dateDisplay} · ${session.timeDisplay}`}
              slides={session.comparisons}
            />
          </div>
        )}
      </main>
    </div>
  );
}
