import type { PublicUser } from "@/lib/types";
import { accentRamp, initials } from "@/lib/format";

type AvatarUser = Pick<PublicUser, "name" | "handle" | "accent" | "avatarUrl">;

type AvatarProps = {
  user: AvatarUser;
  size?: number;
  className?: string;
  ring?: boolean;
};

export function Avatar({ user, size = 44, className = "", ring = false }: AvatarProps) {
  const ramp = accentRamp(user.accent);
  const fontSize = Math.max(10, Math.round(size * 0.33));

  return (
    <span
      aria-hidden
      title={user.name}
      style={{
        width: size,
        height: size,
        fontSize,
        backgroundImage: `linear-gradient(145deg, ${ramp.from}, ${ramp.to})`,
        color: ramp.ink,
      }}
      className={`relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full font-semibold tracking-[0.02em] ${
        ring ? "ring-2 ring-card" : ""
      } ${className}`}
    >
      {user.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={user.avatarUrl}
          alt={user.name}
          width={size}
          height={size}
          className="h-full w-full object-cover"
        />
      ) : (
        initials(user.name)
      )}
      <span className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-black/10" />
    </span>
  );
}
