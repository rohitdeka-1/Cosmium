import { useEffect, useState } from "react";

const defaultWords = ["code", "think", "rethink", "create"];

export default function TypewriterWord({ words = defaultWords }: { words?: string[] }) {
  const [state, setState] = useState({ word: 0, length: words[0].length, deleting: true });
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(preference.matches);
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const full = state.length === words[state.word].length;
    const delay = state.deleting ? (full ? 1200 : 65) : (state.length === 0 ? 220 : 110);
    const timer = window.setTimeout(() => {
      setState((current) => {
        if (current.deleting && current.length === 0) {
          return { word: (current.word + 1) % words.length, length: 0, deleting: false };
        }
        if (!current.deleting && current.length === words[current.word].length) {
          return { ...current, deleting: true };
        }
        return { ...current, length: current.length + (current.deleting ? -1 : 1) };
      });
    }, delay);
    return () => window.clearTimeout(timer);
  }, [state, reducedMotion, words]);

  const word = reducedMotion ? words[0] : words[state.word].slice(0, state.length);
  return (
    <span className="auth-typewriter" aria-label={words[0]}>
      <span aria-hidden="true">{word}<span className="auth-typewriter-caret" /></span>
    </span>
  );
}
