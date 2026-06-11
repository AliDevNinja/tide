import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Settings, Play, Music, Volume2, HelpCircle } from 'lucide-react';
import { audio } from '../audio';

interface MainMenuProps {
  onPlay: () => void;
}

export default function MainMenu({ onPlay }: MainMenuProps) {
  const [showSettings, setShowSettings] = useState(false);
  const [musicMuted, setMusicMuted] = useState(audio.isMusicMuted());
  const [sfxMuted, setSfxMuted] = useState(audio.isSfxMuted());
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    // Start looping menu music on mount
    audio.playMusic('menu');
  }, []);

  const handlePlayClick = () => {
    audio.playSFX('ui_click');
    onPlay();
  };

  const toggleMusic = () => {
    const newState = !musicMuted;
    setMusicMuted(newState);
    audio.setMusicMute(newState);
    audio.playSFX('ui_click');
  };

  const toggleSfx = () => {
    const newState = !sfxMuted;
    setSfxMuted(newState);
    audio.setSfxMute(newState);
    audio.playSFX('ui_click');
  };

  return (
    <div className="relative w-full h-full flex flex-col justify-between items-center overflow-hidden bgi-ocean text-slate-800">
      
      {/* Dynamic Ambient Full-bleed Background Layer */}
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-sky-100 via-sky-50 to-emerald-50 pointer-events-none">
        {/* Animated fluid waves in background */}
        <div className="absolute bottom-0 left-0 right-0 h-64 opacity-25">
          <svg viewBox="0 0 1440 320" className="absolute bottom-0 w-full h-full translate-y-12 animate-[pulse_6s_ease-in-out_infinite]" style={{ fillUrl: '#wave-grad' }}>
            <path d="M0,192L48,192C96,192,192,192,288,181.3C384,171,480,149,576,149.3C672,149,768,171,864,181.3C960,192,1056,192,1152,186.7C1248,181,1344,171,1392,165.3L1440,160L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
          </svg>
        </div>
        <div className="absolute bottom-4 left-0 right-0 h-48 opacity-15 overflow-hidden">
          <svg viewBox="0 0 1440 320" className="absolute bottom-0 w-[120%] h-full -left-10 translate-y-6 animate-[pulse_4s_ease-in-out_infinite_reverse]">
            <path fill="#0284c7" d="M0,128L48,144C96,160,192,192,288,197.3C384,203,480,181,576,160C672,139,768,117,864,122.7C960,128,1056,160,1152,170.7C1248,181,1344,171,1392,165.3L1440,160L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
          </svg>
        </div>
      </div>

      {/* Top Bar Controls */}
      <header className="relative z-10 w-full px-6 py-5 flex justify-between items-center" id="top-control-bar">
        <motion.button 
          whileTap={{ scale: 0.9 }}
          onClick={() => { audio.playSFX('ui_click'); setShowHelp(!showHelp); }}
          className="p-2.5 rounded-full bg-white/70 backdrop-blur-md shadow-sm border border-slate-200/50 hover:bg-white text-slate-600 focus:outline-none"
          title="How To Play"
          id="help-btn"
        >
          <HelpCircle className="w-5.5 h-5.5" />
        </motion.button>
        
        <h1 className="text-xs font-mono tracking-widest text-slate-400 font-bold uppercase select-none">
          ● DEV BUILD 1.0
        </h1>

        <motion.button 
          whileTap={{ scale: 0.9 }}
          onClick={() => { audio.playSFX('ui_click'); setShowSettings(!showSettings); }}
          className="p-2.5 rounded-full bg-white/70 backdrop-blur-md shadow-sm border border-slate-200/50 hover:bg-white text-slate-600 focus:outline-none"
          title="Audio Settings"
          id="settings-btn"
        >
          <Settings className="w-5.5 h-5.5" />
        </motion.button>
      </header>

      {/* Main Branding Block */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center py-10">
        <div className="text-center px-4" id="logo-block">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-100/50 backdrop-blur-sm border border-cyan-200/30 text-cyan-700 text-[10px] font-mono tracking-widest font-bold uppercase mb-4"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-ping" />
            An Aquatic Puzzle Runner
          </motion.div>
          
          <motion.h1 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 100, damping: 15, delay: 0.1 }}
            className="text-7xl font-sans font-black tracking-[0.25em] text-slate-800 pl-[0.25em] drop-shadow-sm select-none"
          >
            TIDE
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.7 }}
            transition={{ delay: 0.4 }}
            className="max-w-[280px] mx-auto mt-4 text-xs font-medium tracking-wide text-slate-500 leading-relaxed font-sans"
          >
            A tiny traveler auto-walks. Hold your screen to rise water. Release to let it fall. Guide them home safely.
          </motion.p>
        </div>

        {/* Big Play Button CTA */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, type: 'spring' }}
          className="mt-12"
          id="play-cta-wrapper"
        >
          <motion.button
            whileHover={{ scale: 1.05, shadow: '0 10px 25px -5px rgba(2, 132, 199, 0.4)' }}
            whileTap={{ scale: 0.95 }}
            onClick={handlePlayClick}
            className="group flex items-center justify-center gap-3 px-12 py-5 bg-gradient-to-r from-cyan-500 to-sky-500 text-white font-bold tracking-widest text-sm rounded-full shadow-lg shadow-sky-500/20 hover:from-cyan-400 hover:to-sky-400 transition-all duration-300 focus:outline-none"
            id="play-button"
          >
            <Play className="w-5 h-5 fill-current" />
            START GAME
          </motion.button>
        </motion.div>
      </main>

      {/* Footer Branding Info */}
      <footer className="relative z-10 pb-6 text-[10px] font-mono tracking-widest text-slate-400/80 uppercase">
        © 2026 TIDE ATMOSPHERE
      </footer>

      {/* Audio Quick Settings Overlay */}
      {showSettings && (
        <div className="absolute inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-6" id="settings-overlay">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-[320px] bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 flex flex-col gap-5 text-slate-800"
          >
            <h2 className="text-sm font-black font-sans tracking-widest uppercase border-b border-slate-100 pb-3 block">
              Audio Controls
            </h2>
            
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between pb-1">
                <div className="flex items-center gap-3 text-slate-600">
                  <Music className="w-5 h-5" />
                  <span className="text-xs font-semibold">Background Music</span>
                </div>
                <button 
                  onClick={toggleMusic}
                  className={`relative w-12 h-6.5 rounded-full transition-colors focus:outline-none ${!musicMuted ? 'bg-cyan-500' : 'bg-slate-200'}`}
                  id="music-toggle"
                >
                  <span className={`absolute top-0.75 left-0.75 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${!musicMuted ? 'translate-x-5.5' : 'translate-x-0'}`} />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 text-slate-600">
                  <Volume2 className="w-5 h-5" />
                  <span className="text-xs font-semibold">Sound Effects</span>
                </div>
                <button 
                  onClick={toggleSfx}
                  className={`relative w-12 h-6.5 rounded-full transition-colors focus:outline-none ${!sfxMuted ? 'bg-cyan-500' : 'bg-slate-200'}`}
                  id="sfx-toggle"
                >
                  <span className={`absolute top-0.75 left-0.75 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${!sfxMuted ? 'translate-x-5.5' : 'translate-x-0'}`} />
                </button>
              </div>
            </div>

            <button 
              onClick={() => { audio.playSFX('ui_click'); setShowSettings(false); }}
              className="mt-2 py-3 bg-slate-900 rounded-full text-white text-xs font-extrabold tracking-widest uppercase hover:bg-slate-800 focus:outline-none"
              id="close-settings"
            >
              Back To Menu
            </button>
          </motion.div>
        </div>
      )}

      {/* Instructional Guide Overlay */}
      {showHelp && (
        <div className="absolute inset-0 z-50 bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-6" id="help-overlay">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-[320px] bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 flex flex-col gap-4 text-slate-800"
          >
            <h2 className="text-sm font-black tracking-widest uppercase border-b border-slate-100 pb-2 flex items-center gap-2">
              🧭 HOW TO SURVIVE
            </h2>

            <div className="flex flex-col gap-3.5 text-xs text-slate-600 font-medium leading-relaxed overflow-y-auto max-h-[280px] pr-1">
              <div className="text-[11px] bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                You do NOT control the figure. They walk forward automatically. 
                <strong className="text-slate-800 block mt-1">You control the tide:</strong>
              </div>
              
              <ul className="flex flex-col gap-2.5 ml-1">
                <li className="flex gap-2">
                  <span className="text-cyan-500 font-bold shrink-0">●</span>
                  <span><strong>Hold to Rise:</strong> Elevates the water. Useful to float over <strong>Pits</strong> and climbing up <strong>Ledges</strong>.</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-rose-500 font-bold shrink-0">●</span>
                  <span><strong>Release to Fall:</strong> Lowers the water so you can pass safely under low <strong>Overhead Ceilings</strong>.</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-cyan-600 font-bold shrink-0">●</span>
                  <span><strong>Breath Meter:</strong> If water rises above the traveler's head, they submerge and lose air. Get them to the surface before the <strong>4s timer</strong> runs out!</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-indigo-500 font-bold shrink-0">●</span>
                  <span><strong>Squeeze:</strong> Tight spaces where you must hold water at exactly the mid-level to clear pits below and ceilings above.</span>
                </li>
              </ul>
            </div>

            <button 
              onClick={() => { audio.playSFX('ui_click'); setShowHelp(false); }}
              className="mt-1 py-3 bg-slate-900 rounded-full text-white text-xs font-extrabold tracking-widest uppercase hover:bg-slate-800 focus:outline-none"
              id="close-help"
            >
              GOT IT
            </button>
          </motion.div>
        </div>
      )}

      {/* Hidden definition for background swell filling svg */}
      <svg className="hidden">
        <defs>
          <linearGradient id="wave-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0.5" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
