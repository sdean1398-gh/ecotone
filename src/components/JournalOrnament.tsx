export function BotanicalDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`my-1.5 flex items-center justify-center gap-2 ${className}`} aria-hidden="true">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#C9BFA9] to-[#9E937B]" />
      <svg width="28" height="12" viewBox="0 0 28 12" fill="none" className="shrink-0">
        <path d="M14 10V3" stroke="#264B34" strokeWidth="1.2" strokeLinecap="round" />
        <path
          d="M14 3C14 1.6 15.2 0.8 16.5 1.4C16.2 2.8 15.2 3.3 14 3Z"
          fill="#3A7D44"
          fillOpacity="0.8"
        />
        <path
          d="M14 6.2C12 5.4 10 5.9 9 7.2C10.8 7.8 12.6 7.5 14 6.2Z"
          stroke="#264B34"
          strokeWidth="1"
          fill="#DCE8D0"
        />
        <path
          d="M14 6.2C16 5.4 18 5.9 19 7.2C17.2 7.8 15.4 7.5 14 6.2Z"
          stroke="#264B34"
          strokeWidth="1"
          fill="#DCE8D0"
        />
        <circle cx="4" cy="6" r="1" fill="#9E937B" />
        <circle cx="24" cy="6" r="1" fill="#9E937B" />
      </svg>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#C9BFA9] to-[#9E937B]" />
    </div>
  );
}

export function CornerSprig({
  position = 'tr',
  className = '',
}: {
  position?: 'tl' | 'tr' | 'bl' | 'br';
  className?: string;
}) {
  const posClass =
    position === 'tl'
      ? 'left-1.5 top-1.5 -scale-x-100'
      : position === 'tr'
        ? 'right-1.5 top-1.5'
        : position === 'bl'
          ? 'left-1.5 bottom-1.5 -scale-x-100 -scale-y-100'
          : 'right-1.5 bottom-1.5 -scale-y-100';

  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute opacity-35 ${posClass} ${className}`}
    >
      <path d="M2 2H15V15" stroke="#264B34" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M15 2C12 4.2 11.4 6.8 12.2 8.2C13.6 7.4 14.8 5.2 15 2Z" fill="#3A7D44" />
      <circle cx="15" cy="2" r="1" fill="#264B34" />
    </svg>
  );
}

export type GlyphKind =
  | 'H'
  | 'B'
  | 'T'
  | 'compass'
  | 'coin'
  | 'bot'
  | 'flask'
  | 'scroll'
  | 'menu'
  | 'eye'
  | 'award'
  | 'bulb'
  | 'undo';

export function PillarGlyph({
  kind,
  size = 12,
  className = '',
}: {
  kind: GlyphKind;
  size?: number;
  className?: string;
}) {
  switch (kind) {
    case 'H':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <path
            d="M8 1.8C8 1.8 3.2 7.1 3.2 10.2C3.2 12.8 5.35 14.5 8 14.5C10.65 14.5 12.8 12.8 12.8 10.2C12.8 7.1 8 1.8 8 1.8Z"
            fill="#E4F2F5"
            stroke="#1F7A8C"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M6.2 10.4C6.2 11.5 6.9 12.2 7.8 12.4" stroke="#1F7A8C" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
      );
    case 'B':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <path
            d="M13.2 2.8C7.6 2.8 3.2 6.2 2.8 12.6C9.2 12.2 13.2 8.2 13.2 2.8Z"
            fill="#E8F3E8"
            stroke="#3A7D44"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M2.8 12.6C5.6 9.8 8.4 7.2 11.4 4.8" stroke="#3A7D44" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'T':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <circle cx="8" cy="8" r="3.4" fill="#FBF3E0" stroke="#9A6814" strokeWidth="1.4" />
          <path
            d="M8 1.5V3.1M8 12.9V14.5M1.5 8H3.1M12.9 8H14.5M3.4 3.4L4.6 4.6M11.4 11.4L12.6 12.6M12.6 3.4L11.4 4.6M4.6 11.4L3.4 12.6"
            stroke="#9A6814"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'compass':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <circle cx="8" cy="8" r="6.2" stroke="#E5A93C" strokeWidth="1.3" />
          <path d="M8 2.6L9.7 8L8 13.4L6.3 8L8 2.6Z" fill="#FDFBF6" stroke="#E5A93C" strokeWidth="0.6" />
          <path d="M8 2.6L9.7 8H6.3L8 2.6Z" fill="#E5A93C" />
          <circle cx="8" cy="8" r="1" fill="#264B34" />
        </svg>
      );
    case 'coin':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <circle cx="8" cy="8" r="6" fill="#FBF3E0" stroke="#1F7A8C" strokeWidth="1.4" />
          <path d="M8 4.8C6.6 5.9 6.6 8.3 8 9.8C9.4 8.3 9.4 5.9 8 4.8Z" fill="#3A7D44" />
          <path d="M8 9.8V11.6" stroke="#1F7A8C" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'bot':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <path d="M8 4V2.2" stroke="#2563EB" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="8" cy="1.8" r="1.2" fill="#3A7D44" />
          <rect x="2.8" y="4.5" width="10.4" height="8.2" rx="2.4" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.3" />
          <circle cx="6.1" cy="8.4" r="1.1" fill="#1D4ED8" />
          <circle cx="9.9" cy="8.4" r="1.1" fill="#1D4ED8" />
          <path d="M6.4 10.8H9.6" stroke="#2563EB" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
      );
    case 'flask':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <path
            d="M6.2 2.2H9.8M6.9 2.2V6.1L3.3 12.2C2.9 12.9 3.4 13.8 4.2 13.8H11.8C12.6 13.8 13.1 12.9 12.7 12.2L9.1 6.1V2.2"
            stroke="#145360"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="#E4F2F5"
          />
          <path d="M5.1 10.2H10.9" stroke="#1F7A8C" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'scroll':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <path
            d="M4.2 2.5H12.2C13 2.5 13.5 3.1 13.5 3.9V12.1C13.5 12.9 12.9 13.5 12.1 13.5H4.2C3.4 13.5 2.8 12.9 2.8 12.1V3.9C2.8 3.1 3.4 2.5 4.2 2.5Z"
            fill="#FDFBF6"
            stroke="#264B34"
            strokeWidth="1.3"
          />
          <path d="M5.2 5.8H11M5.2 8.2H11M5.2 10.6H8.6" stroke="#264B34" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="11.2" cy="11.2" r="1.4" fill="#C88A24" />
        </svg>
      );
    case 'menu':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <path d="M2.5 4.2H13.5M2.5 8H13.5M2.5 11.8H13.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'eye':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <path
            d="M1.6 8C2.9 5.2 5.3 3.7 8 3.7C10.7 3.7 13.1 5.2 14.4 8C13.1 10.8 10.7 12.3 8 12.3C5.3 12.3 2.9 10.8 1.6 8Z"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="8" cy="8" r="2.1" fill="currentColor" />
        </svg>
      );
    case 'award':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <circle cx="8" cy="6.2" r="4" fill="#FBF3E0" stroke="#9A6814" strokeWidth="1.35" />
          <path d="M5.6 9.5L4.6 14L8 12.2L11.4 14L10.4 9.5" stroke="#9A6814" strokeWidth="1.3" strokeLinejoin="round" fill="#E5A93C" fillOpacity="0.45" />
          <circle cx="8" cy="6.2" r="1.4" fill="#C88A24" />
        </svg>
      );
    case 'bulb':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <path
            d="M8 1.8C5.4 1.8 3.5 3.6 3.5 6C3.5 7.7 4.4 8.9 5.4 9.8C5.8 10.2 6.1 10.8 6.1 11.4H9.9C9.9 10.8 10.2 10.2 10.6 9.8C11.6 8.9 12.5 7.7 12.5 6C12.5 3.6 10.6 1.8 8 1.8Z"
            fill="#FDE68A"
            stroke="#9A6814"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <path d="M6.2 13.5H9.8M6.8 11.4V12.5H9.2V11.4" stroke="#9A6814" strokeWidth="1.25" strokeLinecap="round" />
        </svg>
      );
    case 'undo':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
          <path d="M5.4 4.2L2.4 7.2L5.4 10.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <path
            d="M2.8 7.2H9.2C11.5 7.2 13.2 8.7 13.2 10.8C13.2 12 12.6 12.9 11.8 13.4"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}
