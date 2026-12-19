import { useMemo, useState } from 'react';
import { Calendar, MapPin, ArrowUpDown, ChevronRight, Clock, Plus } from 'lucide-react';
import type { SessionData } from '../types/telemetry';
import { groupSessionsByDate, sortSessionsByDate, type DateSortOrder } from '../data/sessions';
import { fmtLap } from '../utils/format';
import { Select } from './Select';

interface Props {
  sessions: SessionData[];
  activeSessionId: string;
  onSelectSession: (id: string) => void;
}

export function SessionsByDate({ sessions, activeSessionId, onSelectSession }: Props) {
  const [selectedDate, setSelectedDate] = useState<string>('all');
  const [selectedVenue, setSelectedVenue] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [order, setOrder] = useState<DateSortOrder>('newest');

  const venues = useMemo(() => Array.from(new Set(sessions.map((s) => s.track))).sort(), [sessions]);
  const dates = useMemo(
    () => Array.from(new Set(sortSessionsByDate(sessions, 'newest').map((s) => s.dateIso.slice(0, 10)))),
    [sessions]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sessions.filter((s) => {
      if (selectedDate !== 'all' && s.dateIso.slice(0, 10) !== selectedDate) return false;
      if (selectedVenue !== 'all' && s.track !== selectedVenue) return false;
      if (q && !`${s.dateDisplay} ${s.track} ${s.category} ${s.driver} ${s.videoSourceName} ${s.bestLapStr}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [sessions, selectedDate, selectedVenue, query]);

  const groups = useMemo(() => groupSessionsByDate(filtered, order), [filtered, order]);

  return (
    <div className="selector-shell">
      <div className="selector-hero">
        <h2>Select Session</h2>
        <p>Choose a date and venue to open synced onboard video, lap splits, and corner telemetry.</p>
      </div>

      {/* Minimal filter bar: Date, Venue, Search, Sort */}
      <div className="filter-row">
        <Select
          value={selectedDate}
          onChange={setSelectedDate}
          ariaLabel="Filter by date"
          fullWidth
          options={[
            { value: 'all', label: `All Dates (${dates.length})` },
            ...dates.map((d) => ({
              value: d,
              label: sessions.find((s) => s.dateIso.startsWith(d))?.dateDisplay ?? d,
            })),
          ]}
        />

        <Select
          value={selectedVenue}
          onChange={setSelectedVenue}
          ariaLabel="Filter by venue"
          fullWidth
          options={[
            { value: 'all', label: `All Venues (${venues.length})` },
            ...venues.map((v) => ({ value: v, label: v })),
          ]}
        />

        <input
          type="text"
          className="ctrl-sel"
          placeholder="Search driver, lap, video..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <button
          className="btn btn-icon"
          onClick={() => setOrder((o) => (o === 'newest' ? 'oldest' : 'newest'))}
          title={order === 'newest' ? 'Sorted Newest First (click for Oldest First)' : 'Sorted Oldest First (click for Newest First)'}
          aria-label="Toggle date sort order"
        >
          <ArrowUpDown size={14} />
        </button>
      </div>

      {/* Date-grouped session list */}
      {groups.length === 0 ? (
        <div className="card muted" style={{ textAlign: 'center', padding: 32 }}>
          No sessions match those filters.
        </div>
      ) : (
        groups.map((g) => (
          <div key={g.dateKey} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px', fontSize: 12 }}>
              <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                <Calendar size={13} className="muted" /> {g.dateDisplay}
              </span>
              <span className="mono muted">
                {g.sessions.length} session{g.sessions.length === 1 ? '' : 's'} &middot; Best {fmtLap(g.bestLapMs / 1000)}
              </span>
            </div>

            {g.sessions.map((s) => {
              const isActive = s.id === activeSessionId;
              return (
                <div
                  key={s.id}
                  className={`session-row-card ${isActive ? 'active' : ''}`}
                  onClick={() => onSelectSession(s.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelectSession(s.id)}
                >
                  <div className="src-left">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 15 }}>{s.track}</strong>
                      <span className="pill p-muted">{s.category}</span>
                      <span className="pill p-pb">{s.position}</span>
                    </div>
                    <div className="muted" style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><MapPin size={11} /> {s.track}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Clock size={11} /> {s.timeDisplay}</span>
                      <span>{s.driver}</span>
                      <span>{s.totalLaps} laps</span>
                    </div>
                  </div>

                  <div className="src-right">
                    <div style={{ textAlign: 'right' }}>
                      <div className="mono c-green" style={{ fontSize: 18, fontWeight: 700 }} title="PB (Personal Best)">{s.bestLapStr}</div>
                      <div className="mono muted" style={{ fontSize: 10.5 }}>Opt (Optimal) 00:{s.stats.optimalSectorSum.toFixed(2)}</div>
                      {(() => {
                        let len = s.trackLengthMeters ?? 850;
                        try {
                          const saved = Number(localStorage.getItem(`pacebox_len_${s.id}`));
                          if ([650, 750, 850, 950].includes(saved)) len = saved;
                        } catch {
                          // ignore
                        }
                        const pbAvg = (len / (s.bestLapMs / 1000)) * 3.6;
                        return (
                          <div className="mono muted" style={{ fontSize: 10.5 }} title="Average speed on PB (Personal Best) lap in km/h (Kilometers Per Hour)">
                            PB Avg {pbAvg.toFixed(2)} km/h ({len} m)
                          </div>
                        );
                      })()}
                    </div>
                    <ChevronRight size={18} className="muted" />
                  </div>
                </div>
              );
            })}
          </div>
        ))
      )}

      {/* Subtle add-future-session note */}
      <div
        className="card"
        style={{
          borderStyle: 'dashed',
          background: 'transparent',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          color: 'var(--muted)',
          fontSize: 12.5,
        }}
      >
        <Plus size={15} style={{ flexShrink: 0 }} />
        <span>
          More sessions can be dropped into <code className="mono">src/data/sessions/</code> (see <code className="mono">ADD_SESSION_GUIDE.md</code>). Entries auto-group by date and venue.
        </span>
      </div>
    </div>
  );
}
