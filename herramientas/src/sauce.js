// El sauce|#08381f
// @cartas
// Generado con herramientas/solitarios_dosmesas.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "alt", "move": "seq", "empty": "any"},
    piles: () => P.mk([["found", 4], ["tab", 7], ["tab", 4, { tb: { build: 'rank', move: 'one', empty: 'none' }, tbSay: Arcade.T("Los abanicos: aquí una carta va sobre otra del mismo número, sea del palo que sea. Si uno se vacía, ya no se vuelve a llenar.", "The fans: here a card goes on another of the same rank, whatever its suit. Once one is empty it cannot be filled again.") }]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["U", "UU", "UUU", "UUUU", "UUUUU", "UUUUUU", "UUUUUUU", "UUUUUU", "UUUUUU", "UUUUUU", "UUUUUU"]}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, { split: 7, splitH: 0.58 }),
    status: P.autoStatus,
    solvable: true, solveTries: 6, solveBudget: 6000,
    felt: ["#1c8f52", "#08381f"], back: ["#1b5e3a", "#0b2e1c"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Columnas y abanicos de números iguales", deco: ["🃏", "🌳", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#1c8f52", "#08381f"],
    music: { mode: 'dorian', bpm: 74, wave: 'sine', style: 'chill', root: 57 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Willow", tag: "Columns and fans of equal ranks", help: "Build the <b>4 foundations</b> from A to K, one per suit. Every card starts face up and there is no stock. In the 7 columns at the top, a card goes on one <b>one rank higher</b> of the <b>opposite colour</b>, and you can move cards that are already in order together. Any card can fill an empty column. In the <b>4 fans</b> below, a card goes on another of the <b>same rank</b>; an empty fan is not filled again. <b>Tap</b> a card and it goes to its best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Por colocar: ': 'Left to place: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'sauce', title: "El sauce", emoji: '🌳', color: '#b197fc', origin: "Willow",
    help: "Completa las <b>4 bases</b> del A a la K, una por palo. Todas las cartas empiezan a la vista y no hay mazo. En las 7 columnas de arriba, una carta va sobre otra de <b>un número más</b> y de <b>color contrario</b>, y puedes mover juntas las que ya están en orden. Un hueco se llena con cualquier carta. En los <b>4 abanicos</b> de abajo una carta va sobre otra del <b>mismo número</b>; un abanico vacío ya no se llena. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
