import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Play,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  Point,
  RoleId,
  ROLE_META,
  ROTATION_ORDER,
  Zone,
} from '../engine/types';
import { getCourtSlots } from '../engine/rotationEngine';
import { getLegalBoundsForZone, validateOverlaps } from '../engine/overlapValidator';
import {
  evaluateExamTask,
  EXAM_PHASE_META,
  ExamEvaluation,
  ExamPhase,
  ExamTask,
  generateMasteryExam,
} from '../engine/examGenerator';
import { useAppState } from '../context/AppStateContext';
import { CourtSVG } from './CourtSVG';

const ALL_ROLES: RoleId[] = ['S', 'OPP', 'OH1', 'OH2', 'MB1', 'MB2', 'L'];
const MATRIX_PHASES: ExamPhase[] = ['receive', 'attack', 'serve', 'defense'];

type ExamStage = 'setup' | 'running' | 'summary';

interface TaskRecord {
  task: ExamTask;
  passed: boolean;
}

export const ExamView: React.FC = () => {
  const {
    useLibero,
    focusedRole,
    setFocusedRole,
    getPlayerNameForRole,
    progress,
    markExamPassed,
  } = useAppState();

  const activeRole: RoleId = focusedRole ?? 'S';
  const [stage, setStage] = useState<ExamStage>('setup');
  const [withHints, setWithHints] = useState<boolean>(false);
  const [isRetryRun, setIsRetryRun] = useState<boolean>(false);

  const [tasks, setTasks] = useState<ExamTask[]>([]);
  const [index, setIndex] = useState<number>(0);
  const [userPos, setUserPos] = useState<Point>({ x: 50, y: 50 });
  const [evaluation, setEvaluation] = useState<ExamEvaluation | null>(null);
  const [records, setRecords] = useState<TaskRecord[]>([]);

  const currentTask = tasks[index] ?? null;

  const startExam = (customTasks?: ExamTask[], retryMode = false) => {
    const generated =
      customTasks ?? generateMasteryExam(activeRole, useLibero, 'full', true);
    setTasks(generated);
    setIndex(0);
    setUserPos({ x: 50, y: 50 });
    setEvaluation(null);
    setRecords([]);
    setIsRetryRun(retryMode);
    setStage('running');
  };

  const slots = useMemo(() => {
    if (!currentTask) return [];
    return getCourtSlots(currentTask.rotation, useLibero, currentTask.situation);
  }, [currentTask, useLibero]);

  const livePositions = useMemo(() => {
    if (!currentTask) return null;
    return {
      ...currentTask.canonicalPositions,
      [currentTask.zone]: userPos,
    };
  }, [currentTask, userPos]);

  const liveViolations = useMemo(() => {
    if (!currentTask || !livePositions || !currentTask.checkOverlap) return [];
    const labels: Partial<Record<Zone, string>> = {};
    for (const s of slots) {
      labels[s.zone] = `${getPlayerNameForRole(s.activeRole)} (${ROLE_META[s.activeRole].shortHu})`;
    }
    return validateOverlaps(livePositions, currentTask.situation, labels);
  }, [currentTask, livePositions, slots, getPlayerNameForRole]);

  const legalBounds = useMemo(() => {
    if (!currentTask || !livePositions || !withHints || !currentTask.checkOverlap) {
      return null;
    }
    return getLegalBoundsForZone(
      currentTask.zone,
      livePositions,
      currentTask.situation,
    );
  }, [currentTask, livePositions, withHints]);

  const handleCheck = () => {
    if (!currentTask || evaluation) return;
    const res = evaluateExamTask(
      currentTask,
      userPos,
      useLibero,
      getPlayerNameForRole,
    );
    setEvaluation(res);
    setRecords((prev) => [...prev, { task: currentTask, passed: res.passed }]);
  };

  const handleNext = () => {
    if (index + 1 >= tasks.length) {
      const allPassed = records.every((r) => r.passed);
      if (allPassed && !withHints && !isRetryRun && tasks.length > 0) {
        markExamPassed(activeRole);
      }
      setStage('summary');
    } else {
      setIndex((i) => i + 1);
      setUserPos({ x: 50, y: 50 });
      setEvaluation(null);
    }
  };

  const displayedRoles = useLibero ? ALL_ROLES : ALL_ROLES.filter((r) => r !== 'L');
  const previewCount = useMemo(
    () => generateMasteryExam(activeRole, useLibero, 'full', false).length,
    [activeRole, useLibero],
  );

  // --- STAGE 1: SETUP ---
  if (stage === 'setup') {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5" />
              100%-os Garancia Vizsga
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Meccsvizsga – Biztosan tudod, hol állsz?
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Ez a teszt <strong>összekevert sorrendben, segítség nélkül</strong> végigkérdezi a posztod{' '}
              <strong>minden egyes forgását és fázisát</strong> (Nyitásfogadás, Támadás, Saját nyitás, Védekezés). Ha ezt <strong>100%-ra</strong> megcsinálod, meccsen sem fogsz eltévedni.
            </p>
          </div>

          {/* Role selection */}
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              1. Válaszd ki a neved / posztod
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {displayedRoles.map((role) => {
                const meta = ROLE_META[role];
                const active = role === activeRole;
                const passed = Boolean(progress.examPassed[role]);
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setFocusedRole(role)}
                    className={`flex items-center justify-between gap-2 p-3 rounded-xl border text-left transition cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black text-white shrink-0"
                        style={{ backgroundColor: meta.colorHex }}
                      >
                        {meta.shortHu}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">
                          {getPlayerNameForRole(role)}
                        </div>
                        <div
                          className={`text-[11px] truncate ${
                            active ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {meta.nameHu}
                        </div>
                      </div>
                    </div>
                    {passed && (
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-emerald-400' : 'text-emerald-600'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mode toggle */}
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              2. Mód
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setWithHints(false)}
                className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                  !withHints
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="text-sm font-bold">Éles 100% Vizsga (vakon)</div>
                <div
                  className={`text-xs mt-0.5 ${
                    !withHints ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  Nincs segédvonal. 100% esetén megkapod a Meccskész jelvényt.
                </div>
              </button>
              <button
                type="button"
                onClick={() => setWithHints(true)}
                className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                  withHints
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="text-sm font-bold">Gyakorló kör (segédvonallal)</div>
                <div
                  className={`text-xs mt-0.5 ${
                    withHints ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  Zölddel mutatja a szabályos zónát húzás közben.
                </div>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => startExam()}
            className="w-full py-3.5 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4" />
            Indítás – {getPlayerNameForRole(activeRole)} ({previewCount} feladat)
          </button>
        </div>
      </div>
    );
  }

  // --- STAGE 3: SUMMARY MATRIX ---
  if (stage === 'summary') {
    const passedCount = records.filter((r) => r.passed).length;
    const totalCount = records.length;
    const percent = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;
    const isPerfect = passedCount === totalCount && totalCount > 0;
    const failedTasks = records.filter((r) => !r.passed).map((r) => r.task);

    const recordMap = new Map<string, boolean>();
    for (const rec of records) {
      recordMap.set(`${rec.task.rotation}:${rec.task.phase}`, rec.passed);
    }

    return (
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-3 shadow-xs">
          <div
            className={`w-14 h-14 rounded-2xl mx-auto flex items-center justify-center ${
              isPerfect
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            <Award className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-slate-900">
            {passedCount} / {totalCount} ({percent}%)
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {isPerfect && !withHints && !isRetryRun
              ? `Gratulálok! ${getPlayerNameForRole(activeRole)} (${ROLE_META[activeRole].nameHu}) poszton 100%-osan MECCSKÉSZ vagy!`
              : isPerfect
              ? 'Hibátlan kör! Ha még nem csináltad, próbáld ki élesben (vakon, teljes körben) a 100%-os jelvényért!'
              : 'Nézd meg lent a táblázatban, melyik forgásban volt hiba, és gyakorold újra csak azokat!'}
          </p>

          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {failedTasks.length > 0 && (
              <button
                type="button"
                onClick={() => startExam(failedTasks, true)}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition cursor-pointer"
              >
                Csak a hibásak újra ({failedTasks.length} db)
              </button>
            )}
            <button
              type="button"
              onClick={() => startExam(undefined, false)}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-sm transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4" />
              Teljes vizsga újra
            </button>
            <button
              type="button"
              onClick={() => setStage('setup')}
              className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm transition cursor-pointer"
            >
              Másik poszt
            </button>
          </div>
        </div>

        {/* Complete Rotation x Phase Matrix */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900">
            Részletes térkép (Forgás × Fázis)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Állás</th>
                  {MATRIX_PHASES.map((ph) => (
                    <th key={ph} className="py-2 px-2 font-semibold text-center">
                      {EXAM_PHASE_META[ph].shortHu}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ROTATION_ORDER.map((rot) => (
                  <tr key={rot}>
                    <td className="py-2.5 pr-3 font-bold text-slate-800">{rot}</td>
                    {MATRIX_PHASES.map((ph) => {
                      const key = `${rot}:${ph}`;
                      if (!recordMap.has(key)) {
                        return (
                          <td key={ph} className="py-2.5 px-2 text-center text-slate-300">
                            —
                          </td>
                        );
                      }
                      const ok = recordMap.get(key);
                      return (
                        <td key={ph} className="py-2.5 px-2 text-center">
                          {ok ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 font-bold">
                              ✓
                            </span>
                          ) : (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-rose-100 text-rose-700 font-bold">
                              ✕
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // --- STAGE 2: RUNNING EXAM ---
  if (!currentTask || !livePositions) return null;

  const correctSoFar = records.filter((r) => r.passed).length;

  return (
    <div className="max-w-xl mx-auto space-y-4">
      {/* Compact Header & Progress Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5 shadow-xs">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
          <span>
            {index + 1} / {tasks.length} feladat •{' '}
            <strong className="text-slate-900">
              {getPlayerNameForRole(activeRole)} ({ROLE_META[activeRole].shortHu})
            </strong>
          </span>
          <div className="flex items-center gap-3">
            <span className="text-emerald-700">
              Helyes: {correctSoFar}/{records.length}
            </span>
            <button
              type="button"
              onClick={() => setStage('setup')}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              Kilépés
            </button>
          </div>
        </div>

        <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-slate-900 transition-all duration-300"
            style={{ width: `${Math.round(((index + (evaluation ? 1 : 0)) / tasks.length) * 100)}%` }}
          />
        </div>

        <div className="pt-1">
          <div className="text-base font-bold text-slate-900">
            {currentTask.rotation} – {currentTask.phaseLabelHu}
          </div>
          <p className="text-sm text-slate-600">{currentTask.instructionHu}</p>
        </div>
      </div>

      {/* Court */}
      <CourtSVG
        slots={slots}
        positions={livePositions}
        getPlayerName={getPlayerNameForRole}
        focusedZone={currentTask.zone}
        draggableZone={evaluation ? null : currentTask.zone}
        onDragPosition={(_z, pt) => {
          if (!evaluation) setUserPos(pt);
        }}
        showNeighbors={(withHints || evaluation !== null) && currentTask.checkOverlap}
        situation={currentTask.situation}
        violations={
          (withHints || evaluation !== null) && currentTask.checkOverlap
            ? liveViolations
            : []
        }
        legalBounds={evaluation ? null : legalBounds}
        targetGhost={
          evaluation && !evaluation.passed
            ? { point: currentTask.targetPoint, label: 'CÉL' }
            : null
        }
      />

      {/* Action / Feedback Bar */}
      {!evaluation ? (
        <button
          type="button"
          onClick={handleCheck}
          className="w-full py-3.5 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition cursor-pointer"
        >
          Ellenőrzés
        </button>
      ) : (
        <div
          className={`p-4 rounded-2xl border space-y-3 ${
            evaluation.passed
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-rose-50 border-rose-200 text-rose-950'
          }`}
        >
          <div className="flex items-center gap-2 font-bold text-sm">
            {evaluation.passed ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            {evaluation.feedbackHu}
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">{evaluation.tipHu}</p>
          <button
            type="button"
            onClick={handleNext}
            className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition cursor-pointer"
          >
            {index + 1 >= tasks.length ? 'Eredmény megtekintése' : 'Következő feladat →'}
          </button>
        </div>
      )}
    </div>
  );
};
