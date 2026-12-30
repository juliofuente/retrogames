// Plaga del Yukón|#06323a
// @cartas
// Generado desde solitaire.db (yukonicplague) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "alt", "move": "any", "empty": "K"},
    piles: () => P.mk([["found", 4], ["res", 1, {"fan": "none"}], ["tab", 7]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"res": 13, "even": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#0b7285", "#06323a"], back: ["#7a4a12", "#3d2306"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Mueve montones desordenados y con reserva", deco: ["🃏", "🦟", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#0b7285", "#06323a"],
    music: { mode: 'dorian', bpm: 85, wave: 'sine', style: 'chill', root: 59 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Yukonic Plague", tag: "Move unordered piles and with a reserve", help: "Build the <b>4 foundations</b> from A up to K, one per suit. On the table, a card goes on another one one rank <b>higher</b> of the <b>opposite colour</b>. You can move <b>any face-up card together with everything on top of it</b>, even if they are not in order. An empty column only takes a <b>K</b>. The <b>reserve</b> has 13 cards: its top card can be played at any time. As in classic solitaire, not every deal can be won. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'plagadelyukon', title: "Plaga del Yukón", emoji: '🦟', color: '#69db7c', origin: "Yukonic Plague",
    help: "Completa las <b>4 bases</b> del A a la K, una por palo. En la mesa, una carta va sobre otra de <b>un número más</b> y de <b>color contrario</b>. Puedes mover <b>cualquier carta boca arriba con todas las que tiene encima</b>, aunque no estén en orden. Una columna vacía solo admite una <b>K</b>. La <b>reserva</b> tiene 13 cartas: la de arriba se puede jugar cuando quieras. Como en el solitario clásico, no todas las partidas tienen solución. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
