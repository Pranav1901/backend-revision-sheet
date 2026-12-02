// Renders text where `backticks` become inline code.
export function Rich({ text }) {
  const parts = String(text).split("`");
  return parts.map((p, i) => (i % 2 ? <code key={i}>{p}</code> : p));
}

// Tiny Java highlighter: comments, strings and keywords.
const KW =
  "abstract|boolean|break|case|catch|char|class|default|do|double|else|enum|extends|final|finally|for|if|implements|import|int|interface|long|new|null|permits|private|protected|public|record|return|sealed|static|super|switch|synchronized|this|throw|throws|true|false|try|var|void|volatile|while";
const RE = new RegExp(
  '(\\/\\/.*$)|(\\/\\*[\\s\\S]*?\\*\\/)|("(?:[^"\\\\]|\\\\.)*")|\\b(' + KW + ")\\b",
  "gm"
);

const escapeHtml = (s) => s.replace(/[&<>]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[ch]);

export function highlight(code) {
  return escapeHtml(code).replace(RE, (m, line, block, str) => {
    const cls = line || block ? "cm" : str ? "s" : "k";
    return `<span class="${cls}">${m}</span>`;
  });
}
