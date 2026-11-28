/* Tiny Markdown reader for the two content files. Supports: # headings, paragraphs,
   - lists, 1. lists, | tables |, > quotes, ![credit](path "profile-link") images,
   **bold**, *italic*, `code`, [links](https://...), and <!-- notes: ... --> / <!-- cover -->. */
window.MD = (() => {
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const inline = (s) => {
    s = esc(s);
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
    s = s.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    return s;
  };

  function splitPages(text, mode) {
    text = text.replace(/\r\n/g, "\n");
    const parts = mode === "h2" ? text.split(/^(?=## )/m) : text.split(/^\s*---\s*$/m);
    return parts.map((p) => p.trim()).filter(Boolean);
  }

  function parsePage(raw) {
    let notes = "", cover = false;
    raw = raw.replace(/<!--\s*notes:([\s\S]*?)-->/i, (_, n) => { notes = n.trim(); return ""; });
    raw = raw.replace(/<!--\s*cover\s*-->/i, () => { cover = true; return ""; });
    const lines = raw.split("\n");
    let title = "", html = "", foot = "", figs = "";
    let para = [], list = null, table = null, quote = [];
    const flushPara = () => {
      if (!para.length) return;
      const t = para.join(" ");
      if (/^(Sources?|Credit)\b/i.test(t)) foot += `<div>${inline(t)}</div>`;
      else html += `<p>${inline(t)}</p>`;
      para = [];
    };
    const flushList = () => { if (list) { html += `<${list.t}>${list.items.map((i) => `<li>${inline(i)}</li>`).join("")}</${list.t}>`; list = null; } };
    const flushTable = () => {
      if (!table) return;
      const rows = table.filter((r) => !/^\|?\s*:?-{2,}/.test(r));
      const cells = (r) => r.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const [head, ...body] = rows.map(cells);
      html += `<table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>` +
        body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("") + "</tbody></table>";
      table = null;
    };
    const flushQuote = () => { if (quote.length) { html += `<blockquote>${inline(quote.join(" "))}</blockquote>`; quote = []; } };
    const flushAll = () => { flushPara(); flushList(); flushTable(); flushQuote(); };

    for (const line of lines) {
      let m;
      if (!line.trim()) { flushAll(); continue; }
      if ((m = line.match(/^(#{1,4})\s+(.*)$/))) {
        flushAll();
        if (!title && m[1].length <= 2) title = m[2].trim();
        else html += `<h${m[1].length + 1}>${inline(m[2])}</h${m[1].length + 1}>`;
        continue;
      }
      if ((m = line.match(/^!\[(.*?)\]\((\S+?)(?:\s+"(.*?)")?\)\s*$/))) {
        flushAll();
        const cap = m[3] ? `<a href="${m[3]}" target="_blank" rel="noopener">${esc(m[1])}</a>` : esc(m[1]);
        figs += `<figure><img src="${m[2]}" alt="${esc(m[1])}"><figcaption>${cap}</figcaption></figure>`;
        continue;
      }
      if ((m = line.match(/^\s*([-*])\s+(.*)$/))) { flushPara(); flushTable(); flushQuote(); if (!list || list.t !== "ul") { flushList(); list = { t: "ul", items: [] }; } list.items.push(m[2]); continue; }
      if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) { flushPara(); flushTable(); flushQuote(); if (!list || list.t !== "ol") { flushList(); list = { t: "ol", items: [] }; } list.items.push(m[1]); continue; }
      if (/^\s*\|/.test(line)) { flushPara(); flushList(); flushQuote(); (table = table || []).push(line.trim()); continue; }
      if ((m = line.match(/^>\s?(.*)$/))) { flushPara(); flushList(); flushTable(); quote.push(m[1]); continue; }
      flushList(); flushTable(); flushQuote();
      para.push(line.trim());
    }
    flushAll();
    return { title, html, figs, foot, notes, cover };
  }

  return { pages: (text, mode) => splitPages(text, mode).map(parsePage) };
})();
