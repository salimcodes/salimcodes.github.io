'use strict';
/* Scores run from -1 (London, Bank of America) to +1 (Lagos, McKinsey). */
const $ = id => document.getElementById(id);
const KEY = 'waphyqawt-v1';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

const VALUES = [
  { n: 'Money you keep', d: 'What is left after tax, rent and life.',
    uk: () => [`About ${gbp(calc().uk.left)} a month left over, on the numbers you entered`, 'You earn and save in pounds', 'Moving costs come first: visa, health surcharge, deposit, coat'],
    ng: () => [`About ${ngn(calc().ng.left)} a month left over (${gbp(calc().ng.left / S.o.fx)})`, 'Each naira goes further at home, but loses ground when you spend abroad', 'Lagos rent is usually paid one or two years upfront'] },
  { n: 'Craft', d: 'The skills your hands know after two years.',
    uk: () => ['Depth: one product, one desk or one function', 'Precision, controls and how large financial systems work', 'Structured training alongside a big graduate class'],
    ng: () => ['Breadth: new industries and clients every few months', 'Breaking down vague problems and presenting to senior people early', 'Constant, blunt feedback'] },
  { n: 'Name and exits', d: 'Which doors open when you leave.',
    uk: () => ['Known everywhere in finance', 'Easiest next moves: other banks, funds, fintech, corporate finance', 'How far it carries depends a lot on which division you join'],
    ng: () => ['One of the strongest names on a CV in any industry', 'Easiest next moves: startups, funds, policy, a top MBA', 'Alumni network that answers emails'] },
  { n: 'People and home', d: 'Family, friends, faith, food, language.',
    uk: () => ['You start again socially, though London has a very large Nigerian community', 'Home is a flight of six hours or so, and a fare', 'Some weddings and hard days will reach you by phone'],
    ng: () => ['Your people are in the same country and time zone', 'Client travel can still take you away during the week', 'Family closeness also brings family demands'] },
  { n: 'Freedom to move', d: 'Where you will be allowed to live and work.',
    uk: () => ['Your right to stay is tied to a sponsoring employer', S.o.ukPay >= 50271 ? 'Your entered base is above the £50,271 line, so settlement could come at 5 years' : 'Your entered base is below the £50,271 line, so expect a 10-year route to settlement unless pay rises', 'Living there makes later UK job moves simpler'],
    ng: () => ['No visa risk: nobody can send you home from home', 'Transfers to other offices happen, but are earned and never promised', 'A later move abroad starts from a fresh visa'] },
  { n: 'Daily life', d: 'Commute, hours, weather, power, calm.',
    uk: () => ['Steady power, trains and public services', 'Dark winters and a shared flat', 'Hours vary hugely: front-office banking is the heaviest'],
    ng: () => ['Warmth, food, noise and a city you can read', 'Traffic, generators and heat', 'Consulting weeks are long, and travel eats evenings'] },
  { n: 'Work that matters here', d: 'How directly you touch Nigeria’s problems.',
    uk: () => ['Mostly indirect for now: money sent home, skills brought back', 'You see how a mature financial system runs', 'Coming back later is a plan you must protect'],
    ng: () => ['Projects can touch Nigerian banks, energy, health or government', 'You learn how decisions really get made here', 'You serve the clients who can pay, so impact is not automatic'] },
  { n: 'The work you want at 30', d: 'Research, AI safety, your own company: the real plan.',
    uk: () => ['London has a dense AI research scene, including Google DeepMind and the UK’s AI Security Institute', 'Meetups and coffee chats become possible', 'Your visa limits outside work, and a new employer must sponsor you'],
    ng: () => ['A generalist brand helps with policy, startups and scholarships', 'No visa restricting what you build on the side', 'Protecting evenings for research will be a fight'] }
];

const TWISTS = [
  ['Your cousin’s wedding is on Saturday in Ibadan.', ['I’m there in aso-ebi by noon. No debate.', 1], ['I’d send money, watch the video and be fine.', -1]],
  ['It is 11pm and something must be finished. Which something?', ['A model where I know every cell, and one error costs real money.', -1], ['A messy client problem nobody has framed yet.', 1]],
  ['You walk into a party. Nobody knows your name.', ['Lovely. A clean page.', -1], ['I’d miss rooms where someone shouts my name.', 1]],
  ['The power goes. The generator coughs. Your slides are due.', ['Normal Tuesday. Hotspot on.', 1], ['I’m tired of spending energy on this.', -1]],
  ['An old friend starts a company in Yaba and wants your help.', ['I want to be near enough to say yes tonight.', 1], ['I’d rather come back to it later with more to offer.', -1]],
  ['A research lab in London posts the role you dream about.', ['I need to already be in that city.', -1], ['I’d apply from anywhere, with a stronger story.', 1]],
  ['It is January, 4pm, and already dark.', ['Good coat, good playlist. I’m alright.', -1], ['I’m counting days to my flight.', 1]],
  ['You are 40, telling a student what you did at this age.', ['“I stayed and worked on problems at home.”', 1], ['“I left, and found out who I was somewhere else.”', -1]]
];

const BOSSES = {
  uk: { name: 'The Fog', line: 'It guards the London end of the bridge.',
    hits: ['Your team is cut after 14 months. You typically have about 60 days to find a new sponsor or leave.', 'Pay stalls or the rules shift again, and settlement takes the full ten years.', 'A parent falls ill at home, and you are a flight and a leave request away.'],
    art: `<svg viewBox="0 0 260 200" role="img" aria-label="A grumpy fog cloud in a bowler hat"><path d="M34 168q-30-8-20-40-6-36 32-40 12-46 62-38 44-24 74 14 44-4 46 40 28 12 14 42-6 22-34 20-14 18-40 6-24 18-50 4-30 16-48-4-20 8-36-4z" fill="#aab6ea"/><path d="M182 64q44-4 46 40 28 12 14 42-6 22-34 20-14 18-40 6 40-40 14-108z" fill="#8795d8"/><path d="M84 52h92v10H70q0-10 14-10zM98 52q0-40 34-40t34 40z" fill="#14132a" stroke="#6671b8" stroke-width="3"/><path d="M80 96l34 12M180 96l-34 12" stroke="#1b1a2e" stroke-width="8" stroke-linecap="round"/><circle cx="102" cy="116" r="8"/><circle cx="158" cy="116" r="8"/><path d="M104 150q26-20 52 0" stroke="#1b1a2e" stroke-width="7" fill="none" stroke-linecap="round"/></svg>` },
  ng: { name: 'Go-Slow', line: 'It has blocked the Lagos end of the bridge since 5am.',
    hits: ['The naira drops 40% against the pound, and your savings shrink with it.', 'UK rules tighten, and a sponsored offer like this one does not come again.', 'Long weeks and client travel swallow the research and projects you care about.'],
    art: `<svg viewBox="0 0 260 200" role="img" aria-label="An angry yellow danfo bus with teeth"><path d="M34 172V62q0-32 32-32h128q32 0 32 32v110z" fill="#ffcb2e"/><path d="M194 30q32 0 32 32v110h-34z" fill="#e5a516"/><path d="M34 104h192v8H34zM34 118h192v8H34z" fill="#1b1a2e"/><path d="M54 46h70v46H54zM136 46h70v46h-70z" fill="#e9f7f7"/><path d="M58 54l58 16M202 54l-58 16" stroke="#1b1a2e" stroke-width="8" stroke-linecap="round"/><circle cx="96" cy="78" r="8"/><circle cx="164" cy="78" r="8"/><path d="M60 134h140v28H60z" fill="#7a1220"/><path d="M60 134l12 14 12-14 12 14 12-14 12 14 12-14 12 14 12-14 12 14 12-14 12 14 8-14z" fill="#fff"/><circle cx="66" cy="178" r="17" fill="#3a3858"/><circle cx="194" cy="178" r="17" fill="#3a3858"/></svg>` }
};

const TODO = {
  uk: ['Get the exact team, title, base, bonus and sign-on in writing', 'Ask whether the firm sponsors a Skilled Worker visa from day one, and for how long', 'Ask who pays the visa fee and health surcharge, and what you repay if you leave early', 'Check the base against the £50,271 settlement line', 'Speak to two people on the team, at least one of them sponsored', 'Settle your NYSC position before you travel'],
  ng: ['Get the exact title, total package, currency and pay review timing in writing', 'Ask how often analysts travel, and where recent projects have been', 'Ask how transfers abroad and sponsored study work, and how many people got them recently', 'Confirm your NYSC discharge or exemption, and whether they will wait for it', 'Speak to two current or recent Lagos analysts', 'Write down the evenings you will protect for your own work']
};
const BOTH = ['Ask the other firm whether you can defer or stay in touch', 'Live for 48 hours as if you had already said yes, then notice your mood'];

const STOPS = ['Offers', 'Time machine', 'Coins', 'Duels', 'Plot twists', 'Coin flip', 'Boss', 'Verdict'];
const RANKS = [[0, 'Fresh graduate'], [250, 'Window shopper'], [500, 'Offer juggler'], [800, 'Bridge walker'], [1100, 'Bus conductor'], [1400, 'Captain of your life']];

const fresh = () => ({ stop: 0, seen: [0], duel: 0, twist: 0,
  o: { ukPay: 55000, ukBonus: 0, ukRent: 1002, ukLife: 900, ngPay: 25000000, ngBonus: 0, ngRent: 4500000, ngLife: 600000, fx: 1800 },
  edited: {}, year: 5, g: { uk: 5, ng: 15, cost: 15, fx: 6 },
  coins: VALUES.map(() => 10), shopped: false, duels: VALUES.map(() => null), twists: TWISTS.map(() => null),
  coin: null, feel: null, bossSide: null, boss: [null, null, null], todo: {}, got: [], sound: true, blind: false });
let S = fresh();
try {
  const old = JSON.parse(localStorage.getItem(KEY));
  if (old) S = { ...S, ...old, o: { ...S.o, ...old.o }, g: { ...S.g, ...old.g } };
} catch (e) { /* private mode: play without saving */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } };

/* ---------- money ---------- */
const gbp = n => (n < 0 ? '-' : '') + '£' + Math.abs(Math.round(n)).toLocaleString('en-GB');
const ngn = n => {
  const a = Math.abs(n), s = n < 0 ? '-₦' : '₦';
  return a >= 1e6 ? s + (a / 1e6).toLocaleString('en-GB', { maximumFractionDigits: 2 }) + 'm' : s + Math.round(a).toLocaleString('en-GB');
};
const banded = (x, bands) => {
  let tax = 0, from = 0;
  for (const [to, rate] of bands) { if (x > from) tax += (Math.min(x, to) - from) * rate; from = to; }
  return tax;
};
function ukNet(pay) {
  const allow = Math.max(0, 12570 - Math.max(0, pay - 100000) / 2);
  const tax = banded(Math.max(0, pay - allow), [[37700, .2], [125140, .4], [Infinity, .45]]);
  return pay - tax - banded(pay, [[12570, 0], [50270, .08], [Infinity, .02]]);
}
function ngNet(pay, rent) {
  const taxable = Math.max(0, pay - Math.min(500000, rent * .2));
  return pay - banded(taxable, [[8e5, 0], [3e6, .15], [12e6, .18], [25e6, .21], [50e6, .23], [Infinity, .25]]);
}
function calc(o = S.o) {
  const u = ukNet(o.ukPay + o.ukBonus) / 12, n = ngNet(o.ngPay + o.ngBonus, o.ngRent) / 12;
  return { uk: { net: u, rent: o.ukRent, life: o.ukLife, left: u - o.ukRent - o.ukLife },
    ng: { net: n, rent: o.ngRent / 12, life: o.ngLife, left: n - o.ngRent / 12 - o.ngLife } };
}
function future(years) {
  let uk = 0, ng = 0, last;
  for (let y = 0; y < years; y++) {
    const a = (1 + S.g.uk / 100) ** y, b = (1 + S.g.ng / 100) ** y, c = 1.03 ** y, d = (1 + S.g.cost / 100) ** y, o = S.o;
    last = { ukPay: o.ukPay * a, ukBonus: o.ukBonus * a, ukRent: o.ukRent * c, ukLife: o.ukLife * c,
      ngPay: o.ngPay * b, ngBonus: o.ngBonus * b, ngRent: o.ngRent * d, ngLife: o.ngLife * d, fx: o.fx * (1 + S.g.fx / 100) ** y };
    const r = calc(last);
    uk += r.uk.left * 12; ng += r.ng.left * 12 / last.fx;
  }
  return { uk, ng, o: last };
}

/* ---------- scoring ---------- */
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
function parts(coins = S.coins) {
  let w = 0, t = 0;
  S.duels.forEach((d, i) => { if (d !== null) { w += coins[i]; t += coins[i] * d / 3; } });
  const g = S.twists.filter(x => x !== null);
  const side = S.coin === 'uk' ? -1 : 1;
  return { head: w ? t / w : null, gut: g.length ? mean(g) : null, coin: S.feel === null ? null : side * S.feel };
}
function base(coins) {
  const p = parts(coins), use = [[p.head, 60], [p.gut, 25], [p.coin, 15]].filter(x => x[0] !== null);
  const w = use.reduce((a, x) => a + x[1], 0);
  return w ? use.reduce((a, x) => a + x[0] * x[1], 0) / w : 0;
}
function score(coins) {
  const hurt = S.boss.reduce((a, x) => a + (x || 0), 0) / 3 * .35;
  const b = base(coins) + (S.bossSide === 'uk' ? hurt : S.bossSide === 'ng' ? -hurt : 0);
  return Math.max(-1, Math.min(1, b));
}
const CLOSE = .08;
const sideOf = x => Math.abs(x) < CLOSE ? null : x < 0 ? 'uk' : 'ng';
const CITY = { uk: 'London', ng: 'Lagos' };
const done = i => [S.seen.includes(0) && !!(S.edited.ukPay && S.edited.ngPay), S.seen.includes(1), S.shopped, S.duels.every(x => x !== null),
  S.twists.every(x => x !== null), S.feel !== null, S.boss.every(x => x !== null), ready() && S.seen.includes(7)][i];
const ready = () => S.duels.every(x => x !== null) && S.twists.every(x => x !== null);
const xp = () => STOPS.reduce((a, _, i) => a + (done(i) ? 100 : 0), 0) + S.duels.filter(x => x !== null).length * 25 + S.twists.filter(x => x !== null).length * 15 + S.got.length * 50;

const BADGES = [
  ['Number cruncher', 'Enter both real salaries', () => S.edited.ukPay && S.edited.ngPay],
  ['Time traveller', 'Visit year 10', () => S.seen.includes(1) && S.year === 10],
  ['All in', 'Put 35 coins or more on one thing', () => Math.max(...S.coins) >= 35],
  ['Strong arms', 'Pull the rope to the end three times', () => S.duels.filter(d => Math.abs(d) === 3).length >= 3],
  ['Open mind', 'Give each city at least three duels', () => S.duels.filter(d => d < 0).length >= 3 && S.duels.filter(d => d > 0).length >= 3],
  ['Fate dodger', 'Feel your heart sink at the coin', () => S.feel === -1],
  ['Boss slayer', 'Have a plan for all three attacks', () => S.boss.every(x => x === 0)],
  ['End of the line', 'Complete all eight stops', () => STOPS.every((_, i) => done(i))]
];

/* ---------- juice ---------- */
let ac;
function beep(...notes) {
  if (!S.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    notes.forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .09;
      o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.001, t + .2);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .22);
    });
  } catch (e) { /* no audio here */ }
}
let bits = [], raf = 0;
function party(n = 140) {
  if (calm) return;
  const c = $('confetti'), x = c.getContext('2d');
  c.width = innerWidth; c.height = innerHeight;
  const cols = ['#2a3fcf', '#cf3518', '#fff', '#5a2a82', '#0f8f8c'];
  for (let i = 0; i < n; i++) bits.push({ x: innerWidth / 2, y: innerHeight * .55, vx: (Math.random() - .5) * 20, vy: -Math.random() * 18 - 4, r: Math.random() * 6, c: cols[i % 5], s: 6 + Math.random() * 8 });
  if (raf) return;
  const tick = () => {
    x.clearRect(0, 0, c.width, c.height);
    bits = bits.filter(b => b.y < c.height + 20);
    for (const b of bits) { b.x += b.vx; b.y += b.vy; b.vy += .45; b.vx *= .99; b.r += .15; x.save(); x.translate(b.x, b.y); x.rotate(b.r); x.fillStyle = b.c; x.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); x.restore(); }
    raf = bits.length ? requestAnimationFrame(tick) : 0;
  };
  raf = requestAnimationFrame(tick);
}
let tt;
function toast(m) { $('toast').textContent = m; $('toast').classList.add('show'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('show'), 2800); }

/* ---------- screens ---------- */
const intro = (h, p) => `<div class="intro"><h2>${h}</h2><p>${p}</p></div>`;
const foot = i => `<div class="row foot">${i ? `<button id="back" data-go="${i - 1}">Back</button>` : '<span></span>'}${i < 7 ? `<button id="next" class="go" data-go="${i + 1}">Next stop: ${STOPS[i + 1]}</button>` : ''}</div>`;
const field = (k, l, u) => `<label for="${k}">${l}<span class="in">${u}<input id="${k}" data-o="${k}" type="text" inputmode="decimal" autocomplete="off" value="${S.o[k].toLocaleString('en-GB')}"></span></label>`;
const slide = (k, l, max) => `<label for="g-${k}"><span>${l}: <b id="v-${k}">${S.g[k]}%</b></span><input id="g-${k}" data-g="${k}" type="range" min="0" max="${max}" value="${S.g[k]}"></label>`;

function purse(side) {
  const r = calc()[side], f = side === 'uk' ? gbp : ngn, sum = Math.max(r.net, r.rent + r.life, 1);
  const cs = side === 'uk' ? ['#2a3fcf', '#8ea0f5', '#ffcb2e'] : ['#cf3518', '#f59a80', '#ffcb2e'];
  const rows = [['Rent', r.rent], ['Living', r.life], ['Left over', r.left]];
  return `<div><small>Left over each month</small><div class="big">${f(r.left)}</div>${side === 'ng' ? `<small>${gbp(r.left / S.o.fx)} at your exchange rate</small>` : `<small>${ngn(r.left * S.o.fx)} at your exchange rate</small>`}</div>
  <div class="stack">${rows.map((x, i) => `<i style="width:${Math.max(0, x[1]) / sum * 100}%;background:${cs[i]}"></i>`).join('')}</div>
  <div class="keys"><div>Take-home after tax<b>${f(r.net)}</b></div>${rows.map((x, i) => `<div><span style="--c:${cs[i]}">${x[0]}</span><b>${f(x[1])}</b></div>`).join('')}</div>`;
}
function visaNote() {
  const p = S.o.ukPay;
  if (p < 33400) return 'This UK base is below £33,400, the lowest Skilled Worker pay floor for new entrants. Check that it can be sponsored at all.';
  if (p < 50271) return `This UK base is ${gbp(50271 - p)} short of the £50,271 line. Under rules starting 27 January 2027, that is the difference between applying to settle after 10 years and after 5.`;
  return 'This UK base clears the £50,271 line. Under rules starting 27 January 2027, workers paid at that level may settle after 5 years; most others wait 10.';
}
function miles(y) {
  const at = Math.round(future(y).o.ukPay), over = at >= 50271;
  return { uk: y < 2 ? ['You land, find a room and learn the acronyms.', 'Your visa names one employer. Changing jobs needs a new sponsor.']
      : y < 5 ? ['You are past analyst training, with a view on whether you like the work.', 'New-entrant pay rates last four years at most. After that your salary must meet the full visa rate.']
      : y < 10 ? [`Your base would be about ${gbp(at)}. ${over ? 'That is above the £50,271 line, so settlement may be open to you.' : 'That is below the £50,271 line, so settlement would still be years away.'}`, 'London experience now travels well to other cities.']
      : ['The standard 10-year route to settlement completes, if you never broke it.', 'Going back to Lagos is now a choice to uproot a life, not just a job.'],
    ng: y < 2 ? ['You are in client rooms within weeks.', 'You learn fast how Lagos business really works.']
      : y < 5 ? ['The usual fork: promotion, a master’s or MBA, or an exit to a startup or fund.', 'This is the common window to ask about a transfer.']
      : y < 10 ? ['You could be running projects, or running something of your own.', 'Your network is local, senior and warm.']
      : ['The people you started with now run companies and ministries.', 'Moving abroad is still possible, but as a senior hire or a founder.'] };
}
function timeOut() {
  const f = future(S.year), m = miles(S.year), max = Math.max(f.uk, f.ng, 1);
  $('yr').textContent = 'Year ' + S.year;
  $('time').innerHTML = ['uk', 'ng'].map(k => `<div class="side ${k}"><h3>${CITY[k]}</h3><div><small>Saved so far, in pounds</small><div class="big">${gbp(f[k])}</div></div><div class="stack"><i style="width:${Math.max(0, f[k]) / max * 100}%;background:var(--${k})"></i></div><ul>${m[k].map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('');
}
function moneyOut() {
  for (const k of ['uk', 'ng']) { $('p-' + k).innerHTML = purse(k); $('guess-' + k).hidden = !!S.edited[k + 'Pay']; }
  $('visa').textContent = visaNote();
}

const SCREENS = [
  () => `${intro('Load your two offers', 'Type in what your offer letters say. Everything recalculates as you go, with tax for each country.')}
    <div class="two">
      <div class="side uk"><h3>Bank of America, London</h3><span class="guess" id="guess-uk">Starter guess. Enter your real salary.</span>
        <div class="fields">${field('ukPay', 'Base salary a year', '£')}${field('ukBonus', 'Bonus a year', '£')}${field('ukRent', 'Rent a month', '£')}${field('ukLife', 'Living costs a month', '£')}</div><div id="p-uk" class="intro"></div></div>
      <div class="side ng"><h3>McKinsey, Lagos</h3><span class="guess" id="guess-ng">Starter guess. Enter your real salary.</span>
        <div class="fields">${field('ngPay', 'Base salary a year', '₦')}${field('ngBonus', 'Bonus a year', '₦')}${field('ngRent', 'Rent a year', '₦')}${field('ngLife', 'Living costs a month', '₦')}</div><div id="p-ng" class="intro"></div></div>
    </div>
    <div class="two">${field('fx', 'Naira to one pound', '₦')}<p class="note" id="visa"></p></div>`,
  () => `${intro('Take the time machine', 'Drag the year and watch both lives move. This is arithmetic on your assumptions, not a forecast.')}
    <div class="yr"><b id="yr"></b><input id="year" type="range" min="1" max="10" value="${S.year}" aria-label="Year"></div>
    <div class="two" id="time"></div>
    <div class="fields">${slide('uk', 'London raise a year', 25)}${slide('ng', 'Lagos raise a year', 50)}${slide('cost', 'Lagos costs rise a year', 40)}${slide('fx', 'Pound gains on naira a year', 40)}</div>
    <small>London costs rise 3% a year. Each year’s Lagos savings are turned into pounds at that year’s rate. Tax bands stay as they are today.</small>`,
  () => { const left = 100 - S.coins.reduce((a, b) => a + b, 0);
    return `${intro('Spend 100 coins on what matters', 'You cannot afford everything. That is the point. Coins decide how much each duel counts.')}
    <div class="purse" role="status">${left} coins left in your purse</div>
    <div class="shop">${VALUES.map((v, i) => `<div class="item"><h3>${v.n}</h3><p>${v.d}</p><div class="pips" aria-hidden="true">${'<i></i>'.repeat(S.coins[i] / 5)}</div><div class="buy"><button id="less${i}" data-coin="${i},-5" aria-label="Take 5 coins from ${v.n}" ${S.coins[i] ? '' : 'disabled'}>−</button><b>${S.coins[i]}</b><button id="more${i}" data-coin="${i},5" aria-label="Add 5 coins to ${v.n}" ${left >= 5 ? '' : 'disabled'}>+</button></div></div>`).join('')}</div>`; },
  () => { const v = VALUES[S.duel], d = S.duels[S.duel];
    return `${intro('Duel: ' + v.n, 'Which city wins this round for you? Pull the rope toward it. The further you pull, the bigger the win.')}
    <div class="duel intro"><div class="two">${['uk', 'ng'].map(k => `<div class="side ${k}"><h3>${CITY[k]}</h3><ul>${v[k]().map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div></div>
    <div class="intro"><div class="rope" role="group" aria-label="Rope for ${v.n}">${[-3, -2, -1, 0, 1, 2, 3].map(n => `<button id="r${n}" data-duel="${n}" class="${n < 0 ? 'uk' : n > 0 ? 'ng' : 'mid'}" aria-pressed="${d === n}" aria-label="${n ? CITY[n < 0 ? 'uk' : 'ng'] + ' by ' + Math.abs(n) : 'Draw'}">${n ? Math.abs(n) : '='}</button>`).join('')}</div>
    <div class="row foot"><b class="t-uk">London wins</b><span>${S.coins[S.duel]} coins riding on this</span><b class="t-ng">Lagos wins</b></div></div>
    <div class="dots">${VALUES.map((x, i) => `<button id="d${i}" data-pick="duel,${i}" class="${i === S.duel ? 'on' : ''} ${S.duels[i] !== null ? 'ans' : ''}">${x.n}</button>`).join('')}</div>`; },
  () => { const t = TWISTS[S.twist];
    return `${intro('Plot twist', 'Answer fast. First feeling, not best argument.')}
    <div class="twist"><h3>${t[0]}</h3><div class="opts">${[1, 2].map(j => `<button id="t${j}" data-twist="${t[j][1]}" aria-pressed="${S.twists[S.twist] === t[j][1]}">${t[j][0]}</button>`).join('')}</div></div>
    <div class="dots">${TWISTS.map((_, i) => `<button id="w${i}" data-pick="twist,${i}" class="${i === S.twist ? 'on' : ''} ${S.twists[i] !== null ? 'ans' : ''}" aria-label="Twist ${i + 1}">${i + 1}</button>`).join('')}</div>`; },
  () => `${intro('Let the coin decide', 'Pretend you must obey it. The coin knows nothing. Your stomach, one second after it lands, knows plenty.')}
    <div class="coinbox"><div class="coin" id="coin">${S.coin ? CITY[S.coin] : 'Flip'}</div>
    ${S.coin ? `<h3>It says ${CITY[S.coin]}. What did you feel?</h3><div class="row" style="justify-content:center">${[[1, 'Relief'], [0, 'Nothing much'], [-1, 'My heart sank']].map(x => `<button id="f${x[0]}" data-feel="${x[0]}" aria-pressed="${S.feel === x[0]}" ${S.feel === x[0] ? 'class="go"' : ''}>${x[1]}</button>`).join('')}</div>` : ''}
    <button id="flip" class="${S.coin ? '' : 'go'}">${S.coin ? 'Flip again' : 'Flip the coin'}</button></div>`,
  () => { const lead = sideOf(base()) || S.bossSide;
    if (!ready() || !lead) return `${intro('The boss is asleep', ready() ? 'You are standing right in the middle of the bridge, so neither boss has come out. Go back and pull a duel or two harder, or go on to the verdict.' : 'It only wakes for a real favourite. Finish the duels and the plot twists first.')}<div class="row"><button id="toDuels" data-go="3">Go to duels</button><button id="toTwists" data-go="4">Go to plot twists</button></div>`;
    if (S.bossSide !== lead) { S.bossSide = lead; S.boss = [null, null, null]; }
    const b = BOSSES[lead], hp = S.boss.reduce((a, x) => a - (x === null ? 0 : (1 - x) / 3), 1);
    return `${intro(`${b.name} wants a word`, `You are leaning ${CITY[lead]}, so you face the worst of ${CITY[lead]}. Be honest: only real plans do full damage.`)}
    <div class="boss"><div class="lair" id="lair">${b.art}<h3>${b.name}</h3><div class="hp"><i style="width:${Math.max(0, hp * 100)}%"></i></div><small>${S.boss.every(x => x !== null) ? (hp < .02 ? 'Defeated. It slinks off the bridge.' : 'Still standing. Those worries come with you to the verdict.') : b.line}</small></div>
    <div class="moves">${b.hits.map((h, i) => `<div><p><b>${h}</b></p><div class="row">${[[0, 'I have a plan for that'], [.4, 'I could live with it'], [1, 'That would break me']].map((x, j) => `<button id="b${i}${j}" data-boss="${i},${x[0]}" aria-pressed="${S.boss[i] === x[0]}">${x[1]}</button>`).join('')}</div></div>`).join('')}</div></div>`; },
  verdict
];

function verdict() {
  if (!ready()) return `${intro('The verdict is still sealed', `Finish all eight duels and all eight plot twists to open it. You have ${S.duels.filter(x => x === null).length} duels and ${S.twists.filter(x => x === null).length} twists to go.`)}<div class="row"><button id="toDuels" class="go" data-go="3">Go to duels</button><button id="toTwists" data-go="4">Go to plot twists</button></div>`;
  const f = score(), a = Math.abs(f), w = sideOf(f), p = parts();
  const word = a < .25 ? 'A gentle lean' : a < .5 ? 'A clear lead' : 'It is not close';
  const total = S.coins.reduce((x, y) => x + y, 0) || 1;
  const pulls = VALUES.map((v, i) => [v.n, S.coins[i] * S.duels[i] / 3 / total]).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]));
  const top = Math.max(...pulls.map(x => Math.abs(x[1])), .01);
  const flips = [];
  VALUES.forEach((v, i) => {
    for (const [m, t] of [[0, 'did not matter to you'], [2, 'mattered twice as much']]) {
      const s = sideOf(score(S.coins.map((c, j) => j === i ? c * m : c)));
      if (s !== w) flips.push(`If “${v.n}” ${t}, ${s ? CITY[s] + ' would lead' : 'it would be too close to call'}.`);
    }
  });
  const says = x => x === null ? 'has not spoken' : Math.abs(x) < .05 ? 'is split' : 'says ' + CITY[x < 0 ? 'uk' : 'ng'];
  const split = p.head * p.gut < 0 && Math.abs(p.head) > .05 && Math.abs(p.gut) > .05;
  const guess = !(S.edited.ukPay && S.edited.ngPay);
  const list = [...(w ? TODO[w] : [...TODO.uk.slice(0, 2), ...TODO.ng.slice(0, 2)]), ...BOTH];
  const tie = pulls.find(x => x[1] !== 0);
  return `<div class="win" style="background:var(--${w || 'plum'})"><h2>${w ? (w === 'uk' ? 'Go to London' : 'Stay for Lagos') : 'Too close to call'}</h2>
    <p>${w ? `${word}: ${Math.round(a * 100)} points out of 100 toward ${w === 'uk' ? 'Bank of America' : 'McKinsey'}. ` : `Your answers balance almost exactly${tie ? `, with “${tie[0]}” as the biggest single pull` : ''}. Either offer fits you, so let the written terms decide. `}Your head ${says(p.head)}, your gut ${says(p.gut)} and the coin ${says(p.coin)}.</p>
    ${split ? '<p><b>Head and gut disagree. Look there before you sign anything: one of them knows something you have not said out loud.</b></p>' : ''}
    ${guess ? '<p><b>At least one salary is still a starter guess. Enter both real ones, then replay the money duel.</b></p>' : ''}</div>
  <div class="intro"><h3>What pulled you</h3><div class="row foot"><b class="t-uk">Toward London</b><b class="t-ng">Toward Lagos</b></div>
    <div class="pull">${pulls.map(x => { const pc = Math.abs(x[1]) / top * 50; return `<span>${x[0]}</span><div><i style="width:${pc}%;${x[1] < 0 ? 'right' : 'left'}:50%;background:var(--${x[1] < 0 ? 'uk' : 'ng'})"></i></div>`; }).join('')}</div></div>
  <div class="two"><div class="intro"><h3>What would change the answer</h3>${flips.length ? `<ul class="plain">${flips.map(x => `<li>${x}</li>`).join('')}</ul>` : '<p>Dropping or doubling the coins on any single value gives the same result. That makes it a sturdy answer, given how you scored the duels.</p>'}</div>
  <div class="intro checks"><h3>Before you sign</h3>${list.map((x, i) => `<label for="c${i}"><input type="checkbox" id="c${i}" data-todo="${x}" ${S.todo[x] ? 'checked' : ''}><span>${x}</span></label>`).join('')}</div></div>
  <p>Score mix: duels 60%, plot twists 25%, coin 15%, then the boss takes off up to 35 points. It reflects your answers back to you. You still get the final say.</p>
  <div class="row"><button id="copy" class="go">Copy my result</button></div>`;
}
function resultText() {
  const f = score(), w = sideOf(f);
  return ['London or Lagos?', w ? `Result: ${CITY[w]} (${w === 'uk' ? 'Bank of America' : 'McKinsey'}), ${Math.round(Math.abs(f) * 100)} points out of 100` : 'Result: too close to call', '',
    ...VALUES.map((v, i) => `${v.n}: ${S.coins[i]} coins, ${S.duels[i] ? CITY[S.duels[i] < 0 ? 'uk' : 'ng'] + ' by ' + Math.abs(S.duels[i]) : 'draw'}`)].join('\n');
}

/* ---------- drawing the page ---------- */
let lastX = 620;
function chrome() {
  let news = null;
  BADGES.forEach((b, i) => { if (!S.got.includes(i) && b[2]()) { S.got.push(i); news = b[0]; } });
  if (news) { toast('Badge earned: ' + news); party(60); beep(523, 659, 784, 1047); }
  const x = xp(), r = RANKS.filter(k => x >= k[0]), cur = r[r.length - 1], nxt = RANKS[r.length];
  $('rank').textContent = cur[1]; $('xp').textContent = x + ' XP';
  $('xpfill').style.width = (nxt ? (x - cur[0]) / (nxt[0] - cur[0]) * 100 : 100) + '%';
  $('blind').textContent = S.blind ? 'Show my lean' : 'Hide my lean'; $('blind').setAttribute('aria-pressed', S.blind);
  $('sound').textContent = S.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', S.sound);
  const hide = S.blind && S.stop !== 7, f = hide ? 0 : score(), w = sideOf(f), px = 620 + Math.sign(f) * Math.sqrt(Math.abs(f)) * 155;
  $('lean').textContent = hide ? 'Lean hidden' : w ? 'Leaning ' + CITY[w] : 'In the middle';
  if (Math.abs(px - lastX) > 1) { const g = $('grad'); g.classList.add('walk'); setTimeout(() => g.classList.remove('walk'), 1100); }
  $('grad').style.transform = `translate(${px}px,288px)`; lastX = px;
  $('stops').innerHTML = STOPS.map((s, i) => `<button id="s${i}" data-go="${i}" class="${done(i) ? 'done' : ''}" ${i === S.stop ? 'aria-current="step"' : ''}><i>${i + 1}</i>${s}</button>`).join('');
  $('badges').innerHTML = BADGES.map((b, i) => `<div class="${S.got.includes(i) ? 'got' : ''}"><b>${b[0]}</b>${b[1]}</div>`).join('');
  save();
}
function draw() {
  const id = document.activeElement && document.activeElement.id;
  $('stage').innerHTML = `<div class="panel">${SCREENS[S.stop]()}${foot(S.stop)}</div>`;
  if (S.stop === 0) moneyOut();
  if (S.stop === 1) timeOut();
  chrome();
  if (id && $(id)) $(id).focus({ preventScroll: true });
}
function go(i) {
  S.stop = i; if (!S.seen.includes(i)) S.seen.push(i);
  draw(); beep(392, 523);
  $('s' + i).scrollIntoView({ inline: 'center', block: 'nearest' });
  const top = $('stops').getBoundingClientRect().top;
  if (top < 60 || top > innerHeight * .6) scrollTo({ top: scrollY + top - document.querySelector('.hud').offsetHeight, behavior: calm ? 'auto' : 'smooth' });
  if (i === 7 && ready()) { party(220); beep(523, 659, 784, 1047, 1319); }
}
let wait = 0;
function advance(kind, arr) {
  const n = arr.findIndex(x => x === null), at = S[kind];
  clearTimeout(wait);
  if (n >= 0) wait = setTimeout(() => { if (S[kind] === at) { S[kind] = n; draw(); } }, 650);
}

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.go) go(+d.go);
  else if (d.coin) { const [i, n] = d.coin.split(',').map(Number); S.coins[i] += n; S.shopped = true; beep(n > 0 ? 880 : 440); draw(); }
  else if (d.duel) { const was = S.duels[S.duel]; S.duels[S.duel] = +d.duel; beep(330 + Math.abs(d.duel) * 110, 660); draw(); if (was === null) advance('duel', S.duels); }
  else if (d.pick) { clearTimeout(wait); const [k, i] = d.pick.split(','); S[k] = +i; draw(); }
  else if (d.twist) { const was = S.twists[S.twist]; S.twists[S.twist] = +d.twist; beep(587, 740); draw(); if (was === null) advance('twist', S.twists); }
  else if (d.feel) { S.feel = +d.feel; beep(494, 659); draw(); }
  else if (d.boss) { const [i, v] = d.boss.split(',').map(Number); S.boss[i] = v; draw(); $('lair').classList.add('hit'); v < 1 ? beep(180, 120) : beep(110, 90); if (S.boss.every(x => x === 0)) party(160); }
  else if (b.id === 'flip') {
    S.feel = null; S.coin = Math.random() < .5 ? 'uk' : 'ng'; b.disabled = true;
    const c = $('coin'); c.textContent = ''; c.classList.add('spin'); beep(880, 988, 1175, 988, 880);
    setTimeout(() => { if (S.stop === 5) draw(); beep(1319); }, calm ? 0 : 1500);
  }
  else if (b.id === 'copy') navigator.clipboard.writeText(resultText()).then(() => toast('Copied'), () => toast('Your browser blocked copying'));
  else if (b.id === 'blind') { S.blind = !S.blind; chrome(); }
  else if (b.id === 'sound') { S.sound = !S.sound; chrome(); beep(660); }
  else if (b.id === 'reset') $('ask').showModal();
  else if (b.id === 'resetNo') $('ask').close();
  else if (b.id === 'resetYes') { clearTimeout(wait); S = fresh(); $('ask').close(); draw(); }
});
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (d.o) {
    const n = parseFloat(t.value.replace(/[^\d.]/g, ''));
    if (!Number.isFinite(n) || (d.o === 'fx' && n <= 0)) return;
    S.o[d.o] = n; S.edited[d.o] = true; moneyOut(); chrome();
  } else if (d.g) { S.g[d.g] = +t.value; $('v-' + d.g).textContent = t.value + '%'; timeOut(); save(); }
  else if (t.id === 'year') { S.year = +t.value; timeOut(); chrome(); }
  else if (d.todo) { S.todo[d.todo] = t.checked; save(); }
});
document.addEventListener('change', e => { const k = e.target.dataset.o; if (k) e.target.value = S.o[k].toLocaleString('en-GB'); });
draw();
