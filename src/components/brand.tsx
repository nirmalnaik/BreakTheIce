import Link from "next/link";

export function IceMark({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      width="32"
      height="36"
      viewBox="0 0 32 36"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 7 15 2l12 6-3 18-11 7L2 25 4 7Z"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <path
        d="m4 7 10 7 13-6M14 14l-1 19m1-19 5 6-6 4"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <path d="m25 2 3-2m1 5 3-1" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export function Brand({ demo = false }: { demo?: boolean }) {
  return (
    <Link
      href={demo ? "/?demo=1" : "/"}
      className="brand"
      aria-label="BreakTheIce home"
    >
      <IceMark />
      <span>
        break<span className="brand-the">the</span>ice
        <span className="brand-period">.</span>
      </span>
    </Link>
  );
}

export function Avatar({
  name,
  index = 0,
  small = false,
}: {
  name: string;
  index?: number;
  small?: boolean;
}) {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0])
      .join("") || "?";
  return (
    <span
      className={`person-avatar avatar-${index % 6} ${small ? "avatar-small" : ""}`}
      aria-label={name}
    >
      {initials}
    </span>
  );
}
