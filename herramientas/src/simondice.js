// Simón dice|#0b2a4a
// @cartas
// Generado desde solitaire.db (simonsays) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    supermove: true,
    found: {"mode": "run"},
    tab: {"build": "any", "move": "one", "empty": "any"},
    piles: () => P.mk([["cell", 2], ["found", 4], ["tab", 8]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"even": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#1864ab", "#0b2a4a"], back: ["#1f3a8a", "#0f1f4d"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Escaleras del mismo palo y dos celdas", deco: ["🃏", "🗣️", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#1864ab", "#0b2a4a"],
    music: { mode: 'dorian', bpm: 85, wave: 'sine', style: 'chill', root: 59 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Simon Says", tag: "Same-suit runs and two cells", help: "Build <b>complete runs from K down to A in one suit</b> on the table: each one you finish goes up by itself to one of the 4 foundations. On the table, a card goes on another one one rank <b>higher</b>, any suit. You move one card at a time, but you can move several together if there are free cells or empty columns. An empty column takes any card. The <b>two cells</b> hold one card each while you make room. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'simondice', title: "Simón dice", emoji: '🗣️', color: '#63e6be', origin: "Simon Says",
    help: "Forma en la mesa <b>escaleras completas de la K al A del mismo palo</b>: cada una que termines sube sola a una de las 4 bases. En la mesa, una carta va sobre otra de <b>un número más</b>, del palo que sea. Se mueve una carta cada vez, pero puedes llevar varias juntas si hay celdas libres o columnas vacías. Una columna vacía admite cualquier carta. Las <b>dos celdas</b> guardan una carta cada una mientras haces sitio. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
