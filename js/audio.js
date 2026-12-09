/* 효과음·배경음악·캐릭터 음성 — 모두 오프라인 Web Audio 합성 (외부 음원 0)
   ─────────────────────────────────────────────────────────────
   · BGM: 리드 멜로디 + 베이스 + 코드 반주 + 드럼(하이햇·킥·스네어) 4중주
     포코피아 = 마림바/플루트 섬 멜로디 + 스윙 베이스
     바이올렛 = 팔데아 필드(신스·브라스) / 배틀(빠른 브라스·드럼)
     퍼즐 = 칩튠 아케이드(위험·피버에 템포 상승)
   · SFX: 메뉴 커서/결정/취소, 발소리, 몬스터볼 던지기·흔들기·잡기, 회복 차임,
     레벨업 팡파르, 진화 징글, 연쇄 상승음, 하드드롭·줄 지우기, 제작·요리·풍선·포획 차임 */
(function () {
  'use strict';

  const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  function freq(name) {
    if (!name || name === 'R') return 0;
    const m = /^([A-G][#b]?)(-?\d)$/.exec(name);
    if (!m) return 0;
    const semi = NOTE[m[1]] + (parseInt(m[2], 10) + 1) * 12;
    return 440 * Math.pow(2, (semi - 69) / 12);
  }

  const A = {
    ctx: null, master: null, musicBus: null, sfxBus: null, comp: null,
    sfxOn: true, bgmOn: true, voiceOn: true,
    bgmTimer: null, started: false,
    scene: 'home', pendingScene: null,
    step: 0, nextTime: 0, bpmNow: 120,

    init: function () {
      if (this.ctx) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        const ctx = this.ctx = new AC();
        // 마스터 → 리미터(컴프레서) → 스피커
        this.comp = ctx.createDynamicsCompressor();
        this.comp.threshold.value = -12; this.comp.knee.value = 12;
        this.comp.ratio.value = 5; this.comp.attack.value = 0.004; this.comp.release.value = 0.18;
        this.master = ctx.createGain(); this.master.gain.value = 0.62;
        this.musicBus = ctx.createGain(); this.musicBus.gain.value = 0.5;
        this.sfxBus = ctx.createGain(); this.sfxBus.gain.value = 1.0;
        this.musicBus.connect(this.master);
        this.sfxBus.connect(this.master);
        this.master.connect(this.comp);
        this.comp.connect(ctx.destination);
      } catch (e) { this.ctx = null; }
    },
    resume: function () {
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') { try { this.ctx.resume(); } catch (e) { } }
    },
    now: function () { return this.ctx ? this.ctx.currentTime : 0; },

    /* ── 기본 발음기 ─────────────────────────────────────────── */
    /* osc 한 개 + 게인 엔벨로프 + (선택) 필터 */
    voice: function (o) {
      if (!this.ctx) return null;
      const ctx = this.ctx;
      const t0 = o.t || ctx.currentTime;
      const dur = Math.max(0.03, o.dur || 0.2);
      const osc = ctx.createOscillator();
      osc.type = o.type || 'sine';
      const f = o.freq || 440;
      osc.frequency.setValueAtTime(f, t0);
      if (o.slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slideTo), t0 + dur);
      if (o.detune) osc.detune.value = o.detune;
      const g = ctx.createGain();
      const vol = o.vol == null ? 0.16 : o.vol;
      const atk = o.attack == null ? 0.008 : o.attack;
      const dec = o.decay == null ? dur : o.decay;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + atk);
      if (o.sustain) {
        g.gain.setValueAtTime(Math.max(0.0002, vol * o.sustain), t0 + Math.min(dur * 0.5, 0.14));
      }
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(atk + 0.02, dec));
      let node = osc;
      if (o.filter) {
        const bq = ctx.createBiquadFilter();
        bq.type = o.filter; bq.frequency.setValueAtTime(o.cut || 1200, t0);
        if (o.cutTo) bq.frequency.exponentialRampToValueAtTime(Math.max(80, o.cutTo), t0 + dur);
        bq.Q.value = o.q == null ? 1 : o.q;
        node.connect(bq); bq.connect(g);
      } else node.connect(g);
      g.connect(o.bus || this.sfxBus);
      if (o.vibrato) {
        const lfo = ctx.createOscillator(); lfo.frequency.value = o.vibrato;
        const lg = ctx.createGain(); lg.gain.value = o.vibDepth || 4;
        lfo.connect(lg); lg.connect(osc.frequency); lfo.start(t0); lfo.stop(t0 + dur + 0.05);
      }
      osc.start(t0); osc.stop(t0 + dur + 0.04);
      return osc;
    },

    noiseSrc: function (dur, t0, src0) {
      const ctx = this.ctx;
      const len = Math.max(1, Math.floor(ctx.sampleRate * Math.max(0.02, dur)));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (src0 === 'brown') { last = last * 0.7 + w * 0.3; d[i] = last; }
        else d[i] = w * (1 - i / len);
      }
      const s = ctx.createBufferSource(); s.buffer = buf;
      s.start(t0 || ctx.currentTime);
      return s;
    },

    noise: function (dur, vol, when, hp, bus) {
      if (!this.ctx || !this.sfxOn) return;
      const t0 = when || this.now();
      const src = this.noiseSrc(dur, t0);
      const f = this.ctx.createBiquadFilter();
      f.type = hp ? 'highpass' : 'lowpass';
      f.frequency.value = hp || 2400;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol == null ? 0.08 : vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.03, dur));
      src.connect(f); f.connect(g); g.connect(bus || this.sfxBus);
    },

    tone: function (f, dur, type, vol, when, slideTo) {
      if (!this.ctx || !this.sfxOn) return;
      this.voice({ freq: f, dur: dur, type: type || 'sine', vol: vol == null ? 0.16 : vol, t: when, slideTo: slideTo, bus: this.sfxBus });
    },

    /* ── 악기 ───────────────────────────────────────────────── */
    inst: {
      marimba: function (f, t, vol) {
        const s = A;
        s.voice({ freq: f, dur: 0.5, type: 'sine', vol: vol || 0.16, t: t, attack: 0.004, bus: s.musicBus });
        s.voice({ freq: f * 4, dur: 0.12, type: 'sine', vol: (vol || 0.16) * 0.35, t: t, attack: 0.002, bus: s.musicBus });
        s.voice({ freq: f * 10, dur: 0.05, type: 'sine', vol: (vol || 0.16) * 0.12, t: t, bus: s.musicBus });
      },
      flute: function (f, t, dur, vol) {
        const s = A;
        s.voice({ freq: f, dur: dur, type: 'sine', vol: vol || 0.13, t: t, attack: 0.045, sustain: 0.72, vibrato: 5.2, vibDepth: 3.2, bus: s.musicBus });
        s.voice({ freq: f * 2, dur: dur, type: 'triangle', vol: (vol || 0.13) * 0.18, t: t, attack: 0.05, bus: s.musicBus });
        if (s.ctx) {
          const n = s.noiseSrc(0.12, t);
          const bp = s.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 2.4;
          const g = s.ctx.createGain(); g.gain.setValueAtTime(0.03, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
          n.connect(bp); bp.connect(g); g.connect(s.musicBus);
        }
      },
      bass: function (f, t, dur, vol) {
        const s = A;
        s.voice({ freq: f, dur: dur, type: 'triangle', vol: vol || 0.17, t: t, attack: 0.01, bus: s.musicBus });
        s.voice({ freq: f / 2, dur: dur * 0.9, type: 'sine', vol: (vol || 0.17) * 0.5, t: t, bus: s.musicBus });
      },
      brass: function (f, t, dur, vol) {
        const s = A;
        s.voice({ freq: f, dur: dur, type: 'sawtooth', vol: vol || 0.09, t: t, attack: 0.03, sustain: 0.6, filter: 'lowpass', cut: 900, cutTo: 2600, bus: s.musicBus });
        s.voice({ freq: f, dur: dur, type: 'square', vol: (vol || 0.09) * 0.35, t: t, attack: 0.03, filter: 'lowpass', cut: 1800, bus: s.musicBus });
        s.voice({ freq: f * 1.005, dur: dur, type: 'sawtooth', vol: (vol || 0.09) * 0.5, t: t, attack: 0.04, detune: 6, filter: 'lowpass', cut: 1400, bus: s.musicBus });
      },
      synth: function (f, t, dur, vol) {
        const s = A;
        s.voice({ freq: f, dur: dur, type: 'square', vol: vol || 0.08, t: t, attack: 0.012, filter: 'lowpass', cut: 3200, bus: s.musicBus });
        s.voice({ freq: f * 1.01, dur: dur, type: 'sawtooth', vol: (vol || 0.08) * 0.45, t: t, attack: 0.02, detune: 8, filter: 'lowpass', cut: 2200, bus: s.musicBus });
      },
      chip: function (f, t, dur, vol) {
        const s = A;
        s.voice({ freq: f, dur: dur, type: 'square', vol: vol || 0.075, t: t, attack: 0.004, bus: s.musicBus });
      },
      pad: function (f, t, dur, vol) {
        const s = A;
        s.voice({ freq: f, dur: dur, type: 'sawtooth', vol: (vol || 0.05) * 0.6, t: t, attack: 0.12, sustain: 0.85, filter: 'lowpass', cut: 900, bus: s.musicBus });
        s.voice({ freq: f * 1.5, dur: dur, type: 'sine', vol: (vol || 0.05) * 0.5, t: t, attack: 0.15, bus: s.musicBus });
      },
      kick: function (t) {
        const s = A;
        s.voice({ freq: 130, dur: 0.16, type: 'sine', vol: 0.26, t: t, attack: 0.002, slideTo: 46, bus: s.musicBus });
      },
      snare: function (t, vol) {
        const s = A;
        s.voice({ freq: 190, dur: 0.09, type: 'triangle', vol: 0.08, t: t, attack: 0.002, bus: s.musicBus });
        if (!s.ctx) return;
        const n = s.noiseSrc(0.12, t);
        const hp = s.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1600;
        const g = s.ctx.createGain(); g.gain.setValueAtTime(vol || 0.1, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        n.connect(hp); hp.connect(g); g.connect(s.musicBus);
      },
      hat: function (t, vol, open) {
        const s = A;
        if (!s.ctx) return;
        const n = s.noiseSrc(open ? 0.16 : 0.05, t);
        const hp = s.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = open ? 5200 : 7000;
        const g = s.ctx.createGain(); g.gain.setValueAtTime(vol || 0.045, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (open ? 0.18 : 0.055));
        n.connect(hp); hp.connect(g); g.connect(s.musicBus);
      },
      shaker: function (t) { A.noise(0.05, 0.022, t, 6800, A.musicBus); }
    },

    /* ── 곡 데이터 ─────────────────────────────────────────────
       step = 16분음표 한 칸. 16칸 = 한 마디. lead/bass 는 음이름 또는 '.'(쉼표)
       chords = 마디마다 [근음, 3도, 5도] (음이름) */
    SONGS: {
      poko: {
        bpm: 96, swing: 0.16, bars: 8, instLead: 'marimba', instBass: 'bass', instPad: 'flute',
        lead: [
          'G5 . E5 . A5 . G5 . E5 . D5 . C5 . . . .',
          'D5 . E5 . G5 . A5 . C6 . A5 . G5 . . .',
          'E5 . G5 . A5 . C6 . D6 . C6 . A5 . G5 .',
          'E5 . D5 . C5 . D5 . E5 . . . G5 . . .',
          'C6 . D6 . E6 . D6 . C6 . A5 . G5 . A5 .',
          'A5 . C6 . D6 . E6 . D6 . C6 . A5 . . .',
          'G5 . A5 . C6 . A5 . G5 . E5 . D5 . C5 .',
          'C5 . E5 . G5 . . . C5 . . . . . . .'
        ],
        chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G'],
        bassPat: [0, 0, 12, 0, 7, 0, 12, 0],
        drums: 'light'
      },
      violet: {
        bpm: 124, swing: 0, bars: 8, instLead: 'synth', instBass: 'bass', instPad: 'brass',
        lead: [
          'E5 . G5 . B5 . A5 . G5 . E5 . D5 . E5 .',
          'G5 . A5 . B5 . D6 . B5 . A5 . G5 . . .',
          'A5 . B5 . D6 . E6 . D6 . B5 . A5 . G5 .',
          'E5 . G5 . A5 . G5 . E5 . D5 . C5 . . .',
          'D6 . C6 . A5 . B5 . C6 . D6 . E6 . . .',
          'E6 . D6 . B5 . A5 . G5 . A5 . B5 . . .',
          'C6 . B5 . G5 . A5 . G5 . E5 . D5 . E5 .',
          'G5 . E5 . C5 . D5 . E5 . G5 . C6 . . .'
        ],
        chords: ['C', 'G', 'Am', 'F', 'Am', 'F', 'G', 'C'],
        bassPat: [0, 0, 0, 12, 0, 0, 7, 0],
        drums: 'pop'
      },
      battle: {
        bpm: 148, swing: 0, bars: 8, instLead: 'brass', instBass: 'bass', instPad: 'synth',
        lead: [
          'A4 . A4 C5 . A4 E5 . D5 . C5 . A4 . . .',
          'F5 . E5 . D5 . C5 . D5 . E5 . F5 . . .',
          'G5 . F5 . E5 . D5 . E5 . G5 . A5 . . .',
          'A5 . G5 . E5 . D5 . C5 . D5 . E5 . . .',
          'C5 . D5 . E5 . G5 . A5 . C6 . A5 . G5 .',
          'F5 . E5 . D5 . C5 . A4 . C5 . D5 . . .',
          'E5 . G5 . A5 . G5 . E5 . D5 . C5 . D5 .',
          'E5 . D5 . C5 . A4 . G4 . A4 . C5 . . .'
        ],
        chords: ['Am', 'F', 'G', 'Am', 'F', 'G', 'Am', 'E'],
        bassPat: [0, 0, 12, 0, 0, 12, 7, 0],
        drums: 'drive'
      },
      puzzle: {
        bpm: 138, swing: 0, bars: 8, instLead: 'chip', instBass: 'bass', instPad: 'chip',
        lead: [
          'C5 E5 G5 C6 . G5 E5 C5 D5 F5 A5 D6 . A5 F5 D5',
          'E5 G5 B5 E6 . B5 G5 E5 F5 A5 C6 F6 . C6 A5 F5',
          'G5 B5 D6 G6 . D6 B5 G5 A5 C6 E6 A6 . E6 C6 A5',
          'F5 A5 C6 F6 . C6 A5 F5 G5 B5 D6 G6 . D6 B5 G5',
          'C6 . G5 . E5 . C5 . D6 . A5 . F5 . D5 .',
          'E6 . B5 . G5 . E5 . F6 . C6 . A5 . F5 .',
          'G5 A5 B5 C6 D6 E6 F6 G6 . . . . C6 . . .',
          'C6 . . G5 . . E5 . C5 . . . . . . .'
        ],
        chords: ['C', 'D', 'G', 'F', 'C', 'E', 'G', 'C'],
        bassPat: [0, 12, 0, 12, 0, 12, 0, 12],
        drums: 'arcade'
      },
      home: {
        bpm: 108, swing: 0, bars: 4, instLead: 'marimba', instBass: 'bass', instPad: 'flute',
        lead: [
          'C5 . E5 . G5 . E5 . C5 . D5 . E5 . . .',
          'F5 . A5 . C6 . A5 . G5 . E5 . D5 . . .',
          'E5 . G5 . C6 . G5 . A5 . G5 . E5 . . .',
          'D5 . E5 . C5 . . . . . . . . . . .'
        ],
        chords: ['C', 'F', 'C', 'G'],
        bassPat: [0, 0, 7, 0, 0, 0, 7, 0],
        drums: 'light'
      }
    },

    /* ── 라프라스 선장의 뱃노래 — 12곡 ─────────────────────────
       원곡 MP3 없이 코드·베이스·드럼·리드 4중주로 만든 오리지널 멜로디.
       항해(왕복 20초) 때마다 한 곡을 무작위로 골라 그 20초 동안 연주한다.
       bars = 마디(16칸)마다 '음이름:길이' 목록 — 길이를 생략하면 1칸.          */
    VOYAGE_SONGS: [
      { name: '출항의 노래', mood: '신나는 출발', bpm: 126, swing: 0.1, instLead: 'marimba', instBass: 'bass', instPad: 'flute', drums: 'pop',
        chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'C'], bassPat: [0, 0, 12, 0, 7, 0, 12, 0],
        bars: ['C5:2 E5:2 G5:2 E5:2 A5:2 G5:2 E5:2 D5:2', 'E5:2 G5:2 A5:2 C6:2 A5:2 G5:2 E5:4',
          'D5:2 F5:2 A5:2 C6:2 A5:2 G5:2 F5:2 D5:2', 'E5:2 G5:2 C6:4 G5:2 E5:2 D5:2 C5:2',
          'G5:2 A5:2 B5:2 D6:2 B5:2 A5:2 G5:2 E5:2', 'A5:2 C6:2 D6:2 E6:2 D6:2 C6:2 A5:2 G5:2',
          'E5:2 G5:2 A5:2 G5:2 E5:2 D5:2 C5:4', 'C5:2 E5:2 G5:4 C6:4 G5:2 E5:2'] },
      { name: '푸른 항로', mood: '즐거운 항해', bpm: 118, swing: 0.08, instLead: 'flute', instBass: 'bass', instPad: 'synth', drums: 'pop',
        chords: ['G', 'Em', 'C', 'D', 'G', 'Em', 'C', 'G'], bassPat: [0, 0, 12, 0, 7, 0, 12, 0],
        bars: ['G5:2 B5:2 D6:2 B5:2 G5:2 A5:2 B5:2 D6:2', 'E5:2 G5:2 B5:2 E6:2 D6:2 B5:2 A5:4',
          'C6:2 B5:2 A5:2 G5:2 E5:2 G5:2 A5:2 B5:2', 'D6:2 B5:2 A5:2 G5:2 A5:4 B5:4',
          'G5:2 D6:2 E6:2 D6:2 B5:2 G5:2 A5:2 B5:2', 'E6:2 D6:2 B5:2 A5:2 B5:2 D6:2 E6:4',
          'D6:2 C6:2 B5:2 A5:2 G5:2 A5:2 B5:2 G5:2', 'A5:2 G5:2 E5:2 G5:2 G5:4 R:4'] },
      { name: '반짝반짝 항해', mood: '귀엽고 반짝반짝', bpm: 120, swing: 0, instLead: 'chip', instBass: 'bass', instPad: 'flute', drums: 'arcade',
        chords: ['F', 'C', 'G', 'Am', 'F', 'C', 'G', 'F'], bassPat: [0, 12, 0, 12, 0, 12, 0, 12],
        bars: ['F5:2 A5:2 C6:2 A5:2 F5:2 G5:2 A5:2 C6:2', 'G5:2 E5:2 C5:2 E5:2 G5:2 A5:2 G5:4',
          'D5:2 G5:2 B5:2 G5:2 D6:2 B5:2 G5:2 B5:2', 'A5:2 C6:2 E6:2 C6:2 A5:2 G5:2 E5:4',
          'F5:2 C6:2 A5:2 F5:2 A5:2 C6:2 D6:2 C6:2', 'E6:2 C6:2 G5:2 E5:2 G5:2 C6:2 E6:4',
          'D6:2 B5:2 G5:2 D5:2 G5:2 B5:2 D6:2 B5:2', 'C6:2 A5:2 F5:2 C5:2 F5:4 R:4'] },
      { name: '통통배 뱃노래', mood: '통통 튀는 뱃노래', bpm: 132, swing: 0.06, instLead: 'marimba', instBass: 'bass', instPad: 'flute', drums: 'pop',
        chords: ['D', 'G', 'A', 'D', 'D', 'G', 'A', 'D'], bassPat: [0, 0, 12, 0, 7, 0, 12, 0],
        bars: ['D5:2 F#5:2 A5:2 D6:2 A5:2 F#5:2 D5:2 E5:2', 'F#5:2 G5:2 A5:2 B5:2 A5:2 G5:2 F#5:2 E5:2',
          'G5:2 B5:2 D6:2 B5:2 G5:2 A5:2 B5:2 D6:2', 'A5:2 C#6:2 E6:2 C#6:2 A5:4 D5:4',
          'D6:2 A5:2 F#5:2 A5:2 D6:2 E6:2 F#6:2 E6:2', 'D6:2 B5:2 G5:2 B5:2 D6:2 B5:2 G5:4',
          'A5:2 B5:2 C#6:2 D6:2 E6:2 D6:2 C#6:2 A5:2', 'D6:2 A5:2 F#5:2 D5:2 D5:4 R:4'] },
      { name: '신나는 뱃노래', mood: '들썩들썩', bpm: 124, swing: 0.08, instLead: 'marimba', instBass: 'bass', instPad: 'flute', drums: 'pop',
        chords: ['A', 'D', 'E', 'A', 'A', 'D', 'E', 'A'], bassPat: [0, 0, 12, 0, 7, 0, 12, 0],
        bars: ['A5:2 C#6:2 E6:2 C#6:2 A5:2 B5:2 C#6:2 E6:2', 'D6:2 C#6:2 B5:2 A5:2 F#5:2 A5:2 B5:4',
          'E5:2 G#5:2 B5:2 E6:2 D6:2 B5:2 G#5:2 B5:2', 'C#6:2 A5:2 E5:2 A5:2 C#6:4 A5:4',
          'E6:2 D6:2 C#6:2 B5:2 A5:2 B5:2 C#6:4', 'F#5:2 A5:2 D6:2 A5:2 F#5:2 B5:2 A5:4',
          'E5:2 A5:2 C#6:2 E6:2 D6:2 C#6:2 B5:2 G#5:2', 'A5:2 C#6:2 E6:2 A6:2 A5:4 R:4'] },
      { name: '등대지기 행진곡', mood: '씩씩한 행진', bpm: 122, swing: 0, instLead: 'brass', instBass: 'bass', instPad: 'flute', drums: 'drive',
        chords: ['C', 'F', 'G', 'C', 'F', 'G', 'C', 'C'], bassPat: [0, 0, 12, 0, 0, 12, 7, 0],
        bars: ['C5:2 E5:2 G5:2 C6:2 G5:2 E5:2 G5:2 C6:2', 'F5:2 A5:2 C6:2 A5:2 F5:2 G5:2 A5:4',
          'G5:2 B5:2 D6:2 B5:2 G5:2 A5:2 B5:4', 'C6:2 E6:2 G6:2 E6:2 C6:4 G5:4',
          'A5:2 C6:2 F6:2 C6:2 A5:2 C6:2 D6:2 C6:2', 'B5:2 D6:2 G6:2 D6:2 B5:2 A5:2 G5:4',
          'E5:2 G5:2 C6:2 E6:2 D6:2 C6:2 B5:2 G5:2', 'C6:2 G5:2 E5:2 C5:2 C5:8'] },
      { name: '모험의 오프닝', mood: '신나는 출발 팡파르', bpm: 146, swing: 0, instLead: 'brass', instBass: 'bass', instPad: 'synth', drums: 'drive',
        chords: ['D', 'G', 'A', 'D', 'Bm', 'G', 'A', 'D'], bassPat: [0, 0, 12, 0, 0, 12, 7, 0],
        bars: ['D5:2 F#5:2 A5:2 D6:2 A5:2 F#5:2 D5:2 F#5:2', 'G5:2 A5:2 B5:2 D6:2 B5:2 A5:2 G5:4',
          'A5:2 B5:2 C#6:2 A5:2 E5:4 A5:4', 'D6:4 A5:2 F#5:2 D5:4 A5:4',
          'B5:2 D6:2 F#6:2 D6:2 B5:2 A5:2 B5:4', 'G5:2 B5:2 D6:2 B5:2 G5:2 A5:2 B5:4',
          'A5:2 C#6:2 E6:2 C#6:2 A5:2 F#5:2 E5:4', 'D5:2 F#5:2 A5:2 D6:2 D6:8'] },
      { name: '노래하는 라프라스', mood: '귀엽게 흥얼흥얼', bpm: 124, swing: 0.1, instLead: 'flute', instBass: 'bass', instPad: 'brass', drums: 'pop',
        chords: ['A', 'D', 'E', 'A', 'D', 'A', 'E', 'A'], bassPat: [0, 0, 12, 0, 7, 0, 12, 0],
        bars: ['E6:2 C#6:2 A5:2 C#6:2 E6:2 F#6:2 E6:2 C#6:2', 'D6:2 F#6:2 A6:2 F#6:2 D6:2 E6:2 D6:4',
          'B5:2 E6:2 G#6:2 E6:2 B5:2 C#6:2 B5:4', 'A5:2 C#6:2 E6:2 A6:2 E6:4 A5:4',
          'F#6:2 E6:2 D6:2 A5:2 D6:2 E6:2 F#6:4', 'E6:2 C#6:2 A5:2 C#6:2 E6:2 D6:2 C#6:4',
          'B5:2 D6:2 E6:2 G#6:2 A6:2 G#6:2 E6:2 B5:2', 'A5:2 C#6:2 E6:4 A6:8'] },
      { name: '섬마을 축제', mood: '들썩이는 잔치', bpm: 150, swing: 0, instLead: 'chip', instBass: 'bass', instPad: 'chip', drums: 'arcade',
        chords: ['G', 'C', 'D', 'G', 'Em', 'C', 'D', 'G'], bassPat: [0, 12, 0, 12, 0, 12, 0, 12],
        bars: ['G5:1 B5:1 D6:1 B5:1 G5:1 A5:1 B5:2 D6:2 B5:2 A5:2 G5:2', 'C6:2 B5:2 A5:2 G5:2 E5:2 G5:2 A5:4',
          'D6:2 C6:2 B5:2 A5:2 G5:2 B5:2 D6:4', 'G5:2 A5:2 B5:2 G5:2 D5:4 G5:4',
          'B5:1 D6:1 E6:1 D6:1 B5:1 D6:1 E6:2 G6:2 E6:2 D6:2 B5:2', 'C6:2 E6:2 D6:2 C6:2 A5:2 C6:2 D6:4',
          'A5:2 B5:2 C6:2 D6:2 E6:4 D6:2 C6:2', 'G5:2 B5:2 D6:2 G6:2 G5:8'] },
      { name: '아침 바닷바람', mood: '상쾌한 아침', bpm: 128, swing: 0.06, instLead: 'marimba', instBass: 'bass', instPad: 'flute', drums: 'pop',
        chords: ['C', 'G', 'Am', 'F', 'C', 'G', 'Am', 'C'], bassPat: [0, 0, 12, 0, 7, 0, 12, 0],
        bars: ['C5:2 D5:2 E5:2 G5:2 E5:2 D5:2 C5:2 E5:2', 'G5:2 A5:2 B5:2 D6:2 B5:2 A5:2 G5:4',
          'A5:2 G5:2 E5:2 C5:2 E5:2 G5:2 A5:4', 'F5:2 A5:2 C6:2 A5:2 F5:4 C5:4',
          'E5:2 G5:2 C6:2 G5:2 E5:2 F5:2 G5:2 A5:2', 'G5:2 B5:2 D6:2 B5:2 G5:2 A5:2 B5:4',
          'A5:2 C6:2 E6:2 C6:2 A5:2 G5:2 F5:2 D5:2', 'C5:2 E5:2 G5:2 C6:2 C6:4 R:4'] },
      { name: '노을 항해', mood: '따뜻하고 즐거운 저녁바다', bpm: 120, swing: 0.08, instLead: 'flute', instBass: 'bass', instPad: 'brass', drums: 'pop',
        chords: ['F', 'C', 'G', 'F', 'F', 'G', 'F', 'F'], bassPat: [0, 0, 12, 0, 7, 0, 12, 0],
        bars: ['C6:2 A5:2 F5:2 A5:2 C6:2 D6:2 C6:2 A5:2', 'G5:2 E5:2 C5:2 E5:2 G5:2 A5:2 G5:4',
          'B5:2 D6:2 G6:2 D6:2 B5:2 C6:2 D6:4', 'C6:2 A5:2 F5:2 C5:2 F5:4 A5:4',
          'A5:2 C6:2 D6:2 E6:2 F6:2 E6:2 D6:2 C6:2', 'G5:2 B5:2 D6:2 G6:2 D6:4 B5:4',
          'C6:2 D6:2 E6:2 F6:2 E6:2 D6:2 C6:2 A5:2', 'F5:2 A5:2 C6:2 F6:2 F5:4 R:4'] },
      { name: '즐거운 귀항', mood: '콧노래 나오는 귀항', bpm: 134, swing: 0.08, instLead: 'marimba', instBass: 'bass', instPad: 'chip', drums: 'arcade',
        chords: ['C', 'F', 'G', 'C', 'C', 'F', 'G', 'C'], bassPat: [0, 0, 12, 0, 7, 0, 12, 0],
        bars: ['C5:2 E5:2 G5:2 C6:2 G5:2 E5:2 C5:2 E5:2', 'F5:2 A5:2 C6:2 A5:2 F5:2 G5:2 A5:4',
          'G5:2 B5:2 D6:2 B5:2 G5:2 A5:2 B5:2 D6:2', 'C6:2 G5:2 E5:2 C5:2 C5:4 G5:4',
          'E6:2 D6:2 C6:2 G5:2 E5:2 G5:2 C6:4', 'D6:2 C6:2 A5:2 F5:2 A5:2 C6:2 D6:4',
          'E6:2 D6:2 B5:2 G5:2 D6:2 C6:2 B5:2 G5:2', 'C6:2 E6:2 G6:2 C6:2 C6:8'] }
    ],

    /* '음이름:길이' 한 줄 → 16칸 토큰(음 다음은 쉼표) */
    expandBar: function (str) {
      const tok = String(str || '').trim().split(/\s+/);
      const out = [];
      for (let i = 0; i < tok.length && out.length < 16; i++) {
        const m = /^(\.|R|[A-G][#b]?-?\d)(?::(\d+))?$/.exec(tok[i]);
        if (!m) { out.push('.'); continue; }
        const len = Math.max(1, Math.min(16 - out.length, parseInt(m[2] || '1', 10) || 1));
        out.push(m[1]);
        for (let k = 1; k < len; k++) out.push('.');
      }
      while (out.length < 16) out.push('.');
      return out.join(' ');
    },
    voyageSongs: function () {
      return this.VOYAGE_SONGS.map(function (s, i) { return { i: i, name: s.name, mood: s.mood, bpm: s.bpm }; });
    },

    /* ── 항해 노래 재생 — seconds 초 동안 한 곡을 연주하고 스스로 멈춘다 ──
       which 를 주지 않으면 random(직전 곡은 피함). 음소거(bgmOn=false)면 연주하지 않는다. */
    voyage: { on: false, idx: -1, name: '', timer: null, song: null, step: 0, nextTime: 0, endAt: 0, dur: 0 },
    startVoyageSong: function (seconds, which, onEnd) {
      const dur = Math.max(1, seconds || 20);
      this.stopVoyageSong();
      if (!this.bgmOn) { return { ok: false, muted: true, idx: -1, name: '', dur: dur }; }
      this.resume();
      if (!this.ctx) { return { ok: false, muted: false, idx: -1, name: '', dur: dur }; }
      const list = this.VOYAGE_SONGS;
      const prev = this.lastVoyageIdx;
      let idx = (which == null || which < 0) ? Math.floor(Math.random() * list.length) : (which % list.length);
      if (which == null && list.length > 1 && idx === prev) idx = (idx + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
      let song = list[idx];
      if (!song.lead) {
        const ex = this.expandBar;
        song = Object.assign({}, song, { lead: (song.bars || []).map(function (b) { return ex(b); }) });
      }
      song.bars = song.bars || song.lead.length;
      this.lastVoyageIdx = idx;
      const now = this.ctx.currentTime;
      const v = this.voyage = {
        on: true, idx: idx, name: song.name, mood: song.mood, song: song, step: 0,
        nextTime: now + 0.08, endAt: now + dur, dur: dur, onEnd: onEnd || null, timer: null
      };
      try { this.musicBus.gain.cancelScheduledValues(now); this.musicBus.gain.setValueAtTime(0.5, now); } catch (e) { }
      const self = this;
      const tick = function () {
        const vv = self.voyage;
        if (!vv || !vv.on || !self.ctx) return;
        if (!self.bgmOn) { self.stopVoyageSong(); return; }
        const t = self.ctx.currentTime;
        if (t >= vv.endAt) { self.stopVoyageSong(true); return; }
        const spb = 60 / song.bpm / 4;                 /* 16분음표 한 칸 */
        let guard = 0;
        while (vv.nextTime < t + 0.4 && vv.nextTime < vv.endAt && guard++ < 96) {
          const swing = song.swing && (vv.step % 2 === 1) ? spb * song.swing : 0;
          self.playStep(song, vv.step, vv.nextTime + swing, spb);
          vv.nextTime += spb;
          vv.step++;
        }
        /* 마지막 1.5초는 부드럽게 줄인다 */
        const left = vv.endAt - t;
        if (left < 1.5) {
          try { self.musicBus.gain.setTargetAtTime(Math.max(0.0001, 0.5 * left / 1.5), t, 0.12); } catch (e) { }
        }
      };
      v.timer = setInterval(tick, 60);
      tick();
      return { ok: true, muted: false, idx: idx, name: song.name, mood: song.mood, dur: dur, bpm: song.bpm };
    },
    stopVoyageSong: function (ended) {
      const v = this.voyage;
      if (v && v.timer) { clearInterval(v.timer); v.timer = null; }
      const was = !!(v && v.on);
      if (v) { v.on = false; v.timer = null; v.song = null; }
      if (this.ctx && this.musicBus) {
        try {
          const now = this.ctx.currentTime;
          this.musicBus.gain.cancelScheduledValues(now);
          this.musicBus.gain.setValueAtTime(0.5, now);
        } catch (e) { }
      }
      if (ended && was && v && v.onEnd) { try { v.onEnd(); } catch (e) { } }
      return was;
    },
    voyageState: function () {
      const v = this.voyage || {};
      const now = this.ctx ? this.ctx.currentTime : 0;
      return {
        playing: !!v.on, idx: v.idx == null ? -1 : v.idx, name: v.name || '', mood: v.mood || '',
        dur: v.dur || 0, left: v.on ? Math.max(0, +(v.endAt - now).toFixed(2)) : 0,
        step: v.step || 0, ctxTime: +now.toFixed(2), ctxState: this.ctx ? this.ctx.state : null,
        songs: this.VOYAGE_SONGS.length, muted: !this.bgmOn, busGain: this.musicBus ? +this.musicBus.gain.value.toFixed(3) : null
      };
    },

    chordFreqs: function (name) {
      const M = {
        C: [261.63, 329.63, 392.0], D: [293.66, 369.99, 440.0], E: [329.63, 415.3, 493.88],
        F: [349.23, 440.0, 523.25], G: [392.0, 493.88, 587.33], A: [440.0, 554.37, 659.25],
        Am: [440, 523.25, 659.25], Bm: [493.88, 587.33, 739.99], Em: [329.63, 392.0, 493.88],
        Dm: [293.66, 349.23, 440.0], Cm: [261.63, 311.13, 392.0]
      };
      return M[name] || M.C;
    },

    detectScene: function () {
      try {
        if (window.BATTLE && window.BATTLE.inBattle && window.BATTLE.inBattle()) return 'battle';
        if (document.querySelector('#scr-poko.on')) return 'poko';
        if (document.querySelector('#scr-puzzle.on')) return 'puzzle';
        if (document.querySelector('#scr-battle.on')) return 'violet';
      } catch (e) { }
      return 'home';
    },
    setScene: function (name) {
      if (!this.SONGS[name]) name = 'home';
      if (name === this.scene) return;
      this.scene = name;
      this.step = 0;
      if (this.bgmTimer) { this.nextTime = this.now() + 0.06; }
    },

    startBgm: function () {
      if (!this.bgmOn) return;
      if (this.voyage && this.voyage.on) return;   /* 항해 노래가 끝난 뒤에 다시 시작 */
      this.resume();
      if (!this.ctx) return;
      if (this.bgmTimer) return;
      this.started = true;
      this.scene = this.detectScene();
      this.step = 0;
      this.nextTime = this.ctx.currentTime + 0.12;
      const self = this;
      const tick = function () {
        if (!self.bgmOn || !self.ctx) return;
        const scene = self.detectScene();
        if (scene !== self.scene) self.setScene(scene);
        const song = self.SONGS[self.scene] || self.SONGS.home;
        let bpm = song.bpm;
        /* 퍼즐: 위험·피버에 살짝 빨라진다 */
        if (self.scene === 'puzzle' && window.PUZZLE && window.PUZZLE.st) {
          const st = window.PUZZLE.st;
          if (st.fever > 0) bpm += 22;
          else if (st.charge >= 2) bpm += 8;
        }
        self.bpmNow = bpm;
        const spb = 60 / bpm / 4;            // 16분음표 길이
        while (self.nextTime < self.ctx.currentTime + 0.4) {
          const swing = song.swing && (self.step % 2 === 1) ? spb * song.swing : 0;
          self.playStep(song, self.step, self.nextTime + swing, spb);
          self.nextTime += spb;
          self.step++;
        }
      };
      this.bgmTimer = setInterval(tick, 60);
      tick();
    },

    playStep: function (song, step, t, spb) {
      const s = this;
      const bars = song.bars;
      const bar = Math.floor(step / 16) % bars;
      const k = step % 16;
      const line = song.lead[bar] || '';
      const tok = line.split(' ');
      const note = tok[k];
      const inst = this.inst[song.instLead] || this.inst.synth;
      /* 리드 */
      if (note && note !== '.' && note !== 'R') {
        let len = 1;
        while (k + len < 16 && (!tok[k + len] || tok[k + len] === '.')) len++;
        const dur = spb * Math.max(1.2, len);
        const f = freq(note);
        if (f) {
          if (song.instLead === 'marimba') this.inst.marimba(f, t, 0.15);
          else if (song.instLead === 'chip') this.inst.chip(f, t, Math.min(0.16, dur * 0.9), 0.075);
          else inst(f, t, dur * 0.92, 0.085);
        }
      }
      /* 코드 반주 — 마디 첫 박·셋째 박 */
      const ch = this.chordFreqs(song.chords[bar]);
      if (k === 0 || k === 8) {
        const voicing = k === 0 ? ch : [ch[1], ch[2], ch[0] * 2];
        const padInst = this.inst[song.instPad] || this.inst.pad;
        voicing.forEach(function (f, i) { padInst(f, t + i * 0.008, spb * 7.2, song.instPad === 'flute' ? 0.055 : 0.045); });
      }
      /* 베이스 — 패턴(0,12,7) */
      if (k % 2 === 0) {
        const idx = k / 2;
        const off = song.bassPat[idx % song.bassPat.length];
        if (off != null) {
          const root = ch[0] / 2;
          const f = off === 0 ? root : (off === 12 ? root * 2 : root * 1.4983);
          this.inst.bass(f, t, spb * (song.drums === 'drive' ? 1.2 : 1.7), 0.15);
        }
      }
      /* 드럼 */
      const d = song.drums;
      if (d === 'light') {
        if (k === 0 || k === 8) this.inst.kick(t);
        if (k === 4 || k === 12) this.inst.hat(t, 0.03);
        if (k % 2 === 0) this.inst.shaker(t);
      } else if (d === 'pop') {
        if (k === 0 || k === 6 || k === 8 || k === 14) this.inst.kick(t);
        if (k === 4 || k === 12) this.inst.snare(t, 0.075);
        if (k % 2 === 0) this.inst.hat(t, k % 4 === 2 ? 0.035 : 0.02);
      } else if (d === 'drive') {
        if (k === 0 || k === 3 || k === 8 || k === 11) this.inst.kick(t);
        if (k === 4 || k === 12) this.inst.snare(t, 0.1);
        if (k % 2 === 0) this.inst.hat(t, 0.03);
        if (k === 14) this.inst.hat(t, 0.03, true);
      } else if (d === 'arcade') {
        if (k === 0 || k === 8) this.inst.kick(t);
        if (k === 4 || k === 12) this.inst.snare(t, 0.06);
        if (k % 2 === 1) this.inst.hat(t, 0.022);
      }
    },

    stopBgm: function () {
      if (this.bgmTimer) { clearInterval(this.bgmTimer); this.bgmTimer = null; }
    },
    setBgm: function (on) {
      this.bgmOn = !!on;
      if (on) this.startBgm();
      else { this.stopBgm(); if (this.voyage && this.voyage.on) this.stopVoyageSong(); }
    },
    setSfx: function (on) { this.sfxOn = !!on; if (!on) { try { this.stopWind(); } catch (e) { } } },
    setVoice: function (on) { this.voiceOn = !!on; if (!on) this.stopSpeak(); },

    /* ── 24차 · 게임별 배경음·효과음 ────────────────────────────────
       포코피아·테라 배틀·뿌요&테트리스 각각의 설정 화면에서 BGM과 SFX를 따로 끄고 켠다.
       게임에 들어갈 때 그 게임 설정을 적용하고(배경음이 꺼져 있으면 즉시 정지),
       게임에서 나오면 앱 전역 설정으로 되돌린다. 전부 localStorage(STORE)에 남는다. */
    activeGame: null,
    globalOn: function (key) {
      try {
        const st = window.STORE && window.STORE.state && window.STORE.state.sound;
        if (st && typeof st[key] === 'boolean') return st[key];
      } catch (e) { }
      return key === 'bgm' ? !!this.bgmOn : !!this.sfxOn;
    },
    gameDef: function (id) {
      try {
        const st = window.STORE && window.STORE.state && window.STORE.state.sound;
        if (st && st.games && st.games[id] && typeof st.games[id] === 'object') return st.games[id];
      } catch (e) { }
      return null;
    },
    gameOn: function (id, key) {
      if (!id) return this.globalOn(key);
      const g = this.gameDef(id);
      if (g && typeof g[key] === 'boolean') return g[key];
      return this.globalOn(key);
    },
    setGameSound: function (id, key, on) {
      try {
        const st = window.STORE.state;
        st.sound = st.sound || {};
        st.sound.games = st.sound.games || {};
        st.sound.games[id] = st.sound.games[id] || { bgm: true, sfx: true };
        st.sound.games[id][key] = !!on;
        window.STORE.save();
      } catch (e) { }
      if (this.activeGame === id) this.applyGame(id);
      return this.gameOn(id, key);
    },
    applyGame: function (id) {
      this.activeGame = id || null;
      const bgm = this.gameOn(this.activeGame, 'bgm');
      const sfx = this.gameOn(this.activeGame, 'sfx');
      this.bgmOn = bgm; this.sfxOn = sfx;
      if (!bgm) {
        this.stopBgm();
        if (this.voyage && this.voyage.on) this.stopVoyageSong();
      } else if (!this.bgmTimer) {
        try { this.resume(); this.startBgm(); } catch (e) { }
      }
      if (!sfx) { try { this.stopWind(); } catch (e) { } }
      return { game: this.activeGame, bgm: bgm, sfx: sfx };
    },

    /* ── UI 효과음 ───────────────────────────────────────────── */
    tap: function () {   // 메뉴 커서
      this.voice({ freq: 1180, dur: 0.045, type: 'triangle', vol: 0.05, attack: 0.002 });
      this.voice({ freq: 590, dur: 0.05, type: 'sine', vol: 0.04, attack: 0.002 });
    },
    ok: function () {    // 결정
      const t = this.now();
      this.voice({ freq: 784, dur: 0.09, type: 'triangle', vol: 0.11, t: t });
      this.voice({ freq: 1175, dur: 0.12, type: 'triangle', vol: 0.10, t: t + 0.06 });
      this.noise(0.04, 0.03, t, 5200);
    },
    cancel: function () {
      const t = this.now();
      this.voice({ freq: 460, dur: 0.09, type: 'triangle', vol: 0.09, t: t, slideTo: 300 });
    },
    correct: function () {
      const t = this.now();
      [1046, 1318, 1568].forEach((f, i) => this.voice({ freq: f, dur: 0.16, type: 'triangle', vol: 0.12, t: t + i * 0.055 }));
      this.noise(0.10, 0.03, t + 0.02, 5000);
    },
    wrong: function () {
      const t = this.now();
      this.voice({ freq: 220, dur: 0.20, type: 'sawtooth', vol: 0.10, t: t, slideTo: 130, filter: 'lowpass', cut: 900 });
      this.voice({ freq: 165, dur: 0.24, type: 'square', vol: 0.05, t: t + 0.10, slideTo: 90 });
    },
    coin: function () {
      const t = this.now();
      this.voice({ freq: 1318, dur: 0.06, type: 'square', vol: 0.06, t: t });
      this.voice({ freq: 1760, dur: 0.16, type: 'square', vol: 0.055, t: t + 0.055 });
    },
    win: function () {
      const t = this.now();
      [[784, 0], [988, 0.09], [1175, 0.18], [1568, 0.27]].forEach(p => this.voice({ freq: p[0], dur: 0.22, type: 'triangle', vol: 0.12, t: t + p[1] }));
    },
    fanfare: function () {
      const t = this.now();
      [[523, 0, 0.16], [659, 0.12, 0.16], [784, 0.24, 0.18], [1046, 0.38, 0.42], [1318, 0.5, 0.3]]
        .forEach(p => this.voice({ freq: p[0], dur: p[2], type: 'square', vol: 0.09, t: t + p[1], filter: 'lowpass', cut: 3800 }));
      [[261, 0], [392, 0.38]].forEach(p => this.voice({ freq: p[0], dur: 0.5, type: 'triangle', vol: 0.11, t: t + p[1] }));
      this.inst.snare && this.inst.snare(t + 0.38, 0.09);
    },
    levelup: function () {
      const t = this.now();
      [784, 988, 1175, 1568].forEach((f, i) => this.voice({ freq: f, dur: 0.14, type: 'square', vol: 0.08, t: t + i * 0.07 }));
      this.noise(0.3, 0.03, t + 0.02, 6000);
    },
    evolve: function () {
      const t = this.now();
      const notes = [523, 659, 784, 1046, 1318, 1568];
      notes.forEach((f, i) => {
        this.voice({ freq: f, dur: 0.3, type: 'triangle', vol: 0.11, t: t + i * 0.10, vibrato: 5 });
        this.voice({ freq: f * 2, dur: 0.2, type: 'sine', vol: 0.04, t: t + i * 0.10 + 0.02 });
      });
      this.noise(0.9, 0.03, t + 0.1, 4200);
      [1318, 1568, 2093].forEach((f, i) => this.voice({ freq: f, dur: 0.5, type: 'sine', vol: 0.09, t: t + 0.66 + i * 0.05 }));
    },
    heal: function () {
      const t = this.now();
      [880, 1108, 1318, 1760].forEach((f, i) => this.voice({ freq: f, dur: 0.22, type: 'sine', vol: 0.09, t: t + i * 0.075, attack: 0.02 }));
      this.noise(0.35, 0.02, t, 6500);
    },
    combo: function (n) {   // 연쇄 상승
      const t = this.now();
      const base = 660;
      const mult = Math.pow(1.122, Math.min(n, 12));
      this.voice({ freq: base * mult, dur: 0.10, type: 'square', vol: 0.08, t: t });
      this.voice({ freq: base * mult * 1.5, dur: 0.12, type: 'square', vol: 0.06, t: t + 0.06 });
      this.noise(0.05, 0.025, t, 7200);
    },
    capture: function () {   // 몬스터볼 던지기 → 흔들기 2번 → 잡힘
      const t = this.now();
      this.voice({ freq: 900, dur: 0.16, type: 'sine', vol: 0.09, t: t, slideTo: 300 });
      this.noise(0.12, 0.04, t, 3000);
      [0.28, 0.62].forEach(d => {
        this.voice({ freq: 520, dur: 0.07, type: 'square', vol: 0.07, t: t + d });
        this.voice({ freq: 400, dur: 0.06, type: 'square', vol: 0.05, t: t + d + 0.09 });
      });
      [1046, 1318, 1568, 2093].forEach((f, i) => this.voice({ freq: f, dur: 0.18, type: 'triangle', vol: 0.10, t: t + 0.98 + i * 0.06 }));
      this.inst.snare(t + 0.98, 0.08);
    },
    ballThrow: function () {
      const t = this.now();
      this.voice({ freq: 1200, dur: 0.18, type: 'sine', vol: 0.07, t: t, slideTo: 420 });
      this.noise(0.10, 0.03, t, 3600);
    },
    ballShake: function (n) {
      const t = this.now();
      const f = 480 + (n || 0) * 90;
      this.voice({ freq: f, dur: 0.07, type: 'square', vol: 0.06, t: t });
      this.voice({ freq: f * 0.75, dur: 0.06, type: 'square', vol: 0.045, t: t + 0.08 });
    },
    step: function (run) {
      const t = this.now();
      this.noise(run ? 0.05 : 0.07, run ? 0.026 : 0.032, t, 900);
      this.voice({ freq: run ? 150 : 120, dur: 0.06, type: 'sine', vol: 0.035, t: t, slideTo: 70 });
    },
    hardDrop: function () {
      const t = this.now();
      this.voice({ freq: 220, dur: 0.10, type: 'square', vol: 0.10, t: t, slideTo: 60 });
      this.noise(0.10, 0.06, t, 700);
      this.voice({ freq: 90, dur: 0.14, type: 'sine', vol: 0.09, t: t + 0.02 });
    },
    lineClear: function (n) {
      const t = this.now();
      const k = Math.min(4, n || 1);
      for (let i = 0; i < k; i++) {
        [880, 1175, 1568].forEach((f, j) => this.voice({ freq: f * (1 + i * 0.08), dur: 0.10, type: 'square', vol: 0.06, t: t + i * 0.05 + j * 0.03 }));
      }
      this.noise(0.22, 0.04, t, 5200);
    },
    chain: function (n) {
      const t = this.now();
      const k = Math.min(12, Math.max(1, n || 1));
      const f = 523 * Math.pow(1.12, k - 1);
      this.voice({ freq: f, dur: 0.11, type: 'square', vol: 0.09, t: t });
      this.voice({ freq: f * 1.335, dur: 0.12, type: 'triangle', vol: 0.07, t: t + 0.05 });
      this.voice({ freq: f * 2, dur: 0.14, type: 'sine', vol: 0.05, t: t + 0.09 });
    },
    craft: function () {   // 제작 망치질
      const t = this.now();
      [0, 0.16, 0.32].forEach((d, i) => {
        this.noise(0.06, 0.05 - i * 0.01, t + d, 2200);
        this.voice({ freq: 640 - i * 60, dur: 0.07, type: 'triangle', vol: 0.07, t: t + d });
      });
      this.noise(0.2, 0.03, t + 0.42, 4600);
    },
    cook: function () {   // 요리 냄비 끓기
      const t = this.now();
      for (let i = 0; i < 5; i++) this.noise(0.08, 0.02, t + i * 0.09, 1400 + i * 220);
      [523, 659, 784].forEach((f, i) => this.voice({ freq: f, dur: 0.15, type: 'sine', vol: 0.06, t: t + 0.5 + i * 0.07 }));
    },
    balloon: function () {   // 풍선 터짐
      const t = this.now();
      this.noise(0.09, 0.09, t, 1800);
      this.voice({ freq: 900, dur: 0.10, type: 'sine', vol: 0.07, t: t, slideTo: 200 });
      [1046, 1568].forEach((f, i) => this.voice({ freq: f, dur: 0.14, type: 'triangle', vol: 0.07, t: t + 0.1 + i * 0.07 }));
    },
    splash: function () {
      const t = this.now();
      this.noise(0.24, 0.06, t, 700);
      this.voice({ freq: 700, dur: 0.1, type: 'sine', vol: 0.05, t: t, slideTo: 320 });
    },
    sting: function () {
      const t = this.now();
      this.voice({ freq: 880, dur: 0.08, type: 'sawtooth', vol: 0.10, t: t, slideTo: 420 });
      this.voice({ freq: 300, dur: 0.18, type: 'square', vol: 0.07, t: t + 0.06, slideTo: 180 });
      this.noise(0.14, 0.05, t, 2600);
    },

    /* ── 바람소리(풍선 근접) ── */
    wind: { src: null, gain: null, filter: null, level: 0 },
    startWind: function () {
      this.resume();
      if (!this.ctx || this.wind.src) return;
      const ctx = this.ctx;
      const len = Math.floor(ctx.sampleRate * 2.2);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = last * 0.86 + w * 0.14;
        d[i] = last * (0.7 + 0.3 * Math.sin(i / len * Math.PI * 6));
      }
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = 0.7;
      const g = ctx.createGain(); g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(this.sfxBus);
      src.start();
      this.wind = { src: src, gain: g, filter: f, level: 0 };
    },
    setWind: function (v) {
      if (!this.ctx) return;
      if (!this.wind.src) this.startWind();
      if (!this.wind.gain) return;
      const lvl = Math.max(0, Math.min(1, v || 0)) * (this.sfxOn ? 1 : 0);
      this.wind.level = lvl;
      try {
        const now = this.ctx.currentTime;
        this.wind.gain.gain.cancelScheduledValues(now);
        this.wind.gain.gain.setTargetAtTime(lvl * 0.30, now, 0.12);
        this.wind.filter.frequency.setTargetAtTime(420 + lvl * 1300, now, 0.15);
      } catch (e) { }
    },
    stopWind: function () {
      if (this.wind.src) { try { this.wind.src.stop(); } catch (e) { } }
      this.wind = { src: null, gain: null, filter: null, level: 0 };
    },

    /* ── 곤충·물고기 소리 ── */
    bug: function (kind) {
      if (!this.ctx || !this.sfxOn) return;
      const t = this.now();
      const k = String(kind || 'cricket');
      if (k === 'cicada' || k === '매미') {
        for (let i = 0; i < 8; i++) this.voice({ freq: 3400 + Math.sin(i) * 180, dur: 0.045, type: 'sawtooth', vol: 0.03, t: t + i * 0.05, slideTo: 3100 });
      } else if (k === 'cricket' || k === '귀뚜라미') {
        [0, 0.09, 0.18].forEach((d, i) => this.voice({ freq: i % 2 ? 2500 : 2250, dur: 0.05, type: 'sine', vol: 0.05, t: t + d }));
      } else if (k === 'bee' || k === '벌') {
        this.voice({ freq: 190, dur: 0.55, type: 'sawtooth', vol: 0.05, t: t, slideTo: 240, vibrato: 26, vibDepth: 12 });
        this.noise(0.5, 0.012, t, 300);
      } else if (k === 'butterfly' || k === '나비') {
        this.noise(0.12, 0.018, t, 4200);
        this.noise(0.12, 0.014, t + 0.14, 4800);
      } else if (k === 'beetle' || k === '딱정벌레') {
        this.voice({ freq: 420, dur: 0.08, type: 'square', vol: 0.03, t: t, slideTo: 300 });
        this.noise(0.06, 0.02, t, 2200);
      } else if (k === 'dragonfly' || k === '잠자리') {
        this.voice({ freq: 1500, dur: 0.06, type: 'triangle', vol: 0.03, t: t, slideTo: 1200 });
        this.noise(0.10, 0.014, t, 5200);
      } else if (k === 'scorpion' || k === '전갈' || k === 'tarantula' || k === '타란튤라') {
        this.noise(0.16, 0.03, t, 900);
        this.voice({ freq: 120, dur: 0.14, type: 'sawtooth', vol: 0.04, t: t, slideTo: 90 });
      } else {
        this.voice({ freq: 2600, dur: 0.05, type: 'sine', vol: 0.04, t: t });
        this.voice({ freq: 2900, dur: 0.05, type: 'sine', vol: 0.035, t: t + 0.1 });
      }
    },
    fish: function () {
      if (!this.ctx || !this.sfxOn) return;
      const t = this.now();
      this.noise(0.20, 0.035, t, 900);
      this.voice({ freq: 520, dur: 0.12, type: 'sine', vol: 0.05, t: t + 0.05, slideTo: 240 });
    },

    /* ── 포켓몬 울음소리 ───────────────────────────────────────────
       35차 — 여기서 WebAudio(square 비프)로 기계음 울음을 내던 경로를 완전히 없앴다.
       울음소리는 TTS(한국어 음성)로만 내는 cries.js 의 CRY.play 하나만 쓴다.
       (예전에는 이 함수가 사각파 8비트 "삐빅" 소리를 냈고, battle.js·games.js·ui.js 가
        이 함수를 불러서 실기기에서 포켓몬이 기계음으로 울었다) */
    cry: function (id, opts) {
      if (window.CRY && typeof window.CRY.play === 'function') {
        try { return window.CRY.play(id, opts); } catch (e) { return null; }
      }
      return null;                  /* 기계음 대체 경로 없음 — 조용히 넘어간다 */
    },

    /* ── 캐릭터 음성(TTS) ──────────────────────────────────────────
       리코·로드·도트 같은 사람 캐릭터의 대사. */
    VOICE: {
      '리코': { pitch: 1.18, rate: 1.03 }, '로드': { pitch: 0.92, rate: 1.06 }, '도트': { pitch: 1.04, rate: 0.96 },
      '나오하': { pitch: 1.15, rate: 1.06 }, '뜨아거': { pitch: 0.9, rate: 1.06 }, '꾸왁스': { pitch: 1.12, rate: 1.0 },
      '캡틴 피카츄': { pitch: 1.18, rate: 1.08 }, '테라파고스': { pitch: 0.98, rate: 0.94 }
    },
    /* 35차 — 발화 중인 utterance 를 여기에 붙잡아 둔다.
       (지역변수만 두면 안드로이드 크롬이 발화 도중 수거해 소리가 끊기거나 onend 가 오지 않는다)
       · 음성 목록(getVoices)이 아직 비어 있어도 u.lang='ko-KR' 로 그대로 말한다.
       · 예전의 babble() 사각파 기계음 폴백은 완전히 제거했다. */
    SPEAKING: [],
    speak: function (who, text) {
      if (!this.voiceOn || !('speechSynthesis' in window)) return false;
      if (!text) return false;
      try {
        const v = this.VOICE[who] || { pitch: 1.05, rate: 1 };
        const u = new SpeechSynthesisUtterance(String(text));
        u.lang = 'ko-KR'; u.pitch = v.pitch; u.rate = v.rate; u.volume = 1;
        let voices = [];
        try { voices = window.speechSynthesis.getVoices() || []; } catch (e) { voices = []; }
        const ko = voices.find(function (x) { return /ko[-_]KR/i.test(x.lang); }) || voices.find(function (x) { return /^ko/i.test(x.lang); })
          || voices.find(function (x) { return /korean|한국/i.test(x.name || ''); });
        if (ko) { try { u.voice = ko; } catch (e) { } }
        const keep = this.SPEAKING;
        const drop = function () { const i = keep.indexOf(u); if (i >= 0) keep.splice(i, 1); };
        u.onend = drop; u.onerror = drop;
        keep.push(u);
        /* 37차 — 사람 NPC가 말을 시작하면 울고 있던 포켓몬 소리는 끊는다(겹침 0) */
        try { if (window.CRY && CRY.stopAll) CRY.stopAll(); } catch (e) { }
        try { window.speechSynthesis.cancel(); } catch (e) { }
        window.speechSynthesis.speak(u);
        return true;
      } catch (e) { return false; }
    },
  };

  window.SND = A;
})();
