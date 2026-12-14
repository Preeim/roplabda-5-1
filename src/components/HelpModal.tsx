import React, { useEffect, useId, useRef } from 'react';
import { Compass, ShieldCheck, Users, X } from 'lucide-react';

const HELP_SEEN_KEY = 'roplabda_5_1_help_seen_v1';

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

export function hasSeenHelp(): boolean {
  try {
    return localStorage.getItem(HELP_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markHelpSeen(): void {
  try {
    localStorage.setItem(HELP_SEEN_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

export const HelpModal: React.FC<HelpModalProps> = ({ open, onClose }) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  // Open/close native modal via showModal() / close()
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Sync native close event (Esc, form submit, backdrop click) + Safari closedby fallback
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      markHelpSeen();
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    // Fallback light-dismiss for browsers without native closedby support (e.g. Safari)
    let cleanupFallback: (() => void) | undefined;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        );
      };
      const onDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) {
          dialog.close();
        }
        pressedOutside = false;
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanupFallback?.();
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-0 text-slate-900 shadow-xl border border-slate-200"
    >
      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 id={titleId} className="text-lg font-bold text-slate-900">
              Így használd a Röplabda 5-1 gyakorlót
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              3 gyors lépés, hogy biztosan tudd, hol állsz a pályán.
            </p>
          </div>
          <form method="dialog">
            <button
              type="submit"
              aria-label="Ablak bezárása"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>

        <ol className="space-y-3 text-sm text-slate-700">
          <li className="flex items-start gap-3">
            <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-900 flex items-center justify-center shrink-0 mt-0.5">
              <Compass className="w-4 h-4" />
            </span>
            <div>
              <div className="font-bold text-slate-900">1. Tanulás</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Kattints a saját nevedre, lépkedj végig a 6 forgáson (P1 → P2), és nézd meg az <strong>Animáció</strong> gombbal, ki hova mozog.
              </p>
            </div>
          </li>

          <li className="flex items-start gap-3">
            <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-900 flex items-center justify-center shrink-0 mt-0.5">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <div>
              <div className="font-bold text-slate-900">2. 100% Vizsga</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Válaszd a <strong>Saját poszt</strong> (1 játékos) vagy a <strong>Teljes csapat</strong> (mind a 6 játékos) vizsgát, és húzd a korongokat a helyükre nyitásfogadásban és nyitásnál!
              </p>
            </div>
          </li>

          <li className="flex items-start gap-3">
            <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-900 flex items-center justify-center shrink-0 mt-0.5">
              <Users className="w-4 h-4" />
            </span>
            <div>
              <div className="font-bold text-slate-900">3. Csapat</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                A <strong>Csapat</strong> fülön átírhatjátok a neveket, a beszívezett posztokat és a kezdő felállást.
              </p>
            </div>
          </li>
        </ol>

        <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-600 leading-relaxed">
          <strong className="text-slate-900">Jelmagyarázat:</strong>{' '}
          <span className="font-semibold text-slate-800">Z1–Z6</span> = kiindulási zóna •{' '}
          <span className="font-semibold text-emerald-700">zöld vonal</span> = szabályos szomszéd •{' '}
          <span className="font-semibold text-rose-700">piros vonal</span> = álláshiba.
        </div>

        <form method="dialog">
          <button
            type="submit"
            autoFocus
            className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition cursor-pointer"
          >
            Értem, kezdjük!
          </button>
        </form>
      </div>
    </dialog>
  );
};
