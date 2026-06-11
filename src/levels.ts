import { Level, Obstacle, ObstacleType } from './types';

// Helper to generate a unique ID for obstacle
function makeId(levelId: number, index: number, type: string) {
  return `lvl_${levelId}_obs_${index}_${type}`;
}

// Handler for creating levels dynamically to stay within token limits while providing rich hand-designed content.
export const PACK_INFOS = {
  1: { title: "Pack 1 - Shallow End", desc: "Learn the ropes of holding and releasing water to clear gaps and ledges." },
  2: { title: "Pack 2 - The Currents", desc: "Ferry underneath dangerous overhead ceilings and master speed-boosting drifts." },
  3: { title: "Pack 3 - Deep Waters", desc: "Thread the needle in squeeze chambers and brace for sudden waterfall surges." },
  4: { title: "Pack 4 - Open Ocean", desc: "High stakes, narrow tolerances, and rapid combination gauntlets." }
};

// HAND-CRAFTED LEVEL CONSTRUCTIONS
export const LEVELS: Level[] = [];

// PACK 1: Shallow End (Levels 1 - 10)
// Obstacles introduced: Pit, Step/Ledge
// Levels 1-5 have simple single obstacles with generous windows.
// Levels 6-10 have tighter windows and dual combinations.

// Level 1: Groundwork (The basics of floating over a small gap)
LEVELS.push({
  id: 1,
  name: "Groundwork",
  packId: 1,
  packTitle: PACK_INFOS[1].title,
  length: 22,
  parTime: 12,
  obstacles: [
    { id: makeId(1, 0, 'pit'), type: 'pit', x: 8, width: 2.2, height: 2 },
  ]
});

// Level 2: Stepping Stones (Float over a raised ledge)
LEVELS.push({
  id: 2,
  name: "Stepping Stones",
  packId: 1,
  packTitle: PACK_INFOS[1].title,
  length: 24,
  parTime: 14,
  obstacles: [
    { id: makeId(2, 0, 'step'), type: 'step', x: 10, width: 2, height: 1.0 },
  ]
});

// Level 3: Crossing the Crevasse (A wider pit requiring a sustained hold)
LEVELS.push({
  id: 3,
  name: "Crossing the Crevasse",
  packId: 1,
  packTitle: PACK_INFOS[1].title,
  length: 28,
  parTime: 16,
  obstacles: [
    { id: makeId(3, 0, 'pit'), type: 'pit', x: 10, width: 3.5, height: 2.5 },
  ]
});

// Level 4: The Ascent (Double step ledges)
LEVELS.push({
  id: 4,
  name: "The Ascent",
  packId: 1,
  packTitle: PACK_INFOS[1].title,
  length: 30,
  parTime: 18,
  obstacles: [
    { id: makeId(4, 0, 'step'), type: 'step', x: 8, width: 1.5, height: 0.8 },
    { id: makeId(4, 1, 'step'), type: 'step', x: 16, width: 1.5, height: 1.4 },
  ]
});

// Level 5: Leap of Faith (Short gap then a step)
LEVELS.push({
  id: 5,
  name: "Leap of Faith",
  packId: 1,
  packTitle: PACK_INFOS[1].title,
  length: 32,
  parTime: 19,
  obstacles: [
    { id: makeId(5, 0, 'pit'), type: 'pit', x: 8, width: 2.0, height: 2 },
    { id: makeId(5, 1, 'step'), type: 'step', x: 18, width: 2.0, height: 1.2 },
  ]
});

// Level 6: Tight Squeeze Intro (Smaller pit, tighter landing)
LEVELS.push({
  id: 6,
  name: "Precision Floater",
  packId: 1,
  packTitle: PACK_INFOS[1].title,
  length: 32,
  parTime: 18,
  obstacles: [
    { id: makeId(6, 0, 'pit'), type: 'pit', x: 10, width: 2.8, height: 2 },
    { id: makeId(6, 1, 'step'), type: 'step', x: 19, width: 1.8, height: 1.5 },
  ]
});

// Level 7: Wave Rhythm (Alternating Pit and Step)
LEVELS.push({
  id: 7,
  name: "Wave Rhythm",
  packId: 1,
  packTitle: PACK_INFOS[1].title,
  length: 36,
  parTime: 21,
  obstacles: [
    { id: makeId(7, 0, 'step'), type: 'step', x: 8, width: 1.2, height: 1.0 },
    { id: makeId(7, 1, 'pit'), type: 'pit', x: 14, width: 2.5, height: 2 },
    { id: makeId(7, 2, 'step'), type: 'step', x: 22, width: 1.5, height: 1.3 },
  ]
});

// Level 8: Double Down (Sustained pits)
LEVELS.push({
  id: 8,
  name: "Double Down",
  packId: 1,
  packTitle: PACK_INFOS[1].title,
  length: 38,
  parTime: 22,
  obstacles: [
    { id: makeId(8, 0, 'pit'), type: 'pit', x: 10, width: 3.0, height: 2.5 },
    { id: makeId(8, 1, 'pit'), type: 'pit', x: 20, width: 3.2, height: 2.5 },
  ]
});

// Level 9: Staircase Canal (Ledges of escalating heights)
LEVELS.push({
  id: 9,
  name: "Staircase Canal",
  packId: 1,
  packTitle: PACK_INFOS[1].title,
  length: 42,
  parTime: 25,
  obstacles: [
    { id: makeId(9, 0, 'step'), type: 'step', x: 8, width: 1.5, height: 0.6 },
    { id: makeId(9, 1, 'step'), type: 'step', x: 15, width: 1.5, height: 1.2 },
    { id: makeId(9, 2, 'step'), type: 'step', x: 22, width: 1.5, height: 1.6 },
    { id: makeId(9, 3, 'pit'), type: 'pit', x: 30, width: 2.5, height: 2 },
  ]
});

// Level 10: Shallow End Finale (All core mechanics in succession)
LEVELS.push({
  id: 10,
  name: "Shallow End Finale",
  packId: 1,
  packTitle: PACK_INFOS[1].title,
  length: 46,
  parTime: 27,
  obstacles: [
    { id: makeId(10, 0, 'pit'), type: 'pit', x: 8, width: 2.5, height: 2 },
    { id: makeId(10, 1, 'step'), type: 'step', x: 16, width: 2.0, height: 1.5 },
    { id: makeId(10, 2, 'pit'), type: 'pit', x: 24, width: 3.0, height: 2.5 },
    { id: makeId(10, 3, 'step'), type: 'step', x: 33, width: 1.5, height: 1.0 },
  ]
});


// PACK 2: The Currents (Levels 11 - 20)
// Obstacles introduced: Overhead Barrier, Current Zone

// Level 11: Roof Watch (Introduction to overhead ceiling, must not raise water too much)
LEVELS.push({
  id: 11,
  name: "Roof Watch",
  packId: 2,
  packTitle: PACK_INFOS[2].title,
  length: 25,
  parTime: 13,
  obstacles: [
    { id: makeId(11, 0, 'overhead_barrier'), type: 'overhead_barrier', x: 10, width: 3.5, height: 1.5 }, // H is height above floor (clearance)
  ]
});

// Level 12: Tailwind Drift (Introduction to tailwind pushing forward, making things faster)
LEVELS.push({
  id: 12,
  name: "Tailwind Drift",
  packId: 2,
  packTitle: PACK_INFOS[2].title,
  length: 28,
  parTime: 12, // Needs less time because of +0.8 wind boost
  obstacles: [
    { id: makeId(12, 0, 'pit'), type: 'pit', x: 10, width: 2.5, height: 2 },
    { id: makeId(12, 1, 'current'), type: 'current', x: 10, width: 6.0, height: 8, direction: 'tailwind' },
  ]
});

// Level 13: Ground Crawling (Very low ceiling, water must be absolutely 0 to fit)
LEVELS.push({
  id: 13,
  name: "Ground Crawling",
  packId: 2,
  packTitle: PACK_INFOS[2].title,
  length: 30,
  parTime: 16,
  obstacles: [
    { id: makeId(13, 0, 'overhead_barrier'), type: 'overhead_barrier', x: 12, width: 4.5, height: 1.15 },
  ]
});

// Level 14: Headwind Struggle (Headwind slowing progress down, require timing)
LEVELS.push({
  id: 14,
  name: "Headwind Struggle",
  packId: 2,
  packTitle: PACK_INFOS[2].title,
  length: 32,
  parTime: 22, // Needs more time due to drag
  obstacles: [
    { id: makeId(14, 0, 'current'), type: 'current', x: 10, width: 8.0, height: 8, direction: 'headwind' },
    { id: makeId(14, 1, 'pit'), type: 'pit', x: 12, width: 2.2, height: 2 },
  ]
});

// Level 15: Low Ceiling Dip (Pit directly before a low ceiling, rise then immediate drop)
LEVELS.push({
  id: 15,
  name: "Low Ceiling Dip",
  packId: 2,
  packTitle: PACK_INFOS[2].title,
  length: 34,
  parTime: 18,
  obstacles: [
    { id: makeId(15, 0, 'pit'), type: 'pit', x: 10, width: 2.2, height: 2 },
    { id: makeId(15, 1, 'overhead_barrier'), type: 'overhead_barrier', x: 15, width: 3.5, height: 1.4 },
  ]
});

// Level 16: Speed Gate (Tailwind boost into immediate step ledge)
LEVELS.push({
  id: 16,
  name: "Speed Gate",
  packId: 2,
  packTitle: PACK_INFOS[2].title,
  length: 36,
  parTime: 16,
  obstacles: [
    { id: makeId(16, 0, 'current'), type: 'current', x: 10, width: 8.0, height: 8, direction: 'tailwind' },
    { id: makeId(16, 1, 'step'), type: 'step', x: 19, width: 1.5, height: 1.4 },
  ]
});

// Level 17: Claustrophobia (Alternating high steps and low ceilings)
LEVELS.push({
  id: 17,
  name: "Claustrophobia",
  packId: 2,
  packTitle: PACK_INFOS[2].title,
  length: 40,
  parTime: 23,
  obstacles: [
    { id: makeId(17, 0, 'overhead_barrier'), type: 'overhead_barrier', x: 8, width: 2.5, height: 1.25 },
    { id: makeId(17, 1, 'step'), type: 'step', x: 14, width: 2.0, height: 1.3 },
    { id: makeId(17, 2, 'overhead_barrier'), type: 'overhead_barrier', x: 21, width: 3.0, height: 1.2 },
    { id: makeId(17, 3, 'pit'), type: 'pit', x: 28, width: 2.5, height: 2 },
  ]
});

// Level 18: Backdraft (Headwind pushing into a pit)
LEVELS.push({
  id: 18,
  name: "Backdraft",
  packId: 2,
  packTitle: PACK_INFOS[2].title,
  length: 38,
  parTime: 24,
  obstacles: [
    { id: makeId(18, 0, 'current'), type: 'current', x: 8, width: 12.0, height: 8, direction: 'headwind' },
    { id: makeId(18, 1, 'pit'), type: 'pit', x: 14, width: 3.2, height: 2 },
  ]
});

// Level 19: Tidal Wave (Hold water high with tailwind, then dump it before bridge)
LEVELS.push({
  id: 19,
  name: "Tidal Swell",
  packId: 2,
  packTitle: PACK_INFOS[2].title,
  length: 42,
  parTime: 20,
  obstacles: [
    { id: makeId(19, 0, 'pit'), type: 'pit', x: 8, width: 4.0, height: 2.5 },
    { id: makeId(19, 1, 'current'), type: 'current', x: 8, width: 4.0, height: 8, direction: 'tailwind' },
    { id: makeId(19, 2, 'overhead_barrier'), type: 'overhead_barrier', x: 17, width: 3.5, height: 1.15 },
    { id: makeId(19, 3, 'step'), type: 'step', x: 25, width: 2.0, height: 1.2 },
  ]
});

// Level 20: Stormy Passage (Currents pack finale)
LEVELS.push({
  id: 20,
  name: "Stormy Passage",
  packId: 2,
  packTitle: PACK_INFOS[2].title,
  length: 45,
  parTime: 24,
  obstacles: [
    { id: makeId(20, 0, 'overhead_barrier'), type: 'overhead_barrier', x: 8, width: 2.5, height: 1.35 },
    { id: makeId(20, 1, 'current'), type: 'current', x: 13, width: 8.0, height: 8, direction: 'tailwind' },
    { id: makeId(20, 2, 'pit'), type: 'pit', x: 14, width: 3.0, height: 2 },
    { id: makeId(20, 3, 'overhead_barrier'), type: 'overhead_barrier', x: 22, width: 3.5, height: 1.2 },
    { id: makeId(20, 4, 'step'), type: 'step', x: 30, width: 1.8, height: 1.5 },
  ]
});


// PACK 3: Deep Waters (Levels 21 - 30)
// Obstacles introduced: Squeeze, Waterfall Hazard

// Level 21: Thread the Needle (First Squeeze obstacle: pit below + low ceiling above. Tolerance +/- 0.3)
LEVELS.push({
  id: 21,
  name: "Thread the Needle",
  packId: 3,
  packTitle: PACK_INFOS[3].title,
  length: 25,
  parTime: 14,
  obstacles: [
    { id: makeId(21, 0, 'squeeze'), type: 'squeeze', x: 10, width: 3.0, height: 1.6 }, // Height is center gap or ceiling clearance
  ]
});

// Level 22: Cascade (First Waterfall hazard: walkthrough trig spikes water by +3.0 units, pre-lower or drown)
LEVELS.push({
  id: 22,
  name: "Cascade Alert",
  packId: 3,
  packTitle: PACK_INFOS[3].title,
  length: 26,
  parTime: 14,
  obstacles: [
    { id: makeId(22, 0, 'waterfall'), type: 'waterfall', x: 11, width: 1.5, height: 3.0 },
  ]
});

// Level 23: Tunnel of Love (Two consecutive squeezes)
LEVELS.push({
  id: 23,
  name: "Tunnel Squeeze",
  packId: 3,
  packTitle: PACK_INFOS[3].title,
  length: 32,
  parTime: 18,
  obstacles: [
    { id: makeId(23, 0, 'squeeze'), type: 'squeeze', x: 10, width: 2.5, height: 1.5 },
    { id: makeId(23, 1, 'squeeze'), type: 'squeeze', x: 18, width: 2.5, height: 1.5 },
  ]
});

// Level 24: Pre-emptive Downpour (Waterfall hazard right before a step)
LEVELS.push({
  id: 24,
  name: "Pre-emptive Downpour",
  packId: 3,
  packTitle: PACK_INFOS[3].title,
  length: 32,
  parTime: 17,
  obstacles: [
    { id: makeId(24, 0, 'waterfall'), type: 'waterfall', x: 10, width: 1.5, height: 3.0 },
    { id: makeId(24, 1, 'step'), type: 'step', x: 16, width: 2.0, height: 1.4 },
  ]
});

// Level 25: The Lock Room (Squeeze with tailwind pushing you through quickly)
LEVELS.push({
  id: 25,
  name: "The Lock Room",
  packId: 3,
  packTitle: PACK_INFOS[3].title,
  length: 34,
  parTime: 15,
  obstacles: [
    { id: makeId(25, 0, 'current'), type: 'current', x: 8, width: 6.0, height: 8, direction: 'tailwind' },
    { id: makeId(25, 1, 'squeeze'), type: 'squeeze', x: 9, width: 3.5, height: 1.6 },
  ]
});

// Level 26: Double Surge (Two consecutive waterfall alerts)
LEVELS.push({
  id: 26,
  name: "Double Surge",
  packId: 3,
  packTitle: PACK_INFOS[3].title,
  length: 36,
  parTime: 20,
  obstacles: [
    { id: makeId(26, 0, 'waterfall'), type: 'waterfall', x: 10, width: 1.0, height: 3.0 },
    { id: makeId(26, 1, 'waterfall'), type: 'waterfall', x: 18, width: 1.0, height: 3.0 },
    { id: makeId(26, 2, 'pit'), type: 'pit', x: 23, width: 2.0, height: 2 },
  ]
});

// Level 27: Squeeze of Squeezes (Long, narrow squeezer chamber)
LEVELS.push({
  id: 27,
  name: "Abyssal Squeeze",
  packId: 3,
  packTitle: PACK_INFOS[3].title,
  length: 35,
  parTime: 19,
  obstacles: [
    { id: makeId(27, 0, 'squeeze'), type: 'squeeze', x: 11, width: 5.5, height: 1.45 },
  ]
});

// Level 28: Rapid Downpour (Headwind dragging you directly under a waterfall)
LEVELS.push({
  id: 28,
  name: "Rapid Downpour",
  packId: 3,
  packTitle: PACK_INFOS[3].title,
  length: 36,
  parTime: 21,
  obstacles: [
    { id: makeId(28, 0, 'current'), type: 'current', x: 8, width: 10.0, height: 8, direction: 'headwind' },
    { id: makeId(28, 1, 'waterfall'), type: 'waterfall', x: 11, width: 1.5, height: 3.0 },
    { id: makeId(28, 2, 'pit'), type: 'pit', x: 17, width: 2.5, height: 2 },
  ]
});

// Level 29: Squeeze Descent (Steps after squeeze)
LEVELS.push({
  id: 29,
  name: "Pressure Valve",
  packId: 3,
  packTitle: PACK_INFOS[3].title,
  length: 38,
  parTime: 21,
  obstacles: [
    { id: makeId(29, 0, 'squeeze'), type: 'squeeze', x: 10, width: 3.2, height: 1.5 },
    { id: makeId(29, 1, 'step'), type: 'step', x: 18, width: 1.5, height: 1.2 },
    { id: makeId(29, 2, 'overhead_barrier'), type: 'overhead_barrier', x: 24, width: 2.5, height: 1.3 },
  ]
});

// Level 30: Deep Waters Finale (Squeeze and waterfalls combined)
LEVELS.push({
  id: 30,
  name: "Abyssal Gauntlet",
  packId: 3,
  packTitle: PACK_INFOS[3].title,
  length: 44,
  parTime: 25,
  obstacles: [
    { id: makeId(30, 0, 'squeeze'), type: 'squeeze', x: 9, width: 3.0, height: 1.5 },
    { id: makeId(30, 1, 'waterfall'), type: 'waterfall', x: 17, width: 1.2, height: 3.0 },
    { id: makeId(30, 2, 'squeeze'), type: 'squeeze', x: 23, width: 3.0, height: 1.55 },
    { id: makeId(30, 3, 'pit'), type: 'pit', x: 31, width: 2.5, height: 2 },
  ]
});


// PACK 4: Open Ocean (Levels 31 - 40)
// Obstacles introduced: Combination of everything, tightest windows (+/- 0.2 units), consecutive waterfalls

// Helper to add levels 31 to 40
for (let i = 31; i <= 40; i++) {
  let name = "";
  let length = 45;
  let parTime = 26;
  let obstacles: Obstacle[] = [];

  switch (i) {
    case 31:
      name = "Whirlpool Gateway";
      length = 40;
      parTime = 20;
      obstacles = [
        { id: makeId(31, 0, 'current'), type: 'current', x: 8, width: 12.0, height: 8, direction: 'tailwind' },
        { id: makeId(31, 1, 'pit'), type: 'pit', x: 10, width: 2.8, height: 2 },
        { id: makeId(31, 2, 'overhead_barrier'), type: 'overhead_barrier', x: 16, width: 3.0, height: 1.3 },
        { id: makeId(31, 3, 'step'), type: 'step', x: 24, width: 1.5, height: 1.4 }
      ];
      break;
    case 32:
      name = "Subsea Squeeze";
      length = 42;
      parTime = 22;
      obstacles = [
        { id: makeId(32, 0, 'squeeze'), type: 'squeeze', x: 10, width: 4.0, height: 1.4 },
        { id: makeId(32, 1, 'current'), type: 'current', x: 18, width: 8.0, height: 8, direction: 'headwind' },
        { id: makeId(32, 2, 'pit'), type: 'pit', x: 20, width: 3.0, height: -2 }
      ];
      break;
    case 33:
      name = "Triple Threat";
      length = 42;
      parTime = 22;
      obstacles = [
        { id: makeId(33, 0, 'waterfall'), type: 'waterfall', x: 8, width: 1.0, height: 3.0 },
        { id: makeId(33, 1, 'waterfall'), type: 'waterfall', x: 15, width: 1.0, height: 3.0 },
        { id: makeId(33, 2, 'waterfall'), type: 'waterfall', x: 22, width: 1.0, height: 3.0 },
        { id: makeId(33, 3, 'overhead_barrier'), type: 'overhead_barrier', x: 27, width: 3.0, height: 1.2 }
      ];
      break;
    case 34:
      name = "Lagoon Dash";
      length = 44;
      parTime = 18;
      obstacles = [
        { id: makeId(34, 0, 'current'), type: 'current', x: 8, width: 15.0, height: 8, direction: 'tailwind' },
        { id: makeId(34, 1, 'step'), type: 'step', x: 11, width: 1.2, height: 1.3 },
        { id: makeId(34, 2, 'overhead_barrier'), type: 'overhead_barrier', x: 17, width: 2.2, height: 1.2 },
        { id: makeId(34, 3, 'squeeze'), type: 'squeeze', x: 24, width: 2.5, height: 1.5 }
      ];
      break;
    case 35:
      name = "Maelstrom Crossing";
      length = 44;
      parTime = 25;
      obstacles = [
        { id: makeId(35, 0, 'current'), type: 'current', x: 8, width: 10.0, height: 8, direction: 'headwind' },
        { id: makeId(35, 1, 'squeeze'), type: 'squeeze', x: 11, width: 3.0, height: 1.4 },
        { id: makeId(35, 2, 'waterfall'), type: 'waterfall', x: 18, width: 1.0, height: 3.0 },
        { id: makeId(35, 3, 'step'), type: 'step', x: 24, width: 2.0, height: 1.5 }
      ];
      break;
    case 36:
      name = "Perfect Synchronization";
      length = 46;
      parTime = 24;
      obstacles = [
        { id: makeId(36, 0, 'overhead_barrier'), type: 'overhead_barrier', x: 8, width: 2.5, height: 1.25 },
        { id: makeId(36, 1, 'waterfall'), type: 'waterfall', x: 14, width: 1.0, height: 3.0 },
        { id: makeId(36, 2, 'squeeze'), type: 'squeeze', x: 19, width: 3.0, height: 1.45 },
        { id: makeId(36, 3, 'current'), type: 'current', x: 25, width: 8.0, height: 8, direction: 'tailwind' },
        { id: makeId(36, 4, 'pit'), type: 'pit', x: 26, width: 3.5, height: 2 }
      ];
      break;
    case 37:
      name = "Eye of the Hurricane";
      length = 48;
      parTime = 28;
      obstacles = [
        { id: makeId(37, 0, 'squeeze'), type: 'squeeze', x: 10, width: 2.5, height: 1.4 },
        { id: makeId(37, 1, 'waterfall'), type: 'waterfall', x: 16, width: 1.2, height: 3.0 },
        { id: makeId(37, 2, 'squeeze'), type: 'squeeze', x: 21, width: 2.5, height: 1.4 },
        { id: makeId(37, 3, 'waterfall'), type: 'waterfall', x: 28, width: 1.2, height: 3.0 },
        { id: makeId(37, 4, 'step'), type: 'step', x: 33, width: 1.5, height: 1.45 }
      ];
      break;
    case 38:
      name = "Tidal Friction";
      length = 48;
      parTime = 29;
      obstacles = [
        { id: makeId(38, 0, 'current'), type: 'current', x: 8, width: 24.0, height: 8, direction: 'headwind' },
        { id: makeId(38, 1, 'pit'), type: 'pit', x: 10, width: 2.5, height: 2 },
        { id: makeId(38, 2, 'step'), type: 'step', x: 16, width: 1.5, height: 1.4 },
        { id: makeId(38, 3, 'overhead_barrier'), type: 'overhead_barrier', x: 21, width: 3.0, height: 1.3 },
        { id: makeId(38, 4, 'squeeze'), type: 'squeeze', x: 28, width: 2.8, height: 1.5 }
      ];
      break;
    case 39:
      name = "Ocean Abyss";
      length = 50;
      parTime = 27;
      obstacles = [
        { id: makeId(39, 0, 'pit'), type: 'pit', x: 8, width: 3.5, height: 2.5 },
        { id: makeId(39, 1, 'squeeze'), type: 'squeeze', x: 15, width: 3.0, height: 1.4 },
        { id: makeId(39, 2, 'current'), type: 'current', x: 18, width: 12.0, height: 8, direction: 'tailwind' },
        { id: makeId(39, 3, 'waterfall'), type: 'waterfall', x: 21, width: 1.0, height: 3.0 },
        { id: makeId(39, 4, 'overhead_barrier'), type: 'overhead_barrier', x: 26, width: 3.0, height: 1.2 },
        { id: makeId(39, 5, 'step'), type: 'step', x: 33, width: 1.5, height: 1.5 }
      ];
      break;
    case 40:
      name = "Tide Master Gauntlet";
      length = 55;
      parTime = 32;
      obstacles = [
        { id: makeId(40, 0, 'squeeze'), type: 'squeeze', x: 8, width: 3.0, height: 1.4 },
        { id: makeId(40, 1, 'current'), type: 'current', x: 13, width: 8.0, height: 8, direction: 'headwind' },
        { id: makeId(40, 2, 'pit'), type: 'pit', x: 14, width: 3.0, height: 2 },
        { id: makeId(40, 3, 'waterfall'), type: 'waterfall', x: 22, width: 1.2, height: 3.0 },
        { id: makeId(40, 4, 'overhead_barrier'), type: 'overhead_barrier', x: 26, width: 4.0, height: 1.25 },
        { id: makeId(40, 5, 'current'), type: 'current', x: 32, width: 10.0, height: 8, direction: 'tailwind' },
        { id: makeId(40, 6, 'squeeze'), type: 'squeeze', x: 33, width: 3.0, height: 1.45 },
        { id: makeId(40, 7, 'step'), type: 'step', x: 40, width: 2.0, height: 1.5 }
      ];
      break;
  }

  LEVELS.push({
    id: i,
    name,
    packId: 4,
    packTitle: PACK_INFOS[4].title,
    length,
    parTime,
    obstacles
  });
}

// ENDLESS MODE PROCEDURAL GENERATOR CHUNKS
// Each chunk is exactly 10 units wide.
export interface EndlessChunk {
  width: number;
  obstacles: Omit<Obstacle, 'id'>[];
}

export const ENDLESS_CHUNKS: EndlessChunk[] = [
  // Flat clear ground
  { width: 10, obstacles: [] },
  
  // Basic Pit
  { width: 10, obstacles: [{ type: 'pit', x: 3, width: 2.5, height: 2 }] },
  
  // Ledge / Step
  { width: 10, obstacles: [{ type: 'step', x: 3, width: 2.0, height: 1.2 }] },
  
  // Overhead barrier
  { width: 10, obstacles: [{ type: 'overhead_barrier', x: 3, width: 3.2, height: 1.4 }] },
  
  // Currents
  { width: 10, obstacles: [
    { type: 'current', x: 1, width: 8.0, height: 8, direction: 'tailwind' },
    { type: 'pit', x: 3, width: 2.2, height: 2 }
  ]},
  
  { width: 10, obstacles: [
    { type: 'current', x: 1, width: 8.0, height: 8, direction: 'headwind' },
    { type: 'step', x: 4, width: 1.5, height: 1.0 }
  ]},
  
  // Waterfall Surge
  { width: 10, obstacles: [
    { type: 'waterfall', x: 3, width: 1.2, height: 3.0 },
    { type: 'step', x: 6, width: 1.5, height: 1.2 }
  ]},
  
  // Squeeze
  { width: 10, obstacles: [{ type: 'squeeze', x: 2.5, width: 3.5, height: 1.5 }] },
  
  // Hard squeeze + current combination
  { width: 10, obstacles: [
    { type: 'current', x: 1, width: 8.0, height: 8, direction: 'tailwind' },
    { type: 'squeeze', x: 3, width: 4.0, height: 1.4 }
  ]},

  // Double hazard
  { width: 10, obstacles: [
    { type: 'waterfall', x: 2, width: 1.0, height: 3.0 },
    { type: 'overhead_barrier', x: 5, width: 3.0, height: 1.2 }
  ]}
];

// Generates the next sequential endless obstacle set shifted by current width
export function generateEndlessSegment(startX: number, difficultyIndex: number): Obstacle[] {
  // Select chunk based on difficulty
  // Higher difficulty selects higher weight harder chunks
  let selectedChunk: EndlessChunk;
  if (difficultyIndex < 3) {
    // Easy: Flat, Pit, Step
    const easyPool = [0, 0, 1, 1, 2, 2, 3];
    const index = easyPool[Math.floor(Math.random() * easyPool.length)];
    selectedChunk = ENDLESS_CHUNKS[index];
  } else if (difficultyIndex < 8) {
    // Medium: Adds overheads and currents
    const medPool = [1, 2, 3, 4, 5, 6];
    const index = medPool[Math.floor(Math.random() * medPool.length)];
    selectedChunk = ENDLESS_CHUNKS[index];
  } else {
    // Hard: Squeezes, combination hazards
    const hardPool = [4, 5, 6, 7, 8, 9];
    const index = hardPool[Math.floor(Math.random() * hardPool.length)];
    selectedChunk = ENDLESS_CHUNKS[index];
  }

  // Shift obstacles by startX
  return selectedChunk.obstacles.map((obs, idx) => ({
    ...obs,
    id: `endless_${startX}_${idx}_${obs.type}`,
    x: startX + obs.x
  }));
}
