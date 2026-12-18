export const AVATAR_IDS = [
  'ghost',
  'cat',
  'fox',
  'alien',
  'bolt',
  'flame',
  'crown',
  'skull',
] as const;

export type AvatarId = (typeof AVATAR_IDS)[number];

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

export function randomCodename(): string {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const animal = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
  return `${adj} ${animal}`;
}

export function assignPersona(existingNames: Set<string>): {
  codename: string;
  avatar: AvatarId;
  color: string;
} {
  const color = COLORS[existingNames.size % COLORS.length];
  const avatar = AVATAR_IDS[Math.floor(Math.random() * AVATAR_IDS.length)];

  for (let attempt = 0; attempt < 40; attempt++) {
    const codename = randomCodename();
    if (!existingNames.has(codename)) {
      return { codename, avatar, color };
    }
  }
  const fallback = `Guest ${Math.floor(100 + Math.random() * 900)}`;
  return { codename: fallback, avatar, color };
}
