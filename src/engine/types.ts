export type RoleId = 'S' | 'OPP' | 'OH1' | 'OH2' | 'MB1' | 'MB2' | 'L';

/** Base position categories for player preferences ("beszívezett posztok") */
export type PositionCategory = 'S' | 'OPP' | 'OH' | 'MB' | 'L';

export type Zone = 1 | 2 | 3 | 4 | 5 | 6;

/** Match rotation order (clockwise): P1 -> P6 -> P5 -> P4 -> P3 -> P2 */
export type RotationId = 'P1' | 'P6' | 'P5' | 'P4' | 'P3' | 'P2';

export type Situation = 'receive' | 'serve';

export type PhaseId =
  | 'base'
  | 'receive'
  | 'attack'
  | 'defense'
  | 'serve'
  | 'serve_defense';

export interface Point {
  /** 0 (left sideline) to 100 (right sideline) */
  x: number;
  /** 0 (net) to 100 (baseline); > 100 is behind baseline (serving zone) */
  y: number;
}

export interface PlayerProfile {
  id: string;
  name: string;
  preferredPositions: PositionCategory[];
}

export type Lineup = Record<RoleId, string>; // RoleId -> PlayerProfile.id

export interface CourtSlot {
  zone: Zone;
  /** Underlying rotational role (S, OPP, OH1, OH2, MB1, MB2) */
  baseRole: Exclude<RoleId, 'L'>;
  /** Displayed role on court (may be 'L' when Libero replaces back-row MB) */
  activeRole: RoleId;
  isLiberoSub: boolean;
}

export interface OverlapViolation {
  fromZone: Zone;
  toZone: Zone;
  axis: 'x' | 'y';
  message: string;
}

export interface LegalBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export const ROLE_META: Record<
  RoleId,
  {
    shortHu: string;
    nameHu: string;
    category: PositionCategory;
    colorHex: string;
    ringHex: string;
    badgeBg: string;
    descriptionHu: string;
  }
> = {
  S: {
    shortHu: 'F',
    nameHu: 'Feladó',
    category: 'S',
    colorHex: '#f59e0b', // amber-500
    ringHex: '#fef3c7',
    badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
    descriptionHu: 'A csapat irányítója. Mindig a 2–3-as zóna közé fut feladni, védekezésben 1-esen vagy 2-esen van.',
  },
  OPP: {
    shortHu: 'Á',
    nameHu: 'Átló',
    category: 'OPP',
    colorHex: '#a855f7', // purple-500
    ringHex: '#f3e8ff',
    badgeBg: 'bg-purple-500/20 text-purple-300 border-purple-400/40',
    descriptionHu: 'A Feladó átlós párja. Nem fogad nyitást; jobb szélről (2-es) és hátsó sorból (1-es) támad.',
  },
  OH1: {
    shortHu: 'Sz1',
    nameHu: 'Szélső 1',
    category: 'OH',
    colorHex: '#3b82f6', // blue-500
    ringHex: '#dbeafe',
    badgeBg: 'bg-blue-500/20 text-blue-300 border-blue-400/40',
    descriptionHu: 'A Feladóhoz közeli szélső. Nyitásfogadó, elöl a 4-esen, hátul a 6-oson játszik.',
  },
  OH2: {
    shortHu: 'Sz2',
    nameHu: 'Szélső 2',
    category: 'OH',
    colorHex: '#0ea5e9', // sky-500
    ringHex: '#e0f2fe',
    badgeBg: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
    descriptionHu: 'A Szélső 1 átlós párja. Nyitásfogadó, elöl a 4-esen, hátul a 6-oson játszik.',
  },
  MB1: {
    shortHu: 'C1',
    nameHu: 'Center 1',
    category: 'MB',
    colorHex: '#10b981', // emerald-500
    ringHex: '#d1fae5',
    badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
    descriptionHu: 'Középső blokkoló és gyors támadó (3-as). Hátsó sorban általában a Liberó cseréli.',
  },
  MB2: {
    shortHu: 'C2',
    nameHu: 'Center 2',
    category: 'MB',
    colorHex: '#14b8a6', // teal-500
    ringHex: '#ccfbf1',
    badgeBg: 'bg-teal-500/20 text-teal-300 border-teal-400/40',
    descriptionHu: 'A Center 1 átlós párja (3-as). Hátsó sorban általában a Liberó cseréli.',
  },
  L: {
    shortHu: 'L',
    nameHu: 'Liberó',
    category: 'L',
    colorHex: '#f43f5e', // rose-500 (high contrast jersey)
    ringHex: '#ffe4e6',
    badgeBg: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
    descriptionHu: 'Hátsó soros védő- és fogadóspecialista. A hátsó Centert cseréli, védekezésben 5-ösön áll.',
  },
};

export const POSITION_CATEGORY_META: Record<
  PositionCategory,
  { shortHu: string; nameHu: string; colorClass: string }
> = {
  S: { shortHu: 'F', nameHu: 'Feladó', colorClass: 'bg-amber-500/20 text-amber-300 border-amber-400/40' },
  OH: { shortHu: 'Sz', nameHu: 'Szélső', colorClass: 'bg-blue-500/20 text-blue-300 border-blue-400/40' },
  MB: { shortHu: 'C', nameHu: 'Center', colorClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40' },
  L: { shortHu: 'L', nameHu: 'Liberó', colorClass: 'bg-rose-500/20 text-rose-300 border-rose-400/40' },
  OPP: { shortHu: 'Á', nameHu: 'Átló', colorClass: 'bg-purple-500/20 text-purple-300 border-purple-400/40' },
};

export const ROTATION_ORDER: RotationId[] = ['P1', 'P6', 'P5', 'P4', 'P3', 'P2'];

export const ROTATION_META: Record<
  RotationId,
  {
    labelHu: string;
    shortHu: string;
    setterZone: Zone;
    frontAttackersCount: 2 | 3;
    summaryHu: string;
  }
> = {
  P1: {
    labelHu: 'P1 – Feladó 1-esen',
    shortHu: 'P1',
    setterZone: 1,
    frontAttackersCount: 3,
    summaryHu: 'Feladó hátul jobb oldalon (1-es), 3 támadó elöl! Fogadásnál a Feladó a Szélső 1 mögé bújik.',
  },
  P6: {
    labelHu: 'P6 – Feladó 6-oson',
    shortHu: 'P6',
    setterZone: 6,
    frontAttackersCount: 3,
    summaryHu: 'Feladó középen hátul (6-os), 3 támadó elöl! Fogadásnál a Feladó felnyomul az Átló mögé.',
  },
  P5: {
    labelHu: 'P5 – Feladó 5-ösön',
    shortHu: 'P5',
    setterZone: 5,
    frontAttackersCount: 3,
    summaryHu: 'Feladó bal hátul (5-ös), 3 támadó elöl! Fogadásnál a Feladó a bal első Center mögül sprintel be.',
  },
  P4: {
    labelHu: 'P4 – Feladó 4-esen',
    shortHu: 'P4',
    setterZone: 4,
    frontAttackersCount: 2,
    summaryHu: 'Feladó bal elöl (4-es), 2 támadó elöl. Fogadásnál a hálónál vár, majd átsprintel a 2–3 közé.',
  },
  P3: {
    labelHu: 'P3 – Feladó 3-ason',
    shortHu: 'P3',
    setterZone: 3,
    frontAttackersCount: 2,
    summaryHu: 'Feladó középen elöl (3-as), 2 támadó elöl. Szinte már a helyén van a feladáshoz!',
  },
  P2: {
    labelHu: 'P2 – Feladó 2-esen',
    shortHu: 'P2',
    setterZone: 2,
    frontAttackersCount: 2,
    summaryHu: 'Feladó jobb elöl (2-es), 2 támadó elöl. A legkényelmesebb állás a Feladónak – már otthon van!',
  },
};

export const RECEIVE_PHASES: { id: PhaseId; labelHu: string; shortHu: string }[] = [
  { id: 'base', labelHu: '1. Alapállás (Zónák)', shortHu: 'Alap' },
  { id: 'receive', labelHu: '2. Nyitásfogadás', shortHu: 'Fogadás' },
  { id: 'attack', labelHu: '3. Feladás és Támadás', shortHu: 'Támadás' },
  { id: 'defense', labelHu: '4. Védekezés (Otthon)', shortHu: 'Védekezés' },
];

export const SERVE_PHASES: { id: PhaseId; labelHu: string; shortHu: string }[] = [
  { id: 'base', labelHu: '1. Alapállás (Zónák)', shortHu: 'Alap' },
  { id: 'serve', labelHu: '2. Saját nyitás (Váltásra kész)', shortHu: 'Nyitás' },
  { id: 'serve_defense', labelHu: '3. Bemozgás védekezésbe', shortHu: 'Védekezés' },
];
