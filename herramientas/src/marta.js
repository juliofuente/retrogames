// Marta|#3a0f47
// @cartas
// Generado desde solitaire.db (martha) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    supermove: true,
    solvable: true, solveBudget: 3000,
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "alt", "move": "one", "empty": "any"},
    piles: () => P.mk([["found", 4], ["tab", 12]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["DDDU", "DDDU", "DDDU", "DDDU", "DDDU", "DDDU", "DDDU", "DDDU", "DDDU", "DDDU", "DDDU", "DDDU"], "aces": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#862e9c", "#3a0f47"], back: ["#1f3a8a", "#0f1f4d"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Todas las cartas a la vista", deco: ["🃏", "👵", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#862e9c", "#3a0f47"],
    music: { mode: 'dorian', bpm: 70, wave: 'sine', style: 'chill', root: 52 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Martha", tag: "Every card in view", help: "Build the <b>4 foundations</b> from A up to K, one per suit. The aces start on the foundations. On the table, a card goes on another one one rank <b>higher</b> of the <b>opposite colour</b>. You move one card at a time, but you can move several together if there are free cells or empty columns. An empty column takes any card. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'marta', title: "Marta", emoji: '👵', color: '#69db7c', origin: "Martha",
    help: "Completa las <b>4 bases</b> del A a la K, una por palo. Los ases ya empiezan en las bases. En la mesa, una carta va sobre otra de <b>un número más</b> y de <b>color contrario</b>. Se mueve una carta cada vez, pero puedes llevar varias juntas si hay celdas libres o columnas vacías. Una columna vacía admite cualquier carta. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
