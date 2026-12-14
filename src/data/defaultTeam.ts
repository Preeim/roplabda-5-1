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
  lineup: Lineup;
}

export const LINEUP_PRESETS: LineupPreset[] = [
  {
    id: 'csenge-7',
    nameHu: 'Csenge felad (Demi Liberó)',
    descriptionHu: 'Klasszikus 5-1 liberóval: Csenge felad, Máté átló, Bánk és Jezsó szélső, Marci és 7. játékos center, Demi liberó.',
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
    nameHu: 'Marci felad (Demi Liberó)',
    descriptionHu: 'Alternatív 5-1: Marci felad, Máté átló, Csenge és Bánk szélső, Jezsó és 7. játékos center, Demi liberó.',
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
];

export const DEFAULT_LINEUP: Lineup = LINEUP_PRESETS[0].lineup;
