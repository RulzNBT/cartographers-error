// modes-gambits.js — twenty-four examination modes and thirty-six seal
// gambits. Every entry is a real rule: modes change time, ink, hints,
// scoring, the forger's patience or what a mistake costs; gambits are
// wagers sealed before the hunt and settled, win or lose, at its end.

export const MODES = [
  { id: 'imperial', name: 'Imperial Survey', rule: 'The standard examination. Fair ink, fair time.',
    time: 1, ink: 1, hints: 3, score: 1, wrongInk: 1, wrongTime: 8, forgerIdle: 50 },
  { id: 'dawn', name: 'Dawn Patrol', rule: 'Time cut by a third, score half again.',
    time: 0.66, ink: 1, hints: 3, score: 1.5, wrongInk: 1, wrongTime: 8, forgerIdle: 42 },
  { id: 'ink-ration', name: 'Ink Ration', rule: 'Half the ink, two extra compass hints.',
    time: 1, ink: 0.5, hints: 5, score: 1.2, wrongInk: 1, wrongTime: 8, forgerIdle: 50 },
  { id: 'no-compass', name: 'No Compass', rule: 'No hints at all. Double score.',
    time: 1, ink: 1, hints: 0, score: 2, wrongInk: 1, wrongTime: 8, forgerIdle: 50 },
  { id: 'loupe-law', name: 'Loupe Law', rule: 'The loupe is always out; the clock runs faster.',
    time: 0.8, ink: 1, hints: 2, score: 1.3, wrongInk: 1, wrongTime: 8, forgerIdle: 46, loupeAlways: true },
  { id: 'one-stamp', name: 'One False Stamp', rule: 'A single wrong stamp ends the examination.',
    time: 1.15, ink: 1, hints: 3, score: 2.2, wrongInk: 99, wrongTime: 0, forgerIdle: 55 },
  { id: 'forgers-hour', name: 'The Forger’s Hour', rule: 'He stamps twice as often. Score follows.',
    time: 1, ink: 1, hints: 3, score: 1.8, wrongInk: 1, wrongTime: 8, forgerIdle: 24 },
  { id: 'fading-marks', name: 'Fading Marks', rule: 'Gold rings fade after twenty seconds.',
    time: 1, ink: 1, hints: 4, score: 1.4, wrongInk: 1, wrongTime: 8, forgerIdle: 50, fadeMarks: 20 },
  { id: 'generous', name: 'Generous Office', rule: 'Double time and ink, half score. For study.',
    time: 2, ink: 2, hints: 6, score: 0.5, wrongInk: 1, wrongTime: 4, forgerIdle: 80 },
  { id: 'night-desk', name: 'Night Desk', rule: 'Lamplight: only the loupe circle is bright.',
    time: 1.25, ink: 1, hints: 3, score: 1.7, wrongInk: 1, wrongTime: 8, forgerIdle: 50, nightDesk: true },
  { id: 'swift-seal', name: 'Swift Seal', rule: 'Finds inside five seconds of each other pay triple.',
    time: 0.9, ink: 1, hints: 2, score: 1, wrongInk: 1, wrongTime: 8, forgerIdle: 44, streakWindow: 5, streakScore: 3 },
  { id: 'heavy-ink', name: 'Heavy Ink', rule: 'Wrong stamps cost three ink and twenty seconds.',
    time: 1.1, ink: 1.4, hints: 3, score: 1.6, wrongInk: 3, wrongTime: 20, forgerIdle: 50 },
  { id: 'quiet-room', name: 'Quiet Room', rule: 'No forger. No hints. Just you and the sheets.',
    time: 1.1, ink: 1, hints: 0, score: 1.5, wrongInk: 1, wrongTime: 8, forgerIdle: 0 },
  { id: 'exam-week', name: 'Examination Week', rule: 'Everything a little worse, score a lot better.',
    time: 0.85, ink: 0.8, hints: 2, score: 1.9, wrongInk: 2, wrongTime: 12, forgerIdle: 38 },
  { id: 'cartographers-duel', name: 'Cartographer’s Duel', rule: 'He stamps fast; each find pushes his seal back.',
    time: 1, ink: 1, hints: 2, score: 2, wrongInk: 1, wrongTime: 10, forgerIdle: 30, findPushesForger: true },
  { id: 'final-audit', name: 'Final Audit', rule: 'The whole office watches. The harshest desk.',
    time: 0.75, ink: 0.7, hints: 1, score: 2.6, wrongInk: 2, wrongTime: 15, forgerIdle: 32 },
  { id: 'tide-table', name: 'Tide Table', rule: 'The harbour clock rules: less time, richer score.',
    time: 0.7, ink: 1.1, hints: 3, score: 1.9, wrongInk: 1, wrongTime: 10, forgerIdle: 40 },
  { id: 'archivists-desk', name: 'Archivist’s Desk', rule: 'Hints aplenty, ink counted to the drop.',
    time: 1.1, ink: 0.6, hints: 8, score: 1.3, wrongInk: 1, wrongTime: 6, forgerIdle: 60 },
  { id: 'wax-and-ribbon', name: 'Wax and Ribbon', rule: 'He stamps often; mistakes sting double.',
    time: 1.05, ink: 1.2, hints: 2, score: 2.1, wrongInk: 2, wrongTime: 12, forgerIdle: 28 },
  { id: 'surveyors-apprentice', name: 'Surveyor’s Apprentice', rule: 'A forgiving desk for learning the trade.',
    time: 1.6, ink: 1.6, hints: 5, score: 0.8, wrongInk: 1, wrongTime: 4, forgerIdle: 70 },
  { id: 'midnight-proof', name: 'Midnight Proof', rule: 'Lamplight and a fast clock, for triple score.',
    time: 0.85, ink: 1, hints: 2, score: 2.4, wrongInk: 1, wrongTime: 10, forgerIdle: 44, nightDesk: true },
  { id: 'golden-hour', name: 'Golden Hour', rule: 'Swift streaks pay; the forger naps longer.',
    time: 0.95, ink: 1, hints: 3, score: 1.2, wrongInk: 1, wrongTime: 8, forgerIdle: 58, streakWindow: 6, streakScore: 2.5 },
  { id: 'iron-rule', name: 'Iron Rule', rule: 'Two wrong stamps end it. The office respects nerve.',
    time: 1.2, ink: 0.1, hints: 3, score: 2.8, wrongInk: 2, wrongTime: 0, forgerIdle: 52 },
  { id: 'emperors-examination', name: 'Emperor’s Examination', rule: 'No hints, fast forger, fading marks. Glory only.',
    time: 0.9, ink: 0.9, hints: 0, score: 3.2, wrongInk: 2, wrongTime: 14, forgerIdle: 30, fadeMarks: 25 },
];

// A gambit: seal it before the first stamp. At the end of the sheet the
// condition is judged from the hunt record; reward or penalty is paid in
// score, in full view, either way.
export const GAMBITS = [
  { id: 'haste-1', name: 'Seal of Haste I', wager: 'Finish with half the clock left', test: 'timeLeftFrac', at: 0.5, reward: 300, penalty: 150 },
  { id: 'haste-2', name: 'Seal of Haste II', wager: 'Finish with two thirds of the clock left', test: 'timeLeftFrac', at: 0.66, reward: 550, penalty: 250 },
  { id: 'clean-hands', name: 'Clean Hands', wager: 'No wrong stamp on the sheet', test: 'wrongAtMost', at: 0, reward: 400, penalty: 200 },
  { id: 'nearly-clean', name: 'Nearly Clean', wager: 'At most one wrong stamp', test: 'wrongAtMost', at: 1, reward: 200, penalty: 120 },
  { id: 'no-compass-g', name: 'Blind Compass', wager: 'Use no compass hint', test: 'hintsAtMost', at: 0, reward: 350, penalty: 180 },
  { id: 'one-hint', name: 'One Question', wager: 'Use at most one hint', test: 'hintsAtMost', at: 1, reward: 180, penalty: 100 },
  { id: 'no-loupe', name: 'Naked Eye', wager: 'Never raise the loupe', test: 'loupeAtMost', at: 0, reward: 300, penalty: 150 },
  { id: 'ink-rich', name: 'Ink Rich', wager: 'Finish with half your ink unspent', test: 'inkLeftFrac', at: 0.5, reward: 260, penalty: 130 },
  { id: 'first-blood', name: 'First Blood', wager: 'First find inside fifteen seconds', test: 'firstFindWithin', at: 15, reward: 220, penalty: 110 },
  { id: 'first-blood-2', name: 'First Blood, Swift', wager: 'First find inside eight seconds', test: 'firstFindWithin', at: 8, reward: 420, penalty: 210 },
  { id: 'streak-5', name: 'Five in a Breath', wager: 'A streak of five finds, ten seconds apart at most', test: 'bestStreak', at: 5, reward: 380, penalty: 190 },
  { id: 'streak-8', name: 'Eight in a Breath', wager: 'A streak of eight finds, ten seconds apart at most', test: 'bestStreak', at: 8, reward: 700, penalty: 320 },
  { id: 'all-kinds', name: 'Full Confession', wager: 'Find at least one of every kind on the sheet', test: 'kindsFound', at: 8, reward: 320, penalty: 160 },
  { id: 'kinds-6', name: 'Six Confessions', wager: 'Find at least six different kinds', test: 'kindsFound', at: 6, reward: 170, penalty: 90 },
  { id: 'forger-denied', name: 'Forger Denied', wager: 'He never lands a stamp', test: 'forgerStampsAtMost', at: 0, reward: 360, penalty: 180 },
  { id: 'forger-once', name: 'Once Bitten', wager: 'He lands at most one stamp', test: 'forgerStampsAtMost', at: 1, reward: 180, penalty: 100 },
  { id: 'steady', name: 'Steady Hand', wager: 'Never go forty seconds without a find', test: 'maxGapAtMost', at: 40, reward: 340, penalty: 170 },
  { id: 'steady-2', name: 'Metronome', wager: 'Never go twenty-five seconds without a find', test: 'maxGapAtMost', at: 25, reward: 620, penalty: 300 },
  { id: 'last-second', name: 'Last Second', wager: 'Finish with under twenty seconds left — and finish', test: 'timeLeftUnder', at: 20, reward: 500, penalty: 250 },
  { id: 'economist', name: 'The Economist', wager: 'No hint, no loupe, at most one wrong stamp', test: 'economist', at: 1, reward: 650, penalty: 300 },
  { id: 'purist', name: 'The Purist', wager: 'No hint, no wrong stamp, he never stamps', test: 'purist', at: 1, reward: 900, penalty: 420 },
  { id: 'sprinter', name: 'Sprinter’s Seal', wager: 'Half the sheet found in the first third of the clock', test: 'halfByFrac', at: 0.34, reward: 480, penalty: 240 },
  { id: 'closer', name: 'The Closer', wager: 'The last five finds inside thirty seconds', test: 'lastFiveWithin', at: 30, reward: 520, penalty: 260 },
  { id: 'grand-seal', name: 'The Grand Seal', wager: 'Clean, hintless, and half the clock to spare', test: 'grandSeal', at: 1, reward: 1200, penalty: 550 },
  { id: 'haste-3', name: 'Seal of Haste III', wager: 'Finish with three quarters of the clock left', test: 'timeLeftFrac', at: 0.75, reward: 900, penalty: 400 },
  { id: 'streak-12', name: 'Twelve in a Breath', wager: 'A streak of twelve finds, ten seconds apart at most', test: 'bestStreak', at: 12, reward: 1100, penalty: 500 },
  { id: 'first-blood-3', name: 'First Blood, Instant', wager: 'First find inside five seconds', test: 'firstFindWithin', at: 5, reward: 650, penalty: 300 },
  { id: 'ink-rich-2', name: 'Ink Baron', wager: 'Finish with three quarters of your ink unspent', test: 'inkLeftFrac', at: 0.75, reward: 520, penalty: 240 },
  { id: 'steady-3', name: 'Clockwork', wager: 'Never go fifteen seconds without a find', test: 'maxGapAtMost', at: 15, reward: 950, penalty: 430 },
  { id: 'last-breath', name: 'Last Breath', wager: 'Finish with under eight seconds left — and finish', test: 'timeLeftUnder', at: 8, reward: 800, penalty: 360 },
  { id: 'sprinter-2', name: 'Lightning Survey', wager: 'Half the sheet found in the first quarter of the clock', test: 'halfByFrac', at: 0.25, reward: 760, penalty: 340 },
  { id: 'closer-2', name: 'The Guillotine', wager: 'The last five finds inside eighteen seconds', test: 'lastFiveWithin', at: 18, reward: 840, penalty: 380 },
  { id: 'kinds-4', name: 'Four Confessions', wager: 'Find at least four different kinds', test: 'kindsFound', at: 4, reward: 90, penalty: 50 },
  { id: 'wrong-2', name: 'Two Smudges', wager: 'At most two wrong stamps', test: 'wrongAtMost', at: 2, reward: 110, penalty: 60 },
  { id: 'hints-2', name: 'Two Questions', wager: 'Use at most two hints', test: 'hintsAtMost', at: 2, reward: 100, penalty: 55 },
  { id: 'forger-twice', name: 'Twice Bitten', wager: 'He lands at most two stamps', test: 'forgerStampsAtMost', at: 2, reward: 90, penalty: 50 },
];

// Judges one gambit against a finished hunt record. Returns true/false.
export function settleGambit(gambit, record) {
  if (!record.finished) return false;
  switch (gambit.test) {
    case 'timeLeftFrac': return record.timeLeftFrac >= gambit.at;
    case 'wrongAtMost': return record.wrong <= gambit.at;
    case 'hintsAtMost': return record.hintsUsed <= gambit.at;
    case 'loupeAtMost': return record.loupeUses <= gambit.at;
    case 'inkLeftFrac': return record.inkLeftFrac >= gambit.at;
    case 'firstFindWithin': return record.firstFindAt !== null && record.firstFindAt <= gambit.at;
    case 'bestStreak': return record.bestStreak >= gambit.at;
    case 'kindsFound': return record.kindsFound >= gambit.at;
    case 'forgerStampsAtMost': return record.forgerStamps <= gambit.at;
    case 'maxGapAtMost': return record.maxGap <= gambit.at;
    case 'timeLeftUnder': return record.timeLeft <= gambit.at;
    case 'economist': return record.hintsUsed === 0 && record.loupeUses === 0 && record.wrong <= 1;
    case 'purist': return record.hintsUsed === 0 && record.wrong === 0 && record.forgerStamps === 0;
    case 'halfByFrac': return record.halfFoundAtFrac !== null && record.halfFoundAtFrac <= gambit.at;
    case 'lastFiveWithin': return record.lastFiveSpan !== null && record.lastFiveSpan <= gambit.at;
    case 'grandSeal': return record.wrong === 0 && record.hintsUsed === 0 && record.timeLeftFrac >= 0.5;
    default: return false;
  }
}

// The Forger Cartographer: idle too long and he stamps the sheet himself.
// Each stamp costs time and ink in plain sight; three stamps ratify the
// forgery and the examination fails.
export const FORGER = {
  name: 'The Forger Cartographer',
  maxStamps: 3,
  timeCost: 10,
  inkCost: 1,
  taunts: [
    '“A slow examiner is a generous one.” — stamped in the margin',
    '“The river was always there. Ask anyone.” — his seal, fresh',
    '“Ratify it. Nobody checks the bridges.” — third stamp imminent',
  ],
};
