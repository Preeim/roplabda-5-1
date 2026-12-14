import {
  PhaseId,
  Point,
  RoleId,
  ROLE_META,
  RotationId,
  ROTATION_ORDER,
  Situation,
  Zone,
} from './types';
import { getCourtSlots, getZoneForRole } from './rotationEngine';
import { getFormationPositions, getRolePhaseTip } from './formations';
import { validateOverlaps } from './overlapValidator';

export type ExamPhase = 'receive' | 'attack' | 'serve' | 'defense';

export interface ExamTask {
  id: string;
  role: RoleId;
  rotation: RotationId;
  situation: Situation;
  phase: ExamPhase;
  zone: Zone;
  phaseLabelHu: string;
  instructionHu: string;
  /** Canonical target point for the user's role */
  targetPoint: Point;
  /** All 6 canonical positions (teammates stay at these positions) */
  canonicalPositions: Record<Zone, Point>;
  /** Whether FIVB overlap validation applies to this phase */
  checkOverlap: boolean;
}

export interface ExamEvaluation {
  passed: boolean;
  overlapOk: boolean;
  tacticalOk: boolean;
  distance: number;
  feedbackHu: string;
  tipHu: string;
}

export const EXAM_PHASE_META: Record<
  ExamPhase,
  { labelHu: string; shortHu: string; situation: Situation; checkOverlap: boolean }
> = {
  receive: {
    labelHu: 'Nyitásfogadás (nyitás pillanata)',
    shortHu: 'Fogadás',
    situation: 'receive',
    checkOverlap: true,
  },
  attack: {
    labelHu: 'Feladás / Támadás (bemozgás)',
    shortHu: 'Támadás',
    situation: 'receive',
    checkOverlap: false,
  },
  serve: {
    labelHu: 'Saját nyitás (váltásra készen)',
    shortHu: 'Nyitás',
    situation: 'serve',
    checkOverlap: true,
  },
  defense: {
    labelHu: 'Védekezés (otthoni hely)',
    shortHu: 'Védekezés',
    situation: 'receive',
    checkOverlap: false,
  },
};

const ALL_EXAM_PHASES: ExamPhase[] = ['receive', 'attack', 'serve', 'defense'];
const CORE_EXAM_PHASES: ExamPhase[] = ['receive', 'defense'];

export type ExamScope = 'full' | 'core';

/**
 * Generates a deterministic, complete exam covering EVERY rotation where `role` is on court
 * across either all 4 match phases ('full') or the 2 core phases ('core': receive + defense).
 * Passing 100% in 'full' mode mathematically proves the player knows every match position for their role.
 */
export function generateMasteryExam(
  role: RoleId,
  useLibero: boolean,
  scope: ExamScope = 'full',
  shuffle = true,
): ExamTask[] {
  const phases = scope === 'full' ? ALL_EXAM_PHASES : CORE_EXAM_PHASES;
  const tasks: ExamTask[] = [];

  for (const rotation of ROTATION_ORDER) {
    for (const phase of phases) {
      const meta = EXAM_PHASE_META[phase];
      const zone = getZoneForRole(rotation, role, useLibero, meta.situation);
      if (zone === null) continue; // Role is on bench in this rotation/situation (e.g. MB subbed by Libero)

      const canonicalPositions = getFormationPositions(
        rotation,
        phase as PhaseId,
        useLibero,
      );

      let instructionHu = '';
      if (phase === 'receive') {
        instructionHu = `Az ellenfél nyit. Állj a szabályos és jó nyitásfogadási helyedre!`;
      } else if (phase === 'attack') {
        instructionHu = `Megvan a fogadás! Hova mozogsz be feladáshoz / támadáshoz?`;
      } else if (phase === 'serve') {
        instructionHu =
          zone === 1
            ? `Te nyitsz az 1-esből! Állj ki a nyitózónába az alapvonal mögé.`
            : `Mi nyitunk! Állj a váltásra kész, álláshiba-mentes helyedre.`;
      } else {
        instructionHu = `Átment a labda! Fuss az otthoni védekező helyedre.`;
      }

      tasks.push({
        id: `${role}-${rotation}-${phase}`,
        role,
        rotation,
        situation: meta.situation,
        phase,
        zone,
        phaseLabelHu: meta.labelHu,
        instructionHu,
        targetPoint: canonicalPositions[zone],
        canonicalPositions,
        checkOverlap: meta.checkOverlap,
      });
    }
  }

  if (!shuffle) return tasks;
  // Fisher-Yates shuffle so the player can't rely on sequential rotation order
  const arr = [...tasks];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Evaluates the user's placed position for an ExamTask.
 * Pre-contact phases require 0 FIVB overlap faults AND tactical proximity.
 */
export function evaluateExamTask(
  task: ExamTask,
  userPoint: Point,
  useLibero: boolean,
  getPlayerName: (role: RoleId) => string,
): ExamEvaluation {
  const mergedPositions: Record<Zone, Point> = {
    ...task.canonicalPositions,
    [task.zone]: userPoint,
  };

  const slots = getCourtSlots(task.rotation, useLibero, task.situation);
  const zoneLabels: Partial<Record<Zone, string>> = {};
  for (const s of slots) {
    zoneLabels[s.zone] = `${getPlayerName(s.activeRole)} (${ROLE_META[s.activeRole].shortHu})`;
  }

  const violations = task.checkOverlap
    ? validateOverlaps(mergedPositions, task.situation, zoneLabels)
    : [];
  const overlapOk = violations.length === 0;

  // Server in Zone 1 on own serve just needs to be behind the baseline (y >= 100)
  const isServingZone1 = task.phase === 'serve' && task.zone === 1;
  const dist = Math.hypot(
    userPoint.x - task.targetPoint.x,
    userPoint.y - task.targetPoint.y,
  );
  const tacticalOk = isServingZone1 ? userPoint.y >= 99 : dist <= 21;

  const tipHu = getRolePhaseTip(
    task.rotation,
    task.phase as PhaseId,
    task.role,
    task.zone,
    getPlayerName(task.role),
  );

  if (overlapOk && tacticalOk) {
    return {
      passed: true,
      overlapOk: true,
      tacticalOk: true,
      distance: Math.round(dist),
      feedbackHu: 'Helyes! Pontosan itt kell állnod.',
      tipHu,
    };
  }

  if (!overlapOk) {
    return {
      passed: false,
      overlapOk: false,
      tacticalOk,
      distance: Math.round(dist),
      feedbackHu: `Álláshiba! ${violations[0].message}`,
      tipHu,
    };
  }

  return {
    passed: false,
    overlapOk: true,
    tacticalOk: false,
    distance: Math.round(dist),
    feedbackHu: isServingZone1
      ? 'Nyitásnál az alapvonal mögött (a nyitózónában) kell állnod!'
      : 'Szabályos, de nem az ideális taktikai helyen állsz. Nézd meg a zöld CÉL kört!',
    tipHu,
  };
}
