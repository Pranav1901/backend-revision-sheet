import { useState } from "react";
import { Rich, highlight } from "../lib/text.jsx";

function Question({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={"qi" + (open ? " open" : "")}>
      <button className="q" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Rich text={q} />
      </button>
      <div className="ans">
        <Rich text={a} />
      </div>
    </div>
  );
}

function QuestionGroup({ label, hint, items }) {
  if (!items?.length) return null;
  return (
    <div className="qa">
      <h4>
        {label} <span>{hint}</span>
      </h4>
      {items.map(([q, a]) => (
        <Question key={q} q={q} a={a} />
      ))}
    </div>
  );
}

function CodeBlock({ code }) {
  const [label, setLabel] = useState("Copy");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setLabel("Copied");
    } catch {
      setLabel("Select and copy");
    }
    setTimeout(() => setLabel("Copy"), 1400);
  };
  return (
    <div className="cb">
      <button className="copy" onClick={copy}>{label}</button>
      <pre>
        <code dangerouslySetInnerHTML={{ __html: highlight(code) }} />
      </pre>
    </div>
  );
}

export default function Card({ card, topicName, status, onMark }) {
  return (
    <article className="card" id={"c-" + card.id} data-s={status || ""}>
      <div className="meta">
        <span>{topicName}</span>
        {card.p === 1 ? <span className="hi">High priority</span> : <span>Medium priority</span>}
        {status === "weak" && <span className="sw">Revise again</span>}
        {status === "known" && <span className="sk">Got it</span>}
      </div>
      <h3><Rich text={card.title} /></h3>
      <p className="line"><Rich text={card.line} /></p>

      <div className="full">
        {card.pts?.length > 0 && (
          <ul>
            {card.pts.map((p) => (
              <li key={p}><Rich text={p} /></li>
            ))}
          </ul>
        )}
        {card.code && <CodeBlock code={card.code} />}
        <QuestionGroup label="Most asked" hint="read these daily" items={card.ask} />
        <QuestionGroup label="Follow-ups" hint="revise before interviews" items={card.follow} />
        {card.tip && (
          <p className="tip">
            <b>At work</b> <Rich text={card.tip} />
          </p>
        )}
      </div>

      {card.gotcha && (
        <p className="gotcha">
          <b>Gotcha</b> <Rich text={card.gotcha} />
        </p>
      )}

      <div className="acts">
        <button className="ok" onClick={() => onMark(card.id, "known")}>Got it</button>
        <button className="wk" onClick={() => onMark(card.id, "weak")}>Revise again</button>
      </div>
    </article>
  );
}
