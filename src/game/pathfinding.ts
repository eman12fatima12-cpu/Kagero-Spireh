import { DungeonMap, isWalkableTile } from './dungeonGenerator';
import { GridPoint } from './types';

interface AStarNode {
  x: number;
  z: number;
  g: number;
  f: number;
  parent: AStarNode | null;
}

const DIRS = [
  { dx: 1, dz: 0, cost: 1 },
  { dx: -1, dz: 0, cost: 1 },
  { dx: 0, dz: 1, cost: 1 },
  { dx: 0, dz: -1, cost: 1 },
  { dx: 1, dz: 1, cost: 1.414 },
  { dx: 1, dz: -1, cost: 1.414 },
  { dx: -1, dz: 1, cost: 1.414 },
  { dx: -1, dz: -1, cost: 1.414 },
];

/**
 * gdx-ai IndexedAStarPathFinder-inspired grid pathfinder with bounded iterations
 * and zero-spike flat typed-array state for smooth mobile frame times.
 */
export function findGridPath(
  map: DungeonMap,
  start: GridPoint,
  goal: GridPoint,
  maxIterations = 180,
): GridPoint[] {
  const sx = Math.max(0, Math.min(map.width - 1, Math.round(start.x)));
  const sz = Math.max(0, Math.min(map.height - 1, Math.round(start.z)));
  const gx = Math.max(0, Math.min(map.width - 1, Math.round(goal.x)));
  const gz = Math.max(0, Math.min(map.height - 1, Math.round(goal.z)));

  if (!isWalkableTile(map.grid[gz]?.[gx])) return [];
  if (sx === gx && sz === gz) return [{ x: gx, z: gz }];

  const totalCells = map.width * map.height;
  const gScore = new Float32Array(totalCells);
  gScore.fill(1e6);
  const closed = new Uint8Array(totalCells);

  const key = (x: number, z: number) => z * map.width + x;
  const heuristic = (x: number, z: number) => {
    const dx = Math.abs(x - gx);
    const dz = Math.abs(z - gz);
    return dx + dz + (1.414 - 2) * Math.min(dx, dz);
  };

  const open: AStarNode[] = [
    { x: sx, z: sz, g: 0, f: heuristic(sx, sz), parent: null },
  ];
  gScore[key(sx, sz)] = 0;

  let iterations = 0;
  while (open.length > 0 && iterations < maxIterations) {
    iterations++;
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const current = open[bestIdx];
    open[bestIdx] = open[open.length - 1];
    open.pop();

    const ck = key(current.x, current.z);
    if (closed[ck]) continue;
    closed[ck] = 1;

    if (current.x === gx && current.z === gz) {
      const path: GridPoint[] = [];
      let node: AStarNode | null = current;
      while (node) {
        path.push({ x: node.x, z: node.z });
        node = node.parent;
      }
      path.reverse();
      return path;
    }

    for (let i = 0; i < DIRS.length; i++) {
      const d = DIRS[i];
      const nx = current.x + d.dx;
      const nz = current.z + d.dz;
      if (nx < 0 || nx >= map.width || nz < 0 || nz >= map.height) continue;
      if (!isWalkableTile(map.grid[nz][nx])) continue;

      if (d.dx !== 0 && d.dz !== 0) {
        if (
          !isWalkableTile(map.grid[current.z][nx]) ||
          !isWalkableTile(map.grid[nz][current.x])
        ) {
          continue;
        }
      }

      const nk = key(nx, nz);
      if (closed[nk]) continue;

      const tentativeG = current.g + d.cost;
      if (tentativeG < gScore[nk]) {
        gScore[nk] = tentativeG;
        open.push({
          x: nx,
          z: nz,
          g: tentativeG,
          f: tentativeG + heuristic(nx, nz),
          parent: current,
        });
      }
    }
  }

  return [];
}

export function hasLineOfSight(
  map: DungeonMap,
  a: GridPoint,
  b: GridPoint,
): boolean {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const steps = Math.max(Math.abs(dx), Math.abs(dz)) * 2;
  if (steps === 0) return true;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const gx = Math.round(a.x + dx * t);
    const gz = Math.round(a.z + dz * t);
    const tile = map.grid[gz]?.[gx];
    if (tile === '#' || tile === 'C') return false;
  }
  return true;
}

export function findCoverOrRetreatCell(
  map: DungeonMap,
  from: GridPoint,
  threat: GridPoint,
): GridPoint | null {
  let best: GridPoint | null = null;
  let bestScore = -Infinity;
  const fx = Math.round(from.x);
  const fz = Math.round(from.z);

  for (let dz = -3; dz <= 3; dz += 1) {
    for (let dx = -3; dx <= 3; dx += 1) {
      if (dx === 0 && dz === 0) continue;
      const gx = fx + dx;
      const gz = fz + dz;
      if (!isWalkableTile(map.grid[gz]?.[gx])) continue;
      const distThreat = Math.hypot(gx - threat.x, gz - threat.z);
      const distSelf = Math.hypot(dx, dz);
      const occluded = !hasLineOfSight(map, { x: gx, z: gz }, threat) ? 4 : 0;
      const score = distThreat + occluded - distSelf * 0.45;
      if (score > bestScore) {
        bestScore = score;
        best = { x: gx, z: gz };
      }
    }
  }
  return best;
}
