// Web Audio API Audio Engine for Tide Game
// Synthesizes high-fidelity ambient soundtrack, low-passed underwater filters, bubbles, footsteps, collision wood knocks, pings, and doorbell chimes dynamically.

class TideAudioEngine {
  private ctx: AudioContext | null = null;
  private musicVolumeNode: GainNode | null = null;
  private sfxVolumeNode: GainNode | null = null;
  
  // Channels and nodes
  private bgmSource: AudioScheduledSourceNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private musicMute: boolean = false;
  private sfxMute: boolean = false;
  
  // Ambient Music Synthesizer Timer
  private musicIntervalId: any = null;
  private currentTrack: 'menu' | 'gameplay' | 'none' = 'none';
  private currentSubmerged: boolean = false;

  constructor() {
    // Lazy initialisation to prevent audio playing before user interaction
  }

  public init() {
    if (this.ctx) return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioContextClass();
      
      // Music Volume Gain Node
      this.musicVolumeNode = this.ctx.createGain();
      this.musicVolumeNode.gain.setValueAtTime(this.musicMute ? 0 : 0.2, this.ctx.currentTime);
      
      // SFX Volume Gain Node
      this.sfxVolumeNode = this.ctx.createGain();
      this.sfxVolumeNode.gain.setValueAtTime(this.sfxMute ? 0 : 0.4, this.ctx.currentTime);

      // Lowpass Filter Node for submerged filtering
      this.filterNode = this.ctx.createBiquadFilter();
      this.filterNode.type = 'lowpass';
      this.filterNode.frequency.setValueAtTime(10000, this.ctx.currentTime); // Standard fully open

      // Connections: [Music Nodes] -> [Filter] -> [Music Volume] -> [Destination]
      // Connections: [SFX Node] ------------> [SFX Volume] -> [Destination]
      this.filterNode.connect(this.musicVolumeNode);
      this.musicVolumeNode.connect(this.ctx.destination);
      this.sfxVolumeNode.connect(this.ctx.destination);

      // Restore stored configurations
      const savedMusic = localStorage.getItem('tide_music_enabled');
      const savedSfx = localStorage.getItem('tide_sfx_enabled');
      if (savedMusic === 'false') this.setMusicMute(true);
      if (savedSfx === 'false') this.setSfxMute(true);

    } catch (e) {
      console.error('Failed to initialize Web Audio API: ', e);
    }
  }

  private resumeContext() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setMusicMute(mute: boolean) {
    this.musicMute = mute;
    localStorage.setItem('tide_music_enabled', mute ? 'false' : 'true');
    if (this.musicVolumeNode && this.ctx) {
      this.musicVolumeNode.gain.setTargetAtTime(mute ? 0 : 0.15, this.ctx.currentTime, 0.1);
    }
  }

  public isMusicMuted(): boolean {
    return this.musicMute;
  }

  public setSfxMute(mute: boolean) {
    this.sfxMute = mute;
    localStorage.setItem('tide_sfx_enabled', mute ? 'false' : 'true');
    if (this.sfxVolumeNode && this.ctx) {
      this.sfxVolumeNode.gain.setTargetAtTime(mute ? 0 : 0.4, this.ctx.currentTime, 0.05);
    }
  }

  public isSfxMuted(): boolean {
    return this.sfxMute;
  }

  // Soft Ambient Procedural Soundtrack Loops
  // Joe Hisaishi style piano / Ólafur Arnalds sparse soft ambient tones
  public playMusic(track: 'menu' | 'gameplay' | 'none') {
    this.init();
    this.resumeContext();
    if (!this.ctx) return;

    if (this.currentTrack === track) return;
    this.stopMusic();
    this.currentTrack = track;

    if (track === 'none') return;

    let beat = 0;
    // Simple piano notes array (frequency values in Hz)
    // Peaceful major pentatonic / minor 7ths
    const menuNotes = [
      261.63, 293.66, 329.63, 392.00, 440.00, // C4, D4, E4, G4, A4
      523.25, 587.33, 659.25, 783.99, 880.00  // C5, D5, E5, G5, A5
    ];

    const gameplayNotes = [
      220.00, 261.63, 293.66, 349.23, 392.00, // A3, C4, D4, F4, G4
      440.00, 523.25, 587.33, 698.46, 783.99  // A4, C5, D5, F5, G5
    ];

    const notes = track === 'menu' ? menuNotes : gameplayNotes;

    // We'll generate lovely ambient pads and random gentle piano plucks on intervals
    this.musicIntervalId = setInterval(() => {
      if (!this.ctx || this.ctx.state === 'suspended' || this.musicMute) return;

      const now = this.ctx.currentTime;

      // Base Pad layer (warm low chord) once every 8 beats
      if (beat % 8 === 0) {
        this.playSoftChord(track === 'menu' ? [130.81, 196.00, 329.63] : [146.83, 220.00, 349.23], 6.0); // C major / D minor base
      }

      // Random elegant melody plucks
      if (Math.random() > (track === 'menu' ? 0.3 : 0.45)) {
        const randomNoteIndex = Math.floor(Math.random() * notes.length);
        const freq = notes[randomNoteIndex];
        this.playPianoTone(freq, 2.0);
      }

      beat++;
    }, track === 'menu' ? 1200 : 1500); // tempo: slower tender notes
  }

  public setSubmerged(submerged: boolean) {
    this.init();
    if (!this.ctx || !this.filterNode) return;
    this.currentSubmerged = submerged;
    
    // Smooth transitions for the muffle filter
    const targetFreq = submerged ? 300 : 12000;
    this.filterNode.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.35);
  }

  private stopMusic() {
    if (this.musicIntervalId) {
      clearInterval(this.musicIntervalId);
      this.musicIntervalId = null;
    }
    this.currentTrack = 'none';
  }

  private playPianoTone(frequency: number, duration: number) {
    if (!this.ctx || !this.filterNode) return;
    
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    
    // Cozy sine + gentle square/triangle blend for a nice warm rhodes-like sound
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(frequency, now);

    // Apply low pass directly to each pluck to make it warm/intimate
    const pluckingFilter = this.ctx.createBiquadFilter();
    pluckingFilter.type = 'lowpass';
    pluckingFilter.frequency.setValueAtTime(800, now);
    pluckingFilter.frequency.exponentialRampToValueAtTime(150, now + duration);

    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.04, now + 0.05); // soft attach
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration); // smooth decay

    osc.connect(pluckingFilter);
    pluckingFilter.connect(gainNode);
    gainNode.connect(this.filterNode);

    osc.start(now);
    osc.stop(now + duration);
  }

  private playSoftChord(frequencies: number[], duration: number) {
    if (!this.ctx || !this.filterNode) return;

    const now = this.ctx.currentTime;
    const oscillators: OscillatorNode[] = [];
    const masterGain = this.ctx.createGain();

    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(0.02, now + 1.0); // extremely long soft attach
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    frequencies.forEach(f => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.connect(masterGain);
      osc.start(now);
      osc.stop(now + duration);
    });

    masterGain.connect(this.filterNode);
  }

  public triggerHaptics(type: 'light' | 'medium' | 'heavy' | 'double' | 'success' | 'warning' | 'splash' | 'collision') {
    if (this.sfxMute) return;
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        switch (type) {
          case 'light':
            navigator.vibrate(10);
            break;
          case 'medium':
            navigator.vibrate(25);
            break;
          case 'heavy':
            navigator.vibrate(55);
            break;
          case 'double':
            navigator.vibrate([15, 30, 20]);
            break;
          case 'success':
            navigator.vibrate([40, 50, 40, 50, 80]);
            break;
          case 'warning':
            navigator.vibrate([80, 50, 100]);
            break;
          case 'splash':
            navigator.vibrate([12, 35, 15, 45]);
            break;
          case 'collision':
            navigator.vibrate([35, 15, 15]);
            break;
        }
      } catch (e) {
        // Safe fallback for frames or browser limitations
      }
    }
  }

  // Synthesizes realistic pure-code Sound Effects with enhanced audio synthesis and haptic bindings
  public playSFX(event: 'footstep' | 'splash' | 'swim' | 'bubbles' | 'bubbles_intensify' | 'drown' | 'fall' | 'collision' | 'water_rise' | 'water_fall' | 'home_reached' | 'star_earned' | 'ui_click') {
    this.init();
    this.resumeContext();
    if (!this.ctx || this.sfxMute) return;

    const now = this.ctx.currentTime;

    switch (event) {
      case 'ui_click': {
        this.triggerHaptics('light');
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(1000, now);
        osc1.frequency.exponentialRampToValueAtTime(300, now + 0.04);
        
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(120, now);
        osc2.frequency.setValueAtTime(80, now + 0.02);

        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(this.sfxVolumeNode!);
        
        osc1.start(now);
        osc1.stop(now + 0.05);
        osc2.start(now);
        osc2.stop(now + 0.05);
        break;
      }
      
      case 'footstep': {
        // Wet sand/stone squish tap: randomize slightly to prevent ear fatigue
        const pitchM = 0.9 + Math.random() * 0.2;
        const bufferSize = this.ctx.sampleRate * 0.04;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const noiseFilter = this.ctx.createBiquadFilter();
        noiseFilter.type = 'bandpass';
        noiseFilter.frequency.setValueAtTime(250 * pitchM, now);
        noiseFilter.Q.setValueAtTime(5.0, now);

        const tapOsc = this.ctx.createOscillator();
        tapOsc.type = 'sine';
        tapOsc.frequency.setValueAtTime(180 * pitchM, now);
        tapOsc.frequency.exponentialRampToValueAtTime(60 * pitchM, now + 0.03);

        const gainNode = this.ctx.createGain();
        gainNode.gain.setValueAtTime(0.05, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

        noise.connect(noiseFilter);
        noiseFilter.connect(gainNode);
        tapOsc.connect(gainNode);
        gainNode.connect(this.sfxVolumeNode!);
        
        noise.start(now);
        noise.stop(now + 0.04);
        tapOsc.start(now);
        tapOsc.stop(now + 0.04);
        break;
      }

      case 'splash': {
        this.triggerHaptics('splash');
        
        // 1. Heavy water impact (filtered dynamic sweep)
        const bufferSize = this.ctx.sampleRate * 0.25;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(800, now);
        filter.frequency.exponentialRampToValueAtTime(120, now + 0.2);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxVolumeNode!);
        noise.start(now);
        noise.stop(now + 0.22);

        // 2. High-sparkling liquid droplets
        const bubbleCount = 4;
        for (let i = 0; i < bubbleCount; i++) {
          const delay = i * 0.03;
          const bOsc = this.ctx.createOscillator();
          const bGain = this.ctx.createGain();
          bOsc.type = 'sine';
          bOsc.frequency.setValueAtTime(600 + Math.random() * 500, now + delay);
          bOsc.frequency.exponentialRampToValueAtTime(1800 + Math.random() * 300, now + delay + 0.06);

          bGain.gain.setValueAtTime(0, now + delay);
          bGain.gain.linearRampToValueAtTime(0.04, now + delay + 0.01);
          bGain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.065);

          bOsc.connect(bGain);
          bGain.connect(this.sfxVolumeNode!);
          bOsc.start(now + delay);
          bOsc.stop(now + delay + 0.07);
        }
        break;
      }

      case 'swim': {
        this.triggerHaptics('light');
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(130, now);
        osc.frequency.linearRampToValueAtTime(170, now + 0.15);
        osc.frequency.linearRampToValueAtTime(130, now + 0.3);

        // Swish noise filter layer
        const bufferSize = this.ctx.sampleRate * 0.25;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(320, now);
        filter.frequency.linearRampToValueAtTime(450, now + 0.15);
        filter.frequency.linearRampToValueAtTime(280, now + 0.3);
        filter.Q.setValueAtTime(6.0, now);

        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0, now);
        noiseGain.gain.linearRampToValueAtTime(0.05, now + 0.08);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.06, now + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

        osc.connect(gain);
        gain.connect(this.sfxVolumeNode!);

        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.sfxVolumeNode!);

        osc.start(now);
        osc.stop(now + 0.3);
        noise.start(now);
        noise.stop(now + 0.3);
        break;
      }

      case 'bubbles':
      case 'bubbles_intensify': {
        const isIntense = event === 'bubbles_intensify';
        const count = isIntense ? 6 : 3;
        const duration = isIntense ? 0.12 : 0.25;
        const strength = isIntense ? 0.08 : 0.04;
        
        if (isIntense) {
          this.triggerHaptics('light');
        }

        for (let i = 0; i < count; i++) {
          const delay = i * (duration / count);
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          
          osc.type = 'sine';
          const startFreq = 220 + Math.random() * 200;
          osc.frequency.setValueAtTime(startFreq, now + delay);
          osc.frequency.exponentialRampToValueAtTime(startFreq * (2.0 + Math.random() * 0.8), now + delay + 0.08);

          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1500, now + delay);

          gain.gain.setValueAtTime(0, now + delay);
          gain.gain.linearRampToValueAtTime(strength * (0.8 + Math.random() * 0.4), now + delay + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.08);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(this.sfxVolumeNode!);
          osc.start(now + delay);
          osc.stop(now + delay + 0.09);
        }
        break;
      }

      case 'drown': {
        this.triggerHaptics('warning');
        
        // Multi-bubble "glug-glug-glug" descend sequence
        const glugs = 4;
        for (let i = 0; i < glugs; i++) {
          const delay = i * 0.08;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          
          osc.type = 'sine';
          const startF = 180 - (i * 25);
          osc.frequency.setValueAtTime(startF, now + delay);
          osc.frequency.exponentialRampToValueAtTime(startF * 0.4, now + delay + 0.15);

          gain.gain.setValueAtTime(0, now + delay);
          gain.gain.linearRampToValueAtTime(0.12, now + delay + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.15);

          osc.connect(gain);
          gain.connect(this.sfxVolumeNode!);
          osc.start(now + delay);
          osc.stop(now + delay + 0.16);
        }

        // Low frequency water engulf wash
        const subOsc = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(55, now);
        subOsc.frequency.exponentialRampToValueAtTime(40, now + 0.5);

        subGain.gain.setValueAtTime(0, now);
        subGain.gain.linearRampToValueAtTime(0.16, now + 0.15);
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);

        subOsc.connect(subGain);
        subGain.connect(this.sfxVolumeNode!);
        subOsc.start(now);
        subOsc.stop(now + 0.5);
        break;
      }

      case 'fall': {
        this.triggerHaptics('heavy');
        
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(350, now);
        osc.frequency.exponentialRampToValueAtTime(65, now + 0.4);

        // Falling wind rustle noise
        const bufferSize = this.ctx.sampleRate * 0.4;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1000, now);
        filter.frequency.exponentialRampToValueAtTime(150, now + 0.4);
        filter.Q.setValueAtTime(3.0, now);

        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.08, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);

        osc.connect(gain);
        gain.connect(this.sfxVolumeNode!);

        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.sfxVolumeNode!);

        osc.start(now);
        osc.stop(now + 0.4);
        noise.start(now);
        noise.stop(now + 0.4);
        break;
      }

      case 'collision': {
        this.triggerHaptics('collision');
        
        // 1. High transient crack
        const transitOsc = this.ctx.createOscillator();
        const transitGain = this.ctx.createGain();
        transitOsc.type = 'triangle';
        transitOsc.frequency.setValueAtTime(600, now);
        transitOsc.frequency.setValueAtTime(300, now + 0.015);
        transitGain.gain.setValueAtTime(0.15, now);
        transitGain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
        transitOsc.connect(transitGain);
        transitGain.connect(this.sfxVolumeNode!);
        transitOsc.start(now);
        transitOsc.stop(now + 0.03);

        // 2. Main resonator
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(170, now);
        osc.frequency.setValueAtTime(110, now + 0.03);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(200, now);
        filter.Q.setValueAtTime(9.0, now);

        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxVolumeNode!);

        osc.start(now);
        osc.stop(now + 0.18);
        break;
      }

      case 'water_rise': {
        this.triggerHaptics('light');
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(100, now);
        osc.frequency.linearRampToValueAtTime(250, now + 0.15);

        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.06, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

        osc.connect(gain);
        gain.connect(this.sfxVolumeNode!);
        osc.start(now);
        osc.stop(now + 0.16);
        break;
      }

      case 'water_fall': {
        this.triggerHaptics('light');
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.linearRampToValueAtTime(110, now + 0.15);

        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.04, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

        osc.connect(gain);
        gain.connect(this.sfxVolumeNode!);
        osc.start(now);
        osc.stop(now + 0.16);
        break;
      }

      case 'home_reached': {
        this.triggerHaptics('success');
        
        const pitches = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
        pitches.forEach((freq, idx) => {
          const delay = idx * 0.12;
          const osc = this.ctx!.createOscillator();
          const subOsc = this.ctx!.createOscillator();
          const gain = this.ctx!.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + delay);
          
          subOsc.type = 'triangle';
          subOsc.frequency.setValueAtTime(freq / 2, now + delay);

          gain.gain.setValueAtTime(0, now + delay);
          gain.gain.linearRampToValueAtTime(0.1, now + delay + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.6);

          osc.connect(gain);
          subOsc.connect(gain);
          gain.connect(this.sfxVolumeNode!);

          osc.start(now + delay);
          osc.stop(now + delay + 0.65);
          subOsc.start(now + delay);
          subOsc.stop(now + delay + 0.65);
        });
        break;
      }

      case 'star_earned': {
        this.triggerHaptics('double');
        
        const arpeggio = [987.77, 1174.66, 1318.51, 1567.98]; // B5, D6, E6, G6 (crystal chords)
        arpeggio.forEach((freq, idx) => {
          const delay = idx * 0.06;
          const osc = this.ctx!.createOscillator();
          const gain = this.ctx!.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + delay);
          
          gain.gain.setValueAtTime(0, now + delay);
          gain.gain.linearRampToValueAtTime(0.08, now + delay + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.35);

          osc.connect(gain);
          gain.connect(this.sfxVolumeNode!);

          osc.start(now + delay);
          osc.stop(now + delay + 0.4);
        });
        break;
      }
    }
  }
}

export const audio = new TideAudioEngine();
