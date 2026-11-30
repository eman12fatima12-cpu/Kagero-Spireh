export type GeneratorStyle = 'dungeon' | 'maze' | 'cave' | 'serpent';

export type TileChar =
  | '#'
  | '.'
  | '+'
  | 'C'
  | 'T'
  | 'P'
  | 'E'
  | 'M'
  | 'S'
  | 'W';

export type EnemyState = 'PATROL' | 'CHASE' | 'ATTACK' | 'COVER' | 'FLEE';

export type EnemyArchetype = 'oni_vanguard' | 'kitsune_caster' | 'astral_golem';

export type DamageType = 'melee' | 'fire' | 'ranged';

export type GameStatus =
  | 'title'
  | 'playing'
  | 'paused'
  | 'transition'
  | 'escaped'
  | 'victory'
  | 'gameover';

export interface LevelTheme {
  level: number;
  name: string;
  subtitle: string;
  fogColor: number;
  floorTint: number;
  wallTint: number;
  hemiSky: number;
  hemiGround: number;
  keyLightColor: number;
  defaultStyle: GeneratorStyle;
}

export const LEVEL_THEMES: LevelTheme[] = [
  {
    level: 1,
    name: 'Sunken Moss Crypt',
    subtitle: 'Damp flagstones & ancient shrine vaults',
    fogColor: 0x0b101b,
    floorTint: 0x9fb4c7,
    wallTint: 0x8ea0b5,
    hemiSky: 0x7aa2d4,
    hemiGround: 0x1d2621,
    keyLightColor: 0xffdfb8,
    defaultStyle: 'dungeon',
  },
  {
    level: 2,
    name: 'Obsidian Forge Maze',
    subtitle: 'Narrow volcanic corridors & ember braziers',
    fogColor: 0x140a0b,
    floorTint: 0x8c7b78,
    wallTint: 0x735b59,
    hemiSky: 0xd97757,
    hemiGround: 0x1f110f,
    keyLightColor: 0xffcaa0,
    defaultStyle: 'maze',
  },
  {
    level: 3,
    name: 'Flooded Jade Caverns',
    subtitle: 'Natural grottos & reflective shrine pools',
    fogColor: 0x071318,
    floorTint: 0x89b3b8,
    wallTint: 0x6b8f99,
    hemiSky: 0x5ec7d4,
    hemiGround: 0x122226,
    keyLightColor: 0xe6f2ff,
    defaultStyle: 'cave',
  },
  {
    level: 4,
    name: 'Crimson Torii Labyrinth',
    subtitle: 'Cyclical sentinel halls & war-ward shrines',
    fogColor: 0x140814,
    floorTint: 0xa6899d,
    wallTint: 0x855a73,
    hemiSky: 0xc084fc,
    hemiGround: 0x26121b,
    keyLightColor: 0xffd6cc,
    defaultStyle: 'serpent',
  },
  {
    level: 5,
    name: 'Astral Spire Sanctum',
    subtitle: 'Apex chamber & Grand Escape Gate',
    fogColor: 0x09081c,
    floorTint: 0x99a5d6,
    wallTint: 0x7278a8,
    hemiSky: 0x93c5fd,
    hemiGround: 0x1c1633,
    keyLightColor: 0xfff0d6,
    defaultStyle: 'dungeon',
  },
];

export interface GridPoint {
  x: number;
  z: number;
}

export interface RoomRect {
  x: number;
  z: number;
  w: number;
  h: number;
  cx: number;
  cz: number;
}

export interface PlayerProfile {
  meleeHits: number;
  fireCasts: number;
  rangedCasts: number;
  dashes: number;
  damageTaken: number;
  kills: number;
  meleeRatio: number;
  fireRatio: number;
  rangedRatio: number;
}

export interface AdaptationState {
  corridorBias: number;
  coverDensity: number;
  fireResistance: number;
  rangedResistance: number;
  meleeResistance: number;
  activeDirectives: string[];
}

export interface EnemyRadarDot {
  x: number;
  z: number;
  state: EnemyState;
  archetype: EnemyArchetype;
  hpRatio: number;
}

export interface HudSnapshot {
  status: GameStatus;
  floor: number;
  maxFloors: number;
  levelName: string;
  levelSubtitle: string;
  seed: number;
  generatorStyle: GeneratorStyle;
  hp: number;
  maxHp: number;
  spirit: number;
  maxSpirit: number;
  score: number;
  comboCount: number;
  enemiesAlive: number;
  enemiesTotal: number;
  portalUnlocked: boolean;
  sealBroken: boolean;
  escapeActive: boolean;
  escapeTimeLeft: number | null;
  nearSeal: boolean;
  nearPortal: boolean;
  cooldowns: {
    melee: number;
    fire: number;
    ranged: number;
    dash: number;
  };
  profile: PlayerProfile;
  adaptation: AdaptationState;
  playerGrid: GridPoint;
  portalGrid: GridPoint;
  sealGrid: GridPoint | null;
  mapWidth: number;
  mapHeight: number;
  gridSample: string[];
  enemyDots: EnemyRadarDot[];
  bannerText: string | null;
}
