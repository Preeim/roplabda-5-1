import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Users,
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
  evaluateTeamExamTask,
  EXAM_PHASE_META,
  ExamEvaluation,
  ExamPhase,
  ExamPreset,
  ExamTask,
  generateMasteryExam,
  generateTeamExam,
  TeamExamEvaluation,
  TeamExamTask,
} from '../engine/examGenerator';
import { useAppState } from '../context/AppStateContext';
import { CourtSVG } from './CourtSVG';

const ALL_ROLES: RoleId[] = ['S', 'OPP', 'OH1', 'OH2', 'MB1', 'MB2', 'L'];
const MATRIX_PHASES: ExamPhase[] = ['receive', 'serve'];

type ExamKind = 'single' | 'team';
type ExamStage = 'setup' | 'running' | 'summary';

interface ExamRecord {
  rotation: ExamTask['rotation'];
  phase: ExamPhase;
  passed: boolean;
  singleTask?: ExamTask;
  teamTask?: TeamExamTask;
}

const EXAM_PRESETS: Array<{ id: ExamPreset; labelHu: string }> = [
  { id: 'receive', labelHu: 'Nyitásfogadás' },
  { id: 'serve', labelHu: 'Nyitás' },
  { id: 'both', labelHu: 'Mindkettő (Fogadás + Nyitás)' },
];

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
  const [examKind, setExamKind] = useState<ExamKind>('single');
  const [preset, setPreset] = useState<ExamPreset>('both');
  const [stage, setStage] = useState<ExamStage>('setup');
  const [withHints, setWithHints] = useState<boolean>(false);
  const [isRetryRun, setIsRetryRun] = useState<boolean>(false);

  // Single-player state
  const [singleTasks, setSingleTasks] = useState<ExamTask[]>([]);
  const [userPos, setUserPos] = useState<Point>({ x: 50, y: 50 });
  const [singleEval, setSingleEval] = useState<ExamEvaluation | null>(null);

  // Full-team (6-player) state
  const [teamTasks, setTeamTasks] = useState<TeamExamTask[]>([]);
  const [teamPositions, setTeamPositions] = useState<Record<Zone, Point> | null>(null);
  const [activeDragZone, setActiveDragZone] = useState<Zone | null>(null);
  const [teamEval, setTeamEval] = useState<TeamExamEvaluation | null>(null);
  const [showIdealSolution, setShowIdealSolution] = useState<boolean>(false);

  // Shared progress
  const [index, setIndex] = useState<number>(0);
  const [records, setRecords] = useState<ExamRecord[]>([]);

  const totalTasks = examKind === 'single' ? singleTasks.length : teamTasks.length;
  const currentSingle = examKind === 'single' ? singleTasks[index] ?? null : null;
  const currentTeam = examKind === 'team' ? teamTasks[index] ?? null : null;

  const startSingleExam = (customTasks?: ExamTask[], retryMode = false) => {
    const generated = customTasks ?? generateMasteryExam(activeRole, useLibero, preset);
    setExamKind('single');
    setSingleTasks(generated);
    setIndex(0);
    setUserPos({ x: 50, y: 50 });
    setSingleEval(null);
    setRecords([]);
    setIsRetryRun(retryMode);
    setStage('running');
  };

  const startTeamExam = (customTasks?: TeamExamTask[], retryMode = false) => {
    const generated = customTasks ?? generateTeamExam(useLibero, preset);
    setExamKind('team');
    setTeamTasks(generated);
    setIndex(0);
    setTeamPositions(generated[0] ? { ...generated[0].startPositions } : null);
    setActiveDragZone(null);
    setTeamEval(null);
    setShowIdealSolution(false);
    setRecords([]);
    setIsRetryRun(retryMode);
    setStage('running');
  };

  const slots = useMemo(() => {
    if (currentSingle) {
      return getCourtSlots(currentSingle.rotation, useLibero, currentSingle.situation);
    }
    if (currentTeam) {
      return getCourtSlots(currentTeam.rotation, useLibero, currentTeam.situation);
    }
    return [];
  }, [currentSingle, currentTeam, useLibero]);

  const displayedPositions = useMemo<Record<Zone, Point> | null>(() => {
    if (currentSingle) {
      return {
        ...currentSingle.canonicalPositions,
        [currentSingle.zone]: userPos,
      };
    }
    if (currentTeam && teamPositions) {
      return showIdealSolution ? currentTeam.targetPositions : teamPositions;
    }
    return null;
  }, [currentSingle, userPos, currentTeam, teamPositions, showIdealSolution]);

  const currentSituation = currentSingle?.situation ?? currentTeam?.situation ?? 'receive';

  const liveViolations = useMemo(() => {
    if (!displayedPositions) return [];
    const labels: Partial<Record<Zone, string>> = {};
    for (const s of slots) {
      labels[s.zone] = `${getPlayerNameForRole(s.activeRole)} (${ROLE_META[s.activeRole].shortHu})`;
    }
    return validateOverlaps(displayedPositions, currentSituation, labels);
  }, [displayedPositions, slots, currentSituation, getPlayerNameForRole]);

  const legalBounds = useMemo(() => {
    if (!displayedPositions || !withHints) return null;
    if (currentSingle && !singleEval) {
      return getLegalBoundsForZone(currentSingle.zone, displayedPositions, currentSingle.situation);
    }
    if (currentTeam && !teamEval && activeDragZone) {
      return getLegalBoundsForZone(activeDragZone, displayedPositions, currentTeam.situation);
    }
    return null;
  }, [
    displayedPositions,
    withHints,
    currentSingle,
    singleEval,
    currentTeam,
    teamEval,
    activeDragZone,
  ]);

  const teamTargetGhosts = useMemo(() => {
    if (!currentTeam || !teamEval || teamEval.passed || showIdealSolution) return [];
    return teamEval.wrongZones.map((z) => {
      const slot = slots.find((s) => s.zone === z);
      const label = slot ? ROLE_META[slot.activeRole].shortHu : `Z${z}`;
      return {
        point: currentTeam.targetPositions[z],
        label: `CÉL ${label}`,
      };
    });
  }, [currentTeam, teamEval, showIdealSolution, slots]);

  const handleCheck = () => {
    if (currentSingle && !singleEval) {
      const res = evaluateExamTask(
        currentSingle,
        userPos,
        useLibero,
        getPlayerNameForRole,
      );
      setSingleEval(res);
      setRecords((prev) => [
        ...prev,
        {
          rotation: currentSingle.rotation,
          phase: currentSingle.phase,
          passed: res.passed,
          singleTask: currentSingle,
        },
      ]);
      return;
    }

    if (currentTeam && teamPositions && !teamEval) {
      const res = evaluateTeamExamTask(
        currentTeam,
        teamPositions,
        useLibero,
        getPlayerNameForRole,
      );
      setTeamEval(res);
      setRecords((prev) => [
        ...prev,
        {
          rotation: currentTeam.rotation,
          phase: currentTeam.phase,
          passed: res.passed,
          teamTask: currentTeam,
        },
      ]);
    }
  };

  const handleNext = () => {
    if (index + 1 >= totalTasks) {
      const allPassed = records.every((r) => r.passed);
      if (
        examKind === 'single' &&
        preset === 'both' &&
        allPassed &&
        !withHints &&
        !isRetryRun &&
        totalTasks > 0
      ) {
        markExamPassed(activeRole);
      }
      setStage('summary');
      return;
    }

    const nextIdx = index + 1;
    setIndex(nextIdx);
    if (examKind === 'single') {
      setUserPos({ x: 50, y: 50 });
      setSingleEval(null);
    } else {
      setTeamPositions({ ...teamTasks[nextIdx].startPositions });
      setActiveDragZone(null);
      setTeamEval(null);
      setShowIdealSolution(false);
    }
  };

  const displayedRoles = useLibero ? ALL_ROLES : ALL_ROLES.filter((r) => r !== 'L');
  const previewCount = useMemo(
    () =>
      examKind === 'single'
        ? generateMasteryExam(activeRole, useLibero, preset).length
        : generateTeamExam(useLibero, preset).length,
    [examKind, activeRole, useLibero, preset],
  );

  // --- STAGE 1: SETUP ---
  if (stage === 'setup') {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-xs">
          {/* Exam Kind Switcher */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => setExamKind('single')}
              className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                examKind === 'single'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Saját poszt (1 játékos)
            </button>
            <button
              type="button"
              onClick={() => setExamKind('team')}
              className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                examKind === 'team'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-4 h-4" />
              Teljes csapat (Mind a 6)
            </button>
          </div>

          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">
              {examKind === 'single'
                ? 'Saját poszt vizsga (sorrendben: P1 → P2)'
                : 'Teljes csapat vizsga – Mind a 6 játékos (sorrendben: P1 → P2)'}
            </h2>
            <p className="text-sm text-slate-600">
              {examKind === 'single'
                ? 'Sorrendben végigmegy a forgásokon nyitásfogadás és/vagy nyitás helyzetben.'
                : 'Mind a 6 játékos az alapzónájából indul; húzd mindannyiukat a jó helyre sorrendben (P1 → P2)!'}
            </p>
          </div>

          {/* Role picker (Single mode only) */}
          {examKind === 'single' && (
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                1. Poszt / Név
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
          )}

          {/* Phase selector: Nyitásfogadás / Nyitás / Mindkettő */}
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {examKind === 'single' ? '2. Helyzet' : '1. Helyzet'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {EXAM_PRESETS.map((p) => {
                const active = p.id === preset;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPreset(p.id)}
                    className={`py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-bold transition cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {p.labelHu}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hint Mode Toggle */}
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {examKind === 'single' ? '3. Mód' : '2. Mód'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setWithHints(false)}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                  !withHints
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="text-sm font-bold">Éles vizsga (vakon)</div>
                <div
                  className={`text-xs mt-0.5 ${
                    !withHints ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  Nincs segédvonal húzás közben.
                </div>
              </button>
              <button
                type="button"
                onClick={() => setWithHints(true)}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                  withHints
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="text-sm font-bold">Gyakorló (segédvonallal)</div>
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
            onClick={() => (examKind === 'single' ? startSingleExam() : startTeamExam())}
            className="w-full py-3.5 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4" />
            {examKind === 'single'
              ? `Indítás – ${getPlayerNameForRole(activeRole)} (${previewCount} feladat)`
              : `Indítás – Mind a 6 játékos (${previewCount} feladat)`}
          </button>
        </div>
      </div>
    );
  }

  // --- STAGE 3: SUMMARY ---
  if (stage === 'summary') {
    const passedCount = records.filter((r) => r.passed).length;
    const totalCount = records.length;
    const percent = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;
    const isPerfect = passedCount === totalCount && totalCount > 0;

    const failedSingle = records
      .filter((r) => !r.passed && r.singleTask)
      .map((r) => r.singleTask!);
    const failedTeam = records
      .filter((r) => !r.passed && r.teamTask)
      .map((r) => r.teamTask!);

    const recordMap = new Map<string, boolean>();
    for (const rec of records) {
      recordMap.set(`${rec.rotation}:${rec.phase}`, rec.passed);
    }

    const activePhases = MATRIX_PHASES.filter((ph) =>
      records.some((r) => r.phase === ph),
    );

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
            {isPerfect
              ? examKind === 'team'
                ? 'Tökéletes! Mind a 6 játékos helyét 100%-osan tudod!'
                : `Gratulálok! ${getPlayerNameForRole(activeRole)} (${ROLE_META[activeRole].nameHu}) poszton 100%-os eredmény!`
              : 'Nézd meg lent a táblázatban, melyik forgásban volt hiba, és gyakorold újra csak azokat!'}
          </p>

          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {examKind === 'single' && failedSingle.length > 0 && (
              <button
                type="button"
                onClick={() => startSingleExam(failedSingle, true)}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition cursor-pointer"
              >
                Csak a hibásak újra ({failedSingle.length} db)
              </button>
            )}
            {examKind === 'team' && failedTeam.length > 0 && (
              <button
                type="button"
                onClick={() => startTeamExam(failedTeam, true)}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition cursor-pointer"
              >
                Csak a hibásak újra ({failedTeam.length} db)
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                examKind === 'single'
                  ? startSingleExam(undefined, false)
                  : startTeamExam(undefined, false)
              }
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-sm transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4" />
              Újrakezdés
            </button>
            <button
              type="button"
              onClick={() => setStage('setup')}
              className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm transition cursor-pointer"
            >
              Vissza
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900">
            Eredménytábla (P1 → P2)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Állás</th>
                  {activePhases.map((ph) => (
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
                    {activePhases.map((ph) => {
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

  // --- STAGE 2: RUNNING ---
  if (!displayedPositions) return null;

  const isEvaluated = examKind === 'single' ? singleEval !== null : teamEval !== null;
  const isPassed = examKind === 'single' ? Boolean(singleEval?.passed) : Boolean(teamEval?.passed);
  const feedbackHu = examKind === 'single' ? singleEval?.feedbackHu : teamEval?.feedbackHu;
  const correctSoFar = records.filter((r) => r.passed).length;

  const currentRot = currentSingle?.rotation ?? currentTeam!.rotation;
  const currentPhaseLabel = currentSingle?.phaseLabelHu ?? currentTeam!.phaseLabelHu;
  const currentInstruction = currentSingle?.instructionHu ?? currentTeam!.instructionHu;

  return (
    <div className="max-w-xl mx-auto space-y-3 sm:space-y-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 space-y-2 shadow-xs">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
          <span>
            {index + 1} / {totalTasks} feladat •{' '}
            <strong className="text-slate-900">
              {examKind === 'single'
                ? `${getPlayerNameForRole(activeRole)} (${ROLE_META[activeRole].shortHu})`
                : 'Mind a 6 játékos'}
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
            style={{
              width: `${Math.round(((index + (isEvaluated ? 1 : 0)) / totalTasks) * 100)}%`,
            }}
          />
        </div>

        <div className="pt-1">
          <div className="text-base font-bold text-slate-900">
            {currentRot} – {currentPhaseLabel}
          </div>
          <p className="text-sm text-slate-600">{currentInstruction}</p>
        </div>
      </div>

      <CourtSVG
        slots={slots}
        positions={displayedPositions}
        getPlayerName={getPlayerNameForRole}
        focusedZone={currentSingle ? currentSingle.zone : null}
        draggableZone={currentSingle && !singleEval ? currentSingle.zone : null}
        draggableAll={Boolean(currentTeam && !teamEval)}
        onDragPosition={(zone, pt) => {
          if (currentSingle && !singleEval) {
            setUserPos(pt);
          } else if (currentTeam && !teamEval) {
            setTeamPositions((prev) => (prev ? { ...prev, [zone]: pt } : prev));
          }
        }}
        onActiveDragZoneChange={setActiveDragZone}
        showNeighbors={withHints || isEvaluated}
        situation={currentSituation}
        violations={(withHints || isEvaluated) && !showIdealSolution ? liveViolations : []}
        legalBounds={isEvaluated ? null : legalBounds}
        targetGhost={
          currentSingle && singleEval && !singleEval.passed
            ? { point: currentSingle.targetPoint, label: 'CÉL' }
            : null
        }
        targetGhosts={teamTargetGhosts}
        wrongZones={
          currentTeam && teamEval && !showIdealSolution ? teamEval.wrongZones : []
        }
      />

      {!isEvaluated ? (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleCheck}
            className="flex-1 min-h-[48px] py-3 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition cursor-pointer"
          >
            Ellenőrzés
          </button>
          {currentTeam && (
            <button
              type="button"
              onClick={() => setTeamPositions({ ...currentTeam.startPositions })}
              className="py-3.5 px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm transition cursor-pointer inline-flex items-center gap-1.5"
              title="Játékosok visszaállítása alapállásba"
            >
              <RotateCcw className="w-4 h-4" />
              Alapállás
            </button>
          )}
        </div>
      ) : (
        <div
          className={`p-4 rounded-2xl border space-y-3 ${
            isPassed
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-rose-50 border-rose-200 text-rose-950'
          }`}
        >
          <div className="flex items-center gap-2 font-bold text-sm">
            {isPassed ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            {feedbackHu}
          </div>

          {singleEval && (
            <p className="text-xs text-slate-700 leading-relaxed">{singleEval.tipHu}</p>
          )}

          <div className="flex flex-wrap gap-2">
            {currentTeam && !isPassed && (
              <button
                type="button"
                onClick={() => setShowIdealSolution((s) => !s)}
                className="py-2.5 px-4 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold text-xs sm:text-sm transition cursor-pointer"
              >
                {showIdealSolution ? 'Saját felállásom' : 'Ideális megoldás mutatása'}
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition cursor-pointer"
            >
              {index + 1 >= totalTasks ? 'Eredmény megtekintése' : 'Következő feladat →'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
