export type ObstacleType = 'pit' | 'step' | 'overhead_barrier' | 'squeeze' | 'current' | 'waterfall';

export interface Obstacle {
  id: string;
  type: ObstacleType;
  x: number;          // Left edge coordinate in units
  width: number;      // Width in units
  height: number;     // Height in units (e.g. height of ledge or ceiling opening)
  y?: number;         // Optional specific Y coordinate
  direction?: 'tailwind' | 'headwind'; // For currents
  waveColor?: string; // Optional indicator
}

export interface Level {
  id: number;
  name: string;
  packId: number;     // 1: Shallow End, 2: The Current, 3: Deep Waters, 4: Open Ocean
  packTitle: string;
  length: number;     // Level length in units (home door is at length - 2)
  parTime: number;    // Par completion time in seconds
  obstacles: Obstacle[];
}

export interface LevelProgress {
  levelId: number;
  unlocked: boolean;
  completed: boolean;
  bestTime?: number;
  stars?: number;
}

export interface TunableValues {
  figure_walk_speed: number;
  figure_float_speed: number;
  water_rise_rate: number;
  water_fall_rate: number;
  water_rise_accel: number;
  water_fall_decel: number;
  water_max_level: number;
  breath_max_seconds: number;
  breath_drain_rate: number;
  star_2_breath_threshold: number;  // For 3 stars: breath remaining >= 75% AND time <= 120%
  star_par_time_multiplier: number; // For 3 stars par multiplier: 1.2
  current_tailwind_speed: number;
  current_headwind_speed: number;
  waterfall_force_rise: number;
  endless_difficulty_rate: number;
  game_enabled: boolean;
}

export const INITIAL_TUNABLE_VALUES: TunableValues = {
  figure_walk_speed: 2.0,
  figure_float_speed: 1.4,
  water_rise_rate: 3.0,
  water_fall_rate: 2.0,
  water_rise_accel: 0.5,
  water_fall_decel: 0.3,
  water_max_level: 8.0,
  breath_max_seconds: 4.0,
  breath_drain_rate: 1.0,
  star_2_breath_threshold: 0.75, // 75%
  star_par_time_multiplier: 1.20, // 120%
  current_tailwind_speed: 0.8,
  current_headwind_speed: 0.8,
  waterfall_force_rise: 3.0,
  endless_difficulty_rate: 0.05,
  game_enabled: true
};

export type ScreenType = 'main_menu' | 'level_select' | 'gameplay' | 'maintenance';
