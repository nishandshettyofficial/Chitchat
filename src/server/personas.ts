const ADJECTIVES = [
  'Shadow',
  'Velvet',
  'Silent',
  'Neon',
  'Cipher',
  'Cobalt',
  'Amber',
  'Hollow',
  'Drift',
  'Static',
  'Crimson',
  'Lunar',
  'Signal',
  'Vapor',
  'Frost',
  'Phantom',
];

const ANIMALS = [
  'Lynx',
  'Owl',
  'Fox',
  'Raven',
  'Koala',
  'Falcon',
  'Otter',
  'Viper',
  'Wolf',
  'Mantis',
  'Crane',
  'Badger',
  'Puma',
  'Finch',
  'Gecko',
  'Heron',
];

const COLORS = [
  '#10b981',
  '#38bdf8',
  '#f59e0b',
  '#f43f5e',
  '#a3e635',
  '#22d3ee',
  '#fb923c',
  '#e879f9',
];

export function assignPersona(existingNames: Set<string>): { codename: string; color: string } {
  for (let attempt = 0; attempt < 40; attempt++) {
    const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
    const animal = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
    const codename = `${adj} ${animal}`;
    if (!existingNames.has(codename)) {
      const color = COLORS[existingNames.size % COLORS.length];
      return { codename, color };
    }
  }
  const fallback = `Guest ${Math.floor(100 + Math.random() * 900)}`;
  return { codename: fallback, color: COLORS[existingNames.size % COLORS.length] };
}
