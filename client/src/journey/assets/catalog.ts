// Swappable local assets. Mesh format and placeholder provenance are in ../README.md.
const root = "/assets/morph/";
export const assets = {
  bust: { mesh:root+"bust.json.gz", image:"/cosmium-bust.webp", substitute:"Depth relief reconstructed from the repository sculpture artwork." },
  learner: { image:root+"learner.webp", substitute:"Duotone photograph of the learner at a laptop, cropped from the repository cover artwork." },
  keycap: { mesh:root+"keycap.json.gz", image:root+"keycap.webp", substitute:"Original beveled keycap mesh." },
  monitor: { mesh:root+"monitor.json.gz", image:root+"monitor.webp", substitute:"Original CRT monitor mesh." },
  book: { mesh:root+"book.json.gz", image:root+"book.webp", substitute:"Original open-book mesh." },
};
