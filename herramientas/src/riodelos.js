// Río de los osos|#141e55
// @cartas
// Generado con herramientas/solitarios_dosmesas.py
(function () {
  const P = Arcade.paciencia;
  const V = {
    found: {"base": 1, "step": 1, "suit": "suit", "wrap": true},
    tab: {"build": "suit", "updown": true, "move": "one", "empty": "none", "max": 3},
    piles: () => P.mk([["found", 4]].concat([0, 1, 2].flatMap(() => [["tab", 5], ["tab", 1, { tb: { build: 'suit', updown: true, move: 'one', empty: 'any', max: 3 }, tbSay: Arcade.T("Los huecos del final de cada fila: empiezan con 2 cartas y, si se vacían, cualquier carta puede ocuparlos.", "The spaces at the end of each row: they start with 2 cards and, if they become empty, any card can take them.") }]]))),
    deal: (st, D, deck) => P.dealStd(st, D, deck, {"ds": ["UUU", "UUU", "UUU", "UUU", "UUU", "UU", "UUU", "UUU", "UUU", "UUU", "UUU", "UU", "UUU", "UUU", "UUU", "UUU", "UUU", "UU"], "fbFirst": true}),
    place: (g, s, D, y0) => P.autoPlace(g, s, D, y0, { perRow: 6 }),
    status: P.autoStatus,
    solvable: true, solveTries: 6, solveBudget: 6000,
    felt: ["#364fc7", "#141e55"], back: ["#1b5e3a", "#0b2e1c"],
  };
  Arcade.game({
    ...P(V),
    /*THEME*/ home: 'indexsolitarios.html', tag: "Abanicos de tres que suben y bajan", deco: ["🃏", "🐻", "♠️", "♥️", "♦️", "♣️"], font: 'serif', bg: ["#364fc7", "#141e55"],
    music: { mode: 'dorian', bpm: 81, wave: 'sine', style: 'chill', root: 56 }, voice: { wave: 'sine', mul: 1.2, echo: 0.4 },
    /*EN*/ en: { title: "Bear River", tag: "Fans of three going up and down", help: "Build the <b>4 foundations</b> starting from the rank of the first card dealt and going round (after K comes A), one per suit. On the table a card goes on one of the <b>same suit</b>, <b>one rank higher or lower</b>, one at a time, and each pile holds <b>3 cards</b> at most. Empty spaces are not filled, except the <b>last one of each row</b>, which takes any card. <b>Tap</b> a card and it goes to its best place, or <b>drag</b> it. 💡 gives a hint and ↩️ undoes.", tvHelp: 'D-pad to a card · OK moves it.', dict: { 'Por colocar: ': 'Left to place: ' } },
    /*TV*/ tvHelp: 'Cruceta hasta una carta · OK la mueve.',
    id: 'riodelos', title: "Río de los osos", emoji: '🐻', color: '#ffa94d', origin: "Bear River",
    help: "Completa las <b>4 bases</b> empezando por el número de la primera carta que sale y siguiendo en círculo (después de la K va el A), una por palo. En la mesa una carta va sobre otra <b>del mismo palo</b> y de <b>un número más o uno menos</b>, de una en una, y en cada montón caben como mucho <b>3 cartas</b>. Los huecos vacíos no se llenan, salvo el <b>último de cada fila</b>, que admite cualquier carta. <b>Toca</b> una carta y va sola a su mejor sitio, o <b>arrástrala</b>. 💡 te da una pista y ↩️ deshace.",
    lives: 0, levels: 0, cap: 20,
  });
})();
