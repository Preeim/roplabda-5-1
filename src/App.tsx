import React, { useState } from 'react';
import { Compass, ShieldCheck, Users } from 'lucide-react';
import { AppStateProvider, useAppState } from './context/AppStateContext';
import { ExploreView } from './components/ExploreView';
import { ExamView } from './components/ExamView';
import { TeamAndGuideView } from './components/TeamAndGuideView';

type TabId = 'explore' | 'exam' | 'team';

const TABS: Array<{ id: TabId; labelHu: string; icon: React.ReactNode }> = [
  { id: 'explore', labelHu: 'Tanulás', icon: <Compass className="w-4 h-4" /> },
  { id: 'exam', labelHu: '100% Vizsga', icon: <ShieldCheck className="w-4 h-4" /> },
  { id: 'team', labelHu: 'Csapat', icon: <Users className="w-4 h-4" /> },
];

const AppShell: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('explore');
  const { useLibero, setUseLibero } = useAppState();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Clean Minimal Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-slate-900 text-white font-black text-xs flex items-center justify-center">
              5-1
            </span>
            <h1 className="text-base font-bold tracking-tight text-slate-900">
              Röplabda 5-1
            </h1>
          </div>

          {/* 3-Tab Segmented Nav */}
          <nav className="inline-flex rounded-xl bg-slate-100 p-1">
            {TABS.map((tab) => {
              const active = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.icon}
                  {tab.labelHu}
                </button>
              );
            })}
          </nav>

          {/* Compact 7/6 Player Switch */}
          <button
            type="button"
            onClick={() => setUseLibero(!useLibero)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition cursor-pointer"
          >
            {useLibero ? '7 fő (Liberóval)' : '6 fő (Liberó nélkül)'}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6">
        {activeTab === 'explore' && <ExploreView />}
        {activeTab === 'exam' && <ExamView />}
        {activeTab === 'team' && <TeamAndGuideView />}
      </main>
    </div>
  );
};

export const App: React.FC = () => (
  <AppStateProvider>
    <AppShell />
  </AppStateProvider>
);

export default App;
