/* Multi-agent shop assistant: research prototype (fictional data only).
 * Runs entirely in the browser. The four agents are simulated with transparent
 * rules so participants can trial the workflow without any data leaving the page. */
(function () {
  'use strict';

  // ---- Demo login: change here if the questionnaire gives a different one ----
  const DEMO_USER = 'demo';
  const DEMO_PASS = 'shop2027';

  const STORE_KEY = 'quickdemo-shop-v2';
  const AUTH_KEY = 'quickdemo-auth-v1';

  const SHOP = {
    name: "Mama Tolu's Provisions",
    short: "Mama Tolu's",
    hours: 'Monday to Saturday 9am–7pm, Sunday 12pm–5pm',
    hoursPcm: 'Monday reach Saturday 9am–7pm, Sunday 12pm–5pm',
    deliveryFee: 4.5,
    freeOver: 40,
    supplier: 'Eko Wholesale Foods (fictional)'
  };

  // hist = units sold in each of the last 8 full weeks (oldest first)
  const PRODUCTS_SEED = [
    { id: 'garri', name: 'Ijebu garri 2kg', aliases: ['ijebu garri', 'garri', 'gari'], price: 5.99, stock: 18, threshold: 6, hist: [9, 11, 10, 12, 11, 13, 12, 14] },
    { id: 'palmoil', name: 'Red palm oil 1L', aliases: ['red palm oil', 'palm oil', 'palmoil', 'red oil'], price: 4.5, stock: 12, threshold: 5, hist: [6, 7, 6, 8, 7, 7, 9, 8] },
    { id: 'egusi', name: 'Ground egusi 500g', aliases: ['egusi', 'melon seed', 'melon'], price: 6.2, stock: 9, threshold: 4, hist: [5, 4, 6, 5, 6, 7, 6, 7] },
    { id: 'ogbono', name: 'Ogbono 500g', aliases: ['ogbono', 'ogbonno'], price: 6.5, stock: 3, threshold: 5, hist: [4, 5, 4, 6, 5, 5, 6, 7] },
    { id: 'crayfish', name: 'Ground crayfish 250g', aliases: ['crayfish', 'cray fish'], price: 4.8, stock: 14, threshold: 5, hist: [6, 5, 7, 6, 6, 8, 7, 7] },
    { id: 'chips', name: 'Plantain chips 85g', aliases: ['plantain chips', 'plantain chip', 'plantain', 'chips'], price: 1.2, stock: 40, threshold: 12, hist: [24, 22, 25, 20, 18, 17, 15, 13] },
    { id: 'ofada', name: 'Ofada rice 2kg', aliases: ['ofada rice', 'ofada', 'rice'], price: 8.99, stock: 7, threshold: 3, hist: [3, 4, 3, 3, 4, 5, 4, 4] },
    { id: 'elubo', name: 'Yam flour (elubo) 1kg', aliases: ['yam flour', 'elubo', 'amala'], price: 5.5, stock: 10, threshold: 4, hist: [5, 6, 5, 6, 6, 5, 7, 6] },
    { id: 'poundo', name: 'Pounded yam flour 1.8kg', aliases: ['pounded yam', 'poundo', 'iyan'], price: 7.99, stock: 8, threshold: 4, hist: [4, 4, 5, 4, 5, 5, 4, 5] },
    { id: 'stockfish', name: 'Stockfish pieces 200g', aliases: ['stockfish', 'stock fish', 'okporoko', 'panla'], price: 9.5, stock: 5, threshold: 3, hist: [2, 3, 2, 3, 3, 2, 4, 3] },
    { id: 'zobo', name: 'Dried zobo leaves 200g', aliases: ['zobo', 'hibiscus'], price: 3.2, stock: 16, threshold: 5, hist: [4, 5, 6, 5, 7, 6, 8, 9] },
    { id: 'chinchin', name: 'Chin chin 400g', aliases: ['chin chin', 'chinchin', 'chin-chin'], price: 3.8, stock: 11, threshold: 4, hist: [3, 4, 4, 5, 6, 7, 8, 10] }
  ];

  // Wording follows the questionnaire's "Try the prototype" page
  const TASKS = [
    { id: 1, title: 'Customer enquiry', body: 'Send the sample customer question below (in English <i>or</i> Pidgin) and read the <b>enquiry agent</b>\'s reply in the chat.', pane: 'chat',
      samples: ['Hi, do you have ogbono? How much is it?', 'Abeg, una get egusi? How much?'] },
    { id: 2, title: 'Order', body: 'Send the sample order below so the <b>order agent</b> records it. Then confirm it: open <b>Owner → Approvals</b>, check the order and press <b>Approve</b>.', pane: 'chat',
      samples: ['I want to order 2 garri and 1 palm oil, delivery to G42 please', 'Abeg I wan buy 3 plantain chips and 1 crayfish, I go come carry am'] },
    { id: 3, title: 'Stock', body: 'Open the <b>Stock</b> page, find the low-stock alert from the <b>inventory agent</b> and <b>approve or reject</b> its restock suggestion.', pane: 'owner', sub: 'stock' },
    { id: 4, title: 'Sales summary', body: 'Open the <b>Weekly sales summary</b> from the <b>insights agent</b>, read it, and <b>approve or reject</b> the action it suggests (at the bottom of the summary).', pane: 'owner', sub: 'insights' }
  ];

  const CHIPS = [
    { task: 1, text: 'Hi, do you have ogbono? How much is it?' },
    { task: 1, text: 'Abeg, una get egusi? How much?' },
    { task: 2, text: 'I want to order 2 garri and 1 palm oil, delivery to G42 please' },
    { task: 2, text: 'Abeg I wan buy 3 plantain chips and 1 crayfish, I go come carry am' },
    { task: 0, text: 'What time do you open on Sunday?' },
    { task: 0, text: 'Una dey deliver?' },
    { task: 0, text: 'My last order came late and one item was missing' }
  ];

  // ---------------------------------------------------------------- state
  let state;
  let openTask = null;          // which task card is expanded (UI only); null = the current task
  const openWhy = new Set();    // chat messages whose "Why this reply?" is expanded
  const AGENT_CLASS = { 'Enquiry agent': 'ag-enq', 'Order agent': 'ag-ord', 'Inventory agent': 'ag-inv', 'Insights agent': 'ag-ins', 'Owner': 'ag-own', 'System': 'ag-sys' };
  const agCls = name => AGENT_CLASS[name] || 'ag-sys';
  const CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5 9.5 17 19 7"/></svg>';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  function freshState() {
    const now = Date.now();
    const st = {
      products: PRODUCTS_SEED.map(p => ({ ...p, aliases: p.aliases.slice(), hist: p.hist.slice() })),
      chat: [],
      approvals: [],
      log: [],
      liveSales: {}, // units sold this week through approved demo orders, by product id
      liveRevenue: 0,
      tasks: { 1: false, 2: false, 3: false, 4: false },
      nextOrder: 1041,
      nextId: 1,
      started: now
    };
    state = st;
    addChat({ from: 'note', text: 'Demo chat. You are a customer messaging the shop. Please use made-up details only.' });
    addChat({ from: 'bot', agent: 'Enquiry agent', text: `Hello! Welcome to ${SHOP.name} 👋\nI can tell you prices, check what's in stock and take your order, in English or Pidgin.`, why: 'Greeting message' });
    addLog('System', 'Demo started with fictional shop data');
    inventoryCheck(true);
    suggestPromo();
    return st;
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) { state = JSON.parse(raw); return; }
    } catch (e) { /* fall through */ }
    freshState();
    save();
  }
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* private mode */ } }

  const prod = id => state.products.find(p => p.id === id);
  const money = n => '£' + n.toFixed(2);
  const hhmm = t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => state.nextId++;

  function addChat(m) { state.chat.push({ t: Date.now(), ...m }); }
  function addLog(agent, text, status) { state.log.unshift({ t: Date.now(), agent, text, status: status || '' }); }

  // ------------------------------------------------------------- language
  const PIDGIN_WORDS = ['abeg', 'una', 'dey', 'wan', 'wetin', 'oga', 'abi', 'sef', 'don', 'comot', 'dem', 'wey', 'howfar', 'wahala', 'carry', 'chop', 'ehn', 'pikin', 'sha', 'biko', 'make', 'abeeg', 'oya', 'naim', 'nko', 'fit', 'dis', 'dat', 'am', 'wen', 'go come', 'how far', 'no be', 'e go', 'na im'];
  function isPidgin(text) {
    const t = ' ' + text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ') + ' ';
    let score = 0;
    const weak = ['make', 'fit', 'am', 'carry', 'don', 'dis', 'dat', 'wen', 'dem', 'sha'];
    for (const w of PIDGIN_WORDS) if (t.includes(' ' + w + ' ')) score += weak.includes(w) ? 0.34 : 1;
    return score >= 1;
  }

  // ------------------------------------------------------------- parsing
  const NUM_WORDS = { one: 1, two: 2, three: 3, tree: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, dozen: 12 };
  function tokens(text) {
    return text.toLowerCase().replace(/-/g, ' ').replace(/(\d+)\s*x\b/g, '$1 ').replace(/\bx\s*(\d+)/g, ' x$1').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  }
  function numOf(tok) {
    if (/^\d{1,3}$/.test(tok)) return parseInt(tok, 10);
    if (NUM_WORDS[tok]) return NUM_WORDS[tok];
    return null;
  }

  // Returns [{ id, qty, explicit, alias }] in message order
  function extractItems(text) {
    const toks = tokens(text);
    const matches = [];
    for (const p of state.products) {
      for (const alias of p.aliases) {
        const a = alias.replace(/-/g, ' ').split(' ');
        for (let i = 0; i + a.length <= toks.length; i++) {
          let ok = true;
          for (let j = 0; j < a.length; j++) {
            const tk = toks[i + j];
            if (!(tk === a[j] || tk === a[j] + 's' || tk === a[j] + 'es')) { ok = false; break; }
          }
          if (ok) matches.push({ id: p.id, start: i, end: i + a.length, len: a.length, alias });
        }
      }
    }
    // keep longest non-overlapping matches
    matches.sort((x, y) => y.len - x.len || x.start - y.start);
    const taken = new Set(), chosen = [];
    for (const m of matches) {
      let clash = false;
      for (let k = m.start; k < m.end; k++) if (taken.has(k)) clash = true;
      if (clash) continue;
      for (let k = m.start; k < m.end; k++) taken.add(k);
      chosen.push(m);
    }
    chosen.sort((x, y) => x.start - y.start);
    const out = [];
    let prevEnd = 0;
    for (const m of chosen) {
      let qty = null;
      for (let k = m.start - 1; k >= Math.max(prevEnd, m.start - 4); k--) {
        const n = numOf(toks[k]);
        if (n !== null) { qty = n; break; }
      }
      const after = toks[m.end];
      if (qty === null && after && /^x\d{1,3}$/.test(after)) qty = parseInt(after.slice(1), 10);
      prevEnd = m.end;
      const existing = out.find(o => o.id === m.id);
      if (existing) { if (qty) { existing.qty += qty; existing.explicit = true; } continue; }
      out.push({ id: m.id, qty: qty || 1, explicit: qty !== null, alias: m.alias });
    }
    return out;
  }

  function classify(text, items) {
    const t = ' ' + text.toLowerCase().replace(/[^a-z0-9?\s]/g, ' ').replace(/\s+/g, ' ') + ' ';
    const has = re => re.test(t);
    if (has(/\b(complain|complaint|refund|late|missing|wrong|damaged|broken|spoil|spoilt|bad|cancel|change my order|not happy|vex|disappointed|return)\b/)) return 'handoff';
    const orderWord = has(/\b(order|buy|purchase|want|wan|need|send me|give me|book|reserve|keep for me|i ll take|ill take|i will take|i go take|add)\b/);
    const strongOrder = has(/\b(order|buy|purchase|reserve|book)\b/);
    const question = has(/\b(how much|price|cost|do you have|do you sell|have you got|una get|you get|una sell|in stock|available|is there|any)\b/) || t.includes('?');
    const explicitQty = items.some(i => i.explicit);
    if (items.length) {
      if (strongOrder && !has(/\bhow (do|can) i order\b/)) return 'order';
      if (orderWord && (explicitQty || !question)) return 'order';
      if (explicitQty && !has(/\b(how much|price|cost)\b/)) return 'order';
      return 'enquiry';
    }
    if (has(/\b(open|opening|close|closing|hours|what time)\b/)) return 'hours';
    if (has(/\b(deliver|delivery|deliveries|postage|shipping|send am come|bring am|collect|collection|pick up|pickup)\b/)) return 'delivery';
    if (has(/\b(hi|hello|hey|good morning|good afternoon|good evening|how far|howfar|morning|evening|hiya)\b/) && t.trim().split(' ').length <= 6) return 'greeting';
    if (has(/\b(thank|thanks|tanks|ok|okay|alright|cool|great)\b/) && t.trim().split(' ').length <= 5) return 'thanks';
    if (has(/\b(menu|list|what do you (have|sell)|wetin una (get|sell|dey sell))\b/)) return 'catalogue';
    return 'handoff';
  }

  function fulfilmentOf(text) {
    const t = text.toLowerCase();
    const pc = text.match(/\bG\d{1,2}(\s*\d[A-Z]{2})?\b/i);
    const postcode = pc ? pc[0].toUpperCase() : null;
    if (/collect|pick ?up|come carry|go come|come take|i go come|in store|from the shop/.test(t)) return { mode: 'collection' };
    if (/deliver|send am|bring am|drop|post|ship/.test(t) || postcode) return { mode: 'delivery', postcode };
    return { mode: 'unspecified' };
  }

  // ------------------------------------------------------------- agents
  function stockWord(p, pcm) {
    if (p.stock <= 0) return pcm ? `Ah sorry, ${p.name} don finish for now. E go land again soon.` : `Sorry, ${p.name} is out of stock right now. We expect more soon.`;
    let s = pcm ? `Yes o, we get ${p.name} for ${money(p.price)}.` : `Yes, we have ${p.name} at ${money(p.price)} each.`;
    if (p.stock <= p.threshold) s += pcm ? ` Na only ${p.stock} remain, so no waste time o.` : ` Only ${p.stock} left, so order soon.`;
    return s;
  }

  function respond(text) {
    const pcm = isPidgin(text);
    const items = extractItems(text);
    const intent = classify(text, items);
    const langLabel = pcm ? 'Pidgin' : 'English';
    let reply, agent = 'Enquiry agent', why;

    if (intent === 'enquiry') {
      const lines = items.map(i => stockWord(prod(i.id), pcm));
      const anyIn = items.some(i => prod(i.id).stock > 0);
      if (anyIn) lines.push(pcm ? 'You wan order? Just tell me how many you want.' : 'Would you like to order? Just tell me how many.');
      reply = lines.join('\n');
      why = 'Answered from the shop\'s product list: ' + items.map(i => { const p = prod(i.id); return `${p.name} ${money(p.price)}, ${p.stock} in stock`; }).join('; ') + `. Replied in ${langLabel}.`;
      addLog('Enquiry agent', `Answered a product question about ${items.map(i => prod(i.id).name).join(', ')} (${langLabel})`, 'sent automatically');
      completeTask(1);
    } else if (intent === 'order') {
      agent = 'Order agent';
      reply = draftOrder(text, items, pcm);
      why = 'Order drafted and sent to the owner for approval. Nothing is confirmed until the owner approves.';
    } else if (intent === 'hours') {
      reply = pcm ? `We dey open ${SHOP.hoursPcm}.` : `We're open ${SHOP.hours}.`;
      why = 'Answered from the shop\'s opening hours.';
      addLog('Enquiry agent', `Answered an opening-hours question (${langLabel})`, 'sent automatically');
      completeTask(1);
    } else if (intent === 'delivery') {
      reply = pcm
        ? `Yes, we dey deliver inside Glasgow for ${money(SHOP.deliveryFee)}, next day. If your order pass ${money(SHOP.freeOver)}, delivery na free. You fit also come carry am for shop, e no cost anything.`
        : `Yes, we deliver within Glasgow for ${money(SHOP.deliveryFee)}, next day, and it's free on orders over ${money(SHOP.freeOver)}. You can also collect from the shop for free.`;
      why = 'Answered from the shop\'s delivery policy.';
      addLog('Enquiry agent', `Answered a delivery question (${langLabel})`, 'sent automatically');
      completeTask(1);
    } else if (intent === 'greeting') {
      reply = pcm ? `How far! Welcome to ${SHOP.short} 👋 I fit tell you price, check wetin dey for shop, or collect your order. Wetin you need?` : `Hello! Welcome to ${SHOP.short} 👋 I can tell you prices, check what's in stock or take your order. What would you like?`;
      why = 'Greeting.';
    } else if (intent === 'thanks') {
      reply = pcm ? 'You welcome! Anything else, just message me.' : "You're welcome! Message any time if you need anything else.";
      why = 'Polite acknowledgement.';
    } else if (intent === 'catalogue') {
      const inStock = state.products.filter(p => p.stock > 0);
      reply = (pcm ? 'See wetin we get now:\n' : "Here's what we have in stock:\n") + inStock.map(p => `• ${p.name}: ${money(p.price)}`).join('\n');
      why = 'Listed in-stock products from the shop\'s product list.';
      addLog('Enquiry agent', `Listed products (${langLabel})`, 'sent automatically');
      completeTask(1);
    } else {
      reply = pcm ? 'Thank you for your message. I don pass am give the owner, and the owner go reply you soon.' : "Thanks for your message. I've passed it to the owner, who will reply to you shortly.";
      why = 'Not something the assistant should answer alone (complaint, change, or not understood), so it was passed to the owner.';
      state.approvals.unshift({ id: uid(), type: 'handoff', t: Date.now(), status: 'open', customerText: text, pcm });
      addLog('Enquiry agent', 'Passed a message it should not answer alone to the owner', 'waiting for owner');
      notify('A customer message needs your reply', 'approvals');
    }
    return { reply, agent, why };
  }

  function draftOrder(text, items, pcm) {
    const lines = [], unavailable = [];
    for (const i of items) {
      const p = prod(i.id);
      if (p.stock <= 0) unavailable.push(p.name);
      else lines.push({ id: p.id, qty: i.qty, requested: i.qty, alias: i.alias, explicit: i.explicit });
    }
    const ful = fulfilmentOf(text);
    if (!lines.length) {
      addLog('Order agent', 'Order request for out-of-stock items only, so nothing was drafted', 'sent automatically');
      return pcm ? `Sorry o, ${unavailable.join(' and ')} don finish for now. Anything else you wan buy?` : `Sorry, ${unavailable.join(' and ')} ${unavailable.length > 1 ? 'are' : 'is'} out of stock right now. Can I help with anything else?`;
    }
    const ref = state.nextOrder++;
    state.approvals.unshift({ id: uid(), type: 'order', t: Date.now(), status: 'open', ref, customerText: text, pcm, lines, fulfilment: ful, unavailable });
    addLog('Order agent', `Drafted order #${ref} (${lines.map(l => l.qty + ' × ' + prod(l.id).name).join(', ')})`, 'waiting for owner');
    notify(`Order #${ref} is waiting for your approval`, 'approvals', 'Confirm it');
    const totals = orderTotals(lines, ful);
    let msg = (pcm ? 'Thank you o! I don write down your order:\n' : "Thanks! I've noted your order:\n")
      + lines.map(l => { const p = prod(l.id); return `• ${l.qty} × ${p.name}: ${money(l.qty * p.price)}`; }).join('\n')
      + (totals.fee ? `\n• Delivery: ${money(totals.fee)}` : '')
      + `\nTotal: ${money(totals.total)}`;
    if (unavailable.length) msg += pcm ? `\n(${unavailable.join(', ')} don finish, so I no add am.)` : `\n(${unavailable.join(', ')} is out of stock, so I've left it out.)`;
    msg += pcm ? '\nThe owner go check am and confirm for you soon.' : '\nThe owner will check it and confirm shortly.';
    return msg;
  }

  function orderTotals(lines, ful) {
    const sub = lines.reduce((s, l) => s + l.qty * prod(l.id).price, 0);
    const fee = ful.mode === 'delivery' && sub < SHOP.freeOver && sub > 0 ? SHOP.deliveryFee : 0;
    return { sub, fee, total: sub + fee };
  }

  // Inventory agent: raises a restock approval for each low item without one
  function inventoryCheck(silent) {
    for (const p of state.products) {
      if (p.stock > p.threshold) continue;
      const open = state.approvals.some(a => a.type === 'restock' && a.productId === p.id && a.status === 'open');
      if (open) continue;
      const f = forecast(p.hist);
      const suggested = Math.max(1, Math.ceil(2 * f + p.threshold - p.stock));
      state.approvals.push({ id: uid(), type: 'restock', t: Date.now(), status: 'open', productId: p.id, suggested, qty: suggested, stockAtAlert: p.stock, forecast: f });
      addLog('Inventory agent', `Flagged low stock: ${p.name} (${p.stock} left, alert level ${p.threshold}). Suggested reordering ${suggested}.`, 'waiting for owner');
      if (!silent) notify(`Low stock: ${p.name}`, 'approvals');
    }
  }

  // Insights agent: suggests a promotion for the product whose sales have fallen most
  function suggestPromo() {
    const slow = state.products.map(p => ({ p, d: (p.hist[7] + p.hist[6]) - (p.hist[1] + p.hist[0]) })).sort((a, b) => a.d - b.d)[0].p;
    const short = slow.name.replace(/ \d.*$/, '');
    state.approvals.push({ id: uid(), type: 'promo', t: Date.now(), status: 'open', productId: slow.id,
      text: `Hello from ${SHOP.short}! 🎉 This week only: 3 packs of ${short} for £3. Reply ORDER to get yours.`,
      why: `${slow.name} sales have fallen from ${slow.hist[0]} to ${slow.hist[7]} a week over the last 8 weeks, and you have ${slow.stock} in stock. A small offer could move this stock before it goes stale.` });
    addLog('Insights agent', `Weekly summary ready. Suggested a promotion for ${slow.name}.`, 'waiting for owner');
  }

  // Simple exponential smoothing, alpha 0.5
  const ALPHA = 0.5;
  function forecast(series) {
    let level = series[0];
    for (let i = 1; i < series.length; i++) level = ALPHA * series[i] + (1 - ALPHA) * level;
    return level;
  }

  // ------------------------------------------------------------- owner actions
  function approveOrder(a, card) {
    const err = [];
    a.lines.forEach((l, idx) => {
      const inp = card.querySelector(`[data-line="${idx}"]`);
      const v = inp ? parseInt(inp.value, 10) : l.qty;
      l.qty = isNaN(v) || v < 0 ? 0 : v;
      const p = prod(l.id);
      if (l.qty > p.stock) err.push(`${p.name}: only ${p.stock} in stock`);
    });
    const kept = a.lines.filter(l => l.qty > 0);
    if (!kept.length) err.push('Every quantity is 0. Use Reject instead.');
    if (err.length) { showCardError(card, err.join('. ')); return; }
    a.lines = kept;
    const totals = orderTotals(a.lines, a.fulfilment);
    a.lines.forEach(l => {
      const p = prod(l.id);
      p.stock -= l.qty;
      state.liveSales[l.id] = (state.liveSales[l.id] || 0) + l.qty;
    });
    state.liveRevenue += totals.sub;
    a.status = 'approved'; a.resolvedAt = Date.now();
    const pcm = a.pcm;
    const changed = a.lines.some(l => l.qty !== l.requested);
    let ful;
    if (a.fulfilment.mode === 'delivery') ful = pcm ? `We go deliver am${a.fulfilment.postcode ? ' reach ' + a.fulfilment.postcode : ''} tomorrow.` : `We'll deliver it${a.fulfilment.postcode ? ' to ' + a.fulfilment.postcode : ''} tomorrow.`;
    else if (a.fulfilment.mode === 'collection') ful = pcm ? 'E go ready for you to come carry from 2 hours time.' : 'It will be ready to collect in 2 hours.';
    else ful = pcm ? 'You wan make we deliver am, or you go come carry am?' : 'Would you like delivery, or will you collect from the shop?';
    const msg = (pcm ? `✅ Your order #${a.ref} don confirm:\n` : `✅ Your order #${a.ref} is confirmed:\n`)
      + a.lines.map(l => `• ${l.qty} × ${prod(l.id).name}`).join('\n')
      + (totals.fee ? `\n• Delivery: ${money(totals.fee)}` : '')
      + `\nTotal: ${money(totals.total)}` + (changed ? (pcm ? ' (the owner adjust some quantity)' : ' (the owner adjusted some quantities)') : '')
      + `\n${ful}\n` + (pcm ? `Thank you well well for buying from ${SHOP.short}!` : `Thank you for shopping with ${SHOP.short}!`);
    addChat({ from: 'bot', agent: 'Order agent', text: msg, why: 'Sent after the owner approved the order.' });
    addLog('Owner', `Approved order #${a.ref} (${money(totals.total)})${changed ? ' with changed quantities' : ''}`, 'approved');
    addLog('Inventory agent', `Updated stock: ${a.lines.map(l => prod(l.id).name + ' −' + l.qty).join(', ')}`, 'automatic');
    completeTask(2);
    inventoryCheck(false);
    commit();
    notify('Confirmation sent to the customer', 'chat', 'See chat');
  }

  function rejectOrder(a) {
    a.status = 'rejected'; a.resolvedAt = Date.now();
    addChat({ from: 'bot', agent: 'Order agent', text: a.pcm ? `Sorry o, we no fit confirm order #${a.ref} now. The owner go message you soon.` : `Sorry, we can't confirm order #${a.ref} right now. The owner will message you shortly.`, why: 'Sent after the owner rejected the order.' });
    addLog('Owner', `Rejected order #${a.ref}`, 'rejected');
    commit();
  }

  function approveRestock(a, card) {
    const v = parseInt(card.querySelector('.qty').value, 10);
    if (isNaN(v) || v < 1 || v > 999) { showCardError(card, 'Enter a quantity between 1 and 999.'); return; }
    const p = prod(a.productId);
    a.qty = v; a.status = 'approved'; a.resolvedAt = Date.now();
    p.stock += v;
    addLog('Owner', `Approved restock of ${v} × ${p.name}${v !== a.suggested ? ` (agent suggested ${a.suggested})` : ''}`, 'approved');
    addLog('Inventory agent', `Restock request sent to ${SHOP.supplier}. In this demo the delivery arrives straight away: ${p.name} now ${p.stock} in stock.`, 'automatic');
    completeTask(3);
    commit();
  }

  function rejectRestock(a) {
    const p = prod(a.productId);
    a.status = 'rejected'; a.resolvedAt = Date.now();
    addLog('Owner', `Rejected the restock suggestion for ${p.name}`, 'rejected');
    completeTask(3);
    commit();
  }

  function sendOwnerReply(a, card) {
    const txt = card.querySelector('textarea').value.trim();
    if (!txt) { showCardError(card, 'Type a reply first.'); return; }
    a.status = 'approved'; a.reply = txt; a.resolvedAt = Date.now();
    addChat({ from: 'owner', text: txt });
    addLog('Owner', 'Replied personally to a customer message', 'sent by owner');
    commit();
    notify('Your reply was sent to the customer', 'chat', 'See chat');
  }

  function approvePromo(a, card) {
    const txt = card.querySelector('textarea').value.trim();
    if (!txt) { showCardError(card, 'The message is empty.'); return; }
    a.text = txt; a.status = 'approved'; a.resolvedAt = Date.now();
    addChat({ from: 'promo', text: txt });
    addLog('Owner', 'Approved promotional message to 24 regular customers (simulated)', 'approved');
    completeTask(4);
    commit();
  }

  function rejectPromo(a) {
    a.status = 'rejected'; a.resolvedAt = Date.now();
    addLog('Owner', 'Rejected the promotion suggested by the insights agent', 'rejected');
    completeTask(4);
    commit();
  }

  function dismissGeneric(a, label) {
    a.status = 'dismissed'; a.resolvedAt = Date.now();
    addLog('Owner', `Dismissed ${label}`, 'dismissed');
    commit();
  }

  function showCardError(card, msg) {
    let e = card.querySelector('.inline-err');
    if (!e) { e = document.createElement('div'); e.className = 'inline-err'; card.querySelector('.actions').before(e); }
    e.textContent = msg;
  }

  // ------------------------------------------------------------- tasks
  function completeTask(n) {
    if (state.tasks[n]) return;
    state.tasks[n] = true;
    openTask = null;
    addLog('System', `Task ${n} completed`);
  }

  // ------------------------------------------------------------- rendering
  function commit() { save(); renderAll(); }

  function renderAll() {
    renderHeader(); renderTasks(); renderChat(); renderApprovals(); renderStock(); renderInsights(); renderLog();
  }

  function renderHeader() {
    const done = Object.values(state.tasks).filter(Boolean).length;
    $('#progressLabel').innerHTML = `<span class="dots">${TASKS.map(t => `<i class="${state.tasks[t.id] ? 'on' : ''}"></i>`).join('')}</span><span>${done} of 4 tasks</span>`;
    $('#progressLabel').setAttribute('aria-label', `Tasks done: ${done} of 4`);
    const open = state.approvals.filter(a => a.status === 'open').length;
    for (const b of [$('#aBadge'), $('#mBadge')]) { b.hidden = !open; b.textContent = open; }
  }

  function currentTask() { return TASKS.find(t => !state.tasks[t.id]); }

  function renderTasks() {
    const cur = currentTask();
    const show = openTask === null ? (cur ? cur.id : null) : openTask;
    $('#taskList').innerHTML = TASKS.map(t => {
      const done = state.tasks[t.id], isCur = cur && cur.id === t.id, isOpen = show === t.id;
      const samples = t.samples && !done ? t.samples.map((m, i) => `<div class="sample"><span class="sample-lang">${i ? 'Pidgin' : 'English'}</span><span class="sample-text">“${esc(m)}”</span><button class="btn small primary" data-sample="${t.id}-${i}">Send this message</button></div>`).join('') : '';
      const go = done || t.samples ? '' : `<button class="btn small primary go" data-go="${t.pane}" data-sub="${t.sub || ''}">Open ${t.sub === 'stock' ? 'the Stock page' : 'the Weekly sales summary'} →</button>`;
      return `<li class="step ${done ? 'done' : ''} ${isCur ? 'current' : ''}">
        <button class="step-head" type="button" data-toggle="${t.id}" aria-expanded="${isOpen}">
          <span class="step-dot">${done ? CHECK : t.id}</span>
          <span class="step-title"><small>Task ${t.id}</small>${t.title}</span>
          <span class="step-state">${done ? 'Done' : isCur ? 'Now' : ''}</span>
        </button>
        ${isOpen ? `<div class="step-body"><p>${t.body}</p>${samples}${go}</div>` : ''}
      </li>`;
    }).join('');
    $('#doneBanner').hidden = !Object.values(state.tasks).every(Boolean);
    $$('#taskList [data-toggle]').forEach(b => b.onclick = () => { const id = +b.dataset.toggle; openTask = show === id ? -1 : id; renderTasks(); });
    $$('#taskList [data-go]').forEach(b => b.onclick = () => { showPane(b.dataset.go); if (b.dataset.sub) showSub(b.dataset.sub); });
    $$('#taskList [data-sample]').forEach(b => b.onclick = () => {
      const [tid, i] = b.dataset.sample.split('-').map(Number);
      showPane('chat');
      sendCustomer(TASKS.find(t => t.id === tid).samples[i]);
    });
  }

  function renderChat() {
    const body = $('#chatBody');
    const nearBottom = body.scrollHeight - body.scrollTop - body.clientHeight < 80;
    body.innerHTML = state.chat.map(m => {
      if (m.from === 'note') return `<div class="day-note">${esc(m.text)}</div>`;
      if (m.from === 'customer') return `<div class="msg out">${esc(m.text)}<span class="meta">${hhmm(m.t)}</span></div>`;
      if (m.from === 'owner') return `<div class="msg in ag-own"><span class="who"><i></i>Owner · personal reply</span>${esc(m.text)}<span class="meta">${hhmm(m.t)}</span></div>`;
      if (m.from === 'promo') return `<div class="msg in ag-ins"><span class="who"><i></i>Offer · approved by the owner</span>${esc(m.text)}<span class="meta">${hhmm(m.t)}</span></div>`;
      return `<div class="msg in ${agCls(m.agent)}"><span class="who"><i></i>${esc(m.agent || 'Assistant')}</span>${esc(m.text)}<span class="meta">${m.ms ? (m.ms / 1000).toFixed(1) + 's reply · ' : ''}${hhmm(m.t)}</span>${m.why ? `<details class="why" data-t="${m.t}" ${openWhy.has(m.t) ? 'open' : ''}><summary>Why this reply?</summary><p>${esc(m.why)}</p></details>` : ''}</div>`;
    }).join('') + (typing ? '<div class="typing" aria-label="Assistant is typing"><span></span><span></span><span></span></div>' : '');
    $$('details.why', body).forEach(d => d.addEventListener('toggle', () => { d.open ? openWhy.add(+d.dataset.t) : openWhy.delete(+d.dataset.t); }));
    if (nearBottom || typing || justSent) body.scrollTop = body.scrollHeight;
    justSent = false;
    const cur = currentTask();
    const order = cur ? [cur.id, 0] : [0];
    const chips = CHIPS.slice().sort((a, b) => rank(a.task) - rank(b.task));
    function rank(t) { const i = order.indexOf(t); return i === -1 ? 9 : i; }
    $('#chips').innerHTML = chips.map(c => `<button class="chip" type="button">${esc(c.text)}</button>`).join('');
    $$('#chips .chip').forEach((b, i) => b.onclick = () => sendCustomer(chips[i].text));
  }

  function approvalCard(a) {
    const open = a.status === 'open';
    const statusTag = open ? '<span class="tag warn">Waiting for you</span>' : `<span class="tag ${a.status === 'approved' ? '' : 'grey'}">${a.status === 'approved' ? 'Approved' : a.status === 'rejected' ? 'Rejected' : 'Dismissed'} ${hhmm(a.resolvedAt)}</span>`;
    if (a.type === 'order') {
      const totals = orderTotals(a.lines, a.fulfilment);
      const fulText = a.fulfilment.mode === 'delivery' ? `Delivery${a.fulfilment.postcode ? ' to ' + esc(a.fulfilment.postcode) : ' (address to be confirmed)'}` : a.fulfilment.mode === 'collection' ? 'Collection from the shop' : 'Not stated: the confirmation will ask the customer';
      const rows = a.lines.map((l, idx) => {
        const p = prod(l.id);
        const warn = open && l.qty > p.stock ? `<div class="inline-warn">Only ${p.stock} in stock</div>` : '';
        return `<tr><td>${esc(p.name)}${warn}</td><td class="num">${open ? `<input class="qty" type="number" min="0" max="999" value="${l.qty}" data-line="${idx}" aria-label="Quantity of ${esc(p.name)}">` : l.qty}</td><td class="num">${money(p.price)}</td></tr>`;
      }).join('');
      const reasons = a.lines.map(l => `“${esc(l.alias)}” → ${esc(prod(l.id).name)}, quantity ${l.explicit ? l.requested : '1 (no number given, so 1 assumed)'}`).join('; ');
      return `<div class="card ag-ord ${open ? '' : 'resolved'}" data-id="${a.id}">
        <div class="card-top"><div><span class="agent-chip"><i></i>Order agent</span><span class="card-type">Order #${a.ref}</span></div>${statusTag}</div>
        <div class="field-label">Customer wrote (${a.pcm ? 'Pidgin' : 'English'})</div><div class="quote">${esc(a.customerText)}</div>
        <div class="field-label">Proposed order</div>
        <table><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Price</th></tr></thead><tbody>${rows}</tbody></table>
        <p class="reason">${fulText}. Subtotal ${money(totals.sub)}${totals.fee ? ` + delivery ${money(totals.fee)}` : ''} = <b>${money(totals.total)}</b></p>
        <div class="field-label">Why the agent proposed this</div><p class="reason">${reasons}.${a.unavailable.length ? ` Left out because out of stock: ${esc(a.unavailable.join(', '))}.` : ''}</p>
        ${open ? `<div class="actions"><button class="btn primary" data-act="approve">Approve and confirm to customer</button><button class="btn danger" data-act="reject">Reject</button></div>` : ''}
      </div>`;
    }
    if (a.type === 'restock') {
      const p = prod(a.productId);
      return `<div class="card ag-inv ${open ? '' : 'resolved'}" data-id="${a.id}">
        <div class="card-top"><div><span class="agent-chip"><i></i>Inventory agent</span><span class="card-type">Low-stock alert</span></div>${statusTag}</div>
        <p><b>${esc(p.name)}</b> is down to <b>${a.stockAtAlert}</b> (alert level ${p.threshold}).</p>
        <div class="field-label">Proposed action</div>
        <p class="reason">Reorder ${open ? `<input class="qty" type="number" min="1" max="999" value="${a.qty}" aria-label="Reorder quantity"> ` : `<b>${a.qty}</b> `}from ${esc(SHOP.supplier)}.</p>
        <div class="field-label">Why</div>
        <p class="reason">You sell about ${a.forecast.toFixed(1)} a week (forecast from the last 8 weeks). ${a.suggested} covers about two weeks of sales plus a safety buffer of ${p.threshold}.</p>
        ${open ? `<div class="actions"><button class="btn primary" data-act="approve">Approve restock</button><button class="btn danger" data-act="reject">Reject</button></div>` : ''}
      </div>`;
    }
    if (a.type === 'handoff') {
      return `<div class="card ag-enq ${open ? '' : 'resolved'}" data-id="${a.id}">
        <div class="card-top"><div><span class="agent-chip"><i></i>Enquiry agent</span><span class="card-type">A customer needs you</span></div>${statusTag}</div>
        <div class="field-label">Customer wrote</div><div class="quote">${esc(a.customerText)}</div>
        <div class="field-label">Why it came to you</div><p class="reason">This looks like a complaint, a change, or something the assistant wasn't sure about, so it didn't answer on its own.</p>
        ${open ? `<div class="field-label">Your reply</div><textarea placeholder="Type your reply to the customer" maxlength="400">${a.pcm ? 'Sorry about that o. Make I check am and get back to you today.' : "I'm sorry about that. Let me check and get back to you today."}</textarea>
        <div class="actions"><button class="btn primary" data-act="approve">Send reply</button><button class="btn" data-act="dismiss">Dismiss</button></div>` : (a.reply ? `<div class="field-label">You replied</div><div class="quote">${esc(a.reply)}</div>` : '')}
      </div>`;
    }
    if (a.type === 'promo') {
      return `<div class="card ag-ins ${open ? '' : 'resolved'}" data-id="${a.id}">
        <div class="card-top"><div><span class="agent-chip"><i></i>Insights agent</span><span class="card-type">Suggested action: a promotion</span></div>${statusTag}</div>
        <div class="field-label">Proposed action</div><p class="reason">Send this promotion to 24 regular customers (fictional). You can edit the wording before approving.</p>
        ${open ? `<textarea maxlength="400">${esc(a.text)}</textarea>` : `<div class="quote">${esc(a.text)}</div>`}
        <div class="field-label">Why</div><p class="reason">${esc(a.why)}</p>
        ${open ? `<div class="actions"><button class="btn primary" data-act="approve">Approve and send</button><button class="btn danger" data-act="reject">Reject</button></div>` : ''}
      </div>`;
    }
    return '';
  }

  function renderApprovals() {
    const open = state.approvals.filter(a => a.status === 'open');
    const done = state.approvals.filter(a => a.status !== 'open').sort((x, y) => y.resolvedAt - x.resolvedAt);
    $('#approvals').innerHTML =
      `<p class="muted">The agents ask you before anything that affects customers or stock. Each request shows what they saw, what they propose and why.</p>`
      + (open.length ? open.map(approvalCard).join('') : '<div class="empty">Nothing waiting for approval. New orders, low-stock alerts and messages for you will appear here.</div>')
      + (done.length ? `<details><summary>Earlier decisions (${done.length})</summary>${done.map(approvalCard).join('')}</details>` : '');
    bindCards($('#approvals'));
  }

  function bindCards(container) {
    $$('.card[data-id]', container).forEach(card => {
      const a = state.approvals.find(x => x.id === +card.dataset.id);
      if (!a) return;
      card.querySelectorAll('[data-act]').forEach(btn => btn.onclick = () => {
        const act = btn.dataset.act;
        if (a.type === 'order') act === 'approve' ? approveOrder(a, card) : rejectOrder(a);
        else if (a.type === 'restock') act === 'approve' ? approveRestock(a, card) : rejectRestock(a);
        else if (a.type === 'handoff') act === 'approve' ? sendOwnerReply(a, card) : dismissGeneric(a, 'a customer message');
        else if (a.type === 'promo') act === 'approve' ? approvePromo(a, card) : rejectPromo(a);
      });
    });
  }

  // Open items of a type first; otherwise the most recent decision, so the outcome stays visible
  function cardsOfType(type) {
    const all = state.approvals.filter(a => a.type === type);
    const open = all.filter(a => a.status === 'open');
    if (open.length) return open;
    return all.filter(a => a.status !== 'open').sort((x, y) => y.resolvedAt - x.resolvedAt).slice(0, 1);
  }

  function renderStock() {
    const max = Math.max(...state.products.map(p => p.stock), 1);
    const rows = state.products.map(p => {
      const cls = p.stock <= 0 ? 'out' : p.stock <= p.threshold ? 'low' : '';
      const tag = p.stock <= 0 ? '<span class="tag bad">⛔ Out</span>' : p.stock <= p.threshold ? '<span class="tag warn">⚠ Low</span>' : '<span class="tag">✓ OK</span>';
      return `<tr><td>${esc(p.name)}</td><td class="num">${money(p.price)}</td><td class="num"><span class="stock-bar ${cls}"><span style="width:${Math.min(100, p.stock / max * 100)}%"></span></span>${p.stock}</td><td class="num">${p.threshold}</td><td>${tag}</td></tr>`;
    }).join('');
    const alerts = cardsOfType('restock');
    $('#stock').innerHTML = `<h3>Low-stock alerts from the inventory agent</h3>
      ${alerts.length ? alerts.map(approvalCard).join('') : '<div class="empty">No low-stock alerts right now.</div>'}
      <h3 style="margin-top:1.2rem">All stock</h3>
      <p class="muted">Live stock levels. The inventory agent updates these when you approve orders or restocks, and raises an alert when an item reaches its alert level.</p>
      <div class="table-wrap"><table><thead><tr><th>Product</th><th class="num">Price</th><th class="num">In stock</th><th class="num">Alert at</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    bindCards($('#stock'));
  }

  function weekLabels() {
    // last 8 full weeks ending last Sunday
    const d = new Date(); d.setHours(0, 0, 0, 0);
    const lastSun = new Date(d); lastSun.setDate(d.getDate() - ((d.getDay() + 7) % 7 || 7));
    const out = [];
    for (let i = 7; i >= 0; i--) {
      const mon = new Date(lastSun); mon.setDate(lastSun.getDate() - 6 - i * 7);
      out.push(mon.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }));
    }
    return out;
  }

  function renderInsights() {
    const P = state.products;
    const weeks = weekLabels();
    const rev = weeks.map((_, w) => P.reduce((s, p) => s + p.hist[w] * p.price, 0));
    const last = rev[7], prev = rev[6];
    const change = (last - prev) / prev * 100;
    const units = P.reduce((s, p) => s + p.hist[7], 0);
    const fc = P.map(p => ({ p, f: forecast(p.hist), last: p.hist[7], prev: p.hist[6], trend: (p.hist[7] + p.hist[6]) - (p.hist[1] + p.hist[0]) }));
    const fcRev = fc.reduce((s, x) => s + x.f * x.p.price, 0);
    const top = fc.slice().sort((a, b) => b.last * b.p.price - a.last * a.p.price).slice(0, 3);
    const rising = fc.filter(x => x.trend >= 4).sort((a, b) => b.trend - a.trend);
    const falling = fc.filter(x => x.trend <= -4).sort((a, b) => a.trend - b.trend);
    const lowCover = fc.filter(x => x.p.stock < x.f * 1.2);

    // chart
    const W = 560, H = 220, padL = 44, padB = 26, padT = 12;
    const vals = rev.concat([fcRev]);
    const maxV = Math.ceil(Math.max(...vals) / 100) * 100;
    const bw = (W - padL) / vals.length;
    const y = v => padT + (H - padT - padB) * (1 - v / maxV);
    let grid = '';
    for (let g = 0; g <= 4; g++) { const v = maxV * g / 4; grid += `<line class="grid" x1="${padL}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${padL - 6}" y="${y(v) + 4}" text-anchor="end">£${Math.round(v)}</text>`; }
    const bars = vals.map((v, i) => {
      const x = padL + i * bw + bw * 0.18, w = bw * 0.64, top = y(v), h = H - padB - top;
      const isF = i === 8;
      const label = isF ? 'Next week (forecast)' : `w/c ${weeks[i]}`;
      const path = `M${x},${H - padB} V${top + 4} Q${x},${top} ${x + 4},${top} H${x + w - 4} Q${x + w},${top} ${x + w},${top + 4} V${H - padB} Z`;
      return `<path d="${path}" fill="${isF ? 'url(#hatch)' : 'var(--leaf)'}" ${isF ? 'stroke="var(--leaf)" stroke-width="1.5" stroke-dasharray="4 3"' : ''}/>
        <rect x="${padL + i * bw}" y="${padT}" width="${bw}" height="${H - padT - padB}" fill="transparent" data-tip="${label}: ${money(v)}"/>
        <text class="axis" x="${x + w / 2}" y="${H - 8}" text-anchor="middle">${isF ? 'Next' : weeks[i]}</text>`;
    }).join('');
    const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Weekly revenue for the last 8 weeks and next week's forecast">
      <defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#e3f1e9"/><line x1="0" y1="0" x2="0" y2="6" stroke="#1f7a55" stroke-width="2"/></pattern></defs>
      ${grid}<line x1="${padL}" x2="${W}" y1="${H - padB}" y2="${H - padB}" stroke="#c9cfcb"/>${bars}</svg>`;

    const arrow = d => d > 0 ? `<span class="trend-up">▲ ${d}</span>` : d < 0 ? `<span class="trend-down">▼ ${-d}</span>` : '<span>–</span>';
    const rows = fc.slice().sort((a, b) => b.f * b.p.price - a.f * a.p.price).map(x => {
      const cover = x.f > 0 ? x.p.stock / x.f : 99;
      return `<tr><td>${esc(x.p.name)}</td><td class="num">${x.last}</td><td class="num">${arrow(x.last - x.prev)}</td><td class="num">${x.f.toFixed(1)}</td><td class="num">${x.p.stock}</td><td class="num">${cover < 1 ? `<span class="trend-down">${cover.toFixed(1)} wk</span>` : cover.toFixed(1) + ' wk'}</td></tr>`;
    }).join('');

    const liveUnits = Object.values(state.liveSales).reduce((s, n) => s + n, 0);
    const slow = falling[0];
    const promos = cardsOfType('promo');

    $('#insights').innerHTML = `
      <p class="muted">Weekly summary for w/c ${weeks[7]} (last full week), written by the insights agent from the shop's sales records.</p>
      <div class="kpis">
        <div class="kpi"><div class="label">Revenue last week</div><div class="value">${money(last)}</div><div class="delta">${change >= 0 ? '▲' : '▼'} ${Math.abs(change).toFixed(0)}% vs week before</div></div>
        <div class="kpi"><div class="label">Items sold</div><div class="value">${units}</div><div class="delta">across ${P.length} products</div></div>
        <div class="kpi"><div class="label">Best seller (by £)</div><div class="value" style="font-size:1rem">${esc(top[0].p.name)}</div><div class="delta">${money(top[0].last * top[0].p.price)} last week</div></div>
        <div class="kpi"><div class="label">Forecast next week</div><div class="value">${money(fcRev)}</div><div class="delta">estimate, not a promise</div></div>
      </div>
      <div class="summary"><strong>This week in plain words</strong>
        <p>Sales were ${money(last)}, ${change >= 0 ? 'up' : 'down'} ${Math.abs(change).toFixed(0)}% on the week before. Your top earners were ${top.map(t => esc(t.p.name)).join(', ')}.</p>
        ${rising.length ? `<p>Demand is rising for ${rising.slice(0, 3).map(t => esc(t.p.name)).join(' and ')} (likely the festive season), so keep enough in stock.</p>` : ''}
        ${slow ? `<p>${esc(slow.p.name)} has been selling less for several weeks (${slow.p.hist[0]} → ${slow.p.hist[7]} a week). I've suggested a small promotion at the bottom of this summary for you to approve or reject.</p>` : ''}
        ${lowCover.length ? `<p>Stock may run out in about a week or less for: ${lowCover.map(t => esc(t.p.name)).join(', ')}.</p>` : ''}
        ${liveUnits ? `<p>Since Monday, orders you approved in this demo added ${liveUnits} item${liveUnits > 1 ? 's' : ''} (${money(state.liveRevenue)}).</p>` : ''}
      </div>
      <h3>Weekly revenue</h3>
      <div class="chart-wrap" id="chartWrap">${svg}<div class="chart-tip" hidden></div></div>
      <h3>Demand forecast by product</h3>
      <div class="table-wrap"><table><thead><tr><th>Product</th><th class="num">Sold last wk</th><th class="num">Change</th><th class="num">Forecast next wk</th><th class="num">In stock</th><th class="num">Stock lasts</th></tr></thead><tbody>${rows}</tbody></table></div>
      <details><summary>How the forecast works</summary>
        <p>The insights agent uses <b>simple exponential smoothing</b>: next week's forecast is a weighted average of past weeks, where each week counts half as much as the week after it (smoothing factor 0.5). Recent weeks therefore matter most. It suits short, up-and-down sales records, but it cannot know about events it hasn't seen, such as a sudden rush or a supplier delay, so treat it as a guide.</p>
      </details>
      <h3 style="margin-top:1.2rem">Action suggested by the insights agent</h3>
      <p class="muted">Nothing is sent to customers unless you approve it.</p>
      ${promos.map(approvalCard).join('')}`;
    bindCards($('#insights'));

    const wrap = $('#chartWrap'), tip = wrap.querySelector('.chart-tip');
    wrap.querySelectorAll('[data-tip]').forEach(r => {
      r.addEventListener('mouseenter', () => { tip.hidden = false; tip.textContent = r.dataset.tip; });
      r.addEventListener('mousemove', e => { const b = wrap.getBoundingClientRect(); tip.style.left = (e.clientX - b.left) + 'px'; tip.style.top = (e.clientY - b.top) + 'px'; });
      r.addEventListener('mouseleave', () => { tip.hidden = true; });
      r.addEventListener('click', e => { const b = wrap.getBoundingClientRect(); tip.hidden = false; tip.textContent = r.dataset.tip; tip.style.left = (e.clientX - b.left) + 'px'; tip.style.top = (e.clientY - b.top) + 'px'; });
    });
  }

  function renderLog() {
    $('#log').innerHTML = `<p class="muted">Everything the agents and you have done, newest first.</p>` + state.log.map(l =>
      `<div class="log-row ${agCls(l.agent)}"><time>${hhmm(l.t)}</time><span class="log-dot"></span><div><b>${esc(l.agent)}</b> ${esc(l.text)}${l.status ? ` <span class="tag ${l.status.includes('waiting') ? 'warn' : l.status === 'rejected' || l.status === 'dismissed' ? 'grey' : ''}">${esc(l.status)}</span>` : ''}</div></div>`).join('');
  }

  // ------------------------------------------------------------- navigation
  function showPane(name) {
    $('#toast').hidden = true;
    $$('.mobile-tabs button').forEach(b => b.classList.toggle('active', b.dataset.pane === name));
    $$('.pane').forEach(p => p.classList.toggle('active', p.dataset.pane === name));
    fitChat();
    if (name === 'chat') { const b = $('#chatBody'); b.scrollTop = b.scrollHeight; if (window.innerWidth > 1100) $('#chatText').focus(); }
    if (window.innerWidth <= 1100) window.scrollTo({ top: 0 });
  }
  // On narrow screens, make the chat fill exactly the visible space so the input stays on screen
  function fitChat() {
    const pane = $('.pane-chat');
    if (window.innerWidth > 1100) { pane.style.height = ''; return; }
    const top = $('.topbar').offsetHeight, nav = $('.mobile-tabs').offsetHeight;
    pane.style.height = Math.max(380, window.innerHeight - top - nav - 40) + 'px';
  }
  function showSub(name) {
    $('#toast').hidden = true;
    if (window.innerWidth <= 1100) showPane('owner');
    $$('.subtabs button').forEach(b => b.classList.toggle('active', b.dataset.sub === name));
    $$('.sub').forEach(s => { s.hidden = s.dataset.sub !== name; });
    $('.pane-owner').scrollTop = 0;
  }
  function paneVisible(name) {
    const el = $(`.pane[data-pane="${name}"]`);
    return el && el.offsetParent !== null;
  }

  let toastTimer;
  function notify(text, target, btnLabel) {
    // only nudge when the target isn't already on screen
    if (target === 'approvals' && paneVisible('owner') && !$('#approvals').hidden) return;
    if (target === 'chat' && paneVisible('chat')) return;
    const t = $('#toast');
    t.innerHTML = `<span>${esc(text)}</span><button type="button">${btnLabel || 'Open'}</button>`;
    t.hidden = false;
    t.querySelector('button').onclick = () => { t.hidden = true; target === 'chat' ? showPane('chat') : showSub('approvals'); };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 5000);
  }

  // ------------------------------------------------------------- chat sending
  let typing = false, busy = false, justSent = false;
  function sendCustomer(text) {
    text = text.trim();
    if (!text || busy) return;
    busy = true; justSent = true;
    addChat({ from: 'customer', text });
    $('#chatText').value = '';
    typing = true; save(); renderChat();
    const started = performance.now();
    const delay = 700 + Math.min(900, text.length * 12) + Math.random() * 400;
    setTimeout(() => {
      let res;
      try { res = respond(text); }
      catch (e) { console.error(e); res = { agent: 'Assistant', reply: "Sorry, something went wrong on my side. I've passed your message to the owner.", why: 'Error fallback.' }; }
      typing = false; busy = false; justSent = true;
      addChat({ from: 'bot', agent: res.agent, text: res.reply, why: res.why, ms: Math.round(performance.now() - started) });
      commit();
    }, delay);
  }

  // ------------------------------------------------------------- boot
  function startApp() {
    $('#login').hidden = true;
    $('#app').hidden = false;
    load();
    $('#shopName').textContent = SHOP.name;
    $('#chatShopName').textContent = SHOP.name;
    renderAll();
    if (!localStorage.getItem('quickdemo-help-seen')) { try { $('#helpDialog').showModal(); } catch (e) { /* old browser */ } localStorage.setItem('quickdemo-help-seen', '1'); }
  }

  function init() {
    $$('.mobile-tabs button').forEach(b => b.onclick = () => showPane(b.dataset.pane));
    $$('.subtabs button').forEach(b => b.onclick = () => showSub(b.dataset.sub));
    window.addEventListener('resize', fitChat);
    $('#chatForm').onsubmit = e => { e.preventDefault(); sendCustomer($('#chatText').value); };
    $('#helpBtn').onclick = () => $('#helpDialog').showModal();
    $('#resetBtn').onclick = () => {
      if (!confirm('Reset the demo? This clears the chat, orders and your task progress.')) return;
      freshState(); save(); renderAll(); showPane('tasks'); showSub('approvals');
    };
    $('#loginForm').onsubmit = e => {
      e.preventDefault();
      const u = $('#loginUser').value.trim().toLowerCase(), p = $('#loginPass').value.trim();
      if (u === DEMO_USER && p === DEMO_PASS) { sessionStorage.setItem(AUTH_KEY, '1'); startApp(); }
      else $('#loginError').hidden = false;
    };
    if (sessionStorage.getItem(AUTH_KEY) === '1') startApp();
    else $('#login').hidden = false;
  }

  document.addEventListener('DOMContentLoaded', init);
})();
