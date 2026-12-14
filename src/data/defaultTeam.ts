import { Lineup, PlayerProfile } from '../engine/types';

export const DEFAULT_PLAYERS: PlayerProfile[] = [
  { id: 'csenge', name: 'Csenge', preferredPositions: ['S', 'OH'] },
  { id: 'marci', name: 'Marci', preferredPositions: ['S', 'MB'] },
  { id: 'bank', name: 'Bánk', preferredPositions: ['OH', 'MB', 'L', 'OPP'] },
  { id: 'jezso', name: 'Jezsó', preferredPositions: ['OH', 'MB', 'L'] },
  { id: 'mate', name: 'Máté', preferredPositions: ['OPP', 'OH'] },
  { id: 'demi', name: 'Demi', preferredPositions: ['L'] },
  { id: 'vendeg', name: '7. játékos', preferredPositions: ['MB', 'OH', 'OPP', 'S', 'L'] },
];

export interface LineupPreset {
  id: string;
  nameHu: string;
  descriptionHu: string;
  useLibero: boolean;
  lineup: Lineup;
}

export const LINEUP_PRESETS: LineupPreset[] = [
  {
    id: 'csenge-7',
    nameHu: 'Csenge felad (7 fős + Demi Liberó)',
    descriptionHu: 'Klasszikus 5-1 Liberóval: Csenge felad, Máté átló, Bánk & Jezsó szélső, Marci & 7. játékos center, Demi liberó.',
    useLibero: true,
    lineup: {
      S: 'csenge',
      OPP: 'mate',
      OH1: 'bank',
      OH2: 'jezso',
      MB1: 'marci',
      MB2: 'vendeg',
      L: 'demi',
    },
  },
  {
    id: 'marci-7',
    nameHu: 'Marci felad (7 fős + Demi Liberó)',
    descriptionHu: 'Alternatív 5-1: Marci felad, Máté átló, Csenge & Bánk szélső, Jezsó & 7. játékos center, Demi liberó.',
    useLibero: true,
    lineup: {
      S: 'marci',
      OPP: 'mate',
      OH1: 'csenge',
      OH2: 'bank',
      MB1: 'jezso',
      MB2: 'vendeg',
      L: 'demi',
    },
  },
  {
    id: 'six-player',
    nameHu: '6 fős edzés (Liberó nélkül)',
    descriptionHu: 'Pontosan a 6 nevesített játékos a pályán Liberó csere nélkül (hátsó Center is benn marad).',
    useLibero: false,
    lineup: {
      S: 'csenge',
      OPP: 'mate',
      OH1: 'bank',
      OH2: 'jezso',
      MB1: 'marci',
      MB2: 'demi',
      L: 'demi',
    },
  },
];

export const DEFAULT_LINEUP: Lineup = LINEUP_PRESETS[0].lineup;
