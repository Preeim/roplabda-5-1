import {
  OverlapViolation,
  PhaseId,
  Point,
  RoleId,
  ROLE_META,
  RotationId,
  ROTATION_ORDER,
  Situation,
  Zone,
} from './types';
import { ALL_ZONES, getCourtSlots, getZoneForRole } from './rotationEngine';
import { BASE_ZONE_POSITIONS, getFormationPositions, getRolePhaseTip } from './formations';
import { validateOverlaps } from './overlapValidator';

export type ExamPhase = 'receive' | 'serve';
export type ExamPreset = 'receive' | 'serve' | 'both';

export interface ExamTask {
  id: string;
  role: RoleId;
  rotation: RotationId;
  situation: Situation;
  phase: ExamPhase;
  zone: Zone;
  phaseLabelHu: string;
  instructionHu: string;
  targetPoint: Point;
  canonicalPositions: Record<Zone, Point>;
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
    labelHu: 'Nyitásfogadás',
    shortHu: 'Nyitásfogadás',
    situation: 'receive',
    checkOverlap: true,
  },
  serve: {
    labelHu: 'Nyitás',
    shortHu: 'Nyitás',
    situation: 'serve',
    checkOverlap: false,
  },
};

function phasesForPreset(preset: ExamPreset): ExamPhase[] {
  if (preset === 'receive') return ['receive'];
  if (preset === 'serve') return ['serve'];
  return ['receive', 'serve'];
}

/**
 * Generates a sequential (P1 -> P6 -> P5 -> P4 -> P3 -> P2) exam for a single role
 * covering Nyitásfogadás and/or Nyitás.
 */
export function generateMasteryExam(
  role: RoleId,
  useLibero: boolean,
  preset: ExamPreset = 'both',
): ExamTask[] {
  const phases = phasesForPreset(preset);
  const tasks: ExamTask[] = [];

  for (const phase of phases) {
    const meta = EXAM_PHASE_META[phase];
    for (const rotation of ROTATION_ORDER) {
      const zone = getZoneForRole(rotation, role, useLibero, meta.situation);
      if (zone === null) continue;

      const canonicalPositions = getFormationPositions(
        rotation,
        phase as PhaseId,
        useLibero,
      );

      const instructionHu =
        phase === 'receive'
          ? 'Az ellenfél nyit. Állj a szabályos nyitásfogadási helyedre!'
          : zone === 1
          ? 'Te nyitsz az 1-esből! Állj ki a nyitózónába az alapvonal mögé.'
          : 'Mi nyitunk! Saját nyitásnál nincs álláshiba – állj be egyből a védekező (mezőny / blokk) helyedre!';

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

  return tasks;
}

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

// ============================================================================
// FULL-TEAM EXAM ("Mind a 6 játékost a jó helyre!")
// ============================================================================

export interface TeamExamTask {
  id: string;
  rotation: RotationId;
  situation: Situation;
  phase: ExamPhase;
  phaseLabelHu: string;
  instructionHu: string;
  startPositions: Record<Zone, Point>;
  targetPositions: Record<Zone, Point>;
  checkOverlap: boolean;
}

export interface TeamExamEvaluation {
  passed: boolean;
  overlapOk: boolean;
  violations: OverlapViolation[];
  correctZones: Zone[];
  wrongZones: Zone[];
  feedbackHu: string;
}

/**
 * Generates a sequential (P1 -> P6 -> P5 -> P4 -> P3 -> P2) full-team exam
 * where all 6 players must be placed for Nyitásfogadás and/or Nyitás.
 */
export function generateTeamExam(
  useLibero: boolean,
  preset: ExamPreset = 'both',
): TeamExamTask[] {
  const phases = phasesForPreset(preset);
  const tasks: TeamExamTask[] = [];

  for (const phase of phases) {
    const meta = EXAM_PHASE_META[phase];
    for (const rotation of ROTATION_ORDER) {
      const targetPositions = getFormationPositions(
        rotation,
        phase as PhaseId,
        useLibero,
      );

      const instructionHu =
        phase === 'receive'
          ? 'Állítsd be mind a 6 játékost a 3 fős nyitásfogadási felállásba (0 álláshiba)!'
          : 'Mi nyitunk! Húzd ki az 1-es nyitót az alapvonal mögé, a többi 5 játékost pedig egyből a védekező (mezőny / blokk) helyére!';

      tasks.push({
        id: `team-${rotation}-${phase}`,
        rotation,
        situation: meta.situation,
        phase,
        phaseLabelHu: meta.labelHu,
        instructionHu,
        startPositions: {
          1: { ...BASE_ZONE_POSITIONS[1] },
          2: { ...BASE_ZONE_POSITIONS[2] },
          3: { ...BASE_ZONE_POSITIONS[3] },
          4: { ...BASE_ZONE_POSITIONS[4] },
          5: { ...BASE_ZONE_POSITIONS[5] },
          6: { ...BASE_ZONE_POSITIONS[6] },
        },
        targetPositions,
        checkOverlap: meta.checkOverlap,
      });
    }
  }

  return tasks;
}

export function evaluateTeamExamTask(
  task: TeamExamTask,
  userPositions: Record<Zone, Point>,
  useLibero: boolean,
  getPlayerName: (role: RoleId) => string,
): TeamExamEvaluation {
  const slots = getCourtSlots(task.rotation, useLibero, task.situation);
  const zoneLabels: Partial<Record<Zone, string>> = {};
  for (const s of slots) {
    zoneLabels[s.zone] = `${getPlayerName(s.activeRole)} (${ROLE_META[s.activeRole].shortHu})`;
  }

  const violations = task.checkOverlap
    ? validateOverlaps(userPositions, task.situation, zoneLabels)
    : [];
  const overlapOk = violations.length === 0;

  const correctZones: Zone[] = [];
  const wrongZones: Zone[] = [];

  for (const zone of ALL_ZONES) {
    const u = userPositions[zone];
    const t = task.targetPositions[zone];
    const isServingZone1 = task.phase === 'serve' && zone === 1;
    const dist = Math.hypot(u.x - t.x, u.y - t.y);
    const zoneInViolation = violations.some(
      (v) => v.fromZone === zone || v.toZone === zone,
    );
    const tacticalOk = isServingZone1 ? u.y >= 99 : dist <= 23;

    if (tacticalOk && !zoneInViolation) {
      correctZones.push(zone);
    } else {
      wrongZones.push(zone);
    }
  }

  const passed = overlapOk && wrongZones.length === 0;

  let feedbackHu = '';
  if (passed) {
    feedbackHu = 'Tökéletes! Mind a 6 játékos szabályosan és a jó helyen áll!';
  } else if (!overlapOk) {
    feedbackHu = `Álláshiba! ${violations[0].message} (${correctZones.length}/6 játékos jó helyen)`;
  } else {
    const wrongNames = wrongZones.map((z) => zoneLabels[z] ?? `Z${z}`).join(', ');
    feedbackHu = `${correctZones.length}/6 játékos jó helyen. Még pontatlan: ${wrongNames}.`;
  }

  return {
    passed,
    overlapOk,
    violations,
    correctZones,
    wrongZones,
    feedbackHu,
  };
}
