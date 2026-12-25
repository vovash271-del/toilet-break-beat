export const ROUNDS = [
  {
    title: { ru: 'Раунд 1: Разминка', en: 'Round 1: Warm Up' },
    audioFile: 'music/round1.mp3',
    bpm: 112,
    totalBeats: 20,
    accelStartBeat: 10,
    startSpeed: 1.0,
    endSpeed: 1.35,
    notes: [
      { beat: 2, dir: 'left' },
      { beat: 4, dir: 'right' },
      { beat: 6, dir: 'forward' },
      { beat: 8, dir: 'left', holdBeats: 2 },
      { beat: 11, dir: 'right' },
      { beat: 12.5, dir: 'left' },
      { beat: 14, dir: 'forward' },
      { beat: 15.5, dir: 'right' },
      { beat: 17, dir: 'left', holdBeats: 2 }
    ]
  },
  {
    title: { ru: 'Раунд 2: Кто-то стучится', en: 'Round 2: Someone Knocking' },
    audioFile: 'music/round2.mp3',
    bpm: 125,
    totalBeats: 24,
    accelStartBeat: 12,
    startSpeed: 1.0,
    endSpeed: 1.45,
    notes: [
      { beat: 2, dir: 'forward' },
      { beat: 3.5, dir: 'left' },
      { beat: 5, dir: 'right' },
      { beat: 7, dir: 'forward', holdBeats: 2 },
      { beat: 10, dir: 'left' },
      { beat: 11, dir: 'right' },
      { beat: 13, dir: 'forward' },
      { beat: 14, dir: 'left' },
      { beat: 15, dir: 'right' },
      { beat: 16.5, dir: 'forward', holdBeats: 2 },
      { beat: 20, dir: 'left' },
      { beat: 21, dir: 'right' }
    ]
  },
  {
    title: { ru: 'Раунд 3: Срочный прорыв', en: 'Round 3: Emergency Rush' },
    audioFile: 'music/round3.mp3',
    bpm: 136,
    totalBeats: 28,
    accelStartBeat: 13,
    startSpeed: 1.0,
    endSpeed: 1.6,
    notes: [
      { beat: 2, dir: 'left' },
      { beat: 3, dir: 'right' },
      { beat: 4, dir: 'forward' },
      { beat: 5.5, dir: 'left', holdBeats: 2 },
      { beat: 8.5, dir: 'right' },
      { beat: 9.5, dir: 'forward' },
      { beat: 11, dir: 'left' },
      { beat: 13.5, dir: 'right' },
      { beat: 14.5, dir: 'left' },
      { beat: 15.5, dir: 'forward' },
      { beat: 16.5, dir: 'right' },
      { beat: 18, dir: 'forward', holdBeats: 2.5 },
      { beat: 22, dir: 'left' },
      { beat: 23, dir: 'right' },
      { beat: 24, dir: 'forward' }
    ]
  }
];
