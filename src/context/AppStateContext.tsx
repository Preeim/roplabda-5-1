import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  Lineup,
  PlayerProfile,
  PositionCategory,
  RoleId,
  ROLE_META,
  RotationId,
} from '../engine/types';
import { DEFAULT_LINEUP, DEFAULT_PLAYERS, LINEUP_PRESETS } from '../data/defaultTeam';

interface PracticeProgress {
  mastered: Record<string, boolean>;
  /** Roles that have achieved 100% on the Full Mastery Exam without hints */
  examPassed: Partial<Record<RoleId, boolean>>;
  quizBestScore: number;
  overlapStreak: number;
}

interface PersistedState {
  players: PlayerProfile[];
  lineup: Lineup;
  useLibero: boolean;
  focusedRole: RoleId | null;
  progress: PracticeProgress;
}

const STORAGE_KEY = 'roplabda_5_1_state_v1';

const DEFAULT_PROGRESS: PracticeProgress = {
  mastered: {},
  examPassed: {},
  quizBestScore: 0,
  overlapStreak: 0,
};

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.players && parsed.players.length >= 6 && parsed.lineup) {
        return {
          players: parsed.players,
          lineup: { ...DEFAULT_LINEUP, ...parsed.lineup },
          useLibero: parsed.useLibero ?? true,
          focusedRole: parsed.focusedRole ?? 'S',
          progress: { ...DEFAULT_PROGRESS, ...parsed.progress },
        };
      }
    }
  } catch {
    // ignore corrupted localStorage
  }
  return {
    players: DEFAULT_PLAYERS,
    lineup: DEFAULT_LINEUP,
    useLibero: true,
    focusedRole: 'S',
    progress: DEFAULT_PROGRESS,
  };
}

interface AppStateContextValue {
  players: PlayerProfile[];
  lineup: Lineup;
  useLibero: boolean;
  focusedRole: RoleId | null;
  progress: PracticeProgress;
  setUseLibero: (v: boolean) => void;
  setFocusedRole: (role: RoleId | null) => void;
  assignRole: (role: RoleId, playerId: string) => void;
  applyPreset: (presetId: string) => void;
  addPlayer: (name: string, preferredPositions: PositionCategory[]) => void;
  updatePlayer: (id: string, name: string, preferredPositions: PositionCategory[]) => void;
  removePlayer: (id: string) => void;
  resetTeamToDefault: () => void;
  getPlayerForRole: (role: RoleId) => PlayerProfile | undefined;
  getPlayerNameForRole: (role: RoleId) => string;
  markMastered: (role: RoleId, rotation: RotationId) => void;
  markExamPassed: (role: RoleId) => void;
  recordQuizScore: (score: number) => void;
  recordOverlapStreak: (streak: number) => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const value = useMemo<AppStateContextValue>(() => {
    const getPlayerForRole = (role: RoleId) => {
      const pid = state.lineup[role];
      return state.players.find((p) => p.id === pid);
    };

    const getPlayerNameForRole = (role: RoleId) => {
      return getPlayerForRole(role)?.name ?? ROLE_META[role].nameHu;
    };

    return {
      players: state.players,
      lineup: state.lineup,
      useLibero: state.useLibero,
      focusedRole: state.focusedRole,
      progress: state.progress,
      setUseLibero: (v) => setState((s) => ({ ...s, useLibero: v })),
      setFocusedRole: (role) => setState((s) => ({ ...s, focusedRole: role })),
      assignRole: (role, playerId) =>
        setState((s) => ({
          ...s,
          lineup: { ...s.lineup, [role]: playerId },
        })),
      applyPreset: (presetId) => {
        const preset = LINEUP_PRESETS.find((p) => p.id === presetId);
        if (!preset) return;
        setState((s) => ({
          ...s,
          useLibero: preset.useLibero,
          lineup: { ...preset.lineup },
        }));
      },
      addPlayer: (name, preferredPositions) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        const id = `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        setState((s) => ({
          ...s,
          players: [...s.players, { id, name: trimmed, preferredPositions }],
        }));
      },
      updatePlayer: (id, name, preferredPositions) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        setState((s) => ({
          ...s,
          players: s.players.map((p) =>
            p.id === id ? { ...p, name: trimmed, preferredPositions } : p,
          ),
        }));
      },
      removePlayer: (id) => {
        setState((s) => {
          if (s.players.length <= 6) return s;
          const remaining = s.players.filter((p) => p.id !== id);
          const fallbackId = remaining[0].id;
          const nextLineup = { ...s.lineup };
          (Object.keys(nextLineup) as RoleId[]).forEach((r) => {
            if (nextLineup[r] === id) nextLineup[r] = fallbackId;
          });
          return { ...s, players: remaining, lineup: nextLineup };
        });
      },
      resetTeamToDefault: () =>
        setState((s) => ({
          ...s,
          players: DEFAULT_PLAYERS,
          lineup: DEFAULT_LINEUP,
          useLibero: true,
        })),
      getPlayerForRole,
      getPlayerNameForRole,
      markMastered: (role, rotation) =>
        setState((s) => ({
          ...s,
          progress: {
            ...s.progress,
            mastered: { ...s.progress.mastered, [`${role}:${rotation}`]: true },
          },
        })),
      markExamPassed: (role) =>
        setState((s) => ({
          ...s,
          progress: {
            ...s.progress,
            examPassed: { ...s.progress.examPassed, [role]: true },
          },
        })),
      recordQuizScore: (score) =>
        setState((s) => ({
          ...s,
          progress: {
            ...s.progress,
            quizBestScore: Math.max(s.progress.quizBestScore, score),
          },
        })),
      recordOverlapStreak: (streak) =>
        setState((s) => ({
          ...s,
          progress: {
            ...s.progress,
            overlapStreak: Math.max(s.progress.overlapStreak, streak),
          },
        })),
    };
  }, [state]);

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
};

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
