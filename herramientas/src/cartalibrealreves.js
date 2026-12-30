// Carta libre al revés|#0b2a4a
// @cartas
// Generado desde solitaire.db (invertedfreecell) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    supermove: true,
    found: {"base": 13, "step": -1, "suit": "suit"},
    tab: {"build": "alt", "move": "one", "empty": "any"},
    piles: () => P.mk([["cell", 4], ["found", 4], ["tab", 8]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"even": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#1864ab", "#0b2a4a"], back: ["#7a4a12", "#3d2306"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Cuatro celdas", deco: ["🃏", "🙃", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#1864ab", "#0b2a4a"],
    music: { mode: 'dorian', bpm: 73, wave: 'sine', style: 'chill', root: 55 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Inverted FreeCell", tag: "Four cells", help: "Build the <b>4 foundations</b> from K down to A, one per suit. On the table, a card goes on another one one rank <b>higher</b> of the <b>opposite colour</b>. You move one card at a time, but you can move several together if there are free cells or empty columns. An empty column takes any card. The <b>four cells</b> hold one card each while you make room. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'cartalibrealreves', title: "Carta libre al revés", emoji: '🙃', color: '#4dabf7', origin: "Inverted FreeCell",
    help: "Completa las <b>4 bases</b> de la K al A, una por palo. En la mesa, una carta va sobre otra de <b>un número más</b> y de <b>color contrario</b>. Se mueve una carta cada vez, pero puedes llevar varias juntas si hay celdas libres o columnas vacías. Una columna vacía admite cualquier carta. Las <b>cuatro celdas</b> guardan una carta cada una mientras haces sitio. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
