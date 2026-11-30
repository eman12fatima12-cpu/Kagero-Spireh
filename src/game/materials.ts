import * as THREE from 'three';

export interface MaterialBundle {
  toonGradient: THREE.DataTexture;
  floorMaterial: THREE.MeshStandardMaterial;
  wallMaterial: THREE.MeshStandardMaterial;
  corridorMaterial: THREE.MeshStandardMaterial;
  coverMaterial: THREE.MeshStandardMaterial;
  puddleMaterial: THREE.MeshPhysicalMaterial;
  lanternStoneMat: THREE.MeshStandardMaterial;
  lanternIronMat: THREE.MeshStandardMaterial;
  lanternEmberMat: THREE.MeshStandardMaterial;
  shadowDiscTexture: THREE.CanvasTexture;
  petalTexture: THREE.CanvasTexture;
  outlineDark: THREE.MeshBasicMaterial;
  outlineCrimson: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createToonGradient(steps = 4): THREE.DataTexture {
  const data = new Uint8Array(steps * 4);
  for (let i = 0; i < steps; i++) {
    const shade = Math.round(72 + (i / (steps - 1)) * 183);
    data[i * 4] = shade;
    data[i * 4 + 1] = shade;
    data[i * 4 + 2] = shade;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, steps, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

export function createAnimeCelMaterial(opts: {
  color: number;
  gradientMap: THREE.DataTexture;
  rimColor?: number;
  rimPower?: number;
  rimIntensity?: number;
  emissive?: number;
  emissiveIntensity?: number;
}): THREE.MeshToonMaterial {
  const mat = new THREE.MeshToonMaterial({
    color: opts.color,
    gradientMap: opts.gradientMap,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
  });

  const rimCol = new THREE.Color(opts.rimColor ?? 0x56e4ff);
  const rimPow = opts.rimPower ?? 2.8;
  const rimInt = opts.rimIntensity ?? 0.45;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = { value: rimCol };
    shader.uniforms.uRimPower = { value: rimPow };
    shader.uniforms.uRimIntensity = { value: rimInt };

    shader.fragmentShader =
      `uniform vec3 uRimColor;\nuniform float uRimPower;\nuniform float uRimIntensity;\n` +
      shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
        vec3 rimViewDir = normalize(vViewPosition);
        float rimTerm = 1.0 - clamp(dot(normalize(normal), rimViewDir), 0.0, 1.0);
        float rimBand = smoothstep(0.45, 0.85, pow(max(rimTerm, 0.0001), uRimPower));
        gl_FragColor.rgb += uRimColor * rimBand * uRimIntensity;
        #include <dithering_fragment>
        `,
      );
  };
  return mat;
}

export function createAnimeOutlineMaterial(
  color = 0x090714,
  thickness = 0.016,
): THREE.MeshBasicMaterial {
  const mat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.BackSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uOutlineThickness = { value: thickness };
    shader.vertexShader =
      `uniform float uOutlineThickness;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        transformed += normalize(normal) * uOutlineThickness;
        `,
      );
  };
  return mat;
}

/**
 * Converts a grayscale height canvas into a tangent-space NormalMap CanvasTexture.
 */
function heightCanvasToNormalTexture(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  maxAniso: number,
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const hctx = heightCanvas.getContext('2d')!;
  const src = hctx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const octx = outCanvas.getContext('2d')!;
  const outImg = octx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number) => {
    const cx = (x + w) % w;
    const cy = (y + h) % h;
    return src[(cy * w + cx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  octx.putImageData(outImg, 0, 0);

  const normalTex = new THREE.CanvasTexture(outCanvas);
  normalTex.anisotropy = maxAniso;
  normalTex.wrapS = THREE.RepeatWrapping;
  normalTex.wrapT = THREE.RepeatWrapping;
  return normalTex;
}

function makeRealisticStoneFloorTextures(maxAniso: number): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const actx = albedo.getContext('2d')!;

  const height = document.createElement('canvas');
  height.width = size;
  height.height = size;
  const hctx = height.getContext('2d')!;

  const rough = document.createElement('canvas');
  rough.width = size;
  rough.height = size;
  const rctx = rough.getContext('2d')!;

  // Dark mortar bed
  actx.fillStyle = '#1b1d24';
  actx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#262626';
  hctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#e5e5e5';
  rctx.fillRect(0, 0, size, size);

  // Chiseled 2x2 flagstone blocks with organic weathering & moss patches
  const slabs = [
    [6, 6, 118, 118],
    [132, 6, 118, 118],
    [6, 132, 118, 118],
    [132, 132, 118, 118],
  ];

  slabs.forEach(([sx, sy, sw, sh], idx) => {
    const baseShade = 44 + (idx % 2) * 8;
    const g = actx.createLinearGradient(sx, sy, sx + sw, sy + sh);
    g.addColorStop(0, `rgb(${baseShade + 8}, ${baseShade + 10}, ${baseShade + 16})`);
    g.addColorStop(1, `rgb(${baseShade - 4}, ${baseShade - 2}, ${baseShade + 4})`);
    actx.fillStyle = g;
    actx.fillRect(sx, sy, sw, sh);

    hctx.fillStyle = '#c8c8c8';
    hctx.fillRect(sx + 2, sy + 2, sw - 4, sh - 4);
    hctx.strokeStyle = '#707070';
    hctx.lineWidth = 4;
    hctx.strokeRect(sx, sy, sw, sh);

    // Damp polished centers vs rough edges
    rctx.fillStyle = idx % 2 === 0 ? '#8c8c8c' : '#a4a4a4';
    rctx.fillRect(sx + 4, sy + 4, sw - 8, sh - 8);
  });

  // Natural granite grain, hairline cracks & moss speckles
  for (let i = 0; i < 1400; i++) {
    const px = Math.random() * size;
    const py = Math.random() * size;
    const dark = Math.random() < 0.5;
    actx.fillStyle = dark ? 'rgba(8,10,14,0.22)' : 'rgba(200,215,230,0.09)';
    actx.fillRect(px, py, 2, 2);
    hctx.fillStyle = dark ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.12)';
    hctx.fillRect(px, py, 2, 2);
  }

  // Subtle damp moss along mortar seams
  for (let i = 0; i < 36; i++) {
    const mx = Math.random() * size;
    const my = i % 2 === 0 ? 128 + (Math.random() - 0.5) * 14 : (Math.random() - 0.5) * 14;
    actx.fillStyle = 'rgba(46, 86, 56, 0.35)';
    actx.beginPath();
    actx.arc(mx, my, 4 + Math.random() * 8, 0, Math.PI * 2);
    actx.fill();
  }

  const map = new THREE.CanvasTexture(albedo);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(rough);
  roughnessMap.anisotropy = maxAniso;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  const normalMap = heightCanvasToNormalTexture(height, 2.6, maxAniso);

  return { map, normalMap, roughnessMap };
}

function makeRealisticAshlarWallTextures(maxAniso: number): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
} {
  const size = 256;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const actx = albedo.getContext('2d')!;

  const height = document.createElement('canvas');
  height.width = size;
  height.height = size;
  const hctx = height.getContext('2d')!;

  actx.fillStyle = '#18181f';
  actx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#242424';
  hctx.fillRect(0, 0, size, size);

  for (let row = 0; row < 4; row++) {
    const y = row * 64;
    const offset = row % 2 === 0 ? 0 : 64;
    for (let col = -1; col < 3; col++) {
      const bx = col * 128 + offset + 3;
      const by = y + 3;
      const bw = 122;
      const bh = 58;
      const tone = 42 + ((row * 7 + col * 13) & 15);
      actx.fillStyle = `rgb(${tone}, ${tone + 2}, ${tone + 8})`;
      actx.fillRect(bx, by, bw, bh);

      hctx.fillStyle = '#d4d4d4';
      hctx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
      hctx.strokeStyle = '#686868';
      hctx.lineWidth = 3;
      hctx.strokeRect(bx, by, bw, bh);
    }
  }

  for (let i = 0; i < 1100; i++) {
    const px = Math.random() * size;
    const py = Math.random() * size;
    actx.fillStyle =
      i % 2 === 0 ? 'rgba(0,0,0,0.2)' : 'rgba(220,225,240,0.08)';
    actx.fillRect(px, py, 2, 2);
  }

  const map = new THREE.CanvasTexture(albedo);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;
  const normalMap = heightCanvasToNormalTexture(height, 3.0, maxAniso);
  return { map, normalMap };
}

function makeShadowDiscTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    6,
    size / 2,
    size / 2,
    size / 2,
  );
  grad.addColorStop(0, 'rgba(4, 3, 12, 0.78)');
  grad.addColorStop(0.55, 'rgba(4, 3, 12, 0.34)');
  grad.addColorStop(1, 'rgba(4, 3, 12, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePetalTexture(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.translate(size / 2, size / 2);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.bezierCurveTo(18, -14, 18, 16, 0, 24);
  ctx.bezierCurveTo(-18, 16, -18, -14, 0, -24);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMaterialBundle(
  renderer: THREE.WebGLRenderer,
): MaterialBundle {
  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const toonGradient = createToonGradient(4);
  const floorTex = makeRealisticStoneFloorTextures(maxAniso);
  const wallTex = makeRealisticAshlarWallTextures(maxAniso);
  const shadowDiscTexture = makeShadowDiscTexture();
  const petalTexture = makePetalTexture();

  const floorMaterial = new THREE.MeshStandardMaterial({
    map: floorTex.map,
    normalMap: floorTex.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: floorTex.roughnessMap,
    roughness: 0.76,
    metalness: 0.08,
  });

  const corridorMaterial = new THREE.MeshStandardMaterial({
    color: 0xb6c0cf,
    map: floorTex.map,
    normalMap: floorTex.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: floorTex.roughnessMap,
    roughness: 0.68,
    metalness: 0.12,
  });

  const wallMaterial = new THREE.MeshStandardMaterial({
    map: wallTex.map,
    normalMap: wallTex.normalMap,
    normalScale: new THREE.Vector2(1.3, 1.3),
    roughness: 0.84,
    metalness: 0.06,
  });

  const coverMaterial = new THREE.MeshStandardMaterial({
    color: 0x3b4252,
    normalMap: wallTex.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.42,
    metalness: 0.45,
  });

  const puddleMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x0d1b26,
    roughness: 0.06,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.82,
  });

  const lanternStoneMat = new THREE.MeshStandardMaterial({
    color: 0x3b404d,
    roughness: 0.85,
    metalness: 0.08,
  });

  const lanternIronMat = new THREE.MeshStandardMaterial({
    color: 0x232730,
    roughness: 0.38,
    metalness: 0.85,
  });

  const lanternEmberMat = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xf97316,
    emissiveIntensity: 2.8,
    roughness: 0.2,
  });

  const outlineDark = createAnimeOutlineMaterial(0x090614, 0.016);
  const outlineCrimson = createAnimeOutlineMaterial(0x280814, 0.018);

  return {
    toonGradient,
    floorMaterial,
    wallMaterial,
    corridorMaterial,
    coverMaterial,
    puddleMaterial,
    lanternStoneMat,
    lanternIronMat,
    lanternEmberMat,
    shadowDiscTexture,
    petalTexture,
    outlineDark,
    outlineCrimson,
    dispose: () => {
      toonGradient.dispose();
      floorTex.map.dispose();
      floorTex.normalMap.dispose();
      floorTex.roughnessMap.dispose();
      wallTex.map.dispose();
      wallTex.normalMap.dispose();
      shadowDiscTexture.dispose();
      petalTexture.dispose();
      floorMaterial.dispose();
      corridorMaterial.dispose();
      wallMaterial.dispose();
      coverMaterial.dispose();
      puddleMaterial.dispose();
      lanternStoneMat.dispose();
      lanternIronMat.dispose();
      lanternEmberMat.dispose();
      outlineDark.dispose();
      outlineCrimson.dispose();
    },
  };
}
