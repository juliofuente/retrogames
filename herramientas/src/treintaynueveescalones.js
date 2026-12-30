// Treinta y nueve escalones|#4a0b22
// @cartas
// Generado desde solitaire.db (thirtyninesteps) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    supermove: true,
    solvable: true, solveBudget: 3000,
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "suit", "move": "one", "empty": "any"},
    stock: { to: "waste", n: 1, redeals: 0 },
    piles: () => P.mk([["stock", 1], ["waste", 1], ["found", 4], ["tab", 13]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["UUU", "UUU", "UUU", "UUU", "UUU", "UUU", "UUU", "UUU", "UUU", "UUU", "UUU", "UUU", "UUU"]}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#a61e4d", "#4a0b22"], back: ["#1b5e3a", "#0b2e1c"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Todo del mismo palo y 13 montones", deco: ["🃏", "🪜", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#a61e4d", "#4a0b22"],
    music: { mode: 'dorian', bpm: 81, wave: 'sine', style: 'chill', root: 55 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Thirty-Nine Steps", tag: "All in suit and 13 piles", help: "Build the <b>4 foundations</b> from A up to K, one per suit. On the table, a card goes on another one one rank <b>higher</b> of the <b>same suit</b>. You move one card at a time, but you can move several together if there are free cells or empty columns. An empty column takes any card. Tap the stock to draw cards one at a time; it cannot be turned over. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'treintaynueveescalones', title: "Treinta y nueve escalones", emoji: '🪜', color: '#63e6be', origin: "Thirty Nine Steps",
    help: "Completa las <b>4 bases</b> del A a la K, una por palo. En la mesa, una carta va sobre otra de <b>un número más</b> y del <b>mismo palo</b>. Se mueve una carta cada vez, pero puedes llevar varias juntas si hay celdas libres o columnas vacías. Una columna vacía admite cualquier carta. Toca el mazo para sacar cartas de una en una; no se le puede dar la vuelta. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
