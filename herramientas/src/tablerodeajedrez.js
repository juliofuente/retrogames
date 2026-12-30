// Tablero de ajedrez|#3a0f47
// @cartas
// Generado desde solitaire.db (chessboard) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    supermove: true,
    found: {"base": 1, "step": 1, "suit": "suit", "wrap": true},
    tab: {"build": "suit", "updown": true, "move": "one", "empty": "any"},
    piles: () => P.mk([["found", 4], ["tab", 10, {"fan": "right"}]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"even": true, "fbFirst": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, { rows: true }),
    status: P.autoStatus,
    felt: ["#862e9c", "#3a0f47"], back: ["#1f3a8a", "#0f1f4d"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Todo del mismo palo y todas las cartas a la vista", deco: ["🃏", "♟️", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#862e9c", "#3a0f47"],
    music: { mode: 'dorian', bpm: 82, wave: 'sine', style: 'chill', root: 56 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Chessboard", tag: "All in suit and every card in view", help: "Build the <b>4 foundations</b> starting from the rank of the first card dealt and going round (after K comes A), one per suit. On the table, a card goes on another one one rank <b>higher or lower</b> of the <b>same suit</b>. You move one card at a time, but you can move several together if there are free cells or empty columns. An empty column takes any card. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'tablerodeajedrez', title: "Tablero de ajedrez", emoji: '♟️', color: '#ffd43b', origin: "Chessboard",
    help: "Completa las <b>4 bases</b> empezando por el número de la primera carta que sale y siguiendo en círculo (después de la K va el A), una por palo. En la mesa, una carta va sobre otra de <b>un número más o uno menos</b> y del <b>mismo palo</b>. Se mueve una carta cada vez, pero puedes llevar varias juntas si hay celdas libres o columnas vacías. Una columna vacía admite cualquier carta. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
