export type RngFn = () => number;

/**
 * Deterministic mulberry32 PRNG for reproducible tests and simulations.
 */
export function createSeededRng(seed: number): RngFn {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const defaultRng: RngFn = () => Math.random();

export function pickRandom<T>(items: readonly T[], rng: RngFn = defaultRng): T {
  const index = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[index];
}

export function pickWeighted<T>(
  entries: readonly { item: T; weight: number }[],
  rng: RngFn = defaultRng
): T {
  const total = entries.reduce((sum, e) => sum + e.weight, 0);
  let roll = rng() * total;
  for (const entry of entries) {
    roll -= entry.weight;
    if (roll <= 0) {
      return entry.item;
    }
  }
  return entries[entries.length - 1].item;
}

export function randomInt(min: number, max: number, rng: RngFn = defaultRng): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

let idCounter = 0;
export function generateId(prefix = 'id'): string {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}_${Math.floor(
    Math.random() * 10000
  ).toString(36)}`;
}
