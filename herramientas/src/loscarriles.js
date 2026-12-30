// Los carriles|#2a1a0c
// @cartas
// Generado desde solitaire.db (lanes) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "alt", "move": "one", "empty": "any"},
    stock: { to: "waste", n: 1, redeals: 0 },
    piles: () => P.mk([["stock", 1], ["waste", 1], ["found", 4], ["tab", 6]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["UUU", "UUU", "UUU", "UUU", "UUU", "UUU"], "aces": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#5c3d1e", "#2a1a0c"], back: ["#212529", "#000000"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Un clásico de paciencia", deco: ["🃏", "🛣️", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#5c3d1e", "#2a1a0c"],
    music: { mode: 'dorian', bpm: 78, wave: 'sine', style: 'chill', root: 52 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Lanes", tag: "A patience classic", help: "Build the <b>4 foundations</b> from A up to K, one per suit. The aces start on the foundations. On the table, a card goes on another one one rank <b>higher</b> of the <b>opposite colour</b>. You move <b>one card at a time</b>. An empty column takes any card. Tap the stock to draw cards one at a time; it cannot be turned over. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'loscarriles', title: "Los carriles", emoji: '🛣️', color: '#ffd43b', origin: "Lanes",
    help: "Completa las <b>4 bases</b> del A a la K, una por palo. Los ases ya empiezan en las bases. En la mesa, una carta va sobre otra de <b>un número más</b> y de <b>color contrario</b>. Se mueve <b>una carta cada vez</b>. Una columna vacía admite cualquier carta. Toca el mazo para sacar cartas de una en una; no se le puede dar la vuelta. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
