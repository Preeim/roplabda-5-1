import { LegalBounds, OverlapViolation, Point, Situation, Zone } from './types';
import { formatZoneHu, getZoneNeighbors } from './rotationEngine';

interface OverlapRule {
  fromZone: Zone;
  toZone: Zone;
  axis: 'x' | 'y';
  /** fromZone coordinate must be strictly LESS than toZone coordinate */
  descriptionHu: (fromLabel: string, toLabel: string) => string;
}

const OVERLAP_RULES: OverlapRule[] = [
  // Front vs Back (y increases from net=0 to baseline=100)
  {
    fromZone: 4,
    toZone: 5,
    axis: 'y',
    descriptionHu: (a, b) => `${a} (4-es) közelebb kell állnia a hálóhoz, mint ${b} (5-ös)!`,
  },
  {
    fromZone: 3,
    toZone: 6,
    axis: 'y',
    descriptionHu: (a, b) => `${a} (3-as) közelebb kell állnia a hálóhoz, mint ${b} (6-os)!`,
  },
  {
    fromZone: 2,
    toZone: 1,
    axis: 'y',
    descriptionHu: (a, b) => `${a} (2-es) közelebb kell állnia a hálóhoz, mint ${b} (1-es)!`,
  },
  // Left vs Right (x increases from left=0 to right=100)
  {
    fromZone: 4,
    toZone: 3,
    axis: 'x',
    descriptionHu: (a, b) => `${a} (4-es) balrább kell állnia, mint ${b} (3-as)!`,
  },
  {
    fromZone: 3,
    toZone: 2,
    axis: 'x',
    descriptionHu: (a, b) => `${a} (3-as) balrább kell állnia, mint ${b} (2-es)!`,
  },
  {
    fromZone: 5,
    toZone: 6,
    axis: 'x',
    descriptionHu: (a, b) => `${a} (5-ös) balrább kell állnia, mint ${b} (6-os)!`,
  },
  {
    fromZone: 6,
    toZone: 1,
    axis: 'x',
    descriptionHu: (a, b) => `${a} (6-os) balrább kell állnia, mint ${b} (1-es)!`,
  },
];

/**
 * Validates FIVB 2025–2028 Rule 7.4 positional faults (Álláshiba).
 * Under FIVB 2025–2028, only the RECEIVING team is checked for overlap faults;
 * the serving team's 5 on-court players may already stand in their defense ("mezőny") positions.
 */
export function validateOverlaps(
  positions: Record<Zone, Point>,
  situation: Situation = 'receive',
  zoneLabels?: Partial<Record<Zone, string>>,
): OverlapViolation[] {
  if (situation === 'serve') {
    return [];
  }

  const violations: OverlapViolation[] = [];
  const label = (z: Zone) => zoneLabels?.[z] ?? `${formatZoneHu(z)} játékos`;

  for (const rule of OVERLAP_RULES) {
    const pFrom = positions[rule.fromZone];
    const pTo = positions[rule.toZone];
    if (!pFrom || !pTo) continue;

    const isFault =
      rule.axis === 'x' ? pFrom.x >= pTo.x - 0.5 : pFrom.y >= pTo.y - 0.5;

    if (isFault) {
      violations.push({
        fromZone: rule.fromZone,
        toZone: rule.toZone,
        axis: rule.axis,
        message: rule.descriptionHu(label(rule.fromZone), label(rule.toZone)),
      });
    }
  }

  return violations;
}

/**
 * Computes the legal court bounding box for a specific zone given the other 5 players' positions.
 * On own 'serve' (FIVB 2025–2028), Zone 1 must be behind the baseline, while the other 5 players
 * may stand anywhere on court.
 */
export function getLegalBoundsForZone(
  zone: Zone,
  positions: Record<Zone, Point>,
  situation: Situation = 'receive',
): LegalBounds {
  if (situation === 'serve') {
    if (zone === 1) {
      return { minX: 4, maxX: 96, minY: 102, maxY: 112 };
    }
    return { minX: 4, maxX: 96, minY: 5, maxY: 96 };
  }

  const neighbors = getZoneNeighbors(zone);
  const pad = 1.5;

  let minX = 4;
  let maxX = 96;
  let minY = 5;
  let maxY = 96;

  if (neighbors.left) {
    minX = Math.max(minX, positions[neighbors.left].x + pad);
  }
  if (neighbors.right) {
    maxX = Math.min(maxX, positions[neighbors.right].x - pad);
  }
  if (neighbors.front) {
    minY = Math.max(minY, positions[neighbors.front].y + pad);
  }
  if (neighbors.back) {
    maxY = Math.min(maxY, positions[neighbors.back].y - pad);
  }

  return { minX, maxX, minY, maxY };
}

export function getNeighborEdgesForZone(
  zone: Zone,
  situation: Situation = 'receive',
): Array<{ fromZone: Zone; toZone: Zone; axis: 'x' | 'y' }> {
  if (situation === 'serve') {
    return [];
  }
  return OVERLAP_RULES.filter(
    (r) => r.fromZone === zone || r.toZone === zone,
  ).map(({ fromZone, toZone, axis }) => ({ fromZone, toZone, axis }));
}
