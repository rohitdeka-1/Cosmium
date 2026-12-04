import { LoaderCircle } from "lucide-react";

export function Logo() {
  return (
    <div className="logo">
      <span className="logo-mark">
        <span>✳</span>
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
