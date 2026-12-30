/* Motor de solitarios de Arcade Perdido (Arcade.paciencia).
   Cada variante (herramientas/src/<id>.js con «// @cartas») describe sus montones y sus reglas; el motor pone el resto:
   tocar para mover solo, arrastrar, deshacer, pista, demo, final automático, cartas dibujadas y la cascada al ganar.

   Estado: st.p[i] = lista de cartas del montón i (n = carta boca arriba, n + 1000 = boca abajo); carta: baraja·52 + palo·13 + (número − 1).
   Montones (V.piles): { k: 'stock' | 'waste' | 'found' | 'tab' | 'cell' | 'res' | 'grid' | 'disc', ... }
   Reglas: V.found = { base, step, suit: 'suit'|'any', wrap, mode: 'build'|'updown'|'run' }   V.tab = { build: 'alt'|'suit'|'any'|'none'|'free',
     dir, wrap, move: 'one'|'seq'|'any'|'run', empty: 'any'|'K'|'none', from: ['waste'] }   V.stock = { to: 'waste'|'tab'|'found', n, redeals } */
(function () {
  const A = Arcade, T = A.T;
  const SUIT = ['♠', '♥', '♦', '♣'], RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const DOWN = 1000;
  const card = (x) => x >= DOWN ? x - DOWN : x, isUp = (x) => x < DOWN;
  const S = (x) => ((card(x) % 52) / 13) | 0, R = (x) => card(x) % 13 + 1, RED = (x) => { const s = S(x); return s === 1 || s === 2; };
  const wrap13 = (r) => ((r - 1 + 13 * 4) % 13) + 1;
  A.cartas = { S, R, RED, SUIT, RANK, DOWN, card, isUp };

  /* ---------- palos dibujados a mano (vectores): nítidos a cualquier tamaño y iguales en todos los dispositivos ---------- */
  function suitPath(x, su) {   // en una caja de 1×1 centrada en 0,0 (0 picas, 1 corazones, 2 rombos, 3 tréboles)
    x.beginPath();
    if (su === 1) { x.moveTo(0, 0.44); x.bezierCurveTo(-0.6, 0.02, -0.52, -0.46, -0.24, -0.44); x.bezierCurveTo(-0.08, -0.43, 0, -0.32, 0, -0.2); x.bezierCurveTo(0, -0.32, 0.08, -0.43, 0.24, -0.44); x.bezierCurveTo(0.52, -0.46, 0.6, 0.02, 0, 0.44); }
    else if (su === 2) { x.moveTo(0, -0.48); x.quadraticCurveTo(0.14, -0.2, 0.36, 0); x.quadraticCurveTo(0.14, 0.2, 0, 0.48); x.quadraticCurveTo(-0.14, 0.2, -0.36, 0); x.quadraticCurveTo(-0.14, -0.2, 0, -0.48); }
    else if (su === 0) { x.moveTo(0, -0.47); x.bezierCurveTo(0.2, -0.24, 0.58, -0.06, 0.48, 0.18); x.bezierCurveTo(0.4, 0.37, 0.14, 0.36, 0.04, 0.22); x.quadraticCurveTo(0.06, 0.38, 0.16, 0.47); x.lineTo(-0.16, 0.47); x.quadraticCurveTo(-0.06, 0.38, -0.04, 0.22); x.bezierCurveTo(-0.14, 0.36, -0.4, 0.37, -0.48, 0.18); x.bezierCurveTo(-0.58, -0.06, -0.2, -0.24, 0, -0.47); }
    else { const c = (cx, cy) => { x.moveTo(cx + 0.21, cy); x.arc(cx, cy, 0.21, 0, Math.PI * 2); }; c(0, -0.22); c(-0.24, 0.07); c(0.24, 0.07); x.moveTo(-0.08, -0.04); x.lineTo(0.08, -0.04); x.lineTo(0.1, 0.12); x.lineTo(-0.1, 0.12); x.closePath(); x.moveTo(-0.04, 0.12); x.quadraticCurveTo(-0.03, 0.36, -0.17, 0.47); x.lineTo(0.17, 0.47); x.quadraticCurveTo(0.03, 0.36, 0.04, 0.12); x.closePath(); }
  }
  A.drawSuit = (x, su, cx, cy, size, color, rot) => {
    x.save(); x.translate(cx, cy); if (rot) x.rotate(rot); x.scale(size, size); suitPath(x, su); x.fillStyle = color; x.fill('nonzero'); x.restore();
  };
  // corona pequeña (rey) o diadema (reina) para las figuras
  function crown(x, cx, cy, w, color, queen) {
    x.save(); x.translate(cx, cy); x.scale(w, w); x.beginPath();
    if (queen) { x.moveTo(-0.5, 0.2); x.quadraticCurveTo(-0.35, -0.2, -0.25, 0.02); x.quadraticCurveTo(0, -0.5, 0.25, 0.02); x.quadraticCurveTo(0.35, -0.2, 0.5, 0.2); x.closePath(); }
    else { x.moveTo(-0.5, 0.22); x.lineTo(-0.5, -0.22); x.lineTo(-0.25, 0.02); x.lineTo(0, -0.34); x.lineTo(0.25, 0.02); x.lineTo(0.5, -0.22); x.lineTo(0.5, 0.22); x.closePath(); }
    x.fillStyle = color; x.fill(); x.fillStyle = '#fff8e1'; for (const px of queen ? [0] : [-0.5, 0, 0.5]) { x.beginPath(); x.arc(px, queen ? -0.28 : px === 0 ? -0.36 : -0.24, 0.07, 0, 7); x.fill(); }
    x.restore();
  }
  A.cardStyle = { red: '#c8102e', black: '#15171c', gold: '#b08d3a', crown };

  /* ---------- A.baraja: cartas sueltas para juegos de mesa (francesa 'fr' o española 'es') ----------
     carta = { k: 'es' | 'fr', s: palo 0..3, r: número (es: 1-7, 10-12 · fr: 1-13) } */
  A.baraja = (function () {
    const ES = ['🪙', '🏆', '🗡️', '🪵'], ESC = ['#c98a00', '#c2255c', '#1864ab', '#2b8a3e'], FRS = ['♠', '♥', '♦', '♣'];
    const ESN = [T('oros', 'coins'), T('copas', 'cups'), T('espadas', 'swords'), T('bastos', 'clubs')];
    const FIG = { es: { 10: '🧑', 11: '🏇', 12: '🤴' }, fr: { 11: '🤵', 12: '👸', 13: '🤴' } };
    const RK = { es: { 10: T('S', 'J'), 11: T('C', 'Kn'), 12: 'R' }, fr: { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' } };
    const PIP = [[], [[0.5, 0.5]], [[0.5, 0.27], [0.5, 0.73]], [[0.5, 0.22], [0.5, 0.5], [0.5, 0.78]], [[0.3, 0.28], [0.7, 0.28], [0.3, 0.72], [0.7, 0.72]], [[0.3, 0.26], [0.7, 0.26], [0.5, 0.5], [0.3, 0.74], [0.7, 0.74]], [[0.3, 0.22], [0.7, 0.22], [0.3, 0.5], [0.7, 0.5], [0.3, 0.78], [0.7, 0.78]], [[0.3, 0.2], [0.7, 0.2], [0.5, 0.36], [0.3, 0.52], [0.7, 0.52], [0.3, 0.8], [0.7, 0.8]]];
    const SF = 'Georgia,"Times New Roman",serif', cache = new Map();
    const red = (c) => c.k === 'fr' && (c.s === 1 || c.s === 2);
    const col = (c) => (c.k === 'es' ? ESC[c.s] : red(c) ? '#d6336c' : '#1f2340');
    const sym = (c) => (c.k === 'es' ? ES[c.s] : FRS[c.s]);
    const rank = (c) => (RK[c.k][c.r] || String(c.r));
    function canvas(w, h) { const dpr = A.dpr, cv = document.createElement('canvas'); cv.width = Math.ceil((w + 4) * dpr); cv.height = Math.ceil((h + 6) * dpr); const x = cv.getContext('2d'); x.scale(dpr, dpr); x.translate(1, 1); return [cv, x]; }
    function paint(c, w, h) {
      const [cv, x] = canvas(w, h), r = w * 0.1, cl = col(c);
      x.fillStyle = 'rgba(0,0,0,.28)'; A.rr(x, 0.5, 2.2, w, h, r); x.fill();
      const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#f1ece2'); x.fillStyle = gr; A.rr(x, 0, 0, w, h, r); x.fill();
      if (c.k === 'es') { x.strokeStyle = cl; x.lineWidth = Math.max(1.5, w * 0.035); A.rr(x, w * 0.05, w * 0.05, w * 0.9, h - w * 0.1, r * 0.7); x.stroke(); }
      else { x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 1; A.rr(x, 0, 0, w, h, r); x.stroke(); }
      const fs = Math.max(10, w * 0.28), fig = FIG[c.k][c.r];
      A.txt(x, rank(c), w * 0.1, fs * 0.66, fs, cl, 'left', 900, null, SF);
      if (c.k === 'fr') A.txt(x, sym(c), w * 0.9, fs * 0.62, fs * 0.8, cl, 'right', 900, null, SF); else A.emoji(x, sym(c), w * 0.8, fs * 0.66, fs * 0.75);
      const top = h * 0.3, hh = h * 0.64;
      if (fig) {
        const fx = w * 0.14, fy = top, fw = w - fx * 2, fh = hh - h * 0.04;
        const g2 = x.createLinearGradient(0, fy, 0, fy + fh); g2.addColorStop(0, '#fff4e6'); g2.addColorStop(1, '#ffd8a8'); x.fillStyle = g2; A.rr(x, fx, fy, fw, fh, w * 0.06); x.fill(); x.strokeStyle = cl; x.lineWidth = Math.max(1, w * 0.025); x.stroke();
        A.emoji(x, fig, w / 2, fy + fh * 0.45, Math.min(fw, fh) * 0.62);
        if (c.k === 'es') A.emoji(x, sym(c), w * 0.72, fy + fh * 0.84, w * 0.22);
      } else if (c.k === 'es' && c.r <= 7 && w >= 44 && c.r > 1) {
        const sz = w * (c.r > 5 ? 0.2 : 0.24); for (const [a, b] of PIP[c.r]) A.emoji(x, sym(c), w * (0.12 + a * 0.76), top + b * hh * 0.92, sz);
      } else if (c.k === 'es') A.emoji(x, sym(c), w / 2, top + hh * 0.46, w * (c.r === 1 ? 0.58 : 0.42));
      else A.txt(x, sym(c), w / 2, top + hh * 0.46, w * 0.55, cl, 'center', 900, null, SF);
      if (c.k === 'es' && c.r > 1 && c.r <= 7 && w < 44) A.txt(x, '×' + c.r, w / 2, h * 0.9, w * 0.2, cl, 'center', 900);
      return cv;
    }
    function paintBack(w, h, c1, c2, em) {
      const [cv, x] = canvas(w, h), r = w * 0.1;
      x.fillStyle = 'rgba(0,0,0,.28)'; A.rr(x, 0.5, 2.2, w, h, r); x.fill();
      const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, c1); gr.addColorStop(1, c2); x.fillStyle = gr; A.rr(x, 0, 0, w, h, r); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = Math.max(1.5, w * 0.04); A.rr(x, w * 0.08, w * 0.08, w * 0.84, h - w * 0.16, r * 0.6); x.stroke();
      x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.arc(w / 2, h / 2, w * 0.24, 0, 7); x.fill(); A.emoji(x, em, w / 2, h / 2, w * 0.3);
      return cv;
    }
    function blit(ctx, cv, x, y, w, o) {
      ctx.save();
      if (o && o.flip != null && o.flip < 1) { ctx.translate(x + w / 2, 0); ctx.scale(Math.max(0.04, Math.abs(o.flip * 2 - 1)), 1); ctx.translate(-(x + w / 2), 0); }
      if (o && o.rot) { ctx.translate(x + w / 2, y + cv.height / A.dpr / 2); ctx.rotate(o.rot); ctx.translate(-(x + w / 2), -(y + cv.height / A.dpr / 2)); }
      if (o && o.alpha != null) ctx.globalAlpha = o.alpha;
      ctx.drawImage(cv, x - 1, y - 1, cv.width / A.dpr, cv.height / A.dpr); ctx.restore();
    }
    function ring(ctx, x, y, w, h, color) { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.shadowColor = color; ctx.shadowBlur = 12; A.rr(ctx, x, y, w, h, w * 0.1); ctx.stroke(); ctx.restore(); }
    return {
      ES, ESN, sym, rank, col,
      deck(k) { const out = [], rs = k === 'es' ? [1, 2, 3, 4, 5, 6, 7, 10, 11, 12] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]; for (let s = 0; s < 4; s++) for (const r of rs) out.push({ k, s, r, id: k + s + '_' + r }); return out; },
      name(c) { return c.k === 'es' ? ({ 1: T('As', 'Ace'), 10: T('Sota', 'Jack'), 11: T('Caballo', 'Knight'), 12: T('Rey', 'King') }[c.r] || String(c.r)) + T(' de ', ' of ') + ESN[c.s] : rank(c) + FRS[c.s]; },
      draw(ctx, c, x, y, w, h, o = {}) {
        const key = (o.back || !c ? 'B' + (o.backCol || '') : c.id) + '@' + Math.round(w * 10) + 'x' + Math.round(h * 10);
        let cv = cache.get(key); if (!cv) { cv = o.back || !c ? paintBack(w, h, (o.backCol || ['#c92a2a', '#7a1010'])[0], (o.backCol || ['#c92a2a', '#7a1010'])[1], o.backEmoji || '🃏') : paint(c, w, h); cache.set(key, cv); if (cache.size > 400) cache.delete(cache.keys().next().value); }
        blit(ctx, cv, x, y, w, o);
        if (o.glow) ring(ctx, x, y, w, h, o.glow);
        if (o.dim) { ctx.fillStyle = 'rgba(20,10,40,.4)'; A.rr(ctx, x, y, w, h, w * 0.1); ctx.fill(); }
      },
    };
  })();

  A.paciencia = function (V) {
    // las reglas son los mismos objetos de la variante: su init(lv) puede cambiarlas según el nivel
    const F = V.found = Object.assign({ base: 1, step: 1, suit: 'suit', wrap: false, mode: 'build' }, V.found || {});
    let TB = V.tab = Object.assign({ build: 'alt', dir: -1, wrap: false, move: 'seq', empty: 'any', from: null }, V.tab || {});
    const ST = V.stock = Object.assign({ to: 'waste', n: 1, redeals: Infinity }, V.stock || {});

    /* ---------- reglas (sobre un estado st y la lista de montones D) ---------- */
    const kinds = (D, k) => D.reduce((o, d, i) => (d.k === k && o.push(i), o), []);
    const top = (st, i) => { const p = st.p[i]; return p.length ? p[p.length - 1] : null; };
    function freeGrid(st, D, i) { const d = D[i]; return !d.cov || d.cov.every((j) => !st.p[j].length); }
    // reglas propias de un montón (d.tb), para mesas con dos partes (Batsford, Antares, Wave Motion…)
    const TB0 = TB, tbOf = (d) => (d && d.tb ? d.tbx || (d.tbx = Object.assign({}, TB0, d.tb)) : TB0);
    const withTB = (d, fn) => { if (!d || !d.tb) return fn(); const sv = TB; TB = tbOf(d); try { return fn(); } finally { TB = sv; } };
    function fitsTab(c, on) {
      if (TB.build === 'free') return true; if (TB.build === 'none') return false; if (TB.build === 'rank') return R(c) === R(on);
      let want = R(on) + TB.dir; if (TB.wrap) want = wrap13(want);
      if (R(c) !== want) { if (!TB.updown) return false; let w2 = R(on) - TB.dir; if (TB.wrap) w2 = wrap13(w2); if (R(c) !== w2) return false; }
      if (TB.build === 'alt') return RED(c) !== RED(on);
      if (TB.build === 'suit') return S(c) === S(on);
      if (TB.build === 'color') return RED(c) === RED(on);
      if (TB.build === 'notsuit') return S(c) !== S(on);
      return true;
    }
    const seqOK = (cs, run) => cs.every((x, k) => isUp(x) && (k === 0 || (run ? R(x) === R(cs[k - 1]) - 1 && (run === 'alt' ? RED(x) !== RED(cs[k - 1]) : run === 'color' ? RED(x) === RED(cs[k - 1]) : S(x) === S(cs[k - 1])) : fitsTab(x, cs[k - 1]))));
    function fBase(st, D, i) { const b = st.fb != null ? st.fb : F.base; return Array.isArray(b) ? b[D[i].fi] : b; }
    function fStep(D, i) { return Array.isArray(F.step) ? F.step[D[i].fi] : F.step; }
    function fitsFound(st, D, i, cs) {
      const p = st.p[i];
      if (F.mode === 'run') return cs.length === 13 && R(cs[0]) === 13 && seqOK(cs, F.run || true) && !p.length;
      if (cs.length !== 1) return false; const c = cs[0];
      if (F.mode === 'updown') { if (!p.length) return true; const t = p[p.length - 1], d = Math.abs(R(c) - R(t)); return d === 1 || (F.wrap && d === 12); }
      if (!p.length) return R(c) === fBase(st, D, i) && (!D[i].suit || D[i].suit === S(c) + 1);
      if (p.length >= 13) return false;
      const t = p[p.length - 1]; if (F.suit === 'suit' && S(c) !== S(t)) return false; if (F.suit === 'alt' && RED(c) === RED(t)) return false;
      return R(c) === wrap13(R(t) + fStep(D, i));
    }
    // ¿se pueden coger las n cartas de arriba del montón i?
    function canTake(st, D, i, n) {
      const d = D[i], p = st.p[i]; if (n < 1 || n > p.length) return false;
      const cs = p.slice(p.length - n); if (!cs.every(isUp)) return false;
      if (d.k === 'tab' && d.tb) return withTB(d, () => takeTab(cs, n));
      switch (d.k) {
        case 'tab': return takeTab(cs, n);
        case 'waste': case 'res': case 'cell': return n === 1;
        case 'grid': return n === 1 && freeGrid(st, D, i);
        case 'found': return n === 1 && F.mode === 'build' && V.takeBack !== false;
        default: return false;
      }
    }
    function takeTab(cs, n) {
      if (n === 1) return true; if (TB.move === 'none') return false;
      if (TB.move === 'one') return !!V.supermove && seqOK(cs, false);
      if (TB.move === 'any') return true;
      if (TB.move === 'run') return seqOK(cs, true);
      if (TB.move === 'crun') return seqOK(cs, 'color');
      return seqOK(cs, false);
    }
    function superLimit(st, D, to) {
      const cells = kinds(D, 'cell').filter((j) => !st.p[j].length).length;
      const empt = kinds(D, 'tab').filter((j) => j !== to && !st.p[j].length && tbOf(D[j]).empty === 'any').length;
      return (cells + 1) * Math.pow(2, empt);
    }
    function canDrop(st, D, from, n, to) {
      if (from === to) return false; const d = D[to], p = st.p[from], cs = p.slice(p.length - n), q = st.p[to];
      if (V.canDrop) { const r = V.canDrop(st, D, from, n, to, cs); if (r != null) return r; }
      switch (d.k) {
        case 'found': return D[from].k !== 'found' && fitsFound(st, D, to, cs) && (F.mode !== 'run' || D[from].k === 'tab');
        case 'cell': return n === 1 && !q.length;
        case 'tab': return withTB(d, () => {
          if (TB.from && TB.from.indexOf(D[from].k) < 0) return false;
          if (TB.accept && !TB.accept(cs, D[from], st)) return false;
          if (TB.move === 'one' && V.supermove && n > 1 && n > superLimit(st, D, to)) return false;
          if (TB.max && q.length + n > TB.max) return false;
          if (!q.length) return TB.empty === 'any' || (TB.empty === 'K' && R(cs[0]) === 13) || (typeof TB.empty === 'function' && TB.empty(cs[0], st));
          const t = q[q.length - 1]; return isUp(t) && fitsTab(cs[0], t);
        });
        default: return false;
      }
    }
    function stockMove(st, D) {
      const sk = kinds(D, 'stock')[0]; if (sk == null) return null;
      if (V.onStock) return V.canStock && !V.canStock(st, D) ? null : { stock: 1 };
      if (st.p[sk].length) {
        if (ST.to === 'tab' && ST.needAll && kinds(D, 'tab').some((j) => !st.p[j].length)) return null;
        return { stock: 1 };
      }
      if (ST.to === 'waste') { const w = kinds(D, 'waste')[0]; if (st.p[w].length && (st.rd || 0) < ST.redeals) return { stock: 1, redeal: 1 }; }
      return null;
    }
    // todas las jugadas posibles
    function moves(st, D) {
      const out = [];
      if (V.pair) {
        const fr = D.map((_, i) => i).filter((i) => pairFree(st, D, i));
        for (const i of fr) { const c = top(st, i); if (V.single && V.single(c)) out.push({ single: i }); }
        for (let a = 0; a < fr.length; a++) for (let b = a + 1; b < fr.length; b++) if (V.pair(top(st, fr[a]), top(st, fr[b]), D[fr[a]], D[fr[b]], st)) out.push({ pair: [fr[a], fr[b]] });
        if (V.group) {   // grupos de 3 o más cartas (Quinces, Onces con J-Q-K…): V.group(cartas) → true si vale, 'part' si aún puede valer
          const rec = (from, sel) => { for (let q = from; q < fr.length; q++) { const nx = sel.concat(fr[q]), r = V.group(nx.map((i) => top(st, i)), st); if (r === true && nx.length > 2) out.push({ pair: nx }); if (r === 'part' && nx.length < (V.groupMax || 4)) rec(q + 1, nx); } };
          rec(0, []);
        }
      }
      D.forEach((d, i) => {
        const p = st.p[i]; if (!p.length || d.k === 'stock' || d.k === 'disc') return;
        const maxN = d.k === 'tab' ? p.length : 1;
        for (let n = 1; n <= maxN; n++) {
          if (!canTake(st, D, i, n)) { if (d.k === 'tab' && tbOf(d).move !== 'any') break; else continue; }
          D.forEach((d2, j) => { if (canDrop(st, D, i, n, j)) out.push({ f: i, n, t: j }); });
        }
      });
      const sm = stockMove(st, D); if (sm) out.push(sm);
      if (V.redeal && (st.rr || 0) < V.redeal.times) out.push({ rdl: 1 });
      return out;
    }
    function pairFree(st, D, i) { const d = D[i]; if (!st.p[i].length || !isUp(top(st, i))) return false; return d.k === 'grid' ? freeGrid(st, D, i) : d.k === 'waste' || d.k === 'tab'; }

    /* ---------- aplicar jugadas ---------- */
    const clone = (st) => Object.assign({}, st, { p: st.p.map((x) => x.slice()) });
    function settle(st, D) {   // efectos automáticos tras cada jugada: voltear, completar escaleras, rellenar
      let fx = 0;
      for (let k = 0; k < 80; k++) {
        let ch = false;
        D.forEach((d, i) => {
          const p = st.p[i];
          if ((d.k === 'tab' || d.k === 'res') && p.length && !isUp(p[p.length - 1]) && V.autoFlip !== false) { p[p.length - 1] -= DOWN; ch = true; fx++; }
          if (d.k === 'grid' && p.length && !isUp(p[0]) && freeGrid(st, D, i)) { p[0] -= DOWN; ch = true; fx++; }
          if (F.mode === 'run' && d.k === 'tab' && p.length >= 13) {
            const cs = p.slice(p.length - 13);
            if (R(cs[0]) === 13 && seqOK(cs, F.run || true)) { const f = kinds(D, 'found').find((j) => !st.p[j].length); if (f != null) { st.p[f] = p.splice(p.length - 13); ch = true; st.runs = (st.runs || 0) + 1; } }
          }
          if (d.k === 'tab' && !p.length && TB.autoFill) { const r = kinds(D, TB.autoFill)[0]; if (r != null && st.p[r].length) { p.push(st.p[r].pop()); if (!isUp(p[0])) p[0] -= DOWN; ch = true; } }
        });
        if (!ch && V.autoSafe !== false && F.mode === 'build' && F.base === 1 && F.step === 1) {   // a la base lo que ya no hace falta en la mesa
          const fs = kinds(D, 'found'), fh = [0, 0, 0, 0]; for (const j of fs) { const p = st.p[j]; if (p.length) fh[S(p[0])] = Math.max(fh[S(p[0])], (V.decks || 1) > 1 ? 0 : p.length); }
          const minAll = Math.min(...fh), safe = (c) => { const r = R(c); if (r <= 2) return true; if ((V.decks || 1) > 1) return false;
            if (TB.build === 'alt') return r <= Math.min(...[0, 1, 2, 3].filter((q) => (q === 1 || q === 2) !== RED(c)).map((q) => fh[q])) + 1;
            if (TB.build === 'any') return r <= minAll + 1; return true; };
          for (let i = 0; i < D.length && !ch; i++) {
            const d = D[i], p = st.p[i]; if (!p.length || ['tab', 'cell', 'waste', 'res', 'grid'].indexOf(d.k) < 0) continue;
            const c = p[p.length - 1]; if (!isUp(c) || (d.k === 'grid' && !freeGrid(st, D, i)) || !safe(c)) continue;
            const f = fs.find((j) => fitsFound(st, D, j, [c])); if (f != null) { st.p[f].push(p.pop()); ch = true; st.auto = (st.auto || 0) + 1; }
          }
        }
        if (!ch) break;
      }
      return fx;
    }
    function apply(st0, D, m) {
      const st = clone(st0);
      if (m.f != null) { const cs = st.p[m.f].splice(st.p[m.f].length - m.n); st.p[m.t].push(...cs); }
      else if (m.single != null) { const dc = kinds(D, 'disc')[0]; st.p[dc].push(st.p[m.single].pop()); }
      else if (m.pair) { const dc = kinds(D, 'disc')[0]; for (const i of m.pair) st.p[dc].push(st.p[i].pop()); }
      else if (m.stock) {
        if (V.onStock) V.onStock(st, D);
        else {
          const sk = kinds(D, 'stock')[0], s = st.p[sk];
          if (ST.to === 'waste') {
            const w = kinds(D, 'waste')[0];
            if (!s.length) { st.p[sk] = st.p[w].reverse().map((x) => x + DOWN); st.p[w] = []; st.rd = (st.rd || 0) + 1; }
            else for (let k = 0; k < ST.n && s.length; k++) st.p[w].push(card(s.pop()));
          } else if (ST.to === 'found') { const f = kinds(D, 'found')[0]; st.p[f].push(card(s.pop())); }
          else { const cols = ST.cols ? kinds(D, 'tab').slice(0, ST.cols) : kinds(D, 'tab'); for (const j of cols) if (s.length) st.p[j].push(card(s.pop())); }
        }
      } else if (m.rdl) V.redeal.run(st, D);
      settle(st, D);
      return st;
    }
    const key = (st) => st.p.map((p) => p.join(',')).join('|') + '#' + (st.rd || 0) + '.' + (st.rr || 0);
    const vkey = (st) => st.p.map((p) => p.join(',')).join('|');   // «ya he estado aquí» (dar vueltas al mazo no cuenta como avanzar)
    function won(st, D) {
      if (V.won) return V.won(st, D);
      const total = 52 * (V.decks || 1);
      return kinds(D, 'found').reduce((a, i) => a + st.p[i].length, 0) >= total;
    }
    // valor heurístico de una jugada (pista, demo y orden del solucionador)
    function score(st, D, m) {
      if (V.score) { const r = V.score(st, D, m, base); if (r != null) return r; }
      return base(st, D, m);
    }
    function base(st, D, m) {
      if (m.single != null || m.pair) return 90 + (m.pair && D[m.pair[0]].k === 'grid' && D[m.pair[1]].k === 'grid' ? 10 : 0);
      if (m.rdl) return -5;
      if (m.stock) return m.redeal ? -2 : 2;
      const df = D[m.f], dt = D[m.t], p = st.p[m.f], below = p.length > m.n ? p[p.length - m.n - 1] : null;
      let s = 0;
      if (dt.k === 'found') s += 100 - (df.k === 'tab' && below != null && isUp(below) ? 0 : 0);
      if (df.k === 'found') s -= 60;
      if (below != null && !isUp(below)) s += 55;
      if (df.k === 'grid') s += 40;
      if (df.k === 'waste' || df.k === 'res') s += 30;
      if (df.k === 'cell' && dt.k !== 'cell') s += 25;
      if (dt.k === 'cell') s -= 18;
      if (df.k === 'tab' && below == null) s += dt.k === 'found' ? 20 : -6;
      if (dt.k === 'tab' && !st.p[m.t].length) s -= below == null ? 1000 : 12;
      if (dt.k === 'tab' && st.p[m.t].length) s += 8;
      if (TB.build === 'free' && dt.k === 'tab') { const q = st.p[m.t], c = p[p.length - 1]; s += !q.length ? 6 : R(q[q.length - 1]) >= R(c) ? 26 - (R(q[q.length - 1]) - R(c)) : -25; }
      if (df.k === 'tab' && dt.k === 'tab' && below != null && isUp(below) && fitsTab(st.p[m.f][p.length - m.n], below) && D[m.f].k === 'tab') s -= 30;   // ya estaba bien colocada
      return s;
    }
    // heurística: cartas que faltan por subir + lo enterradas que están las siguientes que necesitan las bases
    function heur(st, D) {
      const fs = kinds(D, 'found'); let h = 0, inF = 0;
      if (V.heur) return V.heur(st, D);
      if (V.won) { D.forEach((d, i) => { const p = st.p[i]; if (d.k === 'tab' || d.k === 'grid' || d.k === 'res' || d.k === 'cell') { h += p.length * 10; for (const x of p) if (!isUp(x)) h += 2; if (d.k === 'grid' && p.length && !freeGrid(st, D, i)) h += 3; } if (d.k === 'stock') h += p.length * 2; }); return h; }
      for (const j of fs) inF += st.p[j].length;
      h += (52 * (V.decks || 1) - inF) * 10;
      if (F.mode === 'run') { for (const i of kinds(D, 'tab')) { const p = st.p[i]; for (let k = 1; k < p.length; k++) { if (!isUp(p[k - 1])) h += 3; else if (!(S(p[k]) === S(p[k - 1]) && R(p[k]) === R(p[k - 1]) - 1)) h += 5; } } return h; }
      if (F.mode !== 'build') return h;
      const need = [];
      for (const j of fs) { const p = st.p[j]; if (p.length >= 13) continue; const t = p.length ? p[p.length - 1] : null; need.push({ r: t == null ? fBase(st, D, j) : wrap13(R(t) + fStep(D, j)), s: t != null && F.suit === 'suit' ? S(t) : -1 }); }
      for (const nd of need) {
        let best = 30;
        D.forEach((d, i) => {
          if (d.k === 'found') return; const p = st.p[i];
          for (let k = p.length - 1; k >= 0; k--) { const c = card(p[k]); if (R(c) === nd.r && (nd.s < 0 || S(c) === nd.s)) { const dep = d.k === 'stock' || d.k === 'waste' ? 4 + (p.length - 1 - k) * 0.2 : d.k === 'grid' && !freeGrid(st, D, i) ? 5 : p.length - 1 - k; if (dep < best) best = dep; } }
        });
        h += best * 4;
      }
      for (const i of kinds(D, 'cell')) if (st.p[i].length) h += 2;
      for (const i of kinds(D, 'tab')) { const p = st.p[i]; if (!p.length) h -= 3; for (let k = 1; k < p.length; k++) if (!isUp(p[k - 1])) h += 1; }
      return h;
    }
    function solve(st0, D, budget) {
      const tabs = kinds(D, 'tab'), cells = kinds(D, 'cell'), canon = V.canon !== false && !D.some((d) => d.tb) && kinds(D, 'stock').length === 0 && kinds(D, 'grid').length === 0;
      const ckey = (st) => !canon ? key(st) : st.p.map((p, i) => tabs.indexOf(i) >= 0 || cells.indexOf(i) >= 0 ? null : p.join(',')).join('|') + '#' + tabs.map((i) => st.p[i].join(',')).sort().join('|') + '#' + cells.map((i) => st.p[i].join(',')).sort().join('|') + (st.rr || 0) + '.' + (st.rd || 0);
      const heap = [], push = (n) => { heap.push(n); let k = heap.length - 1; while (k) { const q = (k - 1) >> 1; if (heap[q].f <= n.f) break; heap[k] = heap[q]; k = q; } heap[k] = n; };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[c].f >= last.f) break; heap[k] = heap[c]; k = c; } heap[k] = last; } return top; };
      const seen = new Set([ckey(st0)]); let nodes = 0;
      push({ st: st0, g: 0, f: heur(st0, D), up: null, m: null });
      while (heap.length && nodes < budget) {
        const n = pop(); nodes++;
        if (won(n.st, D)) { const path = []; for (let x = n; x.up; x = x.up) path.unshift(x.m); return path; }
        for (const m of moves(n.st, D)) {
          if (m.f != null && D[m.t].k === 'tab' && !n.st.p[m.t].length && m.n === n.st.p[m.f].length) continue;
          if (m.f != null && D[m.f].k === 'cell' && D[m.t].k === 'cell') continue;
          const s2 = apply(n.st, D, m), k = ckey(s2); if (seen.has(k)) continue; seen.add(k);
          push({ st: s2, g: n.g + 1, f: heur(s2, D) + (n.g + 1) * 0.25, up: n, m });
        }
      }
      return null;
    }
    /* ---------- reparto ---------- */
    function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    function newDeal(g) {
      const lv = g.lv; if (V.init) V.init(lv); const D = V.piles(lv, g);
      D.forEach((d, i) => { d.i = i; });
      let fi = 0; D.forEach((d) => { if (d.k === 'found') d.fi = fi++; });
      const tries = V.solvable ? (V.solveTries || 4) : 1; let best = null;
      for (let t = 0; t < tries; t++) {
        const r = rng((Math.random() * 1e9) | 0), deck = [];
        for (let k = 0; k < 52 * (V.decks || 1); k++) deck.push(k);
        for (let k = deck.length - 1; k > 0; k--) { const j = (r() * (k + 1)) | 0; [deck[k], deck[j]] = [deck[j], deck[k]]; }
        const st = { p: D.map(() => []), rd: 0, rr: 0 };
        V.deal(st, D, deck, lv, g);
        settle(st, D);
        best = st;
        if (!V.solvable || solve(st, D, V.solveBudget || 2500)) break;
      }
      return { D, st: best };
    }

    A.paciencia.dbg = { newDeal, solve, won, moves, apply };   // para las pruebas automáticas (herramientas)
    /* ---------- geometría ---------- */
    const UI = 44;   // franja de arriba (estado y botones)
    function place(g) {
      const s = g.s; s.y0 = g.top + UI;
      V.place(g, s, s.D, s.y0);
      s.ch = s.cw * 1.4;
      const bs = Math.min(42, (g.W - 20) / 9);
      s.btns = [{ id: 'tut', e: '📖', tip: T('Tutorial', 'Tutorial') }, { id: 'undo', e: '↩️', tip: T('Deshacer', 'Undo') }, { id: 'hint', e: '💡', tip: T('Pista', 'Hint') }];
      if (V.redeal) s.btns.unshift({ id: 'rdl', e: '🔀', tip: T('Barajar', 'Shuffle') });
      s.btns.forEach((b, k) => { b.w = bs; b.h = 34; b.x = g.W - 8 - (s.btns.length - k) * (bs + 6); b.y = g.top + 5; });
      s.cache = new Map();
    }
    // posiciones de las cartas de cada montón
    function layoutCards(g) {
      const s = g.s, st = s.st, D = s.D, out = [];
      D.forEach((d, i) => {
        const p = st.p[i], n = p.length; if (!n || d.hide) return;
        const fan = d.fan || (d.k === 'tab' ? 'down' : d.k === 'waste' ? 'waste' : 'none');
        if (fan === 'down') {
          const maxH = (d.maxH != null ? d.maxH : g.bot - 6 - d.y) - s.ch;
          let need = 0; for (let k = 0; k < n - 1; k++) need += isUp(p[k]) ? 0.27 : 0.13;
          const kf = need * s.ch > maxH ? Math.max(0.05, maxH / (need * s.ch)) : 1;
          let y = d.y; p.forEach((x, k) => { out.push({ c: card(x), up: isUp(x), px: d.x, py: y, pile: i, k, top: k === n - 1 }); y += s.ch * (isUp(x) ? 0.27 : 0.13) * kf; });
        } else if (fan === 'right') {
          const maxW = (d.maxW != null ? d.maxW : g.W - 6 - d.x) - s.cw, step = Math.min(s.cw * (d.step || 0.3), n > 1 ? maxW / (n - 1) : 0);
          p.forEach((x, k) => out.push({ c: card(x), up: isUp(x), px: d.x + k * step, py: d.y, pile: i, k, top: k === n - 1 }));
        } else if (fan === 'waste') {
          const vis = d.vis || ST.n || 1;
          p.forEach((x, k) => { const o = Math.max(0, k - (n - vis)); out.push({ c: card(x), up: isUp(x), px: d.x + o * s.cw * 0.3, py: d.y, pile: i, k, top: k === n - 1 }); });
        } else {
          p.forEach((x, k) => { const z = Math.max(0, Math.min(3, k - (n - 4))); out.push({ c: card(x), up: isUp(x), px: d.x - z * 0.6, py: d.y - z * 0.6, pile: i, k, top: k === n - 1, stack: true }); });
        }
      });
      return out;
    }
    function pileRect(g, i, L) {
      const s = g.s, d = s.D[i]; let x1 = d.x, y1 = d.y, x2 = d.x + s.cw, y2 = d.y + s.ch;
      for (const o of L) if (o.pile === i) { x2 = Math.max(x2, o.px + s.cw); y2 = Math.max(y2, o.py + s.ch); }
      return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
    }

    /* ---------- dibujo de cartas (con caché por tamaño) ---------- */
    const FACE = { 11: '💂', 12: '👸', 13: '🤴' };
    const PIPS = {   // posiciones de los palos en las cartas grandes (x, y en 0..1)
      2: [[.5, 0], [.5, 1]], 3: [[.5, 0], [.5, .5], [.5, 1]], 4: [[0, 0], [1, 0], [0, 1], [1, 1]], 5: [[0, 0], [1, 0], [.5, .5], [0, 1], [1, 1]],
      6: [[0, 0], [1, 0], [0, .5], [1, .5], [0, 1], [1, 1]], 7: [[0, 0], [1, 0], [.5, .25], [0, .5], [1, .5], [0, 1], [1, 1]],
      8: [[0, 0], [1, 0], [.5, .25], [0, .5], [1, .5], [.5, .75], [0, 1], [1, 1]], 9: [[0, 0], [1, 0], [0, 1 / 3], [1, 1 / 3], [.5, .5], [0, 2 / 3], [1, 2 / 3], [0, 1], [1, 1]],
      10: [[0, 0], [1, 0], [.5, 1 / 6], [0, 1 / 3], [1, 1 / 3], [0, 2 / 3], [1, 2 / 3], [.5, 5 / 6], [0, 1], [1, 1]],
    };
    const SF = 'Georgia,"Times New Roman",serif';
    const sym = (k) => SUIT[k] + '︎';
    function paintFace(c, w, h) {
      const dpr = A.dpr, cv = document.createElement('canvas'); cv.width = Math.ceil((w + 4) * dpr); cv.height = Math.ceil((h + 6) * dpr);
      const x = cv.getContext('2d'); x.scale(dpr, dpr); x.translate(1, 1);
      const r = w * 0.08, rk = R(c), su = S(c), col = RED(c) ? A.cardStyle.red : A.cardStyle.black;
      // sombra suave y cartulina con un poco de relieve
      x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = Math.max(2, w * 0.05); x.shadowOffsetY = Math.max(1, w * 0.02);
      x.fillStyle = '#fff'; A.rr(x, 0, 0, w, h, r); x.fill(); x.restore();
      const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#f6f3ec');
      x.fillStyle = gr; A.rr(x, 0, 0, w, h, r); x.fill(); x.strokeStyle = 'rgba(20,20,30,.22)'; x.lineWidth = 1; x.stroke();
      const big = h > 92, fs = Math.max(9, w * (big ? 0.24 : 0.3)), rankTxt = RANK[rk];
      const corner = () => {
        A.txt(x, rankTxt, w * 0.13, fs * 0.62, fs * (rk === 10 ? 0.86 : 1), col, 'center', 700, null, SF);
        A.drawSuit(x, su, w * 0.13, fs * 1.38, fs * 0.62, col);
      };
      corner();
      if (big) { x.save(); x.translate(w, h); x.rotate(Math.PI); corner(); x.restore(); }
      else A.drawSuit(x, su, w * 0.84, fs * 0.6, fs * 0.66, col);
      const cx = w / 2;
      if (rk >= 11) {   // figuras: recuadro con doble filete, letra grande en las dos mitades (como la baraja clásica) y corona
        const fx = big ? w * 0.24 : w * 0.12, fy = big ? h * 0.14 : h * 0.34, fw = w - fx * 2, fh = big ? h * 0.72 : h * 0.6;
        const g2 = x.createLinearGradient(0, fy, 0, fy + fh); g2.addColorStop(0, RED(c) ? '#fdf0f0' : '#eff1f7'); g2.addColorStop(1, RED(c) ? '#f6dede' : '#dfe3ee');
        x.fillStyle = g2; A.rr(x, fx, fy, fw, fh, w * 0.04); x.fill();
        x.strokeStyle = A.cardStyle.gold; x.lineWidth = Math.max(1, w * 0.02); x.stroke();
        x.strokeStyle = col; x.lineWidth = Math.max(0.8, w * 0.012); A.rr(x, fx + w * 0.035, fy + w * 0.035, fw - w * 0.07, fh - w * 0.07, w * 0.03); x.stroke();
        const letter = (yy, s2) => {
          crown(x, cx, yy - s2 * 0.62, s2 * 0.62, rk === 11 ? col : A.cardStyle.gold, rk === 12);
          if (rk === 11) { x.save(); x.globalAlpha = 0; x.restore(); }
          A.txt(x, rankTxt, cx, yy, s2, col, 'center', 700, null, SF);
          A.drawSuit(x, su, cx + s2 * 0.62, yy + s2 * 0.12, s2 * 0.38, col);
        };
        if (big) {
          const s2 = Math.min(fw * 0.5, fh * 0.26);
          x.save(); x.beginPath(); A.rr(x, fx, fy, fw, fh, w * 0.04); x.clip();
          x.strokeStyle = 'rgba(176,141,58,.55)'; x.lineWidth = 1; x.beginPath(); x.moveTo(fx, fy + fh * 0.55); x.lineTo(fx + fw, fy + fh * 0.45); x.stroke();
          letter(fy + fh * 0.3, s2); x.translate(w, fy * 2 + fh); x.rotate(Math.PI); x.translate(0, 0); letter(fy + fh * 0.3, s2); x.restore();
        } else { const s2 = Math.min(fw * 0.62, fh * 0.48); letter(fy + fh * 0.62, s2); }
      } else if (rk === 1) {   // as: un palo grande con un aro fino
        const cy = h * (big ? 0.5 : 0.64), sz = w * (big ? 0.5 : 0.44);
        if (big) { x.strokeStyle = RED(c) ? 'rgba(200,16,46,.25)' : 'rgba(21,23,28,.2)'; x.lineWidth = 1; x.beginPath(); x.arc(cx, cy, sz * 0.72, 0, 7); x.stroke(); }
        A.drawSuit(x, su, cx, cy, sz, col);
      } else if (big && w >= 70) {   // números: los palos en su sitio, los de abajo boca abajo
        const px = w * 0.3, py = h * 0.17, pw = w - px * 2, ph = h - py * 2, sz = w * 0.19;
        for (const [a, b] of PIPS[rk]) A.drawSuit(x, su, px + a * pw, py + b * ph, sz, col, b > 0.5 ? Math.PI : 0);
      } else A.drawSuit(x, su, cx, h * 0.64, w * 0.44, col);
      return cv;
    }
    function paintBack(w, h, c1, c2) {
      const dpr = A.dpr, cv = document.createElement('canvas'); cv.width = Math.ceil((w + 4) * dpr); cv.height = Math.ceil((h + 6) * dpr);
      const x = cv.getContext('2d'); x.scale(dpr, dpr); x.translate(1, 1); const r = w * 0.08;
      x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = Math.max(2, w * 0.05); x.shadowOffsetY = Math.max(1, w * 0.02);
      x.fillStyle = '#fbfaf6'; A.rr(x, 0, 0, w, h, r); x.fill(); x.restore();
      x.strokeStyle = 'rgba(20,20,30,.22)'; x.lineWidth = 1; A.rr(x, 0, 0, w, h, r); x.stroke();
      const m = Math.max(2.5, w * 0.07); A.rr(x, m, m, w - m * 2, h - m * 2, r * 0.6);
      const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, c1); gr.addColorStop(1, c2); x.fillStyle = gr; x.fill();
      x.save(); x.clip();
      // rejilla fina de rombos y un filete interior, como los reversos de las barajas de casino
      x.strokeStyle = 'rgba(255,255,255,.14)'; x.lineWidth = 0.8;
      const st = Math.max(4, w * 0.1); for (let k = -h; k < w + h; k += st) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + h, h); x.stroke(); x.beginPath(); x.moveTo(k + h, 0); x.lineTo(k, h); x.stroke(); }
      x.restore();
      x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = Math.max(0.8, w * 0.015); A.rr(x, m + w * 0.05, m + w * 0.05, w - (m + w * 0.05) * 2, h - (m + w * 0.05) * 2, r * 0.4); x.stroke();
      // roseta central con los cuatro palos
      const cx = w / 2, cy = h / 2, rr = w * 0.2;
      x.fillStyle = 'rgba(255,255,255,.92)'; x.beginPath(); x.arc(cx, cy, rr, 0, 7); x.fill();
      x.strokeStyle = 'rgba(176,141,58,.9)'; x.lineWidth = Math.max(0.8, w * 0.018); x.beginPath(); x.arc(cx, cy, rr * 0.86, 0, 7); x.stroke();
      const q = rr * 0.42; [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy], i) => A.drawSuit(x, i, cx + dx * q, cy + dy * q, rr * 0.5, i === 1 || i === 2 ? A.cardStyle.red : A.cardStyle.black));
      return cv;
    }
    function drawCard(g, ctx, c, up, x, y, o) {
      const s = g.s, k = (up ? card(c) % 52 : 'B') + '@' + Math.round(s.cw * 10);
      let cv = s.cache.get(k);
      if (!cv) { cv = up ? paintFace(card(c), s.cw, s.ch) : paintBack(s.cw, s.ch, V.back ? V.back[0] : '#1f3a8a', V.back ? V.back[1] : '#0f1f4d'); s.cache.set(k, cv); }
      ctx.save();
      if (o && o.flip != null && o.flip < 1) { ctx.translate(x + s.cw / 2, 0); ctx.scale(Math.max(0.04, Math.abs(o.flip * 2 - 1)), 1); ctx.translate(-(x + s.cw / 2), 0); }
      if (o && o.alpha != null) ctx.globalAlpha = o.alpha;
      ctx.drawImage(cv, x - 1, y - 1, cv.width / A.dpr, cv.height / A.dpr);
      if (o && o.glow) { ctx.strokeStyle = o.glow; ctx.lineWidth = 3; ctx.shadowColor = o.glow; ctx.shadowBlur = 12; A.rr(ctx, x, y, s.cw, s.ch, s.cw * 0.09); ctx.stroke(); }
      if (o && o.dim) { ctx.fillStyle = 'rgba(20,10,40,.35)'; A.rr(ctx, x, y, s.cw, s.ch, s.cw * 0.09); ctx.fill(); }
      ctx.restore();
    }
    function table(g, ctx) {
      const s = g.s, W = g.W, H = g.H, k = W + 'x' + H;
      if (!s.felt || s.felt.k !== k) {
        const cv = document.createElement('canvas'), dpr = A.dpr; cv.width = W * dpr; cv.height = H * dpr; const x = cv.getContext('2d'); x.scale(dpr, dpr);
        const [c1, c2] = V.felt || ['#1b8a4c', '#0a3d24'];
        const gr = x.createRadialGradient(W / 2, H * 0.42, 20, W / 2, H / 2, Math.max(W, H) * 0.85); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
        x.fillStyle = gr; x.fillRect(0, 0, W, H);
        const r = rng(7); for (let n = 0; n < W * H / 30; n++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)'; x.fillRect(r() * W, r() * H, 1.4, 1.4); }
        const vg = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.35)');
        x.fillStyle = vg; x.fillRect(0, 0, W, H);
        s.felt = { k, cv };
      }
      ctx.drawImage(s.felt.cv, 0, 0, W, H);
    }
    function slot(g, ctx, d, glow) {
      const s = g.s, x = d.x, y = d.y, w = s.cw, h = s.ch;
      ctx.save(); ctx.strokeStyle = glow || 'rgba(255,255,255,.28)'; ctx.lineWidth = glow ? 3 : 1.5; if (!glow) ctx.setLineDash([5, 4]);
      ctx.fillStyle = 'rgba(0,0,0,.12)'; A.rr(ctx, x, y, w, h, w * 0.09); ctx.fill(); ctx.stroke(); ctx.restore();
      let lab = d.label;
      if (lab == null) {
        if (d.k === 'found') lab = F.mode === 'run' ? 'K→A' : d.suit ? sym(d.suit - 1) : F.mode === 'updown' ? '±1' : RANK[fBase(s.st, s.D, d.i)] || '';
        else if (d.k === 'stock') lab = stockMove(s.st, s.D) ? '↻' : '✕';
        else if (d.k === 'cell') lab = '◇';
        else if (d.k === 'tab') lab = tbOf(d).empty === 'K' ? 'K' : tbOf(d).empty === 'none' ? '' : '';
      }
      if (lab) A.txt(ctx, lab, x + w / 2, y + h / 2, Math.min(w * 0.38, 26), 'rgba(255,255,255,.32)', 'center', 900, null, SF);
      if (d.k === 'found' && Array.isArray(F.step)) A.txt(ctx, '+' + fStep(s.D, d.i), x + w / 2, y + h + 9, 11, 'rgba(255,255,255,.7)', 'center', 800);
    }

    /* ---------- jugar ---------- */
    function snap(s) { return JSON.stringify(s.st); }
    function commit(g, m, fx) {
      const s = g.s, before = s.st, after = apply(before, s.D, m);
      s.hist.push(snap(s)); if (s.hist.length > 400) s.hist.shift();
      const same = (a, b) => a && b && JSON.stringify(a) === JSON.stringify(b);
      if (s.plan && s.plan.length && s.planKey === key(before) && same(m, s.plan[0])) { s.plan.shift(); s.planKey = key(after); } else s.plan = null;
      const prog = m.stock || m.pair || m.single != null || m.rdl || (m.f != null && D2k(s, m.t) === 'found') || after.p.reduce((a, p) => a + p.filter(isUp).length, 0) > before.p.reduce((a, p) => a + p.filter(isUp).length, 0);
      s.idle = prog ? 0 : (s.idle || 0) + 1;
      s.st = after; s.moves++; s.seen.add(vkey(after)); s.hintT = 0; s.sel = null; s.selG = [];
      // sonido y puntos
      const toF = m.f != null && s.D[m.t].k === 'found', flips = after.p.reduce((a, p, i) => a + p.filter(isUp).length - before.p[i].filter(isUp).length, 0) - (m.stock ? 0 : 0);
      if (m.pair || m.single != null) { g.addScore(20 * Math.max(1, g.lv)); A.tone(620, 0.07, 'triangle', 0.08); A.tone(830, 0.08, 'triangle', 0.06, 0, 0.06); }
      else if (toF) { const n = after.p[m.t].length; g.addScore(15 * Math.max(1, g.lv)); A.tone(420 + Math.min(n, 13) * 38, 0.09, 'triangle', 0.09); }
      else if (m.stock) { A.tone(m.redeal ? 260 : 380, 0.05, 'square', 0.035); if (m.redeal) A.sfx.whoosh(); }
      else if (m.rdl) A.sfx.whoosh();
      else A.tone(470, 0.05, 'triangle', 0.06);
      if (flips > 0 && !m.stock) { g.addScore(5 * Math.max(1, g.lv)); A.tone(760, 0.05, 'sine', 0.05, 0, 0.05); }
      if ((after.runs || 0) > (before.runs || 0)) { g.addScore(150 * Math.max(1, g.lv)); A.sfx.combo(3); g.burst && g.burst(g.W / 2, g.H * 0.3, '#ffd43b', 24); }
      if (fx) fx();
      check(g);
    }
    function check(g) {
      const s = g.s; if (s.done) return;
      if (won(s.st, s.D)) {
        s.done = true; g.addScore(500 * Math.max(1, g.lv), g.W / 2, g.H / 2); g.confetti(80); startCascade(g);
        setTimeout(() => { if (g.state === 'play') g.win(s.undos === 0 && !s.hints ? 3 : s.undos + s.hints <= 5 ? 2 : 1); }, 2600);
        return;
      }
      s.stuck = !moves(s.st, s.D).length;
      if (s.stuck) g.message(T('No quedan jugadas', 'No moves left'), 2.6, T('↩️ deshaz o empieza otra vez', '↩️ undo or start again'));
    }
    function bestMoveFor(g, pile, n) {
      const s = g.s; let best = null, bs = -1e9;
      for (const m of moves(s.st, s.D)) {
        if (m.f !== pile || m.n !== n) continue;
        let sc = score(s.st, s.D, m) + (s.D[m.t].k === 'found' ? 500 : 0);
        if (s.seen.has(vkey(apply(s.st, s.D, m)))) sc -= 300;
        if (sc > bs) { bs = sc; best = m; }
      }
      return best;
    }
    function hint(g) {
      const s = g.s, cur = key(s.st);
      if (V.solvable || V.planHint) {
        if (!s.plan || s.planKey !== cur) { s.plan = solve(s.st, s.D, V.demoBudget || 2500) || []; s.planKey = cur; }
        if (s.plan.length) return s.plan[0];
      }
      let best = null, bs = -1e9;
      for (const m of moves(s.st, s.D)) {
        let sc = score(s.st, s.D, m); const k2 = vkey(apply(s.st, s.D, m));
        if ((s.idle || 0) > 25 && sc < 40 && !m.stock && !m.rdl) continue;   // dando vueltas sin avanzar: solo jugadas que avanzan
        if (s.seen.has(k2)) sc -= m.stock && !m.redeal ? 120 : 400;
        if (sc > bs) { bs = sc; best = m; }
      }
      return bs > -350 ? best : null;
    }
    const D2k = (s, i) => s.D[i].k;
    function doUndo(g) { const s = g.s, h = s.hist.pop(); if (!h || s.done) return; s.st = JSON.parse(h); s.undos++; s.sel = null; s.selG = []; s.stuck = false; A.sfx.whoosh(); }
    function tapPile(g, i, k) {
      const s = g.s, D = s.D, d = D[i], p = s.st.p[i];
      if (d.k === 'stock') { const m = stockMove(s.st, D); if (m) return commit(g, m); return A.sfx.bad(); }
      if (V.pair && pairFree(s.st, D, i) && k === p.length - 1) {
        const c = p[p.length - 1];
        if (V.single && V.single(c)) return commit(g, { single: i });
        if (V.group) {
          const sel = (s.selG || []).filter((j) => j !== i && pairFree(s.st, D, j)), had = (s.selG || []).indexOf(i) >= 0;
          if (had) { s.selG = sel; A.tone(460, 0.04, 'sine', 0.05); return; }
          const nx = sel.concat(i), cs = nx.map((j) => top(s.st, j)), r = V.group(cs, s.st);
          if (r === true || (nx.length === 2 && V.pair(cs[0], cs[1], D[nx[0]], d, s.st))) { s.selG = []; return commit(g, { pair: nx }); }
          if (r === 'part') { s.selG = nx; A.tone(560 + nx.length * 60, 0.04, 'sine', 0.05); return; }
          s.selG = V.group([c], s.st) === 'part' ? [i] : []; A.sfx.bad(); return;
        }
        if (s.sel == null || s.sel === i) { s.sel = s.sel === i ? null : i; A.tone(560, 0.04, 'sine', 0.05); return; }
        if (V.pair(top(s.st, s.sel), c, D[s.sel], d, s.st)) return commit(g, { pair: [s.sel, i] });
        s.sel = i; A.sfx.bad(); return;
      }
      if (!p.length) { if (V.tapFill) { let best = null, bs = -1e9; for (const m of moves(s.st, D)) if (m.t === i) { const sc = score(s.st, D, m); if (sc > bs) { bs = sc; best = m; } } if (best) return commit(g, best); A.sfx.bad(); } return; }
      const n = p.length - k;
      if (!canTake(s.st, D, i, n)) { s.wob = { pile: i, t: 0.35 }; return A.sfx.bad(); }
      const m = bestMoveFor(g, i, n);
      if (m) commit(g, m); else { s.wob = { pile: i, k, t: 0.35 }; A.sfx.bad(); }
    }
    function hit(g, x, y) {
      const s = g.s, L = layoutCards(g);
      for (let k = L.length - 1; k >= 0; k--) { const o = L[k]; if (x >= o.px && x <= o.px + s.cw && y >= o.py && y <= o.py + s.ch) return { pile: o.pile, k: o.k, o }; }
      for (const d of s.D) if (x >= d.x && x <= d.x + s.cw && y >= d.y && y <= d.y + s.ch) return { pile: d.i, k: -1 };
      return null;
    }
    function dropTarget(g, x, y, L) {
      const s = g.s; let best = null, bd = 1e9;
      s.D.forEach((d, i) => {
        const r = pileRect(g, i, L), cx = Math.max(r.x, Math.min(x, r.x + r.w)), cy = Math.max(r.y, Math.min(y, r.y + r.h)), dist = Math.hypot(x - cx, y - cy);
        if (dist < bd) { bd = dist; best = i; }
      });
      return bd < s.cw * 0.6 ? best : null;
    }

    /* ---------- cascada de cartas al ganar (como el solitario de siempre) ---------- */
    function startCascade(g) {
      const s = g.s, fs = s.D.map((d, i) => i).filter((i) => s.D[i].k === 'found' || s.D[i].k === 'disc');
      s.casc = { list: [], t: 0, src: fs, n: 0, trail: null };
    }
    function updCascade(g, dt) {
      const s = g.s, c = s.casc; if (!c) return;
      c.t -= dt;
      if (c.t <= 0 && c.n < 52) {
        c.t = 0.09; const i = c.src[c.n % c.src.length], p = s.st.p[i];
        const cardId = p.length ? card(p[p.length - 1 - ((c.n / c.src.length) | 0) % p.length]) : (c.n % 52);
        const d = s.D[i]; c.list.push({ c: cardId, x: d.x, y: d.y, vx: (Math.random() < 0.5 ? -1 : 1) * (90 + Math.random() * 160), vy: -Math.random() * 260 }); c.n++;
      }
      for (const o of c.list) { o.vy += 900 * dt; o.x += o.vx * dt; o.y += o.vy * dt; if (o.y + s.ch > g.bot) { o.y = g.bot - s.ch; o.vy *= -0.72; } }
      c.list = c.list.filter((o) => o.x > -s.cw - 10 && o.x < g.W + 10);
    }
    function drawCascade(g, ctx) {
      const s = g.s, c = s.casc; if (!c) return;
      if (!c.trail || c.trail.width !== Math.round(g.W * A.dpr)) { c.trail = document.createElement('canvas'); c.trail.width = Math.round(g.W * A.dpr); c.trail.height = Math.round(g.H * A.dpr); c.tx = c.trail.getContext('2d'); c.tx.scale(A.dpr, A.dpr); }
      for (const o of c.list) drawCard(g, c.tx, o.c, true, o.x, o.y);
      ctx.drawImage(c.trail, 0, 0, g.W, g.H);
    }

    /* ---------- demo ---------- */
    function center(g, i, k) {
      const s = g.s, L = layoutCards(g), o = L.find((q) => q.pile === i && q.k === k);
      if (o) return [o.px + s.cw / 2, o.py + Math.min(s.ch / 2, (o.top ? s.ch / 2 : s.ch * 0.12))];
      const d = s.D[i]; return [d.x + s.cw / 2, d.y + s.ch / 2];
    }
    function dropPoint(g, i) {
      const s = g.s, L = layoutCards(g).filter((q) => q.pile === i), last = L[L.length - 1];
      if (!last) return [s.D[i].x + s.cw / 2, s.D[i].y + s.ch / 2];
      return [last.px + s.cw / 2, last.py + s.ch * 0.6];
    }

    /* ---------- tutorial: se escribe solo a partir de las reglas de la variante ---------- */
    function tutSteps(g) {
      const s = g.s, D = s.D, st = s.st, all = (k) => kinds(D, k), out = V.tutorial ? V.tutorial(g, all) : [];
      if (V.tutorial) { if (V.redeal) out.push({ btns: ['rdl'], t: T('🔀 Barajar: cuando te atasques, recoge las cartas que no están en su sitio, las baraja y las reparte otra vez. Te quedan ' + (V.redeal.times - (st.rr || 0)) + '.', '🔀 Shuffle: when you get stuck, it gathers the cards that are not in place, shuffles and deals them again. You have ' + (V.redeal.times - (st.rr || 0)) + ' left.') }); }
      else {
      const nf = all('found').length, rk = (r) => RANK[r];
      const cond = { alt: T('de color distinto', 'of the other colour'), suit: T('del mismo palo', 'of the same suit'), any: T('de cualquier palo', 'of any suit'), color: T('del mismo color', 'of the same colour'), notsuit: T('de un palo distinto al suyo', 'of a different suit') };
      const btn = (id) => s.btns.find((b) => b.id === id);
      // 1. objetivo
      if (V.pair) out.push({ piles: all('grid').concat(all('tab'), all('disc')), t: V.tutGoal || T('🎯 Objetivo: desmontar la pirámide quitando parejas que sumen 13 (A vale 1, J 11, Q 12; la K se va sola). Toca una carta y luego su pareja. Solo valen las cartas que no tienen otra encima.', '🎯 Goal: take the pyramid apart by removing pairs that add up to 13 (A is 1, J 11, Q 12; a K goes by itself). Tap a card and then its partner. Only cards with nothing on top count.') });
      else if (V.tutGoal) out.push({ piles: all('tab'), t: V.tutGoal });
      else if (F.mode === 'run') out.push({ piles: all('found'), t: T('🎯 Objetivo: formar escaleras completas de la K al A ' + (F.run === 'alt' ? 'alternando colores' : 'del mismo palo') + '. Cada una que termines en la mesa sube sola aquí.', '🎯 Goal: build complete runs from K down to A ' + (F.run === 'alt' ? 'in alternating colours' : 'in the same suit') + '. Each one you finish on the table comes up here by itself.') });
      else if (F.mode === 'updown') out.push({ piles: all('found'), t: T('🎯 Objetivo: dejar la mesa vacía. Trae aquí cartas que sean un número más o uno menos que la de arriba, de cualquier palo' + (F.wrap ? ' (tras la K va el A).' : '; la K no admite nada.'), '🎯 Goal: clear the table. Bring here cards one rank higher or lower than the top one, any suit' + (F.wrap ? ' (A follows K).' : '; nothing goes on a K.')) });
      else {
        const base = Array.isArray(F.step) ? T('empiezan en A, 2, 3 y 4 y suben de 1 en 1, de 2 en 2, de 3 en 3 y de 4 en 4 (tras la K se vuelve a empezar)', 'start at A, 2, 3 and 4 and go up by 1, 2, 3 and 4 (after K you wrap round)')
          : st.fb != null ? T('empiezan en el ' + rk(st.fb) + ' (la primera carta que salió) y suben hasta dar la vuelta', 'start at ' + rk(st.fb) + ' (the first card dealt) and go up, wrapping round')
          : F.base !== 1 ? T('empiezan en el ' + rk(F.base) + ' y suben dando la vuelta', 'start at ' + rk(F.base) + ' and go up, wrapping round') : T('van del A a la K', 'go from A to K');
        const su = F.suit === 'any' ? T('sin importar el palo', 'regardless of suit') : F.suit === 'alt' ? T('alternando colores', 'in alternating colours') : T('cada una de un palo', 'one suit each');
        out.push({ piles: all('found'), t: T('🎯 Objetivo: subir todas las cartas a estas ' + nf + ' bases. Las bases ' + base + ', ' + su + '.', '🎯 Goal: move every card up to these ' + nf + ' foundations. They ' + base + ', ' + su + '.') });
      }
      // 2. la mesa
      const tabs0 = all('tab'), grid = all('grid'), groups = new Map();
      for (const i of tabs0) { const d = s.D[i], k = d.tb ? d.tbSay || JSON.stringify(d.tb) : ''; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i); }
      for (const tabs of groups.values()) withTB(s.D[tabs[0]], () => {
        if (s.D[tabs[0]].tbSay) return out.push({ piles: tabs, t: s.D[tabs[0]].tbSay });
        let t;
        if (TB.build === 'none') t = T('La mesa: aquí no se pone una carta sobre otra; solo se juega la carta de arriba de cada montón.', 'The table: you cannot put cards on each other here; only the top card of each pile plays.');
        else if (TB.build === 'free') t = T('Los descartes: la carta del mazo que no pueda subir a una base va a uno de estos montones. Solo se juega la de arriba, así que encima pon las que vayas a necesitar antes.', 'The waste piles: a stock card that cannot go up to a foundation goes on one of these. Only the top card plays, so put the ones you will need sooner on top.');
        else {
          t = T('La mesa: una carta va sobre otra de un número ' + (TB.updown ? 'más o uno menos' : 'más') + ' y ' + cond[TB.build] + (TB.wrap ? ' (la K puede ir sobre el A)' : '') + '. ', 'The table: a card goes on another one rank ' + (TB.updown ? 'higher or lower' : 'higher') + ' and ' + cond[TB.build] + (TB.wrap ? ' (a K can go on an A)' : '') + '. ');
          t += { one: T('Se mueve una carta cada vez' + (V.supermove ? ' (o varias si tienes huecos libres para ayudarte).' : '.'), 'Move one card at a time' + (V.supermove ? ' (or several if you have free spaces to help).' : '.')), seq: T('Puedes mover juntas las cartas que ya estén en orden.', 'You can move cards together if they are already in order.'), any: T('Puedes mover cualquier carta boca arriba con todo lo que tiene encima, aunque no esté en orden.', 'You can move any face-up card with everything on top of it, even out of order.'), run: T('Solo se mueven juntas las escaleras del mismo palo.', 'Only same-suit runs move together.'), crun: T('Se mueven juntas las escaleras del mismo color.', 'Same-colour runs move together.') }[TB.move] || '';
          t += ' ' + (TB.autoFill ? T('Los huecos se rellenan solos.', 'Empty spaces refill themselves.') : TB.empty === 'K' ? T('En un hueco solo cabe una K.', 'Only a K fits in an empty space.') : TB.empty === 'none' ? T('Los huecos no se rellenan.', 'Empty spaces are not refilled.') : typeof TB.empty === 'function' ? T('En un hueco solo cabe la carta justo anterior a la base (' + rk(wrap13((st.fb || 1) - 1)) + ').', 'Only the card just below the base (' + rk(wrap13((st.fb || 1) - 1)) + ') fits in an empty space.') : T('En un hueco cabe cualquier carta.', 'Any card fits in an empty space.'));
          if (TB.max) t += ' ' + T('Cada montón tiene como mucho ' + TB.max + ' cartas.', 'Each pile holds ' + TB.max + ' cards at most.');
        }
        out.push({ piles: tabs, t });
      });
      if (grid.length && !V.pair) out.push({ piles: grid, t: T('Las montañas: solo se juegan las cartas que no tienen otra encima. Las tapadas se dan la vuelta solas cuando quedan libres.', 'The peaks: only cards with nothing on top can be played. Face-down cards turn over by themselves when they become free.') });
      // 3. celdas y reserva
      if (all('cell').length) out.push({ piles: all('cell'), t: T('Las celdas: cada una guarda una carta mientras haces sitio. Úsalas con cabeza: si se llenan todas, te quedas sin margen.', 'The cells: each one holds a card while you make room. Use them wisely: if they all fill up, you run out of room.') });
      const res = all('res');
      if (res.length === 1) out.push({ piles: res, t: T('La reserva: su carta de arriba se puede jugar cuando quieras. Vaciarla es la clave de la partida.', 'The reserve: its top card can be played whenever you like. Emptying it is the key to the game.') + (TB.autoFill === 'res' ? T(' Además, rellena sola las columnas vacías.', ' It also refills empty columns by itself.') : '') });
      else if (res.length > 1) out.push({ piles: res, t: T('La reserva: cualquiera de estas cartas se puede jugar en cualquier momento.', 'The reserve: any of these cards can be played at any time.') });
      // 4. mazo
      const sk = all('stock');
      if (sk.length) {
        let t;
        if (ST.to === 'tab') t = T('El mazo: tócalo para repartir una carta a ' + (ST.cols ? 'cada una de las ' + ST.cols + ' primeras columnas' : 'cada columna') + (ST.needAll ? ' (no puede haber columnas vacías)' : '') + '.', 'The stock: tap it to deal one card to ' + (ST.cols ? 'each of the first ' + ST.cols + ' columns' : 'every column') + (ST.needAll ? ' (no column may be empty)' : '') + '.');
        else if (ST.to === 'found') t = T('El mazo: cuando no puedas jugar, tócalo para poner otra carta en la base.', 'The stock: when you cannot play, tap it to put a new card on the foundation.');
        else { const r = ST.redeals; t = T('El mazo: tócalo para sacar ' + (ST.n === 1 ? 'una carta' : ST.n + ' cartas') + ' al descarte; la de arriba se puede jugar. ', 'The stock: tap it to turn ' + (ST.n === 1 ? 'one card' : ST.n + ' cards') + ' onto the waste; the top one can be played. ') + (r === Infinity ? T('Cuando se acabe, dale la vuelta las veces que quieras.', 'When it runs out, turn it over as often as you like.') : r === 0 ? T('Ojo: el mazo se pasa una sola vez.', 'Careful: the stock goes round only once.') : T('Puedes darle la vuelta ' + (r === 1 ? 'una vez' : r + ' veces') + '.', 'You can turn it over ' + (r === 1 ? 'once' : r + ' times') + '.')); }
        out.push({ piles: sk.concat(all('waste')), t });
      }
      if (V.redeal) out.push({ btns: ['rdl'], t: T('🔀 Barajar: cuando te atasques, recoge las cartas de la mesa, las baraja y las reparte otra vez. Tienes ' + (V.redeal.times - (st.rr || 0)) + '.', '🔀 Shuffle: when you get stuck, it gathers the table cards, shuffles and deals them again. You have ' + (V.redeal.times - (st.rr || 0)) + '.') });
      }
      // 5. controles y una jugada de ejemplo
      out.push({ btns: ['hint', 'undo'], t: T('Toca una carta y va sola a su mejor sitio, o arrástrala tú. 💡 te enseña una jugada y ↩️ deshace la última. 📖 vuelve a abrir este tutorial.', 'Tap a card and it goes to its best place, or drag it yourself. 💡 shows you a move and ↩️ undoes the last one. 📖 opens this tutorial again.') });
      const m = hint(g);
      if (m) out.push({ move: m, t: T('Por ejemplo, ahora mismo puedes hacer esta jugada (en amarillo). ¡A jugar!', 'For example, right now you could make this move (in yellow). Let\'s play!') });
      return out;
    }
    function tutStart(g) { const s = g.s; s.tut = { steps: tutSteps(g), i: 0, t: 0 }; s.drag = null; A.tone(660, 0.06, 'sine', 0.05); }
    function tutNext(g, skip) {
      const s = g.s, tu = s.tut; if (!tu) return;
      tu.i++; tu.t = 0;
      if (skip || tu.i >= tu.steps.length) { s.tut = null; try { A.set('tut_' + (g.def && g.def.id), 1); } catch (e) {} return; }
      A.tone(560 + tu.i * 30, 0.05, 'sine', 0.04);
      const st = tu.steps[tu.i]; if (st.move) s.hl = { m: st.move, t: 6 };
    }
    function tutRects(g, step) {
      const s = g.s, L = layoutCards(g), r = [];
      for (const i of step.piles || []) { const q = pileRect(g, i, L); r.push({ x: q.x - 4, y: q.y - 4, w: q.w + 8, h: q.h + 8 }); }
      for (const id of step.btns || []) { const b = s.btns.find((x) => x.id === id); if (b) r.push({ x: b.x - 4, y: b.y - 4, w: b.w + 8, h: b.h + 8 }); }
      if (step.move) { const m = step.move; for (const i of m.pair || (m.single != null ? [m.single] : m.f != null ? [m.f, m.t] : m.stock ? kinds(s.D, 'stock') : [])) { const q = pileRect(g, i, L); r.push({ x: q.x - 4, y: q.y - 4, w: q.w + 8, h: q.h + 8 }); } }
      return r;
    }
    function wrapText(ctx, text, maxW, size) {
      ctx.font = '700 ' + size + 'px ' + A.FONT; const words = text.split(' '), lines = []; let cur = '';
      for (const w of words) { const t2 = cur ? cur + ' ' + w : w; if (ctx.measureText(t2).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t2; }
      if (cur) lines.push(cur); return lines;
    }
    function tutBox(g) {
      const s = g.s, tu = s.tut, step = tu.steps[tu.i], rs = tutRects(g, step);
      const W = g.W, bw = Math.min(W - 24, 460), size = W < 420 ? 14 : 16, ctx = document.createElement('canvas').getContext('2d');
      const lines = wrapText(ctx, step.t, bw - 32, size), pad = tu.guided ? 34 : 22, bh = pad + lines.length * size * 1.35 + 52;
      let top = rs.length ? Math.min(...rs.map((r) => r.y)) : g.H / 2, bot = rs.length ? Math.max(...rs.map((r) => r.y + r.h)) : g.H / 2;
      let y = bot + 12 + bh < g.bot ? bot + 12 : top - 12 - bh > g.top ? top - 12 - bh : g.bot - bh - 8;
      const x = (W - bw) / 2;
      return { x, y, w: bw, h: bh, lines, size, rs, pad, next: { x: x + bw - 132, y: y + bh - 44, w: 120, h: 34 }, skip: { x: x + 12, y: y + bh - 44, w: tu.guided ? 70 : 100, h: 34 }, auto: tu.guided ? { x: x + 88, y: y + bh - 44, w: 100, h: 34 } : null };
    }
    function drawTut(g, ctx) {
      const s = g.s, tu = s.tut; if (!tu) return; tu.t += A.fdt;
      const b = tutBox(g), k = Math.min(1, tu.t * 4);
      ctx.save(); ctx.globalAlpha = 0.62 * k; ctx.fillStyle = '#0b0820';
      ctx.beginPath(); ctx.rect(0, 0, g.W, g.H); for (const r of b.rs) { const q = Math.min(12, r.w / 2, r.h / 2); ctx.moveTo(r.x + q, r.y); ctx.arcTo(r.x + r.w, r.y, r.x + r.w, r.y + r.h, q); ctx.arcTo(r.x + r.w, r.y + r.h, r.x, r.y + r.h, q); ctx.arcTo(r.x, r.y + r.h, r.x, r.y, q); ctx.arcTo(r.x, r.y, r.x + r.w, r.y, q); ctx.closePath(); } ctx.fill('evenodd'); ctx.restore();
      const pulse = 0.6 + 0.4 * Math.sin(g.rt * 5);
      for (const r of b.rs) { ctx.strokeStyle = `rgba(255,212,59,${pulse})`; ctx.lineWidth = 3; A.rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.stroke(); }
      ctx.save(); ctx.globalAlpha = k; ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 18; ctx.fillStyle = '#fffdf5'; A.rr(ctx, b.x, b.y, b.w, b.h, 16); ctx.fill(); ctx.restore();
      ctx.globalAlpha = k;
      if (!tu.guided) A.txt(ctx, (tu.i + 1) + ' / ' + tu.steps.length, b.x + b.w - 16, b.y + 14, 12, '#868e96', 'right', 800);
      b.lines.forEach((ln, n) => A.txt(ctx, ln, b.x + 16, b.y + b.pad + n * b.size * 1.35 + b.size * 0.4, b.size, '#212529', 'left', 700));
      const last = tu.i === tu.steps.length - 1;
      ctx.fillStyle = '#ffd43b'; A.rr(ctx, b.next.x, b.next.y, b.next.w, b.next.h, 17); ctx.fill();
      const gd = tu.guided;
      A.txt(ctx, gd ? (last ? T('Ver jugada ▶', 'Show me ▶') : T('Siguiente ▶', 'Next ▶')) : last ? T('¡A jugar!', "Let's play!") : T('Siguiente ▶', 'Next ▶'), b.next.x + b.next.w / 2, b.next.y + b.next.h / 2, 15, '#2a2100', 'center', 900);
      if (!last || gd) A.txt(ctx, gd ? T('Salir', 'Exit') : T('Saltar', 'Skip'), b.skip.x + b.skip.w / 2, b.skip.y + b.skip.h / 2, 14, '#868e96', 'center', 800);
      if (gd) { A.txt(ctx, '👀 DEMO', b.x + 16, b.y + 14, 12, '#e8590c', 'left', 900); ctx.strokeStyle = '#ced4da'; ctx.lineWidth = 2; A.rr(ctx, b.auto.x, b.auto.y, b.auto.w, b.auto.h, 17); ctx.stroke(); A.txt(ctx, '▶▶ Auto', b.auto.x + b.auto.w / 2, b.auto.y + b.auto.h / 2, 14, '#495057', 'center', 900); }
      ctx.globalAlpha = 1;
    }
    function tutTap(g, p) {
      const b = tutBox(g), inR = (r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
      if (inR(b.skip) && g.s.tut.i < g.s.tut.steps.length - 1) return tutNext(g, true);
      tutNext(g);
    }

    /* ---------- demo guiada: primero se explica la jugada (texto corto + «Ver jugada»), luego se hace despacio ---------- */
    const SHOTM = typeof location !== 'undefined' && /[?&]shot=1/.test(location.search);
    const nm = (x) => RANK[R(x)] + SUIT[S(x)];
    function explain(g, m) { return m.f != null && g.s.D[m.t].tb ? withTB(g.s.D[m.t], () => explain0(g, m)) : explain0(g, m); }
    function explain0(g, m) {
      const s = g.s, D = s.D, st = s.st;
      if (m.stock) { if (ST.to === 'tab') return T('No hay más jugadas: toca el mazo para repartir una carta a cada columna.', 'No more moves: tap the stock to deal a card to each column.'); if (ST.to === 'found') return T('No hay jugada: toca el mazo para poner otra carta en la base.', 'No move: tap the stock to put a new card on the foundation.'); return m.redeal ? T('El mazo se ha acabado: tócalo para darle la vuelta.', 'The stock is empty: tap it to turn it over.') : T('No hay nada mejor: toca el mazo para sacar carta.', 'Nothing better: tap the stock to draw.'); }
      if (m.rdl) return T('Atascados: pulsa 🔀 para barajar y repartir otra vez.', 'Stuck: press 🔀 to shuffle and deal again.');
      if (m.single != null) return V.singleSay ? V.singleSay(top(st, m.single)) : T('La K vale 13 ella sola: tócala y se va.', 'A K is worth 13 by itself: tap it and it goes.');
      if (m.pair && V.pairSay) { const cs = m.pair.map((i) => top(st, i)), ns = cs.map(nm); return V.pairSay(cs, ns.slice(0, -1).join(', ') + T(' y ', ' and ') + ns[ns.length - 1]); }
      if (m.pair) { const [a, b] = m.pair; return T('El ' + nm(top(st, a)) + ' y el ' + nm(top(st, b)) + ' suman 13: tócalos y se van.', nm(top(st, a)) + ' and ' + nm(top(st, b)) + ' add up to 13: tap them and they go.'); }
      const p = st.p[m.f], c = p[p.length - m.n], q = st.p[m.t], on = q.length ? q[q.length - 1] : null, df = D[m.f], dt = D[m.t];
      const below = p.length > m.n ? p[p.length - m.n - 1] : null;
      let t;
      if (dt.k === 'found') t = F.mode === 'updown' ? T('El ' + nm(c) + ' es uno más o uno menos que el ' + nm(on) + ': a la base.', nm(c) + ' is one away from ' + nm(on) + ': onto the foundation.') : T('El ' + nm(c) + ' sube a su base.', nm(c) + ' goes up to its foundation.');
      else if (dt.k === 'cell') t = T('Guarda el ' + nm(c) + ' en una celda para hacer sitio.', 'Park ' + nm(c) + ' in a cell to make room.');
      else if (dt.k === 'grid') t = dt.c === 0 ? T('Un 2 al principio de la fila: el ' + nm(c) + '.', 'A 2 at the start of the row: ' + nm(c) + '.') : T('El ' + nm(c) + ' va justo detrás del ' + nm(st.p[m.t - 1][0]) + '.', nm(c) + ' goes right after ' + nm(st.p[m.t - 1][0]) + '.');
      else if (!on) t = T('Lleva el ' + nm(c) + (m.n > 1 ? ' (con lo que tiene encima)' : '') + ' al hueco libre.', 'Move ' + nm(c) + (m.n > 1 ? ' (with what is on top)' : '') + ' to the empty space.');
      else {
        const why = TB.build === 'free' ? '' : TB.build === 'alt' ? T(': uno menos y de otro color', ': one lower, other colour') : TB.build === 'suit' ? T(': mismo palo, uno menos', ': same suit, one lower') : TB.build === 'color' ? T(': mismo color, uno menos', ': same colour, one lower') : TB.build === 'notsuit' ? T(': uno menos y de otro palo', ': one lower, other suit') : T(': uno menos', ': one lower');
        t = T((m.n > 1 ? 'Mueve el ' + nm(c) + ' y las ' + (m.n - 1) + ' de encima' : 'Pon el ' + nm(c)) + ' sobre el ' + nm(on) + (TB.updown ? T(': uno más o uno menos', '') : why) + '.', (m.n > 1 ? 'Move ' + nm(c) + ' and the ' + (m.n - 1) + ' on top' : 'Put ' + nm(c)) + ' on ' + nm(on) + (TB.updown ? ': one up or down' : why) + '.');
        if (TB.build === 'free') t = T('El ' + nm(c) + ' no puede subir aún: al descarte, encima del ' + nm(on) + '.', nm(c) + ' cannot go up yet: onto the waste pile, over ' + nm(on) + '.');
      }
      if (df.k === 'cell' && dt.k !== 'cell') t += T(' La celda queda libre.', ' The cell is free again.');
      if (below != null && !isUp(below)) t += T(' Así se destapa una carta.', ' That uncovers a card.');
      else if (below == null && df.k === 'tab' && dt.k !== 'tab') t += T(' Y queda un hueco.', ' And a space opens up.');
      if (df.k === 'grid' && kinds(D, 'grid').length && !V.pair && F.mode === 'updown') t += T(' Quedan libres las cartas de debajo.', ' The cards below become free.');
      return t;
    }
    function guideNext(g, exit) {
      const s = g.s; if (!s.tut || !s.tut.guided) return false;
      if (exit) { s.tut = null; s.hl = null; return false; }
      s.tut.i++; s.tut.t = 0; A.tone(560, 0.05, 'sine', 0.04);
      if (s.tut.i >= s.tut.steps.length) { s.tut = null; s.dgReady = true; }
      return true;
    }
    function guidedDemo(g, m) {
      const s = g.s, steps = [];
      if (!s.dgIntro) { s.dgIntro = true; const goal = tutSteps(g)[0]; if (goal) steps.push({ piles: goal.piles, t: goal.t.split(/(?<=[.!])\s/)[0] }); }
      steps.push({ move: m, t: explain(g, m) });
      s.tut = { steps, i: 0, t: 0, guided: true }; s.dgReady = false; s.hl = { m, t: 999 };
      const out = [{ until: () => s.dgReady }], clear = { until: () => { s.hl = null; return true; } };
      if (m.stock) { const i = kinds(s.D, 'stock')[0]; out.push({ tap: center(g, i, s.st.p[i].length - 1), after: 1 }); }
      else if (m.rdl) { const b = s.btns.find((q) => q.id === 'rdl'); out.push({ tap: [b.x + b.w / 2, b.y + b.h / 2], after: 1.2 }); }
      else if (m.single != null) out.push({ tap: center(g, m.single, s.st.p[m.single].length - 1), after: 1 });
      else if (m.pair) m.pair.forEach((a, q) => out.push({ tap: center(g, a, s.st.p[a].length - 1), after: q === m.pair.length - 1 ? 1 : 0.8 }));
      else { const k = s.st.p[m.f].length - m.n; out.push({ drag: [center(g, m.f, k), dropPoint(g, m.t)], dur: 1.2, after: 1 }); }
      out.push(clear);
      return out;
    }

    return {
      lives: 0, levels: 0, cap: 20, demoTime: 3600,
      demoQuiet: (g) => SHOTM || g.demoAuto ? false : g.s && g.s.tut && g.s.tut.guided ? 'all' : true,
      demoTap(g, x, y) { const s = g.s; if (g.demoAuto) return false; if (!s || !s.tut || !s.tut.guided) return !!(s && s.D && !s.done); const b = tutBox(g), inR = (r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; if (inR(b.skip)) return guideNext(g, true); if (b.auto && inR(b.auto)) { g.demoAuto = true; s.tut = null; s.hl = null; s.dgReady = true; return true; } return guideNext(g); },
      demoKey(g, k) { const s = g.s; if (k === 'BACK' || k === 'Escape' || k === 'Backspace') { if (s && s.tut && s.tut.guided) guideNext(g, true); return false; } if (s && s.tut && s.tut.guided && k === 'ArrowRight') { g.demoAuto = true; s.tut = null; s.hl = null; s.dgReady = true; return true; } if (s && s.tut && s.tut.guided && (k === 'OK' || k === 'Enter' || k === ' ')) return guideNext(g); return !g.demoAuto; },
      setup(g) {
        const { D, st } = newDeal(g);
        g.s = { D, st, hist: [], undos: 0, hints: 0, moves: 0, seen: new Set([vkey(st)]), sel: null, done: false, objs: {}, drag: null, stuck: false, pend: 0 };
        place(g);
        // al empezar: las cartas salen del mazo una a una
        if (!g.demoOn && !/[?&]shot=1/.test(location.search) && !A.get('tut_' + (g.def && g.def.id), 0)) g.s.tutPend = 0.9;
        layoutCards(g).forEach((o, n) => { const ob = g.s.objs[o.c] = {}; ob.__gl = { x: g.W / 2 - g.s.cw / 2, y: g.bot + 20 + n * 2, a: 1, f: A.fno }; });
        A.sfx.whoosh();
      },
      layout(g) { if (g.s && g.s.D) { place(g); g.s.felt = null; } },
      down(g, p) {
        const s = g.s; if (!s.D || s.done) return;
        if (s.tut) return;
        for (const b of s.btns) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { s.btnDown = b.id; return; }
        const h = hit(g, p.x, p.y); s.press = h; if (!h || h.k < 0) return;
        const n = s.st.p[h.pile].length - h.k;
        if (canTake(s.st, s.D, h.pile, n)) { const o = h.o; s.drag = { pile: h.pile, k: h.k, n, dx: p.x - o.px, dy: p.y - o.py, x: p.x, y: p.y, moved: false }; }
      },
      move(g, p) { const d = g.s.drag; if (!d) return; d.x = p.x; d.y = p.y; if (Math.hypot(p.x - p.sx, p.y - p.sy) > 10) d.moved = true; },
      up(g, p) {
        const s = g.s; if (!s.D) return;
        if (s.tut) return tutTap(g, p);
        const d = s.drag; s.drag = null;
        if (s.btnDown) {
          const id = s.btnDown; s.btnDown = null;
          if (id === 'undo') return doUndo(g);
          if (id === 'tut') return tutStart(g);
          if (id === 'rdl') { if (V.redeal && (s.st.rr || 0) < V.redeal.times) commit(g, { rdl: 1 }); else A.sfx.bad(); return; }
          if (id === 'hint') { const m = hint(g); s.hints++; if (m) { s.hl = { m, t: 2.2 }; A.tone(880, 0.06, 'sine', 0.06); } else g.message(T('No veo jugadas', 'No moves found'), 1.6); return; }
          return;
        }
        if (s.done) return;
        if (d && d.moved) {
          const L = layoutCards(g), t = dropTarget(g, d.x - d.dx + s.cw / 2, d.y - d.dy + s.ch * 0.35, L);
          if (t != null && V.pair && d.n === 1 && pairFree(s.st, s.D, t) && V.pair(top(s.st, d.pile), top(s.st, t), s.D[d.pile], s.D[t], s.st)) return commit(g, { pair: [d.pile, t] });
          if (t != null && canDrop(s.st, s.D, d.pile, d.n, t)) return commit(g, { f: d.pile, n: d.n, t });
          if (t != null && t !== d.pile) A.sfx.bad();
          return;
        }
        const h = s.press; s.press = null;
        if (h) tapPile(g, h.pile, h.k < 0 ? s.st.p[h.pile].length - 1 : h.k);
      },
      key(g, k, dn) { if (!dn) return; if (g.s.tut) { if (k === 'Escape' || k === 'Backspace') tutNext(g, true); else if (k === 'Enter' || k === ' ' || k === 'ArrowRight') tutNext(g); return; } if (k === 'z' || k === 'Backspace') doUndo(g); if (k === 'h') { const m = hint(g); if (m) g.s.hl = { m, t: 2.2 }; } },
      update(g, dt) {
        const s = g.s; if (!s.D) return;
        if (s.wob) { s.wob.t -= dt; if (s.wob.t <= 0) s.wob = null; }
        if (s.hl) { s.hl.t -= dt; if (s.hl.t <= 0) s.hl = null; }
        updCascade(g, dt);
        if (s.tutPend != null && g.state === 'play') { s.tutPend -= dt; if (s.tutPend <= 0) { s.tutPend = null; if (!g.demoOn) tutStart(g); } }
        // final automático: todo a la vista y sin mazo → las cartas suben solas
        if (!s.done && F.mode === 'build' && V.autoFinish !== false && !s.drag) {
          const all = s.st.p.every((p, i) => s.D[i].k === 'found' || s.D[i].k === 'disc' || p.every(isUp)), noStock = kinds(s.D, 'stock').every((i) => !s.st.p[i].length) && kinds(s.D, 'waste').every((i) => !s.st.p[i].length);
          if (all && noStock) {
            s.autoT = (s.autoT || 0) - dt;
            if (s.autoT <= 0) { s.autoT = 0.08; const m = moves(s.st, s.D).find((q) => q.f != null && s.D[q.t].k === 'found' && s.D[q.f].k !== 'found'); if (m) commit(g, m); }
          }
        }
      },
      draw(g, ctx) {
        const s = g.s; table(g, ctx); if (!s.D) return;
        const L = layoutCards(g), d = s.drag && s.drag.moved ? s.drag : null;
        const dragging = new Set(); if (d) L.forEach((o) => { if (o.pile === d.pile && o.k >= d.k) dragging.add(o.c); });
        let okT = new Set(); if (d) s.D.forEach((_, i) => { if (canDrop(s.st, s.D, d.pile, d.n, i)) okT.add(i); });
        const hl = s.hl ? s.hl.m : null, pulse = 0.55 + 0.45 * Math.sin(g.rt * 7);
        const hlSrc = hl && hl.f != null ? hl.f : null, hlDst = hl && hl.f != null ? hl.t : null, hlPair = hl ? (hl.pair || (hl.single != null ? [hl.single] : null)) : null;
        s.D.forEach((dd, i) => { if (dd.k === 'disc' && dd.hide) return; slot(g, ctx, dd, okT.has(i) ? '#8ce99a' : (i === hlDst || (hl && hl.stock && dd.k === 'stock')) ? `rgba(255,212,59,${pulse})` : null); });
        const lastOf = {}; for (const o of L) lastOf[o.pile] = o.k;
        for (const o of L) {
          if (dragging.has(o.c)) continue;
          if (o.stack && o.k < lastOf[o.pile] - 2) continue;
          const ob = s.objs[o.c] || (s.objs[o.c] = {}); let [x, y] = A.glide(ob, o.px, o.py, 16);
          if (s.wob && s.wob.pile === o.pile && (s.wob.k == null || o.k >= s.wob.k)) x += Math.sin(s.wob.t * 45) * 3;
          if (ob.wasUp === false && o.up) ob.flip = 0; ob.wasUp = o.up; let flip = null; if (ob.flip != null) { ob.flip += A.fdt * 4; flip = ob.flip; if (ob.flip >= 1) ob.flip = null; }
          const free = s.D[o.pile].k === 'grid' ? freeGrid(s.st, s.D, o.pile) : true;
          let glow = null;
          if ((s.sel === o.pile || (s.selG && s.selG.indexOf(o.pile) >= 0)) && o.top) glow = '#4dabf7';
          else if (hlSrc === o.pile && o.k >= s.st.p[o.pile].length - hl.n) glow = `rgba(255,212,59,${pulse})`;
          else if (hlPair && hlPair.indexOf(o.pile) >= 0 && o.top) glow = `rgba(255,212,59,${pulse})`;
          if (s.done && s.D[o.pile].k === 'found') y += Math.sin(g.rt * 4 + o.c) * 3;
          drawCard(g, ctx, o.c, flip != null && flip < 0.5 ? false : o.up, x, y, { flip, glow, dim: !free && o.up && V.dimBlocked !== false });
        }
        if (d) { const base = L.find((q) => q.pile === d.pile && q.k === d.k); L.forEach((o) => { if (!dragging.has(o.c)) return; const ob = s.objs[o.c] || (s.objs[o.c] = {}), x = d.x - d.dx + (o.px - base.px), y = d.y - d.dy + (o.py - base.py); ob.__gl = { x, y, a: 1, f: A.fno }; drawCard(g, ctx, o.c, true, x, y); }); }
        drawCascade(g, ctx);
        // franja de arriba
        const txt = V.status ? V.status(s.st, s.D, g) : '';
        let fz = Math.min(14, g.W / 30); const room = s.btns[0].x - 18; ctx.font = '800 ' + fz + 'px ' + A.FONT; const tw = ctx.measureText(A.L(txt)).width; if (tw > room) fz = Math.max(9, fz * room / tw);
        A.txt(ctx, txt, 10, g.top + 22, fz, '#fff', 'left', 800, 'rgba(0,0,0,.35)');
        for (const b of s.btns) {
          const on = b.id === 'rdl' ? (s.st.rr || 0) < V.redeal.times : true;
          ctx.fillStyle = s.btnDown === b.id ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.28)'; A.rr(ctx, b.x, b.y, b.w, b.h, 11); ctx.fill();
          ctx.globalAlpha = on ? 1 : 0.35; A.emoji(ctx, b.e, b.x + b.w / 2, b.y + b.h / 2, 19); ctx.globalAlpha = 1;
          if (b.id === 'rdl') A.txt(ctx, String(V.redeal.times - (s.st.rr || 0)), b.x + b.w - 5, b.y + b.h - 6, 11, '#ffd43b', 'center', 900, 'rgba(0,0,0,.6)');
        }
        if (s.tut) drawTut(g, ctx);
      },
      demo(g) {
        const s = g.s; if (!s.D || s.done) return { wait: 0.5 };
        const m = hint(g); if (!m) return { wait: 1 };
        if (!SHOTM && !g.demoAuto) return guidedDemo(g, m);
        const say = s.moves === 0 && V.demoSay ? V.demoSay : null;
        if (m.stock) { const i = kinds(s.D, 'stock')[0]; return { tap: center(g, i, s.st.p[i].length - 1), after: 0.35, say }; }
        if (m.rdl) { const b = s.btns.find((q) => q.id === 'rdl'); return { tap: [b.x + b.w / 2, b.y + b.h / 2], after: 0.5, say }; }
        if (m.single != null) return { tap: center(g, m.single, s.st.p[m.single].length - 1), after: 0.3, say };
        if (m.pair) return m.pair.map((a, q) => q ? { tap: center(g, a, s.st.p[a].length - 1), after: q === m.pair.length - 1 ? 0.35 : 0.25 } : { tap: center(g, a, s.st.p[a].length - 1), after: 0.25, say });
        const k = s.st.p[m.f].length - m.n;
        return { drag: [center(g, m.f, k), dropPoint(g, m.t)], dur: 0.42, after: 0.18, say };
      },
      /* ---------- vídeo «cómo se juega» (ArcadeRecorder --tutoriales): /<id>/<idioma>?rec=1&tut=1 ----------
         Cartela de entrada, los pasos del tutorial con sus montones resaltados, unas jugadas de ejemplo explicadas y hechas
         despacio, y cartela final con la dirección del juego. Parámetros de la URL (todos opcionales):
           moves=6   jugadas de ejemplo          read=1   velocidad de lectura (1,3 = textos un 30 % más tiempo en pantalla)
           url=…     dirección que se anuncia     hook=…   frase de la entrada      cta=…  frase final      extra=…  línea extra final
           outro=5   segundos de la cartela final   intro=3,2   segundos de la entrada */
      recScene(g, Q) {
        if (!Q.has('tut')) return null;
        const D0 = this, num = (k, d) => (Q.has(k) && Q.get(k) !== '' && isFinite(+Q.get(k)) ? +Q.get(k) : d);
        const NM = Math.max(0, Math.min(40, Math.round(num('moves', 6)))), READ = Math.max(0.4, num('read', 1));
        const host = Q.get('site') || location.host, id = g.def.id, title = g.def.title, emo = g.def.emoji || '🃏';
        const url = Q.get('url') || host + '/' + id;
        const hook = Q.get('hook') || T('Aprende a jugar en un minuto', 'Learn to play in one minute');
        const cta = Q.get('cta') || T('Juega gratis en el navegador', 'Play free in your browser');
        const extra = Q.has('extra') ? Q.get('extra') : T('Más de 100 solitarios con cartas grandes', 'Over 100 solitaires with big cards');
        const accent = g.def.color || '#ffd43b', bg = g.def.bg || ['#147a52', '#0d3b2e'];
        g.demoOn = true; g.level = 1; D0.setup(g); const s = g.s; s.tutPend = null; g.score = 0;
        // línea de tiempo: el tiempo de cada texto depende de lo largo que sea
        const readT = (txt, lo, hi) => Math.max(lo, Math.min(hi, (1.4 + String(txt).split(/\s+/).length * 0.3) * READ));
        const steps = tutSteps(g);
        const TI = Math.max(1.5, num('intro', 3.2)), OUT = Math.max(2.5, num('outro', 5.5));
        let t = TI; const tl = [];
        steps.forEach((st, i) => { const d = readT(st.t, 3.6, 12); tl.push({ kind: 'step', i, st, t0: t, t1: t + d }); t += d; });
        const MR = 3.4 * READ, MA = 1.3, MP = 0.9;   // por jugada: leer, moverse, pausa
        for (let j = 0; j < NM; j++) { tl.push({ kind: 'move', j, t0: t, t1: t + MR + MA + MP }); t += MR + MA + MP; }
        const TO = t, DUR = t + OUT;
        const cues = [{ t: 0.05, s: 'whoosh' }, { t: 0.35, s: 'pop' }, { t: TO + 0.1, s: 'whoosh' }, { t: TO + 0.6, s: 'ding' }];
        tl.forEach((p) => { if (p.kind === 'step') cues.push({ t: p.t0 + 0.05, s: 'pop' }); else { cues.push({ t: p.t0 + 0.05, s: 'tick' }, { t: p.t0 + MR + 0.05, s: 'whoosh' }, { t: p.t0 + MR + MA, s: 'pop' }); } });
        const FS = Math.round(Math.max(17, Math.min(30, Math.min(g.W, g.H) * 0.05)));
        const ease = (k) => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3), backE = (k) => { k = Math.max(0, Math.min(1, k)); const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
        const TF = A.TFONT || A.FONT;
        // jugadas: se eligen al llegar a cada una (con la pista del juego) y se recuerdan
        const mv = [];
        function moveOf(j) {
          if (mv[j] !== undefined) return mv[j];
          const m = s.done ? null : hint(g);
          let plan = null;
          if (m && m.f != null) {   // origen y destino de la primera carta que se mueve, para dibujar el arrastre
            const L = layoutCards(g), k = s.st.p[m.f].length - m.n, base = L.find((o) => o.pile === m.f && o.k === k), c = s.st.p[m.f][k];
            const keep = s.st; s.st = apply(keep, s.D, m); const L2 = layoutCards(g); s.st = keep;
            const dst = L2.find((o) => o.c === c || o.c === c % DOWN);
            const dp = dropPoint(g, m.t);
            if (base) plan = { k, x0: base.px, y0: base.py, x1: dst ? dst.px : dp[0] - s.cw / 2, y1: dst ? dst.py : dp[1] - s.ch * 0.6 };
          }
          mv[j] = m ? { m, text: explain(g, m), plan, done: false } : null;
          return mv[j];
        }
        function tapPoints(m) {
          if (m.stock) { const i = kinds(s.D, 'stock')[0]; return [center(g, i, s.st.p[i].length - 1)]; }
          if (m.rdl) { const b = s.btns.find((q) => q.id === 'rdl'); return b ? [[b.x + b.w / 2, b.y + b.h / 2]] : []; }
          if (m.single != null) return [center(g, m.single, s.st.p[m.single].length - 1)];
          if (m.pair) return m.pair.map((i) => center(g, i, s.st.p[i].length - 1));
          return [];
        }
        // dibujo: oscurecer todo menos lo resaltado, cuadro de texto que aparece palabra a palabra, cabecera
        function dim(ctx, rs, k) {
          ctx.save(); ctx.globalAlpha = 0.6 * k; ctx.fillStyle = '#0b0820'; ctx.beginPath(); ctx.rect(0, 0, g.W, g.H);
          for (const r of rs) { const q = Math.min(12, r.w / 2, r.h / 2); ctx.moveTo(r.x + q, r.y); ctx.arcTo(r.x + r.w, r.y, r.x + r.w, r.y + r.h, q); ctx.arcTo(r.x + r.w, r.y + r.h, r.x, r.y + r.h, q); ctx.arcTo(r.x, r.y + r.h, r.x, r.y, q); ctx.arcTo(r.x, r.y, r.x + r.w, r.y, q); ctx.closePath(); }
          ctx.fill('evenodd'); ctx.restore();
          const pulse = 0.6 + 0.4 * Math.sin(g.rt * 5);
          for (const r of rs) { ctx.save(); ctx.globalAlpha = k; ctx.strokeStyle = `rgba(255,212,59,${pulse})`; ctx.lineWidth = 4; A.rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.stroke(); ctx.restore(); }
        }
        function box(ctx, text, rs, tt, label) {
          const bw = Math.min(g.W - 28, 640), lines = wrapText(ctx, text, bw - 40, FS), lh = FS * 1.34, lab = label ? FS * 0.75 + 12 : 0, bh = 30 + lab + lines.length * lh;
          const top = rs.length ? Math.min(...rs.map((r) => r.y)) : g.H / 2, bot = rs.length ? Math.max(...rs.map((r) => r.y + r.h)) : g.H / 2;
          const y = bot + 18 + bh < g.H - 24 ? bot + 18 : top - 18 - bh > 70 ? top - 18 - bh : g.H - bh - 28, x = (g.W - bw) / 2;
          const k = backE(tt / 0.35);
          ctx.save(); ctx.translate(g.W / 2, y + bh / 2); ctx.scale(k, k); ctx.translate(-g.W / 2, -(y + bh / 2));
          ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 22; ctx.fillStyle = '#fffdf5'; A.rr(ctx, x, y, bw, bh, 18); ctx.fill(); ctx.shadowBlur = 0;
          ctx.fillStyle = accent; A.rr(ctx, x, y, 8, bh, 4); ctx.fill();
          if (label) A.txt(ctx, label, x + 22, y + 14 + FS * 0.37, FS * 0.62, '#e8590c', 'left', 900);
          let shown = Math.floor(tt / 0.07) + 1;   // palabras que ya se ven
          lines.forEach((ln, n) => {
            const ws = ln.split(' '), part = ws.slice(0, Math.max(0, shown)).join(' '); shown -= ws.length;
            if (part) A.txt(ctx, part, x + 22, y + 15 + lab + n * lh + FS * 0.55, FS, '#212529', 'left', 700);
          });
          ctx.restore();
          return { y, h: bh };
        }
        function header(ctx, text, sub) {
          ctx.save(); ctx.font = '900 ' + Math.round(FS * 0.72) + 'px ' + A.FONT;
          const w = Math.min(g.W - 20, ctx.measureText(text).width + FS * 1.6), h = FS * 1.35, y = 10;
          ctx.fillStyle = 'rgba(0,0,0,.62)'; A.rr(ctx, g.W / 2 - w / 2, y, w, h, h / 2); ctx.fill(); ctx.restore();
          A.txt(ctx, text, g.W / 2, y + h / 2 + 1, FS * 0.72, '#fff', 'center', 900);
          if (sub != null) { ctx.fillStyle = 'rgba(255,255,255,.2)'; A.rr(ctx, g.W / 2 - w / 2 + 14, y + h + 6, w - 28, 6, 3); ctx.fill(); ctx.fillStyle = accent; A.rr(ctx, g.W / 2 - w / 2 + 14, y + h + 6, (w - 28) * sub, 6, 3); ctx.fill(); }
        }
        function footer(ctx) {
          const txt = emo + ' ' + title + '  ·  ' + url.replace(/^https?:\/\//, ''), fz = Math.round(FS * 0.7);
          ctx.save(); ctx.font = '900 ' + fz + 'px ' + A.FONT; const w = Math.min(g.W - 24, ctx.measureText(txt).width + fz * 2), h = fz * 2.1, y = g.H - h - 18;
          ctx.globalAlpha = 0.92; ctx.fillStyle = 'rgba(0,0,0,.55)'; A.rr(ctx, g.W / 2 - w / 2, y, w, h, h / 2); ctx.fill(); ctx.restore();
          A.txt(ctx, txt, g.W / 2, y + h / 2 + 1, Math.min(fz, (g.W - 50) / Math.max(1, txt.length) * 1.8), '#fff', 'center', 900);
        }
        function finger(ctx, x, y, press) { A.emoji(ctx, '👆', x + s.cw * 0.12, y + s.cw * 0.45, s.cw * 0.85 * (1 - press * 0.12), { rot: -0.15 }); if (press > 0) { ctx.save(); ctx.globalAlpha = press * 0.7; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 12 + (1 - press) * 26, 0, TAU2); ctx.stroke(); ctx.restore(); } }
        const TAU2 = Math.PI * 2;
        function card(ctx, k, a, b) {   // cartela de entrada (a = segundos desde que empezó) o de salida (b)
          const m = Math.min(g.W, g.H), cy = g.H * (b != null ? 0.3 : 0.36), e = backE((b != null ? b : a) / 0.5), at = (t0) => k * Math.min(1, Math.max(0, ((b != null ? b : a) - t0) * 3));
          ctx.save(); ctx.globalAlpha = k;
          const gr = ctx.createLinearGradient(0, 0, 0, g.H); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]); ctx.fillStyle = gr; ctx.fillRect(0, 0, g.W, g.H);
          ctx.globalAlpha = k * 0.12; for (let i = 0; i < 14; i++) { const em = ['♠️', '♥️', '♦️', '♣️'][i % 4], x = ((i * 0.37 + g.rt * 0.03) % 1) * g.W, y = ((i * 0.61 + g.rt * 0.05 * (i % 3 + 1)) % 1.2) * g.H - 40; A.emoji(ctx, em, x, y, 42, { rot: Math.sin(g.rt + i) * 0.4 }); }
          ctx.restore();
          ctx.save(); ctx.globalAlpha = k; ctx.translate(g.W / 2, cy + Math.sin(g.rt * 3) * m * 0.012); ctx.scale(e, e); ctx.rotate(Math.sin(g.rt * 1.7) * 0.06); A.emoji(ctx, emo, 0, 0, m * 0.26); ctx.restore();
          ctx.save(); ctx.globalAlpha = k;
          A.txt(ctx, title, g.W / 2, cy + m * 0.25, Math.min(m * 0.11, (g.W * 0.9) / Math.max(5, title.length) * 1.75), '#fff', 'center', 900, 'rgba(0,0,0,.5)', TF);
          ctx.restore();
          if (b == null) {
            const k2 = backE((a - 0.35) / 0.4), lb = '📖 ' + T('CÓMO SE JUEGA', 'HOW TO PLAY');
            ctx.save(); ctx.globalAlpha = k; ctx.translate(g.W / 2, cy + m * 0.38); ctx.scale(k2, k2);
            ctx.font = '900 ' + Math.round(m * 0.05) + 'px ' + A.FONT; const w = ctx.measureText(lb).width + m * 0.08;
            ctx.fillStyle = accent; A.rr(ctx, -w / 2, -m * 0.045, w, m * 0.09, m * 0.045); ctx.fill(); A.txt(ctx, lb, 0, 2, m * 0.05, '#1b1b2f', 'center', 900);
            ctx.restore();
            ctx.save(); ctx.globalAlpha = at(0.8); A.txt(ctx, hook, g.W / 2, cy + m * 0.5, m * 0.042, 'rgba(255,255,255,.92)', 'center', 800); ctx.restore();
          } else {
            ctx.save(); ctx.globalAlpha = k; A.txt(ctx, T('¡Ahora te toca a ti!', 'Now it\'s your turn!'), g.W / 2, cy + m * 0.37, m * 0.055, '#ffe066', 'center', 900, 'rgba(0,0,0,.4)'); ctx.restore();
            ctx.save(); ctx.globalAlpha = at(0.6); A.txt(ctx, cta, g.W / 2, cy + m * 0.48, m * 0.045, '#fff', 'center', 800); ctx.restore();
            const e3 = backE((b - 0.9) / 0.4), bob = 1 + 0.035 * Math.sin(g.rt * 6);
            ctx.save(); ctx.globalAlpha = k; ctx.translate(g.W / 2, cy + m * 0.6); ctx.scale(e3 * bob, e3 * bob);
            ctx.font = '900 ' + Math.round(m * 0.052) + 'px ' + A.FONT; const uw = Math.min(g.W * 0.94, ctx.measureText(url).width + m * 0.12), sz = Math.min(m * 0.052, (g.W * 0.94 - m * 0.12) / Math.max(1, url.length) * 1.75);
            ctx.fillStyle = accent; A.rr(ctx, -uw / 2, -m * 0.06, uw, m * 0.12, m * 0.06); ctx.fill(); A.txt(ctx, url, 0, 2, sz, '#1b1b2f', 'center', 900);
            ctx.restore();
            if (extra) { ctx.save(); ctx.globalAlpha = at(1.5); A.txt(ctx, extra, g.W / 2, cy + m * 0.74, m * 0.04, 'rgba(255,255,255,.85)', 'center', 800); ctx.restore(); }
          }
        }
        return {
          kind: 'tutorial', dur: DUR, cues,
          info: { kind: 'tutorial', firstMove: +(tl.find((p) => p.kind === 'move') || { t0: TO }).t0.toFixed(2), outro: +TO.toFixed(2), id, title, url: /^https?:/.test(url) ? url : 'https://' + url, steps: steps.length, moves: NM, tag: g.def.tag || '', emoji: emo },
          frame(t, dt, ctx) {
            A.fdt = dt; A.fno++; g.rt = t; g.t = t;
            const ph = tl.find((p) => t >= p.t0 && t < p.t1);
            let rs = [], text = null, tt = 0, label = null, head = null, prog = null;
            s.hl = null;
            if (ph && ph.kind === 'step') {
              const st = ph.st; rs = tutRects(g, st); text = st.t; tt = t - ph.t0; if (st.move) s.hl = { m: st.move, t: 9 };
              head = '📖 ' + T('Cómo se juega', 'How to play') + ' · ' + (ph.i + 1) + '/' + steps.length; prog = (ph.i + (t - ph.t0) / (ph.t1 - ph.t0)) / steps.length;
            } else if (ph && ph.kind === 'move') {
              const M = moveOf(ph.j), lt = t - ph.t0;
              head = '▶ ' + T('Jugada de ejemplo', 'Example move') + ' ' + (ph.j + 1) + '/' + NM; prog = (ph.j + lt / (ph.t1 - ph.t0)) / NM;
              if (M) {
                const m = M.m; text = M.text; tt = lt; label = T('JUGADA', 'MOVE') + ' ' + (ph.j + 1);
                if (!M.rs) M.rs = tutRects(g, { move: m });   // se recuerdan: el cuadro de texto no salta al terminar la jugada
                rs = M.rs; if (!M.done) s.hl = { m, t: 9 };
                if (lt >= MR && !M.done) {
                  const a = (lt - MR) / MA;
                  if (M.plan) {   // arrastre de la carta con el dedo
                    const e = ease(a), lift = Math.sin(Math.min(1, a) * Math.PI) * s.ch * 0.35;
                    const x = M.plan.x0 + (M.plan.x1 - M.plan.x0) * e, y = M.plan.y0 + (M.plan.y1 - M.plan.y0) * e - lift;
                    s.drag = { pile: m.f, k: M.plan.k, n: m.n, dx: 0, dy: 0, x, y, moved: true }; M.fx = x + s.cw / 2; M.fy = y + s.ch * 0.35;
                  }
                  if (a >= 1) { s.drag = null; s.hl = null; M.done = true; commit(g, m); }
                }
              } else { text = T('No quedan más jugadas en este reparto.', 'No more moves in this deal.'); tt = lt; }
            }
            if (!(ph && ph.kind === 'move' && mv[ph.j] && !mv[ph.j].done && t - ph.t0 >= MR)) s.drag = null;
            D0.update(g, dt);
            ctx.save(); D0.draw(g, ctx); ctx.restore();
            if (text && t < TO) {
              dim(ctx, rs, Math.min(1, tt * 4));
              // dedo: sigue la carta arrastrada o toca donde haga falta
              if (ph.kind === 'move' && mv[ph.j]) {
                const M = mv[ph.j], lt = t - ph.t0;
                if (M.plan && M.fx != null && !M.done) finger(ctx, M.fx, M.fy, 0.6);
                else if (!M.plan && lt >= MR - 0.5 && lt < MR + MA) { const pts = tapPoints(M.m); pts.forEach(([x, y], q) => { const lq = lt - MR + 0.5 - q * 0.45; if (lq >= 0) finger(ctx, x, y, Math.max(0, 1 - lq * 2.5)); }); if (lt >= MR + MA - 0.35 && !M.done) { M.done = true; s.hl = null; commit(g, M.m); } }
              }
              const bx = box(ctx, text, rs, tt, label);
              if (bx.y + bx.h < g.H - FS * 3.2) footer(ctx);   // abajo sobra sitio (vídeo vertical): el juego y su dirección
            }
            if (head && t < TO) header(ctx, head, prog);
            if (t < TI + 0.5) card(ctx, t < TI ? 1 : 1 - (t - TI) / 0.5, t, null);
            if (t >= TO) card(ctx, Math.min(1, (t - TO) / 0.45), null, t - TO);
          },
        };
      },
      tv: { mode: 'tap', targets: (g) => {
        const s = g.s; if (!s.D) return []; const o = [];
        if (s.tut) { const b = tutBox(g); return [{ x: b.next.x, y: b.next.y, w: b.next.w, h: b.next.h, instant: true }]; }
        for (const c of layoutCards(g)) { const n = s.st.p[c.pile].length - c.k; if (c.up && canTake(s.st, s.D, c.pile, n)) o.push({ x: c.px, y: c.py, w: s.cw, h: c.top ? s.ch : s.ch * 0.27 }); }
        for (const i of kinds(s.D, 'stock')) o.push({ x: s.D[i].x, y: s.D[i].y, w: s.cw, h: s.ch });
        for (const b of s.btns) o.push({ x: b.x, y: b.y, w: b.w, h: b.h, instant: true });
        return o;
      } },
      _test: { moves, apply, solve, won, key, kinds, hint, commit, layoutCards, canTake, canDrop },
    };
  };

  // ayudas para repartir y colocar
  A.paciencia.cols = (g, n, opts = {}) => {   // ancho de carta para n columnas
    const pad = opts.pad ?? 6, gap = opts.gap ?? Math.max(3, g.W * 0.008), maxW = opts.max ?? 96;
    const byW = (g.W - pad * 2 - gap * (n - 1)) / n, byH = (g.bot - g.top - 50 - ((opts.rows || 3) - 1) * 8) / (opts.rows || 3) / 1.4;
    const cw = Math.min(byW, maxW, byH), x0 = (g.W - (cw * n + gap * (n - 1))) / 2;
    return { cw, gap, x: (i) => x0 + i * (cw + gap) };
  };
})();
(function () {
  const P = Arcade.paciencia;
  // lista de montones: P.mk([['cell', 4], ['found', 4], ['tab', 8]]) → [{ k, n }, …]
  P.mk = (spec) => { const out = []; for (const [k, n, extra] of spec) for (let i = 0; i < n; i++) out.push(Object.assign({ k, n: i }, typeof extra === 'function' ? extra(i) : extra || {})); return out; };
  P.of = (D, k) => D.filter((d) => d.k === k).map((d) => d.i);
  P.down = (c) => c + Arcade.cartas.DOWN;
})();
(function () {
  const P = Arcade.paciencia, C = Arcade.cartas;
  /* reparto genérico de las variantes (o: opciones de la variante)
     ds: una cadena por columna, 'D' boca abajo y 'U' boca arriba · even: el resto, por columnas y boca arriba · suits: 1 o 2 palos
     aces / twos: esos números empiezan en las bases · fbFirst: la primera carta va a una base y marca su número
     bottom: números que van al fondo de las columnas · kingsBottom · cells: celdas ocupadas · res: reserva (resUp: a la vista) · resOpen */
  P.dealStd = (st, D, deck0, o) => {
    let deck = deck0.slice();
    if (o.suits && o.suits < 4) deck = deck.map((c) => { const dk = Math.floor(c / 52), s = Math.floor((c % 52) / 13), r = c % 13; return o.suits === 1 ? (dk * 4 + s) * 52 + r : (dk * 2 + (s >> 1)) * 52 + (s % 2) * 13 + r; });
    const pull = (pred) => { const k = deck.findIndex(pred); return k < 0 ? null : deck.splice(k, 1)[0]; };
    const of = (k) => P.of(D, k), F = of('found'), T = of('tab');
    if (o.aces || o.twos) { const r = o.aces ? 1 : 2; for (const i of F.slice(0, o.nBase || F.length)) { const c = pull((x) => C.R(x) === r); if (c != null) st.p[i].push(c); } }
    if (o.fbFirst) { const c = deck.shift(); st.p[F[0]].push(c); st.fb = C.R(c); }
    if (o.foundStart) { const c = pull(o.foundStart); st.p[F[0]].push(c); }
    const bottoms = []; if (o.bottom) for (const r of o.bottom) { let c; while ((c = pull((x) => C.R(x) === r)) != null) bottoms.push(c); }
    if (o.res) { const r = of('res')[0]; for (let n = 0; n < o.res; n++) { const c = deck.shift(); st.p[r].push(o.resUp || n === o.res - 1 ? c : c + C.DOWN); } }
    if (o.resOpen) for (const i of of('res')) st.p[i].push(deck.shift());
    if (o.cells) { const cl = of('cell'), step = Math.max(1, Math.floor(cl.length / o.cells)); for (let n = 0; n < o.cells; n++) st.p[cl[(n * step) % cl.length]].push(deck.shift()); }
    T.forEach((i, k) => { if (bottoms[k] != null) st.p[i].push(bottoms[k]); });
    if (o.ds) T.forEach((i, k) => { for (const ch of o.ds[k] || '') { const c = deck.shift(); if (c == null) break; st.p[i].push(ch === 'D' ? c + C.DOWN : c); } });
    if (o.even) { let k = 0; const tt = bottoms.length ? T.slice() : T; while (deck.length) st.p[tt[k++ % tt.length]].push(deck.shift()); }
    if (o.kingsBottom) for (const i of T) { const p = st.p[i]; p.sort((a, b) => (C.R(b) === 13) - (C.R(a) === 13)); }
    const sk = of('stock')[0]; if (sk != null) while (deck.length) st.p[sk].push(deck.shift() + C.DOWN);
  };
  // abanicos: recoger, barajar y repartir de 3 en 3 (La Belle Lucie y familia)
  P.fanRedeal = (times, size) => ({ times, run(st, D) { const t = P.of(D, 'tab'), all = []; t.forEach((i) => { all.push(...st.p[i]); st.p[i] = []; }); for (let k = all.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [all[k], all[j]] = [all[j], all[k]]; } all.forEach((c, k) => st.p[t[Math.floor(k / (size || 3))]].push(c)); st.rr = (st.rr || 0) + 1; } });
  // texto de estado genérico
  P.autoStatus = (st, D) => {
    const T = Arcade.T, o = [], sk = P.of(D, 'stock')[0], cl = P.of(D, 'cell'), rs = P.of(D, 'res'), fo = P.of(D, 'found');
    if (rs.length === 1) o.push(T('Reserva: ', 'Reserve: ') + st.p[rs[0]].length);
    if (cl.length) o.push(T('Celdas libres: ', 'Free cells: ') + cl.filter((i) => !st.p[i].length).length);
    if (sk != null) o.push(T('Mazo: ', 'Stock: ') + st.p[sk].length);
    if (st.fb && fo.length) o.push(T('Base: ', 'Base: ') + C.RANK[st.fb]);
    if (!o.length) { const left = D.reduce((a, d, i) => a + (d.k === 'tab' || d.k === 'grid' ? st.p[i].length : 0), 0); o.push(T('En la mesa: ', 'On the table: ') + left); }
    return o.join(' · ');
  };
  /* colocación genérica: fila de arriba (mazo, descarte, reserva, celdas … bases) y columnas debajo;
     o.rows: filas que se abren a la derecha (familia del castillo) · o.fans: abanicos en rejilla */
  P.autoPlace = (g, s, D, y0, o = {}) => {
    const K = (k) => D.filter((d) => d.k === k), stk = K('stock'), wa = K('waste'), fo = K('found'), ce = K('cell'), rs = K('res'), tb = K('tab');
    const land = g.W > g.H * 1.15;
    if (o.rows) {
      const nr = tb.length;
      if (land) {
        const per = Math.ceil(nr / 2), side = Math.max(per, fo.length + (ce.length ? 1 : 0)), avail = g.bot - y0 - 8, cw = Math.min(80, (avail - (side - 1) * 5) / side / 1.4, g.W / 9); s.cw = cw;
        const ch = cw * 1.4, cx = g.W / 2 - cw / 2;
        fo.forEach((d, i) => { d.x = cx; d.y = y0 + i * (ch + 5); });
        ce.forEach((d, i) => { d.x = cx - (ce.length - 1) * (cw + 4) / 2 + i * (cw + 4); d.y = y0 + fo.length * (ch + 5); });
        tb.forEach((d) => { const r = d.n % per, right = d.n >= per; d.y = y0 + r * (ch + 5); d.step = 0.42; if (right) { d.x = cx + cw + 14; d.maxW = g.W - 8 - d.x; } else { d.x = 8; d.maxW = cx - 22; } });
      } else {
        const top = Math.max(1, Math.ceil((fo.length + ce.length) / 6)), rowsN = nr + top, avail = g.bot - y0 - 8;
        const cw = Math.min(70, (avail - (rowsN - 1) * 5) / rowsN / 1.4, (g.W - 20) / Math.max(5.2, fo.length + ce.length + 0.5)); s.cw = cw; const ch = cw * 1.4;
        const topItems = ce.concat(fo), x0 = (g.W - (cw * topItems.length + 6 * (topItems.length - 1))) / 2;
        topItems.forEach((d, i) => { d.x = x0 + i * (cw + 6) + (ce.length && i >= ce.length ? 8 : 0); d.y = y0; });
        tb.forEach((d) => { d.x = 8; d.y = y0 + (ch + 5) * (d.n + top); d.maxW = g.W - 16; d.step = 0.42; });
      }
      return;
    }
    if (o.fans) {
      const per = land ? 6 : 4, rows = Math.ceil(tb.length / per), slotW = (g.W - 12) / per, topN = fo.length + ce.length;
      const cw = Math.min(slotW / 1.75, (g.bot - y0 - 20) / (rows + 1) / 1.4 - 2, (g.W - 20) / (topN + 1), 80); s.cw = cw;
      const ch = cw * 1.4, gapY = Math.max(2, Math.min(ch * 0.25, (g.bot - y0 - ch * (rows + 1)) / (rows + 1)));
      const topItems = ce.concat(fo), x0 = g.W / 2 - (cw * topItems.length + 6 * (topItems.length - 1)) / 2;
      topItems.forEach((d, i) => { d.x = x0 + i * (cw + 6) + (ce.length && i >= ce.length ? 6 : 0); d.y = y0; });
      tb.forEach((d) => { const r = Math.floor(d.n / per), q = d.n % per; d.x = 6 + q * slotW + (slotW - cw * 1.6) / 2; d.y = y0 + (ch + gapY) * (r + 1); d.maxW = cw * 1.6; d.step = 0.3; });
      return;
    }
    // o.topTab: los últimos montones de la mesa van arriba, junto al mazo (reservas de Batsford, Needle…)
    // o.split: la mesa en dos filas, la segunda desde ese montón (mesas de dos partes) · o.splitH: alto de la primera fila (0-1)
    const tt = o.topTab ? tb.splice(tb.length - o.topTab) : [];
    const left = stk.concat(wa, rs.length === 1 ? rs : [], tt), openRes = rs.length > 1 ? rs : [];
    const sp = o.split, tabRows = sp ? 2 : o.perRow ? Math.ceil(tb.length / o.perRow) : tb.length > 10 ? 2 : 1, perRow = sp ? Math.max(sp, tb.length - sp) : Math.ceil(tb.length / tabRows);
    const top1 = left.length + ce.length, gap1 = top1 && fo.length ? 1 : 0;
    let N = Math.max(perRow, top1 + gap1 + fo.length), rowsTop = 1;
    if (top1 + gap1 + fo.length > Math.max(perRow, 8)) { N = Math.max(perRow, top1, fo.length); rowsTop = top1 ? 2 : 1; }
    const resRows = openRes.length ? Math.ceil(openRes.length / N) : 0;
    const c = P.cols(g, N, { rows: rowsTop + resRows + tabRows * 1.7 }); s.cw = c.cw; const ch = c.cw * 1.4;
    left.forEach((d, i) => { d.x = c.x(i); d.y = y0; });
    ce.forEach((d, i) => { d.x = c.x(left.length + i); d.y = y0; });
    if (rowsTop === 1) fo.forEach((d, i) => { d.x = c.x(N - fo.length + i); d.y = y0; });
    else fo.forEach((d, i) => { d.x = c.x((N - fo.length) / 2 + i); d.y = y0 + ch + 8; });
    const ty = y0 + rowsTop * (ch + 8) + 6, bottom = g.bot - 4 - resRows * (ch + 4), rowH = (bottom - ty) / tabRows;
    const h0 = sp ? (bottom - ty) * (o.splitH || 0.5) : rowH;
    tt.forEach((d) => { d.maxH = ch * 1.6; });
    tb.forEach((d, i) => {
      const r = sp ? (i < sp ? 0 : 1) : Math.floor(i / perRow), q = sp ? (i < sp ? i : i - sp) : i % perRow, inRow = sp ? (r ? tb.length - sp : sp) : Math.min(perRow, tb.length - r * perRow);
      d.x = c.x((N - inRow) / 2 + q); d.y = ty + (sp ? (r ? h0 : 0) : r * rowH); d.maxH = (sp ? (r ? bottom - ty - h0 : h0) : rowH) - 8;
    });
    openRes.forEach((d, i) => { const r = Math.floor(i / N), inRow = Math.min(N, openRes.length - r * N); d.x = c.x((N - inRow) / 2 + (i % N)); d.y = bottom + 4 + r * (ch + 4); });
  };
})();
