export type GeneratorStyle =
  | 'dungeon'
  | 'maze'
  | 'cave'
  | 'serpent'
  | 'arena'
  | 'catacombs'
  | 'citadel'
  | 'spiral';

export type CameraMode = 'isometric' | 'heroic' | 'overhead' | 'orbit';

export type HeroPerkId = 'blade_master' | 'pyro_alchemist' | 'phantom_strider';

export const CAMERA_MODES: { id: CameraMode; label: string; short: string }[] = [
  { id: 'isometric', label: 'Action Iso', short: 'Iso' },
  { id: 'heroic', label: 'Heroic Chase', short: 'Chase' },
  { id: 'overhead', label: 'Tactical Top', short: 'Top' },
  { id: 'orbit', label: 'Free Orbit', short: 'Orbit' },
];

export const HERO_PERKS: {
  id: HeroPerkId;
  label: string;
  desc: string;
  accent: string;
}[] = [
  {
    id: 'blade_master',
    label: 'Blade Master',
    desc: '+22% Slash DMG & wider combo stun',
    accent: 'border-cyan-400/60 text-cyan-200',
  },
  {
    id: 'pyro_alchemist',
    label: 'Arcane Alchemist',
    desc: '+25% Fire/Tempest DMG & longer status',
    accent: 'border-orange-400/60 text-orange-200',
  },
  {
    id: 'phantom_strider',
    label: 'Phantom Strider',
    desc: '+16% Speed, faster Spirit & cooldowns',
    accent: 'border-emerald-400/60 text-emerald-200',
  },
];

export type VisualThemeId =
  | 'auto'
  | 'neon_sakura'
  | 'crimson_eclipse'
  | 'cyber_abyss'
  | 'emerald_ruins'
  | 'golden_imperial'
  | 'arctic_void';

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
  petalColor: number;
  defaultStyle: GeneratorStyle;
}

export interface VisualThemePreset {
  id: VisualThemeId;
  label: string;
  swatch: string;
  fogColor: number;
  floorTint: number;
  wallTint: number;
  hemiSky: number;
  hemiGround: number;
  keyLightColor: number;
  petalColor: number;
}

export const VISUAL_THEMES: VisualThemePreset[] = [
  {
    id: 'auto',
    label: 'Biome Auto',
    swatch: '#38bdf8',
    fogColor: 0x0b101b,
    floorTint: 0x9fb4c7,
    wallTint: 0x8ea0b5,
    hemiSky: 0x7aa2d4,
    hemiGround: 0x1d2621,
    keyLightColor: 0xffdfb8,
    petalColor: 0xfda4af,
  },
  {
    id: 'neon_sakura',
    label: 'Neon Sakura',
    swatch: '#f472b6',
    fogColor: 0x13081c,
    floorTint: 0x9aa4cf,
    wallTint: 0x765e99,
    hemiSky: 0xd946ef,
    hemiGround: 0x241230,
    keyLightColor: 0xffd6ec,
    petalColor: 0xf9a8d4,
  },
  {
    id: 'crimson_eclipse',
    label: 'Crimson Eclipse',
    swatch: '#f43f5e',
    fogColor: 0x18070b,
    floorTint: 0x9c7474,
    wallTint: 0x73444b,
    hemiSky: 0xfb7185,
    hemiGround: 0x280d12,
    keyLightColor: 0xffc4b8,
    petalColor: 0xfda4af,
  },
  {
    id: 'cyber_abyss',
    label: 'Cyber Abyss',
    swatch: '#22d3ee',
    fogColor: 0x061221,
    floorTint: 0x7ab8d9,
    wallTint: 0x4d7ea8,
    hemiSky: 0x38bdf8,
    hemiGround: 0x0b1e2e,
    keyLightColor: 0xd8f3ff,
    petalColor: 0x67e8f9,
  },
  {
    id: 'emerald_ruins',
    label: 'Emerald Ruins',
    swatch: '#10b981',
    fogColor: 0x061612,
    floorTint: 0x84b8a1,
    wallTint: 0x578572,
    hemiSky: 0x34d399,
    hemiGround: 0x102920,
    keyLightColor: 0xdcfce7,
    petalColor: 0x6ee7b7,
  },
  {
    id: 'golden_imperial',
    label: 'Golden Imperial',
    swatch: '#f59e0b',
    fogColor: 0x171107,
    floorTint: 0xb8a37d,
    wallTint: 0x8a7048,
    hemiSky: 0xfbbf24,
    hemiGround: 0x291e0b,
    keyLightColor: 0xfff3c4,
    petalColor: 0xfde68a,
  },
  {
    id: 'arctic_void',
    label: 'Arctic Void',
    swatch: '#93c5fd',
    fogColor: 0x0b1628,
    floorTint: 0xb5d0eb,
    wallTint: 0x7b98bd,
    hemiSky: 0x93c5fd,
    hemiGround: 0x192842,
    keyLightColor: 0xf0f9ff,
    petalColor: 0xbae6fd,
  },
];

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
    petalColor: 0xfda4af,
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
    petalColor: 0xfdba74,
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
    petalColor: 0x6ee7b7,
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
    petalColor: 0xfda4af,
    defaultStyle: 'serpent',
  },
  {
    level: 5,
    name: 'Astral Spire Sanctum',
    subtitle: 'Starlit chamber & crystalline monoliths',
    fogColor: 0x09081c,
    floorTint: 0x99a5d6,
    wallTint: 0x7278a8,
    hemiSky: 0x93c5fd,
    hemiGround: 0x1c1633,
    keyLightColor: 0xfff0d6,
    petalColor: 0xc4b5fd,
    defaultStyle: 'dungeon',
  },
  {
    level: 6,
    name: 'Glacial Abyssal Vaults',
    subtitle: 'Frozen subterranean fissures & rime pillars',
    fogColor: 0x081526,
    floorTint: 0xa8c6e0,
    wallTint: 0x7596b8,
    hemiSky: 0x7dd3fc,
    hemiGround: 0x14263b,
    keyLightColor: 0xe0f2fe,
    petalColor: 0xbae6fd,
    defaultStyle: 'catacombs',
  },
  {
    level: 7,
    name: 'Thunder Shrine Bastion',
    subtitle: 'Storm-charged labyrinths & bronze wards',
    fogColor: 0x0e0c1f,
    floorTint: 0x9094bd,
    wallTint: 0x6b6d9c,
    hemiSky: 0x818cf8,
    hemiGround: 0x1d1b38,
    keyLightColor: 0xeef2ff,
    petalColor: 0xa5b4fc,
    defaultStyle: 'citadel',
  },
  {
    level: 8,
    name: 'Sakura Phantom Cloister',
    subtitle: 'Moonlit blossom halls & drifting spirits',
    fogColor: 0x15091a,
    floorTint: 0xb099b8,
    wallTint: 0x876a91,
    hemiSky: 0xf472b6,
    hemiGround: 0x29152e,
    keyLightColor: 0xffe4f3,
    petalColor: 0xf9a8d4,
    defaultStyle: 'spiral',
  },
  {
    level: 9,
    name: 'Molten Caldera Core',
    subtitle: 'Scorched basalt grottos & cinder vents',
    fogColor: 0x190806,
    floorTint: 0x966e65,
    wallTint: 0x704940,
    hemiSky: 0xf97316,
    hemiGround: 0x2b100b,
    keyLightColor: 0xffedd5,
    petalColor: 0xfb923c,
    defaultStyle: 'arena',
  },
  {
    level: 10,
    name: 'Starlight Clockwork Keep',
    subtitle: 'Symmetric arcane vaults & rune engines',
    fogColor: 0x081022,
    floorTint: 0x8fa8cc,
    wallTint: 0x627ea3,
    hemiSky: 0x38bdf8,
    hemiGround: 0x132038,
    keyLightColor: 0xe0f7ff,
    petalColor: 0x67e8f9,
    defaultStyle: 'citadel',
  },
  {
    level: 11,
    name: 'Emerald Venom Catacombs',
    subtitle: 'Overgrown toxic passages & jade idols',
    fogColor: 0x061611,
    floorTint: 0x7eb09a,
    wallTint: 0x51806b,
    hemiSky: 0x10b981,
    hemiGround: 0x0f291e,
    keyLightColor: 0xd1fae5,
    petalColor: 0x34d399,
    defaultStyle: 'catacombs',
  },
  {
    level: 12,
    name: 'Solaris Amber Citadel',
    subtitle: 'Sun-forged sandstone rings & golden wards',
    fogColor: 0x171006,
    floorTint: 0xbda47b,
    wallTint: 0x8f7248,
    hemiSky: 0xfbbf24,
    hemiGround: 0x2b1f0d,
    keyLightColor: 0xfef3c7,
    petalColor: 0xfde047,
    defaultStyle: 'arena',
  },
  {
    level: 13,
    name: 'Shadowmoon Prison',
    subtitle: 'Deep eclipse cellblocks & vanguard patrols',
    fogColor: 0x0c0814,
    floorTint: 0x88839e,
    wallTint: 0x625d78,
    hemiSky: 0xa855f7,
    hemiGround: 0x1b1429,
    keyLightColor: 0xf3e8ff,
    petalColor: 0xd8b4fe,
    defaultStyle: 'spiral',
  },
  {
    level: 14,
    name: 'Celestial Rift Gauntlet',
    subtitle: 'Fractured void corridors & twin guardians',
    fogColor: 0x11071a,
    floorTint: 0x9987b8,
    wallTint: 0x6e5b8f,
    hemiSky: 0xe879f9,
    hemiGround: 0x221033,
    keyLightColor: 0xfdf4ff,
    petalColor: 0xf0abfc,
    defaultStyle: 'citadel',
  },
  {
    level: 15,
    name: 'Apex Kagero Throne',
    subtitle: 'Summit sanctum & Grand Extraction Portal',
    fogColor: 0x140610,
    floorTint: 0xa892b0,
    wallTint: 0x7a5c80,
    hemiSky: 0xf43f5e,
    hemiGround: 0x240d1d,
    keyLightColor: 0xffe4e6,
    petalColor: 0xfb7185,
    defaultStyle: 'arena',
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

export type StatusEffectType = 'burn' | 'freeze' | 'stun';

export interface ActiveStatusEffect {
  type: StatusEffectType;
  remaining: number;
  duration: number;
}

export interface EnemyTargetHudInfo {
  name: string;
  archetype: EnemyArchetype;
  hp: number;
  maxHp: number;
  statuses: ActiveStatusEffect[];
}

export interface EnemyRadarDot {
  x: number;
  z: number;
  state: EnemyState;
  archetype: EnemyArchetype;
  hpRatio: number;
  isBoss?: boolean;
}

export interface DamagePopup {
  id: number;
  x: number;
  y: number;
  text: string;
  kind: 'hit' | 'crit' | 'heal' | 'relic' | 'resist' | 'hurt';
}

export interface BossHudInfo {
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  enraged: boolean;
  statuses: ActiveStatusEffect[];
}

export const BOSS_FLOORS = new Set<number>([3, 5, 6, 9, 10, 12, 15]);

export interface HudSnapshot {
  status: GameStatus;
  playerName: string;
  visualTheme: VisualThemeId;
  cameraMode: CameraMode;
  heroPerk: HeroPerkId;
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
  bestScore: number;
  isNewRecord: boolean;
  powerBonusPct: number;
  relicsCollected: number;
  comboCount: number;
  aegisActive: boolean;
  enemiesAlive: number;
  enemiesTotal: number;
  playerStatuses: ActiveStatusEffect[];
  targetEnemy: EnemyTargetHudInfo | null;
  boss: BossHudInfo | null;
  damagePopups: DamagePopup[];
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
    tempest: number;
    aegis: number;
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

export function computeRunRank(hud: HudSnapshot): {
  grade: 'S' | 'A' | 'B' | 'C';
  label: string;
  accent: string;
} {
  if (hud.status === 'victory') {
    if (hud.score >= 4500 || hud.relicsCollected >= 4) {
      return {
        grade: 'S',
        label: 'APEX KAGERO MASTER',
        accent: 'text-amber-300 border-amber-400/60 bg-amber-500/15',
      };
    }
    return {
      grade: 'A',
      label: 'SPIRE CONQUEROR',
      accent: 'text-cyan-300 border-cyan-400/60 bg-cyan-500/15',
    };
  }
  if (hud.status === 'escaped') {
    if (hud.score >= 1600 || (hud.escapeTimeLeft ?? 0) >= 18) {
      return {
        grade: 'S',
        label: 'PHANTOM EXTRACTION',
        accent: 'text-emerald-300 border-emerald-400/60 bg-emerald-500/15',
      };
    }
    return {
      grade: 'A',
      label: 'SWIFT SURVIVOR',
      accent: 'text-cyan-300 border-cyan-400/60 bg-cyan-500/15',
    };
  }
  if (hud.score >= 1800 || hud.floor >= 4) {
    return {
      grade: 'B',
      label: 'SEASONED BLADE',
      accent: 'text-violet-300 border-violet-400/60 bg-violet-500/15',
    };
  }
  return {
    grade: 'C',
    label: 'INITIATE VANGUARD',
    accent: 'text-slate-300 border-slate-500/50 bg-slate-800/40',
  };
}

