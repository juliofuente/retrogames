// Yukón de Milligan|#08381f
// @cartas
// Generado desde solitaire.db (milliganyukon) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    decks: 2,
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "alt", "move": "any", "empty": "K"},
    stock: { to: "tab" },
    piles: () => P.mk([["stock", 1], ["found", 8], ["tab", 8]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["U", "DU", "DDU", "DDDU", "DDDDU", "DDDDDU", "DDDDDDU", "DDDDDDDU"]}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#1c8f52", "#08381f"], back: ["#a61e1e", "#5a0c0c"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Dos barajas y mueve montones desordenados", deco: ["🃏", "🏔️", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#1c8f52", "#08381f"],
    music: { mode: 'dorian', bpm: 78, wave: 'sine', style: 'chill', root: 52 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Milligan Yukon", tag: "Two decks and move unordered piles", help: "It is played with <b>two decks</b>. Build the <b>8 foundations</b> from A up to K, one per suit. On the table, a card goes on another one one rank <b>higher</b> of the <b>opposite colour</b>. You can move <b>any face-up card together with everything on top of it</b>, even if they are not in order. An empty column only takes a <b>K</b>. Tap the stock to deal a new card onto each column. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'yukondemilligan', title: "Yukón de Milligan", emoji: '🏔️', color: '#ff6b6b', origin: "Milligan Yukon",
    help: "Se juega con <b>dos barajas</b>. Completa las <b>8 bases</b> del A a la K, una por palo. En la mesa, una carta va sobre otra de <b>un número más</b> y de <b>color contrario</b>. Puedes mover <b>cualquier carta boca arriba con todas las que tiene encima</b>, aunque no estén en orden. Una columna vacía solo admite una <b>K</b>. Toca el mazo para repartir una carta nueva en cada columna. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
