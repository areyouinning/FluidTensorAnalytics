#!/usr/bin/env node
/* Record every line Kiddo's Games say, in River (ElevenLabs), into audio/river/.
   The games play them through /fta-voice.js (KG.say in kg-kit.js), which splits a line into
   sentences and looks each up in audio/river/index.json; a sentence with a number in it can be
   pieced together from its parts ("You have" · 4 · "stars!"), so each number is recorded once.

   The lines are listed here, mirroring the games' own templates; each page's how-to-play line is
   read from the page itself (its `say:` or else `how:`), so a reworded page is picked up. After
   recording, every listed line is checked to be playable from the bank. Clips no longer listed
   are deleted.

   The key: ELEVENLABS_API_KEY from the environment, or else a placeholder for a session proxy
   that injects it. ffmpeg: FFMPEG from the environment, or else ffmpeg on the PATH.
     node scripts/gen_river.mjs            record what is missing
     node scripts/gen_river.mjs --dry      count, record nothing
     node scripts/gen_river.mjs --prune    record nothing; drop clips no longer listed
     node scripts/gen_river.mjs --force    re-record everything                                    */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const V = createRequire(import.meta.url)(path.join(ROOT, 'fta-voice.js'));
const OUT = path.join(ROOT, 'audio/river');
const VOICE = process.env.ELEVEN_VOICE || 'SAz9YHcvj6GT2YYXdXww';   // River
const MODEL = process.env.ELEVEN_MODEL || 'eleven_turbo_v2_5';
const KEY = process.env.ELEVENLABS_API_KEY || 'proxy-injected', FFMPEG = process.env.FFMPEG || 'ffmpeg';
const argv = process.argv.slice(2), DRY = argv.includes('--dry'), FORCE = argv.includes('--force'), PRUNE = argv.includes('--prune');

const whole = [];   // lines recorded sentence by sentence
const pieced = [];  // lines with numbers: sentences without digits are recorded whole, the rest from parts
const spoken = {};  // key -> what to send to the voice, where it differs from the line
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// ---------------- the kit: end cards, and each page's how-to-play button ----------------
whole.push('You did it! Level up!', 'You did it!', 'So close! Try again!');
range(1, 10).forEach(n => pieced.push('Level ' + n + '!'));   // a level picked on a card
for (const f of fs.readdirSync(ROOT).filter(f => /^kg-.*\.html$/.test(f))) {
  const html = fs.readFileSync(path.join(ROOT, f), 'utf8'), boot = html.slice(html.lastIndexOf('KG.boot('));
  const m = boot.match(/\bsay: '((?:[^'\\]|\\.)*)'/) || boot.match(/\bhow: '((?:[^'\\]|\\.)*)'/);
  if (m) whole.push(m[1].replace(/\\'/g, "'")); else console.warn('no how-to line in', f);
}

// ---------------- the games' own lines ----------------
// Berry Dash: the last five berries counted down
pieced.push('1 berry left!', ...range(2, 5).map(n => n + ' berries left!'));
// Firefly Maze: steps counted by tens
range(1, 30).forEach(n => pieced.push(n * 10 + ' steps!'));
// Puddle Racers: the countdown, and your place on the last lap
whole.push('You got a zoom! Tap to use it.', 'You got a shield! Tap to use it.', 'You got a slippery puddle! Tap to drop it.', 'You got a rain cloud! Tap to send it.');
whole.push('Go!', ...['first', 'second', 'third', 'fourth'].map(p => 'Last lap! You are in ' + p + ' place!'));
// Party Mountain: turns, the mini-games, hops counted, stars
whole.push('Your turn! Tap the die.', 'Fruit Catch! Move your basket under the fruit.', 'Balloon Pop! Tap the balloons!', 'Quick Draw! Wait for the star, then tap fast!', 'You have 1 star!');
range(2, 3).forEach(n => pieced.push('Round ' + n + '. Tap the die!'));
range(0, 40).forEach(n => pieced.push('You have ' + n + ' stars!'));
// Tower Tumble: the shapes, and a wrong pick
whole.push('Red square!', 'Blue circle!', 'Yellow hexagon!', 'Purple star!', 'Not that one. Look at the card!');
// Sky Hop: power-ups, getting hit, stages and the bonus cloud
whole.push('A sun berry! You got big!', 'Feathers! Press jump again in the air!', 'Rainbow shine! Nothing can stop you!', 'An extra heart!', 'Ouch! You got small.', 'Stage clear!', 'Stage 2!', 'Stage 3!', 'Bonus level! Grab all the stars!');
// Firefly Maze: the updrafts between floors
whole.push('Up we go! Floor 2!', 'Top floor! The jar is up here!', 'Down we go! Floor 1!', 'Down we go! Floor 2!');
// Splash Shot: one line as each way of throwing begins
whole.push('Tap a critter to throw your water balloon!', 'Slingshot time! Pull back, aim, and let go!', 'Bow and arrow! Pull the string back and let go!', 'Darts! Hit the middle for three points!');
// Wishing Fountains: a find tells how many swirls it took; a miss; the lily pads arriving
whole.push('You found it right away!', 'You found it after 1 swirl!', 'Not there! The fountains start over.', 'Lily pads! Count the swirls, then toss!', 'Lily pads! Gus is hiding the count. Count the swirls yourself!');
range(2, 12).forEach(n => pieced.push('You found it after ' + n + ' swirls!'));
// Rocket Rings: Gus the plus and Linus the minus ask; a hit says the answer, a miss says the sum
for (let a = 0; a <= 15; a++) for (let b = 1; b <= 3; b++) {
  if (a + b <= 15) pieced.push('Gus says: ' + a + ' plus ' + b + '!', a + ' plus ' + b + ' is ' + (a + b) + '.');
  if (a - b >= 0) pieced.push('Linus says: ' + a + ' minus ' + b + '!', a + ' minus ' + b + ' is ' + (a - b) + '.');
}
// Party Mountain: Gus's and Linus's pads
pieced.push('Gus says: plus 3!', 'Linus says: minus 1 star!');
// Rocket Rings and Tower Tumble also say bare numbers, which are in the bank below
range(0, 400).forEach(n => { spoken[String(n)] = String(n); });

// ---------------- what to record ----------------
const need = new Map();   // key -> text to say
const add = (k, t) => { if (!need.has(k)) need.set(k, spoken[k] || t); };
for (const line of whole) for (const st of V.sentences(line)) add(V.key(st), st);
for (const line of pieced) for (const st of V.sentences(line)) {
  if (!/\d/.test(st)) add(V.key(st), st); else V.parts(st).forEach(p => add(V.key(p), p));
}
range(0, 400).forEach(n => add(String(n), String(n)));

const file = k => createHash('sha1').update(k).digest('hex').slice(0, 12) + '.mp3';
let index = {}; try { index = JSON.parse(fs.readFileSync(path.join(OUT, 'index.json'), 'utf8')); } catch (e) {}
const todo = [...need].filter(([k]) => FORCE || !index[k] || !fs.existsSync(path.join(OUT, index[k])));
const chars = todo.reduce((a, [, t]) => a + t.length, 0);
console.log(`${need.size} clips in the bank, ${todo.length} to record (${chars} characters)`);
if (DRY) { todo.slice(0, 40).forEach(([, t]) => console.log('  ' + t)); process.exit(0); }
fs.mkdirSync(OUT, { recursive: true });

const run = (cmd, args) => new Promise((ok, no) => execFile(cmd, args, { maxBuffer: 1 << 20 }, (e, out) => e ? no(e) : ok(out)));
const TRIM = 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse';
async function record(k, text) {
  const out = path.join(OUT, file(k)), raw = out + '.raw.mp3';
  const body = JSON.stringify({ text, model_id: MODEL, voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true } });
  for (let a = 0; a < 4; a++) {
    const code = (await run('curl', ['-sS', '-m', '90', '-X', 'POST', `https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_128`,
      '-H', 'xi-api-key: ' + KEY, '-H', 'content-type: application/json', '--data-binary', body, '-o', raw, '-w', '%{http_code}']).catch(() => '000')).trim();
    if (code === '200' && fs.existsSync(raw) && fs.statSync(raw).size > 400) {
      await run(FFMPEG, ['-v', 'error', '-y', '-i', raw, '-af', TRIM, '-ac', '1', '-codec:a', 'libmp3lame', '-b:a', '64k', out]);
      fs.unlinkSync(raw); index[k] = file(k); return;
    }
    const head = fs.existsSync(raw) ? fs.readFileSync(raw, 'utf8').slice(0, 200) : '';
    if (/quota|credits/i.test(head)) throw new Error('out of ElevenLabs characters: ' + head);
    if (code === '401') throw new Error('ElevenLabs refused the key (401): set ELEVENLABS_API_KEY');
    await new Promise(r => setTimeout(r, 3000 * (a + 1)));
  }
  throw new Error('could not record ' + JSON.stringify(text));
}
const saveIndex = () => { const sorted = {}; Object.keys(index).sort().forEach(k => { if (need.has(k)) sorted[k] = index[k]; }); fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(sorted)); };
let done = 0, failed = null; const queue = PRUNE ? [] : todo.slice();
await Promise.all(Array.from({ length: 4 }, async () => {
  while (queue.length && !failed) { const [k, t] = queue.shift(); try { await record(k, t); } catch (e) { failed = e; } if (++done % 50 === 0) { console.log(`  ${done}/${todo.length}`); saveIndex(); } }
}));
saveIndex();
const kept = new Set(Object.values(JSON.parse(fs.readFileSync(path.join(OUT, 'index.json'), 'utf8'))));
let dropped = 0; for (const f of fs.readdirSync(OUT)) if (f.endsWith('.mp3') && !kept.has(f)) { fs.unlinkSync(path.join(OUT, f)); dropped++; }   // clips no longer used
if (dropped) console.log(`dropped ${dropped} clips no longer listed`);
if (failed) { console.error(String(failed)); process.exit(1); }
// every line must now be playable from the bank
const has = k => Object.prototype.hasOwnProperty.call(index, k);
const bad = [...whole, ...pieced].filter(l => !V.plan(l, has));
if (bad.length) { console.error(`${bad.length} lines not yet playable from the bank (they use the device voice), e.g.`, bad.slice(0, 6)); process.exit(PRUNE ? 0 : 1); }
console.log(`recorded ${todo.length}; all ${whole.length + pieced.length} lines play from the bank`);
