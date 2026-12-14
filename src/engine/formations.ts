import { PhaseId, Point, RoleId, RotationId, Zone } from './types';
import {
  formatZoneHu,
  formatZoneWithArticleHu,
  getCourtSlots,
  getHomeDefenseZone,
  isFrontRowZone,
} from './rotationEngine';

/** Standard zone centers for "Alapállás" */
export const BASE_ZONE_POSITIONS: Record<Zone, Point> = {
  4: { x: 20, y: 20 },
  3: { x: 50, y: 20 },
  2: { x: 80, y: 20 },
  5: { x: 20, y: 72 },
  6: { x: 50, y: 76 },
  1: { x: 80, y: 72 },
};

/**
 * Canonical 3-person Serve Receive formations for all 6 rotations.
 * All 6 formations are mathematically verified for 0 FIVB overlap faults.
 */
export const RECEIVE_FORMATIONS: Record<RotationId, Record<Zone, Point>> = {
  // P1: 1=S, 2=OH1, 3=MB1, 4=OPP, 5=OH2, 6=L(MB2)
  P1: {
    4: { x: 14, y: 14 }, // OPP tucked front-left
    3: { x: 46, y: 16 }, // MB1 front-center
    2: { x: 78, y: 56 }, // OH1 drops to right passing lane
    5: { x: 22, y: 68 }, // OH2 left passer
    6: { x: 52, y: 72 }, // L center passer
    1: { x: 86, y: 64 }, // S pushes up right behind OH1
  },
  // P6: 1=OH1, 2=MB1, 3=OPP, 4=OH2, 5=L(MB2), 6=S
  P6: {
    4: { x: 20, y: 62 }, // OH2 left passer
    3: { x: 68, y: 14 }, // OPP pushes right at net
    2: { x: 82, y: 16 }, // MB1 tucked right of OPP
    5: { x: 50, y: 72 }, // L center passer
    6: { x: 68, y: 34 }, // S pushes up behind OPP
    1: { x: 80, y: 66 }, // OH1 right passer
  },
  // P5: 1=L(MB1), 2=OPP, 3=OH2, 4=MB2, 5=S, 6=OH1
  P5: {
    4: { x: 14, y: 14 }, // MB2 tucked front-left
    3: { x: 26, y: 60 }, // OH2 drops to left passer
    2: { x: 86, y: 16 }, // OPP ready at right-front
    5: { x: 18, y: 28 }, // S pushes up behind MB2
    6: { x: 52, y: 70 }, // OH1 center passer
    1: { x: 80, y: 68 }, // L right passer
  },
  // P4: 1=OPP, 2=OH2, 3=MB2, 4=S, 5=OH1, 6=L(MB1)
  P4: {
    4: { x: 14, y: 12 }, // S front-left at net, ready to sprint
    3: { x: 46, y: 16 }, // MB2 front-center
    2: { x: 78, y: 60 }, // OH2 drops to right passer
    5: { x: 22, y: 68 }, // OH1 left passer
    6: { x: 50, y: 72 }, // L center passer
    1: { x: 86, y: 82 }, // OPP tucked deep right behind OH2
  },
  // P3: 1=OH2, 2=MB2, 3=S, 4=OH1, 5=L(MB1), 6=OPP
  P3: {
    4: { x: 22, y: 60 }, // OH1 left passer
    3: { x: 68, y: 12 }, // S already near setting target
    2: { x: 82, y: 16 }, // MB2 tucked front-right
    5: { x: 48, y: 70 }, // L center passer
    6: { x: 64, y: 86 }, // OPP tucked deep out of passing
    1: { x: 80, y: 66 }, // OH2 right passer
  },
  // P2: 1=L(MB2), 2=S, 3=OH1, 4=MB1, 5=OPP, 6=OH2
  P2: {
    4: { x: 18, y: 16 }, // MB1 front-left
    3: { x: 28, y: 60 }, // OH1 left passer
    2: { x: 74, y: 12 }, // S already home in zone 2!
    5: { x: 14, y: 84 }, // OPP tucked deep left out of passing
    6: { x: 52, y: 70 }, // OH2 center passer
    1: { x: 80, y: 68 }, // L right passer
  },
};

/**
 * Own Serve formations (stacking / ready to switch to home defense zones as soon as ball is contacted).
 * Zone 1 is server behind baseline (y = 107).
 */
export const SERVE_FORMATIONS: Record<RotationId, Record<Zone, Point>> = {
  // P1: 1=S(serves), 2=OH1, 3=MB1, 4=OPP, 5=OH2, 6=L -> Front switches OPP<->OH1, Back switches OH2<->L
  P1: {
    4: { x: 44, y: 14 }, // OPP shifts toward center-right to switch to 2
    3: { x: 54, y: 14 }, // MB1 stays middle (3)
    2: { x: 64, y: 14 }, // OH1 shifts toward center to switch to 4
    5: { x: 36, y: 62 }, // OH2 shifts right to switch to 6
    6: { x: 46, y: 62 }, // L shifts left to switch to 5
    1: { x: 82, y: 107 }, // S serves from right back -> runs to 1
  },
  // P6: 1=OH1(serves), 2=MB1, 3=OPP, 4=OH2, 5=L, 6=S -> Front switches OPP<->MB1, Back S->1, OH1->6
  P6: {
    4: { x: 24, y: 14 }, // OH2 already at 4!
    3: { x: 56, y: 14 }, // OPP shifts right toward 2
    2: { x: 66, y: 14 }, // MB1 shifts left toward 3
    5: { x: 24, y: 64 }, // L already at 5!
    6: { x: 70, y: 62 }, // S shifts right toward 1
    1: { x: 54, y: 107 }, // OH1 serves from center-right -> steps into 6
  },
  // P5: 1=MB1(serves), 2=OPP, 3=OH2, 4=MB2, 5=S, 6=OH1 -> Front switches MB2<->OH2, Back S->1, MB1->5
  P5: {
    4: { x: 34, y: 14 }, // MB2 shifts right toward 3
    3: { x: 44, y: 14 }, // OH2 shifts left toward 4
    2: { x: 78, y: 14 }, // OPP already at 2!
    5: { x: 46, y: 62 }, // S shifts right toward 1
    6: { x: 56, y: 64 }, // OH1 already near 6!
    1: { x: 30, y: 107 }, // MB1 serves from left-back -> runs to 5
  },
  // P4: 1=OPP(serves), 2=OH2, 3=MB2, 4=S, 5=OH1, 6=L -> Front S<->OH2, Back OH1<->L
  P4: {
    4: { x: 44, y: 14 }, // S shifts right toward 2
    3: { x: 54, y: 14 }, // MB2 stays middle (3)
    2: { x: 64, y: 14 }, // OH2 shifts left toward 4
    5: { x: 36, y: 62 }, // OH1 shifts right toward 6
    6: { x: 46, y: 62 }, // L shifts left toward 5
    1: { x: 82, y: 107 }, // OPP serves from right -> runs to 1
  },
  // P3: 1=OH2(serves), 2=MB2, 3=S, 4=OH1, 5=L, 6=OPP -> Front S<->MB2, Back OPP->1, OH2->6
  P3: {
    4: { x: 24, y: 14 }, // OH1 already at 4!
    3: { x: 56, y: 14 }, // S shifts right toward 2
    2: { x: 66, y: 14 }, // MB2 shifts left toward 3
    5: { x: 24, y: 64 }, // L already at 5!
    6: { x: 70, y: 62 }, // OPP shifts right toward 1
    1: { x: 54, y: 107 }, // OH2 serves from center-right -> steps into 6
  },
  // P2: 1=MB2(serves), 2=S, 3=OH1, 4=MB1, 5=OPP, 6=OH2 -> Front MB1<->OH1, Back OPP->1, MB2->5
  P2: {
    4: { x: 34, y: 14 }, // MB1 shifts right toward 3
    3: { x: 44, y: 14 }, // OH1 shifts left toward 4
    2: { x: 78, y: 14 }, // S already at 2!
    5: { x: 46, y: 62 }, // OPP shifts right toward 1
    6: { x: 56, y: 64 }, // OH2 already near 6!
    1: { x: 30, y: 107 }, // MB2 serves from left-back -> runs to 5
  },
};

/** Target defense positions after transition */
const HOME_DEFENSE_COORDS: Record<Zone, Point> = {
  4: { x: 20, y: 14 }, // Front-left blocker (OH)
  3: { x: 50, y: 14 }, // Middle blocker (MB)
  2: { x: 80, y: 14 }, // Front-right blocker (S / OPP)
  5: { x: 20, y: 68 }, // Left-back defender (L / MB)
  6: { x: 50, y: 78 }, // Middle-back defender (OH)
  1: { x: 80, y: 68 }, // Right-back defender (S / OPP)
};

/**
 * Computes the Attack / Transition positions (after first pass, setter is at 2–3 target,
 * hitters are at their approach spots, back row covers).
 */
function getAttackPositions(rotation: RotationId, useLibero: boolean): Record<Zone, Point> {
  const slots = getCourtSlots(rotation, useLibero, 'receive');
  const out = {} as Record<Zone, Point>;

  for (const slot of slots) {
    const { zone, activeRole } = slot;
    if (activeRole === 'S') {
      // Setter ALWAYS runs to the 2-3 setting target
      out[zone] = { x: 66, y: 12 };
    } else if (isFrontRowZone(zone)) {
      if (activeRole === 'MB1' || activeRole === 'MB2') {
        out[zone] = { x: 48, y: 26 }; // Quick middle approach
      } else if (activeRole === 'OH1' || activeRole === 'OH2') {
        // In P1, OH1 is in Zone 2 and attacks right side (or swaps); OPP is in Zone 4 attacking left
        if (rotation === 'P1') {
          out[zone] = { x: 86, y: 34 };
        } else {
          out[zone] = { x: 14, y: 34 }; // Standard left-side approach
        }
      } else {
        // OPP front row
        if (rotation === 'P1') {
          out[zone] = { x: 14, y: 34 }; // Attacks left side in P1 before switching
        } else {
          out[zone] = { x: 86, y: 34 }; // Standard right-side approach
        }
      }
    } else {
      // Back row: ready for pipe / right-back / coverage
      if (activeRole === 'OPP') {
        out[zone] = { x: 82, y: 48 }; // Right-back attack (D-ball)
      } else if (activeRole === 'OH1' || activeRole === 'OH2') {
        out[zone] = { x: 50, y: 54 }; // Pipe approach / coverage
      } else {
        out[zone] = { x: 24, y: 62 }; // Libero / back MB left coverage
      }
    }
  }

  return out;
}

/** Computes Home Defense positions mapped to each player's rotational zone */
function getDefensePositions(
  rotation: RotationId,
  useLibero: boolean,
  situation: 'receive' | 'serve',
): Record<Zone, Point> {
  const slots = getCourtSlots(rotation, useLibero, situation);
  const out = {} as Record<Zone, Point>;

  for (const slot of slots) {
    const homeZone = getHomeDefenseZone(slot.activeRole, slot.zone);
    out[slot.zone] = HOME_DEFENSE_COORDS[homeZone];
  }

  return out;
}

export function getFormationPositions(
  rotation: RotationId,
  phase: PhaseId,
  useLibero: boolean,
): Record<Zone, Point> {
  switch (phase) {
    case 'base':
      return { ...BASE_ZONE_POSITIONS };
    case 'receive':
      return { ...RECEIVE_FORMATIONS[rotation] };
    case 'attack':
      return getAttackPositions(rotation, useLibero);
    case 'defense':
      return getDefensePositions(rotation, useLibero, 'receive');
    case 'serve':
      return { ...SERVE_FORMATIONS[rotation] };
    case 'serve_defense':
      return getDefensePositions(rotation, useLibero, 'serve');
  }
}

/**
 * Generates a concise, player-friendly Hungarian tactical tip for a specific role & phase.
 */
export function getRolePhaseTip(
  rotation: RotationId,
  phase: PhaseId,
  role: RoleId,
  zone: Zone,
  playerName: string,
): string {
  const homeZone = getHomeDefenseZone(role, zone);
  const homeZoneLabel = formatZoneHu(homeZone);

  if (phase === 'base') {
    return `${playerName}: ${formatZoneWithArticleHu(zone)} zónából indulsz (${isFrontRowZone(zone) ? 'első sor' : 'hátsó sor'}). Nyitás pillanatáig tartsd be a szomszéd-szabályt!`;
  }

  if (phase === 'receive') {
    if (role === 'S') {
      if (zone === 2) {
        return `${playerName}: már a 2-es helyen állsz! Nyitás után csak 1 lépés a 2–3 közé feladni.`;
      }
      if (zone === 3) {
        return `${playerName}: elöl középen vagy – szinte már a feladóhelyen! Csak figyeld a bal és jobb szomszédodat.`;
      }
      if (zone === 4) {
        return `${playerName}: a hálónál vársz bal oldalon, és amint elütik a nyitást, sprintelj át a 2–3 közé feladni!`;
      }
      return `${playerName}: hátulról indulsz – bújj meg az előtted lévő játékos mögött, és a nyitás elütésekor fuss be a 2–3 közé feladni!`;
    }
    if (role === 'OPP') {
      if (isFrontRowZone(zone)) {
        return `${playerName}: nem fogadsz nyitást – húzódj ki a hálóhoz, hogy ne zavard a fogadókat, és készülj a támadásra!`;
      }
      return `${playerName}: nem fogadsz nyitást – húzódj hátra a fogadók mögé, majd készülj hátsó soros támadásra vagy fedezésre.`;
    }
    if (role === 'L') {
      return `${playerName}: a 3 fős nyitásfogadás egyik oszlopa vagy! Fogadás után az 5-ös a védekező helyed.`;
    }
    if (role === 'OH1' || role === 'OH2') {
      return `${playerName}: nyitásfogadó vagy! Vállald a saját sávodat, majd ${isFrontRowZone(zone) ? 'készülj szélső támadásra!' : 'lépj be fedezni vagy hátsó soros támadásra (pipe)!'}`;
    }
    // MB
    if (isFrontRowZone(zone)) {
      return `${playerName}: nem fogadsz (kivéve a rövid nyitást) – maradj a hálónál készen a gyors 3-as támadásra!`;
    }
    return `${playerName}: hátul vagy (liberó nélkül) – segítsd a 3 fős fogadást, majd védekezz az 5-ösön.`;
  }

  if (phase === 'attack') {
    if (role === 'S') {
      return `${playerName}: a 2–3-as zóna között adsz fel. Innen minden támadót (4-es, 3-as, 2-es és hátsó sor) elérsz!`;
    }
    if (isFrontRowZone(zone)) {
      if (role === 'MB1' || role === 'MB2') {
        return `${playerName}: középen (3-as) fuss be gyors támadásra, ezzel lekötöd az ellenfél centerét.`;
      }
      if (rotation === 'P1' && (role === 'OH1' || role === 'OH2')) {
        return `${playerName}: P1-ben először a jobb szélről (2-es) támadsz, és csak a labda átjutása után váltasz át a 4-esre!`;
      }
      if (rotation === 'P1' && role === 'OPP') {
        return `${playerName}: P1-ben először a bal szélről (4-es) támadsz, majd a labda átjutása után váltasz át a 2-esre!`;
      }
      return `${playerName}: támadásra indulsz a ${role === 'OPP' ? 'jobb szélről (2-es)' : 'bal szélről (4-es)'}!`;
    }
    return `${playerName}: biztosíts / fedezz a támadás mögött, és állj készen hátsó soros támadásra.`;
  }

  if (phase === 'serve') {
    if (zone === 1) {
      return `${playerName}: te nyitsz az 1-esből! Amint elütötted a labdát, fuss be a védekező helyedre (${homeZoneLabel}).`;
    }
    if (zone === homeZone) {
      return `${playerName}: már a védekező helyeden (${homeZoneLabel}) állsz – nem is kell váltanod nyitás után!`;
    }
    return `${playerName}: készülj a cserére – amint a nyitó elüti a labdát, válts át a védekező helyedre (${homeZoneLabel})!`;
  }

  // defense / serve_defense
  return `${playerName}: a védekező helyeden (${homeZoneLabel}) állsz (${isFrontRowZone(zone) ? 'blokk / első sor' : 'mezőnyvédekezés'}).`;
}
