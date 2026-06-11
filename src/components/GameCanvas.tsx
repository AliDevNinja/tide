import React, { useRef, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, RotateCcw, Menu, Award, ArrowRight, VolumeX, Volume2, ChevronRight, HelpCircle, Clock, Timer } from 'lucide-react';
import { Level, Obstacle, TunableValues, INITIAL_TUNABLE_VALUES } from '../types';
import { generateEndlessSegment } from '../levels';
import { audio } from '../audio';

interface GameCanvasProps {
  level: Level | null; // null represents Endless Mode
  isTimeTrial?: boolean;
  onExit: () => void;
  onWin: (levelId: number, stars: number, time: number, timeTrialSuccess?: boolean) => void;
  onUpdateEndlessScore: (score: number) => void;
  bestTime?: number;
  endlessHighScore?: number;
  tunables?: TunableValues;
}

export default function GameCanvas({
  level,
  isTimeTrial = false,
  onExit,
  onWin,
  onUpdateEndlessScore,
  bestTime = 0,
  endlessHighScore = 0,
  tunables = INITIAL_TUNABLE_VALUES
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Game UI States
  const [isPaused, setIsPaused] = useState(false);
  const [deathReason, setDeathReason] = useState<'drown' | 'fall' | 'collision' | 'time' | null>(null);
  const [showDeathOverlay, setShowDeathOverlay] = useState(false);
  const [winOverlay, setWinOverlay] = useState(false);
  const [starsAwarded, setStarsAwarded] = useState(0);
  const [completionTime, setCompletionTime] = useState(0);
  const [newBestTime, setNewBestTime] = useState(false);
  const [isMuted, setIsMuted] = useState(audio.isSfxMuted() && audio.isMusicMuted());
  const [timeLeft, setTimeLeft] = useState(level?.parTime || 30.0);
  const [timeTrialBeaten, setTimeTrialBeaten] = useState(false);

  // Tuning parameter variables from GDD
  const vars: TunableValues = tunables;

  // Real-time Gameplay State variables (kept in ref for loop access without closures lag)
  const stateRef = useRef({
    // Game Flow
    running: true,
    isEndless: !level,
    levelId: level?.id || -1,
    packId: level?.packId || 5, // 5 represents Endless pack
    distanceTraveled: 0, // In meters (for endless score)
    timeElapsed: 0,
    timeInDeathState: 0.0,
    celebrationTimer: 1.5, // 1.5s celebration phase
    attemptsInSession: 1,
    
    // Water Physics
    waterLevel: 0.0,      // Uniform flat water height (0.0 to 8.0)
    waterVelocity: 0.0,
    isHolding: false,

    // Figure Physics
    figureX: 2.0,         // X coordinate in game units along the level path
    figureY: 0.0,         // Height relative to ground floor Y = 0
    figureYVel: 0.0,
    figureState: 'ground' as 'ground' | 'float' | 'submerged' | 'dead' | 'win_celebrate',
    figureSpeed: 2.0,     // Real-time speed
    breath: tunables?.breath_max_seconds || 4.0,          // Countdown starts at max breath (4.0s)
    deathTriggered: false,
    
    // Waterfall spikes
    activeWaterfallX: -1, // Trigger track to avoid double trigger
    
    // Camera scroll tracking
    cameraX: 0.0,         // Target offset matching figure position

    // Endless mode dynamic segment list
    endlessSpawnedX: 0,
    obstacles: [] as Obstacle[],
    levelLength: level?.length || 1000000, // Infinitely long if endless

    // Power-ups and Companions States
    rainCoatDuration: 0.0,
    gustPushDuration: 0.0,
    gustPushTimer: 12.0 + Math.random() * 10.0, // First wind push happens early in 12-22s
    seedCount: 0,
    frogCroakCooldown: 0.0,
    frogCroakVisible: 0.0,
    pickups: [] as { id: string; type: 'rain_coat' | 'seed_bag'; x: number; y: number; collected: boolean }[],
    placedStones: [] as { id: string; x: number; width: number; y: number; lifeLeft: number }[],
    leafParticles: [] as { x: number; y: number; vx: number; vy: number; rot: number; rotSpeed: number; fType: number }[],
    logs: [] as { id: string; x: number; width: number; y: number; vx: number }[],
  });

  // Footstep timing
  const lastFootstepTime = useRef(0);

  const initializePickupsForLevel = () => {
    const s = stateRef.current;
    s.pickups = [];
    s.placedStones = [];
    s.leafParticles = [];
    s.logs = [];
    s.rainCoatDuration = 0.0;
    s.seedCount = 0;
    s.frogCroakCooldown = 0.0;
    s.frogCroakVisible = 0.0;
    s.gustPushDuration = 0.0;
    s.gustPushTimer = 12.0 + Math.random() * 10.0;

    const len = s.levelLength;
    if (s.isEndless) {
      return;
    }

    // Buoyant rain coat spawns at 35% of level length
    s.pickups.push({
      id: `pickup_coat`,
      type: 'rain_coat',
      x: len * 0.35,
      y: 0,
      collected: false
    });

    // Seed Bag hangs on a tree branch at 65% of level length
    s.pickups.push({
      id: `pickup_seed`,
      type: 'seed_bag',
      x: len * 0.65,
      y: 2.2, // up high, hangs from branch
      collected: false
    });

    // Spawn buoyant logs on Pack 2 ("The Currents" / "The Current") levels or any river-themed level
    if (s.packId === 2 || s.levelId >= 11 && s.levelId <= 20) {
      s.logs.push({ id: 'log_1', x: len * 0.22, width: 2.4, y: 0, vx: 0.8 });
      s.logs.push({ id: 'log_2', x: len * 0.48, width: 2.4, y: 0, vx: 0.8 });
      s.logs.push({ id: 'log_3', x: len * 0.74, width: 2.4, y: 0, vx: 0.8 });
    }
  };

  // Initialization and Analytics: level_start
  useEffect(() => {
    // Start gameplay music loop
    audio.playMusic('gameplay');
    audio.setSubmerged(false);

    // Track analytics level_start
    console.log(`[ANALYTICS] level_start: level_id=${level?.id || 'endless'}, pack_id=${level?.packId || 'endless'}`);

    // Prepopulate level-specific parameters
    if (level) {
      stateRef.current.obstacles = [...level.obstacles];
      stateRef.current.levelLength = level.length;
    } else {
      // Setup Initial Endless procedural segments
      stateRef.current.obstacles = [];
      stateRef.current.endlessSpawnedX = 15; // Start spawning after starting clearing
      for (let i = 0; i < 4; i++) {
        const seg = generateEndlessSegment(stateRef.current.endlessSpawnedX, 0);
        stateRef.current.obstacles.push(...seg);
        stateRef.current.endlessSpawnedX += 10;
      }
    }

    initializePickupsForLevel();

    return () => {
      // Restore Menu Music on unmount
      audio.playMusic('menu');
      audio.setSubmerged(false);
    };
  }, [level]);

  // Main Canvas Rendering and Update loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animFrameId: number;
    let lastTime = performance.now();

    const resizeCanvas = () => {
      if (containerRef.current && canvas) {
        // High DPI support for crispy graphic outlines
        const rect = containerRef.current.getBoundingClientRect();
        canvas.width = rect.width * window.devicePixelRatio;
        canvas.height = rect.height * window.devicePixelRatio;
        canvas.style.width = `${rect.width}px`;
        canvas.style.height = `${rect.height}px`;
        ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // The Game Simulation Loop
    const gameLoop = (timeNow: number) => {
      const dt = Math.min((timeNow - lastTime) / 1000, 0.1); // Clamp to avoid freeze-jumps
      lastTime = timeNow;

      if (!isPaused && stateRef.current.running) {
        updatePhysics(dt);
        if (isTimeTrial && level) {
          setTimeLeft(Math.max(0, level.parTime - stateRef.current.timeElapsed));
        }
      }

      drawGame(ctx, canvas);

      // Update the HTML Water Height Indicator bar and target notch dynamically
      const fillEl = document.getElementById('water-level-fill');
      const notchEl = document.getElementById('water-level-notch');
      if (fillEl && notchEl) {
        const pct = (stateRef.current.waterLevel / vars.water_max_level) * 100;
        fillEl.style.height = `${pct}%`;
        notchEl.style.bottom = `calc(${pct}% - 3px)`;
      }

      // Update interactive HUD status elements in real time
      const seedHud = document.getElementById('seed-bag-hud');
      const seedCountVal = document.getElementById('seed-hud-count');
      if (seedHud && seedCountVal) {
        if (stateRef.current.seedCount > 0) {
          seedHud.style.display = 'flex';
          seedCountVal.textContent = stateRef.current.seedCount.toString();
        } else {
          seedHud.style.display = 'none';
        }
      }

      const raincoatHud = document.getElementById('raincoat-hud');
      const raincoatTimerVal = document.getElementById('raincoat-hud-timer');
      if (raincoatHud && raincoatTimerVal) {
        if (stateRef.current.rainCoatDuration > 0) {
          raincoatHud.style.display = 'flex';
          raincoatTimerVal.textContent = stateRef.current.rainCoatDuration.toFixed(1) + 's';
        } else {
          raincoatHud.style.display = 'none';
        }
      }

      const gustHud = document.getElementById('gust-hud');
      if (gustHud) {
        if (stateRef.current.gustPushDuration > 0) {
          gustHud.style.display = 'flex';
        } else {
          gustHud.style.display = 'none';
        }
      }

      const compHud = document.getElementById('companion-hud');
      const compTextVal = document.getElementById('companion-hud-text');
      if (compHud && compTextVal) {
        const isFrog = stateRef.current.levelId > 10 || stateRef.current.isEndless;
        const isFirefly = stateRef.current.levelId > 20 || stateRef.current.isEndless;
        
        if (isFirefly) {
          compHud.style.display = 'flex';
          compTextVal.textContent = 'Frog & Firefly Equipped';
        } else if (isFrog) {
          compHud.style.display = 'flex';
          compTextVal.textContent = 'Frog Companion Equipped';
        } else {
          compHud.style.display = 'none';
        }
      }

      animFrameId = requestAnimationFrame(gameLoop);
    };

    animFrameId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [isPaused, isTimeTrial, level]);

  // Core Physics and Rule Resolution Node
  const updatePhysics = (dt: number) => {
    const s = stateRef.current;

    // Check Death Animation Timer & Transition to retry prompt after 1.2s
    if (s.figureState === 'dead') {
      s.timeInDeathState += dt;
      if (s.timeInDeathState >= 1.2 && !showDeathOverlay) {
        setShowDeathOverlay(true);
      }
      return;
    }

    // Ticks & updates for event systems
    if (s.rainCoatDuration > 0) {
      s.rainCoatDuration = Math.max(0, s.rainCoatDuration - dt);
    }

    // Gust wind push countdown
    if (s.gustPushDuration > 0) {
      s.gustPushDuration = Math.max(0, s.gustPushDuration - dt);
      if (s.gustPushDuration <= 0) {
        s.gustPushTimer = 45.0 + Math.random() * 45.0; // reset to 45-90s
      }
      // Spawn leaf particles dynamic wave flow
      if (Math.random() < 0.28) {
        s.leafParticles.push({
          x: s.cameraX - 2 + Math.random() * 12,
          y: 0.5 + Math.random() * 5.0,
          vx: 5.5 + Math.random() * 3.0,
          vy: -0.3 - Math.random() * 1.2,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: 1.5 + Math.random() * 4.0,
          fType: Math.random() < 0.45 ? 1 : 0
        });
      }
    } else {
      s.gustPushTimer -= dt;
      if (s.gustPushTimer <= 0) {
        s.gustPushDuration = 4.0; // 4 seconds wind push duration
      }
    }

    // Leaf physics update
    s.leafParticles.forEach(leaf => {
      leaf.x += leaf.vx * dt;
      leaf.y += leaf.vy * dt;
      leaf.rot += leaf.rotSpeed * dt;
    });
    s.leafParticles = s.leafParticles.filter(leaf => leaf.x < s.cameraX + 16 && leaf.y > -0.5);

    // Placed rocks crumbling decay ticker
    s.placedStones.forEach(stone => {
      stone.lifeLeft -= dt;
    });
    s.placedStones = s.placedStones.filter(stone => stone.lifeLeft > 0);

    // Buoyant log downstream float physics
    s.logs.forEach(log => {
      if (s.waterLevel >= 0.25) {
        log.y = s.waterLevel;
        log.x += log.vx * dt;
      } else {
        log.y = 0; // sits flat on floorbed
      }
    });

    // 1. WATER PHYSICS (Uniform rise/fall with lag weight)
    const targetVel = s.isHolding ? vars.water_rise_rate : -vars.water_fall_rate;
    const accel = s.isHolding ? vars.water_rise_accel : vars.water_fall_decel;
    
    // Interpolate velocity
    s.waterVelocity += (targetVel - s.waterVelocity) * accel * dt * 10;
    s.waterLevel += s.waterVelocity * dt;
    s.waterLevel = Math.max(0.0, Math.min(vars.water_max_level, s.waterLevel));

    // SFX for continuous water rise hiss
    if (s.isHolding && s.waterLevel < vars.water_max_level && Math.random() < 0.1) {
      audio.playSFX('water_rise');
    } else if (!s.isHolding && s.waterLevel > 0.0 && Math.random() < 0.08) {
      audio.playSFX('water_fall');
    }

    // 2. DYNAMIC ENVIRONMENT EVALUATION AT CURRENT FIGURE POSITION
    const px = s.figureX;
    
    // Find active obstacles overlapping player width
    // Traveler width is 0.4 units, centered.
    const playerWidth = 0.4;
    const pLeft = px - playerWidth / 2;
    const pRight = px + playerWidth / 2;

    let groundYAtPlayer = 0.0;
    let ceilingYAtPlayer = 100.0; // defaulted completely open
    let currentWind = 0.0;
    let underWaterfall = false;
    
    // Search active hazards
    s.obstacles.forEach(obs => {
      const obsRight = obs.x + obs.width;
      const overlaps = pRight > obs.x && pLeft < obsRight;

      if (overlaps) {
        if (obs.type === 'pit') {
          // Inside a pit, ground disappears completely (depth drop)
          groundYAtPlayer = -3.0; 
        } else if (obs.type === 'step') {
          // Ledge floor raised
          groundYAtPlayer = obs.height;
        } else if (obs.type === 'overhead_barrier') {
          // Ceiling clearance height
          ceilingYAtPlayer = obs.height;
        } else if (obs.type === 'squeeze') {
          // Combo: ground is bottom gap, ceiling is top overhang
          groundYAtPlayer = obs.height - 0.8; // Window gap bottom
          ceilingYAtPlayer = obs.height + 0.8; // Window gap ceiling
        } else if (obs.type === 'current') {
          // Tailwind (+0.8 u/s push) or Headwind (-0.8 drag)
          if (obs.direction === 'tailwind') currentWind = vars.current_tailwind_speed;
          else currentWind = -vars.current_headwind_speed;
        } else if (obs.type === 'waterfall') {
          // Trigger forced water rise spike (+3.0 units instantly)
          if (s.activeWaterfallX !== obs.x) {
            s.activeWaterfallX = obs.x;
            s.waterLevel = Math.min(vars.water_max_level, s.waterLevel + vars.waterfall_force_rise);
            audio.playSFX('splash');
          }
          underWaterfall = true;
        }
      }
    });

    // Support from user-grown stepping stone blocks
    s.placedStones.forEach(stone => {
      const stoneRight = stone.x + stone.width;
      const overlaps = pRight > stone.x && pLeft < stoneRight;
      if (overlaps) {
        // Support feet if feet are within landing proximity of top surface
        if (s.figureY >= stone.y - 0.15) {
          groundYAtPlayer = Math.max(groundYAtPlayer, stone.y);
        }
      }
    });

    // Support and downstream conveyance from Buoyant Logs
    s.logs.forEach(log => {
      const logRight = log.x + log.width;
      const overlaps = pRight > log.x && pLeft < logRight;
      if (overlaps) {
        const logTop = log.y + 0.15; // top of log is slightly raised
        if (s.figureY >= logTop - 0.25) {
          groundYAtPlayer = Math.max(groundYAtPlayer, logTop);
          
          // Ride log downstream: add dynamic delta position if floating
          if (s.waterLevel >= 0.25) {
            s.figureX += log.vx * dt;
          }
        }
      }
    });

    // 3. FIGURE STATE DETERMINATION
    // Submerged head check: Figure height is 1.0. Floating Y is position. Water line is s.waterLevel.
    let waterDepthAboveFeet = s.waterLevel - s.figureY;
    if (underWaterfall) {
      // Cascading waterfall water completely covers head, forcing air depletion / submerged state
      waterDepthAboveFeet = Math.max(waterDepthAboveFeet, 0.9);
    }

    // Calculate Endless pacing speed multiplier (Section 4.1: gets faster over time/distance)
    let pacingMultiplier = 1.0;
    if (s.isEndless) {
      // Speed starts ramping up from timeElapsed, hitting 2.5x around 70 seconds for a perfect 30-90s loop limit!
      pacingMultiplier = 1.0 + Math.min(1.5, s.timeElapsed / 42.0);
    }

    if (s.figureState !== 'dead' && s.figureState !== 'win_celebrate') {
      s.timeElapsed += dt;

      // Check Time Trial Limit Expirations
      if (isTimeTrial && level && s.timeElapsed >= level.parTime) {
        s.timeElapsed = level.parTime;
        triggerDeath('time');
        return;
      }

      if (waterDepthAboveFeet > 0.8) {
        // Submerged zone (Water above head / shoulders top)
        if (s.figureState !== 'submerged') {
          s.figureState = 'submerged';
          audio.setSubmerged(true);
        }
        
        // Float speed applied (scaled by pacing multiplier)
        s.figureSpeed = (vars.figure_float_speed + currentWind) * pacingMultiplier;
        
        // Drain air breath meter (unless rain coat immune)
        if (s.rainCoatDuration > 0) {
          s.breath = Math.min(vars.breath_max_seconds, s.breath + (vars.breath_max_seconds / 1.5) * dt);
        } else {
          s.breath -= vars.breath_drain_rate * dt;
        }
        
        // Play bubbles SFX
        if (s.breath < 2.0) {
          if (Math.random() < 0.2) audio.playSFX('bubbles_intensify');
        } else {
          if (Math.random() < 0.1) audio.playSFX('bubbles');
        }

        // Check air depletion death event
        if (s.breath <= 0.0) {
          triggerDeath('drown');
        }

      } else if (waterDepthAboveFeet > 0.0) {
        // Float sweet spot zone (Water carries feet up)
        if (s.figureState !== 'float') {
          if (s.figureState === 'ground') {
            audio.playSFX('splash'); // Splash sound on transition to water
          }
          s.figureState = 'float';
          audio.setSubmerged(false);
        }
        
        s.figureSpeed = (vars.figure_float_speed + currentWind) * pacingMultiplier;
        s.breath = Math.min(vars.breath_max_seconds, s.breath + (vars.breath_max_seconds / 1.5) * dt);
 
        // Continuous swim swish audio
        if (Math.random() < 0.05) audio.playSFX('swim');
 
      } else {
        // Standing Ground Zone
        if (s.figureState !== 'ground') {
          s.figureState = 'ground';
          audio.setSubmerged(false);
        }
        s.figureSpeed = (vars.figure_walk_speed + currentWind) * pacingMultiplier;
        s.breath = Math.min(vars.breath_max_seconds, s.breath + (vars.breath_max_seconds / 1.5) * dt);

        // Step footstep audio loop
        if (timeElapsedSinceLastFootstep() > 0.5) {
          audio.playSFX('footstep');
          lastFootstepTime.current = performance.now();
        }
      }

      // Max safety speed clamp to avoid going backwards in massive headwinds
      s.figureSpeed = Math.max(0.5, s.figureSpeed);

      // Gust wind push speed boost!
      if (s.gustPushDuration > 0) {
        s.figureSpeed *= 1.5;
      }

      // 4. VERTICAL AND COLLISION PHYSICS
      if (s.figureState === 'float' || s.figureState === 'submerged') {
        const waveY = s.waterLevel - 0.2; // slight float depth
        
        // Buoyancy float lifting smoothly
        s.figureYVel = (waveY - s.figureY) * 6; // Quick buoyancy response
        s.figureY += s.figureYVel * dt;
      } else {
        // Falling due to gravity if over pit
        if (s.figureY > groundYAtPlayer) {
          s.figureYVel += -9.8 * dt; // Gravity
          s.figureY += s.figureYVel * dt;
        } else {
          // Sitting on the ground floor stably
          s.figureY = groundYAtPlayer;
          s.figureYVel = 0.0;
        }
      }

      // Physical ceiling constraint (cannot rise past ceiling)
      if (s.figureY > ceilingYAtPlayer - 1.0) {
        s.figureY = ceilingYAtPlayer - 1.0;
        s.figureYVel = Math.min(0, s.figureYVel);
      }

      // Check Fall Death (Fell completely out of frame / below pit bottom)
      if (s.figureY < -2.2) {
        triggerDeath('fall');
      }

      // 5. OBSTACLE HORIZONTAL COLLISION CHECK (Step walls or low ceilings)
      // Horizontal check: overlaps next step ledge or roof clearance
      const fHead = s.figureY + 1.0; // Head Y level is Y + 1 unit
      const fFeet = s.figureY;

      // Checking collisions in overlaps
      s.obstacles.forEach(obs => {
        const overlapsHorizontal = (px + playerWidth / 2 >= obs.x) && (px - playerWidth / 2 <= obs.x + obs.width);
        if (overlapsHorizontal) {
          if (obs.type === 'step' && fFeet < obs.height) {
            // Player is walking and horizontal feet area bumps into step vertical wall
            triggerDeath('collision');
          }
          if (obs.type === 'overhead_barrier') {
            const prevPx = px - s.figureSpeed * dt;
            const wasOverlapping = (prevPx + playerWidth / 2 >= obs.x) && (prevPx - playerWidth / 2 <= obs.x + obs.width);
            if (!wasOverlapping && fHead > obs.height + 0.05) {
              // Hit the vertical side from the left or right
              triggerDeath('collision');
            }
          }
          if (obs.type === 'squeeze') {
            const tolerance = 0.8;
            const topBoundary = obs.height + tolerance;
            const bottomBoundary = obs.height - tolerance;
            
            const prevPx = px - s.figureSpeed * dt;
            const wasOverlapping = (prevPx + playerWidth / 2 >= obs.x) && (prevPx - playerWidth / 2 <= obs.x + obs.width);
            
            if (!wasOverlapping) {
              // Side entry crash
              if (fHead > topBoundary || fFeet < bottomBoundary) {
                triggerDeath('collision');
              }
            } else {
              // Ceiling/Floor bumpers check inside the tunnel
              if (fFeet < bottomBoundary - 0.05) {
                // feet sank below squeezing barrier floor
                triggerDeath('collision');
              }
            }
          }
        }
      });

      // Advance player forward by running speed
      s.figureX += s.figureSpeed * dt;
      s.distanceTraveled = Math.floor(s.figureX);

      // Pickup collision resolution and collection
      s.pickups.forEach(p => {
        if (!p.collected) {
          // Buoyant pickups float on water level
          if (p.type === 'rain_coat') {
            p.y = s.waterLevel;
          }
          
          const pDist = Math.hypot(s.figureX - p.x, s.figureY - p.y);
          if (pDist < 0.75) {
            p.collected = true;
            audio.playSFX('star_earned'); // Beautiful shiny chime sound
            if (p.type === 'rain_coat') {
              s.rainCoatDuration = 6.0; // 6 seconds immunity!
            } else if (p.type === 'seed_bag') {
              s.seedCount += 3; // Got 3 seed charges!
            }
          }
        }
      });

      // Companion Frog Croaking warning alerts
      const isFrogUnlocked = s.levelId > 10 || s.isEndless;
      if (isFrogUnlocked) {
        if (s.frogCroakCooldown > 0) {
          s.frogCroakCooldown -= dt;
        }
        if (s.frogCroakVisible > 0) {
          s.frogCroakVisible -= dt;
        }

        // Danger criteria: water rising fast while high OR critically low breath!
        const waterIsDangerous = s.isHolding && s.waterLevel > 3.8;
        const breathIsDangerous = s.breath < 2.5;
        if ((waterIsDangerous || breathIsDangerous) && s.frogCroakCooldown <= 0) {
          s.frogCroakCooldown = 4.0; // max once every 4 seconds
          s.frogCroakVisible = 1.2; // speak bubble shows for 1.2s
          audio.playSFX('bubbles_intensify'); // ribbit feedback bubbling sound
        }
      }

      // 6. WIN / GOAL DOOR MARKER TRIGGER
      const goalX = s.levelLength - 2.0;
      if (s.figureX >= goalX) {
        s.figureState = 'win_celebrate';
        s.figureX = goalX; // lock to door entrance
        audio.playSFX('home_reached');
        console.log('[GAMESTATE] Reached home door! Winning animation trigger.');
      }

      // Procedural endless segments generation ahead
      if (s.isEndless) {
        // Spawn chunks ahead and clean up past chunks
        if (s.figureX + 20 > s.endlessSpawnedX) {
          const diffIndex = Math.floor(s.figureX / 60); // difficulty rate increments
          const newObstacles = generateEndlessSegment(s.endlessSpawnedX, diffIndex);
          s.obstacles.push(...newObstacles);
          
          // Procedurally spawn pickups in endless segments with a 25% chance!
          if (Math.random() < 0.25) {
            const pType = Math.random() < 0.5 ? 'rain_coat' : 'seed_bag';
            s.pickups.push({
              id: `pickup_endless_${Date.now()}_${Math.random()}`,
              type: pType,
              x: s.endlessSpawnedX + Math.random() * 8 + 1,
              y: pType === 'rain_coat' ? 0.0 : 1.5 + Math.random() * 1.5,
              collected: false
            });
          }
          // Spawn logs in endless mode if we are past level 10 difficulty threshold or randomly
          if (Math.random() < 0.15) {
            s.logs.push({
              id: `log_endless_${Date.now()}_${Math.random()}`,
              x: s.endlessSpawnedX + Math.random() * 7,
              width: 2.2,
              y: 0,
              vx: 0.8
            });
          }
          
          s.endlessSpawnedX += 10;
          
          // Garbage collection: strip past obstacles 2 chunks behind to free memory
          s.obstacles = s.obstacles.filter(obs => obs.x > s.figureX - 25);
          s.pickups = s.pickups.filter(p => p.x > s.figureX - 25);
          s.logs = s.logs.filter(l => l.x > s.figureX - 25);
        }
        
        onUpdateEndlessScore(s.distanceTraveled);
      }
    }

    // WIN CELEBRATION PHASE (1.5s delay walk into light flash)
    if (s.figureState === 'win_celebrate') {
      s.figureSpeed = 0.0;
      s.celebrationTimer -= dt;
      if (s.celebrationTimer <= 0 && !winOverlay) {
        resolveWinResult();
      }
    }

    // 7. SMOOTH CAMERA INTERPOLATION
    // Camera centers player 25% across screen from left edge
    const cameraTarget = s.figureX - 3.5;
    s.cameraX += (cameraTarget - s.cameraX) * 4 * dt;
    s.cameraX = Math.max(0.0, s.cameraX);
  };

  const timeElapsedSinceLastFootstep = () => {
    return (performance.now() - lastFootstepTime.current) / 1000;
  };

  const triggerDeath = (reason: 'drown' | 'fall' | 'collision' | 'time') => {
    const s = stateRef.current;
    if (s.figureState === 'dead') return;
    
    s.figureState = 'dead';
    setDeathReason(reason);
    
    // Play correct intimate death sound
    if (reason === 'drown') audio.playSFX('drown');
    else if (reason === 'fall') audio.playSFX('fall');
    else if (reason === 'time') {
      audio.playSFX('collision');
      audio.triggerHaptics('warning');
    }
    else audio.playSFX('collision');

    // Analytics: level_fail
    console.log(`[ANALYTICS] level_fail: level_id=${s.levelId}, pack_id=${s.packId}, fail_type=${reason}, time_survived=${s.timeElapsed.toFixed(2)}`);
  };

  const resolveWinResult = () => {
    const s = stateRef.current;
    s.running = false;

    // Calculate rating condition (Section 5.3)
    // 3 Stars: Breath above 75% AND completion time within 120% of par
    // 2 Stars: Breath above 25% OR completion within 150% of par
    // 1 Star: Complete any condition
    const breathPct = s.breath / vars.breath_max_seconds;
    const parRatio = s.timeElapsed / (level?.parTime || 30.0);
    
    let stars = 1;
    if (breathPct >= 0.75 && s.timeElapsed <= (level?.parTime || 30.0) * 1.2) {
      stars = 3;
    } else if (breathPct >= 0.25 || s.timeElapsed <= (level?.parTime || 30.0) * 1.5) {
      stars = 2;
    }

    const isTTBeaten = isTimeTrial && level && s.timeElapsed <= level.parTime;
    if (isTTBeaten) {
      setTimeTrialBeaten(true);
    }

    setStarsAwarded(stars);
    setCompletionTime(Math.round(s.timeElapsed * 10) / 10);
    
    const isNewBest = bestTime === 0 || s.timeElapsed < bestTime;
    setNewBestTime(isNewBest);
    
    setWinOverlay(true);

    // Play star pings sound chain with delays
    for (let i = 0; i < stars; i++) {
      setTimeout(() => {
        audio.playSFX('star_earned');
      }, 400 + i * 350);
    }

    // Analytics: level_complete
    console.log(`[ANALYTICS] level_complete: level_id=${s.levelId}, pack_id=${s.packId}, stars_earned=${stars}, completion_time_sec=${s.timeElapsed.toFixed(2)}, breath_remaining_pct=${breathPct.toFixed(2)}`);
  };

  // Canvas Vector Graphics rendering Engine
  const drawGame = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    const s = stateRef.current;
    
    const screenWidth = canvas.width / window.devicePixelRatio;
    const screenHeight = canvas.height / window.devicePixelRatio;

    // Clear Screen Canvas
    ctx.clearRect(0, 0, screenWidth, screenHeight);

    // Dynamic scale helper units -> pixels
    // We map 1 Unit = 50 Pixels.
    const unitScale = 54;
    const groundPixelY = screenHeight * 0.70; // 70% from top of screen

    const worldToScreenX = (wx: number) => (wx - s.cameraX) * unitScale;
    const worldToScreenY = (wy: number) => groundPixelY - wy * unitScale;

    // 1. SKY AND OCEAN DEPTH GRADIENTS DRAW
    // Draw sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, groundPixelY);
    skyGrad.addColorStop(0, '#fef08a'); // yellow warmth morning sky
    skyGrad.addColorStop(0.3, '#ffedd5'); // orange cream
    skyGrad.addColorStop(1, '#ecfeff'); // pale sky cyan
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, screenWidth, groundPixelY);

    // Draw deep sea fill below ground
    ctx.fillStyle = '#0f172a'; // slate ground abyss
    ctx.fillRect(0, groundPixelY, screenWidth, screenHeight - groundPixelY);

    // 2. BACKDROP PARALLAX SCROLLING LAYERS (GDD Section 8.3)
    // Background layer 1 (20% of figure speed matching parallax)
    ctx.fillStyle = '#c0f2fe'; // soft cyan far silhouettes
    ctx.beginPath();
    for (let i = 0; i <= screenWidth; i += 20) {
      const wx = s.cameraX * 0.2 + i / unitScale;
      const h = Math.sin(wx * 0.4) * 0.8 + Math.cos(wx * 0.1) * 0.3 + 1.2;
      const py = groundPixelY - h * unitScale;
      if (i === 0) ctx.moveTo(i, py);
      else ctx.lineTo(i, py);
    }
    ctx.lineTo(screenWidth, groundPixelY);
    ctx.lineTo(0, groundPixelY);
    ctx.closePath();
    ctx.fill();

    // Background layer 2 (50% of figure speed matching parallax)
    ctx.fillStyle = '#9fdcf5'; // mid-ground teal elements
    ctx.beginPath();
    for (let i = 0; i <= screenWidth; i += 15) {
      const wx = s.cameraX * 0.5 + i / unitScale;
      const h = Math.sin(wx * 0.8) * 0.5 + Math.cos(wx * 0.2) * 0.6 + 0.6;
      const py = groundPixelY - h * unitScale;
      if (i === 0) ctx.moveTo(i, py);
      else ctx.lineTo(i, py);
    }
    ctx.lineTo(screenWidth, groundPixelY);
    ctx.lineTo(0, groundPixelY);
    ctx.closePath();
    ctx.fill();

    // 3. SECURING SOLID ENVIRONMENT PLATFORMS AND OBSTACLES DRAW
    // Draw ground level line
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 4;
    
    // Draw baseline ground tiles (Section 8.3)
    ctx.fillStyle = '#f1f5f9'; // soft offwhite wet stone ground
    ctx.fillRect(0, groundPixelY, screenWidth, 12);
    
    // Render Obstacles dynamically with custom graphics
    s.obstacles.forEach(obs => {
      const sx = worldToScreenX(obs.x);
      const sw = obs.width * unitScale;

      switch (obs.type) {
        case 'pit': {
          // Gaps where there are holes in the ground line
          ctx.fillStyle = '#38bdf8'; // water fill pit abyss
          ctx.fillRect(sx, groundPixelY, sw, screenHeight - groundPixelY);
          
          // Clear standard stone ground
          ctx.clearRect(sx, groundPixelY - 2, sw, 8);
          // Draw pit underwater depth line
          ctx.fillStyle = 'rgba(2, 132, 199, 0.1)';
          ctx.fillRect(sx, groundPixelY, sw, unitScale * 2.5);
          break;
        }

        case 'step': {
          // Ledge brick step
          const sh = obs.height * unitScale;
          const sy = groundPixelY - sh;
          
          // Styled modern minimal ledge brick
          ctx.fillStyle = '#cbd5e1'; // granite gray
          ctx.fillRect(sx, sy, sw, sh);
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2;
          ctx.strokeRect(sx, sy, sw, sh);
          
          // Ledge highlight top cap
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(sx, sy, sw, 6);
          break;
        }

        case 'overhead_barrier': {
          // Ceiling beam
          const sy = groundPixelY - obs.height * unitScale;
          const sh = screenHeight; // goes all the way up

          ctx.fillStyle = '#0f172a'; // slate ceiling
          ctx.fillRect(sx, 0, sw, sy);
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(sx, 0, sw, sy);
          
          // Warn stripe indicator at bottom
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(sx, sy - 8, sw, 8);
          break;
        }

        case 'squeeze': {
          // Combo hazard: bottom pit and top ceiling block
          const syTop = groundPixelY - (obs.height + 0.8) * unitScale;
          const syBottom = groundPixelY - (obs.height - 0.8) * unitScale;
          
          // Draw Ground Barrier beneath
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(sx, syBottom, sw, groundPixelY - syBottom);
          ctx.strokeRect(sx, syBottom, sw, groundPixelY - syBottom);

          // Draw Roof Overhang above
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(sx, 0, sw, syTop);
          ctx.strokeRect(sx, 0, sw, syTop);

          // Hazard Warning color lines in tight gap
          ctx.fillStyle = 'rgba(239, 68, 68, 0.15)';
          ctx.fillRect(sx, syTop, sw, syBottom - syTop);
          break;
        }

        case 'current': {
          // Current arrows zone (Wind)
          const sy = groundPixelY - 3 * unitScale;
          const sh = 3 * unitScale;
          
          ctx.fillStyle = obs.direction === 'tailwind' ? 'rgba(45, 212, 191, 0.08)' : 'rgba(244, 63, 94, 0.08)';
          ctx.fillRect(sx, sy, sw, sh);
          
          // Draw stream line arrows drifting
          ctx.strokeStyle = obs.direction === 'tailwind' ? '#14b8a6' : '#f43f5e';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          const arrowSpacing = 20;
          const arrowDir = obs.direction === 'tailwind' ? 1 : -1;
          const tOffset = (Date.now() / 4) % arrowSpacing;
          
          for (let ax = sx; ax < sx + sw; ax += arrowSpacing) {
            const rx = ax + (arrowDir * tOffset);
            if (rx > sx && rx < sx + sw) {
              ctx.moveTo(rx - 4 * arrowDir, sy + sh/2 - 4);
              ctx.lineTo(rx, sy + sh/2);
              ctx.lineTo(rx - 4 * arrowDir, sy + sh/2 + 4);
            }
          }
          ctx.stroke();
          break;
        }

        case 'waterfall': {
          // Falling warning water stream
          ctx.fillStyle = 'rgba(56, 189, 248, 0.3)';
          ctx.fillRect(sx, 0, sw, groundPixelY);
          
          // Draw cascading vertical threads
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let i = 0; i < sw; i += 8) {
            const yOffset = (Date.now() / 2 + i * 5) % (groundPixelY);
            ctx.moveTo(sx + i, yOffset - 25);
            ctx.lineTo(sx + i, yOffset);
          }
          ctx.stroke();
          break;
        }
      }
    });

    // 3.5. DRAW EVENT ELEMENTS: PICKUPS, PLACED STONES, LOGS, PARTICLE DRIFTS
    const nowMs = Date.now();
    
    // A. Placed Stone Blocks
    s.placedStones.forEach(stone => {
      const sx = worldToScreenX(stone.x);
      const sy = worldToScreenY(stone.y);
      const sw = 1.5 * unitScale;
      const sh = 0.4 * unitScale;
      
      // charcoal stone body
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.roundRect(sx, sy, sw, sh, 6);
      ctx.fill();
      
      // Moss top capping
      ctx.fillStyle = '#22c55e'; // bright moss green
      ctx.beginPath();
      ctx.roundRect(sx, sy, sw, 6, 2);
      ctx.fill();
      
      // Crumbling cracks based on lifeLeft
      if (stone.lifeLeft < 1.0) {
        ctx.strokeStyle = `rgba(239, 68, 68, ${1.0 - stone.lifeLeft})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(sx + 5, sy + sh/2);
        ctx.lineTo(sx + sw - 5, sy + sh/2);
        ctx.stroke();
      }
    });

    // B. Buoyant Logs on water
    s.logs.forEach(log => {
      const sx = worldToScreenX(log.x);
      const sy = worldToScreenY(log.y);
      const sw = log.width * unitScale;
      const sh = 0.35 * unitScale;
      
      ctx.fillStyle = '#78350f'; // rich brown log
      ctx.beginPath();
      ctx.roundRect(sx, sy, sw, sh, 8);
      ctx.fill();
      
      ctx.fillStyle = '#f59e0b'; // golden end ring
      ctx.beginPath();
      ctx.ellipse(sx, sy + sh/2, 6, sh/2, 0, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.beginPath();
      ctx.ellipse(sx + sw, sy + sh/2, 6, sh/2, 0, 0, Math.PI * 2);
      ctx.fill();
      
      // Water ripples around log
      if (log.y > 0) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        for (let j = 0; j < 4; j++) {
          const bx = sx + (nowMs / (140 + j * 30)) % sw;
          const by = sy + sh - 2 + Math.sin(nowMs / 80 + j) * 3;
          ctx.beginPath();
          ctx.arc(bx, by, 1.8 + j/2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    // C. Floating / Tree branch pickups
    s.pickups.forEach(p => {
      if (!p.collected) {
        let py = p.y;
        if (p.type === 'rain_coat') {
          py = s.waterLevel + Math.sin(nowMs / 180) * 0.12;
        } else {
          py = p.y + Math.sin(nowMs / 250) * 0.08;
        }
        
        const psx = worldToScreenX(p.x);
        const psy = worldToScreenY(py);
        
        if (p.type === 'rain_coat') {
          // Floating glowing ring
          const ringPulse = Math.sin(nowMs / 120) * 0.15 + 1.05;
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(psx, psy, 18 * ringPulse, 0, Math.PI * 2);
          ctx.stroke();
          
          // Tiny yellow raincoat
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.roundRect(psx - 9, psy - 9, 18, 18, 4);
          ctx.fill();
          
          ctx.fillStyle = '#ca8a04';
          ctx.fillRect(psx - 3, psy - 13, 6, 4);
        } else if (p.type === 'seed_bag') {
          // Tree branch drawing lines
          ctx.strokeStyle = '#57534e';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(psx + 20, psy - 35);
          ctx.lineTo(psx, psy - 10);
          ctx.stroke();
          
          ctx.fillStyle = '#16a34a';
          ctx.beginPath();
          ctx.ellipse(psx + 10, psy - 22, 6, 4, Math.PI / 4, 0, Math.PI * 2);
          ctx.fill();
          
          // Leather pouch
          const pkPulse = Math.sin(nowMs / 200) * 0.08 + 0.96;
          ctx.fillStyle = '#b45309';
          ctx.beginPath();
          ctx.roundRect(psx - 8 * pkPulse, psy - 8 * pkPulse, 16 * pkPulse, 16 * pkPulse, 4);
          ctx.fill();
          
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(psx, psy, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    // D. Leaf Particles (Gust push event)
    s.leafParticles.forEach(p => {
      const psx = worldToScreenX(p.x);
      const psy = worldToScreenY(p.y);
      
      ctx.save();
      ctx.translate(psx, psy);
      ctx.rotate(p.rot);
      
      ctx.fillStyle = p.fType === 1 ? '#ea580c' : '#22c55e'; // orange / green
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(-9, 1);
      ctx.stroke();
      
      ctx.restore();
    });

    // E. Companion Firefly Spotlight and Halo
    const isFireflyUnlocked = s.levelId > 20 || s.isEndless;
    if (isFireflyUnlocked) {
      const fireflyX = s.figureX + 2.5;
      const fireflyY = s.figureY + 1.2 + Math.sin(nowMs / 200) * 0.25;
      
      const ffsx = worldToScreenX(fireflyX);
      const ffsy = worldToScreenY(fireflyY);
      
      const ffPulse = Math.sin(nowMs / 100) * 0.18 + 1.0;
      
      // Radial golden glow
      const ffGrad = ctx.createRadialGradient(ffsx, ffsy, 1, ffsx, ffsy, 16 * ffPulse);
      ffGrad.addColorStop(0, 'rgba(234, 250, 21, 0.72)');
      ffGrad.addColorStop(1, 'rgba(234, 250, 21, 0)');
      ctx.fillStyle = ffGrad;
      ctx.beginPath();
      ctx.arc(ffsx, ffsy, 16 * ffPulse, 0, Math.PI * 2);
      ctx.fill();
      
      // Tiny spark core
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(ffsx, ffsy, 3, 0, Math.PI * 2);
      ctx.fill();
      
      // Spark spotlight cone
      ctx.fillStyle = 'rgba(250, 204, 21, 0.05)';
      ctx.beginPath();
      ctx.arc(ffsx, ffsy, 130, 0, Math.PI * 2);
      ctx.fill();
      
      // Illuminate nearest obstacle platforms with bright gold line:
      s.obstacles.forEach(obs => {
        if (obs.x >= fireflyX - 2.5 && obs.x <= fireflyX + 2.5) {
          const osx = worldToScreenX(obs.x);
          const osy = worldToScreenY(obs.height || 0);
          const osw = obs.width * unitScale;
          
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(osx, osy);
          ctx.lineTo(osx + osw, osy);
          ctx.stroke();
        }
      });
    }

    // 4. DRAW GOAL / HOME MARKER (Glowing entrance door - GDD Section 8.3)
    if (!s.isEndless) {
      const goalX = s.levelLength - 2.0;
      const gsx = worldToScreenX(goalX);
      const gsy = worldToScreenY(0);
      const dw = 1.2 * unitScale;
      const dh = 1.8 * unitScale;

      // Outer glow pulse
      const pulse = Math.sin(Date.now() / 250) * 0.15 + 1.0;
      const glowGrad = ctx.createRadialGradient(gsx + dw/2, gsy - dh/2, 10, gsx + dw/2, gsy - dh/2, 40 * pulse);
      glowGrad.addColorStop(0, 'rgba(45, 212, 191, 0.45)');
      glowGrad.addColorStop(1, 'rgba(45, 212, 191, 0)');
      ctx.fillStyle = glowGrad;
      ctx.fillRect(gsx - dw/2, gsy - dh, dw * 2, dh * 2);

      // Frame Door
      ctx.fillStyle = '#0f172a'; // hollow gate entrance
      ctx.fillRect(gsx, gsy - dh, dw, dh);
      ctx.strokeStyle = '#2dd4bf'; // teal glow border
      ctx.lineWidth = 4;
      ctx.strokeRect(gsx, gsy - dh, dw, dh);

      // Door Knob
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(gsx + dw * 0.8, gsy - dh/2, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. RENDER THE autonomous TRAVELER FIGURE (Section 8.1 / SVG pure-code design)
    let drawX = s.figureX;
    let drawY = s.figureY;
    let drawAlpha = 1.0;
    let scaleX = 1.0;
    let scaleY = 1.0;
    let rotation = 0.0;
    const t = s.timeInDeathState;

    if (s.figureState === 'dead') {
      if (deathReason === 'drown') {
        // "bobs, sinks, then fades"
        if (t < 0.6) {
          // Bobbing in water near water level
          drawY = s.waterLevel - 0.4 + Math.sin(t * 15) * 0.12;
          rotation = Math.sin(t * 8) * 0.25; // slight dizzy rocking
        } else {
          // Sinking
          const sinkTime = t - 0.6;
          drawY = s.waterLevel - 0.4 - sinkTime * 1.5;
          rotation = 0.25 + sinkTime * 0.4;
          drawAlpha = Math.max(0.2, 1.0 - sinkTime * 1.3); // fade down to 20% opacity, never fully invisible
        }
      } else if (deathReason === 'fall') {
        // "cartoonish spin, thud"
        if (t < 0.5) {
          // Spinning down rapid fall
          drawY = Math.max(-2.0, s.figureY - t * 4); // force drop
          rotation = t * Math.PI * 4; // comedy spin
        } else {
          // Thud! Squashed flat at bottom
          drawY = -2.0; // Rest at pit bottom
          rotation = 0;
          scaleX = 1.6; // squash & stretch
          scaleY = 0.4;
        }
      } else if (deathReason === 'collision') {
        // dizzy backward fly-back
        if (t < 0.6) {
          drawX = s.figureX - t * 2.2;
          drawY = Math.max(s.figureY, s.figureY + Math.sin((t / 0.6) * Math.PI) * 0.8);
          rotation = -t * Math.PI * 2.5;
        } else {
          // Landed flat on back on the ground floor
          drawX = s.figureX - 0.6 * 2.2;
          drawY = s.figureY;
          rotation = -Math.PI / 2;
          scaleX = 1.1;
          scaleY = 0.7; // slightly squished
        }
      } else if (deathReason === 'time') {
        // Nervous vibration then forward fall
        if (t < 0.6) {
          drawX = s.figureX + Math.sin(t * 30) * 0.05;
          rotation = Math.sin(t * 15) * 0.08;
        } else {
          drawY = s.figureY;
          rotation = Math.PI / 2; // fallen forward flat
          scaleY = 0.8;
          scaleX = 1.05;
        }
      }
    }

    const fsx = worldToScreenX(drawX);
    const fsy = worldToScreenY(drawY);
    const fw = 0.4 * unitScale;
    const fh = 1.0 * unitScale;

    // Save Context for rotations if needed
    ctx.save();
    ctx.globalAlpha = drawAlpha;

    // Perform translation, rotation and comedy scale operations around center bottom of figure
    ctx.translate(fsx + fw/2, fsy);
    ctx.rotate(rotation);
    ctx.scale(scaleX, scaleY);

    // Gust wind push skew effect (leans character forward into wind resistance!)
    if (s.gustPushDuration > 0 && s.figureState !== 'dead') {
      ctx.transform(1, 0, -0.18, 1, 0, 0); // Skew forward
    }

    // Move coordinate space back so we render relative to (fsx, fsy)
    ctx.translate(-(fsx + fw/2), -fsy);

    // Smooth movement bob offsets
    const stride = s.figureState === 'ground' ? Math.sin(Date.now() / 120) : 0;
    const swimBob = s.figureState === 'float' ? Math.sin(Date.now() / 180) * 3 : 0;

    // A. Hair/Head
    ctx.fillStyle = '#1e293b'; // deep hair slate
    ctx.beginPath();
    ctx.arc(fsx + fw/2, fsy - fh + 10 + swimBob, 9, 0, Math.PI * 2);
    ctx.fill();

    // B. Face Skin
    ctx.fillStyle = '#fed7aa'; // soft peach skin
    ctx.beginPath();
    ctx.arc(fsx + fw/2 + (s.figureState === 'dead' ? 0 : 2), fsy - fh + 11 + swimBob, 7, 0, Math.PI * 2);
    ctx.fill();

    // C. Cozy Torso / Poncho Coat matching the unhurried traveler
    ctx.fillStyle = s.rainCoatDuration > 0 ? '#facc15' : '#ec4899'; // yellow raincoat or pink poncho
    ctx.fillRect(fsx + fw/2 - 6, fsy - fh + 18 + swimBob, 12, 18);
    
    // Draw carrying bag/lantern straps (Section 8.1 notes: carries small bag/lantern)
    ctx.strokeStyle = '#fef08a'; // gold strapped bag
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(fsx + fw/2 - 5, fsy - fh + 18);
    ctx.lineTo(fsx + fw/2 + 6, fsy - fh + 28);
    ctx.stroke();

    // D. Animated walking legs
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();

    if (s.figureState === 'ground') {
      // Leg 1
      ctx.moveTo(fsx + fw/2 - 3, fsy - fh + 36);
      ctx.lineTo(fsx + fw/2 - 5 + stride * 4, fsy);
      // Leg 2
      ctx.moveTo(fsx + fw/2 + 3, fsy - fh + 36);
      ctx.lineTo(fsx + fw/2 + 5 - stride * 4, fsy);
    } else if (s.figureState === 'float' || s.figureState === 'submerged') {
      // Extended swimming limbs
      ctx.moveTo(fsx + fw/2 - 3, fsy - fh + 36);
      ctx.lineTo(fsx + fw/2 - 8, fsy - fh + 42 + swimBob);
      ctx.moveTo(fsx + fw/2 + 3, fsy - fh + 36);
      ctx.lineTo(fsx + fw/2 + 8, fsy - fh + 42 - swimBob);
    } else {
      // Fallen crumple
      ctx.moveTo(fsx + fw/2 - 3, fsy - fh + 36);
      ctx.lineTo(fsx + fw/2 - 5, fsy - 5);
      ctx.moveTo(fsx + fw/2 + 3, fsy - fh + 36);
      ctx.lineTo(fsx + fw/2 + 5, fsy - 5);
    }
    ctx.stroke();

    // Draw little yellow gold lantern on bottom right side of coat
    if (s.figureState !== 'dead') {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(fsx + fw/2 + 5, fsy - fh + 24 + swimBob / 2, 6, 8);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(fsx + fw/2 + 6, fsy - fh + 26 + swimBob / 2, 4, 4);
    }

    // E. COMPANION SYSTEM ON HEAD
    const isFrogUnlocked = s.levelId > 10 || s.isEndless;
    if (isFrogUnlocked && s.figureState !== 'dead') {
      const frogYOffset = -fh + 10 + swimBob;
      
      // Draw tiny green dome body
      ctx.fillStyle = '#22c55e'; // Frog green
      ctx.beginPath();
      ctx.ellipse(fsx + fw/2, fsy + frogYOffset, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Frog bubble eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(fsx + fw/2 - 4, fsy + frogYOffset - 4, 2.5, 0, Math.PI * 2);
      ctx.arc(fsx + fw/2 + 4, fsy + frogYOffset - 4, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(fsx + fw/2 - 4, fsy + frogYOffset - 4, 1.2, 0, Math.PI * 2);
      ctx.arc(fsx + fw/2 + 4, fsy + frogYOffset - 4, 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Cute little cheeks
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(fsx + fw/2 - 3, fsy + frogYOffset + 1, 1.0, 0, Math.PI * 2);
      ctx.arc(fsx + fw/2 + 3, fsy + frogYOffset + 1, 1.0, 0, Math.PI * 2);
      ctx.fill();

      // Croak warning text bubble above head
      if (s.frogCroakVisible > 0) {
        ctx.save();
        ctx.translate(fsx + fw/2, fsy + frogYOffset - 16);
        
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-24, -14, 48, 14, 4);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.lineTo(4, 0);
        ctx.lineTo(0, 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#15803d';
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('*CROAK!*', 0, -5);
        ctx.restore();
      }
    }

    ctx.restore();

    // F. UI TIMERS / HUD AT TRAVELER CORE (Keeps rotation independent)
    if (s.rainCoatDuration > 0 && s.figureState !== 'dead') {
      const rx = fsx + fw/2;
      const ry = fsy - fh/2 + swimBob;
      const radius = 22;
      
      // Backing ring track
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.25)';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.arc(rx, ry, radius, 0, Math.PI * 2);
      ctx.stroke();
      
      // Progress timer countdown arc
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(rx, ry, radius, -Math.PI / 2, -Math.PI / 2 + (s.rainCoatDuration / 6.0) * Math.PI * 2);
      ctx.stroke();
    }

    // 5.5. COMEDIC EXTRA GRAPHICAL DETAILS FOR DEATH EVENTS
    if (s.figureState === 'dead') {
      const centerX = fsx + fw / 2;

      if (deathReason === 'drown') {
        // Draw 3 comedy bubble streams rising straight up
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        for (let i = 0; i < 4; i++) {
          const bubbleAge = (t * 0.8 + i * 0.3) % 1.2;
          const bX = centerX + Math.sin(bubbleAge * 8 + i) * 12;
          const bY = fsy - fh * 0.7 - bubbleAge * 45;
          ctx.beginPath();
          ctx.arc(bX, bY, 2.5 + (i % 2) * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (deathReason === 'fall') {
        // Thud! Draw a little comic impact burst and dizzy swirlies
        if (t >= 0.5) {
          // Ground impact starburst / check lines
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 4) {
            const stretch = 12 + Math.sin(t * 10) * 4;
            const startR = 15;
            ctx.moveTo(centerX + Math.cos(angle) * startR, fsy - 5);
            ctx.lineTo(centerX + Math.cos(angle) * (startR + stretch), fsy - 5);
          }
          ctx.stroke();

          // Action words: "THUD!" floating comically
          ctx.fillStyle = '#f97316';
          ctx.font = '900 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText("THUD!", centerX, fsy - fh - 12 + Math.cos(t * 8) * 3);

          // Dizzy bird / circle orbits
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(centerX, fsy - fh - 4, 15, 5, Date.now() / 200, 0, Math.PI * 2);
          ctx.stroke();

          // Mini little star traveling on orbit
          const orbitAngle = Date.now() / 150;
          const starX = centerX + Math.cos(orbitAngle) * 15;
          const starY = (fsy - fh - 4) + Math.sin(orbitAngle) * 5;
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(starX, starY, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (deathReason === 'collision') {
        if (t >= 0.6) {
          // Landed flat. Draw dizzy golden rotating stars over head
          const starsNum = 3;
          for (let i = 0; i < starsNum; i++) {
            const starAngle = (Date.now() / 220) + (i * (Math.PI * 2 / starsNum));
            const headX = fsx - fh + 15;
            const headY = fsy - fw / 2;
            const sX = headX + Math.cos(starAngle) * 14;
            const sY = headY + Math.sin(starAngle) * 6 - 8;
            
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.arc(sX, sY, 3, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.4)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(headX, headY - 8, 14, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Comedic action text "POW!"
          ctx.fillStyle = '#f87171';
          ctx.font = '900 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText("BUMP!", fsx - fh + 15, fsy - fh / 2 - 18);
        }
      } else if (deathReason === 'time') {
        const steamAge = (t * 1.5) % 1.0;
        // Draw puff of steam from head
        ctx.fillStyle = 'rgba(241, 245, 249, 0.7)';
        ctx.beginPath();
        ctx.arc(centerX + (t < 0.6 ? Math.sin(t * 30)*3 : -fh/2), fsy - fh - (t < 0.6 ? 5 : 0) - steamAge * 15, 6 * (1 - steamAge * 0.4), 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#94a3b8';
        ctx.font = '900 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText("TEMPUS!", centerX, fsy - fh - 15);
      }
    }

    // 6. RENDER THE FLUID UNIFORM TRANSLUCENT TIDE WATER LAYER (GDD Section 8.2)
    const swWaterY = worldToScreenY(s.waterLevel);
    
    // Smooth wavy ripples along surface tile using overlapping sines
    const offset = Date.now() / 450;
    ctx.fillStyle = 'rgba(14, 165, 233, 0.45)'; // beautiful aqua blue overlay (45% opacity)
    
    ctx.beginPath();
    ctx.moveTo(0, swWaterY);
    for (let x = 0; x <= screenWidth; x += 10) {
      const rx = s.cameraX + x / unitScale;
      // High-resolution double sine wave layer
      const waveHeight = Math.sin(rx * 2.2 + offset) * 5 + Math.cos(rx * 0.9 + offset * 1.5) * 3;
      ctx.lineTo(x, swWaterY + waveHeight);
    }
    ctx.lineTo(screenWidth, screenHeight);
    ctx.lineTo(0, screenHeight);
    ctx.closePath();
    ctx.fill();

    // Drawing surface wave highlighted cap
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, swWaterY);
    for (let x = 0; x <= screenWidth; x += 10) {
      const rx = s.cameraX + x / unitScale;
      const waveHeight = Math.sin(rx * 2.2 + offset) * 5 + Math.cos(rx * 0.9 + offset * 1.5) * 3;
      ctx.lineTo(x, swWaterY + waveHeight);
    }
    ctx.stroke();

    // 7. UNDERWATER MOUNT OVERLAY IF PLAYER SUBMERGED (40% Opacity blue filter)
    if (s.figureState === 'submerged') {
      ctx.fillStyle = 'rgba(2, 132, 199, 0.2)';
      ctx.fillRect(0, 0, screenWidth, screenHeight);
    }

    // 8. GRAPHICS HUD BUBBLING BREATH METER ABOVE HEAD (Section 8.4)
    // Rendered directly above traveler, NOT fixed to edge.
    if (s.breath < vars.breath_max_seconds && s.breath > 0) {
      const breathBarW = 44;
      const breathBarH = 6;
      const bx = fsx + fw/2 - breathBarW / 2;
      const by = fsy - fh - 14 + swimBob;

      // Base background empty
      ctx.fillStyle = 'rgba(244, 63, 94, 0.2)'; // semi-trans p-red
      ctx.fillRect(bx, by, breathBarW, breathBarH);

      // Filled progress (turns from blue to red as it drains)
      const ratio = s.breath / vars.breath_max_seconds;
      ctx.fillStyle = ratio > 0.4 ? '#38bdf8' : '#ef4444'; // blue to red
      ctx.fillRect(bx, by, breathBarW * ratio, breathBarH);
      
      // Draw small bubble particles float above head
      if (Math.random() < 0.15) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.beginPath();
        ctx.arc(fsx + fw/2 + Math.sin(Date.now() / 80) * 8, by - 6 - Math.random() * 8, 2.5 + Math.random() * 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  // Click / Press controls to raise tide
  const handleInteractionStart = () => {
    if (deathReason) {
      // Tap anywhere restart trigger - only active after 1.2s of death animation!
      if (showDeathOverlay) {
        handleRestart();
      }
      return;
    }
    if (winOverlay) return;

    stateRef.current.isHolding = true;
  };

  const handleInteractionEnd = () => {
    stateRef.current.isHolding = false;
  };

  const handleRestart = () => {
    // Reset all state values safely
    setIsPaused(false);
    setDeathReason(null);
    setShowDeathOverlay(false);
    setWinOverlay(false);
    setTimeLeft(level?.parTime || 30.0);
    setTimeTrialBeaten(false);
    
    audio.playSFX('ui_click');
    audio.playMusic('gameplay');
    audio.setSubmerged(false);

    stateRef.current = {
      running: true,
      isEndless: !level,
      levelId: level?.id || -1,
      packId: level?.packId || 5,
      distanceTraveled: 0,
      timeElapsed: 0,
      timeInDeathState: 0.0,
      celebrationTimer: 1.5,
      attemptsInSession: stateRef.current.attemptsInSession + 1,
      
      waterLevel: 0.0,
      waterVelocity: 0.0,
      isHolding: false,

      figureX: 2.0,
      figureY: 0.0,
      figureYVel: 0.0,
      figureState: 'ground',
      figureSpeed: 2.0,
      breath: vars.breath_max_seconds,
      deathTriggered: false,
      
      activeWaterfallX: -1,
      cameraX: 0.0,

      endlessSpawnedX: level ? 0 : 15,
      obstacles: level ? [...level.obstacles] : [],
      levelLength: level?.length || 1000000,

      rainCoatDuration: 0.0,
      gustPushDuration: 0.0,
      gustPushTimer: 12.0 + Math.random() * 10.0,
      seedCount: 0,
      frogCroakCooldown: 0.0,
      frogCroakVisible: 0.0,
      pickups: [] as { id: string; type: 'rain_coat' | 'seed_bag'; x: number; y: number; collected: boolean }[],
      placedStones: [] as { id: string; x: number; width: number; y: number; lifeLeft: number }[],
      leafParticles: [] as { x: number; y: number; vx: number; vy: number; rot: number; rotSpeed: number; fType: number }[],
      logs: [] as { id: string; x: number; width: number; y: number; vx: number }[],
    };

    initializePickupsForLevel();

    if (!level) {
      // Restart endless mode segments
      for (let i = 0; i < 4; i++) {
        const seg = generateEndlessSegment(stateRef.current.endlessSpawnedX, 0);
        stateRef.current.obstacles.push(...seg);
        stateRef.current.endlessSpawnedX += 10;
      }
    }
  };

  const handlePauseToggle = () => {
    audio.playSFX('ui_click');
    setIsPaused(!isPaused);
  };

  const handleExit = () => {
    audio.playSFX('ui_click');
    onExit();
  };

  const winAndAdvance = () => {
    audio.playSFX('ui_click');
    onWin(level?.id || 1, starsAwarded, completionTime, timeTrialBeaten);
  };

  const toggleMuteAll = () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    audio.setMusicMute(nextMute);
    audio.setSfxMute(nextMute);
  };

  return (
    <div className="relative w-full h-full flex flex-col bg-slate-900 select-none overflow-hidden" id="viewport-frame" ref={containerRef}>
      
      {/* 1. HTML5 Canvas Renderer */}
      <canvas
        ref={canvasRef}
        onMouseDown={handleInteractionStart}
        onMouseUp={handleInteractionEnd}
        onMouseLeave={handleInteractionEnd}
        onTouchStart={(e) => { e.preventDefault(); handleInteractionStart(); }}
        onTouchEnd={(e) => { e.preventDefault(); handleInteractionEnd(); }}
        className="absolute inset-0 w-full h-full cursor-pointer z-0 touch-none"
      />

      {/* 1.5. TIME TRIAL COUNTDOWN FLOATING BADGE */}
      {isTimeTrial && level && !winOverlay && !deathReason && !isPaused && (
        <div className="absolute top-5 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center pointer-events-none select-none">
          <motion.div 
            animate={timeLeft < 5 ? { scale: [1, 1.12, 1], transition: { repeat: Infinity, duration: 0.5 } } : {}}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full backdrop-blur-md font-mono text-xs font-black shadow-lg border transition-colors duration-300
              ${timeLeft < 5 
                ? 'bg-rose-950/95 border-rose-500/80 text-rose-400 shadow-rose-500/20' 
                : 'bg-slate-950/90 border-amber-500/50 text-amber-500 shadow-amber-500/10'
              }`}
          >
            <Timer className={`w-3.5 h-3.5 ${timeLeft < 5 ? 'animate-bounce' : 'animate-pulse'}`} />
            <span>{timeLeft.toFixed(1)}s</span>
          </motion.div>
          <span className={`text-[8px] font-extrabold tracking-widest uppercase mt-1 font-mono transition-colors duration-300
            ${timeLeft < 5 ? 'text-rose-500/90 animate-pulse' : 'text-amber-500/80'}`}
          >
            TIME TRIAL LIMIT
          </span>
        </div>
      )}

      {/* 2. HUD INTERFASE (Header with pause, indicators - GDD Section 6) */}
      <header className="relative z-10 w-full px-5 py-4 flex justify-between items-center bg-gradient-to-b from-black/20 to-transparent pointer-events-none">
        
        {/* Pack title and Level count info */}
        <div className="flex flex-col">
          <span className="text-[9px] font-mono tracking-widest text-white/50 uppercase">
            {level ? level.packTitle : 'INFINTY MODE'}
          </span>
          <h2 className="text-sm font-black tracking-tight text-white/90">
            {level ? `${level.id}. ${level.name}` : `${stateRef.current.distanceTraveled} METERS`}
          </h2>
        </div>

        {/* Top-Right action strip */}
        <div className="flex items-center gap-3 pointer-events-auto">
          <button
            onClick={toggleMuteAll}
            className="p-2 bg-black/30 backdrop-blur-md rounded-full border border-white/10 text-white/80 hover:text-white hover:bg-black/40 focus:outline-none"
            id="hud-mute-btn"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          
          <button
            onClick={handlePauseToggle}
            className="p-2 px-3 bg-black/30 backdrop-blur-md rounded-full border border-white/10 text-xs font-mono font-bold text-white/80 hover:text-white hover:bg-black/40 flex items-center gap-1 focus:outline-none"
            id="hud-pause-btn"
          >
            <Menu className="w-4 h-4" />
            PAUSE
          </button>
        </div>
      </header>

      {/* 2.5 EVENT STATUS HUD ITEMS (Seed counter, Raincoat timer, active Companions) */}
      <div className="absolute top-18 left-5 z-10 flex flex-col gap-1.5 pointer-events-none select-none font-mono text-[10px]">
        {/* Seed Bag counter */}
        <div id="seed-bag-hud" className="hidden items-center gap-1.5 px-2.5 py-1 bg-black/45 border border-amber-500/30 rounded-lg text-amber-400 backdrop-blur-md shadow-lg font-black">
          <span className="text-xs">🎒</span>
          <span>Seeds: <strong id="seed-hud-count" className="text-white text-xs">0</strong> (Tap dry space to grow stepping stone!)</span>
        </div>
        
        {/* Raincoat immunity bar */}
        <div id="raincoat-hud" className="hidden items-center gap-1.5 px-2.5 py-1 bg-black/45 border border-yellow-500/30 rounded-lg text-yellow-400 backdrop-blur-md shadow-lg font-black">
          <span className="text-xs">🧥</span>
          <span>Immune: <strong id="raincoat-hud-timer" className="text-white text-xs">0.0s</strong></span>
        </div>

        {/* Gust Push Wind indicator */}
        <div id="gust-hud" className="hidden items-center gap-1.5 px-2.5 py-1 bg-black/45 border border-cyan-400/30 rounded-lg text-cyan-400 animate-pulse backdrop-blur-md shadow-lg font-black">
          <span className="text-xs">🍃</span>
          <span>Gust Active! 1.5x Speed Boost</span>
        </div>

        {/* Active Companion status */}
        <div id="companion-hud" className="hidden items-center gap-1.5 px-2.5 py-1 bg-black/45 border border-green-400/25 rounded-lg text-green-400 backdrop-blur-md shadow-lg font-black font-mono">
          <span className="text-xs">🐸</span>
          <span id="companion-hud-text">Companion Equipped</span>
        </div>
      </div>

      {/* 3. VERTICAL WATER INDICATOR BAR (GDD Section 8.4 right edge) */}
      <div 
        className="absolute top-1/4 right-3 w-3 h-1/2 bg-white/10 backdrop-blur-md rounded-full border border-white/10 z-10 select-none flex flex-col justify-end pointer-events-none"
        title="Water Height Meter"
        id="water-height-indicator"
      >
        <div className="absolute inset-0 rounded-full overflow-hidden flex flex-col justify-end">
          <div 
            id="water-level-fill"
            className="w-full bg-gradient-to-t from-cyan-500 to-sky-400 rounded-full transition-all duration-75"
            style={{ height: `${(stateRef.current.waterLevel / vars.water_max_level) * 100}%` }}
          />
        </div>
        {/* Notch showing target slider level */}
        <div 
          id="water-level-notch"
          className="absolute left-1/2 -translate-x-1/2 w-4.5 h-1.5 bg-yellow-400 border border-slate-900 rounded-full transition-all duration-75 shadow-sm"
          style={{ bottom: `calc(${(stateRef.current.waterLevel / vars.water_max_level) * 100}% - 3px)` }}
        />
      </div>

      {/* 4. TAP TO RISE WATER INSTRUCTIONAL TIP (Fades in on ground idle) */}
      {!winOverlay && !deathReason && !isPaused && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 pointer-events-none text-center">
          <span className="text-[10px] font-bold tracking-widest text-slate-400/80 uppercase px-4 py-1.5 rounded-full bg-black/10 backdrop-blur-md border border-white/5 font-mono select-none">
            {stateRef.current.isHolding ? 'RISING TIDE...' : 'TAP & HOLD SCREEN TO SHIFT TIDE'}
          </span>
        </div>
      )}

      {/* 5. GENTLE FAIL RESTRT OVERLAY (Section 4.2: Tap anywhere -> instant restart) */}
      <AnimatePresence>
        {deathReason && showDeathOverlay && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleRestart}
            className="absolute inset-0 bg-rose-950/25 backdrop-blur-xs flex flex-col items-center justify-center p-6 z-20 cursor-pointer"
            id="fail-overlay"
          >
            <motion.div
              initial={{ scale: 0.9, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-3xl p-6 shadow-2xl text-center flex flex-col items-center gap-4 border border-slate-100 max-w-[280px]"
            >
              <div className="w-12 h-12 bg-rose-50 rounded-full flex items-center justify-center text-rose-500">
                <RotateCcw className="w-5.5 h-5.5 animate-spin-slow" />
              </div>
              <div>
                <span className="text-[10px] font-extrabold tracking-widest text-rose-500 uppercase font-mono block mb-1">
                  {deathReason === 'drown' 
                    ? 'TRAVELER DROWNED' 
                    : deathReason === 'fall' 
                      ? 'TRAVELER FELL' 
                      : deathReason === 'time'
                        ? 'TIME EXPIRED'
                        : 'IMPACT COLLISION'
                  }
                </span>
                <h3 className="text-base font-black tracking-tight text-slate-800">
                  {deathReason === 'time' ? 'Speed up next time!' : "Oops, let's try again!"}
                </h3>
                <p className="text-[11px] text-slate-400 font-semibold mt-1">
                  Tap anywhere to restart.
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 6. RESULTS VICTORY overlay (Section 4.3) */}
      <AnimatePresence>
        {winOverlay && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-md flex items-center justify-center p-6 z-20"
            id="win-overlay"
          >
            <motion.div
              initial={{ scale: 0.92, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              className="w-full max-w-[320px] bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 text-slate-800 flex flex-col gap-6"
            >
              <div className="text-center">
                <span className="text-[10px] font-mono tracking-widest text-cyan-600 font-black uppercase bg-cyan-50 border border-cyan-100 px-3 py-1 rounded-full inline-block mb-3">
                  LEVEL COMPLETED
                </span>
                <h3 className="text-xl font-black tracking-tight text-slate-800">
                  {level?.name}
                </h3>
              </div>

              {/* Stars display (with short stagger/bounce chime triggers handled sequentially) */}
              <div className="flex gap-2 justify-center items-center py-1">
                {[1, 2, 3].map((index) => {
                  const gained = index <= starsAwarded;
                  return (
                    <motion.div
                      key={index}
                      initial={{ scale: 0, rotate: -20 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={
                        gained
                          ? { delay: 0.2 + index * 0.15, type: 'spring', stiffness: 180, damping: 12 }
                          : { delay: 0.2 + index * 0.15, type: 'spring', stiffness: 100, damping: 20 }
                      }
                      className="p-1"
                    >
                      <Award 
                        className={`w-12 h-12 ${gained ? 'text-amber-400 stroke-amber-400 fill-amber-400' : 'text-slate-200 stroke-slate-200'}`} 
                      />
                    </motion.div>
                  );
                })}

                {/* Additional Glowing Gold Time Trial Badge on Success */}
                {timeTrialBeaten && (
                  <motion.div
                    initial={{ scale: 0, rotate: -30 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ delay: 0.8, type: 'spring', stiffness: 180, damping: 10 }}
                    className="p-1.5 bg-amber-500/10 rounded-full border border-amber-400/30 flex items-center justify-center relative shadow-md shadow-amber-500/10 mb-0.5"
                    title="Time Trial Accomplished!"
                    id="win-time-trial-badge"
                  >
                    <div className="absolute inset-0 bg-amber-400/20 rounded-full blur-xs animate-pulse" />
                    <Timer className="w-9 h-9 text-amber-500 fill-amber-300/40 relative z-10" />
                  </motion.div>
                )}
              </div>

              {/* Stats box */}
              <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col gap-2.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Your Time</span>
                  <span className="text-slate-800 font-extrabold font-mono text-xs">{completionTime}s</span>
                </div>
                {bestTime > 0 && (
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Personal Best</span>
                    <span className="text-slate-800 font-extrabold font-mono text-xs">{bestTime.toFixed(1)}s</span>
                  </div>
                )}
                {newBestTime && (
                  <div className="text-center text-[10px] font-mono tracking-widest font-bold text-teal-600 uppercase bg-teal-50 border border-teal-100 p-1 rounded-lg mt-0.5 animate-pulse">
                    ★ NEW BEST RECORD! ★
                  </div>
                )}
                {isTimeTrial && level && (
                  <div className="flex justify-between items-center text-xs border-t border-slate-100 pt-2.5 mt-0.5">
                    <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Par Time Goal</span>
                    <span className="text-slate-800 font-extrabold font-mono text-xs">{level.parTime}s</span>
                  </div>
                )}
                {timeTrialBeaten && (
                  <div className="text-center text-[10px] font-mono tracking-widest font-bold text-amber-600 bg-amber-50 border border-amber-100 p-1 rounded-lg mt-0.5 select-none animate-pulse">
                    ⚡ TIME TRIAL CONQUERED! ⚡
                  </div>
                )}
              </div>

              {/* Buttons */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={handleRestart}
                  className="py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full text-xs font-extrabold tracking-widest uppercase transition-colors outline-none cursor-pointer"
                  id="results-retry-btn"
                >
                  RETRY
                </button>
                <button
                  onClick={winAndAdvance}
                  className="py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-full text-xs font-extrabold tracking-widest uppercase flex items-center justify-center gap-1 transition-colors outline-none cursor-pointer"
                  id="results-next-btn"
                >
                  NEXT LEVEL
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 7. PAUSE OVERLAY (GDD Section 11 screen overlays) */}
      <AnimatePresence>
        {isPaused && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 bg-slate-950/40 backdrop-blur-md flex items-center justify-center p-6 z-20"
            id="pause-overlay"
          >
            <motion.div
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              className="w-full max-w-[280px] bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 text-slate-800 flex flex-col gap-4"
            >
              <h3 className="text-sm font-black tracking-widest uppercase border-b border-slate-100 pb-2 flex items-center gap-2">
                ⏸ GAME PAUSED
              </h3>

              <div className="flex flex-col gap-2.5">
                <button
                  onClick={handlePauseToggle}
                  className="w-full py-3.5 bg-slate-900 text-white rounded-full text-xs font-extrabold tracking-widest uppercase hover:bg-slate-800 transition-colors focus:outline-none"
                  id="pause-resume-btn"
                >
                  RESUME WALK
                </button>
                <button
                  onClick={handleRestart}
                  className="w-full py-3.5 bg-slate-100 text-slate-700 rounded-full text-xs font-extrabold tracking-widest uppercase hover:bg-slate-200 transition-colors focus:outline-none"
                  id="pause-restart-btn"
                >
                  RESTART LEVEL
                </button>
                <button
                  onClick={handleExit}
                  className="w-full py-3.5 bg-rose-50 text-rose-600 rounded-full text-xs font-extrabold tracking-widest uppercase hover:bg-rose-100 transition-colors focus:outline-none"
                  id="pause-exit-btn"
                >
                  EXIT TO PACKS
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
