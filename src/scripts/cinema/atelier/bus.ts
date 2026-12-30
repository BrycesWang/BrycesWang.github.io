/**
 * 01 Atelier — Offline WebAudio Engine (with resettable 65ms sub-bus)
 * and Multi-Format Offline Playlist Parser (Apple Music XML/TSV, NetEase JSON, CSV, M3U/M3U8).
 */

import type { AtelierVinylTrack, VinylPreset } from '../../../data/atelier';

export interface ParsedPlaylistResult {
  ok: boolean;
  format: string | null;
  tracks: AtelierVinylTrack[];
}

interface RawParsedTrack {
  title: string;
  artist?: string;
  album?: string;
  durationSec?: number | string;
  audioUrl?: string | null;
}

const PRESET_POOL: readonly VinylPreset[] = ['rhodes', 'kyoto', 'lofi', 'waltz'];

function decodeXmlEntities(str: string): string {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)));
}

function parseDurationSec(raw: unknown): number {
  if (raw == null || raw === '') return 180;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw > 10000 ? Math.round(raw / 1000) : Math.max(15, Math.round(raw));
  }
  const s = String(raw).trim();
  if (/^\d+$/.test(s)) {
    const n = Number(s);
    return n > 10000 ? Math.round(n / 1000) : Math.max(15, n);
  }
  const mmss = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (mmss) {
    if (mmss[3] != null) return Number(mmss[1]) * 3600 + Number(mmss[2]) * 60 + Number(mmss[3]);
    return Number(mmss[1]) * 60 + Number(mmss[2]);
  }
  return 180;
}

export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

function normalizeTrack(t: RawParsedTrack, idx: number, sourceFormat: string): AtelierVinylTrack {
  const title = String(t.title || '').trim() || `Untitled Track ${idx + 1}`;
  const artist = String(t.artist || '').trim() || 'Unknown Artist';
  const album = String(t.album || '').trim() || sourceFormat;
  const durationSec = parseDurationSec(t.durationSec);
  return {
    id: `imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    title: { zh: title, en: title },
    artist: { zh: artist, en: artist },
    album: { zh: album, en: album },
    durationSec,
    preset: PRESET_POOL[idx % PRESET_POOL.length],
    sleevePalette: ['#E5D5BE', '#B67A4B', '#2B2018'],
    labelColor: '#B67A4B',
    pattern: 'sun',
    sourceFormat,
    isImported: true,
    audioUrl: t.audioUrl || null,
  };
}

function parseAppleXml(text: string): { format: string; tracks: AtelierVinylTrack[] } | null {
  if (!/<plist[\s>]/i.test(text) && !/<key>Tracks<\/key>/i.test(text)) return null;
  const tracks: RawParsedTrack[] = [];
  const dictRegex = /<dict>([\s\S]*?)<\/dict>/gi;
  let m: RegExpExecArray | null;
  while ((m = dictRegex.exec(text)) !== null) {
    const block = m[1];
    if (!/<key>Name<\/key>/i.test(block)) continue;
    const getVal = (key: string) => {
      const re = new RegExp(
        `<key>${key}<\\/key>\\s*<(?:string|integer)>([\\s\\S]*?)<\\/(?:string|integer)>`,
        'i'
      );
      const hit = block.match(re);
      return hit ? decodeXmlEntities(hit[1].trim()) : '';
    };
    const title = getVal('Name');
    if (!title) continue;
    const artist = getVal('Artist') || getVal('Album Artist') || 'Apple Music';
    const album = getVal('Album') || 'Apple Music Library';
    const totalTime = getVal('Total Time');
    tracks.push({ title, artist, album, durationSec: totalTime ? Number(totalTime) : 195 });
  }
  if (!tracks.length) return null;
  return {
    format: 'Apple Music XML',
    tracks: tracks.map((t, i) => normalizeTrack(t, i, 'Apple Music XML')),
  };
}

function parseNetEaseJson(text: string): { format: string; tracks: AtelierVinylTrack[] } | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return null;
  let data: Record<string, unknown> | unknown[];
  try {
    data = JSON.parse(trimmed) as Record<string, unknown> | unknown[];
  } catch {
    return null;
  }

  let list: unknown[] | null = null;
  if (Array.isArray(data)) {
    list = data;
  } else if (data && typeof data === 'object') {
    const playlist = data.playlist as Record<string, unknown> | undefined;
    const result = data.result as Record<string, unknown> | undefined;
    if (playlist && Array.isArray(playlist.tracks)) list = playlist.tracks;
    else if (result && Array.isArray(result.tracks)) list = result.tracks;
    else if (Array.isArray(data.tracks)) list = data.tracks;
    else if (Array.isArray(data.songs)) list = data.songs;
  }
  if (!list || !list.length) return null;

  const tracks: RawParsedTrack[] = [];
  for (const rawItem of list) {
    if (!rawItem || typeof rawItem !== 'object') continue;
    const item = rawItem as Record<string, unknown>;
    const title = String(item.name || item.title || item.songName || item.track || '').trim();
    if (!title) continue;
    let artist = '';
    if (Array.isArray(item.ar)) {
      artist = item.ar
        .map((a) => (a && typeof a === 'object' ? String((a as Record<string, unknown>).name || '') : ''))
        .filter(Boolean)
        .join(' / ');
    } else if (Array.isArray(item.artists)) {
      artist = item.artists
        .map((a) =>
          typeof a === 'string'
            ? a
            : a && typeof a === 'object'
              ? String((a as Record<string, unknown>).name || '')
              : ''
        )
        .filter(Boolean)
        .join(' / ');
    } else {
      artist = String(item.artist || item.singer || item.author || 'NetEase Cloud');
    }
    const alObj = item.al as Record<string, unknown> | undefined;
    const albumObj = item.album as Record<string, unknown> | string | undefined;
    const album =
      (alObj && typeof alObj.name === 'string' && alObj.name) ||
      (typeof albumObj === 'string'
        ? albumObj
        : albumObj && typeof albumObj.name === 'string'
          ? albumObj.name
          : '') ||
      'NetEase Playlist';
    const durationSec = (item.dt ?? item.duration ?? item.durationSec ?? item.time ?? 200) as
      | number
      | string;
    tracks.push({ title, artist, album, durationSec });
  }
  if (!tracks.length) return null;
  return {
    format: 'NetEase JSON',
    tracks: tracks.map((t, i) => normalizeTrack(t, i, 'NetEase JSON')),
  };
}

function parseM3U(text: string): { format: string; tracks: AtelierVinylTrack[] } | null {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const hasExt = lines.some((l) => l.startsWith('#EXTM3U') || l.startsWith('#EXTINF:'));
  if (!hasExt) return null;
  const tracks: RawParsedTrack[] = [];
  for (const line of lines) {
    if (!line.startsWith('#EXTINF:')) continue;
    const rest = line.slice(8);
    const comma = rest.indexOf(',');
    const dur = comma >= 0 ? Number(rest.slice(0, comma).split(/\s+/)[0]) : 180;
    const label = comma >= 0 ? rest.slice(comma + 1).trim() : rest.trim();
    let artist = 'M3U Playlist';
    let title = label;
    const dash = label.indexOf(' - ');
    if (dash > 0) {
      artist = label.slice(0, dash).trim();
      title = label.slice(dash + 3).trim();
    }
    tracks.push({
      title,
      artist,
      album: 'M3U8 Queue',
      durationSec: Number.isFinite(dur) && dur > 0 ? dur : 185,
    });
  }
  if (!tracks.length) return null;
  return {
    format: 'M3U / M3U8',
    tracks: tracks.map((t, i) => normalizeTrack(t, i, 'M3U / M3U8')),
  };
}

function splitDelimitedRow(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === sep && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function parseDelimited(text: string): { format: string; tracks: AtelierVinylTrack[] } | null {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return null;
  const isTsv = lines[0].includes('\t');
  const sep = isTsv ? '\t' : ',';
  if (!lines[0].includes(sep)) return null;

  const headers = splitDelimitedRow(lines[0], sep).map((h) => h.toLowerCase());
  const findCol = (patterns: string[]) => headers.findIndex((h) => patterns.some((p) => h.includes(p)));

  let titleCol = findCol(['title', 'name', 'track', 'song', '歌名', '曲名', '名称']);
  let artistCol = findCol(['artist', 'singer', 'author', 'performer', '歌手', '艺人']);
  let albumCol = findCol(['album', 'record', '专辑', '唱片']);
  let durCol = findCol(['time', 'duration', 'length', '时长']);

  let startRow = 1;
  if (titleCol === -1) {
    titleCol = 0;
    artistCol = headers.length > 1 ? 1 : -1;
    albumCol = headers.length > 2 ? 2 : -1;
    durCol = headers.length > 3 ? 3 : -1;
    startRow = 0;
  }

  const tracks: RawParsedTrack[] = [];
  for (let i = startRow; i < lines.length; i++) {
    const cols = splitDelimitedRow(lines[i], sep);
    const title = cols[titleCol];
    if (!title) continue;
    tracks.push({
      title,
      artist: artistCol >= 0 ? cols[artistCol] : 'Imported Artist',
      album: albumCol >= 0 ? cols[albumCol] : isTsv ? 'Apple Music TXT' : 'CSV Playlist',
      durationSec: durCol >= 0 ? cols[durCol] : 185,
    });
  }
  if (!tracks.length) return null;
  const fmt = isTsv ? 'Apple Music TSV' : 'CSV';
  return {
    format: fmt,
    tracks: tracks.map((t, i) => normalizeTrack(t, i, fmt)),
  };
}

export function parsePlaylistText(rawText: string): ParsedPlaylistResult {
  const text = String(rawText || '')
    .replace(/^\uFEFF/, '')
    .trim();
  if (!text) return { ok: false, format: null, tracks: [] };

  const parsers = [parseAppleXml, parseNetEaseJson, parseM3U, parseDelimited];
  for (const fn of parsers) {
    const res = fn(text);
    if (res && res.tracks.length) {
      return { ok: true, format: res.format, tracks: res.tracks };
    }
  }
  return { ok: false, format: null, tracks: [] };
}

export const PLAYLIST_SAMPLES: Record<'appleXml' | 'neteaseJson' | 'csv' | 'm3u', string> = {
  appleXml: `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0">
<dict>
  <key>Tracks</key>
  <dict>
    <key>101</key>
    <dict>
      <key>Name</key><string>Merry Christmas Mr. Lawrence</string>
      <key>Artist</key><string>Ryuichi Sakamoto</string>
      <key>Album</key><string>Playing the Piano</string>
      <key>Total Time</key><integer>274000</integer>
    </dict>
    <key>102</key>
    <dict>
      <key>Name</key><string>Autumn Leaves</string>
      <key>Artist</key><string>Bill Evans Trio</string>
      <key>Album</key><string>Portrait in Jazz</string>
      <key>Total Time</key><integer>357000</integer>
    </dict>
    <key>103</key>
    <dict>
      <key>Name</key><string>In a Sentimental Mood</string>
      <key>Artist</key><string>Duke Ellington &amp; John Coltrane</string>
      <key>Album</key><string>Impulse! Sessions</string>
      <key>Total Time</key><integer>256000</integer>
    </dict>
  </dict>
</dict>
</plist>`,
  neteaseJson: JSON.stringify(
    {
      playlist: {
        name: '深夜书房黑胶精选',
        tracks: [
          { name: 'Summer', ar: [{ name: 'Joe Hisaishi' }], al: { name: 'Kikujiro OST' }, dt: 386000 },
          { name: 'Aruarian Dance', ar: [{ name: 'Nujabes' }], al: { name: 'Samurai Champloo' }, dt: 250000 },
          {
            name: 'Yumeji’s Theme',
            ar: [{ name: 'Shigeru Umebayashi' }],
            al: { name: 'In the Mood for Love' },
            dt: 162000,
          },
        ],
      },
    },
    null,
    2
  ),
  csv: `Title,Artist,Album,Duration
Blue in Green,Miles Davis,Kind of Blue,5:27
Comptine d'un autre été,Yann Tiersen,Amélie,2:21
Nardis,Bill Evans,Explorations,5:49`,
  m3u: `#EXTM3U
#EXTINF:246,Chet Baker - Almost Blue
/music/chet_baker_almost_blue.flac
#EXTINF:214,Nujabes - Feather
/music/nujabes_feather.mp3
#EXTINF:268,Ryuichi Sakamoto - Aqua
/music/sakamoto_aqua.wav`,
};

export const AtelierPlaylistParser = {
  parsePlaylistText,
  formatDuration,
  SAMPLES: PLAYLIST_SAMPLES,
};

interface SongSpec {
  stepMs: number;
  chords: number[][];
  melody: number[];
}

const VINYL_SONGS: Record<VinylPreset, SongSpec> = {
  rhodes: {
    stepMs: 760,
    chords: [
      [174.61, 261.63, 329.63, 392.0, 440.0],
      [164.81, 246.94, 293.66, 392.0, 493.88],
      [146.83, 220.0, 261.63, 329.63, 392.0],
      [130.81, 196.0, 246.94, 293.66, 329.63],
    ],
    melody: [523.25, 0, 659.25, 587.33, 493.88, 0, 440.0, 392.0],
  },
  kyoto: {
    stepMs: 820,
    chords: [
      [146.83, 220.0, 293.66, 329.63],
      [164.81, 246.94, 329.63, 392.0],
      [196.0, 293.66, 392.0, 440.0],
      [146.83, 220.0, 293.66, 440.0],
    ],
    melody: [587.33, 659.25, 0, 783.99, 659.25, 587.33, 440.0, 0],
  },
  lofi: {
    stepMs: 680,
    chords: [
      [130.81, 196.0, 233.08, 293.66, 349.23],
      [116.54, 174.61, 220.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 329.63, 392.0],
      [155.56, 233.08, 293.66, 349.23, 392.0],
    ],
    melody: [466.16, 523.25, 0, 587.33, 523.25, 0, 392.0, 440.0],
  },
  waltz: {
    stepMs: 740,
    chords: [
      [110.0, 220.0, 261.63, 329.63, 392.0],
      [146.83, 220.0, 261.63, 349.23, 440.0],
      [164.81, 246.94, 293.66, 392.0, 493.88],
      [130.81, 196.0, 246.94, 329.63, 392.0],
    ],
    melody: [659.25, 587.33, 523.25, 0, 493.88, 523.25, 440.0, 0],
  },
};

export class AtelierAudioEngine {
  ctx: AudioContext | null = null;
  masterGain: GainNode | null = null;
  atBus: GainNode | null = null;
  muted = false;
  unlocked = false;

  vinylPlaying = false;
  vinylTimer: ReturnType<typeof setInterval> | null = null;
  vinylStep = 0;
  vinylPreset: VinylPreset = 'rhodes';
  vinylCrackleEnabled = true;
  crackleNode: AudioBufferSourceNode | null = null;
  crackleGain: GainNode | null = null;
  localAudioEl: HTMLAudioElement | null = null;
  atMediaError: (() => void) | null = null;

  projectorActive = false;
  projectorMuted = false;
  projectorTimer: ReturnType<typeof setInterval> | null = null;
  projectorHumOsc: OscillatorNode | null = null;
  projectorHumGain: GainNode | null = null;

  noiseBuffer: AudioBuffer | null = null;

  ensureContext(): AudioContext | null {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    try {
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.85;
      this.masterGain.connect(this.ctx.destination);
      this.unlocked = true;
      this._buildNoiseBuffer();
    } catch {
      return null;
    }
    return this.ctx;
  }

  /**
   * Resettable audio sub-bus routed into `masterGain`.
   * Allows clean 65ms chapter-leave / modal-close silence without cutting tail glitches.
   */
  atOutput(): GainNode {
    if (!this.atBus && this.ctx && this.masterGain) {
      this.atBus = this.ctx.createGain();
      this.atBus.connect(this.masterGain);
    }
    return this.atBus || this.masterGain!;
  }

  atQuiet(): void {
    if (!this.atBus || !this.ctx) return;
    const old = this.atBus;
    const now = this.ctx.currentTime;
    this.atBus = null;
    old.gain.setTargetAtTime(0, now, 0.008);
    window.setTimeout(() => {
      try {
        old.disconnect();
      } catch {
        // Ignore already disconnected node
      }
    }, 65);
  }

  unlock(): void {
    this.ensureContext();
  }

  setMuted(muted: boolean): void {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.04);
    }
    if (this.localAudioEl) {
      this.localAudioEl.muted = this.muted;
    }
  }

  private _buildNoiseBuffer(): void {
    if (!this.ctx) return;
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * 2.5);
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }
    this.noiseBuffer = buf;
  }

  playPageTurn(direction = 1): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || this.muted) return;
    const now = ctx.currentTime;

    const lift = ctx.createBufferSource();
    lift.buffer = this.noiseBuffer;
    const liftFilter = ctx.createBiquadFilter();
    liftFilter.type = 'highpass';
    liftFilter.frequency.setValueAtTime(direction > 0 ? 2400 : 2100, now);
    const liftGain = ctx.createGain();
    liftGain.gain.setValueAtTime(0.0001, now);
    liftGain.gain.linearRampToValueAtTime(0.14, now + 0.014);
    liftGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    lift.connect(liftFilter).connect(liftGain).connect(this.atOutput());
    lift.start(now, Math.random() * 1.2, 0.08);

    const sweep = ctx.createBufferSource();
    sweep.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.65;
    bp.frequency.setValueAtTime(direction > 0 ? 850 : 1200, now + 0.025);
    bp.frequency.exponentialRampToValueAtTime(direction > 0 ? 2550 : 1950, now + 0.13);
    bp.frequency.exponentialRampToValueAtTime(680, now + 0.3);

    const sweepGain = ctx.createGain();
    sweepGain.gain.setValueAtTime(0.0001, now + 0.02);
    sweepGain.gain.linearRampToValueAtTime(0.24, now + 0.095);
    sweepGain.gain.linearRampToValueAtTime(0.15, now + 0.19);
    sweepGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

    sweep.connect(bp).connect(sweepGain).connect(this.atOutput());
    sweep.start(now + 0.02, Math.random() * 1.1, 0.34);

    const settleOsc = ctx.createOscillator();
    settleOsc.type = 'triangle';
    settleOsc.frequency.setValueAtTime(165, now + 0.23);
    settleOsc.frequency.exponentialRampToValueAtTime(72, now + 0.3);
    const settleGain = ctx.createGain();
    settleGain.gain.setValueAtTime(0.0001, now + 0.22);
    settleGain.gain.linearRampToValueAtTime(0.065, now + 0.24);
    settleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.31);
    settleOsc.connect(settleGain).connect(this.atOutput());
    settleOsc.start(now + 0.22);
    settleOsc.stop(now + 0.32);
  }

  playStylusDrop(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || this.muted) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(lp).connect(g).connect(this.atOutput());
    src.start(now, 0.2, 0.1);
  }

  private _startCrackle(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.vinylCrackleEnabled) return;
    this._stopCrackle();
    const sr = ctx.sampleRate;
    const len = sr * 3;
    const buf = ctx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      let v = (Math.random() * 2 - 1) * 0.012;
      if (Math.random() < 0.00065) {
        v += (Math.random() * 2 - 1) * (0.28 + Math.random() * 0.35);
      }
      ch[i] = v;
    }
    const node = ctx.createBufferSource();
    node.buffer = buf;
    node.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 3200;
    hp.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.value = 0.24;
    node.connect(hp).connect(g).connect(this.atOutput());
    node.start();
    this.crackleNode = node;
    this.crackleGain = g;
  }

  private _stopCrackle(): void {
    if (this.crackleNode) {
      try {
        this.crackleNode.stop();
      } catch {
        // Ignore already stopped
      }
      this.crackleNode.disconnect();
      this.crackleNode = null;
    }
  }

  setVinylCrackle(enabled: boolean): void {
    this.vinylCrackleEnabled = Boolean(enabled);
    if (this.vinylPlaying) {
      if (this.vinylCrackleEnabled) this._startCrackle();
      else this._stopCrackle();
    }
  }

  setVinylAmbientCrackle(active: boolean): void {
    if (active) {
      this.vinylCrackleEnabled = true;
      this.vinylPlaying = true;
      this._startCrackle();
    } else {
      this.vinylPlaying = false;
      this._stopCrackle();
    }
  }

  private _playWarmNote(
    freq: number,
    startTime: number,
    duration: number,
    vol = 0.08,
    wave: OscillatorType = 'sine',
    detune = 0
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, startTime);
    osc.detune.setValueAtTime(detune, startTime);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, startTime);
    osc2.detune.setValueAtTime(-detune * 0.6, startTime);

    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(Math.min(2600, freq * 5.2), startTime);
    filt.frequency.exponentialRampToValueAtTime(Math.max(360, freq * 1.9), startTime + duration);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(vol * 0.55, startTime + duration * 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.22;

    osc.connect(filt);
    osc2.connect(g2).connect(filt);
    filt.connect(gain).connect(this.atOutput());

    osc.start(startTime);
    osc2.start(startTime);
    osc.stop(startTime + duration + 0.04);
    osc2.stop(startTime + duration + 0.04);
  }

  private _playBrushTick(startTime: number, vol = 0.035): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3400;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(vol, startTime + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.07);
    src.connect(hp).connect(g).connect(this.atOutput());
    src.start(startTime, Math.random() * 1.2, 0.08);
  }

  startVinylPlayback(track: AtelierVinylTrack | undefined, offset = 0): void {
    const ctx = this.ensureContext();
    this.stopVinylPlayback();
    this.vinylPlaying = true;
    this.vinylPreset = (track && track.preset) || 'rhodes';
    this.vinylStep = 0;

    // Never fabricate playback for imported metadata-only playlist entries
    if (track?.isImported && !(track.isLocalAudio && track.audioUrl?.startsWith('blob:'))) {
      this.vinylPlaying = false;
      return;
    }

    if (this.vinylCrackleEnabled && ctx) this._startCrackle();

    if (track && track.audioUrl) {
      const audio = new Audio(track.audioUrl);
      audio.loop = true;
      audio.muted = this.muted;
      audio.volume = 0.85;
      audio.addEventListener(
        'loadedmetadata',
        () => {
          if (offset && Number.isFinite(audio.duration)) {
            audio.currentTime = Math.min(offset, audio.duration);
          }
        },
        { once: true }
      );
      audio.play().catch(() => {
        if (this.localAudioEl === audio) this.atMediaError?.();
      });
      this.localAudioEl = audio;
      return;
    }

    if (!ctx) return;

    const song = VINYL_SONGS[this.vinylPreset] || VINYL_SONGS.rhodes;
    this.vinylStep = Math.round((offset * 1000) / song.stepMs);

    const tick = () => {
      if (!this.vinylPlaying || !this.ctx) return;
      const now = this.ctx.currentTime + 0.02;
      const step = this.vinylStep++;
      if (step % 2 === 0) {
        const chord = song.chords[Math.floor(step / 2) % song.chords.length];
        chord.forEach((f, idx) => {
          const detune =
            this.vinylPreset === 'lofi'
              ? idx % 2 === 0
                ? -7
                : 6
              : idx % 2 === 0
                ? -2
                : 2;
          this._playWarmNote(
            f,
            now + idx * 0.022,
            (song.stepMs / 1000) * 2.1,
            idx === 0 ? 0.08 : 0.042,
            idx === 0 ? 'sine' : 'triangle',
            detune
          );
        });
      }
      const mel = song.melody[step % song.melody.length];
      if (mel > 0) {
        this._playWarmNote(mel, now + 0.04, (song.stepMs / 1000) * 1.25, 0.045, 'sine', 3);
      }
      if (step % 2 === 1) {
        this._playBrushTick(now, 0.026);
      }
    };

    tick();
    this.vinylTimer = setInterval(tick, song.stepMs);
  }

  stopVinylPlayback(): void {
    this.vinylPlaying = false;
    if (this.vinylTimer) {
      clearInterval(this.vinylTimer);
      this.vinylTimer = null;
    }
    this._stopCrackle();
    if (this.localAudioEl) {
      this.localAudioEl.pause();
      this.localAudioEl.currentTime = 0;
      this.localAudioEl = null;
    }
  }

  playReelLoad(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    [0, 0.18, 0.39].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(i === 2 ? 520 : 880 - i * 180, now + offset);
      osc.frequency.exponentialRampToValueAtTime(140, now + offset + 0.045);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.095, now + offset + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.055);
      osc.connect(g).connect(this.atOutput());
      osc.start(now + offset);
      osc.stop(now + offset + 0.06);
    });
  }

  setProjectorRunning(active: boolean): void {
    this.projectorActive = Boolean(active);
    if (!this.projectorActive || this.projectorMuted) {
      this._stopProjectorLoop();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    this._stopProjectorLoop();

    const hum = ctx.createOscillator();
    hum.type = 'sine';
    hum.frequency.value = 96;
    const hg = ctx.createGain();
    hg.gain.value = 0.016;
    hum.connect(hg).connect(this.atOutput());
    hum.start();
    this.projectorHumOsc = hum;
    this.projectorHumGain = hg;

    this.projectorTimer = setInterval(() => {
      if (!this.projectorActive || this.projectorMuted || this.muted || !this.ctx || !this.noiseBuffer) {
        return;
      }
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1150 + Math.random() * 240;
      bp.Q.value = 3.2;
      const g = this.ctx.createGain();
      const amp = 0.042 + Math.random() * 0.016;
      g.gain.setValueAtTime(amp, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.018);
      src.connect(bp).connect(g).connect(this.atOutput());
      src.start(now, Math.random() * 1.4, 0.022);
    }, 56);
  }

  setProjectorMuted(muted: boolean): void {
    this.projectorMuted = Boolean(muted);
    if (this.projectorActive) {
      this.setProjectorRunning(!this.projectorMuted);
      this.projectorActive = true;
    }
  }

  private _stopProjectorLoop(): void {
    if (this.projectorTimer) {
      clearInterval(this.projectorTimer);
      this.projectorTimer = null;
    }
    if (this.projectorHumOsc) {
      try {
        this.projectorHumOsc.stop();
      } catch {
        // Ignore already stopped
      }
      this.projectorHumOsc.disconnect();
      this.projectorHumOsc = null;
    }
  }

  playUiTick(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.028);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.032, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
    osc.connect(g).connect(this.atOutput());
    osc.start(now);
    osc.stop(now + 0.035);
  }

  playSoftStep(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(118 + Math.random() * 16, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.045);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.028, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    osc.connect(g).connect(this.atOutput());
    osc.start(now);
    osc.stop(now + 0.055);
  }
}
