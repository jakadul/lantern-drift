// Tunable numbers for Lantern Drift: one place for every balance and layout constant.
export const VIEW = { w: 1280, h: 720 };

export const SHIP = {
  turnRate: 4.6,        // rad/s the nose can swing toward the mouse
  mainThrust: 300,      // u/s^2 from the main engine
  retroThrust: 170,
  strafeThrust: 120,
  boostFactor: 1.9,
  maxSpeed: 640,
  radius: 15,
  fuelPerSecond: 4.2,   // burned while the main engine fires
  boostFuelFactor: 2.6,
  strafeFuel: 1.0,
};

export const START = { fuel: 100, hull: 100, supplies: 100, data: 40, ore: 0 };

export const RULES = {
  suppliesPerSecond: 0.1,      // the clock: about 16 minutes of crew supplies
  scanFuelCost: 1.5,
  scanDuration: 1.25,
  scanCooldown: 2.0,
  baseScanRange: 900,
  surveySpeed: 120,            // ship must be slower than this inside a survey ring
  surveyTime: 2.0,
  dockSpeed: 90,
  mineRange: 330,
  mineRate: 1.0,               // asteroid hp per second of beam
  oreFuel: 5,                  // fuel handed back by each rock cracked open
  atlasGoal: 16,               // sites to chart for the atlas victory
  gravityScale: 1.0,
  crashSpeed: 70,
};

export const PRICES = {
  fuel: 1,        // data per fuel unit
  hull: 2,        // data per hull point
  supplies: 1,    // data per supply unit
  ore: 6,         // data paid per ore
};

export const UPGRADES = [
  { id: 'tank', label: 'Fuel tank', note: '+30 capacity', cost: [90, 150, 240], max: 3 },
  { id: 'scanner', label: 'Deep scanner', note: '+450 range', cost: [80, 140, 220], max: 3 },
  { id: 'engine', label: 'Ion engine', note: '+18% thrust, -10% burn', cost: [100, 170, 260], max: 3 },
];

export const RANKS = [
  { at: 0, name: 'Cadet' },
  { at: 150, name: 'Scout' },
  { at: 400, name: 'Wayfinder' },
  { at: 800, name: 'Pathfinder' },
  { at: 1400, name: 'Cartographer' },
  { at: 2200, name: 'Lanternbearer' },
];

export const COLORS = {
  ink: '#e8f3ff',
  dim: '#8fa6c2',
  panel: 'rgba(6,12,24,0.78)',
  panelEdge: 'rgba(120,190,255,0.45)',
  fuel: '#ffb347',
  hull: '#ff6b6b',
  supplies: '#7de0a6',
  data: '#7ad7ff',
  ore: '#c9a5ff',
  warn: '#ff5a5a',
  gold: '#ffd76a',
};
