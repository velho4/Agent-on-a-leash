import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 20, ...props }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    ...props,
  };
}

export function HomeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />
    </svg>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </svg>
  );
}

export function CompassIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m15 9-1.9 4.1L9 15l1.9-4.1z" />
    </svg>
  );
}

export function BookmarkIcon({ filled, ...props }: IconProps & { filled?: boolean }) {
  return (
    <svg {...base(props)} fill={filled ? "currentColor" : "none"}>
      <path d="M6.5 4.5h11a.5.5 0 0 1 .5.5v14.4a.5.5 0 0 1-.77.42L12 16.3l-5.23 3.52a.5.5 0 0 1-.77-.42V5a.5.5 0 0 1 .5-.5Z" />
    </svg>
  );
}

export function HeartIcon({ filled, ...props }: IconProps & { filled?: boolean }) {
  return (
    <svg {...base(props)} fill={filled ? "currentColor" : "none"}>
      <path d="M12 20s-7.5-4.6-7.5-9.6A4.4 4.4 0 0 1 12 7.4a4.4 4.4 0 0 1 7.5 3c0 5-7.5 9.6-7.5 9.6Z" />
    </svg>
  );
}

export function ReplyIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M20 12.4c0 3.6-3.6 6.5-8 6.5a9.6 9.6 0 0 1-2.6-.35L5 21l.9-3.4A6.2 6.2 0 0 1 4 12.4c0-3.6 3.6-6.5 8-6.5s8 2.9 8 6.5Z" />
    </svg>
  );
}

export function RepostIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M7 7h9.5a2.5 2.5 0 0 1 2.5 2.5V13" />
      <path d="m14.5 4.5 3 2.5-3 2.5" />
      <path d="M17 17H7.5A2.5 2.5 0 0 1 5 14.5V11" />
      <path d="m9.5 19.5-3-2.5 3-2.5" />
    </svg>
  );
}

export function ShareIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 15V4" />
      <path d="m8.5 7.5 3.5-3.5 3.5 3.5" />
      <path d="M5 13v5.5a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5V13" />
    </svg>
  );
}

export function ImageIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="m4.5 17 4.3-4.2a1.6 1.6 0 0 1 2.2 0l3.2 3.1" />
      <path d="m13.4 14.6 1.7-1.6a1.6 1.6 0 0 1 2.2 0l2.2 2.1" />
    </svg>
  );
}

export function UserIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="8.5" r="3.7" />
      <path d="M4.8 20c.7-3.4 3.6-5.4 7.2-5.4s6.5 2 7.2 5.4" />
    </svg>
  );
}

export function UsersIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="9.5" cy="9" r="3.2" />
      <path d="M3.5 19c.5-2.9 3-4.6 6-4.6s5.5 1.7 6 4.6" />
      <path d="M16 6.2a3 3 0 0 1 0 5.9" />
      <path d="M17.4 14.8c2 .5 3.3 2 3.6 4.2" />
    </svg>
  );
}

export function PenIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 20s.6-3.7 2-5.1L15.4 5.5a2.1 2.1 0 0 1 3 3L9 17.9C7.6 19.3 4 20 4 20Z" />
      <path d="m14 6.8 3.2 3.2" />
    </svg>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m5 12.5 4.5 4.5L19 6.5" />
    </svg>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m6 9.5 6 6 6-6" />
    </svg>
  );
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </svg>
  );
}

export function MapPinIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10Z" />
      <circle cx="12" cy="11" r="2.2" />
    </svg>
  );
}

export function LinkIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M10.5 13.5a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1.6 1.6" />
      <path d="M13.5 10.5a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1.6-1.6" />
    </svg>
  );
}

export function SparkIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3.5 13.6 9l5.4 1.7-5.4 1.8L12 18l-1.6-5.5L5 10.7 10.4 9z" />
    </svg>
  );
}

export function RefreshIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M19 12a7 7 0 1 1-2.4-5.3" />
      <path d="M19.5 4.5V9h-4.4" />
    </svg>
  );
}

export function FeatherMark({ size = 26, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden
      className={className}
    >
      <circle cx="16" cy="16" r="14.5" stroke="currentColor" strokeWidth="1.3" opacity="0.55" />
      <path
        d="M16 6.5c4 3.4 5.6 6.6 5.6 9.7 0 3.2-2.4 5.4-5.6 9.3-3.2-3.9-5.6-6.1-5.6-9.3 0-3.1 1.6-6.3 5.6-9.7Z"
        fill="currentColor"
        opacity="0.9"
      />
      <path d="M16 9.5v12" stroke="var(--color-paper)" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}
