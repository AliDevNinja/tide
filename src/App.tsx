import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sliders, 
  RotateCcw, 
  Check, 
  Smartphone, 
  HelpCircle, 
  Info,
  Layers,
  Sparkles,
  Zap
} from 'lucide-react';
import { ScreenType, LevelProgress, TunableValues, INITIAL_TUNABLE_VALUES } from './types';
import { LEVELS } from './levels';
import { audio } from './audio';
import MainMenu from './components/MainMenu';
import LevelSelect from './components/LevelSelect';
import GameCanvas from './components/GameCanvas';

export default function App() {
  const [screen, setScreen] = useState<ScreenType>('main_menu');
  const [selectedLevelId, setSelectedLevelId] = useState<number | null>(null);
  
  // High scores and level progress states
  const [completedLevels, setCompletedLevels] = useState<Record<number, { completed: boolean; stars: number; bestTime?: number; timeTrialBeaten?: boolean }>>({});
  const [endlessHighScore, setEndlessHighScore] = useState<number>(0);
  const [isTimeTrial, setIsTimeTrial] = useState<boolean>(false);

  // Tunable simulation config (Remote Config Simulator!)
  const [tunables, setTunables] = useState<TunableValues>(INITIAL_TUNABLE_VALUES);
  const [showConfigPanel, setShowConfigPanel] = useState(false);

  // Load progress on initial layout mount
  useEffect(() => {
    try {
      const savedProgress = localStorage.getItem('tide_completed_levels');
      if (savedProgress) {
        setCompletedLevels(JSON.parse(savedProgress));
      } else {
        // Mock default unlock progress with Level 1 clear to get started on refresh
        const initial = {
          1: { completed: false, stars: 0 }
        };
        setCompletedLevels(initial);
      }

      const savedEndless = localStorage.getItem('tide_endless_highscore');
      if (savedEndless) {
        setEndlessHighScore(parseInt(savedEndless, 10));
      }

      // Check simulated remote config killswitch
      if (!tunables.game_enabled) {
        setScreen('maintenance');
      }

    } catch (e) {
      console.error("Failed to load local game progress:", e);
    }
  }, []);

  const saveProgress = (newProgress: Record<number, { completed: boolean; stars: number; bestTime?: number; timeTrialBeaten?: boolean }>) => {
    setCompletedLevels(newProgress);
    localStorage.setItem('tide_completed_levels', JSON.stringify(newProgress));
  };

  const handleLevelClear = (levelId: number, stars: number, time: number, timeTrialSuccess?: boolean) => {
    const existing = completedLevels[levelId];
    const bestT = existing?.bestTime ? Math.min(existing.bestTime, time) : time;
    const maxStars = existing?.stars ? Math.max(existing.stars, stars) : stars;
    const ttBeaten = existing?.timeTrialBeaten || !!timeTrialSuccess;

    const nextProgress = {
      ...completedLevels,
      [levelId]: {
        completed: true,
        stars: maxStars,
        bestTime: bestT,
        timeTrialBeaten: ttBeaten
      }
    };

    // Unlock next level automatically in structure
    const nextId = levelId + 1;
    if (LEVELS.some(l => l.id === nextId) && !nextProgress[nextId]) {
      nextProgress[nextId] = { completed: false, stars: 0 };
    }

    saveProgress(nextProgress);
    
    // Go back to Level Select automatically to advance
    setScreen('level_select');
  };

  const handleUpdateEndlessScore = (meters: number) => {
    if (meters > endlessHighScore) {
      setEndlessHighScore(meters);
      localStorage.setItem('tide_endless_highscore', meters.toString());
    }
  };

  // Adjust parameter values live inside the GDD simulation controller
  const handleTweakValue = (key: keyof TunableValues, val: number | boolean) => {
    const updated = { ...tunables, [key]: val };
    setTunables(updated);
    
    // Save updated to standard static tuning module
    Object.assign(INITIAL_TUNABLE_VALUES, updated);

    if (key === 'game_enabled') {
      if (!val) setScreen('maintenance');
      else setScreen('main_menu');
    }
  };

  const resetAllProgress = () => {
    if(confirm("This will erase all levels progress and endless scores. Continue?")) {
      audio.playSFX('ui_click');
      const reset = { 1: { completed: false, stars: 0 } };
      setCompletedLevels(reset);
      setEndlessHighScore(0);
      localStorage.removeItem('tide_completed_levels');
      localStorage.removeItem('tide_endless_highscore');
    }
  };

  const currentLevelData = selectedLevelId ? LEVELS.find(l => l.id === selectedLevelId) || null : null;

  return (
    <div className="w-screen h-screen min-h-screen bg-slate-950 flex items-center justify-center font-sans overflow-hidden p-0 sm:p-4 text-slate-800" id="main-sandbox-view">
      
      {/* Immersive Glowing Background Effects */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-tr from-cyan-600/10 to-teal-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to-bl from-rose-600/5 to-cyan-600/5 rounded-full blur-[140px] pointer-events-none" />

      {/* Main Container Layout */}
      <div className="w-full h-full max-w-5xl flex flex-col md:flex-row items-center justify-center gap-6 relative z-10 p-2 sm:p-0">
        
        {/* Left column / side console (Static instructions + live config on Desktop) */}
        <div className="w-full md:w-[320px] shrink-0 self-center hidden md:flex flex-col gap-4 text-white p-2">
          
          <div className="flex items-center gap-2" id="console-header">
            <span className="p-1 px-2.2 text-[9px] font-mono bg-cyan-500 rounded-full text-slate-950 font-bold uppercase tracking-widest leading-none">
              TIDE OS
            </span>
            <h2 className="text-sm font-black tracking-widest uppercase text-slate-300">
              DEVELOPER CONTROL
            </h2>
          </div>

          <p className="text-[11px] text-slate-400 font-medium leading-relaxed -mt-1.5 pb-2 border-b border-white/5">
            You are operating the sandbox container. Simulate A/B test parameters dynamically on the right console panel.
          </p>

          <div className="flex flex-col gap-3.5 mt-2" id="tunes-list-compact">
            <h4 className="text-[10px] font-mono tracking-widest text-slate-500 font-extrabold uppercase flex items-center gap-2">
              <Layers className="w-3.5 h-3.5" />
              GAMEPLAY METRIC DEFAULTS
            </h4>
            
            <ul className="flex flex-col gap-2.5 text-[11px] text-slate-300 font-bold">
              <li className="flex justify-between items-center bg-white/5 p-2 rounded-xl border border-white/5">
                <span className="text-slate-400 font-semibold">Walk Speed</span>
                <span className="font-mono text-cyan-400">{tunables.figure_walk_speed} u/s</span>
              </li>
              <li className="flex justify-between items-center bg-white/5 p-2 rounded-xl border border-white/5">
                <span className="text-slate-400 font-semibold">Max Submergence</span>
                <span className="font-mono text-rose-400">{tunables.breath_max_seconds}s limit</span>
              </li>
              <li className="flex justify-between items-center bg-white/5 p-2 rounded-xl border border-white/5">
                <span className="text-slate-400 font-semibold">Water Rate</span>
                <span className="font-mono text-cyan-400">+{tunables.water_rise_rate} u/s</span>
              </li>
            </ul>
          </div>

          {/* Wipe button */}
          <button 
            onClick={resetAllProgress}
            className="mt-4 px-4 py-3 bg-white/5 hover:bg-rose-500/10 border border-white/10 hover:border-rose-500/30 rounded-xl text-rose-400 text-xs font-bold tracking-widest uppercase transition-colors flex items-center justify-center gap-2 focus:outline-none cursor-pointer"
            id="wipe-progress-btn"
          >
            <RotateCcw className="w-4 h-4" />
            WIPE SAVE PROGRESS
          </button>
        </div>

        {/* Center phone simulator wrapping viewport area */}
        <div className="relative w-full max-w-[360px] h-full max-h-[720px] rounded-[40px] border-[10px] border-slate-900 bg-slate-950 shadow-2xl overflow-hidden aspect-[9/16] shrink-0" id="virtual-phone-simulator">
          
          {/* Top Notch Dynamic Island */}
          <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-28 h-5.5 bg-black rounded-2xl z-40 flex items-center justify-center pointer-events-none border border-white/5">
            <div className="w-2.5 h-2.5 rounded-full bg-slate-900 absolute right-4" />
            <span className="text-[10px] text-teal-400 font-mono tracking-widest font-bold">TIDE</span>
          </div>

          {/* Active Screen Routers */}
          <div className="w-full h-full relative z-10 rect-inner-frame">
            <AnimatePresence mode="wait">
              {screen === 'main_menu' && (
                <motion.div
                  key="main_menu"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="w-full h-full"
                >
                  <MainMenu onPlay={() => setScreen('level_select')} />
                </motion.div>
              )}

              {screen === 'level_select' && (
                <motion.div
                  key="level_select"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="w-full h-full"
                >
                  <LevelSelect 
                    onBack={() => setScreen('main_menu')}
                    onSelectLevel={(levelId) => {
                      setSelectedLevelId(levelId);
                      setScreen('gameplay');
                    }}
                    onSelectEndless={() => {
                      setSelectedLevelId(null);
                      setScreen('gameplay');
                    }}
                    completedLevels={completedLevels}
                    endlessHighScore={endlessHighScore}
                    isTimeTrial={isTimeTrial}
                    onToggleTimeTrial={(enabled) => setIsTimeTrial(enabled)}
                  />
                </motion.div>
              )}

              {screen === 'gameplay' && (
                <motion.div
                  key="gameplay"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="w-full h-full"
                >
                  <GameCanvas 
                    level={currentLevelData}
                    isTimeTrial={isTimeTrial}
                    onExit={() => setScreen('level_select')}
                    onWin={handleLevelClear}
                    onUpdateEndlessScore={handleUpdateEndlessScore}
                    bestTime={selectedLevelId ? completedLevels[selectedLevelId]?.bestTime : undefined}
                    endlessHighScore={endlessHighScore}
                    tunables={tunables}
                  />
                </motion.div>
              )}

              {screen === 'maintenance' && (
                <motion.div
                  key="maintenance"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="w-full h-full bg-slate-950 text-white flex flex-col justify-center items-center p-6 text-center"
                >
                  <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-2xl flex items-center justify-center mb-6">
                    <Info className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-black tracking-widest uppercase">
                    UNDER MAINTENANCE
                  </h3>
                  <p className="text-xs text-slate-400 mt-2 max-w-[240px] leading-relaxed">
                    The game administrator has toggled ‘game_enabled’ to false via Firebase Remote Config.
                  </p>
                  <span className="text-[10px] font-mono text-cyan-500 mt-8 font-bold tracking-widest uppercase">
                    PORT 3000 OFFLINE STATUS
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right column / Live Tunables Parameter panel (Section 9) on Desktop */}
        <div className="w-full md:w-[325px] shrink-0 self-center hidden md:flex flex-col gap-4 text-white p-2">
          
          <div className="flex items-center gap-2" id="tuner-header">
            <Sliders className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-black tracking-widest uppercase text-slate-300">
              REMOTE CONFIG TUNER
            </h2>
          </div>

          <p className="text-[11px] text-slate-400 font-medium leading-relaxed -mt-1.5 pb-2 border-b border-white/5">
            Test custom values on-the-fly. Slide parameters below to recalibrate the physics of water and traveler walk cycles:
          </p>

          <div className="flex flex-col gap-3 overflow-y-auto max-h-[420px] pr-1" id="tuner-sliders-block">
            
            {/* Live switch for maintenance kill switch */}
            <div className="flex items-center justify-between bg-white/5 p-2.5 rounded-xl border border-white/5">
              <div className="flex flex-col">
                <span className="text-[11px] font-extrabold text-slate-200">game_enabled</span>
                <span className="text-[9px] text-slate-400">Main remote kill switch</span>
              </div>
              <button 
                onClick={() => handleTweakValue('game_enabled', !tunables.game_enabled)}
                className={`relative w-11 h-6 rounded-full transition-colors focus:outline-none ${tunables.game_enabled ? 'bg-cyan-500' : 'bg-slate-700'}`}
              >
                <span className={`absolute top-0.75 left-0.75 w-4.5 h-4.5 bg-white rounded-full transition-transform ${tunables.game_enabled ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>

            {/* Slider 1: figure_walk_speed */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-[11px] font-mono font-bold text-slate-400">
                <span>figure_walk_speed</span>
                <span className="text-cyan-400">{tunables.figure_walk_speed} u/s</span>
              </div>
              <input 
                type="range" 
                min="1.0" 
                max="3.5" 
                step="0.1" 
                value={tunables.figure_walk_speed} 
                onChange={(e) => handleTweakValue('figure_walk_speed', parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1 bg-slate-800 rounded-lg cursor-pointer"
              />
            </div>

            {/* Slider 2: figure_float_speed */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-[11px] font-mono font-bold text-slate-400">
                <span>figure_float_speed</span>
                <span className="text-cyan-400">{tunables.figure_float_speed} u/s</span>
              </div>
              <input 
                type="range" 
                min="0.5" 
                max="2.5" 
                step="0.1" 
                value={tunables.figure_float_speed} 
                onChange={(e) => handleTweakValue('figure_float_speed', parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1 bg-slate-800 rounded-lg cursor-pointer"
              />
            </div>

            {/* Slider 3: water_rise_rate */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-[11px] font-mono font-bold text-slate-400">
                <span>water_rise_rate</span>
                <span className="text-sky-400">+{tunables.water_rise_rate} u/s</span>
              </div>
              <input 
                type="range" 
                min="1.5" 
                max="5.0" 
                step="0.1" 
                value={tunables.water_rise_rate} 
                onChange={(e) => handleTweakValue('water_rise_rate', parseFloat(e.target.value))}
                className="w-full accent-sky-400 h-1 bg-slate-800 rounded-lg cursor-pointer"
              />
            </div>

            {/* Slider 4: water_fall_rate */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-[11px] font-mono font-bold text-slate-400">
                <span>water_fall_rate</span>
                <span className="text-sky-400">-{tunables.water_fall_rate} u/s</span>
              </div>
              <input 
                type="range" 
                min="1.0" 
                max="4.0" 
                step="0.1" 
                value={tunables.water_fall_rate} 
                onChange={(e) => handleTweakValue('water_fall_rate', parseFloat(e.target.value))}
                className="w-full accent-sky-400 h-1 bg-slate-800 rounded-lg cursor-pointer"
              />
            </div>

            {/* Slider 5: breath_max_seconds */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-[11px] font-mono font-bold text-slate-400">
                <span>breath_max_seconds</span>
                <span className="text-rose-400">{tunables.breath_max_seconds}s limit</span>
              </div>
              <input 
                type="range" 
                min="2.0" 
                max="6.0" 
                step="0.1" 
                value={tunables.breath_max_seconds} 
                onChange={(e) => handleTweakValue('breath_max_seconds', parseFloat(e.target.value))}
                className="w-full accent-rose-400 h-1 bg-slate-800 rounded-lg cursor-pointer"
              />
            </div>

            {/* Slider 6: waterfall_force_rise */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-[11px] font-mono font-bold text-slate-400">
                <span>waterfall_force_rise</span>
                <span className="text-cyan-400">+{tunables.waterfall_force_rise} u</span>
              </div>
              <input 
                type="range" 
                min="1.0" 
                max="4.0" 
                step="0.1" 
                value={tunables.waterfall_force_rise} 
                onChange={(e) => handleTweakValue('waterfall_force_rise', parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1 bg-slate-800 rounded-lg cursor-pointer"
              />
            </div>

          </div>

          <div className="p-2 bg-cyan-950/20 rounded-xl border border-cyan-500/20 flex gap-2 items-start mt-1">
            <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <span className="text-[9px] text-cyan-300 font-medium leading-relaxed">
              Tuning values automatically sync with real-time gameplay loops in the active container frames. Keep config_enabled true.
            </span>
          </div>

        </div>

      </div>

    </div>
  );
}
