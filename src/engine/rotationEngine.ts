import {
  CourtSlot,
  RoleId,
  RotationId,
  ROTATION_ORDER,
  Situation,
  Zone,
} from './types';

type BaseRole = Exclude<RoleId, 'L'>;

/**
 * Standard FIVB 5-1 rotation mapping (Zone -> BaseRole).
 * P1: 1=S, 2=OH1, 3=MB1, 4=OPP, 5=OH2, 6=MB2
 * Clockwise rotation: 1 -> 6 -> 5 -> 4 -> 3 -> 2 -> 1
 */
const ROTATION_ZONES: Record<RotationId, Record<Zone, BaseRole>> = {
  P1: { 1: 'S', 2: 'OH1', 3: 'MB1', 4: 'OPP', 5: 'OH2', 6: 'MB2' },
  P6: { 1: 'OH1', 2: 'MB1', 3: 'OPP', 4: 'OH2', 5: 'MB2', 6: 'S' },
  P5: { 1: 'MB1', 2: 'OPP', 3: 'OH2', 4: 'MB2', 5: 'S', 6: 'OH1' },
  P4: { 1: 'OPP', 2: 'OH2', 3: 'MB2', 4: 'S', 5: 'OH1', 6: 'MB1' },
  P3: { 1: 'OH2', 2: 'MB2', 3: 'S', 4: 'OH1', 5: 'MB1', 6: 'OPP' },
  P2: { 1: 'MB2', 2: 'S', 3: 'OH1', 4: 'MB1', 5: 'OPP', 6: 'OH2' },
};

export const ALL_ZONES: Zone[] = [1, 2, 3, 4, 5, 6];
export const FRONT_ZONES: Zone[] = [4, 3, 2];
export const BACK_ZONES: Zone[] = [5, 6, 1];

export function isFrontRowZone(zone: Zone): boolean {
  return zone === 4 || zone === 3 || zone === 2;
}

export function isBackRowZone(zone: Zone): boolean {
  return zone === 5 || zone === 6 || zone === 1;
}

/**
 * Returns the 6 court slots for a given rotation, situation, and whether Libero is enabled.
 * Libero rule:
 * - Replaces whichever Middle Blocker (MB1 or MB2) is in the back row (zones 5, 6, 1).
 * - On own SERVE, if the back-row MB is in Zone 1 (serving in P5 or P2), the MB stays in to serve!
 *   (In receive, Libero is immediately in for Zone 1 MB as well.)
 */
export function getCourtSlots(
  rotation: RotationId,
  useLibero: boolean,
  situation: Situation = 'receive',
): CourtSlot[] {
  const map = ROTATION_ZONES[rotation];
  return ALL_ZONES.map((zone) => {
    const baseRole = map[zone];
    const isBackMB = isBackRowZone(zone) && (baseRole === 'MB1' || baseRole === 'MB2');
    const isServingMB = situation === 'serve' && zone === 1 && isBackMB;
    const isLiberoSub = useLibero && isBackMB && !isServingMB;
    return {
      zone,
      baseRole,
      activeRole: isLiberoSub ? 'L' : baseRole,
      isLiberoSub,
    };
  });
}

export function getNextRotation(rotation: RotationId): RotationId {
  const idx = ROTATION_ORDER.indexOf(rotation);
  return ROTATION_ORDER[(idx + 1) % ROTATION_ORDER.length];
}

export function getPrevRotation(rotation: RotationId): RotationId {
  const idx = ROTATION_ORDER.indexOf(rotation);
  return ROTATION_ORDER[(idx - 1 + ROTATION_ORDER.length) % ROTATION_ORDER.length];
}

/** Returns the diagonal opposite partner ("Kereszt-pár") for a given role */
export function getOppositeRole(role: RoleId): RoleId {
  switch (role) {
    case 'S':
      return 'OPP';
    case 'OPP':
      return 'S';
    case 'OH1':
      return 'OH2';
    case 'OH2':
      return 'OH1';
    case 'MB1':
      return 'MB2';
    case 'MB2':
      return 'MB1';
    case 'L':
      return 'MB1'; // Libero pairs with whichever MB is front row
  }
}

export function getZoneForRole(
  rotation: RotationId,
  role: RoleId,
  useLibero: boolean,
  situation: Situation = 'receive',
): Zone | null {
  const slots = getCourtSlots(rotation, useLibero, situation);
  const direct = slots.find((s) => s.activeRole === role);
  if (direct) return direct.zone;
  // If user focused on MB1/MB2 while Libero replaced them, return null (sitting on bench)
  return null;
}

export interface ZoneNeighbors {
  front?: Zone;
  back?: Zone;
  left?: Zone;
  right?: Zone;
}

/** Direct FIVB overlap neighbors for each zone (never diagonal!) */
export function getZoneNeighbors(zone: Zone): ZoneNeighbors {
  switch (zone) {
    case 4:
      return { back: 5, right: 3 };
    case 3:
      return { back: 6, left: 4, right: 2 };
    case 2:
      return { back: 1, left: 3 };
    case 5:
      return { front: 4, right: 6 };
    case 6:
      return { front: 3, left: 5, right: 1 };
    case 1:
      return { front: 2, left: 6 };
  }
}

/**
 * Returns the target defense zone for a role after transition.
 * Front row: OH -> 4, MB -> 3, S/OPP -> 2
 * Back row: L/MB -> 5, OH -> 6, S/OPP -> 1
 */
export function getHomeDefenseZone(role: RoleId, zone: Zone): Zone {
  if (isFrontRowZone(zone)) {
    if (role === 'OH1' || role === 'OH2') return 4;
    if (role === 'MB1' || role === 'MB2') return 3;
    return 2; // S or OPP
  }
  if (role === 'L' || role === 'MB1' || role === 'MB2') return 5;
  if (role === 'OH1' || role === 'OH2') return 6;
  return 1; // S or OPP
}

/** Correct Hungarian numeral suffix for court zones (1-es, 2-es, 3-as, 4-es, 5-ös, 6-os) */
export function formatZoneHu(zone: Zone): string {
  switch (zone) {
    case 1:
      return '1-es';
    case 2:
      return '2-es';
    case 3:
      return '3-as';
    case 4:
      return '4-es';
    case 5:
      return '5-ös';
    case 6:
      return '6-os';
  }
}

/** Correct Hungarian definite article + zone suffix (az 1-es, a 2-es, a 3-as, a 4-es, az 5-ös, a 6-os) */
export function formatZoneWithArticleHu(zone: Zone): string {
  const article = zone === 1 || zone === 5 ? 'az' : 'a';
  return `${article} ${formatZoneHu(zone)}`;
}
