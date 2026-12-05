import { useEffect, useRef, useState, type PointerEvent } from "react";

export function useWorkspaceLayout(setError: (message: string) => void) {
  const [lessonWidth, setLessonWidth] = useState(() => {
    try {
      const saved = localStorage.getItem("cosmium-lesson-width");
      const width = saved === null ? NaN : Number(saved);
      return Number.isFinite(width) && width >= 260 && width <= 650
        ? width
        : 310;
    } catch {
      return 310;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("cosmium-lesson-width", String(lessonWidth));
    } catch {
      // Resizing still works when browser storage is unavailable.
    }
  }, [lessonWidth]);
  const workspaceGridRef = useRef<HTMLDivElement>(null);
  function resizeLesson(width: number) {
    const available = workspaceGridRef.current?.clientWidth ?? 1000;
    setLessonWidth(
      Math.max(260, Math.min(width, 650, Math.max(260, available - 470))),
    );
  }
  function dragLesson(e: PointerEvent<HTMLDivElement>) {
    if (e.buttons !== 1) return;
    const bounds = workspaceGridRef.current?.getBoundingClientRect();
    if (bounds) resizeLesson(bounds.right - e.clientX);
  }
  const [isFullscreen, setIsFullscreen] = useState(false);
  const workspaceRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const syncFullscreen = () =>
      setIsFullscreen(document.fullscreenElement === workspaceRef.current);
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () =>
      document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement === workspaceRef.current)
        await document.exitFullscreen();
      else if (workspaceRef.current)
        await workspaceRef.current.requestFullscreen();
    } catch {
      setError("Full screen is not available in this browser.");
    }
  }
  return { lessonWidth, workspaceGridRef, resizeLesson, dragLesson, isFullscreen, workspaceRef, toggleFullscreen };
}
