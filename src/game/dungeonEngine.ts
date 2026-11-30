import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  computeAdaptation,
  createInitialAdaptation,
  createInitialProfile,
  recordPlayerAction,
} from './adaptationEngine';
import { soundEngine } from './audio';
import {
  DungeonMap,
  generateDungeon,
  isWalkableTile,
} from './dungeonGenerator';
import { createMaterialBundle, MaterialBundle } from './materials';
import {
  buildAnimeHero,
  buildEnemyModel,
  buildEscapeSealGroup,
  buildLanternGroup,
  buildPortalGroup,
  EnemyRig,
  EscapeSealRig,
  HeroRig,
  PortalRig,
} from './models';
import {
  findCoverOrRetreatCell,
  findGridPath,
  hasLineOfSight,
} from './pathfinding';
import {
  ActiveStatusEffect,
  AdaptationState,
  BOSS_FLOORS,
  BossHudInfo,
  CAMERA_MODES,
  CameraMode,
  DamagePopup,
  DamageType,
  EnemyArchetype,
  EnemyState,
  EnemyTargetHudInfo,
  GameStatus,
  GeneratorStyle,
  GridPoint,
  HERO_PERKS,
  HeroPerkId,
  HudSnapshot,
  LEVEL_THEMES,
  PlayerProfile,
  StatusEffectType,
  VISUAL_THEMES,
  VisualThemeId,
} from './types';

const TILE_SIZE = 3.2;
const MAP_W = 29;
const MAP_H = 29;
const MAX_FLOORS = 15;

const BOSS_TITLES: Record<number, { name: string; title: string }> = {
  3: { name: 'MIZUCHI', title: 'Jade Cavern Leviathan' },
  5: { name: 'ASTRALON', title: 'Spire Sanctum Warden' },
  6: { name: 'HYOURIN', title: 'Glacial Vault Sentinel' },
  9: { name: 'KAGU-TSUCHI', title: 'Molten Caldera Demon' },
  10: { name: 'CHRONOS-IX', title: 'Clockwork Rune Sovereign' },
  12: { name: 'AMATERAS', title: 'Solaris Citadel Archon' },
  15: { name: 'KAGERO EMPEROR', title: 'Apex Abyssal Overlord' },
};

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

interface StatusRuntime {
  remaining: number;
  duration: number;
  tickTimer: number;
}

type StatusMap = Partial<Record<StatusEffectType, StatusRuntime>>;

interface EnemyEntity {
  id: number;
  archetype: EnemyArchetype;
  rig: EnemyRig;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  facing: number;
  hp: number;
  maxHp: number;
  speed: number;
  attackRange: number;
  attackDamage: number;
  state: EnemyState;
  stateTimer: number;
  attackCooldown: number;
  windupTimer: number;
  windupDuration: number;
  hasTelegraphed: boolean;
  hitFlashTimer: number;
  statuses: StatusMap;
  statusParticleTimer: number;
  patrolTarget: GridPoint;
  path: GridPoint[];
  pathTimer: number;
  isBoss: boolean;
  bossName?: string;
  bossTitle?: string;
}

interface LootOrbEntity {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  kind: 'vital' | 'spirit';
  life: number;
  phase: number;
}

interface RelicShrineEntity {
  pedestal: THREE.Mesh;
  crystal: THREE.Mesh;
  pos: THREE.Vector3;
  collected: boolean;
  phase: number;
}

interface ActivePopup {
  id: number;
  worldPos: THREE.Vector3;
  text: string;
  kind: DamagePopup['kind'];
  life: number;
}

interface ProjectileEntity {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  fromPlayer: boolean;
  damage: number;
  damageType: DamageType;
  life: number;
  statusEffect?: {
    type: StatusEffectType;
    duration: number;
  };
}

interface SlashVfx {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
}

interface Particle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  color: THREE.Color;
  size: number;
}

export class SmartDungeonEngine {
  private container: HTMLElement;
  private onHudUpdate: (snap: HudSnapshot) => void;

  private isSoftwareGl: boolean;
  private isMobile: boolean;
  private qualityTier: 'high' | 'medium' | 'low' = 'high';
  private avgRawDt = 0.0167;
  private slowFrameStreak = 0;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private mats: MaterialBundle;

  private dirLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private torchLights: { light: THREE.PointLight; baseIntensity: number; phase: number }[] = [];

  private levelGroup: THREE.Group;
  private fxGroup: THREE.Group;
  private hero: HeroRig;
  private portal: PortalRig | null = null;
  private escapeSeal: EscapeSealRig | null = null;

  private particleMesh: THREE.InstancedMesh;
  private particles: Particle[] = [];
  private maxParticles: number;

  private petalMesh: THREE.InstancedMesh;
  private petalSeeds: {
    x: number;
    y: number;
    z: number;
    speed: number;
    phase: number;
  }[] = [];
  private petalCount: number;

  private slashArcGeo: THREE.RingGeometry;
  private fireRingGeo: THREE.RingGeometry;
  private kunaiGeo: THREE.OctahedronGeometry;
  private enemyOrbGeo: THREE.SphereGeometry;
  private lootOrbGeo: THREE.OctahedronGeometry;
  private relicPedestalGeo: THREE.CylinderGeometry;
  private relicCrystalGeo: THREE.OctahedronGeometry;
  private kunaiMat: THREE.MeshStandardMaterial;
  private enemyOrbMat: THREE.MeshStandardMaterial;
  private vitalOrbMat: THREE.MeshStandardMaterial;
  private spiritOrbMat: THREE.MeshStandardMaterial;
  private relicPedestalMat: THREE.MeshStandardMaterial;
  private relicCrystalMat: THREE.MeshStandardMaterial;

  private slashVfx: SlashVfx[] = [];
  private projectiles: ProjectileEntity[] = [];
  private lootOrbs: LootOrbEntity[] = [];
  private relics: RelicShrineEntity[] = [];
  private activePopups: ActivePopup[] = [];
  private popupIdSeq = 1;
  private enemies: EnemyEntity[] = [];
  private enemyIdSeq = 1;
  private cachedGridSample: string[] = [];

  // Game & Escape State
  private status: GameStatus = 'title';
  private playerName = 'Kagero';
  private visualTheme: VisualThemeId = 'auto';
  private cameraMode: CameraMode = 'orbit';
  private heroPerk: HeroPerkId = 'blade_master';
  private cameraZoom = 1.0;
  private orbitYaw = 0.0;
  private orbitPitch = 0.64;
  private floor = 1;
  private startingFloor = 1;
  private seed = 40921;
  private generatorStyle: GeneratorStyle = 'dungeon';
  private dungeon!: DungeonMap;
  private profile: PlayerProfile = createInitialProfile();
  private adaptation: AdaptationState = createInitialAdaptation();
  private bannerText: string | null = null;
  private bannerTimer = 0;

  private sealBroken = false;
  private escapeActive = false;
  private escapeTimeLeft: number | null = null;
  private sealHoldTimer = 0;

  // Player State
  private playerPos = new THREE.Vector3();
  private playerVel = new THREE.Vector3();
  private playerFacing = 0;
  private playerHp = 100;
  private playerMaxHp = 100;
  private spirit = 100;
  private maxSpirit = 100;
  private score = 0;
  private bestScore = 0;
  private isNewRecord = false;
  private powerBonusPct = 0;
  private relicsCollected = 0;
  private comboStep = 0;
  private comboCount = 0;
  private comboResetTimer = 0;
  private swingAnimTimer = 0;
  private invulnTimer = 0;
  private aegisTimer = 0;
  private dashTimer = 0;
  private dashDir = new THREE.Vector3();
  private playerStatuses: StatusMap = {};
  private stunImmuneTimer = 0;
  private playerStatusParticleTimer = 0;
  private lastTargetEnemyId: number | null = null;
  private targetEnemyTimer = 0;

  private cdMelee = 0;
  private cdFire = 0;
  private cdRanged = 0;
  private cdDash = 0;
  private cdTempest = 0;
  private cdAegis = 0;

  // Camera & Juice
  private camPos = new THREE.Vector3(0, 11.2, 11.6);
  private camLook = new THREE.Vector3(0, 1, 0);
  private shakeStrength = 0;
  private hitstopTimer = 0;
  private elapsed = 0;

  // Input
  private heldKeys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private mouseNdc = new THREE.Vector2(0, 0);
  private raycaster = new THREE.Raycaster();
  private hasMouseMoved = false;
  private dashBufferTimer = 0;
  private uiBlocked = false;
  private dragPointerId: number | null = null;
  private dragButton = -1;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragLastX = 0;
  private dragLastY = 0;
  private dragMoved = false;
  private dragPointerType = '';

  // Loop management
  private frameId = 0;
  private lastTime = performance.now();
  private hudThrottleTimer = 0;
  private disposed = false;

  constructor(container: HTMLElement, onHudUpdate: (snap: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.isMobile =
      window.matchMedia('(pointer: coarse)').matches ||
      /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent);

    this.qualityTier = this.isSoftwareGl
      ? 'low'
      : this.isMobile
        ? 'medium'
        : 'high';
    this.maxParticles = this.isMobile ? 96 : 160;
    this.petalCount = this.isMobile ? 36 : 70;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && !this.isMobile,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(
      this.isSoftwareGl
        ? 1
        : this.isMobile
          ? Math.min(window.devicePixelRatio || 1, 1.25)
          : Math.min(window.devicePixelRatio || 1, 1.75),
    );
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = this.isMobile
      ? THREE.PCFShadowMap
      : THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b101b);
    this.scene.fog = new THREE.FogExp2(0x0b101b, 0.022);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(
      new RoomEnvironment(),
      0.04,
    ).texture;
    pmrem.dispose();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(50, w / h, 0.2, 160);

    this.hemiLight = new THREE.HemisphereLight(0x7aa2d4, 0x1d2621, 0.78);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xffdfb8, 1.95);
    this.dirLight.position.set(16, 26, 14);
    this.dirLight.castShadow = !this.isSoftwareGl;
    this.dirLight.shadow.mapSize.set(
      this.isMobile ? 512 : 1024,
      this.isMobile ? 512 : 1024,
    );
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 75;
    const d = 22;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.02;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    if (!this.isSoftwareGl && !this.isMobile) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(w, h),
        0.38,
        0.52,
        0.82,
      );
      this.composer.addPass(this.bloomPass);
    }

    this.mats = createMaterialBundle(this.renderer);
    this.levelGroup = new THREE.Group();
    this.fxGroup = new THREE.Group();
    this.scene.add(this.levelGroup, this.fxGroup);

    this.hero = buildAnimeHero(this.mats);
    this.scene.add(this.hero.root);

    this.slashArcGeo = new THREE.RingGeometry(
      1.1,
      2.55,
      18,
      1,
      -Math.PI * 0.45,
      Math.PI * 0.9,
    );
    this.slashArcGeo.rotateX(-Math.PI / 2);

    this.fireRingGeo = new THREE.RingGeometry(0.6, 4.6, 24);
    this.fireRingGeo.rotateX(-Math.PI / 2);

    this.kunaiGeo = new THREE.OctahedronGeometry(0.24, 0);
    this.enemyOrbGeo = new THREE.SphereGeometry(0.24, 10, 10);
    this.lootOrbGeo = new THREE.OctahedronGeometry(0.24, 1);
    this.relicPedestalGeo = new THREE.CylinderGeometry(0.4, 0.52, 0.3, 8);
    this.relicCrystalGeo = new THREE.OctahedronGeometry(0.3, 0);

    this.kunaiMat = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0xa855f7,
      emissiveIntensity: 2.2,
    });
    this.enemyOrbMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 2.2,
    });
    this.vitalOrbMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 2.1,
    });
    this.spiritOrbMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 2.1,
    });
    this.relicPedestalMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.65,
      metalness: 0.35,
    });
    this.relicCrystalMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.3,
    });

    const pGeo = new THREE.OctahedronGeometry(0.14, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, this.maxParticles);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.setColorAt(0, new THREE.Color(0xffffff));
    this.particleMesh.count = 0;
    this.scene.add(this.particleMesh);

    for (let i = 0; i < this.maxParticles; i++) {
      this.particles.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.5,
        color: new THREE.Color(0xffffff),
        size: 1,
      });
    }

    const petalGeo = new THREE.PlaneGeometry(0.24, 0.24);
    const petalMat = new THREE.MeshBasicMaterial({
      map: this.mats.petalTexture,
      color: 0xfda4af,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.petalMesh = new THREE.InstancedMesh(
      petalGeo,
      petalMat,
      this.petalCount,
    );
    this.petalMesh.frustumCulled = false;
    for (let i = 0; i < this.petalCount; i++) {
      this.petalSeeds.push({
        x: (Math.random() - 0.5) * 90,
        y: 1 + Math.random() * 12,
        z: (Math.random() - 0.5) * 90,
        speed: 0.5 + Math.random() * 1.0,
        phase: Math.random() * Math.PI * 2,
      });
    }
    this.scene.add(this.petalMesh);

    try {
      const savedName = localStorage.getItem('kagero_player_name');
      if (savedName && savedName.trim()) {
        this.playerName = savedName.trim().slice(0, 18);
      }
      const savedTheme = localStorage.getItem(
        'kagero_visual_theme',
      ) as VisualThemeId | null;
      if (savedTheme && VISUAL_THEMES.some((t) => t.id === savedTheme)) {
        this.visualTheme = savedTheme;
      }
      const savedCamera = localStorage.getItem(
        'kagero_camera_mode',
      ) as CameraMode | null;
      if (savedCamera && CAMERA_MODES.some((c) => c.id === savedCamera)) {
        this.cameraMode = savedCamera;
      }
      const savedPerk = localStorage.getItem(
        'kagero_hero_perk',
      ) as HeroPerkId | null;
      if (savedPerk && HERO_PERKS.some((p) => p.id === savedPerk)) {
        this.heroPerk = savedPerk;
      }
      const savedBest = Number(localStorage.getItem('kagero_best_score') || '0');
      if (Number.isFinite(savedBest) && savedBest > 0) {
        this.bestScore = Math.floor(savedBest);
      }
    } catch {
      // Ignore storage access errors in restricted frames
    }

    this.buildFloor(1, true);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.pushHudSnapshot();
    this.startLoop();
  }

  private getThemeForFloor(floorNum: number) {
    return LEVEL_THEMES[
      Math.max(0, Math.min(LEVEL_THEMES.length - 1, floorNum - 1))
    ];
  }

  private applyVisualTheme(): void {
    const levelTheme = this.getThemeForFloor(this.floor);
    const preset =
      this.visualTheme === 'auto'
        ? levelTheme
        : (VISUAL_THEMES.find((t) => t.id === this.visualTheme) ?? levelTheme);

    this.scene.background = new THREE.Color(preset.fogColor);
    this.scene.fog = new THREE.FogExp2(preset.fogColor, 0.022);
    this.hemiLight.color.setHex(preset.hemiSky);
    this.hemiLight.groundColor.setHex(preset.hemiGround);
    this.dirLight.color.setHex(preset.keyLightColor);
    this.mats.floorMaterial.color.setHex(preset.floorTint);
    this.mats.wallMaterial.color.setHex(preset.wallTint);
    (this.petalMesh.material as THREE.MeshBasicMaterial).color.setHex(
      preset.petalColor,
    );
  }

  private gridToWorld(gx: number, gz: number, out = new THREE.Vector3()): THREE.Vector3 {
    const cx = (gx - MAP_W / 2) * TILE_SIZE;
    const cz = (gz - MAP_H / 2) * TILE_SIZE;
    return out.set(cx, 0, cz);
  }

  private worldToGrid(wx: number, wz: number): GridPoint {
    return {
      x: Math.round(wx / TILE_SIZE + MAP_W / 2),
      z: Math.round(wz / TILE_SIZE + MAP_H / 2),
    };
  }

  private clearLevelObjects(): void {
    for (const e of this.enemies) {
      e.rig.dispose();
    }
    this.enemies = [];
    this.torchLights = [];
    this.playerStatuses = {};
    this.stunImmuneTimer = 0;
    this.playerStatusParticleTimer = 0;
    this.aegisTimer = 0;
    this.cdTempest = 0;
    this.cdAegis = 0;
    this.lastTargetEnemyId = null;
    this.targetEnemyTimer = 0;

    for (const p of this.projectiles) {
      this.fxGroup.remove(p.mesh);
    }
    this.projectiles = [];

    for (const s of this.slashVfx) {
      this.fxGroup.remove(s.mesh);
      (s.mesh.material as THREE.Material).dispose();
    }
    this.slashVfx = [];

    for (const o of this.lootOrbs) {
      this.fxGroup.remove(o.mesh);
    }
    this.lootOrbs = [];

    for (const r of this.relics) {
      this.fxGroup.remove(r.pedestal);
      this.fxGroup.remove(r.crystal);
    }
    this.relics = [];
    this.activePopups = [];

    for (const pt of this.particles) {
      pt.active = false;
    }
    this.particleMesh.count = 0;

    if (this.portal) {
      this.portal.dispose();
      this.portal = null;
    }
    if (this.escapeSeal) {
      this.escapeSeal.dispose();
      this.escapeSeal = null;
    }

    while (this.levelGroup.children.length > 0) {
      const child = this.levelGroup.children[0];
      this.levelGroup.remove(child);
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
        }
      });
    }
  }

  private buildFloor(floorNum: number, resetRun: boolean): void {
    this.clearLevelObjects();
    this.sealBroken = false;
    this.escapeActive = false;
    this.escapeTimeLeft = null;
    this.sealHoldTimer = 0;

    if (resetRun) {
      this.floor = floorNum;
      this.playerHp = this.playerMaxHp;
      this.spirit = this.maxSpirit;
      this.score = 0;
      this.isNewRecord = false;
      this.powerBonusPct = 0;
      this.relicsCollected = 0;
      this.comboCount = 0;
      this.profile = createInitialProfile();
      this.adaptation = createInitialAdaptation();
    } else {
      this.floor = floorNum;
      this.adaptation = computeAdaptation(this.profile, this.floor);
      this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 30);
      this.spirit = this.maxSpirit;
    }

    // Apply Realistic Level or User-Selected Visual Theme Lighting, Fog & Material Tints
    const theme = this.getThemeForFloor(this.floor);
    this.applyVisualTheme();

    this.dungeon = generateDungeon(
      MAP_W,
      MAP_H,
      this.seed,
      this.generatorStyle,
      this.adaptation,
      this.floor,
    );
    this.cachedGridSample = this.dungeon.grid.map((row) => row.join(''));

    const floorCoords: GridPoint[] = [];
    const corridorCoords: GridPoint[] = [];
    const wallCoords: GridPoint[] = [];
    const coverCoords: GridPoint[] = [];
    const puddleCoords: GridPoint[] = [];

    for (let z = 0; z < this.dungeon.height; z++) {
      for (let x = 0; x < this.dungeon.width; x++) {
        const ch = this.dungeon.grid[z][x];
        if (ch === '#') wallCoords.push({ x, z });
        else if (ch === '+') corridorCoords.push({ x, z });
        else if (ch === 'C') {
          floorCoords.push({ x, z });
          coverCoords.push({ x, z });
        } else if (ch === 'W') {
          floorCoords.push({ x, z });
          puddleCoords.push({ x, z });
        } else {
          floorCoords.push({ x, z });
        }
      }
    }

    const tileGeo = new THREE.BoxGeometry(TILE_SIZE, 0.3, TILE_SIZE);
    const floorInst = new THREE.InstancedMesh(
      tileGeo,
      this.mats.floorMaterial,
      Math.max(1, floorCoords.length),
    );
    floorInst.receiveShadow = true;
    floorCoords.forEach((pt, i) => {
      this.gridToWorld(pt.x, pt.z, _v1);
      _mat4.makeTranslation(_v1.x, -0.15, _v1.z);
      floorInst.setMatrixAt(i, _mat4);
    });
    floorInst.instanceMatrix.needsUpdate = true;
    floorInst.computeBoundingSphere();
    this.levelGroup.add(floorInst);

    if (corridorCoords.length > 0) {
      const corrInst = new THREE.InstancedMesh(
        tileGeo,
        this.mats.corridorMaterial,
        corridorCoords.length,
      );
      corrInst.receiveShadow = true;
      corridorCoords.forEach((pt, i) => {
        this.gridToWorld(pt.x, pt.z, _v1);
        _mat4.makeTranslation(_v1.x, -0.14, _v1.z);
        corrInst.setMatrixAt(i, _mat4);
      });
      corrInst.instanceMatrix.needsUpdate = true;
      corrInst.computeBoundingSphere();
      this.levelGroup.add(corrInst);
    }

    // Realistic Reflective Water Puddles (offset by +0.02 on Y to prevent Z-fighting)
    if (puddleCoords.length > 0) {
      const puddleGeo = new THREE.CircleGeometry(1.18, 16);
      puddleGeo.rotateX(-Math.PI / 2);
      const puddleInst = new THREE.InstancedMesh(
        puddleGeo,
        this.mats.puddleMaterial,
        puddleCoords.length,
      );
      puddleInst.receiveShadow = true;
      puddleCoords.forEach((pt, i) => {
        this.gridToWorld(pt.x, pt.z, _v1);
        _mat4.makeTranslation(_v1.x, 0.02, _v1.z);
        puddleInst.setMatrixAt(i, _mat4);
      });
      puddleInst.instanceMatrix.needsUpdate = true;
      puddleInst.computeBoundingSphere();
      this.levelGroup.add(puddleInst);
    }

    if (wallCoords.length > 0) {
      const wallGeo = new THREE.BoxGeometry(TILE_SIZE, 3.8, TILE_SIZE);
      const wallInst = new THREE.InstancedMesh(
        wallGeo,
        this.mats.wallMaterial,
        wallCoords.length,
      );
      wallInst.castShadow = true;
      wallInst.receiveShadow = true;
      wallCoords.forEach((pt, i) => {
        this.gridToWorld(pt.x, pt.z, _v1);
        const hVar = 0.88 + (((pt.x * 13 + pt.z * 7) % 5) * 0.08);
        _scale.set(1, hVar, 1);
        _quat.identity();
        _v1.y = (3.8 * hVar) / 2 - 0.02;
        _mat4.compose(_v1, _quat, _scale);
        wallInst.setMatrixAt(i, _mat4);
      });
      wallInst.instanceMatrix.needsUpdate = true;
      wallInst.computeBoundingSphere();
      this.levelGroup.add(wallInst);
    }

    if (coverCoords.length > 0) {
      const covGeo = new THREE.CylinderGeometry(0.92, 1.12, 2.4, 6);
      const covInst = new THREE.InstancedMesh(
        covGeo,
        this.mats.coverMaterial,
        coverCoords.length,
      );
      covInst.castShadow = true;
      covInst.receiveShadow = true;
      coverCoords.forEach((pt, i) => {
        this.gridToWorld(pt.x, pt.z, _v1);
        _mat4.makeTranslation(_v1.x, 1.2, _v1.z);
        covInst.setMatrixAt(i, _mat4);
      });
      covInst.instanceMatrix.needsUpdate = true;
      covInst.computeBoundingSphere();
      this.levelGroup.add(covInst);
    }

    // Iron Torch Braziers with flickering realistic warm firelight
    const maxTorchLights =
      this.qualityTier === 'low' ? 1 : this.isMobile ? 2 : 3;
    this.dungeon.lanternPositions.slice(0, 6).forEach((pt, idx) => {
      const lantern = buildLanternGroup(this.mats);
      this.gridToWorld(pt.x, pt.z, _v1);
      lantern.position.set(_v1.x, 0, _v1.z);
      if (idx < maxTorchLights) {
        const pl = new THREE.PointLight(0xff9238, 3.4, 13, 1.7);
        pl.position.set(0, 1.72, 0);
        lantern.add(pl);
        this.torchLights.push({
          light: pl,
          baseIntensity: 3.4,
          phase: idx * 1.9,
        });
      }
      this.levelGroup.add(lantern);
    });

    // Escape Seal Shrine ('S')
    if (this.dungeon.sealPos) {
      this.escapeSeal = buildEscapeSealGroup();
      this.gridToWorld(this.dungeon.sealPos.x, this.dungeon.sealPos.z, _v1);
      this.escapeSeal.root.position.set(_v1.x, 0, _v1.z);
      this.levelGroup.add(this.escapeSeal.root);
    }

    // Exit / Escape Archway Portal ('E')
    this.portal = buildPortalGroup(this.mats);
    this.gridToWorld(this.dungeon.portalPos.x, this.dungeon.portalPos.z, _v1);
    this.portal.root.position.set(_v1.x, 0, _v1.z);
    this.levelGroup.add(this.portal.root);

    // Place Hero
    this.gridToWorld(
      this.dungeon.startPos.x,
      this.dungeon.startPos.z,
      this.playerPos,
    );
    this.playerPos.y = 0;
    this.playerVel.set(0, 0, 0);
    this.hero.root.position.copy(this.playerPos);

    // Spawn Enemies (elevating final enemy on Boss Floors to a named Floor Warden)
    const archetypes: EnemyArchetype[] = [
      'oni_vanguard',
      'kitsune_caster',
      'astral_golem',
    ];
    const hasBossFloor = BOSS_FLOORS.has(this.floor);
    let spawnedBossName: string | null = null;

    for (let idx = 0; idx < this.dungeon.enemySpawns.length; idx++) {
      const pt = this.dungeon.enemySpawns[idx];
      const isBoss =
        hasBossFloor && idx === this.dungeon.enemySpawns.length - 1;
      let arch = archetypes[idx % archetypes.length];
      if (isBoss) {
        arch = this.floor % 2 === 0 ? 'kitsune_caster' : 'astral_golem';
      } else if (this.adaptation.fireResistance > 0.32 && idx % 2 === 0) {
        arch = 'oni_vanguard';
      } else if (this.adaptation.rangedResistance > 0.32 && idx % 2 === 1) {
        arch = 'kitsune_caster';
      }
      if (!isBoss && idx === this.dungeon.enemySpawns.length - 1 && this.floor >= 2) {
        arch = 'astral_golem';
      }

      const rig = buildEnemyModel(arch, this.adaptation, this.mats);
      if (isBoss) {
        rig.bodyGroup.scale.setScalar(1.55);
        rig.hpBarGroup.position.y = 3.25;
      }
      const pos = this.gridToWorld(pt.x, pt.z, new THREE.Vector3());
      rig.root.position.copy(pos);
      this.levelGroup.add(rig.root);

      const baseHp =
        arch === 'astral_golem' ? 145 : arch === 'oni_vanguard' ? 88 : 66;
      const scaledHp = Math.round(baseHp * (1 + (this.floor - 1) * 0.16));
      const maxHp = isBoss ? Math.round(scaledHp * 1.85) : scaledHp;
      const bossMeta = isBoss ? BOSS_TITLES[this.floor] : undefined;
      if (bossMeta) spawnedBossName = `${bossMeta.name} — ${bossMeta.title}`;

      this.enemies.push({
        id: this.enemyIdSeq++,
        archetype: arch,
        rig,
        pos,
        vel: new THREE.Vector3(),
        facing: Math.random() * Math.PI * 2,
        hp: maxHp,
        maxHp,
        speed:
          (arch === 'oni_vanguard'
            ? 5.1
            : arch === 'kitsune_caster'
              ? 4.4
              : 3.4) * (isBoss ? 1.12 : 1),
        attackRange: isBoss
          ? arch === 'kitsune_caster'
            ? 12.5
            : 3.1
          : arch === 'kitsune_caster'
            ? 11.5
            : 2.35,
        attackDamage: Math.round(
          (arch === 'astral_golem' ? 20 : arch === 'oni_vanguard' ? 14 : 12) *
            (isBoss ? 1.35 : 1),
        ),
        state: 'PATROL',
        stateTimer: 0,
        attackCooldown: 0.6 + Math.random() * 0.8,
        windupTimer: 0,
        windupDuration: isBoss ? 0.62 : arch === 'astral_golem' ? 0.68 : 0.48,
        hasTelegraphed: false,
        hitFlashTimer: 0,
        statuses: {},
        statusParticleTimer: 0,
        patrolTarget: { x: pt.x, z: pt.z },
        path: [],
        pathTimer: 0.1 + idx * 0.1,
        isBoss,
        bossName: bossMeta?.name,
        bossTitle: bossMeta?.title,
      });
    }

    // Spawn 2-3 Ancient Relic Shrines inside rooms (granting +12% ATK & +20 HP)
    let relicsPlaced = 0;
    for (let i = 1; i < this.dungeon.rooms.length && relicsPlaced < 3; i += 2) {
      const r = this.dungeon.rooms[i];
      const rx = r.cx;
      const rz = r.cz;
      if (this.dungeon.grid[rz]?.[rx] !== '.') continue;
      if (Math.hypot(rx - this.dungeon.startPos.x, rz - this.dungeon.startPos.z) < 4) continue;
      if (Math.hypot(rx - this.dungeon.portalPos.x, rz - this.dungeon.portalPos.z) < 2) continue;
      if (
        this.dungeon.sealPos &&
        Math.hypot(rx - this.dungeon.sealPos.x, rz - this.dungeon.sealPos.z) < 2
      ) {
        continue;
      }

      const pos = this.gridToWorld(rx, rz, new THREE.Vector3());
      const pedestal = new THREE.Mesh(this.relicPedestalGeo, this.relicPedestalMat);
      pedestal.position.set(pos.x, 0.15, pos.z);
      pedestal.castShadow = true;
      pedestal.receiveShadow = true;

      const crystal = new THREE.Mesh(this.relicCrystalGeo, this.relicCrystalMat);
      crystal.position.set(pos.x, 0.88, pos.z);

      this.fxGroup.add(pedestal, crystal);
      this.relics.push({
        pedestal,
        crystal,
        pos,
        collected: false,
        phase: relicsPlaced * 1.7,
      });
      relicsPlaced++;
    }

    if (this.floor > 1 && !resetRun) {
      this.bannerText = spawnedBossName
        ? `WARDEN DETECTED: ${spawnedBossName.toUpperCase()}`
        : `LEVEL ${this.floor}: ${theme.name.toUpperCase()} — ${this.adaptation.activeDirectives[0] ?? 'ADAPTED'}`;
      this.bannerTimer = 4.0;
      if (spawnedBossName) soundEngine.playBossAlert();
    } else {
      this.bannerText = null;
      this.bannerTimer = 0;
    }
  }

  public startNewGame(
    style?: GeneratorStyle,
    customSeed?: number,
    startFloor?: number,
  ): void {
    this.heldKeys.clear();
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    if (style) this.generatorStyle = style;
    if (customSeed !== undefined) this.seed = customSeed;
    if (startFloor !== undefined) this.startingFloor = startFloor;
    this.buildFloor(this.startingFloor, true);
    this.status = 'playing';
    const theme = this.getThemeForFloor(this.floor);
    const boss = this.enemies.find((e) => e.isBoss);
    this.bannerText = boss?.bossName
      ? `LEVEL ${this.floor}: ${theme.name.toUpperCase()} · WARDEN ${boss.bossName} AWAITS`
      : `LEVEL ${this.floor}: ${theme.name.toUpperCase()} · CLEAR FOES OR BREAK ESCAPE SEAL`;
    this.bannerTimer = 3.5;
    if (boss) {
      soundEngine.playBossAlert();
    } else {
      soundEngine.playPortal();
    }
    this.pushHudSnapshot();
  }

  public setGeneratorStyle(style: GeneratorStyle): void {
    this.generatorStyle = style;
    if (this.status === 'title') {
      this.buildFloor(this.startingFloor, true);
    }
    this.pushHudSnapshot();
  }

  public setStartingFloor(level: number): void {
    this.startingFloor = Math.max(1, Math.min(MAX_FLOORS, level));
    const theme = this.getThemeForFloor(this.startingFloor);
    this.generatorStyle = theme.defaultStyle;
    if (this.status === 'title') {
      this.buildFloor(this.startingFloor, true);
    }
    this.pushHudSnapshot();
  }

  public setPlayerName(name: string): void {
    const cleaned = name.replace(/\s+/g, ' ').slice(0, 18);
    this.playerName = cleaned;
    try {
      localStorage.setItem('kagero_player_name', cleaned.trim() || 'Kagero');
    } catch {
      // Ignore storage errors
    }
    this.pushHudSnapshot();
  }

  public setVisualTheme(themeId: VisualThemeId): void {
    this.visualTheme = themeId;
    try {
      localStorage.setItem('kagero_visual_theme', themeId);
    } catch {
      // Ignore storage errors
    }
    this.applyVisualTheme();
    this.pushHudSnapshot();
  }

  public randomizeSeed(): void {
    this.seed = Math.floor(10000 + Math.random() * 89999);
    if (this.status === 'title') {
      this.buildFloor(this.startingFloor, true);
    }
    this.pushHudSnapshot();
  }

  public togglePause(): void {
    if (this.status === 'playing') {
      this.status = 'paused';
      this.heldKeys.clear();
      this.touchMoveX = 0;
      this.touchMoveZ = 0;
    } else if (this.status === 'paused') {
      this.status = 'playing';
    }
    this.pushHudSnapshot();
  }

  public returnToTitle(): void {
    this.status = 'title';
    this.heldKeys.clear();
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.buildFloor(this.startingFloor, true);
    this.pushHudSnapshot();
  }

  public setUiBlocked(blocked: boolean): void {
    this.uiBlocked = blocked;
    if (blocked) {
      this.heldKeys.clear();
      this.touchMoveX = 0;
      this.touchMoveZ = 0;
    }
  }

  private syncOrbitFromCurrentCamera(): void {
    const dx = this.camPos.x - this.playerPos.x;
    const dy = Math.max(1.5, this.camPos.y);
    const dz = this.camPos.z - this.playerPos.z;
    const totalDist = Math.max(4, Math.hypot(dx, dy, dz));
    this.orbitYaw = Math.atan2(dx, dz);
    this.orbitPitch = THREE.MathUtils.clamp(
      Math.asin(dy / totalDist),
      0.28,
      1.32,
    );
  }

  public setCameraMode(mode: CameraMode, silent = false): void {
    this.cameraMode = mode;
    try {
      localStorage.setItem('kagero_camera_mode', mode);
    } catch {
      // Ignore storage errors
    }
    const label = CAMERA_MODES.find((c) => c.id === mode)?.label ?? mode;
    if (this.status === 'playing' && !silent) {
      this.spawnPopup(this.playerPos, `CAM: ${label.toUpperCase()}`, 'relic');
    }
    this.pushHudSnapshot();
  }

  public cycleCameraMode(): void {
    const idx = CAMERA_MODES.findIndex((c) => c.id === this.cameraMode);
    const next = CAMERA_MODES[(idx + 1) % CAMERA_MODES.length].id;
    this.setCameraMode(next);
  }

  public adjustCameraZoom(delta: number): void {
    this.cameraZoom = THREE.MathUtils.clamp(this.cameraZoom + delta, 0.72, 1.48);
  }

  public rotateOrbit(deltaRad: number): void {
    if (this.cameraMode !== 'orbit') {
      this.syncOrbitFromCurrentCamera();
      this.setCameraMode('orbit', true);
    }
    this.orbitYaw += deltaRad;
  }

  public resetCameraView(): void {
    this.orbitYaw = 0;
    this.orbitPitch = 0.64;
    this.cameraZoom = 1.0;
    this.setCameraMode('orbit');
  }

  public setHeroPerk(perk: HeroPerkId): void {
    this.heroPerk = perk;
    try {
      localStorage.setItem('kagero_hero_perk', perk);
    } catch {
      // Ignore storage errors
    }
    this.pushHudSnapshot();
  }

  public setTouchMove(vx: number, vz: number): void {
    this.touchMoveX = THREE.MathUtils.clamp(vx, -1, 1);
    this.touchMoveZ = THREE.MathUtils.clamp(vz, -1, 1);
  }

  public triggerSkillFromUi(
    skill:
      | 'melee'
      | 'fire'
      | 'ranged'
      | 'dash'
      | 'tempest'
      | 'aegis'
      | 'interact',
  ): void {
    if (this.status !== 'playing') return;
    if (skill === 'melee') {
      this.aimTowardMouseOrEnemy();
      this.performMelee();
    } else if (skill === 'fire') {
      this.aimTowardMouseOrEnemy();
      this.performFireWave();
    } else if (skill === 'ranged') {
      this.aimTowardMouseOrEnemy();
      this.performSpiritKunai();
    } else if (skill === 'dash') {
      this.performDash();
    } else if (skill === 'tempest') {
      this.performTempestNova();
    } else if (skill === 'aegis') {
      this.performAegisWard();
    } else if (skill === 'interact') {
      this.tryBreakEscapeSeal();
    }
  }

  private tryBreakEscapeSeal(): boolean {
    if (this.sealBroken || !this.escapeSeal) return false;
    const dist = this.playerPos.distanceTo(this.escapeSeal.root.position);
    if (dist <= 2.65) {
      this.activateEscapeSequence();
      return true;
    }
    return false;
  }

  private activateEscapeSequence(): void {
    if (this.sealBroken) return;
    this.sealBroken = true;
    this.escapeActive = true;
    this.escapeTimeLeft = 36;
    this.score += 350;
    this.recordScoreMilestone();
    soundEngine.playPortal();
    this.shakeStrength = Math.max(this.shakeStrength, 0.45);

    if (this.escapeSeal) {
      this.spawnBurst(this.escapeSeal.root.position, 0x10b981, 26, 9);
      this.escapeSeal.crystal.visible = false;
      this.escapeSeal.pointLight.intensity = 0.6;
    }

    // All surviving enemies rush to intercept the escaping player
    this.enemies.forEach((en, idx) => {
      if (en.hp > 0) {
        en.state = 'CHASE';
        en.speed *= 1.15;
        en.pathTimer = (idx % 4) * 0.08;
      }
    });

    this.bannerText =
      'ESCAPE SEAL SHATTERED! REACH THE EMERALD EXTRACTION GATE BEFORE COLLAPSE!';
    this.bannerTimer = 4.0;
    this.pushHudSnapshot();
  }

  private addScore(points: number): void {
    this.score += points;
    this.recordScoreMilestone();
  }

  private recordScoreMilestone(): void {
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.isNewRecord = true;
      try {
        localStorage.setItem('kagero_best_score', String(this.bestScore));
      } catch {
        // Ignore storage errors
      }
    }
  }

  private spawnPopup(
    worldOrigin: THREE.Vector3,
    text: string,
    kind: DamagePopup['kind'],
  ): void {
    const wp = worldOrigin.clone();
    wp.y += 1.65;
    wp.x += (Math.random() - 0.5) * 0.65;
    this.activePopups.push({
      id: this.popupIdSeq++,
      worldPos: wp,
      text,
      kind,
      life: 0.78,
    });
    if (this.activePopups.length > 12) {
      this.activePopups.shift();
    }
  }

  private onContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private onContextRestored = (): void => {
    this.onResize();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.onBlur();
    }
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointercancel', this.onPointerCancel);
    canvas.addEventListener('wheel', this.onWheel, { passive: true });
    canvas.addEventListener('contextmenu', this.onContextMenu);
    canvas.addEventListener('webglcontextlost', this.onContextLost);
    canvas.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  private onWheel = (e: WheelEvent): void => {
    this.adjustCameraZoom(e.deltaY > 0 ? 0.08 : -0.08);
  };

  private onResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(w, h);
    }
  };

  private onBlur = (): void => {
    this.heldKeys.clear();
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.dragPointerId = null;
    this.dragMoved = false;
  };

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private updateMouseNdc(e: PointerEvent): void {
    if (e.pointerType === 'touch') return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.hasMouseMoved = true;
  }

  private onPointerMove = (e: PointerEvent): void => {
    this.updateMouseNdc(e);

    if (this.status !== 'playing' || this.dragPointerId !== e.pointerId) return;

    const dx = e.clientX - this.dragLastX;
    const dy = e.clientY - this.dragLastY;
    this.dragLastX = e.clientX;
    this.dragLastY = e.clientY;

    if (!this.dragMoved) {
      const dist = Math.hypot(
        e.clientX - this.dragStartX,
        e.clientY - this.dragStartY,
      );
      if (dist < 6) return;
      this.dragMoved = true;
      if (this.cameraMode !== 'orbit') {
        this.syncOrbitFromCurrentCamera();
        this.setCameraMode('orbit', true);
      }
      if (e.pointerType !== 'touch') {
        this.renderer.domElement.style.cursor = 'grabbing';
      }
    }

    const yawSens = e.pointerType === 'touch' ? 0.0085 : 0.0072;
    const pitchSens = e.pointerType === 'touch' ? 0.006 : 0.0052;
    this.orbitYaw -= dx * yawSens;
    this.orbitPitch = THREE.MathUtils.clamp(
      this.orbitPitch + dy * pitchSens,
      0.28,
      1.32,
    );
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.status !== 'playing') return;
    this.updateMouseNdc(e);
    if (this.dragPointerId !== null) return;
    this.dragPointerId = e.pointerId;
    this.dragButton = e.button;
    this.dragPointerType = e.pointerType;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.dragLastX = e.clientX;
    this.dragLastY = e.clientY;
    this.dragMoved = false;
    try {
      this.renderer.domElement.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic events
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (this.dragPointerId !== e.pointerId) return;
    const wasMoved = this.dragMoved;
    const btn = this.dragButton;
    const pType = this.dragPointerType;
    this.dragPointerId = null;
    this.dragMoved = false;
    this.renderer.domElement.style.cursor = '';
    try {
      if (this.renderer.domElement.hasPointerCapture(e.pointerId)) {
        this.renderer.domElement.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }

    if (!wasMoved && this.status === 'playing' && pType !== 'touch') {
      this.updateMouseNdc(e);
      this.aimTowardMouseOrEnemy();
      if (btn === 0) {
        this.performMelee();
      } else if (btn === 2) {
        this.performFireWave();
      }
    }
  };

  private onPointerCancel = (e: PointerEvent): void => {
    if (this.dragPointerId !== e.pointerId) return;
    this.dragPointerId = null;
    this.dragMoved = false;
    this.renderer.domElement.style.cursor = '';
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.uiBlocked) return;
    const targetTag = (e.target as HTMLElement | null)?.tagName;
    if (targetTag === 'INPUT' || targetTag === 'TEXTAREA') return;

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.status === 'playing' || this.status === 'paused') {
        this.togglePause();
      }
      return;
    }

    if (this.status === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      this.startNewGame();
      return;
    }

    if (this.status !== 'playing') return;
    this.heldKeys.add(e.code);

    if (e.code === 'Space' || e.code === 'ShiftLeft') {
      e.preventDefault();
      this.dashBufferTimer = 0.14;
    } else if (e.code === 'KeyJ') {
      this.aimTowardMouseOrEnemy();
      this.performMelee();
    } else if (e.code === 'KeyK') {
      this.aimTowardMouseOrEnemy();
      this.performFireWave();
    } else if (e.code === 'KeyE' || e.code === 'KeyL') {
      this.aimTowardMouseOrEnemy();
      this.performSpiritKunai();
    } else if (e.code === 'KeyQ') {
      this.performTempestNova();
    } else if (e.code === 'KeyR') {
      this.performAegisWard();
    } else if (e.code === 'KeyC') {
      this.cycleCameraMode();
    } else if (e.code === 'KeyF') {
      this.tryBreakEscapeSeal();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  private aimTowardMouseOrEnemy(): void {
    let nearest: EnemyEntity | null = null;
    let bestD = 14;
    for (const en of this.enemies) {
      if (en.hp <= 0) continue;
      const d = en.pos.distanceTo(this.playerPos);
      if (d < bestD) {
        bestD = d;
        nearest = en;
      }
    }

    if (this.hasMouseMoved) {
      this.raycaster.setFromCamera(this.mouseNdc, this.camera);
      if (this.raycaster.ray.intersectPlane(_groundPlane, _v1)) {
        const dx = _v1.x - this.playerPos.x;
        const dz = _v1.z - this.playerPos.z;
        if (dx * dx + dz * dz > 0.1) {
          this.playerFacing = Math.atan2(dx, dz);
          return;
        }
      }
    }

    if (nearest) {
      this.playerFacing = Math.atan2(
        nearest.pos.x - this.playerPos.x,
        nearest.pos.z - this.playerPos.z,
      );
    }
  }

  private performMelee(): void {
    if (this.cdMelee > 0 || this.playerStatuses.stun) return;
    this.cdMelee = this.heroPerk === 'blade_master' ? 0.25 : 0.3;
    this.comboStep = (this.comboStep + 1) % 3;
    this.swingAnimTimer = 0.24;
    soundEngine.playSlash(this.comboStep);

    const lx = Math.sin(this.playerFacing) * 4.5;
    const lz = Math.cos(this.playerFacing) * 4.5;
    this.playerVel.x += lx;
    this.playerVel.z += lz;

    const arcMat = new THREE.MeshBasicMaterial({
      color: this.comboStep === 2 ? 0x22d3ee : 0x7dd3fc,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const arcMesh = new THREE.Mesh(this.slashArcGeo, arcMat);
    arcMesh.position.set(this.playerPos.x, 0.95, this.playerPos.z);
    arcMesh.rotation.y = this.playerFacing - Math.PI / 2;
    arcMesh.rotation.z = this.comboStep === 1 ? 0.28 : -0.22;
    this.fxGroup.add(arcMesh);
    this.slashVfx.push({
      mesh: arcMesh,
      life: 0.22,
      maxLife: 0.22,
      startScale: 0.85,
      endScale: 1.38,
    });

    const perkMeleeMult = this.heroPerk === 'blade_master' ? 1.22 : 1;
    const baseDmg = Math.round(
      (this.comboStep === 2 ? 34 : 24) * perkMeleeMult,
    );
    const stunDur = this.heroPerk === 'blade_master' ? 1.85 : 1.4;
    let landed = false;
    const fx = Math.sin(this.playerFacing);
    const fz = Math.cos(this.playerFacing);

    for (const en of this.enemies) {
      if (en.hp <= 0) continue;
      const dx = en.pos.x - this.playerPos.x;
      const dz = en.pos.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 3.45) {
        const dot = dist > 0.01 ? (dx * fx + dz * fz) / dist : 1;
        if (dot > 0.12 || dist < 1.5) {
          this.damageEnemy(en, baseDmg, 'melee');
          if (this.comboStep === 2 && en.hp > 0) {
            this.applyEnemyStatus(en, 'stun', stunDur);
          }
          en.vel.x += (dx / Math.max(0.2, dist)) * 7.5;
          en.vel.z += (dz / Math.max(0.2, dist)) * 7.5;
          landed = true;
        }
      }
    }

    if (landed) {
      recordPlayerAction(this.profile, 'melee', 1);
      this.hitstopTimer = this.comboStep === 2 ? 0.055 : 0.032;
      this.shakeStrength = Math.max(
        this.shakeStrength,
        this.comboStep === 2 ? 0.42 : 0.22,
      );
      soundEngine.playHit(this.comboStep === 2);
    }
  }

  private performFireWave(): void {
    if (this.cdFire > 0 || this.spirit < 28 || this.playerStatuses.stun) return;
    this.spirit -= 28;
    this.cdFire = 1.45;
    this.swingAnimTimer = 0.28;
    recordPlayerAction(this.profile, 'fire', 1);
    soundEngine.playFireWave();
    this.shakeStrength = Math.max(this.shakeStrength, 0.36);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(this.fireRingGeo, ringMat);
    ringMesh.position.set(this.playerPos.x, 0.22, this.playerPos.z);
    this.fxGroup.add(ringMesh);
    this.slashVfx.push({
      mesh: ringMesh,
      life: 0.38,
      maxLife: 0.38,
      startScale: 0.35,
      endScale: 1.35,
    });

    this.spawnBurst(this.playerPos, 0xf97316, 22, 8.5);

    const fireDmg = this.heroPerk === 'pyro_alchemist' ? 52 : 42;
    const burnDur = this.heroPerk === 'pyro_alchemist' ? 5.6 : 4.2;
    let hitAny = false;
    for (const en of this.enemies) {
      if (en.hp <= 0) continue;
      const dist = en.pos.distanceTo(this.playerPos);
      if (dist <= 5.4) {
        this.damageEnemy(en, fireDmg, 'fire');
        if (en.hp > 0) {
          this.applyEnemyStatus(en, 'burn', burnDur);
        }
        const dx = en.pos.x - this.playerPos.x;
        const dz = en.pos.z - this.playerPos.z;
        en.vel.x += (dx / Math.max(0.2, dist)) * 9;
        en.vel.z += (dz / Math.max(0.2, dist)) * 9;
        hitAny = true;
      }
    }
    if (hitAny) {
      this.hitstopTimer = 0.06;
      soundEngine.playHit(true);
    }
  }

  private performSpiritKunai(): void {
    if (this.cdRanged > 0 || this.spirit < 14 || this.playerStatuses.stun) return;
    this.spirit -= 14;
    this.cdRanged = 0.55;
    recordPlayerAction(this.profile, 'ranged', 1);
    soundEngine.playSpiritKunai();

    const mesh = new THREE.Mesh(this.kunaiGeo, this.kunaiMat);
    const pos = new THREE.Vector3(
      this.playerPos.x,
      this.playerPos.y + 1.05,
      this.playerPos.z,
    );
    mesh.position.copy(pos);
    this.fxGroup.add(mesh);

    const speed = 22;
    const vel = new THREE.Vector3(
      Math.sin(this.playerFacing) * speed,
      0,
      Math.cos(this.playerFacing) * speed,
    );

    const freezeDur = this.heroPerk === 'pyro_alchemist' ? 4.8 : 3.5;
    this.projectiles.push({
      mesh,
      pos,
      vel,
      fromPlayer: true,
      damage: 26,
      damageType: 'ranged',
      life: 1.5,
      statusEffect: { type: 'freeze', duration: freezeDur },
    });
  }

  private performDash(): void {
    if (this.cdDash > 0 || this.playerStatuses.stun) return;
    this.cdDash = this.heroPerk === 'phantom_strider' ? 0.7 : 0.9;
    this.dashTimer = 0.18;
    this.invulnTimer = 0.28;
    recordPlayerAction(this.profile, 'dash', 1);
    soundEngine.playDash();

    let mx = this.touchMoveX;
    let mz = this.touchMoveZ;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) mz -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) mz += 1;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) mx -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) mx += 1;

    const worldMove = this.cameraRelativeMove(mx, mz);
    const len = Math.hypot(worldMove.x, worldMove.z);
    if (len > 0.08) {
      this.dashDir.set(worldMove.x / len, 0, worldMove.z / len);
      this.playerFacing = Math.atan2(this.dashDir.x, this.dashDir.z);
    } else {
      this.dashDir.set(
        Math.sin(this.playerFacing),
        0,
        Math.cos(this.playerFacing),
      );
    }

    this.spawnBurst(this.playerPos, 0x38bdf8, 12, 5.5);
  }

  private performTempestNova(): void {
    if (this.cdTempest > 0 || this.spirit < 32 || this.playerStatuses.stun) return;
    this.spirit -= 32;
    this.cdTempest = this.heroPerk === 'phantom_strider' ? 2.75 : 3.5;
    this.swingAnimTimer = 0.28;
    recordPlayerAction(this.profile, 'fire', 1);
    soundEngine.playTempest();
    this.shakeStrength = Math.max(this.shakeStrength, 0.48);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(this.fireRingGeo, ringMat);
    ringMesh.position.set(this.playerPos.x, 0.28, this.playerPos.z);
    this.fxGroup.add(ringMesh);
    this.slashVfx.push({
      mesh: ringMesh,
      life: 0.4,
      maxLife: 0.4,
      startScale: 0.3,
      endScale: 1.55,
    });

    this.spawnBurst(this.playerPos, 0xfbbf24, 26, 9.5);

    const dmg = this.heroPerk === 'pyro_alchemist' ? 48 : 38;
    const stunDur = this.heroPerk === 'pyro_alchemist' ? 2.3 : 1.8;
    let hitAny = false;
    for (const en of this.enemies) {
      if (en.hp <= 0) continue;
      const dist = en.pos.distanceTo(this.playerPos);
      if (dist <= 5.9) {
        this.damageEnemy(en, dmg, 'fire');
        if (en.hp > 0) {
          this.applyEnemyStatus(en, 'stun', stunDur);
        }
        const dx = en.pos.x - this.playerPos.x;
        const dz = en.pos.z - this.playerPos.z;
        en.vel.x += (dx / Math.max(0.2, dist)) * 10.5;
        en.vel.z += (dz / Math.max(0.2, dist)) * 10.5;
        hitAny = true;
      }
    }
    if (hitAny) {
      this.hitstopTimer = 0.065;
      soundEngine.playHit(true);
    }
  }

  private performAegisWard(): void {
    if (this.cdAegis > 0 || this.spirit < 36) return;
    this.spirit -= 36;
    this.cdAegis = this.heroPerk === 'phantom_strider' ? 5.5 : 7.0;
    this.aegisTimer = 2.2;
    this.invulnTimer = Math.max(this.invulnTimer, 2.2);
    this.stunImmuneTimer = Math.max(this.stunImmuneTimer, 4.5);
    this.playerStatuses = {};
    this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 28);
    soundEngine.playAegis();

    const shieldMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const shieldMesh = new THREE.Mesh(this.fireRingGeo, shieldMat);
    shieldMesh.position.set(this.playerPos.x, 0.45, this.playerPos.z);
    this.fxGroup.add(shieldMesh);
    this.slashVfx.push({
      mesh: shieldMesh,
      life: 0.42,
      maxLife: 0.42,
      startScale: 0.3,
      endScale: 1.05,
    });

    this.spawnBurst(this.playerPos, 0x34d399, 24, 7.5);
    this.spawnPopup(this.playerPos, 'AEGIS +28 HP', 'heal');
  }

  private cameraRelativeMove(ix: number, iz: number): { x: number; z: number } {
    if (this.cameraMode === 'isometric' || this.cameraMode === 'overhead') {
      return { x: ix, z: iz };
    }
    const fdx = this.camLook.x - this.camPos.x;
    const fdz = this.camLook.z - this.camPos.z;
    const flen = Math.hypot(fdx, fdz);
    if (flen < 0.01) return { x: ix, z: iz };
    const fx = fdx / flen;
    const fz = fdz / flen;
    const rx = -fz;
    const rz = fx;
    return {
      x: ix * rx + -iz * fx,
      z: ix * rz + -iz * fz,
    };
  }

  private getEnemyDisplayName(en: EnemyEntity): string {
    if (en.bossName) return en.bossName;
    if (en.archetype === 'oni_vanguard') return 'Oni Vanguard';
    if (en.archetype === 'kitsune_caster') return 'Kitsune Caster';
    return 'Astral Golem';
  }

  private serializeStatuses(map: StatusMap): ActiveStatusEffect[] {
    const order: StatusEffectType[] = ['stun', 'freeze', 'burn'];
    const list: ActiveStatusEffect[] = [];
    for (const type of order) {
      const entry = map[type];
      if (entry && entry.remaining > 0) {
        list.push({
          type,
          remaining: Number(entry.remaining.toFixed(1)),
          duration: entry.duration,
        });
      }
    }
    return list;
  }

  private applyEnemyStatus(
    en: EnemyEntity,
    type: StatusEffectType,
    duration: number,
  ): void {
    if (en.hp <= 0) return;
    const effectiveDuration =
      type === 'stun' && en.isBoss ? duration * 0.65 : duration;
    const prev = en.statuses[type];
    en.statuses[type] = {
      remaining: Math.max(prev?.remaining ?? 0, effectiveDuration),
      duration: Math.max(prev?.duration ?? 0, effectiveDuration),
      tickTimer: prev ? prev.tickTimer : 0.6,
    };

    if (type === 'stun') {
      en.windupTimer = 0;
      (en.rig.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0;
      if (en.state === 'ATTACK') {
        en.state = 'CHASE';
      }
    }

    soundEngine.playStatusEffect(type);
    const label =
      type === 'burn' ? 'BURN!' : type === 'freeze' ? 'FROZEN!' : 'STUN!';
    const color =
      type === 'burn' ? 0xf97316 : type === 'freeze' ? 0x38bdf8 : 0xfbbf24;
    this.spawnBurst(en.pos, color, 8, 4.5);
    if (!prev || prev.remaining < effectiveDuration * 0.45) {
      this.spawnPopup(
        en.pos,
        label,
        type === 'burn' ? 'crit' : type === 'stun' ? 'relic' : 'hit',
      );
    }
  }

  private applyPlayerStatus(type: StatusEffectType, duration: number): void {
    if (this.status !== 'playing' || this.dashTimer > 0) return;
    if (type === 'stun' && this.stunImmuneTimer > 0) return;

    const prev = this.playerStatuses[type];
    this.playerStatuses[type] = {
      remaining: Math.max(prev?.remaining ?? 0, duration),
      duration: Math.max(prev?.duration ?? 0, duration),
      tickTimer: prev ? prev.tickTimer : 0.6,
    };

    if (type === 'stun') {
      this.stunImmuneTimer = 4.0;
    }

    soundEngine.playStatusEffect(type);
    const label =
      type === 'burn'
        ? 'BURNING!'
        : type === 'freeze'
          ? 'FROZEN!'
          : 'STUNNED!';
    const color =
      type === 'burn' ? 0xf97316 : type === 'freeze' ? 0x38bdf8 : 0xfbbf24;
    this.spawnBurst(this.playerPos, color, 10, 4.8);
    this.spawnPopup(this.playerPos, label, 'hurt');
  }

  private updatePlayerStatuses(dt: number): void {
    this.stunImmuneTimer = Math.max(0, this.stunImmuneTimer - dt);
    this.playerStatusParticleTimer = Math.max(
      0,
      this.playerStatusParticleTimer - dt,
    );

    const burn = this.playerStatuses.burn;
    if (burn) {
      burn.remaining -= dt;
      burn.tickTimer -= dt;
      if (burn.tickTimer <= 0 && burn.remaining > 0) {
        burn.tickTimer = 0.65;
        this.playerHp = Math.max(0, this.playerHp - 4);
        this.spawnBurst(this.playerPos, 0xf97316, 6, 3.6);
        this.spawnPopup(this.playerPos, 'BURN -4', 'hurt');
        if (this.playerHp <= 0) {
          this.status = 'gameover';
          this.heldKeys.clear();
          this.pushHudSnapshot();
          return;
        }
      }
      if (burn.remaining <= 0) {
        delete this.playerStatuses.burn;
      }
    }

    if (this.playerStatuses.freeze) {
      this.playerStatuses.freeze.remaining -= dt;
      if (this.playerStatuses.freeze.remaining <= 0) {
        delete this.playerStatuses.freeze;
      }
    }

    if (this.playerStatuses.stun) {
      this.playerStatuses.stun.remaining -= dt;
      if (this.playerStatuses.stun.remaining <= 0) {
        delete this.playerStatuses.stun;
      }
    }

    if (this.playerStatusParticleTimer <= 0) {
      if (this.playerStatuses.stun) {
        this.spawnBurst(this.playerPos, 0xfbbf24, 3, 2.5);
        this.playerStatusParticleTimer = 0.25;
      } else if (this.playerStatuses.burn) {
        this.spawnBurst(this.playerPos, 0xf97316, 3, 2.5);
        this.playerStatusParticleTimer = 0.28;
      } else if (this.playerStatuses.freeze) {
        this.spawnBurst(this.playerPos, 0x38bdf8, 3, 2.2);
        this.playerStatusParticleTimer = 0.3;
      }
    }
  }

  private handleEnemyKilled(en: EnemyEntity): void {
    en.statuses = {};
    const killPts =
      (en.isBoss ? 520 : en.archetype === 'astral_golem' ? 280 : 140) +
      this.comboCount * 15;
    this.addScore(killPts);
    recordPlayerAction(this.profile, 'kill', 1);
    this.spirit = Math.min(this.maxSpirit, this.spirit + 16);
    this.spawnBurst(
      en.pos,
      en.isBoss ? 0xfbbf24 : 0xf43f5e,
      en.isBoss ? 34 : 20,
      9.0,
    );
    en.rig.root.visible = false;

    // Drop Vitality or Spirit loot orb(s)
    const dropCount = en.isBoss ? 3 : 1;
    for (let d = 0; d < dropCount; d++) {
      const kind: 'vital' | 'spirit' =
        d === 0 && (this.playerHp < this.playerMaxHp * 0.82 || Math.random() < 0.45)
          ? 'vital'
          : 'spirit';
      const orbMesh = new THREE.Mesh(
        this.lootOrbGeo,
        kind === 'vital' ? this.vitalOrbMat : this.spiritOrbMat,
      );
      const pos = en.pos.clone();
      pos.x += (d - (dropCount - 1) / 2) * 0.85;
      pos.y = 0.55;
      orbMesh.position.copy(pos);
      this.fxGroup.add(orbMesh);
      this.lootOrbs.push({
        mesh: orbMesh,
        pos,
        kind,
        life: 24,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private damageEnemy(
    en: EnemyEntity,
    rawDmg: number,
    type: DamageType,
  ): void {
    const resist =
      type === 'fire'
        ? this.adaptation.fireResistance
        : type === 'ranged'
          ? this.adaptation.rangedResistance
          : this.adaptation.meleeResistance;

    const powerMult = 1 + this.powerBonusPct / 100;
    const isCrit =
      (type === 'melee' && this.comboStep === 2) || Math.random() < 0.16;
    const critMult = isCrit ? 1.45 : 1;

    const finalDmg = Math.max(
      4,
      Math.round(rawDmg * powerMult * critMult * (1 - resist)),
    );
    en.hp = Math.max(0, en.hp - finalDmg);
    en.hitFlashTimer = 0.14;
    this.lastTargetEnemyId = en.id;
    this.targetEnemyTimer = 5.0;

    const baseSc = en.isBoss ? 1.55 : en.archetype === 'astral_golem' ? 1.3 : 1.0;
    en.rig.bodyGroup.scale.set(baseSc * 1.18, baseSc * 0.84, baseSc * 1.18);

    this.comboCount++;
    this.comboResetTimer = 3.2;

    if (isCrit) {
      this.spawnPopup(en.pos, `CRIT -${finalDmg}!`, 'crit');
    } else if (resist >= 0.32) {
      this.spawnPopup(en.pos, `WARD -${finalDmg}`, 'resist');
    } else {
      this.spawnPopup(en.pos, `-${finalDmg}`, 'hit');
    }

    const burstColor =
      type === 'fire' ? 0xf97316 : type === 'ranged' ? 0xc084fc : 0x38bdf8;
    this.spawnBurst(en.pos, burstColor, isCrit ? 15 : 10, 6.2);

    if (en.hp <= 0) {
      this.handleEnemyKilled(en);
    }
  }

  private damagePlayer(amount: number): boolean {
    if (this.invulnTimer > 0 || this.status !== 'playing') return false;
    this.invulnTimer = 0.55;
    this.playerHp = Math.max(0, this.playerHp - amount);
    recordPlayerAction(this.profile, 'hitTaken', amount);
    this.shakeStrength = Math.max(this.shakeStrength, 0.52);
    this.hitstopTimer = 0.05;
    soundEngine.playDamage();
    this.spawnBurst(this.playerPos, 0xf43f5e, 14, 6);
    this.spawnPopup(this.playerPos, `-${amount}`, 'hurt');

    if (this.playerHp <= 0) {
      this.status = 'gameover';
      this.heldKeys.clear();
      this.pushHudSnapshot();
    }
    return true;
  }

  private spawnBurst(
    origin: THREE.Vector3,
    hex: number,
    count: number,
    speed: number,
  ): void {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      const a = Math.random() * Math.PI * 2;
      const up = 1.5 + Math.random() * 4.5;
      const spd = speed * (0.4 + Math.random() * 0.7);
      p.active = true;
      p.pos.set(origin.x, origin.y + 0.9, origin.z);
      p.vel.set(Math.cos(a) * spd, up, Math.sin(a) * spd);
      p.life = 0.35 + Math.random() * 0.25;
      p.maxLife = 0.5;
      p.color.setHex(hex);
      p.size = 0.7 + Math.random() * 0.9;
      spawned++;
    }
  }

  private isWorldPosWalkable(wx: number, wz: number, radius = 0.58): boolean {
    const offsets = [
      [radius, radius],
      [-radius, radius],
      [radius, -radius],
      [-radius, -radius],
    ];
    for (const [ox, oz] of offsets) {
      const gp = this.worldToGrid(wx + ox, wz + oz);
      const tile = this.dungeon.grid[gp.z]?.[gp.x];
      if (!isWalkableTile(tile)) return false;
    }
    return true;
  }

  private moveWithCollision(
    pos: THREE.Vector3,
    dx: number,
    dz: number,
    radius = 0.58,
  ): void {
    if (this.isWorldPosWalkable(pos.x + dx, pos.z, radius)) {
      pos.x += dx;
    }
    if (this.isWorldPosWalkable(pos.x, pos.z + dz, radius)) {
      pos.z += dz;
    }
  }

  private updateSimulation(dt: number): void {
    this.elapsed += dt;

    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer === 0) this.bannerText = null;
    }

    // Realistic flickering torchlight
    for (const t of this.torchLights) {
      t.light.intensity =
        t.baseIntensity +
        Math.sin(this.elapsed * 11 + t.phase) * 0.38 +
        Math.cos(this.elapsed * 19 + t.phase) * 0.22;
    }

    // Floating dust / embers / petals
    for (let i = 0; i < this.petalCount; i++) {
      const p = this.petalSeeds[i];
      p.y -= p.speed * dt;
      if (p.y < 0.2) p.y = 12;
      const swayX = p.x + Math.sin(this.elapsed * 1.1 + p.phase) * 0.8;
      const swayZ = p.z + Math.cos(this.elapsed * 0.9 + p.phase) * 0.8;
      _v1.set(swayX, p.y, swayZ);
      _euler.set(
        this.elapsed + p.phase,
        this.elapsed * 0.7,
        Math.sin(this.elapsed + p.phase),
      );
      _quat.setFromEuler(_euler);
      _scale.setScalar(1);
      _mat4.compose(_v1, _quat, _scale);
      this.petalMesh.setMatrixAt(i, _mat4);
    }
    this.petalMesh.instanceMatrix.needsUpdate = true;

    // Animate Escape Seal Obelisk
    if (this.escapeSeal && !this.sealBroken) {
      this.escapeSeal.crystal.rotation.y += dt * 1.8;
      this.escapeSeal.crystal.position.y =
        1.35 + Math.sin(this.elapsed * 3) * 0.1;
      this.escapeSeal.runeRing.rotation.x += dt * 1.3;
      this.escapeSeal.runeRing.rotation.y += dt * 0.9;
    }

    const aliveCount = this.enemies.reduce(
      (acc, e) => acc + (e.hp > 0 ? 1 : 0),
      0,
    );
    const portalUnlocked = aliveCount === 0 || this.sealBroken;
    if (this.portal) {
      this.portal.outerRing.rotation.z += dt * (this.escapeActive ? 2.2 : 0.9);
      this.portal.innerRing.rotation.z -= dt * (this.escapeActive ? 3.2 : 1.7);
      this.portal.vortexMat.uniforms.uTime.value = this.elapsed;
      this.portal.vortexMat.uniforms.uUnlocked.value = portalUnlocked ? 1 : 0;
      this.portal.vortexMat.uniforms.uEscapeMode.value = this.escapeActive
        ? 1
        : 0;
      this.portal.pointLight.color.setHex(
        this.escapeActive
          ? 0x10b981
          : portalUnlocked
            ? 0x38bdf8
            : 0xe11d48,
      );
    }

    if (this.status === 'title') {
      const angle = this.elapsed * 0.25;
      const radius =
        this.cameraMode === 'heroic'
          ? 8.5 * this.cameraZoom
          : this.cameraMode === 'overhead'
            ? 9.5 * this.cameraZoom
            : 12.5 * this.cameraZoom;
      const height =
        this.cameraMode === 'heroic'
          ? 4.0 * this.cameraZoom
          : this.cameraMode === 'overhead'
            ? 14.5 * this.cameraZoom
            : 6.4 * this.cameraZoom;
      const targetCamX = this.playerPos.x + Math.sin(angle) * radius;
      const targetCamZ = this.playerPos.z + Math.cos(angle) * radius;
      this.camPos.x = THREE.MathUtils.damp(this.camPos.x, targetCamX, 4, dt);
      this.camPos.y = THREE.MathUtils.damp(this.camPos.y, height, 4, dt);
      this.camPos.z = THREE.MathUtils.damp(this.camPos.z, targetCamZ, 4, dt);
      this.camLook.set(this.playerPos.x, 1.25, this.playerPos.z);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);

      this.hero.scarfTail.rotation.y = Math.sin(this.elapsed * 3) * 0.16;
      this.hero.coreMesh.rotation.y += dt * 2;
      return;
    }

    if (this.status !== 'playing') return;

    // Escape Countdown Timer
    if (this.escapeActive && this.escapeTimeLeft !== null) {
      this.escapeTimeLeft = Math.max(0, this.escapeTimeLeft - dt);
      if (this.escapeTimeLeft <= 0) {
        this.status = 'gameover';
        this.heldKeys.clear();
        this.pushHudSnapshot();
        return;
      }
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.updateParticles(dt * 0.2);
      return;
    }

    this.cdMelee = Math.max(0, this.cdMelee - dt);
    this.cdFire = Math.max(0, this.cdFire - dt);
    this.cdRanged = Math.max(0, this.cdRanged - dt);
    this.cdDash = Math.max(0, this.cdDash - dt);
    this.cdTempest = Math.max(0, this.cdTempest - dt);
    this.cdAegis = Math.max(0, this.cdAegis - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.aegisTimer = Math.max(0, this.aegisTimer - dt);
    this.swingAnimTimer = Math.max(0, this.swingAnimTimer - dt);
    this.targetEnemyTimer = Math.max(0, this.targetEnemyTimer - dt);

    const spiritRegen = this.heroPerk === 'phantom_strider' ? 15 : 11;
    this.spirit = Math.min(this.maxSpirit, this.spirit + dt * spiritRegen);

    if (this.heldKeys.has('KeyZ')) {
      this.orbitYaw -= dt * 2.1;
      if (this.cameraMode !== 'orbit') this.setCameraMode('orbit');
    }
    if (this.heldKeys.has('KeyX')) {
      this.orbitYaw += dt * 2.1;
      if (this.cameraMode !== 'orbit') this.setCameraMode('orbit');
    }

    this.updatePlayerStatuses(dt);
    if (this.status !== 'playing') return;

    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboCount = 0;
    }

    if (this.dashBufferTimer > 0) {
      this.dashBufferTimer = Math.max(0, this.dashBufferTimer - dt);
      if (this.cdDash <= 0 && !this.playerStatuses.stun) {
        this.dashBufferTimer = 0;
        this.performDash();
      }
    }

    // Step-on Escape Seal auto-break (in addition to F key)
    if (this.escapeSeal && !this.sealBroken) {
      const dSeal = this.playerPos.distanceTo(this.escapeSeal.root.position);
      if (dSeal <= 1.55) {
        this.sealHoldTimer += dt;
        if (this.sealHoldTimer >= 0.75) {
          this.activateEscapeSequence();
        }
      } else {
        this.sealHoldTimer = 0;
      }
    }

    let ix = this.touchMoveX;
    let iz = this.touchMoveZ;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) iz -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) iz += 1;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) ix -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) ix += 1;

    const worldMove = this.cameraRelativeMove(ix, iz);
    const isStunned = Boolean(this.playerStatuses.stun);
    const baseMove = this.heroPerk === 'phantom_strider' ? 9.75 : 8.4;
    const moveSpeed = this.playerStatuses.freeze ? baseMove * 0.45 : baseMove;
    if (this.dashTimer > 0 && !isStunned) {
      this.dashTimer -= dt;
      this.moveWithCollision(
        this.playerPos,
        this.dashDir.x * 23 * dt,
        this.dashDir.z * 23 * dt,
      );
    } else {
      const mag = isStunned ? 0 : Math.hypot(worldMove.x, worldMove.z);
      if (mag > 0.08) {
        const scale = mag > 1 ? 1 / mag : 1;
        const nx = worldMove.x * scale;
        const nz = worldMove.z * scale;
        this.playerVel.x = THREE.MathUtils.damp(
          this.playerVel.x,
          nx * moveSpeed,
          14,
          dt,
        );
        this.playerVel.z = THREE.MathUtils.damp(
          this.playerVel.z,
          nz * moveSpeed,
          14,
          dt,
        );
        if (this.swingAnimTimer <= 0) {
          const targetYaw = Math.atan2(nx, nz);
          const diff =
            ((targetYaw - this.playerFacing + Math.PI * 3) % (Math.PI * 2)) -
            Math.PI;
          this.playerFacing += diff * Math.min(1, dt * 15);
        }
      } else {
        this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, 0, 14, dt);
        this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, 0, 14, dt);
      }

      this.moveWithCollision(
        this.playerPos,
        this.playerVel.x * dt,
        this.playerVel.z * dt,
      );
    }

    const speedMag = Math.hypot(this.playerVel.x, this.playerVel.z);
    this.hero.root.position.copy(this.playerPos);
    this.hero.root.rotation.y = this.playerFacing;
    const stride = speedMag > 0.6 ? Math.sin(this.elapsed * 14) * 0.55 : 0;
    this.hero.leftLeg.rotation.x = stride;
    this.hero.rightLeg.rotation.x = -stride;
    this.hero.coatTail.rotation.x = 0.22 + Math.min(0.45, speedMag * 0.05);
    this.hero.scarfTail.rotation.y =
      Math.sin(this.elapsed * 7) * (0.14 + speedMag * 0.025);
    this.hero.coreMesh.rotation.y += dt * (this.aegisTimer > 0 ? 7.5 : 3);
    const coreScale =
      this.aegisTimer > 0 ? 1.32 + Math.sin(this.elapsed * 12) * 0.14 : 1.0;
    this.hero.coreMesh.scale.setScalar(coreScale);
    this.hero.bodyGroup.position.y =
      speedMag > 0.6 ? Math.abs(Math.sin(this.elapsed * 14)) * 0.08 : 0;

    if (this.swingAnimTimer > 0) {
      const p = 1 - this.swingAnimTimer / 0.24;
      this.hero.rightArm.rotation.x = -1.6 + p * 2.8;
      this.hero.rightArm.rotation.y =
        this.comboStep === 1 ? -0.9 + p * 1.8 : 0.9 - p * 1.8;
    } else {
      this.hero.rightArm.rotation.x = THREE.MathUtils.damp(
        this.hero.rightArm.rotation.x,
        -stride * 0.5,
        14,
        dt,
      );
      this.hero.rightArm.rotation.y = THREE.MathUtils.damp(
        this.hero.rightArm.rotation.y,
        0,
        14,
        dt,
      );
    }
    this.hero.leftArm.rotation.x = -stride * 0.5;

    // Check Portal / Escape Extraction
    if (portalUnlocked && this.portal) {
      const distPortal = this.playerPos.distanceTo(this.portal.root.position);
      if (distPortal < 1.7) {
        soundEngine.playPortal();
        if (this.escapeActive) {
          this.addScore(500 + Math.round((this.escapeTimeLeft ?? 0) * 20));
          this.status = 'escaped';
          this.heldKeys.clear();
          this.pushHudSnapshot();
          return;
        } else if (this.floor >= MAX_FLOORS) {
          this.addScore(1000);
          this.status = 'victory';
          this.heldKeys.clear();
          this.pushHudSnapshot();
          return;
        } else {
          this.addScore(250);
          this.buildFloor(this.floor + 1, false);
          this.pushHudSnapshot();
          return;
        }
      }
    }

    this.updateEnemies(dt);
    this.updateLootAndRelics(dt);
    this.updateProjectiles(dt);
    this.updateSlashVfx(dt);
    this.updateParticles(dt);
    this.updatePopups(dt);

    // Follow Key Light & Multi-Angle Damped 3D Action Camera
    this.dirLight.position.set(
      this.playerPos.x + 14,
      24,
      this.playerPos.z + 12,
    );
    this.dirLight.target.position.copy(this.playerPos);

    this.shakeStrength = Math.max(0, this.shakeStrength - dt * 2.4);
    const sx = (Math.random() - 0.5) * this.shakeStrength;
    const sy = (Math.random() - 0.5) * this.shakeStrength;

    let desiredCamX = this.playerPos.x;
    let desiredCamY = 10.8 * this.cameraZoom;
    let desiredCamZ = this.playerPos.z + 11.2 * this.cameraZoom;
    let desiredLookX = this.playerPos.x;
    let desiredLookY = 1.0;
    let desiredLookZ = this.playerPos.z;

    if (this.cameraMode === 'heroic') {
      const backDist = 7.8 * this.cameraZoom;
      desiredCamX = this.playerPos.x - Math.sin(this.playerFacing) * backDist;
      desiredCamY = 4.6 * this.cameraZoom;
      desiredCamZ = this.playerPos.z - Math.cos(this.playerFacing) * backDist;
      desiredLookX = this.playerPos.x + Math.sin(this.playerFacing) * 2.4;
      desiredLookY = 1.35;
      desiredLookZ = this.playerPos.z + Math.cos(this.playerFacing) * 2.4;
    } else if (this.cameraMode === 'overhead') {
      desiredCamX = this.playerPos.x;
      desiredCamY = 17.5 * this.cameraZoom;
      desiredCamZ = this.playerPos.z + 5.2 * this.cameraZoom;
      desiredLookY = 0.8;
    } else if (this.cameraMode === 'orbit') {
      const orbDist = 14.2 * this.cameraZoom;
      const horizDist = Math.cos(this.orbitPitch) * orbDist;
      desiredCamX = this.playerPos.x + Math.sin(this.orbitYaw) * horizDist;
      desiredCamY = Math.sin(this.orbitPitch) * orbDist;
      desiredCamZ = this.playerPos.z + Math.cos(this.orbitYaw) * horizDist;
      desiredLookY = 1.1;
    }

    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredCamX, 8, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredCamY, 8, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredCamZ, 8, dt);

    this.camLook.x = THREE.MathUtils.damp(this.camLook.x, desiredLookX, 12, dt);
    this.camLook.y = THREE.MathUtils.damp(this.camLook.y, desiredLookY, 12, dt);
    this.camLook.z = THREE.MathUtils.damp(this.camLook.z, desiredLookZ, 12, dt);

    this.camera.position.set(
      this.camPos.x + sx,
      this.camPos.y + sy,
      this.camPos.z,
    );
    this.camera.lookAt(this.camLook);
  }

  private updateEnemies(dt: number): void {
    const pGrid = this.worldToGrid(this.playerPos.x, this.playerPos.z);
    let pathsComputedThisFrame = 0;

    for (const en of this.enemies) {
      if (en.hp <= 0) continue;

      en.attackCooldown = Math.max(0, en.attackCooldown - dt);
      en.pathTimer = Math.max(0, en.pathTimer - dt);
      en.statusParticleTimer = Math.max(0, en.statusParticleTimer - dt);

      // Tick enemy active status effects
      const burn = en.statuses.burn;
      if (burn) {
        burn.remaining -= dt;
        burn.tickTimer -= dt;
        if (burn.tickTimer <= 0 && burn.remaining > 0) {
          burn.tickTimer = 0.65;
          en.hp = Math.max(0, en.hp - 5);
          en.hitFlashTimer = 0.08;
          this.lastTargetEnemyId = en.id;
          this.targetEnemyTimer = 5.0;
          this.spawnBurst(en.pos, 0xf97316, 6, 3.8);
          this.spawnPopup(en.pos, 'BURN -5', 'crit');
          if (en.hp <= 0) {
            this.handleEnemyKilled(en);
            continue;
          }
        }
        if (burn.remaining <= 0) {
          delete en.statuses.burn;
        }
      }

      if (en.statuses.freeze) {
        en.statuses.freeze.remaining -= dt;
        if (en.statuses.freeze.remaining <= 0) {
          delete en.statuses.freeze;
        }
      }

      if (en.statuses.stun) {
        en.statuses.stun.remaining -= dt;
        if (en.statuses.stun.remaining <= 0) {
          delete en.statuses.stun;
        }
      }

      if (en.statusParticleTimer <= 0) {
        if (en.statuses.stun) {
          this.spawnBurst(en.pos, 0xfbbf24, 3, 2.5);
          en.statusParticleTimer = 0.25;
        } else if (en.statuses.burn) {
          this.spawnBurst(en.pos, 0xf97316, 3, 2.4);
          en.statusParticleTimer = 0.28;
        } else if (en.statuses.freeze) {
          this.spawnBurst(en.pos, 0x38bdf8, 3, 2.2);
          en.statusParticleTimer = 0.3;
        }
      }

      const enraged = en.isBoss && en.hp / en.maxHp < 0.45;
      const targetScale = en.isBoss
        ? 1.55
        : en.archetype === 'astral_golem'
          ? 1.3
          : 1.0;
      en.rig.bodyGroup.scale.x = THREE.MathUtils.damp(
        en.rig.bodyGroup.scale.x,
        targetScale,
        14,
        dt,
      );
      en.rig.bodyGroup.scale.y = THREE.MathUtils.damp(
        en.rig.bodyGroup.scale.y,
        targetScale,
        14,
        dt,
      );
      en.rig.bodyGroup.scale.z = THREE.MathUtils.damp(
        en.rig.bodyGroup.scale.z,
        targetScale,
        14,
        dt,
      );

      if (en.hitFlashTimer > 0) {
        en.hitFlashTimer -= dt;
        for (const m of en.rig.flashMaterials) {
          m.emissive.setHex(0xffffff);
          m.emissiveIntensity = 0.85;
        }
      } else {
        const tintHex = en.statuses.stun
          ? 0xfbbf24
          : en.statuses.freeze
            ? 0x38bdf8
            : en.statuses.burn
              ? 0xf97316
              : 0x000000;
        const tintInt = en.statuses.stun
          ? 0.45
          : en.statuses.freeze
            ? 0.4
            : en.statuses.burn
              ? 0.38
              : 1;
        for (const m of en.rig.flashMaterials) {
          m.emissive.setHex(tintHex);
          m.emissiveIntensity = tintInt;
        }
      }

      if (en.rig.shieldRing) {
        en.rig.shieldRing.rotation.z += dt * 2.2;
      }

      const hpRatio = en.hp / en.maxHp;

      if (en.statuses.stun) {
        (en.rig.telegraphRing.material as THREE.MeshBasicMaterial).opacity = 0;
        en.windupTimer = 0;
        if (en.state === 'ATTACK') en.state = 'CHASE';
        en.vel.x = THREE.MathUtils.damp(en.vel.x, 0, 14, dt);
        en.vel.z = THREE.MathUtils.damp(en.vel.z, 0, 14, dt);
        this.moveWithCollision(en.pos, en.vel.x * dt, en.vel.z * dt, 0.55);
        en.rig.root.position.copy(en.pos);
        en.rig.bodyGroup.rotation.z = Math.sin(this.elapsed * 28 + en.id) * 0.08;
        en.rig.hpBarGroup.quaternion.copy(this.camera.quaternion);
        en.rig.hpBarFill.scale.x = Math.max(0.01, hpRatio);
        en.rig.hpBarFill.position.x = -(1 - hpRatio) * 0.49;
        continue;
      }

      const freezeFactor = en.statuses.freeze ? 0.45 : 1;
      const distToPlayer = en.pos.distanceTo(this.playerPos);
      const eGrid = this.worldToGrid(en.pos.x, en.pos.z);
      const canSee =
        distToPlayer < 17 && hasLineOfSight(this.dungeon, eGrid, pGrid);

      if (
        hpRatio < 0.24 &&
        en.archetype === 'kitsune_caster' &&
        en.state !== 'FLEE' &&
        !this.escapeActive
      ) {
        en.state = 'FLEE';
        en.pathTimer = 0;
      } else if (en.state === 'PATROL') {
        if (canSee || distToPlayer < 10 || this.escapeActive) {
          en.state = 'CHASE';
          en.pathTimer = 0;
        }
      } else if (en.state === 'CHASE') {
        if (distToPlayer <= en.attackRange && canSee && en.attackCooldown <= 0) {
          en.state = 'ATTACK';
          en.windupTimer = 0;
          en.hasTelegraphed = false;
        }
      } else if (en.state === 'COVER') {
        en.stateTimer -= dt;
        if (en.stateTimer <= 0 && en.attackCooldown <= 0) {
          en.state = 'CHASE';
        }
      } else if (en.state === 'FLEE') {
        if (distToPlayer > 14) {
          en.state = 'COVER';
          en.stateTimer = 1.4;
        }
      }

      let moveTargetWorld: THREE.Vector3 | null = null;
      if (en.state === 'PATROL') {
        this.gridToWorld(en.patrolTarget.x, en.patrolTarget.z, _v2);
        if (en.pos.distanceTo(_v2) < 1.2) {
          const rx = Math.max(
            1,
            Math.min(
              this.dungeon.width - 2,
              eGrid.x + Math.round((Math.random() - 0.5) * 6),
            ),
          );
          const rz = Math.max(
            1,
            Math.min(
              this.dungeon.height - 2,
              eGrid.z + Math.round((Math.random() - 0.5) * 6),
            ),
          );
          if (isWalkableTile(this.dungeon.grid[rz]?.[rx])) {
            en.patrolTarget = { x: rx, z: rz };
          }
        }
        moveTargetWorld = _v2;
      } else if (en.state === 'CHASE') {
        if (en.pathTimer <= 0 && pathsComputedThisFrame < 2) {
          en.path = findGridPath(this.dungeon, eGrid, pGrid, 180);
          en.pathTimer = 0.42;
          pathsComputedThisFrame++;
        }
        if (en.path.length > 1) {
          this.gridToWorld(en.path[1].x, en.path[1].z, _v2);
          moveTargetWorld = _v2;
        } else {
          moveTargetWorld = this.playerPos;
        }
      } else if (en.state === 'COVER' || en.state === 'FLEE') {
        if (en.pathTimer <= 0 && pathsComputedThisFrame < 2) {
          const cover = findCoverOrRetreatCell(this.dungeon, eGrid, pGrid);
          if (cover) {
            en.path = findGridPath(this.dungeon, eGrid, cover, 160);
          }
          en.pathTimer = 0.55;
          pathsComputedThisFrame++;
        }
        if (en.path.length > 1) {
          this.gridToWorld(en.path[1].x, en.path[1].z, _v2);
          moveTargetWorld = _v2;
        }
      } else if (en.state === 'ATTACK') {
        en.facing = Math.atan2(
          this.playerPos.x - en.pos.x,
          this.playerPos.z - en.pos.z,
        );
        en.windupTimer += dt * freezeFactor;
        const progress = Math.min(1, en.windupTimer / en.windupDuration);
        if (!en.hasTelegraphed) {
          en.hasTelegraphed = true;
          soundEngine.playTelegraph();
        }
        const teleMat = en.rig.telegraphRing.material as THREE.MeshBasicMaterial;
        teleMat.opacity = 0.72 * Math.sin(progress * Math.PI);
        en.rig.telegraphRing.scale.setScalar(0.65 + progress * 0.65);
        en.rig.weaponGroup.rotation.x = -progress * 1.4;

        if (en.windupTimer >= en.windupDuration) {
          teleMat.opacity = 0;
          en.rig.weaponGroup.rotation.x = 0.4;
          const baseCd = en.archetype === 'kitsune_caster' ? 1.8 : 1.35;
          en.attackCooldown = enraged ? baseCd * 0.75 : baseCd;

          if (en.archetype === 'kitsune_caster' || en.isBoss) {
            const angles = en.isBoss ? [-0.32, 0, 0.32] : [0];
            const spd = en.isBoss ? 13.5 : 12.5;
            const orbStatus: { type: StatusEffectType; duration: number } =
              (en.id + this.floor) % 2 === 0
                ? { type: 'burn', duration: 3.0 }
                : { type: 'freeze', duration: 2.8 };
            for (const offset of angles) {
              const a = en.facing + offset;
              const orb = new THREE.Mesh(this.enemyOrbGeo, this.enemyOrbMat);
              const start = new THREE.Vector3(en.pos.x, en.pos.y + 1.15, en.pos.z);
              orb.position.copy(start);
              this.fxGroup.add(orb);
              this.projectiles.push({
                mesh: orb,
                pos: start,
                vel: new THREE.Vector3(Math.sin(a) * spd, 0, Math.cos(a) * spd),
                fromPlayer: false,
                damage: en.attackDamage,
                damageType: 'ranged',
                life: 2.2,
                statusEffect: orbStatus,
              });
            }
            if (en.isBoss && distToPlayer <= en.attackRange + 0.9) {
              if (this.damagePlayer(en.attackDamage) && this.status === 'playing') {
                this.applyPlayerStatus('stun', 1.0);
              }
              this.spawnBurst(en.pos, 0xf43f5e, 14, 6);
            }
            en.state = en.archetype === 'kitsune_caster' ? 'COVER' : 'CHASE';
            en.stateTimer = 1.15;
            en.pathTimer = 0;
          } else {
            if (distToPlayer <= en.attackRange + 0.85) {
              if (this.damagePlayer(en.attackDamage) && this.status === 'playing') {
                if (en.archetype === 'astral_golem') {
                  this.applyPlayerStatus('stun', 1.0);
                } else {
                  this.applyPlayerStatus('burn', 2.6);
                }
              }
            }
            this.spawnBurst(en.pos, 0xf43f5e, 8, 5);
            en.state = 'CHASE';
          }
        }
      }

      if (en.state !== 'ATTACK') {
        const teleMat = en.rig.telegraphRing.material as THREE.MeshBasicMaterial;
        teleMat.opacity = 0;
        en.rig.weaponGroup.rotation.x = THREE.MathUtils.damp(
          en.rig.weaponGroup.rotation.x,
          0,
          10,
          dt,
        );
      }

      if (moveTargetWorld && en.state !== 'ATTACK') {
        const dx = moveTargetWorld.x - en.pos.x;
        const dz = moveTargetWorld.z - en.pos.z;
        const len = Math.hypot(dx, dz);
        if (len > 0.15) {
          const baseSpd =
            (en.state === 'PATROL' ? en.speed * 0.55 : en.speed) * freezeFactor;
          const spd = enraged ? baseSpd * 1.18 : baseSpd;
          en.vel.x = THREE.MathUtils.damp(en.vel.x, (dx / len) * spd, 10, dt);
          en.vel.z = THREE.MathUtils.damp(en.vel.z, (dz / len) * spd, 10, dt);
          const targetYaw = Math.atan2(dx, dz);
          const diff =
            ((targetYaw - en.facing + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          en.facing += diff * Math.min(1, dt * 10);
        }
      } else {
        en.vel.x = THREE.MathUtils.damp(en.vel.x, 0, 12, dt);
        en.vel.z = THREE.MathUtils.damp(en.vel.z, 0, 12, dt);
      }

      this.moveWithCollision(en.pos, en.vel.x * dt, en.vel.z * dt, 0.55);

      const moveMag = Math.hypot(en.vel.x, en.vel.z);
      en.rig.root.position.copy(en.pos);
      en.rig.bodyGroup.rotation.y = en.facing;
      en.rig.bodyGroup.rotation.z =
        moveMag > 0.4 ? Math.sin(this.elapsed * 9 + en.id) * 0.05 : 0;
      en.rig.bodyGroup.position.y =
        Math.sin(this.elapsed * (moveMag > 0.4 ? 9 : 4) + en.id) *
        (moveMag > 0.4 ? 0.09 : 0.05);
      en.rig.hpBarGroup.quaternion.copy(this.camera.quaternion);
      en.rig.hpBarFill.scale.x = Math.max(0.01, hpRatio);
      en.rig.hpBarFill.position.x = -(1 - hpRatio) * 0.49;
    }
  }

  private updateLootAndRelics(dt: number): void {
    for (const r of this.relics) {
      if (r.collected) continue;
      r.crystal.rotation.y += dt * 2.2;
      r.crystal.position.y = 0.88 + Math.sin(this.elapsed * 3.2 + r.phase) * 0.12;
      const d = Math.hypot(
        this.playerPos.x - r.pos.x,
        this.playerPos.z - r.pos.z,
      );
      if (d <= 1.55) {
        r.collected = true;
        r.crystal.visible = false;
        this.relicsCollected++;
        this.powerBonusPct += 12;
        this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 20);
        this.addScore(200);
        soundEngine.playPickup(true);
        this.spawnBurst(r.pos, 0xfbbf24, 18, 7.5);
        this.spawnPopup(r.pos, 'RELIC +12% ATK', 'relic');
      }
    }

    for (let i = this.lootOrbs.length - 1; i >= 0; i--) {
      const o = this.lootOrbs[i];
      o.life -= dt;
      o.mesh.rotation.y += dt * 3.5;
      o.pos.y = 0.55 + Math.sin(this.elapsed * 4.5 + o.phase) * 0.1;

      const dx = this.playerPos.x - o.pos.x;
      const dz = this.playerPos.z - o.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 4.8 && dist > 0.05) {
        const pull = 11.5 * dt;
        o.pos.x += (dx / dist) * pull;
        o.pos.z += (dz / dist) * pull;
      }
      o.mesh.position.copy(o.pos);

      if (dist <= 1.05) {
        if (o.kind === 'vital') {
          this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 15);
          this.spawnPopup(this.playerPos, '+15 HP', 'heal');
        } else {
          this.spirit = Math.min(this.maxSpirit, this.spirit + 25);
          this.spawnPopup(this.playerPos, '+25 SPIRIT', 'heal');
        }
        this.addScore(60);
        soundEngine.playPickup(false);
        this.fxGroup.remove(o.mesh);
        this.lootOrbs.splice(i, 1);
      } else if (o.life <= 0) {
        this.fxGroup.remove(o.mesh);
        this.lootOrbs.splice(i, 1);
      }
    }
  }

  private updatePopups(dt: number): void {
    for (let i = this.activePopups.length - 1; i >= 0; i--) {
      const p = this.activePopups[i];
      p.life -= dt;
      p.worldPos.y += dt * 1.1;
      if (p.life <= 0) {
        this.activePopups.splice(i, 1);
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      p.mesh.rotation.y += dt * 10;

      let remove = p.life <= 0;
      const gp = this.worldToGrid(p.pos.x, p.pos.z);
      if (!isWalkableTile(this.dungeon.grid[gp.z]?.[gp.x])) {
        remove = true;
        this.spawnBurst(p.pos, p.fromPlayer ? 0xc084fc : 0xf43f5e, 6, 4);
      } else if (p.fromPlayer) {
        for (const en of this.enemies) {
          if (en.hp <= 0) continue;
          const d = Math.hypot(en.pos.x - p.pos.x, en.pos.z - p.pos.z);
          if (d < 1.05) {
            this.damageEnemy(en, p.damage, p.damageType);
            if (p.statusEffect && en.hp > 0) {
              this.applyEnemyStatus(
                en,
                p.statusEffect.type,
                p.statusEffect.duration,
              );
            }
            soundEngine.playHit(false);
            remove = true;
            break;
          }
        }
      } else {
        const d = Math.hypot(
          this.playerPos.x - p.pos.x,
          this.playerPos.z - p.pos.z,
        );
        if (d < 0.92) {
          const hit = this.damagePlayer(p.damage);
          if (hit && p.statusEffect && this.status === 'playing') {
            this.applyPlayerStatus(
              p.statusEffect.type,
              p.statusEffect.duration,
            );
          }
          remove = true;
        }
      }

      if (remove) {
        this.fxGroup.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateSlashVfx(dt: number): void {
    for (let i = this.slashVfx.length - 1; i >= 0; i--) {
      const s = this.slashVfx[i];
      s.life -= dt;
      const t = 1 - Math.max(0, s.life) / s.maxLife;
      const sc = THREE.MathUtils.lerp(s.startScale, s.endScale, t);
      s.mesh.scale.setScalar(sc);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
      if (s.life <= 0) {
        this.fxGroup.remove(s.mesh);
        (s.mesh.material as THREE.Material).dispose();
        this.slashVfx.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number): void {
    let activeIdx = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vel.y -= 14 * dt;
      p.pos.addScaledVector(p.vel, dt);

      const sc = p.size * (p.life / p.maxLife);
      _scale.setScalar(Math.max(0.05, sc));
      _quat.identity();
      _mat4.compose(p.pos, _quat, _scale);
      this.particleMesh.setMatrixAt(activeIdx, _mat4);
      this.particleMesh.setColorAt(activeIdx, p.color);
      activeIdx++;
    }

    this.particleMesh.count = activeIdx;
    if (activeIdx > 0) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) {
        this.particleMesh.instanceColor.needsUpdate = true;
      }
    }
  }

  private pushHudSnapshot(): void {
    const alive = this.enemies.filter((e) => e.hp > 0);
    const pGrid = this.worldToGrid(this.playerPos.x, this.playerPos.z);
    const theme = this.getThemeForFloor(this.floor);
    const nearSeal =
      !this.sealBroken &&
      this.escapeSeal !== null &&
      this.playerPos.distanceTo(this.escapeSeal.root.position) <= 2.65;
    const nearPortal =
      this.portal !== null &&
      this.playerPos.distanceTo(this.portal.root.position) <= 2.65;

    const aliveBoss = alive.find((e) => e.isBoss);
    const boss: BossHudInfo | null = aliveBoss
      ? {
          name: aliveBoss.bossName ?? 'FLOOR WARDEN',
          title: aliveBoss.bossTitle ?? 'Dungeon Sovereign',
          hp: aliveBoss.hp,
          maxHp: aliveBoss.maxHp,
          enraged: aliveBoss.hp / aliveBoss.maxHp < 0.45,
          statuses: this.serializeStatuses(aliveBoss.statuses),
        }
      : null;

    let trackedEnemy: EnemyEntity | undefined =
      this.targetEnemyTimer > 0 && this.lastTargetEnemyId !== null
        ? alive.find((e) => !e.isBoss && e.id === this.lastTargetEnemyId)
        : undefined;

    if (!trackedEnemy) {
      let bestDist = 14;
      for (const e of alive) {
        if (e.isBoss) continue;
        const hasStatus = Boolean(
          e.statuses.burn || e.statuses.freeze || e.statuses.stun,
        );
        if (!hasStatus && e.hp >= e.maxHp) continue;
        const d = e.pos.distanceTo(this.playerPos);
        if (d < bestDist) {
          bestDist = d;
          trackedEnemy = e;
        }
      }
    }

    const targetEnemy: EnemyTargetHudInfo | null = trackedEnemy
      ? {
          name: this.getEnemyDisplayName(trackedEnemy),
          archetype: trackedEnemy.archetype,
          hp: trackedEnemy.hp,
          maxHp: trackedEnemy.maxHp,
          statuses: this.serializeStatuses(trackedEnemy.statuses),
        }
      : null;

    const damagePopups: DamagePopup[] = [];
    for (const p of this.activePopups) {
      _projVec.copy(p.worldPos).project(this.camera);
      if (_projVec.z >= 1) continue;
      const sx = (_projVec.x * 0.5 + 0.5) * 100;
      const sy = (-_projVec.y * 0.5 + 0.5) * 100;
      if (sx < 4 || sx > 96 || sy < 4 || sy > 94) continue;
      damagePopups.push({
        id: p.id,
        x: sx,
        y: sy,
        text: p.text,
        kind: p.kind,
      });
    }

    this.onHudUpdate({
      status: this.status,
      playerName: this.playerName.trim() || 'Kagero',
      visualTheme: this.visualTheme,
      cameraMode: this.cameraMode,
      heroPerk: this.heroPerk,
      floor: this.floor,
      maxFloors: MAX_FLOORS,
      levelName: theme.name,
      levelSubtitle: theme.subtitle,
      seed: this.seed,
      generatorStyle: this.generatorStyle,
      hp: Math.ceil(this.playerHp),
      maxHp: this.playerMaxHp,
      spirit: Math.floor(this.spirit),
      maxSpirit: this.maxSpirit,
      score: this.score,
      bestScore: this.bestScore,
      isNewRecord: this.isNewRecord,
      powerBonusPct: this.powerBonusPct,
      relicsCollected: this.relicsCollected,
      comboCount: this.comboCount,
      aegisActive: this.aegisTimer > 0,
      enemiesAlive: alive.length,
      enemiesTotal: this.enemies.length,
      playerStatuses: this.serializeStatuses(this.playerStatuses),
      targetEnemy,
      boss,
      damagePopups,
      portalUnlocked: alive.length === 0 || this.sealBroken,
      sealBroken: this.sealBroken,
      escapeActive: this.escapeActive,
      escapeTimeLeft: this.escapeTimeLeft,
      nearSeal,
      nearPortal,
      cooldowns: {
        melee: Math.min(1, this.cdMelee / (this.heroPerk === 'blade_master' ? 0.25 : 0.3)),
        fire: Math.min(1, this.cdFire / 1.45),
        ranged: Math.min(1, this.cdRanged / 0.55),
        dash: Math.min(1, this.cdDash / (this.heroPerk === 'phantom_strider' ? 0.7 : 0.9)),
        tempest: Math.min(1, this.cdTempest / (this.heroPerk === 'phantom_strider' ? 2.75 : 3.5)),
        aegis: Math.min(1, this.cdAegis / (this.heroPerk === 'phantom_strider' ? 5.5 : 7.0)),
      },
      profile: { ...this.profile },
      adaptation: {
        ...this.adaptation,
        activeDirectives: [...this.adaptation.activeDirectives],
      },
      playerGrid: pGrid,
      portalGrid: this.dungeon.portalPos,
      sealGrid: this.dungeon.sealPos,
      mapWidth: this.dungeon.width,
      mapHeight: this.dungeon.height,
      gridSample: this.cachedGridSample,
      enemyDots: alive.map((e) => {
        const eg = this.worldToGrid(e.pos.x, e.pos.z);
        return {
          x: eg.x,
          z: eg.z,
          state: e.state,
          archetype: e.archetype,
          hpRatio: e.hp / e.maxHp,
          isBoss: e.isBoss,
        };
      }),
      bannerText: this.bannerText,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private stepDownQuality(): void {
    if (this.qualityTier === 'high') {
      this.qualityTier = 'medium';
      this.composer?.dispose();
      this.composer = null;
      this.bloomPass = null;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
      this.onResize();
    } else if (this.qualityTier === 'medium') {
      this.qualityTier = 'low';
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.dirLight.castShadow = false;
      for (let i = 1; i < this.torchLights.length; i++) {
        this.torchLights[i].baseIntensity = 0;
        this.torchLights[i].light.intensity = 0;
      }
      this.onResize();
    }
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;

      if (!this.isSoftwareGl && rawDt > 0.001 && rawDt < 0.25) {
        this.avgRawDt = this.avgRawDt * 0.92 + rawDt * 0.08;
        if (this.avgRawDt > 0.032) {
          this.slowFrameStreak++;
          if (this.slowFrameStreak >= 45) {
            this.slowFrameStreak = 0;
            this.stepDownQuality();
          }
        } else {
          this.slowFrameStreak = Math.max(0, this.slowFrameStreak - 1);
        }
      }

      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      this.updateSimulation(dt);

      this.hudThrottleTimer += dt;
      if (this.hudThrottleTimer >= 0.1) {
        this.hudThrottleTimer = 0;
        this.pushHudSnapshot();
      }

      if (this.isSoftwareGl || !this.composer) {
        this.renderer.render(this.scene, this.camera);
      } else {
        this.composer.render();
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointermove', this.onPointerMove);
    canvas.removeEventListener('pointerdown', this.onPointerDown);
    canvas.removeEventListener('pointerup', this.onPointerUp);
    canvas.removeEventListener('pointercancel', this.onPointerCancel);
    canvas.removeEventListener('wheel', this.onWheel);
    canvas.removeEventListener('contextmenu', this.onContextMenu);
    canvas.removeEventListener('webglcontextlost', this.onContextLost);
    canvas.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.clearLevelObjects();
    this.hero.dispose();
    this.slashArcGeo.dispose();
    this.fireRingGeo.dispose();
    this.kunaiGeo.dispose();
    this.enemyOrbGeo.dispose();
    this.lootOrbGeo.dispose();
    this.relicPedestalGeo.dispose();
    this.relicCrystalGeo.dispose();
    this.kunaiMat.dispose();
    this.enemyOrbMat.dispose();
    this.vitalOrbMat.dispose();
    this.spiritOrbMat.dispose();
    this.relicPedestalMat.dispose();
    this.relicCrystalMat.dispose();
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    this.petalMesh.geometry.dispose();
    (this.petalMesh.material as THREE.Material).dispose();
    this.mats.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
