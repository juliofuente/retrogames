// Ventilador de techo|#0b3d1a
// @cartas
// Generado desde solitaire.db (ceilingfan) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "alt", "move": "one", "empty": "K"},
    piles: () => P.mk([["found", 4], ["tab", 18, {"fan": "right"}]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"even": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, { fans: true }),
    status: P.autoStatus,
    felt: ["#2b8a3e", "#0b3d1a"], back: ["#1f3a8a", "#0f1f4d"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "18 montones y todas las cartas a la vista", deco: ["🃏", "🌀", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#2b8a3e", "#0b3d1a"],
    music: { mode: 'dorian', bpm: 78, wave: 'sine', style: 'chill', root: 52 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Ceiling Fan", tag: "18 piles and every card in view", help: "Build the <b>4 foundations</b> from A up to K, one per suit. On the table, a card goes on another one one rank <b>higher</b> of the <b>opposite colour</b>. You move <b>one card at a time</b>. An empty column only takes a <b>K</b>. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'ventiladordetecho', title: "Ventilador de techo", emoji: '🌀', color: '#f783ac', origin: "Ceiling Fan",
    help: "Completa las <b>4 bases</b> del A a la K, una por palo. En la mesa, una carta va sobre otra de <b>un número más</b> y de <b>color contrario</b>. Se mueve <b>una carta cada vez</b>. Una columna vacía solo admite una <b>K</b>. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
