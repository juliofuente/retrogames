// El deseo|#4a2a03
// @cartas
// Generado con herramientas/solitarios_parejas.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    tab: { build: 'none', move: 'one', empty: 'none' }, autoSafe: false, autoFinish: false, planHint: true, demoBudget: 3000, solvable: true, solveTries: 6, solveBudget: 3000,
    pair: (a, b) => { const R = Arcade.cartas.R, S = Arcade.cartas.S; return R(a) === R(b); }, pairSay: (cs, n) => Arcade.T("{n} son iguales: tócalos y se van.".replace('{n}', n), "{n} match: tap them and they go.".replace('{n}', n)),
    piles: () => P.mk([['tab', 8], ['disc', 1, { hide: true }]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck.filter((c) => Arcade.cartas.R(c) === 1 || Arcade.cartas.R(c) >= 7), {"ds": ["UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU", "UUUU"]}),
    won: (st, D) => P.of(D, 'tab').every((i) => !st.p[i].length),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: (st, D) => Arcade.T('En la mesa: ', 'On the table: ') + P.of(D, 'tab').reduce((a, i) => a + st.p[i].length, 0),
    tutGoal: Arcade.T("🎯 Objetivo: vaciar todas las columnas quitando parejas del mismo número. Toca una carta y luego su pareja. Solo valen las cartas de arriba.", "🎯 Goal: clear every column by removing pairs of the same rank. Tap a card and then its partner. Only top cards count."),
    demoSay: Arcade.T("Parejas iguales en 8 columnas", "Matching pairs in 8 columns"), felt: ["#c27c0e", "#4a2a03"], back: ["#1f3a8a", "#0f1f4d"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Parejas iguales en 8 columnas", deco: ["🃏", "🌠", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#c27c0e", "#4a2a03"],
    music: { mode: 'major', bpm: 74, wave: 'sine', style: 'chill', root: 57 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "The Wish", tag: "Matching pairs in 8 columns", help: "The cards are dealt into 8 columns. Clear them all by removing <b>pairs of the same rank</b>. Only the <b>top card</b> of each column counts. It is played with a <b>short deck</b> of 32 cards: 7 to K and the aces. <b>Tap</b> a card and then its partner, or drag one onto the other. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Quedan: ': 'Left: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'eldeseo', title: "El deseo", emoji: '🌠', color: '#69db7c', origin: "The Wish",
    help: "Las cartas se reparten en 8 columnas. Déjalas vacías quitando <b>parejas del mismo número</b>. Solo vale la <b>carta de arriba</b> de cada columna. Se juega con una <b>baraja corta</b> de 32 cartas: del 7 al K y los ases. <b>Toca</b> una carta y luego su pareja, o arrastra una encima de la otra. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
