// Carta libre dúplex|#0b3d1a
// @cartas
// Generado desde solitaire.db (freecellduplex) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    decks: 2,
    supermove: true,
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "alt", "move": "one", "empty": "any"},
    piles: () => P.mk([["cell", 8], ["found", 8], ["tab", 12]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"even": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#2b8a3e", "#0b3d1a"], back: ["#1f3a8a", "#0f1f4d"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Dos barajas y ocho celdas", deco: ["🃏", "🏢", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#2b8a3e", "#0b3d1a"],
    music: { mode: 'dorian', bpm: 74, wave: 'sine', style: 'chill', root: 56 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "FreeCell Duplex", tag: "Two decks and eight cells", help: "It is played with <b>two decks</b>. Build the <b>8 foundations</b> from A up to K, one per suit. On the table, a card goes on another one one rank <b>higher</b> of the <b>opposite colour</b>. You move one card at a time, but you can move several together if there are free cells or empty columns. An empty column takes any card. The <b>eight cells</b> hold one card each while you make room. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'cartalibreduplex', title: "Carta libre dúplex", emoji: '🏢', color: '#ff6b6b', origin: "FreeCell Duplex",
    help: "Se juega con <b>dos barajas</b>. Completa las <b>8 bases</b> del A a la K, una por palo. En la mesa, una carta va sobre otra de <b>un número más</b> y de <b>color contrario</b>. Se mueve una carta cada vez, pero puedes llevar varias juntas si hay celdas libres o columnas vacías. Una columna vacía admite cualquier carta. Las <b>ocho celdas</b> guardan una carta cada una mientras haces sitio. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
