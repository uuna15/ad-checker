export const defaultPlacements = [
  ["fullhouse", 960, 2080],
  ["Leading", 960, 2080],
  ["150H", 960, 450],
  ["320H", 960, 990],
  ["in-read_basic", 800, 1200],
  ["in-read_FS", 960, 2080],
  ["PC_Billboard", 970, 250],
  ["PC_Native", 800, 450],
].map(([name, w, h], i) => ({
  id: "p" + i,
  name,
  w,
  h,
  mask: i < 6 ? "assets/" + name + ".png" : null,
}));
