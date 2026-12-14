import React, { useState } from 'react';
import { Compass, HelpCircle, ShieldCheck, Users } from 'lucide-react';
import { AppStateProvider } from './context/AppStateContext';
import { ExploreView } from './components/ExploreView';
import { ExamView } from './components/ExamView';
import { TeamAndGuideView } from './components/TeamAndGuideView';
import { hasSeenHelp, HelpModal } from './components/HelpModal';

type TabId = 'explore' | 'exam' | 'team';

const TABS: Array<{ id: TabId; labelHu: string; icon: React.ReactNode }> = [
  { id: 'explore', labelHu: 'Tanulás', icon: <Compass className="w-4 h-4" /> },
  { id: 'exam', labelHu: '100% Vizsga', icon: <ShieldCheck className="w-4 h-4" /> },
  { id: 'team', labelHu: 'Csapat', icon: <Users className="w-4 h-4" /> },
];

const AppShell: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('explore');
  const [helpOpen, setHelpOpen] = useState<boolean>(() => !hasSeenHelp());

  return (
    <div className="min-h-[100dvh] flex flex-col bg-slate-50 text-slate-900">
      {/* Compact Single-Row Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 h-13 sm:h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-slate-900 text-white font-black text-xs flex items-center justify-center shrink-0">
              5-1
            </span>
            <h1 className="text-sm sm:text-base font-bold tracking-tight text-slate-900">
              Röplabda 5-1
            </h1>
          </div>

          {/* Desktop / Tablet Segmented Nav */}
          <nav
            aria-label="Fő navigáció"
            className="hidden sm:inline-flex rounded-xl bg-slate-100 p-1"
          >
            {TABS.map((tab) => {
              const active = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition cursor-pointer ${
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

          {/* Help Button */}
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label="Használati útmutató megnyitása"
            title="Használati útmutató"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer min-h-[36px]"
          >
            <HelpCircle className="w-4 h-4" />
            <span className="hidden xs:inline sm:inline">Súgó</span>
          </button>
        </div>
      </header>

      {/* Main Content (extra bottom padding on mobile for fixed bottom nav) */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-4 py-4 sm:py-6 pb-24 sm:pb-8">
        {activeTab === 'explore' && <ExploreView />}
        {activeTab === 'exam' && <ExamView />}
        {activeTab === 'team' && <TeamAndGuideView />}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Mobil navigáció"
        className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-xs border-t border-slate-200 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-3 h-15">
          {TABS.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition cursor-pointer ${
                  active ? 'text-slate-900' : 'text-slate-400'
                }`}
              >
                <span
                  className={`px-3 py-1 rounded-full transition ${
                    active ? 'bg-slate-900 text-white' : ''
                  }`}
                >
                  {tab.icon}
                </span>
                <span>{tab.labelHu}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
};

export const App: React.FC = () => (
  <AppStateProvider>
    <AppShell />
  </AppStateProvider>
);

export default App;
