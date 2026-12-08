export const pmpFamilies = [
  "Full House",
  "Leading",
  "In-Read",
  "150H",
  "320H",
  "PC",
];
const legacyNames = [
  "fullhouse",
  "Leading",
  "150H",
  "320H",
  "[In-Read] Basic",
  "[In-Read] FS",
  "[PC] Billboard",
  "[PC] Native",
];
const originalPlacements = [
  ["Full House", "Basic", 960, 2080, "fullhouse"],
  ["Leading", "開場動畫", 960, 2080, "Leading"],
  ["150H", "Basic", 960, 450, "150H"],
  ["320H", "Basic", 960, 990, "320H"],
  ["In-Read", "Basic", 800, 1200, "in-read_basic"],
  ["In-Read", "FS", 960, 2080, "in-read_FS"],
  ["PC", "Billboard", 970, 250, null],
  ["PC", "Native", 800, 450, null],
].map(([family, name, w, h, asset], i) => ({
  id: "p" + i,
  name,
  family,
  category: "PMP",
  w,
  h,
  mask: asset ? `assets/${asset}.webp` : null,
}));

export function placementTitle(placement, includeVariant = true) {
  if (!placement) return "";
  const title =
    placement.category === "PMP" && placement.family
      ? `[${placement.family}] ${placement.name}`
      : placement.name;
  return includeVariant && placement.variant
    ? `${title} · ${placement.variant}`
    : title;
}

export const pcnPlacements = [
  {
    id: "pcn-300x250",
    name: "300x250",
    displayWidth: 300,
    displayHeight: 250,
    w: 600,
    h: 500,
    mask: null,
    category: "PCN",
  },
  {
    id: "pcn-320x480",
    name: "320x480",
    displayWidth: 320,
    displayHeight: 480,
    w: 640,
    h: 960,
    mask: null,
    category: "PCN",
  },
  {
    id: "pcn-300x600",
    name: "300x600",
    displayWidth: 300,
    displayHeight: 600,
    w: 600,
    h: 1200,
    mask: null,
    category: "PCN",
  },
  {
    id: "pcn-970x250",
    name: "970x250",
    displayWidth: 970,
    displayHeight: 250,
    w: 1746,
    h: 450,
    mask: null,
    category: "PCN",
  },
];

const tapToGoPlacements = [
  {
    id: "pmp-inread-tap-to-go-banner",
    name: "Tap to Go 2.0",
    variant: "Banner",
    category: "PMP",
    family: "In-Read",
    w: 960,
    h: 1267,
    mask: "assets/tap to go 2.0_banner.webp",
  },
  {
    id: "pmp-inread-tap-to-go-bounce",
    name: "Tap to Go 2.0",
    variant: "彩蛋",
    category: "PMP",
    family: "In-Read",
    w: 960,
    h: 1564,
    mask: "assets/tap to go 2.0_bonuce.webp",
  },
];

const classicTapToGoPlacements = [
  {
    id: "pmp-inread-tap-to-go-classic-banner",
    name: "Tap to Go",
    variant: "Banner",
    category: "PMP",
    family: "In-Read",
    w: 900,
    h: 1600,
    mask: null,
  },
  {
    id: "pmp-inread-tap-to-go-classic-bounce",
    name: "Tap to Go",
    variant: "彩蛋",
    category: "PMP",
    family: "In-Read",
    w: 900,
    h: 1949,
    mask: "assets/tap to go_bonuce.webp",
  },
];

export function addMissingClassicTapToGoPlacements(saved) {
  return [
    ...saved,
    ...classicTapToGoPlacements.filter(
      (p) =>
        !saved.some(
          (item) =>
            item.id === p.id ||
            (item.category === "PMP" &&
              item.family === "In-Read" &&
              item.name === p.name &&
              item.variant === p.variant &&
              item.w === p.w &&
              item.h === p.h),
        ),
    ),
  ];
}

export const defaultPlacements = [
  ...originalPlacements,
  ...tapToGoPlacements,
  ...classicTapToGoPlacements,
  ...pcnPlacements,
];

export function addMissingTapToGoPlacements(saved) {
  return [
    ...saved,
    ...tapToGoPlacements.filter(
      (p) =>
        !saved.some(
          (item) =>
            item.id === p.id ||
            (item.category !== "PCN" &&
              ((item.name === p.name && item.variant === p.variant) ||
                item.mask === p.mask)),
        ),
    ),
  ];
}

export function addMissingPCNPlacements(saved) {
  const normalizedName = (name) =>
    name
      .trim()
      .toLowerCase()
      .replace(/^pcn[_-]/, "");
  const names = new Set(saved.map((p) => normalizedName(p.name)));
  const ids = new Set(saved.map((p) => p.id));
  return [
    ...saved,
    ...pcnPlacements.filter(
      (p) => !ids.has(p.id) && !names.has(normalizedName(p.name)),
    ),
  ];
}

export function placementCategory(placement) {
  if (placement?.category === "PMP" || placement?.category === "PCN")
    return placement.category;
  const builtin = defaultPlacements.find((p) => p.id === placement?.id);
  if (builtin) return builtin.category;
  if (/^pcn(?:[_-]|$)/i.test(placement?.name || "")) return "PCN";
  return null;
}

// Strip only a prefix matching the assigned family; asset filenames stay intact.
function cleanPMPName(name, family) {
  const prefixes = {
    "Full House": /^full[ _-]?house[_-]\s*/i,
    Leading: /^leading[_-]\s*/i,
    "In-Read": /^in[-_ ]?read[_-]\s*/i,
    "150H": /^150h[_-]\s*/i,
    "320H": /^320h[_-]\s*/i,
    PC: /^pc[_-]\s*/i,
  };
  const prefix = prefixes[family];
  if (!prefix) return name;
  let value = name.trim();
  while (true) {
    const bracket = `[${family}]`;
    const next = (
      value.toLowerCase().startsWith(bracket.toLowerCase())
        ? value.slice(bracket.length).trimStart()
        : value.replace(prefix, "")
    ).trim();
    if (!next || next === value) return value;
    value = next;
  }
}

export function normalizePlacementCategories(placements) {
  return placements.map((p) => {
    const category = placementCategory(p);
    const builtin =
      category === "PMP"
        ? defaultPlacements.find((item) => item.id === p.id)
        : null;
    const oldName = /^p[0-7]$/.test(p.id)
      ? legacyNames[Number(p.id.slice(1))]
      : p.id === "pmp-inread-tap-to-go-banner"
        ? "[In-Read] Tap to Go Banner"
        : p.id === "pmp-inread-tap-to-go-bounce"
          ? "[In-Read] Tap to Go Bounce"
          : null;
    const family =
      category === "PMP" ? (p.family ?? builtin?.family ?? "") : p.family;
    const migratedName =
      category === "PCN"
        ? p.name.replace(/^PCN_/i, "")
        : builtin &&
            (p.name === oldName ||
              (builtin.name === "Tap to Go 2.0" && p.name === "Tap to Go"))
          ? builtin.name
          : p.name;
    const name =
      category === "PMP" ? cleanPMPName(migratedName, family) : migratedName;
    const variant =
      category === "PMP" ? (p.variant ?? builtin?.variant) : p.variant;
    const tapMask =
      builtin?.name === "Tap to Go 2.0" && typeof p.mask === "string"
        ? p.mask.replace(
            /^assets\/tap to go_(banner|bonuce)\.webp$/,
            "assets/tap to go 2.0_$1.webp",
          )
        : p.mask;
    const originalMask = ["assets/FS.webp", "assets/FS.png"].includes(tapMask)
      ? "assets/in-read_FS.webp"
      : tapMask;
    const mask =
      typeof originalMask === "string" &&
      /^assets\/(fullhouse|Leading|150H|320H|in-read_basic|in-read_FS)\.png$/.test(
        originalMask,
      )
        ? originalMask.replace(/\.png$/, ".webp")
        : originalMask;
    return p.category === category &&
      p.name === name &&
      p.mask === mask &&
      p.family === family &&
      p.variant === variant
      ? p
      : {
          ...p,
          category,
          name,
          mask,
          ...(family !== undefined ? { family } : {}),
          ...(variant !== undefined ? { variant } : {}),
        };
  });
}
