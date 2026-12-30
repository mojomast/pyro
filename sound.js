const random = (lo, hi) => lo + Math.random() * (hi - lo);
const clamp = x => Math.max(0, Math.min(1, x));

// High and low noise bands (frequency, level) and motor (frequency, level).
const tools = [
  [2220, .092,  450, .075,   0, 0],     // small burner
  [   0,    0,    0,    0,   0, 0],     // individual hammer strokes
  [3380, .173,  710, .184,   0, 0],     // oxygen jet
  [1350, .063,  285, .167, 178, .046],  // breaker motor under load
  [2630, .158,  420, .234, 126, .109],  // two-stroke engine and blade rasp
  [1850, .032,  320, .055, 194, .071],  // magnetic winding motor
];

// Minimum spacing in seconds. One frame can dislodge a whole row of props.
const jobIntervals = {
  hit: .045, charge: .12, kick: .09, cut: .075, steam: .16, splash: .09,
  vent: .18, blast: .075, chain: .05, loot: .07, groan: .42, warning: .48,
  collapse: .28, escape: .6, caught: .6, cash: .14, impact: .065,
  hook: .1, cast: .1, shear: .14,
};

// Schedule the breaker at audio resolution so a slow frame can't drop blows.
function percussion(ctx) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let beat = 0; beat < 22; beat++) {
    const start = Math.round(beat * ctx.sampleRate / 22);
    const force = random(.74, 1), pitch = random(134, 153);
    for (let i = 0; i < ctx.sampleRate * .044; i++) {
      const t = i / ctx.sampleRate;
      const thud = Math.sin(2 * Math.PI * t * pitch) * Math.exp(-95 * t);
      const steel = Math.sin(2 * Math.PI * t * 1120) * Math.exp(-144 * t);
      const grit = random(-1, 1) * Math.exp(-226 * t);
      data[start + i] = force * (.64 * thud + .23 * steel + grit);
    }
  }
  return buffer;
}

function noiseBuffer(ctx, seconds, channels = 1) {
  const buffer = ctx.createBuffer(channels, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  for (let c = 0; c < channels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function filter(ctx, type, hz, q) {
  const node = ctx.createBiquadFilter();
  node.type = type;
  node.frequency.value = hz;
  node.Q.value = q;
  return node;
}

function panNode(ctx, pan) {
  if (!ctx.createStereoPanner) return ctx.createGain();
  const node = ctx.createStereoPanner();
  node.pan.value = pan;
  return node;
}

// Synthesize the kit once, on the first enabled job frame. The pitched voices
// share an F# fundamental; playback rate transposes their entire decay.
function jobKit(ctx, noise) {
  const rate = 24000, tau = 2 * Math.PI, sin = Math.sin;
  const white = noise.getChannelData(0);
  const render = (seconds, sample) => {
    const buffer = ctx.createBuffer(1, Math.ceil(rate * seconds), rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      const edge = Math.min(1, t * 1200, (seconds - t) * 70);
      data[i] = edge * sample(t, tau * 46.25 * t, white[i], white[i] - white[i + 1]);
    }
    return buffer;
  };
  return {
    kick: render(.38, (t, x, n) =>
      Math.tanh(1.8 * sin(x + 12 * (1 - Math.exp(-58 * t))) + .45 * n * Math.exp(-290 * t)) * Math.exp(-11 * t)),
    snare: render(.29, (t, x, n) =>
      .62 * sin(3.83 * x + 1 - Math.exp(-90 * t)) * Math.exp(-32 * t) +
      (.57 * n + .26 * sin(13.3 * x) * sin(7.4 * x)) * Math.exp(-18 * t)),
    tick: render(.12, (t, x, n, air) =>
      (.38 * air + .31 * sin(72 * x) * sin(19.2 * x)) * Math.exp(-46 * t)),
    bass: render(.69, (t, x) => {
      const bite = Math.exp(-19 * t);
      const body = sin(x + .61 * bite * sin(3 * x)) + .43 * sin(2 * x) + .22 * sin(3.008 * x);
      return Math.tanh((1.4 + 1.7 * bite) * body) * Math.exp(-4.7 * t);
    }),
    pipe: render(.84, (t, x) =>
      (.63 * sin(4 * x) + .24 * sin(8.024 * x) + .33 * sin(21.2 * x) * Math.exp(-38 * t)) * Math.exp(-6 * t)),
  };
}

// Sixteenth-note positions and intervals above the current bass root.
const roots = [0, 0, 3, 0, 0, 5, 3, 1];
const bassLines = [
  { 0: 0, 3: 12, 6: 0, 10: 7, 14: 0 },
  { 0: 0, 5: 0, 7: 7, 10: 12, 13: 0 },
];
const pipeLines = [
  { 2: 12, 5: 7, 11: 0 },
  { 3: 7, 9: 12, 14: 3 },
  { 2: 7, 5: 0, 11: 12, 13: 7 },
  { 3: 0, 9: 7, 12: 3, 15: 0 },
];

class JobMusic {
  constructor(ctx, noise, limiter) {
    this.ctx = ctx;
    this.kit = jobKit(ctx, noise);
    this.notes = new Map();
    this.tone = filter(ctx, 'lowpass', 1400, -3);
    this.level = ctx.createGain();
    this.level.gain.value = .088;
    this.tone.connect(this.level).connect(limiter);
    this.left = panNode(ctx, -.39);
    this.right = panNode(ctx, .39);
    this.left.connect(this.tone);
    this.right.connect(this.tone);
    this.step = 0;
    this.drive = 0;
    this.next = null;
  }

  duck() {
    const t = this.ctx.currentTime, gain = this.level.gain;
    gain.cancelScheduledValues(t);
    gain.setTargetAtTime(.039, t, .012);
    gain.setTargetAtTime(.088, t + .095, .14);
  }

  note(name, at, pitch, volume, gate, output = this.tone) {
    const src = this.ctx.createBufferSource(), env = this.ctx.createGain();
    src.buffer = this.kit[name];
    src.playbackRate.value = 2 ** (pitch / 12);
    env.gain.value = volume;
    src.connect(env).connect(output);
    this.notes.set(src, { gain: env.gain, at });
    src.onended = () => {
      src.disconnect();
      env.disconnect();
      this.notes.delete(src);
    };
    src.start(at);
    if (gate) {
      env.gain.setTargetAtTime(0, at + gate, .01);
      src.stop(at + gate + .06);
    }
  }

  pause() {
    if (this.next === null && !this.notes.size) return;
    const now = this.ctx.currentTime;
    for (const [src, { gain, at }] of this.notes) {
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(0, now, .004);
      src.stop(at > now ? now : now + .024);
    }
    this.notes.clear();
    this.tone.frequency.cancelScheduledValues(now);
    // Up to two sixteenths may have been scheduled ahead of the playhead.
    if (this.next !== null) {
      if (this.lastTick > now) this.step--;
      if (this.previousTick > now) this.step--;
    }
    this.next = null;
    this.lastTick = this.previousTick = 0;
  }

  finish(escaped) {
    const at = this.ctx.currentTime + .035;
    this.note('kick', at, escaped ? 0 : -4, .85);
    this.note('bass', at, escaped ? 0 : 1, .76);
    if (escaped) {
      this.note('pipe', at + .08, 7, .56, 0, this.left);
      this.note('pipe', at + .23, 12, .64, 0, this.right);
      this.note('pipe', at + .24, 0, .46);
    } else {
      this.note('snare', at + .16, -8, .48);
      this.note('bass', at + .22, -5, .61);
    }
  }

  update({ phase, heat = 1, life = 100, chain = 0 }) {
    const now = this.ctx.currentTime, casing = phase === 'case';
    const warning = phase === 'warning', ending = phase === 'escaped' || phase === 'caught';
    if (phase !== this.phase) {
      this.phase = phase;
      if (ending || casing) {
        this.pause();
        this.step = this.drive = 0;
        if (ending) this.finish(phase === 'escaped');
      }
    }
    if (ending) return;
    // Keep time on the audio clock. A stalled frame never queues missed beats.
    if (this.next === null || this.next < now) this.next = now + .012;
    while (this.next < now + .16) {
      const danger = clamp((45 - life) / 45);
      const pressure = warning ? 1 : clamp(.68 * (heat - 1) / 7 + .48 * danger + .19 * clamp(chain / 8));
      this.drive += (pressure - this.drive) * (warning ? .6 : .22);
      const tick = 15 / (casing ? 94 : 104 + 24 * this.drive + (warning ? 6 : 0));
      const at = this.next + (this.step % 2 ? tick * .074 : 0);
      this.previousTick = this.lastTick;
      this.lastTick = at;
      this.tone.frequency.setTargetAtTime(casing ? 1400 : 2750 + 2700 * this.drive, at, .09);
      this.playStep(at, tick, casing, warning, chain);
      this.next += tick;
      this.step++;
    }
  }

  playStep(at, tick, casing, warning, chain) {
    const s = this.step % 16, bar = Math.floor(this.step / 16);
    const root = roots[bar % 8], answer = bar % 2;
    const reprise = bar % 16 >= 8;
    const hot = this.drive > .44, turn = bar % 4 === 3 && s >= 12;
    const side = answer ? this.left : this.right;
    const bass = bassLines[answer][s];
    const pipe = pipeLines[(bar + (reprise ? 2 : 0)) % 4][s];
    if (casing) {
      if (s === 0 || s === 10) this.note('bass', at, root, s ? .32 : .51);
      if (s === 6 || s === 14) this.note('tick', at, -6, .21, 0, side);
      if (pipe != null && s < 10) this.note('pipe', at, root + pipe - 12, .31, 0, side);
      return;
    }

    // Leave half a bar for a drum pickup before returning to the opening riff.
    if (bar % 16 === 15 && s >= 8 && !warning) {
      if (s === 8) this.note('pipe', at, root - 12, .5);
      if (s >= 13) this.note('snare', at, s - 16, .2 + (s - 13) * .18);
      return;
    }
    // Let the kick speak first, then bring in the clipped bass behind it.
    const kick = s === 0 || s === (answer ? 7 : 6) || s === (reprise ? 11 : 10) || (hot && s === 8);
    if (kick) this.note('kick', at, 0, s === 0 ? 1 : .81);
    if (bass != null) {
      this.note('bass', at + (kick ? .038 : 0), root + bass, .72 + .12 * this.drive, tick * (s ? 1.22 : 2.34));
    } else if ((hot && s === 2) || (warning && s % 4 === 1)) {
      this.note('bass', at, root + 12, .48, tick * .57);
    }
    if (s === 4 || s === 12) this.note('snare', at + .009, s === 4 ? 0 : -1, .77);
    if (s % 4 === 2 || (hot && s % 2 === 0) || (warning && s % 2)) {
      this.note('tick', at, s % 4 === 2 ? -3 : 2, s % 4 === 2 ? .45 : .23, 0, s % 4 < 2 ? this.left : this.right);
    }
    if (pipe != null && (answer || hot || s < 8)) {
      const octave = reprise && s < 8 && !warning ? -12 : 0;
      this.note('pipe', at, root + pipe + octave, .37 + .08 * this.drive, 0, side);
    }
    if ((chain >= 3 && (s === 3 || s === 11)) || (turn && s > 12)) {
      this.note('snare', at, s - 10, .28, tick * .55, side);
      if (chain >= 7 || warning) this.note('tick', at + tick * .46, 3, .32, 0, side);
    }
  }
}

export class Sound {
  constructor() {
    this.muted = false;
    this.voices = new Set();
    this.lastBurst = new Map();
    this.lastJob = new Map();
    this.tokens = 4;
    this.lastRefill = 0;
    this.elapsed = 0;
    this.active = -1;
    this.nextClank = random(5, 12);
  }

  unlock() {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return;
    if (!this.ctx) {
      try {
        this.ctx = new Audio();
        this._setup();
      } catch {
        this.ctx?.close().catch(() => {});
        this.ctx = null;
        return;
      }
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }

  _setup() {
    const c = this.ctx;
    this.mix = c.createGain();
    this.master = c.createGain();
    this.master.gain.value = this.muted ? 0 : .66;
    const limiter = c.createDynamicsCompressor();
    this.limiter = limiter;
    limiter.threshold.value = -17;
    limiter.knee.value = 10;
    limiter.ratio.value = 5;
    limiter.attack.value = .003;
    limiter.release.value = .18;
    this.mix.connect(filter(c, 'highpass', 36, -3))
      .connect(filter(c, 'lowpass', 4800, -3))
      .connect(limiter).connect(this.master).connect(c.destination);

    // One shared room: sparse early reflections melting into a dark stereo tail.
    const room = c.createConvolver();
    const impulse = noiseBuffer(c, .86, 2);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < data.length; i++) {
        const t = i / c.sampleRate;
        data[i] *= t < .021 ? 0 : Math.min(1, (t - .021) * 25) * Math.exp(-7 * t);
      }
      data[Math.round(c.sampleRate * (.028 + ch * .013))] = 5;
    }
    room.buffer = impulse;
    const wet = c.createGain();
    wet.gain.value = .27;
    this.mix.connect(filter(c, 'lowpass', 2100, -3)).connect(room).connect(wet).connect(limiter);

    this.noise = noiseBuffer(c, 3);
    // Reuse independent offsets of a single noise buffer for all sustained layers.
    const layer = (hz, q, pan, speed) => {
      const src = c.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      src.playbackRate.value = speed;
      const band = filter(c, 'bandpass', hz, q);
      const gain = c.createGain();
      gain.gain.value = 0;
      src.connect(band).connect(gain).connect(panNode(c, pan)).connect(this.mix);
      src.start(0, random(0, 3));
      return { level: gain.gain, hz: band.frequency };
    };
    this.draft = layer(330, .85, -.55, .73);
    this.fan = layer(84, 2.6, .43, .53);
    this.roar = layer(135, .67, -.15, .46);
    this.embers = layer(1240, .62, .21, .86);
    this.treble = layer(1000, .76, .08, .95);
    this.body = layer(200, .7, -.08, .41);
    const piston = c.createBufferSource();
    piston.buffer = percussion(c);
    piston.loop = true;
    this.impacts = c.createGain();
    this.impacts.gain.value = 0;
    piston.connect(this.impacts).connect(this.mix);
    piston.start();
    this.motor = c.createOscillator();
    this.motor.type = 'sawtooth';
    this.motor.frequency.value = 48;
    this.motorLevel = c.createGain();
    this.motorLevel.gain.value = 0;
    this.motor.connect(filter(c, 'lowpass', 890, .4)).connect(this.motorLevel).connect(this.mix);
    this.motor.start();
    this.teeth = layer(1450, 11, .13, 1);
  }

  mute(bool) {
    const muted = Boolean(bool);
    if (muted === this.muted) return;
    this.muted = muted;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const gain = this.master.gain;
    const current = gain.value;
    gain.cancelScheduledValues(t);
    gain.setValueAtTime(current, t);
    gain.linearRampToValueAtTime(muted ? 0 : .66, t + .025);
    if (muted) {
      this.score?.pause();
      this.lastJob.clear();
      for (const sources of this.voices) {
        for (const src of sources) src.stop(t + .026);
      }
    }
  }

  music(state) {
    if (!state?.enabled || this.muted || this.ctx?.state !== 'running') {
      this.score?.pause();
      return;
    }
    this.score ??= new JobMusic(this.ctx, this.noise, this.limiter);
    this.score.update(state);
  }

  // A voice groups several short, independently enveloped grains at one position.
  _shot(pan, compose, level = 1) {
    const c = this.ctx;
    if (!c || this.muted || c.state === 'closed' || this.voices.size >= 24) return;
    const out = panNode(c, pan);
    out.connect(this.mix);
    const sources = new Set();
    this.voices.add(sources);
    const start = c.currentTime;
    const play = (src, tail, at, length, peak, attack) => {
      const env = c.createGain();
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(peak * level, at + attack);
      env.gain.exponentialRampToValueAtTime(.00001, at + length);
      tail.connect(env).connect(out);
      sources.add(src);
      src.onended = () => {
        src.disconnect();
        tail.disconnect();
        env.disconnect();
        sources.delete(src);
        if (!sources.size) {
          out.disconnect();
          this.voices.delete(sources);
        }
      };
      src.start(at, ...(src.buffer ? [random(0, 1.5)] : []));
      src.stop(at + length);
    };
    const grit = (delay, hz, length, peak, q = .8, endHz = hz, attack = Math.min(.012, length * .05)) => {
      const src = c.createBufferSource();
      src.buffer = this.noise;
      const band = filter(c, 'bandpass', hz, q);
      const at = start + delay;
      if (endHz !== hz) {
        band.frequency.setValueAtTime(hz, at);
        band.frequency.exponentialRampToValueAtTime(endHz, at + length * .52);
      }
      src.connect(band);
      play(src, band, at, length, peak, attack);
    };
    const ping = (delay, hz, endHz, length, peak, type = 'sine', attack = .003) => {
      const src = c.createOscillator();
      src.type = type;
      const at = start + delay;
      src.frequency.setValueAtTime(hz, at);
      src.frequency.exponentialRampToValueAtTime(endHz, at + length * .52);
      play(src, src, at, length, peak, attack);
    };
    compose(grit, ping);
  }

  // Central Market impacts arrive on contact, independently of the tool loops.
  job({ type, kind, chain = 1, power = .8, pan, gain = 1 } = {}) {
    if (!this.ctx || this.muted || this.ctx.state === 'closed' || !Object.hasOwn(jobIntervals, type)) return;
    const now = this.ctx.currentTime;
    if (now - (this.lastJob.get(type) ?? -1) < jobIntervals[type]) return;
    const priority = ['warning', 'collapse', 'escape', 'caught', 'cash'].includes(type);
    if (!priority && this.voices.size >= 18) return;
    this.lastJob.set(type, now);
    if (priority || type === 'blast' || type === 'hit') this.score?.duck();

    const force = clamp(power || 0);
    const p = random(.94, 1.06);
    this._shot(priority ? 0 : pan ?? random(-.22, .22), (grit, ping) => {
      switch (type) {
        case 'impact': {
          const hard = kind === 'metal' || kind === 'glass';
          const pitch = (kind === 'glass' ? 2750 : hard ? 636 : 242) * p;
          ping(0, 148, 87 - force * 51, .13 + force * .3, force * .24);
          grit(0, hard ? 1850 : 530, .16, .44);
          ping(.003, pitch, pitch * (hard ? .97 : .56), hard ? .48 : .15, .095);
          grit(.048, 670 * p, .13, .2 * force);
          break;
        }
        case 'hit':
          ping(0, 174 * p, 78 - 32 * force, .32, .3);
          grit(0, 320, .34, .78);
          if (kind === 'metal') {
            grit(0, 2180, .092, .66);
            ping(.002, 439 * p, 418 * p, .88, .12);
            ping(.003, 1163 * p, 1152 * p, .63, .062);
            ping(.009, 2010 * p, 1970 * p, .29, .038);
          } else if (kind === 'glass' || kind === 'crystal') {
            grit(0, 3350, .19, .66);
            for (let i = 0; i < 5; i++) {
              const hz = random(1280, 3690);
              ping(i * random(.015, .048), hz, hz * .99, random(.3, .62), .104 / (1 + i));
            }
          } else if (kind === 'stone' || kind === 'brick') {
            grit(0, 890, .23, .83);
            for (let i = 1; i <= 4; i++) grit(i * random(.03, .06), random(260, 950), .16, .37);
          } else {
            // Hollow knock, then dry splinters.
            ping(0, 332 * p, 195, .19, .16, 'triangle');
            grit(.002, 1180 * p, .113, .79);
            grit(.021, 1960 * p, .085, .41);
            grit(random(.046, .082), 850, .17, .34);
          }
          break;
        case 'hook':
          ping(0, 690, 234, .16, .11);
          grit(.035, 1980, .08, .36);
          break;
        case 'cast':
          ping(0, 340 + 240 * force, 72, .25, .18);
          grit(0, 1620, .18, .48, .6, 290, .16);
          break;
        case 'shear':
          grit(0, 520, .36, .53);
          ping(.01, 510 * p, 170, .31, .093, 'triangle');
          break;
        case 'charge':
          grit(0, 1260, .068, .34);
          grit(0, 190, .59, .52, .69, 940, .22);
          ping(.014, 68, 162 * p, .55, .13, 'triangle', .21);
          grit(.24, 1780, .09, .31);
          break;
        case 'kick':
          grit(0, 540, .19, .56, .7, 156);
          ping(.002, 135 * p, 44, .38, .37);
          grit(.026, 218, .46, .87);
          grit(.097, 840, .17, .33);
          break;
        case 'cut':
          grit(0, 2760, .24, .51, 1.2, 880);
          ping(.004, 1510 * p, 426, .21, .071, 'sawtooth');
          grit(.044, 1080, .092, .42);
          ping(.057, 318 * p, 128, .18, .14, 'triangle');
          break;
        case 'steam':
          grit(0, 920, .54, .41, .6, 2190);
          grit(.01, 3790, 1.42, .37, .55, 1360, .064);
          grit(.16, 2520, .79, .21, .78, 860, .093);
          break;
        case 'splash':
          grit(0, 360, .56, .81, .51, 1150);
          grit(.028, 1860, .72, .34, .65, 510, .051);
          for (let i = 0; i < 6; i++) {
            const hz = random(240, 1130);
            ping(.04 + i * random(.037, .072), hz, hz * 2.2, .13, .084 / (1 + .3 * i));
          }
          break;
        case 'vent':
          grit(0, 1610, .085, .47);
          ping(.012, 301 * p, 110, .28, .15, 'triangle');
          grit(.034, 590, 1.27, .83, .52, 111, .075);
          grit(.049, 1920, .83, .33, 2, 370);
          break;
        case 'blast':
          grit(0, 1780, .15, .91);
          ping(.003, 153 * p, 36, .64, .41);
          grit(.008, 420, 1.36, 1.28, .45, 73);
          ping(.061, 79, 39, 1.16, .24, 'sine', .052);
          grit(.14, 176, 1.31, .91, .55, 83);
          for (let i = 1; i <= 4; i++) grit(i * random(.067, .13), random(520, 1850), .19, .29);
          break;
        case 'chain': {
          // Shorter, brighter ricochets pile up as the reaction spreads.
          const rise = clamp(((chain || 1) - 1) / 7);
          const hz = (445 + 1040 * rise) * p;
          ping(0, 140, 58, .24, .18 + .09 * rise);
          grit(0, hz * 1.9, .18, .49);
          ping(.006, hz, hz * 1.56, .32, .115, 'triangle');
          for (let i = 1; i <= 2 + Math.round(3 * rise); i++) {
            grit(i * (.051 - .03 * rise), random(1040, 2910), .09, .23);
          }
          break;
        }
        case 'loot':
          grit(0, 986, .074, .36);
          ping(.002, 1253 * p, 1228 * p, .29, .095);
          ping(.041, 2184 * p, 2172 * p, .43, .064);
          grit(.066, 2680, .12, .18);
          break;
        case 'groan':
          grit(0, 265, 1.47, .58, 1.7, 84, .29);
          ping(0, 106 * p, 56, 1.42, .16, 'triangle', .27);
          ping(.128, 329 * p, 189, .86, .057, 'sawtooth', .19);
          grit(.38, 670, .17, .43);
          grit(.49, 337, .36, .46);
          break;
        case 'warning':
          for (const at of [0, .208]) {
            ping(at, 773, 722, .32, .105, 'square', .042);
            ping(at, 808, 758, .31, .065, 'triangle', .038);
            grit(at, 1170, .07, .22);
          }
          break;
        case 'collapse':
          grit(0, 950, .32, .77);
          ping(.03, 97, 39, 1.44, .33, 'triangle', .12);
          grit(.035, 390, 1.48, 1.14, .45, 72, .17);
          for (let i = 0; i < 7; i++) {
            const at = .16 + i * .12 + random(0, .09);
            grit(at, random(190, 910), .52, .72 - i * .067);
            ping(at, random(95, 155), 47, .44, .23 - i * .025);
          }
          grit(.79, 212, 1.41, .64, .48, 79, .14);
          break;
        case 'escape':
          // Air rushing past, then a heavy door swinging shut and latching.
          grit(0, 420, .76, .58, .59, 1750, .18);
          grit(.303, 244, .72, .89);
          ping(.303, 185, 52, .47, .28);
          grit(.37, 1560, .097, .46);
          ping(.383, 672, 623, .46, .064);
          break;
        case 'caught':
          grit(0, 390, .41, .69);
          ping(0, 176, 64, .97, .17, 'sawtooth', .073);
          ping(.005, 183, 59, 1.04, .12, 'triangle', .08);
          ping(.26, 111, 44, .59, .27);
          break;
        case 'cash':
          // Drawer spring, register bell and loose change.
          grit(0, 590, .21, .58);
          ping(0, 285, 161, .17, .13, 'triangle');
          grit(.092, 1350, .12, .42);
          ping(.095, 1566, 1559, 1.14, .102);
          ping(.095, 3418, 3399, .54, .046);
          for (let i = 0; i < 4; i++) grit(.17 + i * random(.026, .053), random(1650, 3360), .09, .18);
          break;
      }
    }, gain * (.46 + .54 * force));
  }

  _trigger(tool) {
    this._shot(.12, (grit, ping) => {
      if (tool === 0 || tool === 2) {
        // Igniter click, gas catching, then the steady hiss.
        grit(0, 3100, .055, .44);
        ping(.006, 1050, 810, .052, .052);
        grit(.038, tool === 0 ? 530 : 840, .33, tool === 0 ? .35 : .57);
        ping(.038, 152, 69, .135, .062);
      } else {
        grit(0, 780, .09, .39);
        ping(0, 305, 85, .091, .075, 'triangle');
        if (tool === 4) grit(.036, 265, .34, .47);
      }
    });
  }

  _swing() {
    // Match the glove pivot animation: contact 240 ms into a 680 ms stroke.
    const p = random(.89, 1.09);
    this._shot(.09, (grit, ping) => {
      grit(.14, 410, .21, .24);
      grit(.19, 790, .12, .28);
      grit(.24, 1650 * p, .105, .81);
      grit(.241, 274 * p, .42, .84);
      ping(.24, 147 * p, 52, .34, .31);
      ping(.243, 513 * p, 488 * p, .29, .079);
      ping(.244, 1184 * p, 1169 * p, .38, .032);
      grit(.285, 735, .22, .32);
    });
  }

  update(dt, intensity, using, tool) {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    dt = clamp(dt || 0);
    const f = Math.sqrt(clamp(intensity || 0));
    const active = using && tools[tool] ? tool : -1;
    const now = c.currentTime;
    const t = this.elapsed += dt;
    const wave = Math.sin;
    const flutter = 1 + .13 * wave(t * 11.7) + .09 * wave(t * 27.1) + .16 * wave(t * 3.3);
    const ramp = (param, value, tau) => param.setTargetAtTime(value, now, tau);
    ramp(this.fan.level, .18 + .03 * wave(.83 * t), .32);
    ramp(this.draft.level, .038 + .012 * wave(.49 * t), .45);
    ramp(this.roar.level, f * (.12 + .24 * f) * flutter, .11);
    ramp(this.embers.level, f * .068 * flutter, .046);
    if (active !== this.active) {
      this.active = active;
      if (active === 1) this.nextSwing = t;
      else if (active >= 0) {
        ramp(this.treble.hz, tools[active][0], .02);
        ramp(this.body.hz, tools[active][2], .03);
        this._trigger(active);
      }
    }
    const profile = tools[active];
    const saw = active === 4, load = 1 + .035 * wave(t * 9) + .018 * wave(t * 23);
    const motor = profile?.[4] || 0;
    ramp(this.treble.level, profile ? profile[1] * (.7 + .3 * flutter) : 0, .032);
    ramp(this.body.level, profile ? profile[3] * (.5 + .5 * flutter) : 0, .04);
    ramp(this.impacts.gain, active === 3 ? .38 : 0, .012);
    ramp(this.motor.frequency, motor ? motor * load : 48, saw ? .103 : .058);
    ramp(this.motorLevel.gain, profile?.[5] || 0, motor ? .041 : .065);
    ramp(this.teeth.hz, saw ? 1620 * load : 495, .112);
    ramp(this.teeth.level, saw ? .29 * flutter : 0, saw ? .103 : .047);
    if (active === 1 && t >= this.nextSwing) {
      this.nextSwing += .68;
      this._swing();
    }
    if (this.muted) return;

    if (Math.random() < dt * f * 10) {
      const size = random(.24, 1) * (.5 + .5 * f);
      this._shot(random(-.76, .76), (grit, ping) => {
        grit(0, random(900, 2600), random(.032, .12), size * .41);
        if (size > .55) ping(0, random(290, 610), 95, .083, size * .087);
        if (Math.random() < .35) grit(random(.018, .091), 1530, .061, size * .25);
      });
    }
    if (t > this.nextClank) {
      this.nextClank = t + random(12, 26);
      this._shot(random(-.8, .8), (grit, ping) => {
        grit(0, 244, .63, .13);
        ping(.01, 138, 135, 1.2, .023);
        ping(.012, 361, 353, .74, .009);
      });
    }
  }

  burst(material) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    // Collapse simultaneous chunk breaks while allowing a short mixed-material volley.
    this.tokens = Math.min(4, this.tokens + (t - this.lastRefill) * 15);
    this.lastRefill = t;
    if (this.tokens < 1 || t - (this.lastBurst.get(material) ?? -1) < .065) return;
    this.tokens--;
    this.lastBurst.set(material, t);
    const p = random(.83, 1.15);
    this._shot(random(-.64, .64), (grit, ping) => {
      switch (material) {
        case 'paper':
        case 'fabric': {
          const paper = material === 'paper';
          for (let i = 0; i < 5; i++) {
            grit(i * random(.017, .036), random(750, 1550) * (paper ? 1.4 : .65),
              paper ? random(.05, .14) : .28, paper ? .26 : .19);
          }
          break;
        }
        case 'glass':
        case 'crystal': {
          const crystal = material === 'crystal';
          grit(0, 1720, .16, .39);
          for (let i = 0; i < 4; i++) {
            const hz = p * (crystal ? 530 : 850) * (1 + i * random(.32, .56));
            ping(i * random(.012, .043), hz, hz * .985, crystal ? .93 : .31, .054 / (1 + i));
          }
          break;
        }
        case 'metal':
          grit(0, 620, .19, .54);
          ping(0, 204 * p, 172 * p, .55, .104);
          ping(.006, 481 * p, 469 * p, .85, .053);
          ping(.018, 815 * p, 798 * p, .38, .028);
          break;
        case 'rubber':
          ping(0, 255 * p, 61, .34, .12, 'triangle');
          grit(.01, 420 * p, .51, .42);
          break;
        case 'stone':
          ping(0, 119 * p, 44, .29, .15);
          for (let i = 0; i < 4; i++) grit(i * random(.029, .063), random(190, 680), .2, .44);
          break;
        default: // wood
          grit(0, 540 * p, .172, .62);
          ping(0, 278 * p, 103, .145, .12, 'triangle');
          grit(.018, 1440 * p, .09, .33);
          grit(random(.035, .09), 870 * p, .12, .28);
      }
    });
  }

  cue(name) {
    this._shot(0, (grit, ping) => {
      switch (name) {
        case 'start':
          grit(0, 310, .66, .57);
          ping(.01, 162, 54, .52, .15);
          break;
        case 'success':
          grit(0, 1360, .46, .135);
          ping(0, 492, 525, .65, .075);
          ping(.008, 1284, 1296, .44, .021);
          break;
        case 'unlock':
          grit(0, 840, .12, .36);
          grit(.068, 490, .26, .41);
          ping(.068, 338, 316, .54, .095);
          ping(.072, 809, 804, .34, .039);
          break;
        case 'error':
          ping(0, 181, 95, .29, .128, 'triangle');
          grit(.005, 330, .19, .23);
          break;
        default: // click
          grit(0, 1120, .066, .29);
          ping(0, 410, 238, .073, .077);
      }
    });
  }
}
