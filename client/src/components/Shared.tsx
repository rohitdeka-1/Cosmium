import { LoaderCircle } from "lucide-react";

export function Logo() {
  return (
    <div
      className="logo"
      onMouseEnter={(event) => {
        for (const animation of event.currentTarget.getAnimations({ subtree: true })) {
          if (animation instanceof CSSAnimation && (animation.animationName === "logo-rings-arrive" || animation.animationName === "logo-rings-settle")) {
            animation.currentTime = 0;
            animation.play();
          }
        }
      }}
    >
      <span className="logo-entrance" aria-hidden="true" />
      <span className="logo-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none">
          <path d="M16 2v28M2 16h28M6.1 6.1l19.8 19.8M25.9 6.1 6.1 25.9" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </span>
      <span>
        cosmium<span className="logo-dot">.</span>
      </span>
    </div>
  );
}

export function Spinner() {
  return <LoaderCircle className="spin" size={18} />;
}

export function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function getError(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}
