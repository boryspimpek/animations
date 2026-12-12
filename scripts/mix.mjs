// Sound for a spoken music video from one finished recording (voice + laughs, exported by the user) →
// public/assets/<song>/<song>.mp3 (copied as it is), film length (duration in dane/timings.json) = its length.
// Two checks before that:
//  – the voice: found inside the recording and compared with the voice-only file the word timings were made from;
//    if the export starts a little early or late, words, mouth, moments and camera would all be off;
//  – the laughs: compared with the previous recording (dane/mix.json keeps its loudness envelope) – it tells where the
//    recording sounds different, i.e. where the 😂 crowd markers may need moving (they are set by ear, never touched here).
//
//   npm run mix -- --song roast-2                                → the files remembered in dane/mix.json
//   npm run mix -- --song roast-2 --recording "piosenki/roast 2/nagranie.mp3" --voice "piosenki/roast 2/text.mp3"
//   npm run mix -- --song roast-2 --check                        → report only, write nothing
//   --force – copy even when the recording did not change; --threshold 0.04 – a voice shift below this is ignored (s)
//
// Voice shifted → a question: [a] align – the start of the recording is trimmed / padded with silence so the voice
// lands where its word timings are (the file gets re-encoded), [k] keep the file as it is.
// Without a terminal: --voice-shift align|keep.
import { spawn, execSync, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import { copyFile, mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline';

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  if (i === -1) return null;
  const v = args[i + 1];
  if (v === undefined || v.startsWith('--')) {
    args.splice(i, 1);
    return true;
  }
  args.splice(i, 2);
  return v;
};

const song = flag('--song');
const recordingArg = flag('--recording');
const voiceArg = flag('--voice');
let answer = flag('--voice-shift');
const check = !!flag('--check');
const force = !!flag('--force');
const threshold = Number(flag('--threshold') ?? 0.04);
if (!song || song === true || args.length) {
  console.error(args.length ? `Unknown arguments: ${args.join(' ')}` : 'Usage: npm run mix -- --song <song> [--check]');
  process.exit(1);
}
if (answer && !['align', 'keep'].includes(answer)) {
  console.error('--voice-shift takes align | keep');
  process.exit(1);
}

const SR = 8000; // decoding rate for the comparisons – loudness and speech shape only
const RATE = 100; // envelope frames per second
const MAX_SHIFT = 5; // s – the furthest a shift is looked for
const relPath = (p) => path.relative(process.cwd(), path.resolve(p)).split(path.sep).join('/');
const way = (v) => `${Math.abs(v).toFixed(3)} s ${v > 0 ? 'late' : 'early'}`;
const round3 = (v) => Math.round(v * 1000) / 1000;

const dataDir = `src/teledyski/${song}/dane`;
const timingsFile = `${dataDir}/timings.json`;
if (!existsSync(timingsFile)) {
  console.error(`No ${timingsFile} – is “${song}” the right song?`);
  process.exit(1);
}
const mixFile = `${dataDir}/mix.json`;
let prev = existsSync(mixFile) ? JSON.parse(await readFile(mixFile, 'utf8')) : null;
if (prev && !prev.recording) prev = null; // the old two-file format: nothing to compare with
const output = prev?.output ?? `public/assets/${song}/${song}.mp3`;

const pick = (arg, remembered, what) => {
  const f = arg && arg !== true ? relPath(arg) : remembered;
  if (!f) {
    console.error(`No ${what}: the first run needs --recording and --voice.`);
    process.exit(1);
  }
  if (!existsSync(f)) {
    console.error(`${f} does not exist.`);
    process.exit(1);
  }
  return f;
};
const recording = pick(recordingArg, prev?.recording?.file, 'recording');
const voice = pick(voiceArg, prev?.voice?.file, 'voice-only file');
const sha1 = async (f) => createHash('sha1').update(await readFile(f)).digest('hex');
const recSha = await sha1(recording);
const voiceSha = await sha1(voice);

if (!force && prev && prev.recording.file === recording && prev.recording.sha1 === recSha && prev.voice.sha1 === voiceSha) {
  console.log(`The recording did not change since ${new Date(prev.mixed).toLocaleString('en-GB')} – nothing to do (--force copies anyway).`);
  process.exit(0);
}

// ---------------------------------------------------------------- ffmpeg
function findFfmpeg() {
  try {
    execSync('ffmpeg -version', { stdio: 'ignore' });
    return 'ffmpeg';
  } catch {}
  const base = path.join(process.env.LOCALAPPDATA ?? '', 'Microsoft/WinGet/Packages');
  if (existsSync(base))
    for (const pkg of readdirSync(base).filter((d) => d.startsWith('Gyan.FFmpeg')))
      for (const sub of readdirSync(path.join(base, pkg))) {
        const exe = path.join(base, pkg, sub, 'bin/ffmpeg.exe');
        if (existsSync(exe)) return exe;
      }
  console.error('ffmpeg not found (winget install Gyan.FFmpeg).');
  process.exit(1);
}
const FFMPEG = findFfmpeg();
const FFPROBE = FFMPEG === 'ffmpeg' ? 'ffprobe' : FFMPEG.replace(/ffmpeg\.exe$/, 'ffprobe.exe');

function run(argv) {
  return new Promise((resolve, reject) => {
    const p = spawn(FFMPEG, argv);
    const out = [];
    let err = '';
    p.stdout.on('data', (c) => out.push(c));
    p.stderr.on('data', (c) => (err += c));
    p.on('error', reject);
    p.on('close', (code) => (code ? reject(new Error(err.trim() || `ffmpeg exited with ${code}`)) : resolve({ out: Buffer.concat(out), err })));
  });
}
async function decode(file) {
  const { out } = await run(['-v', 'error', '-i', file, '-ac', '1', '-ar', String(SR), '-f', 'f32le', 'pipe:1']);
  return new Float32Array(out.buffer.slice(out.byteOffset, out.byteOffset + (out.length & ~3)));
}
const probeLength = (f) => Number(execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim());

// ---------------------------------------------------------------- envelopes and matching
/** dB per 10 ms frame */
function envelope(s) {
  const hop = SR / RATE;
  const e = new Float32Array(Math.floor(s.length / hop));
  for (let f = 0; f < e.length; f++) {
    let sum = 0;
    for (let i = f * hop, end = i + hop; i < end; i++) sum += s[i] * s[i];
    e[f] = Math.max(-100, 10 * Math.log10(sum / hop + 1e-12));
  }
  return e;
}
const packEnvelope = (e) => Buffer.from(Int8Array.from(e, (v) => Math.round(Math.min(0, Math.max(-100, v)))).buffer).toString('base64');
function unpackEnvelope(b64) {
  const b = Buffer.from(b64, 'base64');
  return Float32Array.from(new Int8Array(b.buffer, b.byteOffset, b.length));
}
const peakOf = (e) => e.reduce((m, v) => Math.max(m, v), -100);

/** normalised correlation of a[i] with b[i + L] over their overlap (i in [from, to)) */
function correlate(a, b, L, from = 0, to = a.length) {
  const i0 = Math.max(from, -L);
  const i1 = Math.min(to, b.length - L);
  const n = i1 - i0;
  if (n < 16) return -1;
  let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
  for (let i = i0; i < i1; i++) {
    const x = a[i];
    const y = b[i + L];
    sa += x;
    sb += y;
    saa += x * x;
    sbb += y * y;
    sab += x * y;
  }
  const va = saa - (sa * sa) / n;
  const vb = sbb - (sb * sb) / n;
  return va > 0 && vb > 0 ? (sab - (sa * sb) / n) / Math.sqrt(va * vb) : -1;
}
/** best lag of b against a in [lo, hi] steps, with a parabola through the peak for a fraction of a step */
function bestLag(a, b, lo, hi, from, to) {
  let best = lo;
  let rb = -2;
  const r = new Map();
  for (let L = lo; L <= hi; L++) {
    const v = correlate(a, b, L, from, to);
    r.set(L, v);
    if (v > rb) [best, rb] = [L, v];
  }
  const y0 = r.get(best - 1) ?? rb;
  const y2 = r.get(best + 1) ?? rb;
  const den = y0 - 2 * rb + y2;
  return { lag: best + (den < 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (y0 - y2)) / den)) : 0), match: rb };
}

/** envelope shape for matching: quiet parts flattened, minus a 1 s running mean */
function feature(e) {
  const floor = Math.max(-100, peakOf(e) - 50);
  const x = Float64Array.from(e, (v) => Math.max(v, floor));
  const c = new Float64Array(x.length + 1);
  for (let i = 0; i < x.length; i++) c[i + 1] = c[i] + x[i];
  const W = RATE >> 1;
  return x.map((v, i) => {
    const a = Math.max(0, i - W);
    const b = Math.min(x.length, i + W + 1);
    return v - (c[b] - c[a]) / (b - a);
  });
}

/** stretches (in old-recording seconds) where the new recording sounds different; new[i + L] lines up with old[i] */
function differences(oldEnv, newEnv, L) {
  const floor = Math.max(peakOf(oldEnv), peakOf(newEnv)) - 50;
  const i0 = Math.max(0, -L);
  const i1 = Math.min(oldEnv.length, newEnv.length - L);
  const both = [];
  for (let i = i0; i < i1; i++) if (oldEnv[i] > floor + 10 && newEnv[i + L] > floor + 10) both.push(newEnv[i + L] - oldEnv[i]);
  both.sort((x, y) => x - y);
  const gain = both.length ? both[both.length >> 1] : 0;
  const d = new Float64Array(Math.max(0, i1 - i0));
  for (let i = i0; i < i1; i++) d[i - i0] = Math.abs(Math.max(newEnv[i + L] - gain, floor) - Math.max(oldEnv[i], floor));
  const W = RATE >> 2; // ±0.25 s
  const c = new Float64Array(d.length + 1);
  for (let i = 0; i < d.length; i++) c[i + 1] = c[i] + d[i];
  const spans = [];
  let open = -1;
  for (let i = 0; i <= d.length; i++) {
    const a = Math.max(0, i - W);
    const b = Math.min(d.length, i + W + 1);
    const on = i < d.length && (c[b] - c[a]) / (b - a) > 6; // dB
    if (on && open < 0) open = i;
    if (!on && open >= 0) {
      const last = spans[spans.length - 1];
      const t0 = (open + i0) / RATE;
      const t1 = (i + i0) / RATE;
      if (last && t0 - last[1] < 0.5) last[1] = t1;
      else spans.push([t0, t1]);
      open = -1;
    }
  }
  return spans.filter(([t0, t1]) => t1 - t0 >= 0.3);
}

// ---------------------------------------------------------------- 1. where the voice sits in the recording
console.log(`Sound for ${song}:`);
const rec = await decode(recording);
const voc = await decode(voice);
const recLength = probeLength(recording);
const recEnv = envelope(rec);
console.log(`  recording  ${recording}  ${recLength.toFixed(3)} s`);
// coarse: envelope shapes, ±5 s; fine: the waveform itself over 20 s of speech in the middle, ±25 ms
const coarse = bestLag(feature(envelope(voc)), feature(recEnv), -MAX_SHIFT * RATE, MAX_SHIFT * RATE);
let shift = coarse.lag / RATE;
let sure = coarse.match >= 0.3;
if (sure) {
  const c0 = Math.round(shift * SR);
  const mid = Math.floor(voc.length / 2);
  const fine = bestLag(voc, rec, c0 - 200, c0 + 200, Math.max(0, mid - 10 * SR), Math.min(voc.length, mid + 10 * SR));
  shift = fine.lag / SR;
  sure = fine.match >= 0.3;
}
if (!sure) console.log(`  voice      ${voice} – NOT found in the recording (is it the same take?); not checked`);
else if (Math.abs(shift) < threshold) console.log(`  voice      ${voice}  in place (${(shift * 1000).toFixed(0)} ms)`);
else console.log(`  voice      ${voice}  in the recording it comes ${way(shift)} against its word timings`);
if (prev && prev.voice.sha1 !== voiceSha)
  console.log('  NOTE: the voice-only file changed since the last run – word timings (dane/timings.json), the mouth\n' +
    '        (dane/wokal.json) and the camera / moments on the timeline were made for the old one.');

// ---------------------------------------------------------------- 2. the question
let offset = 0; // s added at the start of the recording (− = trimmed)
if (sure && Math.abs(shift) >= threshold) {
  const choices = [
    ['a', 'align', `align: ${shift > 0 ? `trim ${shift.toFixed(3)} s off the start` : `add ${(-shift).toFixed(3)} s of silence at the start`}, so the voice lands on its word timings (recommended)`],
    ['k', 'keep', `keep the file as it is – words, mouth, moments and camera will be ${way(shift)}`],
  ];
  if (check) {
    console.log('\nA real run would ask:');
    for (const [k, , text] of choices) console.log(`  [${k}] ${text}`);
  } else {
    if (!answer) {
      if (!process.stdin.isTTY) {
        console.error('\nThe voice moved and there is no terminal to ask in – run again with --voice-shift align|keep.');
        process.exit(1);
      }
      console.log('');
      for (const [k, , text] of choices) console.log(`  [${k}] ${text}`);
      const rl = readline.createInterface({ input: process.stdin });
      const lines = rl[Symbol.asyncIterator](); // queues what was typed ahead
      while (!answer) {
        process.stdout.write('Choice [a]: ');
        const { value, done } = await lines.next();
        if (done) {
          console.error('\nNo answer – nothing written.');
          process.exit(1);
        }
        const a = value.trim().toLowerCase() || 'a';
        answer = choices.find((c) => c[0] === a || c[1] === a)?.[1];
      }
      rl.close();
    }
    if (answer === 'align') offset = -shift;
  }
  if (check) offset = -shift; // the report assumes the recommended answer
}

// ---------------------------------------------------------------- 3. what changed against the previous recording
const duration = round3(recLength + offset);
if (prev) {
  const pOld = prev.recording.offset ?? 0;
  // the same film moment: old t + pOld = new t + offset
  const spans = differences(unpackEnvelope(prev.recording.envelope), recEnv, Math.round((pOld - offset) * RATE));
  const dl = duration - prev.duration;
  console.log(`  against the previous recording: ${dl >= 0 ? '+' : '−'}${Math.abs(dl).toFixed(3)} s long`);
  if (spans.length) {
    const list = spans.map(([t0, t1]) => `${(t0 + pOld).toFixed(1)}–${(t1 + pOld).toFixed(1)}`);
    console.log(`  sounds different around ${list.slice(0, 12).join(', ')}${list.length > 12 ? ` … (${list.length} places)` : ''} s of the film`);
    console.log('  – that is where the 😂 crowd markers may need moving');
  } else console.log('  sounds the same as before');
}

if (check) {
  const now = JSON.parse(await readFile(timingsFile, 'utf8')).duration;
  console.log(`\nFilm length would be ${duration.toFixed(3)} s${Math.abs(offset) >= 0.0005 ? ' after aligning' : ''} (now ${now} s). --check: nothing written.`);
  process.exit(0);
}

// ---------------------------------------------------------------- 4. write
await mkdir(path.dirname(output), { recursive: true });
const tmp = `${output}.mixing.mp3`;
if (Math.abs(offset) < 0.0005) await copyFile(recording, tmp);
else {
  const fx = offset > 0 ? `adelay=delays=${Math.round(offset * 1000)}:all=1` : `atrim=start=${(-offset).toFixed(4)},asetpts=PTS-STARTPTS`;
  await run(['-v', 'error', '-y', '-i', recording, '-af', fx, '-c:a', 'libmp3lame', '-b:a', '256k', tmp]);
}
try {
  await rename(tmp, output);
} catch (e) {
  await unlink(tmp).catch(() => {});
  console.error(`Could not replace ${output} (${e.code}) – is something holding it open? Nothing else was changed.`);
  process.exit(1);
}
const peak = (await run(['-hide_banner', '-i', output, '-af', 'volumedetect', '-f', 'null', '-'])).err.match(/max_volume:\s*(-?[\d.]+) dB/)?.[1];
const finalLength = round3(probeLength(output));
console.log(`\n→ ${output}  ${finalLength.toFixed(3)} s, peak ${peak ?? '?'} dB${Math.abs(offset) >= 0.0005 ? ` (start ${offset > 0 ? 'padded' : 'trimmed'} ${Math.abs(offset).toFixed(3)} s)` : ' (copied as it is)'}`);
if (peak != null && Number(peak) > -0.5) console.log('  NOTE: the peak is close to 0 dB – it may crackle; export a little quieter.');

const timingsTxt = await readFile(timingsFile, 'utf8');
const oldDuration = JSON.parse(timingsTxt).duration;
if (oldDuration !== finalLength) {
  const txt = timingsTxt.replace(/("duration"\s*:\s*)-?[\d.]+/, `$1${finalLength}`);
  if (JSON.parse(txt).duration !== finalLength) throw new Error(`could not set duration in ${timingsFile}`);
  await writeFile(timingsFile, txt);
  console.log(`→ ${timingsFile}  film length ${oldDuration} → ${finalLength} s`);
} else console.log(`  film length unchanged (${finalLength} s)`);

const record = {
  output,
  duration: finalLength,
  mixed: new Date().toISOString(),
  recording: { file: recording, sha1: recSha, length: round3(recLength), offset: round3(offset), envelopeRate: RATE, envelope: packEnvelope(recEnv) },
  voice: { file: voice, sha1: voiceSha },
};
await writeFile(mixFile, `${JSON.stringify(record, null, 2)}\n`);
console.log(`→ ${mixFile}  (reference for the next run)`);
console.log('If the page is open in npm run dev, it reloads by itself.');
