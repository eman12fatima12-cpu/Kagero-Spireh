import { AdaptationState, DamageType, PlayerProfile } from './types';

export function createInitialProfile(): PlayerProfile {
  return {
    meleeHits: 0,
    fireCasts: 0,
    rangedCasts: 0,
    dashes: 0,
    damageTaken: 0,
    kills: 0,
    meleeRatio: 0.34,
    fireRatio: 0.33,
    rangedRatio: 0.33,
  };
}

export function createInitialAdaptation(): AdaptationState {
  return {
    corridorBias: 0,
    coverDensity: 0.12,
    fireResistance: 0,
    rangedResistance: 0,
    meleeResistance: 0,
    activeDirectives: ['BASELINE FLOOR — AI PROFILING PLAYER SIGNATURE'],
  };
}

export function recordPlayerAction(
  profile: PlayerProfile,
  type: DamageType | 'dash' | 'kill' | 'hitTaken',
  amount = 1,
): void {
  if (type === 'melee') profile.meleeHits += amount;
  else if (type === 'fire') profile.fireCasts += amount;
  else if (type === 'ranged') profile.rangedCasts += amount;
  else if (type === 'dash') profile.dashes += amount;
  else if (type === 'kill') profile.kills += amount;
  else if (type === 'hitTaken') profile.damageTaken += amount;

  const totalAttacks = Math.max(
    1,
    profile.meleeHits + profile.fireCasts + profile.rangedCasts,
  );
  profile.meleeRatio = profile.meleeHits / totalAttacks;
  profile.fireRatio = profile.fireCasts / totalAttacks;
  profile.rangedRatio = profile.rangedCasts / totalAttacks;
}

/**
 * Computes next-floor dungeon layout biases & enemy counter-resistances
 * from the tracked PlayerProfile (Rule-Based Adaptation Engine).
 */
export function computeAdaptation(
  profile: PlayerProfile,
  floor: number,
): AdaptationState {
  const totalAttacks =
    profile.meleeHits + profile.fireCasts + profile.rangedCasts;
  if (totalAttacks < 3 || floor <= 1) {
    return createInitialAdaptation();
  }

  const directives: string[] = [];
  const scale = Math.min(1, 0.45 + (floor - 1) * 0.16);

  // Fire AoE counter: narrow corridors + Fire-Ward resistance
  let corridorBias = 0;
  let fireResistance = 0;
  if (profile.fireRatio > 0.35) {
    corridorBias = Math.min(0.95, (profile.fireRatio - 0.25) * 1.45);
    fireResistance = Math.min(0.58, (profile.fireRatio - 0.22) * 0.9 * scale);
    directives.push(
      `FIRE AOE DETECTED (${Math.round(profile.fireRatio * 100)}%) — CORRIDORS NARROWED & FIRE-WARD EQUIPPED`,
    );
  } else {
    fireResistance = Math.min(0.25, profile.fireRatio * 0.35 * scale);
  }

  // Ranged Spirit counter: spawn cover monoliths + Astral Barrier resistance
  let coverDensity = 0.14;
  let rangedResistance = 0;
  if (profile.rangedRatio > 0.34) {
    coverDensity = Math.min(0.75, 0.2 + (profile.rangedRatio - 0.25) * 1.1);
    rangedResistance = Math.min(
      0.58,
      (profile.rangedRatio - 0.22) * 0.9 * scale,
    );
    directives.push(
      `RANGED FOCUS (${Math.round(profile.rangedRatio * 100)}%) — COVER MONOLITHS DEPLOYED & SPIRIT DEFLECTION`,
    );
  } else {
    rangedResistance = Math.min(0.25, profile.rangedRatio * 0.35 * scale);
  }

  // Melee rush counter: parry armor + flanking ambushes
  let meleeResistance = 0;
  if (profile.meleeRatio > 0.48) {
    meleeResistance = Math.min(0.52, (profile.meleeRatio - 0.35) * 0.85 * scale);
    directives.push(
      `BLADE RUSH (${Math.round(profile.meleeRatio * 100)}%) — ONI PARRY PLATING & KITE PROTOCOLS ACTIVE`,
    );
  } else {
    meleeResistance = Math.min(0.22, profile.meleeRatio * 0.3 * scale);
  }

  if (directives.length === 0) {
    directives.push(
      `BALANCED STYLE — ADAPTIVE MIXED SQUADS DEPLOYED FOR FLOOR ${floor}`,
    );
  }

  return {
    corridorBias,
    coverDensity,
    fireResistance,
    rangedResistance,
    meleeResistance,
    activeDirectives: directives,
  };
}
