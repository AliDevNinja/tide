import React from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, Lock, Star, Play, Award, Zap, Timer } from 'lucide-react';
import { Level, LevelProgress } from '../types';
import { LEVELS, PACK_INFOS } from '../levels';
import { audio } from '../audio';

interface LevelSelectProps {
  onBack: () => void;
  onSelectLevel: (levelId: number) => void;
  onSelectEndless: () => void;
  completedLevels: Record<number, { completed: boolean; stars: number; bestTime?: number; timeTrialBeaten?: boolean }>;
  endlessHighScore: number;
  isTimeTrial: boolean;
  onToggleTimeTrial: (enabled: boolean) => void;
}

export default function LevelSelect({
  onBack,
  onSelectLevel,
  onSelectEndless,
  completedLevels,
  endlessHighScore,
  isTimeTrial,
  onToggleTimeTrial
}: LevelSelectProps) {

  // Group levels by pack rating
  const packs = [1, 2, 3, 4];

  const getPackProgress = (packId: number) => {
    const packLevels = LEVELS.filter(l => l.packId === packId);
    const completedCount = packLevels.filter(l => completedLevels[l.id]?.completed).length;
    return {
      total: packLevels.length,
      completed: completedCount,
      percentage: Math.round((completedCount / packLevels.length) * 100)
    };
  };

  const isLevelUnlocked = (levelId: number) => {
    if (levelId === 1) return true;
    const previousLevel = LEVELS.find(l => l.id === levelId - 1);
    if (!previousLevel) return true;
    return !!completedLevels[levelId - 1]?.completed;
  };

  const handleLevelClick = (levelId: number) => {
    if (isLevelUnlocked(levelId)) {
      audio.playSFX('ui_click');
      onSelectLevel(levelId);
    } else {
      audio.playSFX('collision'); // Locked block sound feedback
    }
  };

  const handleEndlessClick = () => {
    audio.playSFX('ui_click');
    onSelectEndless();
  };

  return (
    <div className="w-full h-full flex flex-col bg-slate-50 text-slate-800 font-sans" id="level-select-container">
      
      {/* Top Header Navigation */}
      <header className="px-6 py-4 border-b border-slate-200/50 bg-white/80 backdrop-blur-md sticky top-0 z-15 flex items-center justify-between shadow-xs">
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => { audio.playSFX('ui_click'); onBack(); }}
          className="flex items-center gap-1.5 px-3 py-2 -ml-2 rounded-xl text-slate-500 hover:text-slate-800 transition-colors focus:outline-none text-xs font-bold"
          id="back-menu-btn"
        >
          <ChevronLeft className="w-5 h-5" />
          MENU
        </motion.button>
        <h1 className="text-sm font-black tracking-widest uppercase text-slate-700">
          SELECT PACK
        </h1>
        <div className="w-10 h-10" /> {/* Spacer to center the title */}
      </header>

      {/* Main Container */}
      <main className="flex-1 overflow-y-auto px-5 py-6 flex flex-col gap-6 max-w-lg mx-auto w-full">
        
        {/* Time Trial Toggle Card */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex items-center justify-between shadow-xs shrink-0 select-none" id="time-trial-toggle-card">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl transition-colors ${isTimeTrial ? 'bg-amber-500/10 text-amber-500' : 'bg-slate-100 text-slate-400'}`}>
              <Timer className="w-5 h-5 animate-[pulse_6s_ease-in-out_infinite]" />
            </div>
            <div>
              <h3 className="text-xs font-black tracking-wider text-slate-800 leading-none">
                TIME TRIAL CHALLENGE
              </h3>
              <p className="text-[10px] font-medium text-slate-400 mt-1.5 max-w-[200px] leading-relaxed">
                Race against a countdown of the level's par time for ultimate clearance!
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              audio.playSFX('ui_click');
              onToggleTimeTrial(!isTimeTrial);
            }}
            className={`relative w-12 h-6.5 rounded-full transition-colors shrink-0 outline-none focus:outline-none cursor-pointer ${isTimeTrial ? 'bg-amber-400' : 'bg-slate-200'}`}
          >
            <span 
              className={`absolute top-0.75 left-0.75 w-5 h-5 bg-white rounded-full transition-transform shadow-xs flex items-center justify-center
                ${isTimeTrial ? 'translate-x-5.5' : 'translate-x-0'}`}
            >
              {isTimeTrial && <div className="w-1.5 h-1.5 bg-amber-500 rounded-full" />}
            </span>
          </button>
        </div>

        {/* Packs list */}
        {packs.map((packId) => {
          const info = PACK_INFOS[packId as keyof typeof PACK_INFOS];
          const progress = getPackProgress(packId);
          const packLevels = LEVELS.filter(l => l.packId === packId);

          return (
            <section key={packId} className="flex flex-col gap-4" id={`pack-section-${packId}`}>
              
              {/* Pack details */}
              <div className="flex justify-between items-end px-1">
                <div>
                  <h2 className="text-base font-black tracking-tight text-slate-900 leading-tight">
                    {info.title}
                  </h2>
                  <p className="text-[11px] font-medium text-slate-400 mt-0.5 max-w-[280px]">
                    {info.desc}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[11px] font-bold font-mono text-cyan-600 bg-cyan-50 border border-cyan-100 px-2 py-0.75 rounded-full uppercase shrink-0">
                    {progress.completed}/{progress.total} CLEAR
                  </span>
                  <div className="text-[9px] font-mono font-bold text-slate-400 mt-1 uppercase">
                    {progress.percentage}% Complete
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-cyan-500 rounded-full transition-all duration-500" 
                  style={{ width: `${progress.percentage}%` }}
                />
              </div>

              {/* Levels Grid layout */}
              <div className="grid grid-cols-5 gap-3 mt-1.5" id={`pack-grid-${packId}`}>
                {packLevels.map((level) => {
                  const unlocked = isLevelUnlocked(level.id);
                  const stars = completedLevels[level.id]?.stars || 0;
                  const completed = completedLevels[level.id]?.completed;
                  const ttBeaten = completedLevels[level.id]?.timeTrialBeaten;

                  return (
                    <motion.button
                      key={level.id}
                      whileTap={{ scale: unlocked ? 0.93 : 1.0 }}
                      onClick={() => handleLevelClick(level.id)}
                      className={`relative aspect-square rounded-2xl flex flex-col items-center justify-between p-2 shadow-xs transition-all border outline-none
                        ${unlocked 
                          ? 'bg-white hover:bg-slate-50 border-slate-200/80 hover:border-slate-300' 
                          : 'bg-slate-100 border-slate-200/50 cursor-not-allowed text-slate-300'
                        }`}
                      id={`level-node-${level.id}`}
                    >
                      {/* Top Corner Badge for Lock */}
                      {!unlocked ? (
                        <Lock className="w-3.5 h-3.5 text-slate-300/80 absolute top-1.5 right-1.5" />
                      ) : ttBeaten ? (
                        <div className="absolute top-1 right-1 flex items-center justify-center w-4 h-4 bg-amber-50 border border-amber-200/60 rounded-full" title="Time Trial Beaten">
                          <Timer className="w-2.5 h-2.5 text-amber-600 fill-amber-300/30" />
                        </div>
                      ) : completed ? (
                        <Award className="w-3.5 h-3.5 text-cyan-500/80 absolute top-1.5 right-1.5" />
                      ) : null}

                      {/* Level number */}
                      <span className={`text-[13px] font-black tracking-tight ${unlocked ? 'text-slate-800' : 'text-slate-400'} mt-1`}>
                        {level.id}
                      </span>

                      {/* Par time helper indicator if time trial active */}
                      {isTimeTrial && unlocked && (
                        <span className="text-[7.5px] font-mono font-bold text-amber-600 bg-amber-50 px-0.75 py-0.25 rounded -mt-0.5 tracking-tight">
                          {level.parTime}s
                        </span>
                      )}

                      {/* Stars count */}
                      <div className="flex gap-0.5 justify-center mb-0.5">
                        {[1, 2, 3].map((sIndex) => (
                          <Star 
                            key={sIndex} 
                            className={`w-2.5 h-2.5 ${sIndex <= stars ? 'fill-amber-400 text-amber-400' : 'text-slate-200 fill-slate-200'}`} 
                          />
                        ))}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </section>
          );
        })}

        {/* Endless Mode Sector */}
        <section className="flex flex-col gap-3 mt-4" id="endless-mode-sector">
          <div className="flex justify-between items-center px-1">
            <h2 className="text-base font-black tracking-tight text-slate-900 flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500 fill-current" />
              ENDLESS RIPTIDE
            </h2>
            {endlessHighScore > 0 && (
              <span className="text-[10px] font-mono font-bold text-amber-600 bg-amber-50 border border-amber-100 px-2.5 py-0.75 rounded-full uppercase">
                BEST: {endlessHighScore}m
              </span>
            )}
          </div>
          
          <p className="text-[11px] font-medium text-slate-400 -mt-1 leading-relaxed px-1">
            Procedural gauntlet. Gaps, barriers, currents, and cascades shift, getting progressively faster. Survive to set the absolute record!
          </p>

          <motion.button 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleEndlessClick}
            className="w-full py-4.5 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-center gap-2.5 text-white shadow-md text-xs font-extrabold tracking-widest uppercase hover:bg-slate-800 cursor-pointer focus:outline-none mt-1"
            id="endless-play-btn"
          >
            <Play className="w-4.5 h-4.5 fill-current" />
            ENTER THE INFINTY TIDE
          </motion.button>
        </section>

      </main>
    </div>
  );
}
