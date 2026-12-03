const originalPlacements = [
  ['fullhouse', 960, 2080],
  ['Leading', 960, 2080],
  ['150H', 960, 450],
  ['320H', 960, 990],
  ['[In-Read] Basic', 800, 1200],
  ['[In-Read] FS', 960, 2080],
  ['[PC] Billboard', 970, 250],
  ['[PC] Native', 800, 450],
].map(([name, w, h], i) => ({
  id: 'p' + i,
  name,
  category: 'PMP',
  w,
  h,
  mask:
    i < 6
      ? 'assets/' +
        ['fullhouse', 'Leading', '150H', '320H', 'in-read_basic', 'in-read_FS'][
          i
        ] +
        '.webp'
      : null,
}));

export const pcnPlacements = [
  {
    id: 'pcn-300x250',
    name: '300x250',
    displayWidth: 300,
    displayHeight: 250,
    w: 600,
    h: 500,
    mask: null,
    category: 'PCN',
  },
  {
    id: 'pcn-320x480',
    name: '320x480',
    displayWidth: 320,
    displayHeight: 480,
    w: 640,
    h: 960,
    mask: null,
    category: 'PCN',
  },
  {
    id: 'pcn-300x600',
    name: '300x600',
    displayWidth: 300,
    displayHeight: 600,
    w: 600,
    h: 1200,
    mask: null,
    category: 'PCN',
  },
  {
    id: 'pcn-970x250',
    name: '970x250',
    displayWidth: 970,
    displayHeight: 250,
    w: 1746,
    h: 450,
    mask: null,
    category: 'PCN',
  },
];

export const defaultPlacements = [...originalPlacements, ...pcnPlacements];

export function addMissingPCNPlacements(saved) {
  const normalizedName = (name) =>
    name
      .trim()
      .toLowerCase()
      .replace(/^pcn[_-]/, '');
  const names = new Set(saved.map((p) => normalizedName(p.name)));
  const ids = new Set(saved.map((p) => p.id));
  return [
    ...saved,
    ...pcnPlacements.filter(
      (p) => !ids.has(p.id) && !names.has(normalizedName(p.name))
    ),
  ];
}

export function placementCategory(placement) {
  if (placement?.category === 'PMP' || placement?.category === 'PCN')
    return placement.category;
  const builtin = defaultPlacements.find((p) => p.id === placement?.id);
  if (builtin) return builtin.category;
  if (/^pcn(?:[_-]|$)/i.test(placement?.name || '')) return 'PCN';
  return null;
}

export function normalizePlacementCategories(placements) {
  return placements.map((p) => {
    const category = placementCategory(p);
    const name = category === 'PCN' ? p.name.replace(/^PCN_/i, '') : p.name;
    const mask =
      typeof p.mask === 'string' &&
      /^assets\/(fullhouse|Leading|150H|320H|in-read_basic|in-read_FS)\.png$/.test(
        p.mask
      )
        ? p.mask.replace(/\.png$/, '.webp')
        : p.mask;
    return p.category === category && p.name === name && p.mask === mask
      ? p
      : { ...p, category, name, mask };
  });
}
