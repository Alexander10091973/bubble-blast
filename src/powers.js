// Werkzeuge mit Superkräften. ticks = Dauer in Schritten (60 pro Sekunde), 0 = wirkt sofort.
// from = ab diesem Raum (1 bis 10), damit jeder Raum etwas Neues bringt.
export const POWERS = {
  stream: { name: 'Schaumdüse', text: 'Ein rasend schneller Blasenstrom', ticks: 720, from: 1 },
  bomb: { name: 'Schaumbombe', text: 'Steckt alle Wesen auf einmal in Blasen', ticks: 0, from: 1 },
  paws: { name: 'Flinke Pfoten', text: 'Schneller laufen, höher springen', ticks: 1200, from: 1 },
  reach: { name: 'Große Reichweite', text: 'Blasen fliegen weiter und schneller', ticks: 1200, from: 2 },
  frost: { name: 'Frostuhr', text: 'Alle Wesen frieren ein, Berühren räumt sie weg', ticks: 360, from: 2 },
  heart: { name: 'Extraherz', text: 'Ein Herz mehr, höchstens fünf', ticks: 0, from: 2 },
  magnet: { name: 'Magnet', text: 'Volle Blasen ziehen sich von überall an', ticks: 720, from: 3 },
  steam: { name: 'Heißer Dampf', text: 'Dampfstöße fegen durch den ganzen Raum', ticks: 480, from: 3 },
  flood: { name: 'Wasserkanne', text: 'Eine Flut spült von oben durch den Raum', ticks: 0, from: 4 },
  umbrella: { name: 'Schirm', text: 'Trägt dich zwei Räume weiter', ticks: 0, from: 4 },
  ring: { name: 'Goldring', text: 'Punkte für jeden Sprung und jede Blase', ticks: 1200, from: 5 },
  storm: { name: 'Gewitterlampe', text: 'Ein Blitz trifft jedes freie Wesen', ticks: 0, from: 6 },
  potion: { name: 'Zaubertrank', text: 'Es regnet Schätze, sammle alle für 1.000 extra', ticks: 0, from: 7 },
  lantern: { name: 'Wunderlaterne', text: 'Schaumdüse, Große Reichweite und Flinke Pfoten zugleich', ticks: 0, from: 8 },
  spring: { name: 'Sprungfedern', text: 'Viel höher und weiter springen', ticks: 1200, from: Infinity }, // gibt es nur in der Schatztruhe
};
/** Aus der Schatztruhe sucht man sich eine Kraft aus, hebt sie auf und löst sie per Knopf aus. Sie gilt für den ganzen Raum, Feuer hat feste Schüsse. */
export const CHOICES = ['paws', 'spring', 'reach', 'fire'], WHOLE_ROOM = 1e7, CHEST_FIRE = 6;
export const GIFT_EVERY = 900, GIFT_LIFE = 720;

/** Gemischt ohne Wiederholung. Neues in diesem Raum kommt zuerst, im allerersten Raum die Schaumdüse. */
export function nextPower(g, rnd) {
  const open = Object.keys(POWERS).filter((k) => POWERS[k].from <= g.room + 1 && (k !== 'umbrella' || g.room % 10 < 7)); // nie am Endgegner vorbei
  const fresh = open.filter((k) => !g.seen.includes(k) && POWERS[k].from === g.room + 1);
  let kind = fresh[0];
  if (!kind) {
    g.bag = g.bag.filter((k) => k !== g.lastPower);
    if (!g.bag.length) {
      g.bag = open.filter((k) => k !== g.lastPower);
      for (let i = g.bag.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [g.bag[i], g.bag[j]] = [g.bag[j], g.bag[i]]; }
    }
    kind = g.bag.pop();
  }
  if (!g.seen.includes(kind)) g.seen.push(kind);
  return (g.lastPower = kind);
}
