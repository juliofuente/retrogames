// Catorce fuera|#06323a
// @cartas
// Generado con herramientas/solitarios_parejas.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    tab: { build: 'none', move: 'one', empty: 'none' }, autoSafe: false, autoFinish: false, planHint: true, demoBudget: 3000, solvable: true, solveTries: 6, solveBudget: 3000,
    pair: (a, b) => { const R = Arcade.cartas.R, S = Arcade.cartas.S; return R(a) + R(b) === 14; }, pairSay: (cs, n) => Arcade.T("{n} suman 14: tócalos y se van.".replace('{n}', n), "{n} add up to 14: tap them and they go.".replace('{n}', n)),
    piles: () => P.mk([['tab', 12], ['disc', 1, { hide: true }]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["UUUUU", "UUUUU", "UUUUU", "UUUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU"]}),
    won: (st, D) => P.of(D, 'tab').every((i) => !st.p[i].length),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: (st, D) => Arcade.T('En la mesa: ', 'On the table: ') + P.of(D, 'tab').reduce((a, i) => a + st.p[i].length, 0),
    tutGoal: Arcade.T("🎯 Objetivo: vaciar todas las columnas quitando parejas que sumen 14 (A vale 1, J 11, Q 12 y K 13). Toca una carta y luego su pareja. Solo valen las cartas de arriba.", "🎯 Goal: clear every column by removing pairs that add up to 14 (A is 1, J 11, Q 12 and K 13). Tap a card and then its partner. Only top cards count."),
    demoSay: Arcade.T("Parejas que suman 14 en 12 columnas", "Pairs that add up to 14 in 12 columns"), felt: ["#0b7285", "#06323a"], back: ["#d9480f", "#7a2304"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Parejas que suman 14 en 12 columnas", deco: ["🃏", "🎱", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#0b7285", "#06323a"],
    music: { mode: 'major', bpm: 75, wave: 'sine', style: 'chill', root: 60 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Fourteen Out", tag: "Pairs that add up to 14 in 12 columns", help: "The cards are dealt into 12 columns. Clear them all by removing <b>pairs that add up to 14</b> (A is 1, J 11, Q 12 and K 13). Only the <b>top card</b> of each column counts. <b>Tap</b> a card and then its partner, or drag one onto the other. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Quedan: ': 'Left: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'catorcefuera', title: "Catorce fuera", emoji: '🎱', color: '#ff8787', origin: "Fourteen Out",
    help: "Las cartas se reparten en 12 columnas. Déjalas vacías quitando <b>parejas que sumen 14</b> (A vale 1, J 11, Q 12 y K 13). Solo vale la <b>carta de arriba</b> de cada columna. <b>Toca</b> una carta y luego su pareja, o arrastra una encima de la otra. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
