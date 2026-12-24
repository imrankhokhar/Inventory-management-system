const fs = require("fs");

const schemes = [
  ["harbor-teal", "#0f766e", "#115e59", "#14b8a6", "#0891b2", "#ccfbf1", "#0f766e", "#042f2e", "#f7fafc", "#eef3f6", "#e8eef3", "rgba(15,118,110,0.16)", "rgba(14,165,233,0.12)", "#2dd4bf", "#134e4a", "#5eead4", "#0b1220", "#0f172a", "#111827", "rgba(45,212,191,0.12)", "rgba(14,165,233,0.10)"],
  ["midnight-navy", "#1e3a5f", "#16304f", "#3b82c4", "#5b8fbf", "#e4eef8", "#1e3a5f", "#070d16", "#f5f8fb", "#eef3f7", "#e6edf3", "rgba(30,58,95,0.16)", "rgba(91,143,191,0.12)", "#7eb0dc", "#16304f", "#9ec4e6", "#070d16", "#0c1522", "#122033", "rgba(126,176,220,0.12)", "rgba(91,143,191,0.10)"],
  ["royal-indigo", "#4338ca", "#3730a3", "#6366f1", "#818cf8", "#e0e7ff", "#4338ca", "#1e1b4b", "#f7f7fc", "#eef0f8", "#e7e9f4", "rgba(67,56,202,0.16)", "rgba(129,140,248,0.12)", "#a5b4fc", "#312e81", "#c7d2fe", "#0f0d24", "#16142f", "#1c1940", "rgba(165,180,252,0.12)", "rgba(129,140,248,0.10)"],
  ["sapphire", "#1d4ed8", "#1e40af", "#3b82f6", "#0ea5e9", "#dbeafe", "#1d4ed8", "#0c1d4d", "#f5f8fd", "#eef3fb", "#e6eef8", "rgba(29,78,216,0.15)", "rgba(14,165,233,0.12)", "#60a5fa", "#1e3a8a", "#93c5fd", "#06122e", "#0a1a3d", "#102454", "rgba(96,165,250,0.12)", "rgba(14,165,233,0.10)"],
  ["arctic-cyan", "#0e7490", "#155e75", "#06b6d4", "#22d3ee", "#cffafe", "#0e7490", "#164e63", "#f4fbfc", "#eaf6f8", "#e2f1f4", "rgba(14,116,144,0.15)", "rgba(34,211,238,0.12)", "#67e8f9", "#155e75", "#a5f3fc", "#04232c", "#083540", "#0c4654", "rgba(103,232,249,0.12)", "rgba(34,211,238,0.10)"],
  ["forest-sage", "#3f6b4f", "#345842", "#5f8a6c", "#7d9b76", "#e4efe6", "#3f6b4f", "#1c3326", "#f6f8f5", "#eef3ee", "#e6eee7", "rgba(63,107,79,0.15)", "rgba(125,155,118,0.12)", "#9cbf9f", "#345842", "#c5ddc6", "#101a14", "#16241c", "#1d3024", "rgba(156,191,159,0.12)", "rgba(125,155,118,0.10)"],
  ["olive-grove", "#5c6b3a", "#4b5830", "#7a8a4e", "#a3b18a", "#eef0e4", "#5c6b3a", "#2c331c", "#f8f8f3", "#f1f2ea", "#e9ebdf", "rgba(92,107,58,0.15)", "rgba(163,177,138,0.12)", "#c3d0a4", "#4b5830", "#dce6c4", "#16180f", "#1e2116", "#272b1c", "rgba(195,208,164,0.12)", "rgba(163,177,138,0.10)"],
  ["emerald-manor", "#047857", "#065f46", "#10b981", "#34d399", "#d1fae5", "#047857", "#064e3b", "#f4fbf7", "#eaf6f0", "#e2f1e9", "rgba(4,120,87,0.15)", "rgba(52,211,153,0.12)", "#6ee7b7", "#065f46", "#a7f3d0", "#03261c", "#053528", "#084536", "rgba(110,231,183,0.12)", "rgba(52,211,153,0.10)"],
  ["champagne-gold", "#a16207", "#854d0e", "#ca8a04", "#eab308", "#fef3c7", "#92400e", "#3f2e0b", "#fbf8f1", "#f6f1e6", "#f0e9d8", "rgba(161,98,7,0.14)", "rgba(234,179,8,0.12)", "#ca8a04", "#a16207", "#fde68a", "#1c1608", "#261e0c", "#322812", "rgba(250,204,21,0.12)", "rgba(234,179,8,0.10)"],
  ["amber-bronze", "#b45309", "#92400e", "#d97706", "#f59e0b", "#ffedd5", "#9a3412", "#431407", "#fbf7f2", "#f6efe6", "#f0e6d8", "rgba(180,83,9,0.14)", "rgba(245,158,11,0.12)", "#d97706", "#b45309", "#fcd34d", "#1c1008", "#26160c", "#331e10", "rgba(251,191,36,0.12)", "rgba(245,158,11,0.10)"],
  ["copper-rose", "#b4533a", "#9a3f2c", "#d97766", "#e08a74", "#fde8e2", "#9a3f2c", "#4a231c", "#fbf6f4", "#f6eeeb", "#f0e5e0", "rgba(180,83,58,0.14)", "rgba(224,138,116,0.12)", "#f0b2a3", "#9a3f2c", "#f6d0c6", "#1c100e", "#261612", "#331e18", "rgba(240,178,163,0.12)", "rgba(224,138,116,0.10)"],
  ["dusty-rose", "#9f5d6e", "#864c5b", "#c08497", "#d4a0ad", "#f8e8ed", "#864c5b", "#3f2430", "#fbf7f8", "#f6eef1", "#f0e5e9", "rgba(159,93,110,0.14)", "rgba(212,160,173,0.12)", "#e8b7c3", "#864c5b", "#f3d5dd", "#1c1216", "#26181e", "#331f27", "rgba(232,183,195,0.12)", "rgba(212,160,173,0.10)"],
  ["burgundy-wine", "#9f1239", "#881337", "#e11d48", "#fb7185", "#ffe4e6", "#9f1239", "#4c0519", "#fbf6f7", "#f6eef0", "#f0e5e8", "rgba(159,18,57,0.14)", "rgba(251,113,133,0.12)", "#fb7185", "#881337", "#fda4af", "#1a060c", "#240910", "#320c16", "rgba(251,113,133,0.12)", "rgba(225,29,72,0.10)"],
  ["plum-velvet", "#7e22ce", "#6b21a8", "#a855f7", "#c084fc", "#f3e8ff", "#7e22ce", "#3b0764", "#faf7fc", "#f4eef8", "#ede6f4", "rgba(126,34,206,0.14)", "rgba(192,132,252,0.12)", "#d8b4fe", "#6b21a8", "#e9d5ff", "#16081f", "#1e0c2c", "#2a1140", "rgba(216,180,254,0.12)", "rgba(192,132,252,0.10)"],
  ["orchid-mist", "#a21caf", "#86198f", "#d946ef", "#e879f9", "#fae8ff", "#a21caf", "#4a044e", "#fcf7fd", "#f7eef9", "#f1e6f4", "rgba(162,28,175,0.14)", "rgba(232,121,249,0.12)", "#f0abfc", "#86198f", "#f5d0fe", "#1a061c", "#240828", "#320a36", "rgba(240,171,252,0.12)", "rgba(232,121,249,0.10)"],
  ["slate-graphite", "#334155", "#1e293b", "#64748b", "#94a3b8", "#e2e8f0", "#334155", "#0f172a", "#f7f8fa", "#eef1f4", "#e6eaee", "rgba(51,65,85,0.14)", "rgba(148,163,184,0.12)", "#64748b", "#475569", "#e2e8f0", "#020617", "#0b1220", "#111827", "rgba(203,213,225,0.10)", "rgba(148,163,184,0.08)"],
  ["charcoal-ink", "#27272a", "#18181b", "#52525b", "#71717a", "#f4f4f5", "#27272a", "#09090b", "#f7f7f8", "#efeff0", "#e7e7e8", "rgba(39,39,42,0.12)", "rgba(113,113,122,0.10)", "#52525b", "#3f3f46", "#e4e4e7", "#09090b", "#111113", "#18181b", "rgba(212,212,216,0.10)", "rgba(113,113,122,0.08)"],
  ["terracotta-clay", "#c2410c", "#9a3412", "#ea580c", "#fb923c", "#ffedd5", "#9a3412", "#431407", "#fbf6f2", "#f6eee8", "#f0e5dc", "rgba(194,65,12,0.14)", "rgba(251,146,60,0.12)", "#ea580c", "#c2410c", "#fed7aa", "#1c0c06", "#261208", "#33180c", "rgba(253,186,116,0.12)", "rgba(251,146,60,0.10)"],
  ["seafoam-pearl", "#0f766e", "#115e59", "#2dd4bf", "#5eead4", "#ccfbf1", "#0f766e", "#115e59", "#f4fbf9", "#eaf6f3", "#e2f1ed", "rgba(15,118,110,0.14)", "rgba(94,234,212,0.12)", "#5eead4", "#115e59", "#99f6e4", "#042f2e", "#06403e", "#085652", "rgba(94,234,212,0.12)", "rgba(45,212,191,0.10)"],
  ["lavender-stone", "#6d5b8c", "#5b4b76", "#8b7aa8", "#a78bba", "#efeaf5", "#6d5b8c", "#2e2540", "#f8f6fa", "#f1eef5", "#e9e5ef", "rgba(109,91,140,0.14)", "rgba(167,139,186,0.12)", "#c4b0d6", "#5b4b76", "#ddd0ea", "#14101c", "#1c1626", "#261e34", "rgba(196,176,214,0.12)", "rgba(167,139,186,0.10)"],
];

function block(sel, a) {
  const [
    ,
    accent,
    strong,
    bright,
    secondary,
    soft,
    text,
    sidebar,
    p1,
    p2,
    p3,
    ga,
    gb,
    dAccent,
    dStrong,
    dText,
    dSidebar,
    dp1,
    dp2,
    ga2,
    gb2,
  ] = a;
  const darkSel = sel === ":root, [data-scheme=\"harbor-teal\"]" ? ".dark, .dark[data-scheme=\"harbor-teal\"]" : `.dark${sel}`;
  return `${sel}{
  --accent:${accent}; --accent-strong:${strong}; --accent-bright:${bright}; --accent-secondary:${secondary};
  --accent-soft:${soft}; --accent-text:${text}; --accent-on-dark:${dText};
  --sidebar:${sidebar}; --header-from:${sidebar}; --header-via:#0f172a; --header-to:${strong};
  --page-1:${p1}; --page-2:${p2}; --page-3:${p3}; --glow-a:${ga}; --glow-b:${gb};
}
${darkSel}{
  --accent:${dAccent}; --accent-strong:${bright}; --accent-bright:${dAccent}; --accent-secondary:${secondary};
  --accent-soft:color-mix(in srgb, ${dAccent} 18%, #0f172a); --accent-text:${dText}; --accent-on-dark:${dText};
  --sidebar:${dSidebar}; --header-from:${dSidebar}; --header-via:#0f172a; --header-to:${dStrong};
  --page-1:${dp1}; --page-2:${dp2}; --page-3:${dSidebar}; --glow-a:${ga2}; --glow-b:${gb2};
}
`;
}

let css = block(':root, [data-scheme="harbor-teal"]', schemes[0]);
for (const scheme of schemes.slice(1)) {
  css += block(`[data-scheme="${scheme[0]}"]`, scheme);
}

fs.writeFileSync("src/app/scheme-tokens.css", css);
console.log(`wrote ${schemes.length} schemes`);
