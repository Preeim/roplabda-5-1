import React, { useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCw } from 'lucide-react';
import {
  PhaseId,
  RECEIVE_PHASES,
  RoleId,
  ROLE_META,
  RotationId,
  ROTATION_ORDER,
  SERVE_PHASES,
  Situation,
} from '../engine/types';
import {
  formatZoneHu,
  getCourtSlots,
  getHomeDefenseZone,
  getNextRotation,
  getZoneForRole,
} from '../engine/rotationEngine';
import { getFormationPositions, getRolePhaseTip } from '../engine/formations';
import { validateOverlaps } from '../engine/overlapValidator';
import { useAppState } from '../context/AppStateContext';
import { CourtSVG } from './CourtSVG';

const ALL_ROLES: RoleId[] = ['S', 'OPP', 'OH1', 'OH2', 'MB1', 'MB2', 'L'];

export const ExploreView: React.FC = () => {
  const { useLibero, focusedRole, setFocusedRole, getPlayerNameForRole } = useAppState();

  const [rotation, setRotation] = useState<RotationId>('P1');
  const [situation, setSituation] = useState<Situation>('receive');
  const [phaseIndex, setPhaseIndex] = useState<number>(1);
  const [showNeighbors, setShowNeighbors] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const phases = situation === 'receive' ? RECEIVE_PHASES : SERVE_PHASES;
  const safePhaseIndex = Math.min(phaseIndex, phases.length - 1);
  const currentPhase: PhaseId = phases[safePhaseIndex].id;
  const nextPhase: PhaseId | null =
    safePhaseIndex < phases.length - 1 ? phases[safePhaseIndex + 1].id : null;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setPhaseIndex((prev) => (prev + 1) % phases.length);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [isPlaying, phases.length]);

  const slots = useMemo(
    () => getCourtSlots(rotation, useLibero, situation),
    [rotation, useLibero, situation],
  );

  const positions = useMemo(
    () => getFormationPositions(rotation, currentPhase, useLibero),
    [rotation, currentPhase, useLibero],
  );

  const arrowTargets = useMemo(() => {
    if (!nextPhase) return null;
    return getFormationPositions(rotation, nextPhase, useLibero);
  }, [nextPhase, rotation, useLibero]);

  const focusedZone = useMemo(() => {
    if (!focusedRole) return null;
    return getZoneForRole(rotation, focusedRole, useLibero, situation);
  }, [focusedRole, rotation, useLibero, situation]);

  const focusedSlot = slots.find((s) => s.zone === focusedZone) ?? null;

  const checkOverlaps =
    currentPhase === 'base' || currentPhase === 'receive' || currentPhase === 'serve';

  const violations = useMemo(
    () => (checkOverlaps ? validateOverlaps(positions, situation) : []),
    [checkOverlaps, positions, situation],
  );

  const displayedRoles = useLibero ? ALL_ROLES : ALL_ROLES.filter((r) => r !== 'L');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
      {/* Main Court Column */}
      <div className="lg:col-span-7 space-y-3">
        {/* Rotation Bar */}
        <div className="flex items-center gap-1.5">
          <div className="grid grid-cols-6 gap-1 flex-1">
            {ROTATION_ORDER.map((rot) => {
              const active = rot === rotation;
              return (
                <button
                  key={rot}
                  type="button"
                  onClick={() => setRotation(rot)}
                  className={`min-h-[42px] py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer border ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {rot}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setRotation((r) => getNextRotation(r))}
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            title="Következő forgás"
            aria-label="Következő forgás"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>

        {/* SVG Court */}
        <CourtSVG
          slots={slots}
          positions={positions}
          arrowTargets={arrowTargets}
          getPlayerName={getPlayerNameForRole}
          focusedZone={focusedZone}
          onSelectZone={(z) => {
            const slot = slots.find((s) => s.zone === z);
            if (slot) setFocusedRole(slot.activeRole);
          }}
          showNeighbors={showNeighbors && checkOverlaps}
          situation={situation}
          violations={violations}
        />

        {/* Phase Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-2.5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setSituation('receive');
                  setPhaseIndex(1);
                  setIsPlaying(false);
                }}
                className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                  situation === 'receive'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Nyitásfogadás
              </button>
              <button
                type="button"
                onClick={() => {
                  setSituation('serve');
                  setPhaseIndex(1);
                  setIsPlaying(false);
                }}
                className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                  situation === 'serve'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Saját nyitás
              </button>
            </div>

            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showNeighbors}
                  onChange={(e) => setShowNeighbors(e.target.checked)}
                  className="accent-slate-900 rounded"
                />
                Szomszédok
              </label>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 transition cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'Állj' : 'Animáció'}
              </button>
            </div>
          </div>

          <div
            className={`grid gap-1.5 ${
              phases.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'
            }`}
          >
            {phases.map((ph, idx) => {
              const active = idx === safePhaseIndex;
              return (
                <button
                  key={ph.id}
                  type="button"
                  onClick={() => {
                    setPhaseIndex(idx);
                    setIsPlaying(false);
                  }}
                  className={`min-h-[40px] py-2 px-2 rounded-xl text-xs font-semibold transition cursor-pointer border ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {ph.shortHu}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Column: Clean Player Focus & 3 Golden Rules */}
      <div className="lg:col-span-5 space-y-4">
        {/* Player Focus Picker */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Válassz játékost
            </span>
            {focusedRole && (
              <button
                type="button"
                onClick={() => setFocusedRole(null)}
                className="text-xs text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                Mindenki
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {displayedRoles.map((role) => {
              const meta = ROLE_META[role];
              const active = focusedRole === role;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => setFocusedRole(active ? null : role)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: meta.colorHex }}
                  />
                  {getPlayerNameForRole(role)} ({meta.shortHu})
                </button>
              );
            })}
          </div>

          {focusedRole && (
            <div className="pt-2 border-t border-slate-100 space-y-1.5">
              {focusedSlot ? (
                <>
                  <div className="text-xs font-semibold text-slate-500">
                    Zóna: <strong className="text-slate-900">{formatZoneHu(focusedSlot.zone)}</strong> • Védekező hely:{' '}
                    <strong className="text-slate-900">
                      {formatZoneHu(getHomeDefenseZone(focusedSlot.activeRole, focusedSlot.zone))}
                    </strong>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {getRolePhaseTip(
                      rotation,
                      currentPhase,
                      focusedSlot.activeRole,
                      focusedSlot.zone,
                      getPlayerNameForRole(focusedSlot.activeRole),
                    )}
                  </p>
                </>
              ) : (
                <p className="text-sm text-slate-600">
                  Ebben az állásban a cserepadon van (liberócsere).
                </p>
              )}
            </div>
          )}
        </div>

        {/* Minimal 3 Golden Rules Cheat Sheet */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5 shadow-xs">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            A 3 aranyszabály
          </div>
          <ul className="text-xs text-slate-600 space-y-2 leading-relaxed">
            <li>
              <strong className="text-slate-900">1. Kereszt-szabály:</strong> F↔Á, Sz1↔Sz2, C1↔C2 mindig átlósan állnak. Ha te elöl vagy, a párod hátul van.
            </li>
            <li>
              <strong className="text-slate-900">2. Szomszéd-szabály:</strong> Nyitásfogadáskor csak az előtted/mögötted és melletted lévő ember számít, az átlós sosem! (Saját nyitásnál nincs álláshiba.)
            </li>
            <li>
              <strong className="text-slate-900">3. Bemozgás (védekező helyek):</strong> Elöl Szélső→4, Center→3, F/Á→2. Hátul Liberó→5, Szélső→6, F/Á→1.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
