(() => {
  const $ = (id) => document.getElementById(id);
  const els = {
    rack: $("rack"), tvscreen: $("tvscreen"), tvtext: $("tvtext"), slot: $("slot"), slottape: $("slottape"),
    vdisplay: $("vdisplay"), player: $("player"), stage: $("stage"), canvas: $("canvas"),
    kicker: $("kicker"), title: $("title"), content: $("content"), foot: $("foot"),
    counter: $("counter"), notes: $("notes"), notesText: $("notesText"), loading: $("loading"), more: $("more"),
    videobox: $("videobox"), video: $("video"), missingfile: $("missingfile"), touch: $("touch"),
    hint: $("hint"), notice: $("notice")
  };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DUR = reduce ? 10 : 700;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const fluid = () => innerWidth < 900;
  const NO_TAPE = '<b>NO TAPE</b><span class="bar"></span>';
  const state = { tapes: [], cur: null, page: 0, busy: false, pages: {} };

  /* ---------- load tapes.json (needs a server: browsers block fetch on file://) ---------- */
  fetch("tapes.json", { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(init)
    .catch(() => {
      els.notice.hidden = false;
      els.notice.innerHTML = 'This page reads <code>tapes.json</code>, which browsers block when a page is opened from disk. In this folder run <code>python3 -m http.server 8765</code> and open <code>http://localhost:8765</code>.';
    });

  function init(cfg) {
    state.tapes = cfg.tapes;
    if (cfg.title) { $("h1").textContent = cfg.title; document.title = cfg.title; }
    if (cfg.subtitle !== undefined) $("subtitle").textContent = cfg.subtitle;
    els.hint.textContent = cfg.hint || "";
    cfg.tapes.forEach((t, i) => {
      const b = document.createElement("button");
      b.className = "tape";
      b.style.setProperty("--c", t.color);
      b.setAttribute("aria-label", `Tape ${t.key}: ${t.name}`);
      b.innerHTML = `<span class="shell"><span class="band"></span><span class="strip"><i>${t.key}</i><b></b></span></span>` +
        (t.tag ? `<span class="tag"></span>` : "");
      b.querySelector("b").textContent = t.name;
      if (t.tag) b.querySelector(".tag").textContent = t.tag;
      b.addEventListener("click", () => openTape(i));
      els.rack.appendChild(b);
    });
  }
  const tapeEl = (i) => els.rack.children[i];
  const byKey = (k) => state.tapes.findIndex((t) => t.key === k);

  /* ---------- stage scaling ---------- */
  function fit() {
    if (fluid()) { els.stage.style.transform = ""; els.stage.style.left = els.stage.style.top = ""; return; }
    const s = Math.min(innerWidth / 1280, innerHeight / 720);
    els.stage.style.transform = `scale(${s})`;
    els.stage.style.left = (innerWidth - 1280 * s) / 2 + "px";
    els.stage.style.top = (innerHeight - 720 * s) / 2 + "px";
  }
  addEventListener("resize", () => { fit(); checkMore(); }); fit();

  /* ---------- content ---------- */
  async function getPages(t) {
    if (state.pages[t.key]) return state.pages[t.key];
    try {
      const r = await fetch(t.source, { cache: "no-cache" });
      if (!r.ok) throw new Error(r.status);
      state.pages[t.key] = MD.pages(await r.text(), t.split);
    } catch (e) {
      state.pages[t.key] = [{ title: "Content file missing", html: `<p>Could not read <code>${t.source}</code>.</p>`, figs: "", foot: "", notes: "" }];
    }
    return state.pages[t.key];
  }
  const cur = () => state.tapes[state.cur];
  const isVideo = () => state.cur !== null && cur().type === "video";
  const pages = () => state.pages[cur().key] || [];

  function checkMore() {
    const c = els.content;
    const more = !isVideo() && c.scrollHeight - c.scrollTop - c.clientHeight > 6 && !fluid();
    els.more.classList.toggle("on", more);
  }
  els.content.addEventListener("scroll", checkMore);

  function render() {
    const t = cur();
    if (t.type === "video") return renderVideo(t);
    els.player.classList.remove("isvideo");
    const p = pages()[state.page];
    els.canvas.className = "canvas" + (p.cover ? " cover" : "") + (p.title.length > 95 ? " long" : "");
    els.kicker.textContent = t.name;
    els.title.textContent = p.title;
    els.content.innerHTML = `<div class="page${p.figs ? " hasfigs" : ""}"><div class="body">${p.html}</div>${p.figs ? `<div class="figs">${p.figs}</div>` : ""}</div>`;
    els.foot.innerHTML = p.foot || "";
    els.notesText.textContent = p.notes || "";
    els.counter.textContent = `TAPE ${t.key} · ${state.page + 1}/${pages().length}`;
    els.vdisplay.textContent = `${String(state.page + 1).padStart(2, "0")}:${String(pages().length).padStart(2, "0")}`;
    els.content.scrollTop = 0; els.player.scrollTop = 0;
    requestAnimationFrame(checkMore);
  }
  function renderVideo(t) {
    els.player.classList.add("isvideo");
    els.counter.textContent = `TAPE ${t.key} · VIDEO`;
    els.notesText.textContent = "Space plays and pauses. Left and right arrows skip 5 seconds.";
    els.vdisplay.textContent = "PLAY";
    els.missingfile.textContent = t.file;
    els.videobox.classList.remove("missing");
    els.video.onerror = () => els.videobox.classList.add("missing");
    els.video.removeAttribute("src");
    els.video.src = t.file;
    els.video.load();
  }

  /* ---------- open / eject ---------- */
  const rectInset = (r) => `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 14px)`;

  async function insertAnimation(i) {
    const src = tapeEl(i), r = src.getBoundingClientRect(), slot = els.slot.getBoundingClientRect();
    const clone = src.cloneNode(true);
    Object.assign(clone.style, { position: "fixed", left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px",
      margin: 0, zIndex: 60, transform: "none", transition: `all ${DUR}ms cubic-bezier(.4,0,.2,1)`, pointerEvents: "none" });
    clone.classList.remove("out");
    document.body.appendChild(clone);
    src.classList.add("out");
    clone.getBoundingClientRect();
    Object.assign(clone.style, { left: slot.left + slot.width * 0.06 + "px", top: slot.top + slot.height * 0.25 + "px",
      width: slot.width * 0.88 + "px", height: slot.height * 0.7 + "px", opacity: "0.15" });
    await wait(DUR);
    clone.remove();
    els.slottape.style.setProperty("--c", state.tapes[i].color);
    els.slottape.classList.add("in");
  }

  async function openTape(i) {
    if (state.busy || i < 0 || i >= state.tapes.length) return;
    els.hint.textContent = "";
    const t = state.tapes[i];
    if (t.type !== "video") await getPages(t);
    if (state.cur !== null) {              // already playing: switch with a brief LOADING frame
      state.busy = true; pauseVideo();
      els.loading.classList.add("on");
      await wait(reduce ? 10 : 350);
      tapeEl(state.cur).classList.remove("out"); tapeEl(i).classList.add("out");
      els.slottape.style.setProperty("--c", t.color);
      state.cur = i; state.page = 0; render();
      els.loading.classList.remove("on"); state.busy = false; return;
    }
    state.busy = true;
    await insertAnimation(i);
    els.tvtext.innerHTML = "<b>LOADING</b><span class='bar'></span>";
    await wait(reduce ? 10 : 400);
    state.cur = i; state.page = 0; fit(); render();
    const r = els.tvscreen.getBoundingClientRect();
    els.player.classList.remove("anim");
    els.player.style.clipPath = fluid() ? "inset(0)" : rectInset(r);
    els.player.classList.add("shown");
    els.player.setAttribute("aria-hidden", "false");
    els.player.getBoundingClientRect();
    els.player.classList.add("anim");
    els.player.style.clipPath = "inset(0 0 0 0 round 0px)";
    await wait(DUR);
    state.busy = false;
  }

  async function eject() {
    if (state.cur === null || state.busy) return;
    state.busy = true; pauseVideo();
    const i = state.cur;
    els.player.classList.remove("shownotes");
    els.player.style.clipPath = fluid() ? "inset(0)" : rectInset(els.tvscreen.getBoundingClientRect());
    await wait(fluid() ? 10 : DUR);
    els.player.classList.remove("shown", "anim");
    els.player.setAttribute("aria-hidden", "true");
    els.slottape.classList.remove("in");
    tapeEl(i).classList.remove("out");
    els.tvtext.innerHTML = NO_TAPE; els.vdisplay.textContent = "--:--";
    state.cur = null; state.page = 0; state.busy = false;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  /* ---------- navigation ---------- */
  function pauseVideo() { try { els.video.pause(); } catch (e) {} }
  function seek(d) { try { els.video.currentTime = Math.max(0, els.video.currentTime + d); } catch (e) {} }
  function toggleVideo() { if (els.video.paused) els.video.play().catch(() => {}); else els.video.pause(); }
  function nextPage() {
    if (state.busy) return;
    if (isVideo()) return seek(5);
    if (state.page < pages().length - 1) { state.page++; render(); }
  }
  function prevPage() {
    if (isVideo()) return seek(-5);
    if (state.page > 0) { state.page--; render(); }
  }
  // Space: scroll a long page first, then turn the page
  function space() {
    if (state.cur === null) { if (state.tapes.length) openTape(0); return; }
    if (isVideo()) return toggleVideo();
    const c = els.content;
    if (c.scrollHeight - c.scrollTop - c.clientHeight > 6) c.scrollBy({ top: c.clientHeight * 0.85, behavior: reduce ? "auto" : "smooth" });
    else nextPage();
  }
  function toggleFS() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
  }

  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (/^[1-9]$/.test(k)) { const i = byKey(+k); if (i >= 0) { e.preventDefault(); openTape(i); } return; }
    if (k === " " || k === "Spacebar") { e.preventDefault(); space(); return; }
    if (k === "ArrowRight" || k === "PageDown") { e.preventDefault(); state.cur === null ? space() : nextPage(); return; }
    if (k === "ArrowLeft" || k === "PageUp") { e.preventDefault(); prevPage(); return; }
    if (k === "ArrowDown" && !isVideo() && state.cur !== null) { e.preventDefault(); els.content.scrollBy({ top: 90 }); return; }
    if (k === "ArrowUp" && !isVideo() && state.cur !== null) { e.preventDefault(); els.content.scrollBy({ top: -90 }); return; }
    if (k === "Escape") { eject(); return; }
    if (k === "f" || k === "F") { toggleFS(); return; }
    if (k === "n" || k === "N") { els.player.classList.toggle("shownotes"); return; }
    if (k === "c" || k === "C") { document.body.classList.toggle("nocrt"); return; }
  });
  els.touch.addEventListener("click", (e) => {
    const a = e.target.closest("button")?.dataset.act;
    if (a === "next") (isVideo() ? toggleVideo() : space()); else if (a === "prev") prevPage(); else if (a === "eject") eject();
  });
  els.video.addEventListener("click", () => els.video.blur());

  window.__vcr = { openTape, eject, state, goto(i, p) { state.cur = i; state.page = p; render(); } };
})();
