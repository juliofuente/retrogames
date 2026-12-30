// Sebastopol|#1b1e21
// @cartas
// Generado desde solitaire.db (sevastopol) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    solvable: true, solveBudget: 3000,
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "suit", "move": "any", "empty": "any"},
    stock: { to: "tab" },
    piles: () => P.mk([["stock", 1], ["found", 4], ["tab", 7]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"even": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#495057", "#1b1e21"], back: ["#a61e1e", "#5a0c0c"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Mueve montones desordenados y el mazo reparte en la mesa", deco: ["🃏", "⚓", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#495057", "#1b1e21"],
    music: { mode: 'dorian', bpm: 71, wave: 'sine', style: 'chill', root: 53 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Sevastopol", tag: "Move unordered piles and the stock deals to the table", help: "Build the <b>4 foundations</b> from A up to K, one per suit. On the table, a card goes on another one one rank <b>higher</b> of the <b>same suit</b>. You can move <b>any face-up card together with everything on top of it</b>, even if they are not in order. An empty column takes any card. Tap the stock to deal a new card onto each column. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'sebastopol', title: "Sebastopol", emoji: '⚓', color: '#ffd43b', origin: "Sevastopol",
    help: "Completa las <b>4 bases</b> del A a la K, una por palo. En la mesa, una carta va sobre otra de <b>un número más</b> y del <b>mismo palo</b>. Puedes mover <b>cualquier carta boca arriba con todas las que tiene encima</b>, aunque no estén en orden. Una columna vacía admite cualquier carta. Toca el mazo para repartir una carta nueva en cada columna. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
