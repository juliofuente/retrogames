// Quinces|#4a2a03
// @cartas
// Generado con herramientas/solitarios_parejas.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    tab: { build: 'none', move: 'one', empty: 'none', autoFill: 'stock' }, onStock() {}, canStock: () => false, autoSafe: false, autoFinish: false, planHint: true, demoBudget: 3000, solvable: true, solveTries: 6, solveBudget: 3000,
    group: (cs) => { const R = Arcade.cartas.R; const r = cs.map(R); if (r.every((x) => x >= 10)) return r.every((x) => x === r[0]) ? (r.length === 4 || 'part') : false; if (r.some((x) => x >= 10)) return false; const t = r.reduce((a, x) => a + x, 0); return t === 15 ? true : t < 15 ? 'part' : false; }, groupMax: 5,
    pair(a, b) { return this.group([a, b]) === true; }, pairSay: (cs, n) => Arcade.T("{n} hacen grupo: tócalos uno a uno y se van.".replace('{n}', n), "{n} make a set: tap them one by one and they go.".replace('{n}', n)),
    piles: () => P.mk([['stock', 1], ['tab', 16, { fan: 'none' }], ['disc', 1, { hide: true }]]),
    deal(st, D, deck) { const t = P.of(D, 'tab'); let k = 0; t.forEach((i) => st.p[i].push(deck[k++])); const sk = P.of(D, 'stock')[0]; while (k < deck.length) st.p[sk].push(P.down(deck[k++])); },
    won: (st, D) => st.p[P.of(D, 'disc')[0]].length >= 52,
    place(g, s, D, y0) {
        const n = 16, land = g.W > g.H * 1.1, cols = land ? Math.min(n, 8) : (n <= 10 ? 5 : n <= 13 ? 5 : 5), rows = Math.ceil(n / cols), avail = g.bot - y0 - 12;
        const cw = Math.min((g.W - 20) / (cols + 0.6), avail / (1.4 * (rows + 1.3)), 96); s.cw = cw; const ch = cw * 1.4, gx = cw * 1.12, gy = ch * 1.08;
        D.forEach((d) => { if (d.k === 'stock') { d.x = g.W / 2 - cw / 2; d.y = y0; } if (d.k === 'disc') { d.x = g.W - cw - 8; d.y = y0; } });
        P.of(D, 'tab').forEach((i, q) => { const d = D[i], r = Math.floor(q / cols), inRow = Math.min(cols, n - r * cols), c = q % cols; d.x = g.W / 2 - (inRow * gx - (gx - cw)) / 2 + c * gx; d.y = y0 + ch * 1.25 + r * gy; });
      },
    status: (st, D) => Arcade.T('Mazo: ', 'Stock: ') + st.p[P.of(D, 'stock')[0]].length,
    tutGoal: Arcade.T("🎯 Objetivo: quedarte sin cartas quitando grupos de cartas que sumen 15 (A vale 1, del 2 al 9 su número) o cuatro iguales de dieces, J, Q o K. Toca una carta y luego su pareja; los huecos se rellenan solos con el mazo.", "🎯 Goal: run out of cards by removing sets of cards that add up to 15 (A is 1, 2 to 9 their number) or four of a kind of tens, Js, Qs or Ks. Tap a card and then its partner; gaps refill themselves from the stock."),
    demoSay: Arcade.T("Grupos que suman 15 con 16 cartas", "Sets that add up to 15 with 16 cards"), felt: ["#c27c0e", "#4a2a03"], back: ["#1f3a8a", "#0f1f4d"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Grupos que suman 15 con 16 cartas", deco: ["🃏", "🧮", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#c27c0e", "#4a2a03"],
    music: { mode: 'major', bpm: 80, wave: 'sine', style: 'chill', root: 59 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Fifteens", tag: "Sets that add up to 15 with 16 cards", help: "There are 16 cards face up. Work through the whole deck by removing <b>sets of cards that add up to 15</b> (A is 1, 2 to 9 their number) or <b>four of a kind</b> of tens, Js, Qs or Ks. Every gap you leave <b>refills itself</b> with a card from the stock. You win when no cards are left. <b>Tap</b> the cards of the set one by one and they go when it is complete. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Quedan: ': 'Left: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'quinces', title: "Quinces", emoji: '🧮', color: '#ffd43b', origin: "Fifteens",
    help: "Hay 16 cartas boca arriba. Ve vaciando el mazo quitando <b>grupos de cartas que sumen 15</b> (A vale 1, del 2 al 9 su número) o <b>cuatro iguales</b> de dieces, J, Q o K. Cada hueco que dejas se <b>rellena solo</b> con una carta del mazo. Ganas cuando no queda ninguna carta. <b>Toca</b> las cartas del grupo una a una y se van solas al completarlo. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
