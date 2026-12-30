// Isla de Man|#2a1a0c
// @cartas
// Generado desde solitaire.db (manx) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    solvable: true, solveBudget: 3000,
    found: {"base": 1, "step": 1, "suit": "any"},
    tab: {"build": "any", "move": "seq", "empty": "any"},
    stock: { to: "tab" },
    piles: () => P.mk([["stock", 1], ["cell", 1], ["found", 4], ["tab", 4]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["U", "U", "U", "U"]}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#5c3d1e", "#2a1a0c"], back: ["#7a4a12", "#3d2306"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Una celda y el mazo reparte en la mesa", deco: ["🃏", "🐈", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#5c3d1e", "#2a1a0c"],
    music: { mode: 'dorian', bpm: 84, wave: 'sine', style: 'chill', root: 58 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Manx", tag: "One cell and the stock deals to the table", help: "Build the <b>4 foundations</b> from A up to K, any suit. On the table, a card goes on another one one rank <b>higher</b>, any suit. You can move cards that are already in order together. An empty column takes any card. The <b>cell</b> holds one card while you make room. Tap the stock to deal a new card onto each column. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'islademan', title: "Isla de Man", emoji: '🐈', color: '#b197fc', origin: "Manx",
    help: "Completa las <b>4 bases</b> del A a la K, sin importar el palo. En la mesa, una carta va sobre otra de <b>un número más</b>, del palo que sea. Puedes mover juntas las cartas que ya están en orden. Una columna vacía admite cualquier carta. La <b>celda</b> guarda una carta mientras haces sitio. Toca el mazo para repartir una carta nueva en cada columna. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
