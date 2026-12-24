// Everything printed on the pieces of Sierra Mansa: habitats, animals and land.

export const HABITATS = ['peaks', 'forest', 'grassland', 'lagoon', 'canyon'] as const;
export type Habitat = (typeof HABITATS)[number];

export const ANIMALS = ['condor', 'puma', 'toucan', 'capybara', 'flamingo'] as const;
export type Animal = (typeof ANIMALS)[number];

/** Each animal lives in two habitats, and each habitat is home to two animals. */
export const HOMES: Record<Animal, readonly [Habitat, Habitat]> = {
  condor: ['canyon', 'peaks'],
  puma: ['peaks', 'forest'],
  toucan: ['forest', 'grassland'],
  capybara: ['grassland', 'lagoon'],
  flamingo: ['lagoon', 'canyon'],
};

export const livesIn = (animal: Animal, habitat: Habitat | null): boolean =>
  habitat !== null && HOMES[animal].includes(habitat);

export const residents = (habitat: Habitat): Animal[] =>
  ANIMALS.filter((a) => livesIn(a, habitat));

/** One of the two hexagons of a land piece. */
export interface Half {
  habitat: Habitat;
  /** The first animal of this kind to settle here brings a firefly. */
  den: Animal | null;
}

/** A land piece: two hexagons side by side. */
export type Piece = [Half, Half];

export const ROUNDS = 16;
export const LOTS = 4;
export const ANIMALS_EACH = 20;

/**
 * 80 pieces. Every pair of different habitats comes six times, twice with a
 * den: once on either half. Every habitat also comes as a double, four times,
 * two of them with a den: one for each resident.
 */
export function allPieces(): Piece[] {
  const pieces: Piece[] = [];
  const half = (habitat: Habitat, den: Animal | null = null): Half => ({ habitat, den });
  HABITATS.forEach((a, i) => {
    for (const den of [null, null, ...residents(a)]) pieces.push([half(a, den), half(a)]);
    HABITATS.slice(i + 1).forEach((b, apart) => {
      for (let plain = 0; plain < 4; plain++) pieces.push([half(a), half(b)]);
      // This way every animal has its den beside two different habitats.
      pieces.push([half(a, residents(a)[apart % 2]), half(b)], [half(a), half(b, residents(b)[(apart + 1) % 2])]);
    });
  });
  return pieces;
}
