import React, { useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  POSITION_CATEGORY_META,
  PositionCategory,
  RoleId,
  ROLE_META,
} from '../engine/types';
import { LINEUP_PRESETS } from '../data/defaultTeam';
import { useAppState } from '../context/AppStateContext';

const ALL_CATEGORIES: PositionCategory[] = ['S', 'OH', 'MB', 'L', 'OPP'];
const LINEUP_ROLES: RoleId[] = ['S', 'OPP', 'OH1', 'OH2', 'MB1', 'MB2', 'L'];

export const TeamAndGuideView: React.FC = () => {
  const {
    players,
    lineup,
    useLibero,
    assignRole,
    applyPreset,
    addPlayer,
    updatePlayer,
    removePlayer,
    resetTeamToDefault,
  } = useAppState();

  const [newName, setNewName] = useState('');
  const [newPrefs, setNewPrefs] = useState<PositionCategory[]>(['OH']);

  const toggleNewPref = (cat: PositionCategory) => {
    setNewPrefs((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  const handleAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addPlayer(newName, newPrefs.length > 0 ? newPrefs : ['OH']);
    setNewName('');
    setNewPrefs(['OH']);
  };

  const togglePlayerPref = (
    id: string,
    name: string,
    currentPrefs: PositionCategory[],
    cat: PositionCategory,
  ) => {
    const next = currentPrefs.includes(cat)
      ? currentPrefs.filter((c) => c !== cat)
      : [...currentPrefs, cat];
    updatePlayer(id, name, next);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
      {/* Left: Presets & Active Lineup */}
      <div className="lg:col-span-6 space-y-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Gyors felállások
          </div>
          <div className="space-y-2">
            {LINEUP_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className="w-full text-left p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition cursor-pointer"
              >
                <div className="text-sm font-bold text-slate-900">{preset.nameHu}</div>
                <div className="text-xs text-slate-500 mt-0.5">{preset.descriptionHu}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Aktív posztkiosztás
            </div>
            <span className="text-xs text-slate-400">❤️ = beszívezett poszt</span>
          </div>

          <div className="space-y-2">
            {LINEUP_ROLES.map((role) => {
              if (!useLibero && role === 'L') return null;
              const meta = ROLE_META[role];
              const assignedId = lineup[role];
              const assignedPlayer = players.find((p) => p.id === assignedId);
              const isPreferred = assignedPlayer?.preferredPositions.includes(meta.category);

              return (
                <div
                  key={role}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black text-white shrink-0"
                      style={{ backgroundColor: meta.colorHex }}
                    >
                      {meta.shortHu}
                    </span>
                    <span className="text-sm font-semibold text-slate-800">{meta.nameHu}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={isPreferred ? 'opacity-100' : 'opacity-20 grayscale'}>
                      ❤️
                    </span>
                    <select
                      value={assignedId}
                      onChange={(e) => assignRole(role, e.target.value)}
                      className="bg-white text-slate-900 text-base sm:text-sm font-semibold px-2.5 py-1.5 rounded-lg border border-slate-300 focus:outline-none focus:border-slate-900 cursor-pointer"
                    >
                      {players.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                          {p.preferredPositions.includes(meta.category) ? ' ❤️' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Roster Editor */}
      <div className="lg:col-span-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Csapatkeret és beszívezett posztok
            </div>
            <button
              type="button"
              onClick={resetTeamToDefault}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Visszaállítás
            </button>
          </div>

          <div className="space-y-2.5">
            {players.map((p) => (
              <div
                key={p.id}
                className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={p.name}
                    onChange={(e) => updatePlayer(p.id, e.target.value, p.preferredPositions)}
                    className="bg-transparent text-base sm:text-sm font-bold text-slate-900 focus:outline-none focus:bg-white px-1.5 py-0.5 rounded border border-transparent focus:border-slate-300 w-44 max-w-full"
                    aria-label={`${p.name} neve`}
                  />
                  {players.length > 6 && (
                    <button
                      type="button"
                      onClick={() => removePlayer(p.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                      title="Törlés"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {ALL_CATEGORIES.map((cat) => {
                    const active = p.preferredPositions.includes(cat);
                    const catMeta = POSITION_CATEGORY_META[cat];
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => togglePlayerPref(p.id, p.name, p.preferredPositions, cat)}
                        className={`px-2 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-500 border-slate-200 hover:text-slate-800'
                        }`}
                      >
                        {active ? '❤️ ' : ''}
                        {catMeta.nameHu}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddPlayer}
            className="p-3 rounded-xl border border-dashed border-slate-300 space-y-2.5"
          >
            <div className="flex gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Új játékos neve..."
                className="flex-1 min-w-0 bg-white border border-slate-300 rounded-lg px-3 py-2 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Hozzáad
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ALL_CATEGORIES.map((cat) => {
                const active = newPrefs.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleNewPref(cat)}
                    className={`px-2 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-500 border-slate-200'
                    }`}
                  >
                    {active ? '❤️ ' : ''}
                    {POSITION_CATEGORY_META[cat].nameHu}
                  </button>
                );
              })}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
