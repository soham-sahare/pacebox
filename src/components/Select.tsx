import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption<T extends string | number> {
  value: T;
  label: string;
}

interface Props<T extends string | number> {
  value: T;
  options: SelectOption<T>[];
  onChange: (val: T) => void;
  ariaLabel: string;
  title?: string;
  direction?: 'down' | 'up';
  align?: 'left' | 'right';
  compact?: boolean;
  fullWidth?: boolean;
}

export function Select<T extends string | number>({
  value,
  options,
  onChange,
  ariaLabel,
  title,
  direction = 'down',
  align = 'left',
  compact = false,
  fullWidth = false,
}: Props<T>) {
  const [open, setOpen] = useState(false);
  const [hiIdx, setHiIdx] = useState(() => Math.max(0, options.findIndex((o) => o.value === value)));
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const selected = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    setHiIdx(Math.max(0, options.findIndex((o) => o.value === value)));
    const onOutside = (e: MouseEvent | TouchEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('touchstart', onOutside);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('touchstart', onOutside);
    };
  }, [open, options, value]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setOpen(false);
      return;
    }
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHiIdx((i) => (i + 1) % options.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHiIdx((i) => (i - 1 + options.length) % options.length);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const chosen = options[hiIdx];
      if (chosen) onChange(chosen.value);
      setOpen(false);
    }
  };

  return (
    <div
      ref={wrapRef}
      className={`cselect ${fullWidth ? 'cselect-full' : ''}`}
      onKeyDown={onKeyDown}
    >
      <button
        type="button"
        className={`cselect-btn ${compact ? 'cselect-compact' : ''} ${open ? 'open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        title={title ?? ariaLabel}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="cselect-label mono">{selected?.label}</span>
        <ChevronDown size={13} className={`cselect-chev ${open ? 'rot' : ''}`} />
      </button>

      {open && (
        <div
          className={`cselect-menu ${direction === 'up' ? 'dir-up' : 'dir-down'} ${align === 'right' ? 'al-right' : 'al-left'}`}
          role="listbox"
          aria-label={ariaLabel}
        >
          {options.map((opt, i) => {
            const isSel = opt.value === value;
            const isHi = i === hiIdx;
            return (
              <button
                key={String(opt.value)}
                type="button"
                role="option"
                aria-selected={isSel}
                className={`cselect-opt mono ${isSel ? 'sel' : ''} ${isHi ? 'hi' : ''}`}
                onMouseEnter={() => setHiIdx(i)}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
              >
                <span>{opt.label}</span>
                {isSel && <Check size={12} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
