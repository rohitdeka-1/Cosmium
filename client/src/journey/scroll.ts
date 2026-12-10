import { clamp } from "./scenes";
export function journeyScroll(container: HTMLElement, stage: HTMLElement) {
  let top = 0, distance = 1;
  function measure() {
    top = window.scrollY + container.getBoundingClientRect().top;
    distance = Math.max(1, container.offsetHeight - stage.offsetHeight);
  }
  measure();
  return {
    measure,
    read: () => clamp((window.scrollY - top) / distance),
    go: (progress: number, behavior: ScrollBehavior = "smooth") => window.scrollTo({top:top + distance*progress, behavior}),
  };
}
