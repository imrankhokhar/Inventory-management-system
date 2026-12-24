export const SCHEME_STORAGE_KEY = "stockdesk-scheme";
export const DEFAULT_SCHEME_ID = "harbor-teal";

export type ColorScheme = {
  id: string;
  name: string;
  description: string;
  swatches: [string, string, string];
};

export const COLOR_SCHEMES: ColorScheme[] = [
  {
    id: "harbor-teal",
    name: "Harbor Teal",
    description: "Calm teal with a soft cyan finish.",
    swatches: ["#0f766e", "#0891b2", "#134e4a"],
  },
  {
    id: "midnight-navy",
    name: "Midnight Navy",
    description: "Deep navy with a quiet steel blue.",
    swatches: ["#1e3a5f", "#3b82c4", "#0f1c2e"],
  },
  {
    id: "royal-indigo",
    name: "Royal Indigo",
    description: "Refined indigo for a composed workspace.",
    swatches: ["#4338ca", "#6366f1", "#1e1b4b"],
  },
  {
    id: "sapphire",
    name: "Sapphire",
    description: "Clear sapphire blue with crisp contrast.",
    swatches: ["#1d4ed8", "#38bdf8", "#0c1d4d"],
  },
  {
    id: "arctic-cyan",
    name: "Arctic Cyan",
    description: "Cool cyan light with an icy finish.",
    swatches: ["#0e7490", "#22d3ee", "#164e63"],
  },
  {
    id: "forest-sage",
    name: "Forest Sage",
    description: "Soft sage green with woodland depth.",
    swatches: ["#3f6b4f", "#7d9b76", "#1c3326"],
  },
  {
    id: "olive-grove",
    name: "Olive Grove",
    description: "Muted olive and warm stone tones.",
    swatches: ["#5c6b3a", "#a3b18a", "#2c331c"],
  },
  {
    id: "emerald-manor",
    name: "Emerald Manor",
    description: "Rich emerald with a polished glow.",
    swatches: ["#047857", "#34d399", "#064e3b"],
  },
  {
    id: "champagne-gold",
    name: "Champagne Gold",
    description: "Warm gold with a soft ivory mood.",
    swatches: ["#a16207", "#eab308", "#3f2e0b"],
  },
  {
    id: "amber-bronze",
    name: "Amber Bronze",
    description: "Bronze amber with a gentle warmth.",
    swatches: ["#b45309", "#f59e0b", "#431407"],
  },
  {
    id: "copper-rose",
    name: "Copper Rose",
    description: "Copper and rose for a graceful accent.",
    swatches: ["#b4533a", "#e08a74", "#4a231c"],
  },
  {
    id: "dusty-rose",
    name: "Dusty Rose",
    description: "Soft rose with a quiet, elegant tone.",
    swatches: ["#9f5d6e", "#d4a0ad", "#3f2430"],
  },
  {
    id: "burgundy-wine",
    name: "Burgundy Wine",
    description: "Deep wine red with velvet contrast.",
    swatches: ["#9f1239", "#e11d48", "#4c0519"],
  },
  {
    id: "plum-velvet",
    name: "Plum Velvet",
    description: "Plum purple with a smooth finish.",
    swatches: ["#7e22ce", "#c084fc", "#3b0764"],
  },
  {
    id: "orchid-mist",
    name: "Orchid Mist",
    description: "Light orchid with a misty softness.",
    swatches: ["#a21caf", "#e879f9", "#4a044e"],
  },
  {
    id: "slate-graphite",
    name: "Slate Graphite",
    description: "Neutral graphite for a quiet interface.",
    swatches: ["#334155", "#64748b", "#0f172a"],
  },
  {
    id: "charcoal-ink",
    name: "Charcoal Ink",
    description: "Ink black with restrained silver light.",
    swatches: ["#27272a", "#71717a", "#09090b"],
  },
  {
    id: "terracotta-clay",
    name: "Terracotta Clay",
    description: "Earthy clay with warm, grounded color.",
    swatches: ["#c2410c", "#fb923c", "#431407"],
  },
  {
    id: "seafoam-pearl",
    name: "Seafoam Pearl",
    description: "Pearl seafoam with a fresh coastal feel.",
    swatches: ["#0f766e", "#5eead4", "#115e59"],
  },
  {
    id: "lavender-stone",
    name: "Lavender Stone",
    description: "Lavender and stone for a gentle palette.",
    swatches: ["#6d5b8c", "#a78bba", "#2e2540"],
  },
];

export const SCHEME_IDS = COLOR_SCHEMES.map((scheme) => scheme.id);

export function isSchemeId(value: string | null): value is string {
  return Boolean(value && SCHEME_IDS.includes(value));
}

export function getScheme(id: string | null | undefined) {
  return (
    COLOR_SCHEMES.find((scheme) => scheme.id === id) ??
    COLOR_SCHEMES.find((scheme) => scheme.id === DEFAULT_SCHEME_ID)!
  );
}

export function getStoredScheme() {
  if (typeof window === "undefined") return DEFAULT_SCHEME_ID;
  try {
    const stored = window.localStorage.getItem(SCHEME_STORAGE_KEY);
    return isSchemeId(stored) ? stored : DEFAULT_SCHEME_ID;
  } catch {
    return DEFAULT_SCHEME_ID;
  }
}

export function applyScheme(id: string) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.scheme = isSchemeId(id)
    ? id
    : DEFAULT_SCHEME_ID;
}
