// Cómo corren|#2a1a0c
// @cartas
// Generado desde solitaire.db (howtheyrun) con herramientas/solitarios_db.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    solvable: true, solveBudget: 3000,
    found: {"base": 1, "step": 1, "suit": "suit"},
    tab: {"build": "suit", "move": "any", "empty": "K"},
    piles: () => P.mk([["cell", 2], ["found", 4], ["tab", 10]]),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"cells": 2, "even": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, {}),
    status: P.autoStatus,
    felt: ["#5c3d1e", "#2a1a0c"], back: ["#7a4a12", "#3d2306"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Dos celdas y mueve montones desordenados", deco: ["🃏", "🏃", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#5c3d1e", "#2a1a0c"],
    music: { mode: 'dorian', bpm: 84, wave: 'sine', style: 'chill', root: 58 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "How They Run", tag: "Two cells and move unordered piles", help: "Build the <b>4 foundations</b> from A up to K, one per suit. On the table, a card goes on another one one rank <b>higher</b> of the <b>same suit</b>. You can move <b>any face-up card together with everything on top of it</b>, even if they are not in order. An empty column only takes a <b>K</b>. The <b>two cells</b> hold one card each while you make room. Some cells start full. <b>Tap</b> a card and it goes to the best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Celdas libres: ': 'Free cells: ', 'Reserva: ': 'Reserve: ', 'Mazo: ': 'Stock: ', 'En la mesa: ': 'On the table: ', 'Base: ': 'Base: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'comocorren', title: "Cómo corren", emoji: '🏃', color: '#f783ac', origin: "How They Run",
    help: "Completa las <b>4 bases</b> del A a la K, una por palo. En la mesa, una carta va sobre otra de <b>un número más</b> y del <b>mismo palo</b>. Puedes mover <b>cualquier carta boca arriba con todas las que tiene encima</b>, aunque no estén en orden. Una columna vacía solo admite una <b>K</b>. Las <b>dos celdas</b> guardan una carta cada una mientras haces sitio. Algunas celdas empiezan ocupadas. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
