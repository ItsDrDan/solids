#!/usr/bin/env node
/* Cell Block Party! answer check.
   Usage: ~/.local/node/bin/node tools/check.js [questionsPerMode]
   Loads the CORE block of index.html (data + question makers) in Node and checks every generated question:
     · structure: answer among the options, no duplicate options, a why-not for every wrong option, a hint, a why,
       a known OpenStax section and video, a displayed answer that passes the sig-fig rule, traps that differ from the key
     · chemistry, re-derived here with independent code that reads the numbers out of the prompt text:
       cell geometry (a ↔ r), densities, molar mass → metal, atoms per cell, unit-cell mass, ionic edge lengths and
       densities, hole counts and formulas, radius-ratio holes, Bragg angles/spacings/wavelengths, atoms counted
       from the 3-D cell positions, formulas from the drawn unit cells, types of solids from formulas.
   Exit code 1 on any failure. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const core = html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/'));
const settings = html.slice(html.indexOf('const READ='), html.indexOf('/*CORE-START*/'));
const N = +process.argv[2] || 1500;

const sandbox = { console, Math, Number, String, Object, Array, Set, Map, JSON, isNaN, window: {} };
const cpPath = path.join(ROOT, '..', 'games', 'brand', 'chemparse.v2.js');
if (!fs.existsSync(cpPath)) { console.error('chemparse.v2.js not found next to this repo (../games/brand)'); process.exit(1); }
vm.runInNewContext(fs.readFileSync(cpPath, 'utf8'), sandbox);
const CP = sandbox.window.ChemParse || sandbox.ChemParse;
sandbox.fmt = (x, s = 3) => CP.fmt(x, s);
vm.runInNewContext(settings + core + '\n;Object.assign(globalThis,{GEN,READ,VIDEO_FOR,METALS,HOLES,RAD,SOLIDS,STRUCTS});', sandbox);
const G = sandbox;

let fails = 0, checks = 0; const seen = new Set();
function ok(cond, msg) { checks++; if (!cond) { fails++; if (!seen.has(msg) && seen.size < 80) { seen.add(msg); console.log('FAIL  ' + msg); } } }
const plain = h => String(h).replace(/<[^>]+>/g, ' ').replace(/[−]/g, '-').replace(/\s+/g, ' ');
const near = (a, b, tol = 0.006) => Math.abs(a - b) <= Math.abs(b) * tol;
const nums = s => (plain(s).match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
const after = (s, re) => { const m = plain(s).match(re); return m ? Number(m[1]) : NaN; };

/* ---------- independent constants ---------- */
const Avo = 6.02214e23;
const CELL = { 'simple cubic': { n: 1, k: 2 }, 'body-centered cubic': { n: 2, k: 4 / Math.sqrt(3) }, 'face-centered cubic': { n: 4, k: Math.sqrt(8) } };   /* a = k r */
const cellIn = s => ['body-centered cubic', 'face-centered cubic', 'simple cubic'].find(c => plain(s).includes(c));
const MOLAR = { Po: 209.0, Li: 6.941, Na: 22.99, K: 39.10, Rb: 85.47, Cs: 132.9, Ba: 137.3, V: 50.94, Cr: 52.00, Fe: 55.85, Mo: 95.95, W: 183.8, Al: 26.98, Ca: 40.08, Ni: 58.69, Cu: 63.55,
  Sr: 87.62, Pd: 106.4, Ag: 107.9, Ir: 192.2, Pt: 195.1, Au: 197.0, Pb: 207.2 };
const share = p => { const b = p.filter(v => Math.abs(v) < 1e-9 || Math.abs(v - 1) < 1e-9).length; return [1, 0.5, 0.25, 0.125][b]; };
const TYPE_OF = { NaCl: 'ionic', KBr: 'ionic', MgO: 'ionic', 'CaF₂': 'ionic', 'KNO₃': 'ionic', CaO: 'ionic', NaF: 'ionic', 'Al₂O₃': 'ionic', AgCl: 'ionic', 'NH₄Cl': 'ionic', NaI: 'ionic', KCl: 'ionic',
  Cu: 'metallic', Fe: 'metallic', Na: 'metallic', Al: 'metallic', W: 'metallic', Ag: 'metallic', Au: 'metallic', Mg: 'metallic', Pb: 'metallic', Ni: 'metallic',
  C: 'covalent network', 'SiO₂': 'covalent network', SiC: 'covalent network', Si: 'covalent network', BN: 'covalent network', Ge: 'covalent network',
  'H₂O': 'molecular', 'CO₂': 'molecular', 'I₂': 'molecular', 'S₈': 'molecular', 'P₄': 'molecular', 'C₁₂H₂₂O₁₁': 'molecular', 'C₁₀H₈': 'molecular', Ar: 'molecular', 'CH₄': 'molecular',
  'C₆H₁₂O₆': 'molecular', 'C₈H₁₀N₄O₂': 'molecular', 'C₇H₆O₂': 'molecular' };
const SUBS = '₀₁₂₃₄₅₆₇₈₉';
const formula = (els) => els.map(([e, n]) => e + (n > 1 ? String(n).replace(/\d/g, d => SUBS[d]) : '')).join('');
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const IONSYM = { 'Na⁺': 'Na', 'K⁺': 'K', 'Mg²⁺': 'Mg', 'Ca²⁺': 'Ca', 'Cs⁺': 'Cs', 'Zn²⁺': 'Zn', 'Cu⁺': 'Cu', 'Li⁺': 'Li', 'Ti⁴⁺': 'Ti', 'Re⁶⁺': 'Re', 'Sr²⁺': 'Sr', Au: 'Au', Cu: 'Cu', 'Ba²⁺': 'Ba',
  'Cl⁻': 'Cl', 'Br⁻': 'Br', 'S²⁻': 'S', 'F⁻': 'F', 'O²⁻': 'O' };
const CHG = { Na: 1, K: 1, Li: 1, Cs: 1, Cu: 1, Mg: 2, Ca: 2, Zn: 2, Sr: 2, Ba: 2, Ti: 4, Re: 6, Cl: -1, Br: -1, F: -1, O: -2, S: -2 };
/* ionic radii, pm (Shannon, as in the game's prompt; read from the prompt and re-used here) and molar masses for formulas */
const MMI = { Li: 6.941, Na: 22.99, K: 39.10, Rb: 85.47, Mg: 24.31, Ca: 40.08, Sr: 87.62, Ba: 137.3, F: 19.00, Cl: 35.45, Br: 79.90, I: 126.9, O: 16.00, S: 32.06 };

/* ---------- per-topic re-derivations ---------- */
function verify(q, mode) {
  const P = plain(q.prompt), t = q.topic;
  if (t === 'Edge length from radius') { const c = cellIn(P), r = after(P, /radius is (\d+) pm/); ok(near(q.answer, CELL[c].k * r), `edge ${P}`); }
  else if (t === 'Radius from edge length') { const c = cellIn(P), a = after(P, /edge length of ([\d.]+) pm/); ok(near(q.answer, a / CELL[c].k), `radius ${P}`); }
  else if (t === 'Density of a metal') { const c = cellIn(P), M = after(P, /\(([\d.]+) g\/mol\)/), r = after(P, /radius of (\d+) pm/), a = CELL[c].k * r * 1e-10;
    ok(near(q.answer, CELL[c].n * M / Avo / a ** 3, 0.004), `density ${P}`); }
  else if (t === 'Radius from density') { const c = cellIn(P), M = after(P, /\(([\d.]+) g\/mol\)/), d = after(P, /density of ([\d.]+) g/);
    const a = Math.cbrt(CELL[c].n * M / Avo / d) * 1e10; ok(near(q.answer, a / CELL[c].k, 0.004), `r from d ${P}`); }
  else if (t === 'Identify the metal') { const c = cellIn(P), a = after(P, /edge length of ([\d.]+) pm/) * 1e-10, d = after(P, /density of ([\d.]+) g/);
    const M = d * a ** 3 * Avo / CELL[c].n; const opts = q.options.map(o => [o, MOLAR[o.match(/\((\w+)\)/)[1]]]);
    const best = opts.slice().sort((x, y) => Math.abs(x[1] - M) - Math.abs(y[1] - M))[0]; ok(best[0] === q.answer && Math.abs(best[1] - M) / M < 0.03, `which metal ${P} → M ${M.toFixed(1)}`);
    const sorted = opts.map(o => Math.abs(o[1] - M) / M).sort((x, y) => x - y); ok(sorted[1] > 0.08, `which metal: a second option is too close ${P}`); }
  else if (t === 'Atoms per cell from density') { const M = after(P, /([\d.]+) g\/mol/), a = after(P, /edge length of ([\d.]+) pm/) * 1e-10, d = after(P, /density is ([\d.]+) g/);
    const n = d * a ** 3 * Avo / M, want = Object.keys(CELL).find(c => CELL[c].n === Math.round(n)); ok(Math.abs(n - Math.round(n)) < 0.08 && want === q.answer, `atoms per cell ${P} n=${n}`); }
  else if (t === 'Mass of a unit cell') { const c = cellIn(P), M = after(P, /\(([\d.]+) g\/mol\)/); ok(near(q.answer, CELL[c].n * M / Avo, 0.002), `cell mass ${P}`); }
  else if (t === 'Count atoms per cell') { const n = q.cell.atoms.reduce((s, a) => s + share(a.p), 0); ok(Math.abs(n - q.answer) < 1e-9, `count ${n} vs ${q.answer}`); }
  else if (t === 'Formula from a unit cell') {
    const per = q.cell.kinds.map(() => 0); q.cell.atoms.forEach(a => { per[a.k] += share(a.p); });
    const ints = per.map(x => Math.round(x * 8)), g = ints.reduce(gcd), r = ints.map(x => x / g);
    const els = q.cell.kinds.map(k => IONSYM[k.lab]); ok(formula(els.map((e, i) => [e, r[i]])) === q.answer, `cell formula ${q.answer} vs ${formula(els.map((e, i) => [e, r[i]]))}`);
    const chg = els.map((e, i) => (CHG[e] || 0) * r[i]).reduce((a, b) => a + b, 0); if (!els.includes('Au')) ok(chg === 0, `cell formula not neutral ${q.answer}`); }
  else if (t === 'Ionic edge length') { const radii = [...P.matchAll(/= (\d+) pm/g)].map(m => +m[1]), s = radii[0] + radii[1];
    ok(near(q.answer, /cesium chloride/.test(P) ? 2 * s / Math.sqrt(3) : 2 * s), `ionic edge ${P}`); }
  else if (t === 'Density of an ionic crystal') { const f = P.match(/^(\S+) \(/)[1], M = after(P, /\(([\d.]+) g\/mol\)/), a = after(P, /edge length of ([\d.]+) pm/) * 1e-10;
    const els = f.match(/[A-Z][a-z]?/g); ok(Math.abs(M - (MMI[els[0]] + MMI[els[1]])) < 0.02, `ionic M ${f}`); ok(near(q.answer, 4 * M / Avo / a ** 3, 0.004), `ionic density ${P}`); }
  else if (t === 'Counting holes') { const n = after(P, /has (\d+) anions/); ok(q.answer === (/octahedral/.test(P) ? n : 2 * n), `holes ${P}`); }
  else if (t === 'Formula from holes') { const fr = P.match(/fill (all|\d\/\d) of the/)[1], f = fr === 'all' ? 1 : eval(fr), per = (/octahedral/.test(P) ? 1 : 2) * f;
    const cat = P.match(/, and (\w+)/)[1].replace(/[⁰-⁹⁺⁻²³¹]/g, ''), an = P.match(/^The (\w+)/)[1].replace(/[⁰-⁹⁺⁻²³¹]/g, '');
    const a = Math.round(per * 6), b = 6, g = gcd(a, b); ok(formula([[cat, a / g], [an, b / g]]) === q.answer, `holes formula ${P} → ${q.answer}`);
    const qc = { Na: 1, Li: 1, Ni: 2, Zn: 2, Cd: 2, Al: 3, Fe: 3, Cr: 3, Bi: 3 }[cat], qa = { Cl: -1, I: -1, O: -2, S: -2 }[an]; ok(qc * a / g + qa * b / g === 0, `holes formula not neutral ${q.answer}`); }
  else if (t === 'Fraction of holes filled') { const f = P.match(/^In (\S+),/)[1], els = [...f.matchAll(/([A-Z][a-z]?)([₀-₉]*)/g)].map(m => [m[1], m[2] ? +m[2].replace(/./g, c => SUBS.indexOf(c)) : 1]);
    const per = els[0][1] / els[1][1], fr = per / (/octahedral/.test(P) ? 1 : 2); const want = Math.abs(fr - 1) < 1e-9 ? 'all' : [[1, 4], [1, 3], [1, 2], [2, 3]].map(([n, d]) => [n + '/' + d, n / d]).find(x => Math.abs(x[1] - fr) < 1e-9)[0];
    ok(want === q.answer, `fraction ${P} → ${want}`); }
  else if (t === 'Radius ratio rule') { const r = [...P.matchAll(/radius of (\d+) pm/g)].map(m => +m[1]), x = r[0] / r[1];
    const want = x > 0.732 ? 'cubic (CN 8)' : x > 0.414 ? 'octahedral (CN 6)' : 'tetrahedral (CN 4)'; ok(want === q.answer && x >= 0.225, `radius ratio ${P} → ${x}`); }
  else if (t === "Bragg's law: find θ") { const lam = after(P, /λ = ([\d.]+) pm/), d = after(P, /layers of atoms (\d+) pm/), n = after(P, /\(n = (\d)\)/);
    ok(near(q.answer, Math.asin(n * lam / 2 / d) * 180 / Math.PI), `bragg θ ${P}`); }
  else if (t === "Bragg's law: find d") { const lam = after(P, /λ = ([\d.]+) pm/), th = after(P, /θ = ([\d.]+)°/), n = after(P, /\(n = (\d)\)/);
    ok(near(q.answer, n * lam / 2 / Math.sin(th * Math.PI / 180)), `bragg d ${P}`); }
  else if (t === "Bragg's law: find λ") { const d = after(P, /atoms (\d+) pm apart/), th = after(P, /θ = ([\d.]+)°/); ok(near(q.answer, 2 * d * Math.sin(th * Math.PI / 180)), `bragg λ ${P}`); }
  else if (t === 'Radius from diffraction') { const lam = after(P, /λ = ([\d.]+) pm/), th = after(P, /θ = ([\d.]+)°/); ok(near(q.answer, lam / 2 / Math.sin(th * Math.PI / 180) / 2), `po radius ${P}`); }
  else if (t === 'Bragg lab') { ok(near(Math.sin(q.answer * Math.PI / 180) * 2 * q.d, q.n * q.lam, 1e-9) && q.answer > 3 && q.answer < 85, `bragg lab ${q.answer}`); }
  else if (t === 'Classify the solid') { const f = P.match(/, (\S+)\?$/) ? P.match(/, (\S+)\?$/)[1] : null;
    const s = G.SOLIDS.find(x => P.includes(x[0])); const ty = TYPE_OF[f || s[1]]; ok(q.answer === (ty === 'covalent network' ? 'covalent network solid' : ty + ' solid'), `classify ${P} → ${ty}`); }
  else if (t === 'Highest melting point' || t === 'Lowest melting point' || t === 'Ionic melting points') {
    const mp = o => G.SOLIDS.find(s => o === s[0] || o === `${s[0]}, ${s[1]}` || o === s[1] && false); const vals = q.options.map(o => [o, (mp(o) || G.SOLIDS.find(s => o.startsWith(s[0])))[3]]);
    const best = vals.slice().sort((a, b) => (t === 'Lowest melting point' ? a[1] - b[1] : b[1] - a[1]))[0]; ok(best[0] === q.answer, `mp ${t}: ${q.answer} vs ${best[0]}`);
    if (t === 'Highest melting point') ok(TYPE_OF[G.SOLIDS.find(s => q.answer.startsWith(s[0]))[1]] === 'covalent network', `highest mp should be a network solid: ${q.answer}`); }
  else if (t === 'Doping semiconductors') { const d = P.match(/amount of (\w+)/)[1]; ok(q.answer === ({ P: 'n', As: 'n', Sb: 'n', B: 'p', Al: 'p', Ga: 'p' }[d] + '-type'), `doping ${P}`); }
  else if (t === 'Name the cubic cell' && q.cell) { const has = (x) => q.cell.atoms.some(a => a.p.join() === x); const want = has('0.5,0.5,0.5') ? 'body-centered cubic' : has('0.5,0.5,0') ? 'face-centered cubic' : 'simple cubic'; ok(want === q.answer, `ident cell ${want}`); }
  else if (t === 'Coordination number' && mode === 'build') { const c = cellIn(P); ok(q.answer === String({ 'simple cubic': 6, 'body-centered cubic': 8, 'face-centered cubic': 12 }[c]), `CN ${c}`); }
  else if (t === 'Shared atoms') { const a = q.cell.atoms.filter(x => x.hl); ok(a.length === 1 && q.answer === { 0.125: '1/8', 0.25: '1/4', 0.5: '1/2', 1: '1' }[share(a[0].p)], `shared ${q.answer}`); }
  else if (t === 'Coordination in ionic crystals') { const id = P.match(/the (.+?) structure/)[1]; const ion = P.match(/each (\S+) ion/)[1];
    const CN = { 'rock salt (NaCl)': [6, 6], 'cesium chloride (CsCl)': [8, 8], 'zinc blende (ZnS)': [4, 4], 'fluorite (CaF₂)': [8, 4] }[id]; const isCat = /⁺/.test(ion);
    ok(q.answer === String(isCat ? CN[0] : CN[1]), `ionic CN ${P}`); }
}

/* ---------- run ---------- */
const modes = ['types', 'build', 'math', 'ionic', 'xray'], topics = {};
for (const m of modes) for (let i = 0; i < N; i++) {
  let q; try { q = G.GEN[m](); } catch (e) { ok(false, `${m} throws ${e.message}`); continue; }
  topics[m + ': ' + q.topic] = (topics[m + ': ' + q.topic] || 0) + 1;
  ok(q.prompt && q.hint && q.why && q.topic, `${m} missing text (${q.topic})`);
  ok(G.READ[q.sec], `${m} unknown section ${q.sec}`);
  ok(!q.video || G.VIDEO_FOR[q.video], `${m} unknown video ${q.video}`);
  ok(!/undefined|NaN|\[object/.test(q.prompt + q.why + q.hint + (q.html || '') + JSON.stringify(q.whyNot || {})), `${m} bad text in ${q.topic}: ${(plain(q.prompt + ' | ' + q.why)).slice(0, 160)}`);
  if (q.type === 'mc') {
    ok(q.options.includes(q.answer), `${m} answer not in options (${q.topic}: ${q.answer})`);
    ok(new Set(q.options).size === q.options.length, `${m} duplicate options (${q.topic}: ${q.options.join(' | ')})`);
    ok(q.options.length >= 2, `${m} too few options (${q.topic})`);
    q.options.forEach(o => { if (o !== q.answer) ok(q.whyNot && q.whyNot[o], `${m} no why-not for "${o}" (${q.topic})`); });
    /* a why-not must not give away the key */
    q.options.forEach(o => { if (o !== q.answer && q.whyNot && q.whyNot[o]) ok(!plain(q.whyNot[o]).includes(plain(q.answer)) || plain(q.answer).length < 3 || /^(n|p)-type$/.test(q.answer) || q.topic === 'Closest packing' || q.topic === 'Crystal defects' || q.topic === 'Forms of carbon' || q.topic === 'Name the ionic structure' || q.topic === 'Classify the solid' || q.topic === 'Properties of solids' || q.topic === 'Crystalline vs. amorphous' || q.topic === 'Name the cubic cell' || q.topic==='Edge length and radius' || q.topic==='Packing efficiency' || q.topic==='Shared atoms' || q.topic==='Coordination number' || q.topic==='Coordination in ionic crystals' || q.topic==='Radius ratio rule' || q.topic==='Where atoms touch' || q.topic==='Fraction of holes filled' || q.topic==='Identify the metal', `${m} why-not for "${o}" names the answer (${q.topic})`); });
  } else if (q.type === 'num') {
    ok(Number.isFinite(q.answer), `${m} non-finite answer (${q.topic})`);
    if (q.sf) { const sh = CP.fmt(q.answer, q.sf); ok(CP.sfCount(sh) === q.sf && Math.abs(CP.parseValue(sh) - q.answer) <= Math.abs(q.answer) * (q.tol ?? 0.01), `${m} displayed answer ${sh} would not pass (${q.topic})`); }
    (q.traps || []).forEach(([x, msg]) => ok(typeof msg === 'string' && msg.length > 5, `${m} trap without message (${q.topic})`));
  } else if (q.type === 'stack') {
    const w = q.answer; ok(w.length === 4 && w[0] === 'A' && (q.goal === 'hcp' ? w[2] === w[0] && w[3] === w[1] : new Set(w.slice(0, 3)).size === 3 && w[3] === w[0]), `stack key ${q.goal} ${w}`);
    ok(q.goal === 'hcp' ? /hexagonal/.test(q.prompt) : /cubic closest/.test(q.prompt), `stack prompt matches goal ${q.goal}`);
  } else ok(q.type === 'bragg', `${m} unknown type ${q.type}`);
  if (q.cell) { ok(q.cell.atoms.every(a => q.cell.kinds[a.k]), `${m} cell atom with unknown kind (${q.topic})`); ok(q.cell.atoms.length > 0, `${m} empty cell`); }
  verify(q, m);
}
/* every named topic was hit */
console.log(Object.entries(topics).map(([k, v]) => `${v.toString().padStart(5)}  ${k}`).join('\n'));
/* data spot checks against textbook values */
ok(Math.abs(8.96 - 4 * 63.55 / Avo / (Math.sqrt(8) * 128e-10) ** 3) / 8.96 < 0.02, 'Cu density from r = 128 pm should be near 8.96 g/cm³');
ok(Math.abs(7.87 - 2 * 55.85 / Avo / (4 / Math.sqrt(3) * 124e-10) ** 3) / 7.87 < 0.02, 'Fe density from r = 124 pm should be near 7.87 g/cm³');
ok(Math.abs(2.70 - 4 * 26.98 / Avo / (Math.sqrt(8) * 143e-10) ** 3) / 2.70 < 0.02, 'Al density from r = 143 pm should be near 2.70 g/cm³');
ok(Math.abs(564 - 2 * (102 + 181)) < 6, 'NaCl edge from radii should be near 564 pm');
console.log(`\n${checks} checks, ${fails} failures`);
process.exit(fails ? 1 : 0);
