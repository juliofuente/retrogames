// Cabeza de escorpión|#0b3d1a
// @cartas
// Generado desde solitaire.db (scorpionhead) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    solvable: true, solveBudget: 3000,
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "suit", "move": "any", "empty": "K"},
    piles: () => P.mk([["cell", 4], ["found", 4], ["tab", 7]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"even": true, "ds": ["DDDUUUU", "DDDUUUU", "DDDUUUU", "DDDUUUU", "UUUUUUU", "UUUUUUU", "UUUUUUU"]}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#2b8a3e", "#0b3d1a"], back: ["#1f3a8a", "#0f1f4d"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Cuatro celdas y mueve montones desordenados", deco: ["🃏", "🦂", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#2b8a3e", "#0b3d1a"],
    music: { mode: 'dorian', bpm: 78, wave: 'sine', style: 'chill', root: 52 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Scorpion Head", tag: "Four cells and move unordered piles", help: "Build the <b>4 foundations</b> from A up to K, one per suit. On the table, a card goes on another one one rank <b>higher</b> of the <b>same suit</b>. You can move <b>any face-up card together with everything on top of it</b>, even if they are not in order. An empty column only takes a <b>K</b>. The <b>four cells</b> hold one card each while you make room. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'cabezadeescorpion', title: "Cabeza de escorpión", emoji: '🦂', color: '#ffd43b', origin: "Scorpion Head",
    help: "Completa las <b>4 bases</b> del A a la K, una por palo. En la mesa, una carta va sobre otra de <b>un número más</b> y del <b>mismo palo</b>. Puedes mover <b>cualquier carta boca arriba con todas las que tiene encima</b>, aunque no estén en orden. Una columna vacía solo admite una <b>K</b>. Las <b>cuatro celdas</b> guardan una carta cada una mientras haces sitio. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
