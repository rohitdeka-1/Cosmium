export type Formation = "dot" | "line" | "sphere" | "orbit" | "constellation" | "ring";
export type Vector = [number, number, number];
type Scene = {
  start: number; end: number; formation: Formation; id: string; name: string;
  eye: Vector; look: Vector; title: string; emphasis: string; body: string;
};
// Edit timings here. Each range ends where the next begins.
export const scenes: Scene[] = [
  { start: 0, end: .15, formation: "dot", id: "begin", name: "Begin", eye: [0,0,4.1], look: [0,0,0], title: "Learn by", emphasis: "building.", body: "Start with an idea. Learn to code at your own pace, with a project of your own and an AI companion by your side." },
  { start: .15, end: .32, formation: "line", id: "workspace", name: "Write", eye: [.05,.04,3.8], look: [0,0,0], title: "Write your", emphasis: "first line.", body: "Open your workspace and turn an idea into real code. Your editor, learning path, and project live together." },
  { start: .32, end: .48, formation: "sphere", id: "run", name: "Build", eye: [.22,.12,3.7], look: [0,0,0], title: "Watch it", emphasis: "take shape.", body: "Run your program, change a detail, and try again. Each small experiment makes the next concept easier to grasp." },
  { start: .48, end: .65, formation: "orbit", id: "how-it-works", name: "Ask", eye: [-.23,.16,4.1], look: [0,.04,0], title: "Stuck?", emphasis: "Ask away.", body: "Select a piece of code and ask your AI companion about it. Get an explanation grounded in your current step." },
  { start: .65, end: .85, formation: "constellation", id: "practice", name: "Connect", eye: [.1,.13,5.2], look: [.04,0,0], title: "Connect", emphasis: "the dots.", body: "Build on what you already know. Follow a learning path shaped around your goals, one project at a time." },
  { start: .85, end: 1, formation: "ring", id: "launch", name: "Explore", eye: [0,.18,4.1], look: [0,0,0], title: "What will you", emphasis: "build next?", body: "Choose something you’re curious about. Make your first project the start of your own learning space." },
];
export const clamp = (value: number) => Math.max(0, Math.min(1, value));
export function ease(value: number) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}
