// Ciudadela|#08381f
// @cartas
// Generado desde solitaire.db (citadel) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    supermove: true,
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "any", "move": "one", "empty": "any"},
    piles: () => P.mk([["found", 4], ["tab", 8, {"fan": "right"}]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["UUUUUU", "UUUUUU", "UUUUUU", "UUUUUU", "UUUUUU", "UUUUUU", "UUUUUU", "UUUUUU"], "aces": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, { rows: true }),
    status: P.autoStatus,
    felt: ["#1c8f52", "#08381f"], back: ["#1b5e3a", "#0b2e1c"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "El palo da igual y todas las cartas a la vista", deco: ["🃏", "🏯", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#1c8f52", "#08381f"],
    music: { mode: 'dorian', bpm: 78, wave: 'sine', style: 'chill', root: 52 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Citadel", tag: "Suits do not matter and every card in view", help: "Build the <b>4 foundations</b> from A up to K, one per suit. The aces start on the foundations. On the table, a card goes on another one one rank <b>higher</b>, any suit. You move one card at a time, but you can move several together if there are free cells or empty columns. An empty column takes any card. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'ciudadela', title: "Ciudadela", emoji: '🏯', color: '#ffd43b', origin: "Citadel",
    help: "Completa las <b>4 bases</b> del A a la K, una por palo. Los ases ya empiezan en las bases. En la mesa, una carta va sobre otra de <b>un número más</b>, del palo que sea. Se mueve una carta cada vez, pero puedes llevar varias juntas si hay celdas libres o columnas vacías. Una columna vacía admite cualquier carta. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
