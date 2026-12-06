// Tunables for Stellar Drift: one place for every number the world and renderer share.
// The field is bigger than the screen; the camera follows the survey ship around it.
export const VIEW = { width: 1280, height: 800 };
export const FIELD = { width: 2400, height: 1600 };
export const STEP = 1 / 60;
export const SHIP = {
  radius: 14,
  thrust: 300,
  maxSpeed: 340,
  drag: 0.4,
  fuelMax: 100,
  hullMax: 100,
  fuelBurn: 5,
  surveyTime: 1.2,
  surveyRange: 110,
};
export const SCORE = { survey: 150, ore: 25, data: 40, sectorBonus: 200 };
export const BEST_KEY = 'stellar-drift-best';
export const PLANET_NAMES = [
  'Veyra', 'Kessho', 'Talmar', 'Iolanthe', 'Durnok', 'Sable-9', 'Meridian', 'Ostran',
  'Pell', 'Nyxara', 'Corvin', 'Halcyon', 'Zereth', 'Mira-2', 'Ondine', 'Varkas',
];
export const PLANET_HUES = [210, 28, 150, 280, 0, 45, 190, 320, 95, 240, 15, 170];
export const LOG_LINES = 6;
