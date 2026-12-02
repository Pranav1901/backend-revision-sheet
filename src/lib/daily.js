// Picks today's set of cards.
// Priority: cards marked "Revise again" > never reviewed > reviewed long ago.
// High-priority cards get a boost, and at most 2 cards come from the same topic.

export const SET_SIZE = 6;

function hash(s) {
  let h = 2166136261;
  for (const ch of s) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function daysSince(date, today) {
  if (!date) return 99;
  return Math.max(0, Math.round((new Date(today) - new Date(date)) / 864e5));
}

export function dealSet(cards, progress, today, exclude = []) {
  const scored = cards
    .filter((c) => !exclude.includes(c.id))
    .map((c) => {
      const st = progress[c.id];
      const base = !st ? 200 : st.status === "weak" ? 300 : 100;
      const score =
        base +
        Math.min(daysSince(st?.date, today), 30) * 3 +
        (c.p === 1 ? 25 : 0) +
        (hash(c.id + today + exclude.length) % 60); // daily variety
      return { c, score };
    })
    .sort((a, b) => b.score - a.score);

  const picks = [];
  const perTopic = {};
  for (const { c } of scored) {
    if (picks.length === SET_SIZE) break;
    if ((perTopic[c.topic] || 0) >= 2) continue;
    perTopic[c.topic] = (perTopic[c.topic] || 0) + 1;
    picks.push(c.id);
  }
  for (const { c } of scored) {
    if (picks.length === SET_SIZE) break;
    if (!picks.includes(c.id)) picks.push(c.id);
  }
  return picks;
}
