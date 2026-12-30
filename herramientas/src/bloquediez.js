// Bloque diez|#0b3d1a
// @cartas
// Generado con herramientas/solitarios_parejas.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    tab: { build: 'none', move: 'one', empty: 'none', autoFill: 'stock' }, onStock() {}, canStock: () => false, autoSafe: false, autoFinish: false, planHint: true, demoBudget: 3000, solvable: true, solveTries: 6, solveBudget: 3000,
    pair: (a, b) => { const R = Arcade.cartas.R, S = Arcade.cartas.S; return R(a) + R(b) === 10 || (R(a) >= 10 && R(a) === R(b)); }, pairSay: (cs, n) => Arcade.T("{n} hacen pareja: tócalos y se van.".replace('{n}', n), "{n} make a pair: tap them and they go.".replace('{n}', n)),
    piles: () => P.mk([['stock', 1], ['tab', 9, { fan: 'none' }], ['disc', 1, { hide: true }]]),
    deal(st, D, deck) { const t = P.of(D, 'tab'); let k = 0; t.forEach((i) => st.p[i].push(deck[k++])); const sk = P.of(D, 'stock')[0]; while (k < deck.length) st.p[sk].push(P.down(deck[k++])); },
    won: (st, D) => st.p[P.of(D, 'disc')[0]].length >= 52,
    place(g, s, D, y0) {
        const n = 9, land = g.W > g.H * 1.1, cols = land ? Math.min(n, 8) : (n <= 10 ? 5 : n <= 13 ? 5 : 5), rows = Math.ceil(n / cols), avail = g.bot - y0 - 12;
        const cw = Math.min((g.W - 20) / (cols + 0.6), avail / (1.4 * (rows + 1.3)), 96); s.cw = cw; const ch = cw * 1.4, gx = cw * 1.12, gy = ch * 1.08;
        D.forEach((d) => { if (d.k === 'stock') { d.x = g.W / 2 - cw / 2; d.y = y0; } if (d.k === 'disc') { d.x = g.W - cw - 8; d.y = y0; } });
        P.of(D, 'tab').forEach((i, q) => { const d = D[i], r = Math.floor(q / cols), inRow = Math.min(cols, n - r * cols), c = q % cols; d.x = g.W / 2 - (inRow * gx - (gx - cw)) / 2 + c * gx; d.y = y0 + ch * 1.25 + r * gy; });
      },
    status: (st, D) => Arcade.T('Mazo: ', 'Stock: ') + st.p[P.of(D, 'stock')[0]].length,
    tutGoal: Arcade.T("🎯 Objetivo: quedarte sin cartas quitando parejas que sumen 10 (A vale 1) o parejas iguales de dieces, J, Q o K. Toca una carta y luego su pareja; los huecos se rellenan solos con el mazo.", "🎯 Goal: run out of cards by removing pairs that add up to 10 (A is 1) or matching pairs of tens, Js, Qs or Ks. Tap a card and then its partner; gaps refill themselves from the stock."),
    demoSay: Arcade.T("Parejas que suman 10 con 9 cartas", "Pairs that add up to 10 with 9 cards"), felt: ["#2b8a3e", "#0b3d1a"], back: ["#d9480f", "#7a2304"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Parejas que suman 10 con 9 cartas", deco: ["🃏", "🧱", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#2b8a3e", "#0b3d1a"],
    music: { mode: 'major', bpm: 75, wave: 'sine', style: 'chill', root: 58 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Block Ten", tag: "Pairs that add up to 10 with 9 cards", help: "There are 9 cards face up. Work through the whole deck by removing <b>pairs that add up to 10</b> (A is 1) or <b>matching pairs</b> of tens, Js, Qs or Ks. Every gap you leave <b>refills itself</b> with a card from the stock. You win when no cards are left. <b>Tap</b> a card and then its partner, or drag one onto the other. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Quedan: ': 'Left: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'bloquediez', title: "Bloque diez", emoji: '🧱', color: '#4dabf7', origin: "Block Ten",
    help: "Hay 9 cartas boca arriba. Ve vaciando el mazo quitando <b>parejas que sumen 10</b> (A vale 1) o <b>parejas iguales</b> de dieces, J, Q o K. Cada hueco que dejas se <b>rellena solo</b> con una carta del mazo. Ganas cuando no queda ninguna carta. <b>Toca</b> una carta y luego su pareja, o arrastra una encima de la otra. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
