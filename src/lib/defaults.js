const originalPlacements = [
  ["fullhouse", 960, 2080],
  ["Leading", 960, 2080],
  ["150H", 960, 450],
  ["320H", 960, 990],
  ["[In-Read] Basic", 800, 1200],
  ["[In-Read] FS", 960, 2080],
  ["[PC] Billboard", 970, 250],
  ["[PC] Native", 800, 450],
].map(([name, w, h], i) => ({
  id: "p" + i,
  name,
  w,
  h,
  mask:
    i < 6
      ? "assets/" +
        ["fullhouse", "Leading", "150H", "320H", "in-read_basic", "in-read_FS"][
          i
        ] +
        ".png"
      : null,
}));

export const pcnPlacements = [
  { id: "pcn-300x250", name: "PCN_300x250", w: 600, h: 500, mask: null },
  { id: "pcn-320x480", name: "PCN_320x480", w: 640, h: 960, mask: null },
  { id: "pcn-300x600", name: "PCN_300x600", w: 600, h: 1200, mask: null },
  { id: "pcn-970x250", name: "PCN_970x250", w: 1746, h: 450, mask: null },
];

export const defaultPlacements = [...originalPlacements, ...pcnPlacements];

export function addMissingPCNPlacements(saved) {
  const names = new Set(saved.map((p) => p.name.trim().toLowerCase()));
  const ids = new Set(saved.map((p) => p.id));
  return [
    ...saved,
    ...pcnPlacements.filter(
      (p) => !ids.has(p.id) && !names.has(p.name.toLowerCase()),
    ),
  ];
}
