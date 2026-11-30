import * as THREE from 'three';
import { createAnimeCelMaterial, MaterialBundle } from './materials';
import { AdaptationState, EnemyArchetype } from './types';

export interface HeroRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  coatTail: THREE.Mesh;
  scarfTail: THREE.Mesh;
  swordGroup: THREE.Group;
  slashTrailMat: THREE.MeshBasicMaterial;
  coreMesh: THREE.Mesh;
  dispose: () => void;
}

export interface EnemyRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  weaponGroup: THREE.Group;
  shieldRing: THREE.Mesh | null;
  telegraphRing: THREE.Mesh;
  hpBarFill: THREE.Mesh;
  hpBarGroup: THREE.Group;
  flashMaterials: THREE.MeshToonMaterial[];
  dispose: () => void;
}

export interface PortalRig {
  root: THREE.Group;
  outerRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  vortexDisc: THREE.Mesh;
  vortexMat: THREE.ShaderMaterial;
  pointLight: THREE.PointLight;
  dispose: () => void;
}

export interface EscapeSealRig {
  root: THREE.Group;
  crystal: THREE.Mesh;
  runeRing: THREE.Mesh;
  pointLight: THREE.PointLight;
  dispose: () => void;
}

function addOutlineShell(
  mesh: THREE.Mesh,
  outlineMat: THREE.Material,
): void {
  const shell = new THREE.Mesh(mesh.geometry, outlineMat);
  shell.castShadow = false;
  shell.receiveShadow = false;
  mesh.add(shell);
}

function addContactShadow(
  parent: THREE.Group,
  mats: MaterialBundle,
  radius: number,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: mats.shadowDiscTexture,
    transparent: true,
    depthWrite: false,
    opacity: 0.68,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.y = 0.025;
  parent.add(m);
  return m;
}

export function buildAnimeHero(mats: MaterialBundle): HeroRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const disposables: Array<{ dispose: () => void }> = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  addContactShadow(root, mats, 0.95);

  const coatMat = trackMat(
    createAnimeCelMaterial({
      color: 0x1c233d,
      gradientMap: mats.toonGradient,
      rimColor: 0x38bdf8,
      rimIntensity: 0.55,
    }),
  );
  const armorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x3a435e,
      metalness: 0.85,
      roughness: 0.2,
      clearcoat: 0.4,
    }),
  );
  const skinMat = trackMat(
    createAnimeCelMaterial({
      color: 0xf5d0ba,
      gradientMap: mats.toonGradient,
      rimColor: 0xffd7ba,
      rimIntensity: 0.25,
    }),
  );
  const hairMat = trackMat(
    createAnimeCelMaterial({
      color: 0x151326,
      gradientMap: mats.toonGradient,
      rimColor: 0x818cf8,
      rimIntensity: 0.65,
    }),
  );
  const scarfMat = trackMat(
    createAnimeCelMaterial({
      color: 0xc81e3a,
      gradientMap: mats.toonGradient,
      rimColor: 0xfda4af,
      rimIntensity: 0.45,
    }),
  );
  const visorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x22d3ee,
      emissiveIntensity: 2.2,
      roughness: 0.15,
      metalness: 0.3,
    }),
  );
  const bladeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.1,
      metalness: 0.94,
      roughness: 0.1,
    }),
  );

  const legGeo = trackGeo(new THREE.CapsuleGeometry(0.11, 0.36, 4, 10));
  const leftLeg = new THREE.Mesh(legGeo, coatMat);
  leftLeg.position.set(-0.16, 0.38, 0);
  leftLeg.castShadow = true;
  addOutlineShell(leftLeg, mats.outlineDark);
  bodyGroup.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, coatMat);
  rightLeg.position.set(0.16, 0.38, 0);
  rightLeg.castShadow = true;
  addOutlineShell(rightLeg, mats.outlineDark);
  bodyGroup.add(rightLeg);

  const torsoGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.2, 0.58, 8));
  const torso = new THREE.Mesh(torsoGeo, armorMat);
  torso.position.y = 0.94;
  torso.castShadow = true;
  addOutlineShell(torso, mats.outlineDark);
  bodyGroup.add(torso);

  const coreGeo = trackGeo(new THREE.OctahedronGeometry(0.1, 0));
  const coreMesh = new THREE.Mesh(coreGeo, visorMat);
  coreMesh.position.set(0, 1.0, 0.21);
  bodyGroup.add(coreMesh);

  const coatShape = new THREE.Shape();
  coatShape.moveTo(-0.28, 0);
  coatShape.lineTo(0.28, 0);
  coatShape.lineTo(0.36, -0.52);
  coatShape.lineTo(-0.36, -0.52);
  coatShape.closePath();
  const coatGeo = trackGeo(
    new THREE.ExtrudeGeometry(coatShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelSize: 0.015,
      bevelThickness: 0.015,
      bevelSegments: 2,
    }),
  );
  const coatTail = new THREE.Mesh(coatGeo, coatMat);
  coatTail.position.set(0, 0.76, -0.2);
  coatTail.rotation.x = 0.22;
  coatTail.castShadow = true;
  addOutlineShell(coatTail, mats.outlineDark);
  bodyGroup.add(coatTail);

  const pauldronGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.24, 5));
  const leftPauldron = new THREE.Mesh(pauldronGeo, armorMat);
  leftPauldron.position.set(-0.32, 1.18, 0);
  leftPauldron.rotation.z = 0.65;
  addOutlineShell(leftPauldron, mats.outlineDark);
  bodyGroup.add(leftPauldron);

  const rightPauldron = new THREE.Mesh(pauldronGeo, armorMat);
  rightPauldron.position.set(0.32, 1.18, 0);
  rightPauldron.rotation.z = -0.65;
  addOutlineShell(rightPauldron, mats.outlineDark);
  bodyGroup.add(rightPauldron);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.44, 0);
  bodyGroup.add(headGroup);

  const headGeo = trackGeo(new THREE.SphereGeometry(0.21, 14, 12));
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  addOutlineShell(headMesh, mats.outlineDark);
  headGroup.add(headMesh);

  const eyeGeo = trackGeo(new THREE.BoxGeometry(0.26, 0.055, 0.08));
  const eyeMesh = new THREE.Mesh(eyeGeo, visorMat);
  eyeMesh.position.set(0, 0.01, 0.175);
  headGroup.add(eyeMesh);

  const hairCapGeo = trackGeo(
    new THREE.SphereGeometry(0.225, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
  );
  const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
  hairCap.position.y = 0.02;
  hairCap.rotation.x = -0.18;
  addOutlineShell(hairCap, mats.outlineDark);
  headGroup.add(hairCap);

  const spikeGeo = trackGeo(new THREE.ConeGeometry(0.08, 0.34, 4));
  const spikeTransforms: [number, number, number, number, number][] = [
    [0, 0.25, -0.08, -0.5, 0],
    [-0.14, 0.18, -0.05, -0.35, 0.55],
    [0.14, 0.18, -0.05, -0.35, -0.55],
    [-0.17, 0.08, 0.08, 0.25, 0.7],
    [0.17, 0.08, 0.08, 0.25, -0.7],
    [0, 0.16, 0.14, 0.65, 0],
  ];
  for (const [sx, sy, sz, rx, rz] of spikeTransforms) {
    const spike = new THREE.Mesh(spikeGeo, hairMat);
    spike.position.set(sx, sy, sz);
    spike.rotation.set(rx, 0, rz);
    addOutlineShell(spike, mats.outlineDark);
    headGroup.add(spike);
  }

  const scarfCollarGeo = trackGeo(new THREE.TorusGeometry(0.22, 0.065, 8, 18));
  const scarfCollar = new THREE.Mesh(scarfCollarGeo, scarfMat);
  scarfCollar.position.set(0, 1.24, 0);
  scarfCollar.rotation.x = Math.PI / 2;
  addOutlineShell(scarfCollar, mats.outlineDark);
  bodyGroup.add(scarfCollar);

  const scarfCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, -0.15, -0.35),
    new THREE.Vector3(-0.05, -0.1, -0.78),
    new THREE.Vector3(0.04, 0.02, -1.15),
  ]);
  const scarfTailGeo = trackGeo(
    new THREE.TubeGeometry(scarfCurve, 12, 0.065, 6, false),
  );
  const scarfTail = new THREE.Mesh(scarfTailGeo, scarfMat);
  scarfTail.position.set(0, 1.22, -0.14);
  addOutlineShell(scarfTail, mats.outlineDark);
  bodyGroup.add(scarfTail);

  const armGeo = trackGeo(new THREE.CapsuleGeometry(0.075, 0.34, 4, 8));
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.32, 1.12, 0);
  const leftArmMesh = new THREE.Mesh(armGeo, coatMat);
  leftArmMesh.position.y = -0.18;
  addOutlineShell(leftArmMesh, mats.outlineDark);
  leftArm.add(leftArmMesh);
  bodyGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.32, 1.12, 0);
  const rightArmMesh = new THREE.Mesh(armGeo, coatMat);
  rightArmMesh.position.y = -0.18;
  addOutlineShell(rightArmMesh, mats.outlineDark);
  rightArm.add(rightArmMesh);
  bodyGroup.add(rightArm);

  const swordGroup = new THREE.Group();
  swordGroup.position.set(0, -0.38, 0.08);
  swordGroup.rotation.x = Math.PI / 2.2;
  rightArm.add(swordGroup);

  const hiltGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.032, 0.28, 8));
  const hilt = new THREE.Mesh(hiltGeo, armorMat);
  swordGroup.add(hilt);

  const tsubaGeo = trackGeo(
    new THREE.CylinderGeometry(0.085, 0.085, 0.025, 10),
  );
  const tsuba = new THREE.Mesh(tsubaGeo, visorMat);
  tsuba.position.y = 0.14;
  swordGroup.add(tsuba);

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.02, 0.15);
  bladeShape.lineTo(0.035, 0.15);
  bladeShape.quadraticCurveTo(0.06, 0.75, 0.015, 1.32);
  bladeShape.lineTo(-0.03, 1.18);
  bladeShape.quadraticCurveTo(0.005, 0.7, -0.02, 0.15);
  const bladeGeo = trackGeo(
    new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelSize: 0.005,
      bevelThickness: 0.005,
      bevelSegments: 1,
    }),
  );
  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  blade.position.z = -0.009;
  addOutlineShell(blade, mats.outlineDark);
  swordGroup.add(blade);

  const slashTrailMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  return {
    root,
    bodyGroup,
    headGroup,
    rightArm,
    leftArm,
    leftLeg,
    rightLeg,
    coatTail,
    scarfTail,
    swordGroup,
    slashTrailMat,
    coreMesh,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

export function buildEnemyModel(
  archetype: EnemyArchetype,
  adaptation: AdaptationState,
  mats: MaterialBundle,
): EnemyRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const disposables: Array<{ dispose: () => void }> = [];
  const flashMaterials: THREE.MeshToonMaterial[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const scale = archetype === 'astral_golem' ? 1.3 : 1.0;
  bodyGroup.scale.setScalar(scale);

  addContactShadow(root, mats, archetype === 'astral_golem' ? 1.25 : 0.9);

  let wardColor = 0x000000;
  if (
    adaptation.fireResistance >= adaptation.rangedResistance &&
    adaptation.fireResistance >= adaptation.meleeResistance &&
    adaptation.fireResistance > 0.18
  ) {
    wardColor = 0xf97316;
  } else if (
    adaptation.rangedResistance >= adaptation.meleeResistance &&
    adaptation.rangedResistance > 0.18
  ) {
    wardColor = 0x38bdf8;
  } else if (adaptation.meleeResistance > 0.18) {
    wardColor = 0xc084fc;
  }

  const primaryColor =
    archetype === 'oni_vanguard'
      ? 0x6b1d24
      : archetype === 'kitsune_caster'
        ? 0x432078
        : 0x243042;
  const accentColor =
    archetype === 'oni_vanguard'
      ? 0xf43f5e
      : archetype === 'kitsune_caster'
        ? 0xf59e0b
        : 0xa855f7;

  const bodyMat = trackMat(
    createAnimeCelMaterial({
      color: primaryColor,
      gradientMap: mats.toonGradient,
      rimColor: wardColor || accentColor,
      rimIntensity: 0.62,
    }),
  );
  flashMaterials.push(bodyMat);

  const metalMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: wardColor || 0x4b5563,
      metalness: 0.85,
      roughness: 0.22,
      clearcoat: 0.3,
    }),
  );
  const glowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 2.0,
      roughness: 0.2,
    }),
  );

  const baseGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 0.55, 7));
  const base = new THREE.Mesh(baseGeo, bodyMat);
  base.position.y = 0.28;
  base.castShadow = true;
  addOutlineShell(base, mats.outlineCrimson);
  bodyGroup.add(base);

  const chestGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.24, 0.62, 8));
  const chest = new THREE.Mesh(chestGeo, metalMat);
  chest.position.y = 0.85;
  chest.castShadow = true;
  addOutlineShell(chest, mats.outlineCrimson);
  bodyGroup.add(chest);

  const gemGeo = trackGeo(new THREE.OctahedronGeometry(0.13, 0));
  const gem = new THREE.Mesh(gemGeo, glowMat);
  gem.position.set(0, 0.88, 0.29);
  bodyGroup.add(gem);

  const headGeo = trackGeo(new THREE.DodecahedronGeometry(0.24, 0));
  const head = new THREE.Mesh(headGeo, bodyMat);
  head.position.set(0, 1.38, 0);
  head.castShadow = true;
  addOutlineShell(head, mats.outlineCrimson);
  bodyGroup.add(head);

  const eyeGeo = trackGeo(new THREE.BoxGeometry(0.26, 0.055, 0.09));
  const eyes = new THREE.Mesh(eyeGeo, glowMat);
  eyes.position.set(0, 1.4, 0.2);
  bodyGroup.add(eyes);

  if (archetype === 'oni_vanguard') {
    const hornGeo = trackGeo(new THREE.ConeGeometry(0.065, 0.36, 5));
    const hL = new THREE.Mesh(hornGeo, glowMat);
    hL.position.set(-0.14, 1.62, 0.05);
    hL.rotation.z = 0.42;
    const hR = new THREE.Mesh(hornGeo, glowMat);
    hR.position.set(0.14, 1.62, 0.05);
    hR.rotation.z = -0.42;
    bodyGroup.add(hL, hR);
  } else if (archetype === 'kitsune_caster') {
    const earGeo = trackGeo(new THREE.ConeGeometry(0.08, 0.28, 4));
    const eL = new THREE.Mesh(earGeo, glowMat);
    eL.position.set(-0.15, 1.64, 0);
    eL.rotation.z = 0.3;
    const eR = new THREE.Mesh(earGeo, glowMat);
    eR.position.set(0.15, 1.64, 0);
    eR.rotation.z = -0.3;
    bodyGroup.add(eL, eR);

    const tailGeo = trackGeo(new THREE.ConeGeometry(0.09, 0.68, 6));
    for (let i = -2; i <= 2; i++) {
      const tail = new THREE.Mesh(tailGeo, bodyMat);
      tail.position.set(i * 0.16, 0.82, -0.34);
      tail.rotation.x = -0.75;
      tail.rotation.z = -i * 0.25;
      addOutlineShell(tail, mats.outlineCrimson);
      bodyGroup.add(tail);
    }
  } else {
    const shGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.56, 0.32));
    const sL = new THREE.Mesh(shGeo, metalMat);
    sL.position.set(-0.56, 1.15, 0);
    sL.rotation.z = 0.2;
    const sR = new THREE.Mesh(shGeo, metalMat);
    sR.position.set(0.56, 1.15, 0);
    sR.rotation.z = -0.2;
    addOutlineShell(sL, mats.outlineCrimson);
    addOutlineShell(sR, mats.outlineCrimson);
    bodyGroup.add(sL, sR);
  }

  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0.42, 0.95, 0.15);
  bodyGroup.add(weaponGroup);

  if (archetype === 'kitsune_caster') {
    const staffGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 1.45, 6));
    const staff = new THREE.Mesh(staffGeo, metalMat);
    staff.rotation.x = 0.35;
    const orbGeo = trackGeo(new THREE.OctahedronGeometry(0.14, 0));
    const orb = new THREE.Mesh(orbGeo, glowMat);
    orb.position.set(0, 0.72, 0.25);
    weaponGroup.add(staff, orb);
  } else {
    const bladeGeo = trackGeo(new THREE.BoxGeometry(0.11, 1.25, 0.04));
    const wBlade = new THREE.Mesh(bladeGeo, glowMat);
    wBlade.position.set(0, 0.35, 0.2);
    wBlade.rotation.x = 0.65;
    addOutlineShell(wBlade, mats.outlineDark);
    weaponGroup.add(wBlade);
  }

  let shieldRing: THREE.Mesh | null = null;
  if (wardColor !== 0x000000) {
    const ringGeo = trackGeo(new THREE.TorusGeometry(0.62, 0.035, 6, 20));
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: wardColor,
        transparent: true,
        opacity: 0.75,
      }),
    );
    shieldRing = new THREE.Mesh(ringGeo, ringMat);
    shieldRing.position.y = 0.9;
    shieldRing.rotation.x = Math.PI / 2.4;
    bodyGroup.add(shieldRing);
  }

  const teleGeo = trackGeo(new THREE.RingGeometry(0.65, 1.15, 24));
  teleGeo.rotateX(-Math.PI / 2);
  const teleMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const telegraphRing = new THREE.Mesh(teleGeo, teleMat);
  telegraphRing.position.y = 0.04;
  root.add(telegraphRing);

  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.y = 2.15 * scale;
  root.add(hpBarGroup);

  const bgGeo = trackGeo(new THREE.PlaneGeometry(1.05, 0.11));
  const bgMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x090614, side: THREE.DoubleSide }),
  );
  const bgMesh = new THREE.Mesh(bgGeo, bgMat);
  hpBarGroup.add(bgMesh);

  const fillGeo = trackGeo(new THREE.PlaneGeometry(0.98, 0.07));
  const fillMat = trackMat(
    new THREE.MeshBasicMaterial({ color: accentColor, side: THREE.DoubleSide }),
  );
  const hpBarFill = new THREE.Mesh(fillGeo, fillMat);
  hpBarFill.position.z = 0.01;
  hpBarGroup.add(hpBarFill);

  return {
    root,
    bodyGroup,
    weaponGroup,
    shieldRing,
    telegraphRing,
    hpBarFill,
    hpBarGroup,
    flashMaterials,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * Realistic iron-and-stone torch brazier with flickering ember core.
 */
export function buildLanternGroup(mats: MaterialBundle): THREE.Group {
  const g = new THREE.Group();

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.44, 0.36, 8),
    mats.lanternStoneMat,
  );
  base.position.y = 0.18;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.16, 0.92, 8),
    mats.lanternStoneMat,
  );
  post.position.y = 0.82;
  post.castShadow = true;
  g.add(post);

  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.18, 0.24, 8),
    mats.lanternIronMat,
  );
  bowl.position.y = 1.36;
  bowl.castShadow = true;
  g.add(bowl);

  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.2, 0.44, 6),
    mats.lanternEmberMat,
  );
  flame.position.y = 1.62;
  g.add(flame);

  const cap = new THREE.Mesh(
    new THREE.ConeGeometry(0.46, 0.26, 4),
    mats.lanternIronMat,
  );
  cap.position.y = 1.98;
  cap.rotation.y = Math.PI / 4;
  cap.castShadow = true;
  addOutlineShell(cap, mats.outlineDark);
  g.add(cap);

  return g;
}

/**
 * Interactive Escape Seal Obelisk ('S') — step near or press F to break the seal & trigger Escape!
 */
export function buildEscapeSealGroup(): EscapeSealRig {
  const root = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x2d3748,
    roughness: 0.72,
    metalness: 0.2,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.88,
    roughness: 0.2,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 2.2,
    roughness: 0.15,
    metalness: 0.3,
  });

  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.95, 0.32, 8),
    stoneMat,
  );
  plinth.position.y = 0.16;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  root.add(plinth);

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.055, 8, 24),
    goldMat,
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.36;
  root.add(collar);

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 0),
    crystalMat,
  );
  crystal.position.y = 1.35;
  crystal.castShadow = true;
  root.add(crystal);

  const runeRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.03, 6, 28),
    crystalMat,
  );
  runeRing.position.y = 1.35;
  root.add(runeRing);

  const pointLight = new THREE.PointLight(0x10b981, 3.2, 11, 1.8);
  pointLight.position.y = 1.5;
  root.add(pointLight);

  return {
    root,
    crystal,
    runeRing,
    pointLight,
    dispose: () => {
      stoneMat.dispose();
      goldMat.dispose();
      crystalMat.dispose();
    },
  };
}

/**
 * Stone Archway + Dual-Mode Portal (Blue Descent / Emerald-Gold Escape Extraction).
 */
export function buildPortalGroup(mats: MaterialBundle): PortalRig {
  const root = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.78,
    metalness: 0.18,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.88,
    roughness: 0.2,
  });

  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.22, 1.42, 0.24, 16),
    stoneMat,
  );
  pedestal.position.y = 0.12;
  pedestal.receiveShadow = true;
  root.add(pedestal);

  // Twin carved archway pillars
  const pillarGeo = new THREE.BoxGeometry(0.28, 2.35, 0.34);
  const pL = new THREE.Mesh(pillarGeo, stoneMat);
  pL.position.set(-1.12, 1.25, 0);
  pL.castShadow = true;
  const pR = new THREE.Mesh(pillarGeo, stoneMat);
  pR.position.set(1.12, 1.25, 0);
  pR.castShadow = true;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.28, 0.42), stoneMat);
  lintel.position.set(0, 2.48, 0);
  lintel.castShadow = true;
  root.add(pL, pR, lintel);

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.075, 10, 32),
    frameMat,
  );
  outerRing.position.y = 1.32;
  addOutlineShell(outerRing, mats.outlineDark);
  root.add(outerRing);

  const innerMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.8,
    metalness: 0.5,
    roughness: 0.2,
  });
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.04, 8, 28),
    innerMat,
  );
  innerRing.position.y = 1.32;
  root.add(innerRing);

  const vortexMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uUnlocked: { value: 0 },
      uEscapeMode: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uUnlocked;
      uniform float uEscapeMode;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p) * 2.0;
        float a = atan(p.y, p.x);
        float swirl = sin(a * 5.0 - uTime * 3.8 + r * 8.0) * 0.5 + 0.5;
        vec3 lockedCol = vec3(0.42, 0.11, 0.24);
        vec3 levelCol = mix(vec3(0.12, 0.72, 0.98), vec3(0.76, 0.42, 0.99), swirl);
        vec3 escapeCol = mix(vec3(0.06, 0.85, 0.54), vec3(0.98, 0.78, 0.22), swirl);
        vec3 openCol = mix(levelCol, escapeCol, uEscapeMode);
        vec3 col = mix(lockedCol, openCol, uUnlocked);
        float alpha = smoothstep(1.0, 0.2, r) * (0.48 + 0.45 * swirl);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const vortexDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.74, 28),
    vortexMat,
  );
  vortexDisc.position.y = 1.32;
  root.add(vortexDisc);

  const pointLight = new THREE.PointLight(0x38bdf8, 3.0, 12, 1.8);
  pointLight.position.y = 1.55;
  root.add(pointLight);

  return {
    root,
    outerRing,
    innerRing,
    vortexDisc,
    vortexMat,
    pointLight,
    dispose: () => {
      stoneMat.dispose();
      frameMat.dispose();
      innerMat.dispose();
      vortexMat.dispose();
    },
  };
}
