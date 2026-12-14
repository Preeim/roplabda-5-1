import { describe, expect, it } from 'vitest';
import {
  formatZoneHu,
  formatZoneWithArticleHu,
  getCourtSlots,
  getHomeDefenseZone,
  getNextRotation,
  getPrevRotation,
} from '../rotationEngine';
import {
  BASE_ZONE_POSITIONS,
  RECEIVE_FORMATIONS,
  SERVE_FORMATIONS,
} from '../formations';
import { getLegalBoundsForZone, validateOverlaps } from '../overlapValidator';
import {
  evaluateExamTask,
  evaluateTeamExamTask,
  generateMasteryExam,
  generateTeamExam,
} from '../examGenerator';
import { ROTATION_ORDER } from '../types';

describe('5-1 Rotation Engine', () => {
  it('cycles through all 6 rotations clockwise and back', () => {
    let cur = ROTATION_ORDER[0];
    for (let i = 0; i < 6; i++) {
      const next = getNextRotation(cur);
      expect(getPrevRotation(next)).toBe(cur);
      cur = next;
    }
    expect(cur).toBe('P1');
  });

  it('replaces back-row MB with Libero in receive, and lets MB serve in Zone 1 on own serve', () => {
    const p1Receive = getCourtSlots('P1', true, 'receive');
    expect(p1Receive.find((s) => s.zone === 6)?.activeRole).toBe('L');

    const p5Receive = getCourtSlots('P5', true, 'receive');
    expect(p5Receive.find((s) => s.zone === 1)?.activeRole).toBe('L');
    const p5Serve = getCourtSlots('P5', true, 'serve');
    expect(p5Serve.find((s) => s.zone === 1)?.activeRole).toBe('MB1');

    const p1NoLibero = getCourtSlots('P1', false, 'receive');
    expect(p1NoLibero.some((s) => s.activeRole === 'L')).toBe(false);
    expect(p1NoLibero.find((s) => s.zone === 6)?.activeRole).toBe('MB2');
  });

  it('maps every player to a unique home defense zone in every rotation', () => {
    for (const rot of ROTATION_ORDER) {
      const slots = getCourtSlots(rot, true, 'receive');
      const homeZones = slots.map((s) => getHomeDefenseZone(s.activeRole, s.zone));
      expect(new Set(homeZones).size).toBe(6);
    }
  });

  it('formats all 6 Hungarian zone numbers with accurate suffixes and articles', () => {
    expect(formatZoneHu(1)).toBe('1-es');
    expect(formatZoneHu(2)).toBe('2-es');
    expect(formatZoneHu(3)).toBe('3-as');
    expect(formatZoneHu(4)).toBe('4-es');
    expect(formatZoneHu(5)).toBe('5-ös');
    expect(formatZoneHu(6)).toBe('6-os');
    expect(formatZoneWithArticleHu(1)).toBe('az 1-es');
    expect(formatZoneWithArticleHu(3)).toBe('a 3-as');
    expect(formatZoneWithArticleHu(5)).toBe('az 5-ös');
    expect(formatZoneWithArticleHu(6)).toBe('a 6-os');
  });
});

describe('Canonical Formations & Overlap Validator', () => {
  it('has ZERO overlap faults in BASE_ZONE_POSITIONS', () => {
    expect(validateOverlaps(BASE_ZONE_POSITIONS, 'receive')).toEqual([]);
  });

  it('has ZERO overlap faults in all 6 RECEIVE_FORMATIONS', () => {
    for (const rot of ROTATION_ORDER) {
      const violations = validateOverlaps(RECEIVE_FORMATIONS[rot], 'receive');
      expect(violations, `Overlap fault in ${rot} receive`).toEqual([]);
    }
  });

  it('allows serving team players to stand directly in defense/mezőny positions with ZERO overlap faults (FIVB 2025)', () => {
    for (const rot of ROTATION_ORDER) {
      const violations = validateOverlaps(SERVE_FORMATIONS[rot], 'serve');
      expect(violations, `Unexpected overlap fault in ${rot} serve`).toEqual([]);
    }
    // In P1 serve, OPP (zone 4) stands at x=80 (right front) and OH1 (zone 2) stands at x=20 (left front) -> legal on serve!
    expect(SERVE_FORMATIONS.P1[4].x).toBe(80);
    expect(SERVE_FORMATIONS.P1[2].x).toBe(20);
    expect(validateOverlaps(SERVE_FORMATIONS.P1, 'serve')).toEqual([]);
  });

  it('detects front-back and left-right overlap faults accurately', () => {
    const broken = {
      ...RECEIVE_FORMATIONS.P1,
      1: { x: 86, y: 40 },
    };
    const violations = validateOverlaps(broken, 'receive');
    expect(violations.length).toBe(1);
    expect(violations[0].fromZone).toBe(2);
    expect(violations[0].toZone).toBe(1);
    expect(violations[0].axis).toBe('y');
  });

  it('computes valid legal bounding box for a player', () => {
    const bounds = getLegalBoundsForZone(1, RECEIVE_FORMATIONS.P1, 'receive');
    expect(bounds.minY).toBeGreaterThan(RECEIVE_FORMATIONS.P1[2].y);
    expect(bounds.minX).toBeGreaterThan(RECEIVE_FORMATIONS.P1[6].x);
  });
});

describe('100% Mastery Exam Generator & Evaluator', () => {
  it('generates sequential Nyitásfogadás + Nyitás tasks (12) for a full-court role (S)', () => {
    const tasks = generateMasteryExam('S', true, 'both');
    expect(tasks.length).toBe(12);
    expect(tasks.slice(0, 6).map((t) => t.rotation)).toEqual(ROTATION_ORDER);
    expect(tasks.slice(6, 12).map((t) => t.rotation)).toEqual(ROTATION_ORDER);
    for (const t of tasks) {
      const res = evaluateExamTask(t, t.targetPoint, true, (r) => r);
      expect(res.passed, `Canonical point failed for ${t.id}: ${res.feedbackHu}`).toBe(true);
    }
  });

  it('generates only on-court tasks for Libero (L) in 7-player mode (6 receive + 4 serve = 10)', () => {
    const tasks = generateMasteryExam('L', true, 'both');
    expect(tasks.length).toBe(10);
    for (const t of tasks) {
      const res = evaluateExamTask(t, t.targetPoint, true, (r) => r);
      expect(res.passed, `Canonical point failed for ${t.id}`).toBe(true);
    }
  });

  it('fails an exam task when placed in an overlap fault position', () => {
    const tasks = generateMasteryExam('S', true, 'receive');
    const p1Receive = tasks.find((t) => t.rotation === 'P1' && t.phase === 'receive')!;
    const res = evaluateExamTask(p1Receive, { x: 86, y: 20 }, true, (r) => r);
    expect(res.passed).toBe(false);
    expect(res.overlapOk).toBe(false);
  });

  it('generates and grades sequential full-team (all 6 players) exam tasks accurately', () => {
    const tasks = generateTeamExam(true, 'both');
    expect(tasks.length).toBe(12);
    expect(tasks.slice(0, 6).map((t) => t.rotation)).toEqual(ROTATION_ORDER);
    for (const t of tasks) {
      const ok = evaluateTeamExamTask(t, t.targetPositions, true, (r) => r);
      expect(ok.passed, `Canonical team positions failed for ${t.id}`).toBe(true);
      expect(ok.correctZones.length).toBe(6);
    }

    const p1Receive = tasks.find((t) => t.rotation === 'P1' && t.phase === 'receive')!;
    const broken = {
      ...p1Receive.targetPositions,
      4: { x: 50, y: 80 },
    };
    const failRes = evaluateTeamExamTask(p1Receive, broken, true, (r) => r);
    expect(failRes.passed).toBe(false);
    expect(failRes.overlapOk).toBe(false);
    expect(failRes.wrongZones).toContain(4);
  });
});
