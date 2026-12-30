// Trébol de medianoche|#0b3d1a
// @cartas
// Generado desde solitaire.db (midnightclover) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    solvable: true, solveBudget: 3000,
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "suit", "move": "one", "empty": "K"},
    piles: () => P.mk([["found", 4], ["tab", 16, {"fan": "right"}]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"even": true, "aces": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, { fans: true }),
    status: P.autoStatus,
    felt: ["#2b8a3e", "#0b3d1a"], back: ["#7a4a12", "#3d2306"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Todo del mismo palo y 16 montones", deco: ["🃏", "🌙", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#2b8a3e", "#0b3d1a"],
    music: { mode: 'dorian', bpm: 78, wave: 'sine', style: 'chill', root: 52 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Midnight Clover", tag: "All in suit and 16 piles", help: "Build the <b>4 foundations</b> from A up to K, one per suit. The aces start on the foundations. On the table, a card goes on another one one rank <b>higher</b> of the <b>same suit</b>. You move <b>one card at a time</b>. An empty column only takes a <b>K</b>. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'treboldemedianoche', title: "Trébol de medianoche", emoji: '🌙', color: '#4dabf7', origin: "Midnight Clover",
    help: "Completa las <b>4 bases</b> del A a la K, una por palo. Los ases ya empiezan en las bases. En la mesa, una carta va sobre otra de <b>un número más</b> y del <b>mismo palo</b>. Se mueve <b>una carta cada vez</b>. Una columna vacía solo admite una <b>K</b>. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
