import { useEffect, useMemo, useState } from "react";
import { topics, cards } from "./content/index.js";
import { useStoredState, todayString } from "./lib/storage.js";
import { dealSet } from "./lib/daily.js";
import Card from "./components/Card.jsx";

const topicName = Object.fromEntries(topics.map((t) => [t.id, t.name]));
const byId = Object.fromEntries(cards.map((c) => [c.id, c]));
const today = todayString();

function useHash() {
  const [hash, setHash] = useState(() => location.hash.slice(1));
  useEffect(() => {
    const on = () => setHash(location.hash.slice(1));
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return hash;
}

function Stat({ big, label, pct, pink }) {
  return (
    <div className="stat">
      <b>{big}</b>
      <span>{label}</span>
      <div className={"meter" + (pink ? " pk" : "")}>
        <i style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function App() {
  // progress: { [cardId]: { status: "known" | "weak", date: "YYYY-MM-DD" } }
  const [progress, setProgress] = useStoredState("rev-progress", {});
  const [mode, setMode] = useStoredState("rev-mode", "full");
  const [todaySet, setTodaySet] = useStoredState("rev-today", null);
  const [query, setQuery] = useState("");
  const hash = useHash();

  // Deal a fresh set once per day (or if cards were renamed/removed)
  useEffect(() => {
    if (!todaySet || todaySet.date !== today || !todaySet.ids.every((id) => byId[id])) {
      setTodaySet({ date: today, ids: dealSet(cards, progress, today) });
    }
  }, [todaySet]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    document.body.classList.toggle("skim", mode === "skim");
    document.body.classList.toggle("answers", mode === "answers");
  }, [mode]);

  const ids = todaySet?.ids ?? [];
  const weakCards = cards.filter((c) => progress[c.id]?.status === "weak");
  const views = [
    { id: "today", name: "Today" },
    { id: "all", name: "All", n: cards.length },
    ...topics.map((t) => ({ id: t.id, name: t.name, n: t.cards.length })),
    { id: "weak", name: "Revise again", n: weakCards.length },
  ];
  const view = views.some((v) => v.id === hash) ? hash : "today";

  const { list, title, note } = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      const list = cards.filter((c) =>
        [c.title, c.line, c.gotcha ?? "", ...(c.pts ?? []), ...(c.ask ?? []).flat(), ...(c.follow ?? []).flat()]
          .join(" ")
          .toLowerCase()
          .includes(q)
      );
      return { list, title: `Search: ${query.trim()}`, note: `${list.length} matching cards` };
    }
    if (view === "today")
      return {
        list: ids.map((id) => byId[id]).filter(Boolean),
        title: "Today's set",
        note: "Mark each card when you're done. Cards marked Revise again come back sooner.",
      };
    if (view === "weak") return { list: weakCards, title: "Revise again", note: `${weakCards.length} cards` };
    if (view === "all") return { list: cards, title: "All cards", note: `${cards.length} cards` };
    const t = topics.find((t) => t.id === view);
    return { list: t.cards.map((c) => byId[c.id]), title: t.name, note: `${t.cards.length} cards` };
  }, [query, view, ids, weakCards]);

  const mark = (id, status) => setProgress((p) => ({ ...p, [id]: { status, date: today } }));

  const known = cards.filter((c) => progress[c.id]?.status === "known").length;
  const doneToday = ids.filter((id) => progress[id]?.date === today).length;
  const totalQs = cards.reduce((n, c) => n + (c.ask?.length ?? 0) + (c.follow?.length ?? 0), 0);

  const jump = (id) => {
    setQuery("");
    if (view !== "today") location.hash = "today";
    setTimeout(() => document.getElementById("c-" + id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  const dealNew = () => setTodaySet({ date: today, ids: dealSet(cards, progress, today, ids) });

  return (
    <>
      <header className="band">
        <div className="wrap">
          <h1>Backend revision sheet</h1>
          <p className="sub">
            {topics.map((t) => t.name).join(", ")} · {cards.length} cards · {totalQs} interview questions
          </p>
          <div className="stats">
            <Stat big={`${doneToday} / ${ids.length}`} label="reviewed today" pct={ids.length ? (doneToday / ids.length) * 100 : 0} />
            <Stat big={`${known} / ${cards.length}`} label="cards marked got it" pct={(known / cards.length) * 100} />
            <Stat big={weakCards.length} label="to revise again" pct={(weakCards.length / cards.length) * 100} pink />
          </div>
          <div className="hand-h">
            <h2>
              Today's set ·{" "}
              {new Date().toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}
            </h2>
            <button className="ghost" onClick={dealNew}>Deal a new set</button>
          </div>
          <div className="hand">
            {ids.map((id) => {
              const c = byId[id];
              if (!c) return null;
              const st = progress[id];
              const cls = "tile" + (st?.date === today ? " done" : "") + (st?.status === "weak" ? " weak" : "");
              return (
                <button key={id} className={cls} onClick={() => jump(id)}>
                  <small>{topicName[c.topic]}</small>
                  <strong>{c.title}</strong>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <div className="bar">
        <div className="wrap">
          <nav className="tabs" aria-label="Views">
            {views.map((v) => (
              <a key={v.id} href={"#" + v.id} className={v.id === view && !query.trim() ? "on" : ""} onClick={() => setQuery("")}>
                {v.name}
                {v.n != null && <em>{v.n}</em>}
              </a>
            ))}
          </nav>
          <input
            className="search"
            type="search"
            placeholder="Search all cards"
            aria-label="Search all cards"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="seg" role="group" aria-label="Detail level">
            {[
              ["skim", "Skim"],
              ["full", "Full"],
              ["answers", "Full + answers"],
            ].map(([m, label]) => (
              <button key={m} className={mode === m ? "on" : ""} onClick={() => setMode(m)}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <main className="band">
        <div className="vh">
          <h2>{title}</h2>
          <p>{note}</p>
        </div>
        <div id="list">
          {list.length ? (
            list.map((c) => (
              <Card key={c.id} card={c} topicName={topicName[c.topic]} status={progress[c.id]?.status} onMark={mark} />
            ))
          ) : (
            <p className="empty">
              {view === "weak" && !query
                ? "Nothing here yet. Cards you mark Revise again will collect here."
                : "No cards match that search."}
            </p>
          )}
        </div>
      </main>

      <footer>
        Progress is saved in this browser. To print, open a topic and press Ctrl+P (⌘P on Mac) — every card prints in
        full with answers.
      </footer>
    </>
  );
}
