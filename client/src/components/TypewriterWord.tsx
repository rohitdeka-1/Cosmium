import { useEffect, useRef, useState } from "react";

const defaultWords = ["code", "think", "rethink", "create"];

export default function TypewriterWord({ words = defaultWords }: { words?: string[] }) {
  const container = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(() => !document.hidden);
  const [state, setState] = useState({ word: 0, length: words[0].length, deleting: true });
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(preference.matches);
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const update = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    if (reducedMotion || !visible || !pageVisible) return;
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
  }, [state, reducedMotion, visible, pageVisible, words]);

  const word = reducedMotion ? words[0] : words[state.word].slice(0, state.length);
  return (
    <span ref={container} className="auth-typewriter" data-motion-active={visible && pageVisible} aria-label={words[0]}>
      <span aria-hidden="true">{word}<span className="auth-typewriter-caret" /></span>
    </span>
  );
}
