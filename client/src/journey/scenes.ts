export type Formation = "dot" | "line" | "sphere" | "orbit" | "constellation" | "ring";
export type Vector = [number, number, number];
type Scene = {
  start: number; end: number; formation: Formation; id: string; name: string;
  eye: Vector; look: Vector; title: string; emphasis: string; body: string;
};
// Edit timings here. Each range ends where the next begins.
export const scenes: Scene[] = [
  { start: 0, end: .15, formation: "dot", id: "begin", name: "Begin", eye: [0,0,4.1], look: [0,0,0], title: "Learn by", emphasis: "building.", body: "Learn to code at your own pace. Scroll to build a tiny dice roller, from the first line to the first roll." },
  { start: .15, end: .32, formation: "line", id: "workspace", name: "Write", eye: [.05,.04,3.8], look: [0,0,0], title: "Write your", emphasis: "first line.", body: "Give the computer a range. This line of Python picks a number from one to six and stores it in a variable called roll." },
  { start: .32, end: .48, formation: "sphere", id: "run", name: "Build", eye: [.22,.12,3.7], look: [0,0,0], title: "Watch it", emphasis: "take shape.", body: "Run the code and inspect the output. This time the die landed on four. Run it again and you might see a different face." },
  { start: .48, end: .65, formation: "orbit", id: "how-it-works", name: "Ask", eye: [-.23,.16,4.1], look: [0,.04,0], title: "Stuck?", emphasis: "Ask away.", body: "Select a piece of code and ask your AI companion about it. Get an explanation grounded in your current step." },
  { start: .65, end: .85, formation: "constellation", id: "practice", name: "Connect", eye: [.1,.13,5.2], look: [.04,0,0], title: "Connect", emphasis: "the dots.", body: "Try a small variation. Changing a single number turns the same program into a twenty-sided dice roller." },
  { start: .85, end: 1, formation: "ring", id: "launch", name: "Explore", eye: [0,.18,4.1], look: [0,0,0], title: "What will you", emphasis: "build next?", body: "Try the six-sided roller. Then bring an idea of your own to the workspace and learn by building it." },
];
export const clamp = (value: number) => Math.max(0, Math.min(1, value));
export function ease(value: number) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}
