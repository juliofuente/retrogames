// El fin del castillo|#1b1e21
// @cartas
// Generado desde solitaire.db (castlesend) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    supermove: true,
    found: {"base": 1, "step": 1, "suit": "suit", "wrap": true},
    tab: {"build": "suit", "updown": true, "move": "one", "empty": "any"},
    piles: () => P.mk([["found", 4], ["res", 2], ["tab", 10, {"fan": "right"}]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"resOpen": true, "even": true, "fbFirst": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, { rows: true }),
    status: P.autoStatus,
    felt: ["#495057", "#1b1e21"], back: ["#1b5e3a", "#0b2e1c"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Con reserva y todo del mismo palo", deco: ["🃏", "🏚️", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#495057", "#1b1e21"],
    music: { mode: 'dorian', bpm: 71, wave: 'sine', style: 'chill', root: 53 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Castle's End", tag: "With a reserve and all in suit", help: "Build the <b>4 foundations</b> starting from the rank of the first card dealt and going round (after K comes A), one per suit. On the table, a card goes on another one one rank <b>higher or lower</b> of the <b>same suit</b>. You move one card at a time, but you can move several together if there are free cells or empty columns. An empty column takes any card. The <b>reserve</b> cards can be played at any time. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'elfindelcastillo', title: "El fin del castillo", emoji: '🏚️', color: '#69db7c', origin: "Castle's End",
    help: "Completa las <b>4 bases</b> empezando por el número de la primera carta que sale y siguiendo en círculo (después de la K va el A), una por palo. En la mesa, una carta va sobre otra de <b>un número más o uno menos</b> y del <b>mismo palo</b>. Se mueve una carta cada vez, pero puedes llevar varias juntas si hay celdas libres o columnas vacías. Una columna vacía admite cualquier carta. Las cartas de la <b>reserva</b> se pueden jugar en cualquier momento. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
