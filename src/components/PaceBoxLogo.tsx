interface Props {
  size?: number;
  className?: string;
}

/**
 * PaceBox Concept D mark (Checkered Pit-Board + Forward Chevron)
 * Automatically adapts cleanly to dark & light themes via CSS variables.
 */
export function PaceBoxLogo({ size = 28, className }: Props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="PaceBox logo"
      style={{ flexShrink: 0, display: 'block' }}
    >
      <rect width="100" height="100" rx="24" fill="var(--accent)" />
      <g fill="var(--accent-inv)">
        <rect x="16" y="27" width="16" height="15" rx="3.5" />
        <rect x="32" y="42" width="16" height="16" rx="1" />
        <rect x="16" y="58" width="16" height="15" rx="3.5" />
        <path d="M48 27 H52 L60 42 H48 Z" />
        <path d="M48 58 H60 L52 73 H48 Z" />
        <path d="M56 27 H69 L86 50 L69 73 H56 L73 50 Z" />
      </g>
    </svg>
  );
}
