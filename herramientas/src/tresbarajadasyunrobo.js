// Tres barajadas y un robo|#141e55
// @cartas
// Generado desde solitaire.db (threeshufflesandadraw) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "suit", "move": "one", "empty": "none"},
    redeal: P.fanRedeal(2, 3),
    piles: () => P.mk([["found", 4], ["tab", 18, {"fan": "right"}]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"even": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, { fans: true }),
    status: P.autoStatus,
    felt: ["#364fc7", "#141e55"], back: ["#5f3dc4", "#2b1873"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Todo del mismo palo y sin huecos nuevos", deco: ["🃏", "🔀", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#364fc7", "#141e55"],
    music: { mode: 'dorian', bpm: 83, wave: 'sine', style: 'chill', root: 57 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Three Shuffles and a Draw", tag: "All in suit and no refilling gaps", help: "Build the <b>4 foundations</b> from A up to K, one per suit. On the table, a card goes on another one one rank <b>higher</b> of the <b>same suit</b>. You move <b>one card at a time</b>. Empty columns <b>cannot be filled again</b>. If you get stuck, 🔀 gathers the table, shuffles it and deals it again (up to two times). As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'tresbarajadasyunrobo', title: "Tres barajadas y un robo", emoji: '🔀', color: '#ff6b6b', origin: "Three Shuffles and a Draw",
    help: "Completa las <b>4 bases</b> del A a la K, una por palo. En la mesa, una carta va sobre otra de <b>un número más</b> y del <b>mismo palo</b>. Se mueve <b>una carta cada vez</b>. Las columnas vacías <b>no se pueden volver a llenar</b>. Si te atascas, 🔀 recoge la mesa, la baraja y la vuelve a repartir (hasta dos veces). Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
