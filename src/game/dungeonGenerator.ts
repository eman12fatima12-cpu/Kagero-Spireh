import {
  AdaptationState,
  GeneratorStyle,
  GridPoint,
  RoomRect,
  TileChar,
} from './types';

export interface DungeonMap {
  width: number;
  height: number;
  seed: number;
  style: GeneratorStyle;
  grid: TileChar[][];
  rooms: RoomRect[];
  startPos: GridPoint;
  portalPos: GridPoint;
  sealPos: GridPoint | null;
  enemySpawns: GridPoint[];
  coverPositions: GridPoint[];
  lanternPositions: GridPoint[];
  puddlePositions: GridPoint[];
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function isWalkableTile(ch: TileChar | undefined): boolean {
  return ch !== undefined && ch !== '#' && ch !== 'C' && ch !== 'T';
}

function createGrid(w: number, h: number, fill: TileChar = '#'): TileChar[][] {
  return Array.from({ length: h }, () => Array<TileChar>(w).fill(fill));
}

function carveRect(
  grid: TileChar[][],
  rx: number,
  rz: number,
  rw: number,
  rh: number,
  ch: TileChar = '.',
): void {
  const h = grid.length;
  const w = grid[0].length;
  for (let z = rz; z < rz + rh; z++) {
    for (let x = rx; x < rx + rw; x++) {
      if (x > 0 && x < w - 1 && z > 0 && z < h - 1) {
        grid[z][x] = ch;
      }
    }
  }
}

function carveCorridor(
  grid: TileChar[][],
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  corridorWidth: number,
  rng: () => number,
): void {
  let x = x0;
  let z = z0;
  const horizFirst = rng() < 0.5;
  const half = Math.floor(corridorWidth / 2);

  const stamp = (cx: number, cz: number) => {
    for (let dz = -half; dz <= half; dz++) {
      for (let dx = -half; dx <= half; dx++) {
        if (corridorWidth === 1 && (dx !== 0 || dz !== 0)) continue;
        if (corridorWidth === 2 && (dx < 0 || dz < 0)) continue;
        const nx = cx + dx;
        const nz = cz + dz;
        if (
          nx > 0 &&
          nx < grid[0].length - 1 &&
          nz > 0 &&
          nz < grid.length - 1
        ) {
          if (grid[nz][nx] === '#') grid[nz][nx] = '+';
        }
      }
    }
  };

  if (horizFirst) {
    while (x !== x1) {
      stamp(x, z);
      x += x < x1 ? 1 : -1;
    }
    while (z !== z1) {
      stamp(x, z);
      z += z < z1 ? 1 : -1;
    }
  } else {
    while (z !== z1) {
      stamp(x, z);
      z += z < z1 ? 1 : -1;
    }
    while (x !== x1) {
      stamp(x, z);
      x += x < x1 ? 1 : -1;
    }
  }
  stamp(x1, z1);
}

/**
 * Generates a SquidLib-inspired char[][] dungeon map with Escape Seal Shrine ('S'),
 * reflective water puddles ('W'), and adaptive layout biasing.
 */
export function generateDungeon(
  width: number,
  height: number,
  seed: number,
  style: GeneratorStyle,
  adaptation: AdaptationState,
  floor: number,
): DungeonMap {
  const rng = mulberry32(seed + floor * 7919);
  const grid = createGrid(width, height, '#');
  const rooms: RoomRect[] = [];

  const corridorWidth = adaptation.corridorBias > 0.42 ? 1 : 2;

  if (style === 'dungeon' || style === 'serpent') {
    const attempts = style === 'serpent' ? 42 : 55;
    const targetRooms = style === 'serpent' ? 9 : 11;
    for (let i = 0; i < attempts && rooms.length < targetRooms; i++) {
      const rw =
        4 + Math.floor(rng() * (adaptation.corridorBias > 0.5 ? 3 : 5));
      const rh =
        4 + Math.floor(rng() * (adaptation.corridorBias > 0.5 ? 3 : 5));
      const rx = 2 + Math.floor(rng() * (width - rw - 4));
      const rz = 2 + Math.floor(rng() * (height - rh - 4));

      const overlaps = rooms.some(
        (r) =>
          rx < r.x + r.w + 2 &&
          rx + rw + 2 > r.x &&
          rz < r.z + r.h + 2 &&
          rz + rh + 2 > r.z,
      );
      if (!overlaps) {
        carveRect(grid, rx, rz, rw, rh, '.');
        rooms.push({
          x: rx,
          z: rz,
          w: rw,
          h: rh,
          cx: Math.floor(rx + rw / 2),
          cz: Math.floor(rz + rh / 2),
        });
      }
    }

    if (rooms.length < 3) {
      rooms.length = 0;
      const preset: [number, number, number, number][] = [
        [3, 3, 6, 6],
        [Math.floor(width / 2) - 3, Math.floor(height / 2) - 3, 7, 7],
        [width - 10, height - 10, 6, 6],
      ];
      for (const [rx, rz, rw, rh] of preset) {
        carveRect(grid, rx, rz, rw, rh, '.');
        rooms.push({
          x: rx,
          z: rz,
          w: rw,
          h: rh,
          cx: Math.floor(rx + rw / 2),
          cz: Math.floor(rz + rh / 2),
        });
      }
    }

    if (style === 'serpent') {
      const midX = width / 2;
      const midZ = height / 2;
      rooms.sort(
        (a, b) =>
          Math.atan2(a.cz - midZ, a.cx - midX) -
          Math.atan2(b.cz - midZ, b.cx - midX),
      );
    }

    for (let i = 1; i < rooms.length; i++) {
      carveCorridor(
        grid,
        rooms[i - 1].cx,
        rooms[i - 1].cz,
        rooms[i].cx,
        rooms[i].cz,
        corridorWidth,
        rng,
      );
    }
    if (rooms.length > 2) {
      carveCorridor(
        grid,
        rooms[rooms.length - 1].cx,
        rooms[rooms.length - 1].cz,
        rooms[0].cx,
        rooms[0].cz,
        corridorWidth,
        rng,
      );
    }
  } else if (style === 'maze') {
    const visited = new Set<string>();
    const stack: GridPoint[] = [];
    const startX = 3;
    const startZ = 3;
    stack.push({ x: startX, z: startZ });
    visited.add(`${startX},${startZ}`);
    grid[startZ][startX] = '+';

    const dirs = [
      { dx: 2, dz: 0 },
      { dx: -2, dz: 0 },
      { dx: 0, dz: 2 },
      { dx: 0, dz: -2 },
    ];

    while (stack.length > 0) {
      const idx =
        rng() < 0.7 ? stack.length - 1 : Math.floor(rng() * stack.length);
      const curr = stack[idx];
      const candidates: { nx: number; nz: number; mx: number; mz: number }[] =
        [];
      for (const d of dirs) {
        const nx = curr.x + d.dx;
        const nz = curr.z + d.dz;
        if (
          nx > 1 &&
          nx < width - 2 &&
          nz > 1 &&
          nz < height - 2 &&
          !visited.has(`${nx},${nz}`)
        ) {
          candidates.push({
            nx,
            nz,
            mx: curr.x + d.dx / 2,
            mz: curr.z + d.dz / 2,
          });
        }
      }
      if (candidates.length > 0) {
        const pick = candidates[Math.floor(rng() * candidates.length)];
        grid[pick.mz][pick.mx] = '+';
        grid[pick.nz][pick.nx] = '+';
        visited.add(`${pick.nx},${pick.nz}`);
        stack.push({ x: pick.nx, z: pick.nz });
      } else {
        stack.splice(idx, 1);
      }
    }

    const sanctuaryCoords = [
      [3, 3],
      [width - 9, 3],
      [Math.floor(width / 2) - 3, Math.floor(height / 2) - 3],
      [3, height - 9],
      [width - 9, height - 9],
    ];
    for (const [rx, rz] of sanctuaryCoords) {
      const rw = 5;
      const rh = 5;
      carveRect(grid, rx, rz, rw, rh, '.');
      rooms.push({
        x: rx,
        z: rz,
        w: rw,
        h: rh,
        cx: rx + 2,
        cz: rz + 2,
      });
    }
  } else if (style === 'arena') {
    const cx = Math.floor(width / 2);
    const cz = Math.floor(height / 2);
    // Grand circular colosseum hall
    for (let z = 3; z < height - 3; z++) {
      for (let x = 3; x < width - 3; x++) {
        const d = Math.hypot(x - cx, z - cz);
        if (d <= 9.5 || (d >= 11.2 && d <= 12.6)) {
          grid[z][x] = '.';
        }
      }
    }
    // 4 cardinal bridges & corner alcove vaults
    carveCorridor(grid, 3, cz, width - 4, cz, 2, rng);
    carveCorridor(grid, cx, 3, cx, height - 4, 2, rng);
    const alcoves: [number, number][] = [
      [3, 3],
      [width - 8, 3],
      [cx - 2, cz - 2],
      [3, height - 8],
      [width - 8, height - 8],
    ];
    for (const [rx, rz] of alcoves) {
      carveRect(grid, rx, rz, 5, 5, '.');
      rooms.push({ x: rx, z: rz, w: 5, h: 5, cx: rx + 2, cz: rz + 2 });
    }
    for (let i = 1; i < rooms.length; i++) {
      carveCorridor(
        grid,
        rooms[0].cx,
        rooms[0].cz,
        rooms[i].cx,
        rooms[i].cz,
        2,
        rng,
      );
    }
  } else if (style === 'catacombs') {
    // 3x3 symmetrical grid of crypt vaults connected by cross-passages
    const coords = [3, Math.floor(width / 2) - 2, width - 8];
    for (let gz = 0; gz < coords.length; gz++) {
      for (let gx = 0; gx < coords.length; gx++) {
        const rx = coords[gx];
        const rz = coords[gz];
        carveRect(grid, rx, rz, 5, 5, '.');
        rooms.push({
          x: rx,
          z: rz,
          w: 5,
          h: 5,
          cx: rx + 2,
          cz: rz + 2,
        });
      }
    }
    for (let gz = 0; gz < 3; gz++) {
      for (let gx = 0; gx < 3; gx++) {
        const curr = rooms[gz * 3 + gx];
        if (gx < 2 && rng() < 0.88) {
          const right = rooms[gz * 3 + gx + 1];
          carveCorridor(grid, curr.cx, curr.cz, right.cx, right.cz, corridorWidth, rng);
        }
        if (gz < 2 && rng() < 0.88) {
          const down = rooms[(gz + 1) * 3 + gx];
          carveCorridor(grid, curr.cx, curr.cz, down.cx, down.cz, corridorWidth, rng);
        }
      }
    }
    // Guarantee full connectivity spine
    for (let i = 1; i < rooms.length; i++) {
      carveCorridor(
        grid,
        rooms[i - 1].cx,
        rooms[i - 1].cz,
        rooms[i].cx,
        rooms[i].cz,
        corridorWidth,
        rng,
      );
    }
  } else if (style === 'citadel') {
    const cx = Math.floor(width / 2);
    const cz = Math.floor(height / 2);
    // Outer ring rampart + inner keep courtyard
    carveRect(grid, 2, 2, width - 4, 2, '+');
    carveRect(grid, 2, height - 4, width - 4, 2, '+');
    carveRect(grid, 2, 2, 2, height - 4, '+');
    carveRect(grid, width - 4, 2, 2, height - 4, '+');

    const towers: [number, number, number, number][] = [
      [2, 2, 5, 5],
      [width - 7, 2, 5, 5],
      [cx - 4, cz - 4, 9, 9],
      [2, height - 7, 5, 5],
      [width - 7, height - 7, 5, 5],
      [cx - 2, 2, 5, 4],
      [cx - 2, height - 6, 5, 4],
    ];
    for (const [rx, rz, rw, rh] of towers) {
      carveRect(grid, rx, rz, rw, rh, '.');
      rooms.push({
        x: rx,
        z: rz,
        w: rw,
        h: rh,
        cx: Math.floor(rx + rw / 2),
        cz: Math.floor(rz + rh / 2),
      });
    }
    // Cardinal gatehouses connecting outer ring to inner keep
    carveCorridor(grid, cx, 3, cx, cz, 2, rng);
    carveCorridor(grid, cx, height - 4, cx, cz, 2, rng);
    carveCorridor(grid, 3, cz, cx, cz, 2, rng);
    carveCorridor(grid, width - 4, cz, cx, cz, 2, rng);
  } else if (style === 'spiral') {
    // Inward concentric spiral labyrinth leading to central heart vault
    let left = 2;
    let right = width - 3;
    let top = 2;
    let bottom = height - 3;
    let x = left;
    let z = top;
    while (left <= right - 2 && top <= bottom - 2) {
      while (x < right) {
        carveRect(grid, x, z, 2, 2, '+');
        x++;
      }
      while (z < bottom) {
        carveRect(grid, x - 1, z, 2, 2, '+');
        z++;
      }
      top += 3;
      while (x > left) {
        carveRect(grid, x - 1, z - 1, 2, 2, '+');
        x--;
      }
      right -= 3;
      while (z > top) {
        carveRect(grid, x, z - 1, 2, 2, '+');
        z--;
      }
      left += 3;
      bottom -= 3;
    }

    const nodes: [number, number, number, number][] = [
      [2, 2, 5, 5],
      [width - 7, 2, 5, 5],
      [width - 7, height - 7, 5, 5],
      [2, height - 7, 5, 5],
      [Math.floor(width / 2) - 3, Math.floor(height / 2) - 3, 7, 7],
    ];
    for (const [rx, rz, rw, rh] of nodes) {
      carveRect(grid, rx, rz, rw, rh, '.');
      rooms.push({
        x: rx,
        z: rz,
        w: rw,
        h: rh,
        cx: Math.floor(rx + rw / 2),
        cz: Math.floor(rz + rh / 2),
      });
    }
    for (let i = 1; i < rooms.length; i++) {
      carveCorridor(
        grid,
        rooms[i - 1].cx,
        rooms[i - 1].cz,
        rooms[i].cx,
        rooms[i].cz,
        1,
        rng,
      );
    }
  } else {
    for (let z = 2; z < height - 2; z++) {
      for (let x = 2; x < width - 2; x++) {
        grid[z][x] = rng() < 0.47 ? '.' : '#';
      }
    }
    for (let iter = 0; iter < 4; iter++) {
      const next = createGrid(width, height, '#');
      for (let z = 1; z < height - 1; z++) {
        for (let x = 1; x < width - 1; x++) {
          let walls = 0;
          for (let dz = -1; dz <= 1; dz++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (grid[z + dz][x + dx] === '#') walls++;
            }
          }
          next[z][x] = walls >= 5 ? '#' : '.';
        }
      }
      for (let z = 0; z < height; z++) {
        for (let x = 0; x < width; x++) grid[z][x] = next[z][x];
      }
    }

    const anchors = [
      { x: 5, z: 5 },
      { x: width - 6, z: 5 },
      { x: Math.floor(width / 2), z: Math.floor(height / 2) },
      { x: 5, z: height - 6 },
      { x: width - 6, z: height - 6 },
    ];
    for (const a of anchors) {
      carveRect(grid, a.x - 2, a.z - 2, 5, 5, '.');
      rooms.push({
        x: a.x - 2,
        z: a.z - 2,
        w: 5,
        h: 5,
        cx: a.x,
        cz: a.z,
      });
    }
    for (let i = 1; i < rooms.length; i++) {
      carveCorridor(
        grid,
        rooms[i - 1].cx,
        rooms[i - 1].cz,
        rooms[i].cx,
        rooms[i].cz,
        corridorWidth,
        rng,
      );
    }
  }

  const startRoom = rooms[0];
  const startPos: GridPoint = { x: startRoom.cx, z: startRoom.cz };

  let farthestRoom = rooms[rooms.length - 1];
  let maxDist = -1;
  for (const r of rooms) {
    const d = Math.hypot(r.cx - startPos.x, r.cz - startPos.z);
    if (d > maxDist) {
      maxDist = d;
      farthestRoom = r;
    }
  }
  const portalPos: GridPoint = { x: farthestRoom.cx, z: farthestRoom.cz };

  // Place Escape Seal Shrine ('S') in an intermediate room (distinct from start & portal)
  let sealRoom = rooms[Math.floor(rooms.length / 2)];
  for (const r of rooms) {
    if (r !== startRoom && r !== farthestRoom) {
      sealRoom = r;
      break;
    }
  }
  const sealPos: GridPoint | null =
    sealRoom && sealRoom !== startRoom
      ? { x: sealRoom.cx, z: sealRoom.cz }
      : null;

  grid[startPos.z][startPos.x] = 'P';
  grid[portalPos.z][portalPos.x] = 'E';
  if (sealPos && grid[sealPos.z]?.[sealPos.x] === '.') {
    grid[sealPos.z][sealPos.x] = 'S';
  }

  const coverPositions: GridPoint[] = [];
  const lanternPositions: GridPoint[] = [];
  const enemySpawns: GridPoint[] = [];
  const puddlePositions: GridPoint[] = [];

  for (let i = 0; i < rooms.length; i++) {
    const r = rooms[i];
    const lx = r.x + 1;
    const lz = r.z + 1;
    if (
      grid[lz]?.[lx] === '.' &&
      Math.hypot(lx - startPos.x, lz - startPos.z) > 1.5 &&
      Math.hypot(lx - portalPos.x, lz - portalPos.z) > 1.5
    ) {
      grid[lz][lx] = 'T';
      lanternPositions.push({ x: lx, z: lz });
    }

    // Damp reflective water puddles in realistic stone rooms
    if (r.w >= 4 && r.h >= 4 && rng() < 0.72) {
      const wx = r.x + r.w - 2;
      const wz = r.z + r.h - 2;
      if (grid[wz]?.[wx] === '.') {
        grid[wz][wx] = 'W';
        puddlePositions.push({ x: wx, z: wz });
      }
    }

    if (
      i > 0 &&
      r.w >= 4 &&
      r.h >= 4 &&
      rng() < adaptation.coverDensity + 0.25
    ) {
      const cx = r.cx + (rng() < 0.5 ? -1 : 1);
      const cz = r.cz + (rng() < 0.5 ? -1 : 1);
      if (
        grid[cz]?.[cx] === '.' &&
        Math.hypot(cx - startPos.x, cz - startPos.z) > 2 &&
        Math.hypot(cx - portalPos.x, cz - portalPos.z) > 2
      ) {
        grid[cz][cx] = 'C';
        coverPositions.push({ x: cx, z: cz });
      }
    }

    if (i > 0) {
      const countInRoom = 1 + (floor >= 2 && rng() < 0.55 ? 1 : 0);
      for (let e = 0; e < countInRoom; e++) {
        const ex = r.x + 1 + Math.floor(rng() * Math.max(1, r.w - 2));
        const ez = r.z + 1 + Math.floor(rng() * Math.max(1, r.h - 2));
        if (
          grid[ez]?.[ex] === '.' &&
          Math.hypot(ex - startPos.x, ez - startPos.z) > 4
        ) {
          grid[ez][ex] = 'M';
          enemySpawns.push({ x: ex, z: ez });
        }
      }
    }
  }

  if (enemySpawns.length < 4) {
    for (let z = 2; z < height - 2 && enemySpawns.length < 5; z++) {
      for (let x = 2; x < width - 2 && enemySpawns.length < 5; x++) {
        if (
          grid[z][x] === '.' &&
          Math.hypot(x - startPos.x, z - startPos.z) > 6
        ) {
          grid[z][x] = 'M';
          enemySpawns.push({ x, z });
        }
      }
    }
  }

  return {
    width,
    height,
    seed,
    style,
    grid,
    rooms,
    startPos,
    portalPos,
    sealPos,
    enemySpawns,
    coverPositions,
    lanternPositions,
    puddlePositions,
  };
}
