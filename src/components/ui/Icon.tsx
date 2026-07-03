import React from 'react';

export type IconName =
  | 'home'
  | 'list'
  | 'chart'
  | 'gear'
  | 'plus'
  | 'camera'
  | 'chat'
  | 'mic'
  | 'upload'
  | 'download'
  | 'chevronRight'
  | 'chevronLeft'
  | 'chevronDown'
  | 'trash'
  | 'pencil'
  | 'x'
  | 'check'
  | 'card'
  | 'calendar'
  | 'search'
  | 'sparkles'
  | 'wallet'
  | 'repeat'
  | 'users'
  | 'doc'
  | 'receipt'
  | 'logout'
  | 'tag';

const ICONS: Record<IconName, React.ReactNode> = {
  home: (
    <>
      <path d="M3.5 10.4 12 3.2l8.5 7.2" />
      <path d="M5.5 8.8V20.5h13V8.8" />
    </>
  ),
  list: (
    <>
      <path d="M8.5 6h12M8.5 12h12M8.5 18h12" />
      <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
      <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  chart: <path d="M5 20v-7M12 20V5.5M19 20v-10" strokeWidth={2.4} />,
  gear: (
    <>
      <circle cx="12" cy="12" r="3.1" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.65 8.85a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.01A1.7 1.7 0 0 0 10.05 3V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.01c.26.63.87 1.04 1.56 1.04H21a2 2 0 1 1 0 4h-.09c-.68 0-1.3.41-1.51 1.04Z" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  camera: (
    <>
      <path d="M4 8h3.2L9 5.2h6L16.8 8H20a1.6 1.6 0 0 1 1.6 1.6v9A1.6 1.6 0 0 1 20 20.2H4A1.6 1.6 0 0 1 2.4 18.6v-9A1.6 1.6 0 0 1 4 8Z" />
      <circle cx="12" cy="13.6" r="3.4" />
    </>
  ),
  chat: (
    <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.5 0-2.9-.38-4.1-1.06L3 20l1.13-4.03A8.5 8.5 0 1 1 21 11.5Z" />
  ),
  mic: (
    <>
      <path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3Z" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
    </>
  ),
  upload: <path d="M12 15.5V4M6.5 9.5 12 4l5.5 5.5M4.5 20h15" />,
  download: <path d="M12 4v11.5M6.5 10 12 15.5 17.5 10M4.5 20h15" />,
  chevronRight: <path d="m9 5 7 7-7 7" />,
  chevronLeft: <path d="m15 5-7 7 7 7" />,
  chevronDown: <path d="m5 9 7 7 7-7" />,
  trash: <path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.9 13h9.2l.9-13M10 11v5.5M14 11v5.5" />,
  pencil: <path d="m14.3 5.7 4 4M4 20l1.4-4.6L15.9 4.9a1.8 1.8 0 0 1 2.5 0l.7.7a1.8 1.8 0 0 1 0 2.5L8.6 18.6 4 20Z" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="m5 13 4.5 4.5L19 7" />,
  card: (
    <>
      <rect x="2.5" y="5.5" width="19" height="13.5" rx="2.5" />
      <path d="M2.5 10h19" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="16" rx="2" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.7" />
      <path d="m20.2 20.2-3.5-3.5" />
    </>
  ),
  sparkles: (
    <>
      <path d="M12 3.5 13.6 8.9 19 10.5l-5.4 1.6L12 17.5l-1.6-5.4L5 10.5l5.4-1.6L12 3.5Z" />
      <path d="m18.7 15.5.65 1.9 1.9.65-1.9.65-.65 1.9-.65-1.9-1.9-.65 1.9-.65.65-1.9Z" />
    </>
  ),
  wallet: (
    <>
      <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-9Z" />
      <path d="M15 12h5" />
      <circle cx="16" cy="12" r="0.6" fill="currentColor" stroke="none" />
    </>
  ),
  repeat: <path d="m17 2.5 4 4-4 4M21 6.5H8a5 5 0 0 0-5 5M7 21.5l-4-4 4-4M3 17.5h13a5 5 0 0 0 5-5" />,
  users: (
    <>
      <circle cx="9" cy="8" r="3.4" />
      <path d="M2.8 19.5a6.2 6.2 0 0 1 12.4 0" />
      <circle cx="17" cy="9.2" r="2.6" />
      <path d="M16.7 14.6a5 5 0 0 1 4.7 4.4" />
    </>
  ),
  doc: (
    <>
      <path d="M6 3h8l4 4v14H6V3Z" />
      <path d="M14 3v4h4M9.5 12.5h5M9.5 16h5" />
    </>
  ),
  receipt: (
    <>
      <path d="M6 3h12v18l-2-1.4L14 21l-2-1.4L10 21l-2-1.4L6 21V3Z" />
      <path d="M9.5 8h5M9.5 12h5" />
    </>
  ),
  logout: <path d="M9 21H5.5A1.5 1.5 0 0 1 4 19.5v-15A1.5 1.5 0 0 1 5.5 3H9M16 17l5-5-5-5M21 12H9" />,
  tag: (
    <>
      <path d="M3 3h8l10 10-8 8L3 11V3Z" />
      <circle cx="8" cy="8" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
};

export function Icon({
  name,
  size = 24,
  strokeWidth = 1.8,
  className,
}: {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {ICONS[name]}
    </svg>
  );
}
