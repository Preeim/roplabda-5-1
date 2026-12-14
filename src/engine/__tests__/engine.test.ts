import { describe, expect, it } from 'vitest';
import {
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
import { evaluateExamTask, generateMasteryExam } from '../examGenerator';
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

  it('has ZERO overlap faults in all 6 SERVE_FORMATIONS', () => {
    for (const rot of ROTATION_ORDER) {
      const violations = validateOverlaps(SERVE_FORMATIONS[rot], 'serve');
      expect(violations, `Overlap fault in ${rot} serve`).toEqual([]);
    }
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
  it('generates all 24 tasks for a full-court role (S) across 6 rotations × 4 phases', () => {
    const tasks = generateMasteryExam('S', true, 'full', false);
    expect(tasks.length).toBe(24);
    // Every canonical target point must pass its own evaluation cleanly!
    for (const t of tasks) {
      const res = evaluateExamTask(t, t.targetPoint, true, (r) => r);
      expect(res.passed, `Canonical point failed for ${t.id}: ${res.feedbackHu}`).toBe(true);
    }
  });

  it('generates only on-court tasks for Libero (L) in 7-player mode', () => {
    const tasks = generateMasteryExam('L', true, 'full', false);
    // Libero is in 6 receive rotations? Wait: in 5-1, MB1 is back row in 3 rotations and MB2 is back row in the other 3 -> L is in ALL 6 receive/attack/defense rotations (18) + 4 serve rotations (excludes P5 & P2 where MB serves) = 22!
    expect(tasks.length).toBe(22);
    for (const t of tasks) {
      const res = evaluateExamTask(t, t.targetPoint, true, (r) => r);
      expect(res.passed, `Canonical point failed for ${t.id}`).toBe(true);
    }
  });

  it('fails an exam task when placed in an overlap fault position', () => {
    const tasks = generateMasteryExam('S', true, 'full', false);
    const p1Receive = tasks.find((t) => t.rotation === 'P1' && t.phase === 'receive')!;
    // Put Setter in front of Zone 2 (OH1) -> guaranteed overlap fault
    const res = evaluateExamTask(p1Receive, { x: 86, y: 20 }, true, (r) => r);
    expect(res.passed).toBe(false);
    expect(res.overlapOk).toBe(false);
  });
});
