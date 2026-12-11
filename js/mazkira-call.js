// Demo call panel on mazkira.html: plays one example call from js/mazkira-scripts.js.
// The first example is also written in the HTML, so the page reads fine without JS.
(function () {
  const root = document.getElementById("call");
  const scripts = window.MKAI_CALL_SCRIPTS;
  if (!root || !Array.isArray(scripts) || !scripts.length) return;

  const els = {
    switcher: root.querySelector(".call__switch"),
    status: root.querySelector(".call__status"),
    time: root.querySelector(".call__time"),
    lines: root.querySelector(".call__lines"),
    note: root.querySelector(".note"),
    noteFields: {
      who: root.querySelector("[data-note=who]"),
      what: root.querySelector("[data-note=what]"),
      back: root.querySelector("[data-note=back]")
    }
  };
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SPEAKER = { ai: "המזכירה", caller: "הלקוח" };
  let run = 0;
  let clock = null;

  const wait = ms => new Promise(r => setTimeout(r, ms));
  const lineEl = ([who, text]) => {
    const li = document.createElement("li");
    li.className = "line line--" + who;
    const b = document.createElement("b");
    b.textContent = SPEAKER[who];
    li.append(b, document.createTextNode(text));
    return li;
  };
  const setNote = note => {
    for (const k of Object.keys(els.noteFields)) els.noteFields[k].textContent = note[k];
  };
  const startClock = () => {
    clearInterval(clock);
    let s = 0;
    els.time.textContent = "00:00";
    clock = setInterval(() => {
      s += 1;
      els.time.textContent = "00:" + String(s).padStart(2, "0");
      if (s >= 59) clearInterval(clock);
    }, 1000);
  };

  async function play(script) {
    const id = ++run;
    const alive = () => id === run;
    els.lines.replaceChildren();
    els.note.hidden = true;
    setNote(script.note);

    if (still) {
      root.dataset.state = "answered";
      els.status.textContent = "המזכירה ענתה";
      els.lines.append(...script.lines.map(lineEl));
      els.note.hidden = false;
      return;
    }

    root.dataset.state = "ringing";
    els.status.textContent = "לא ענית, היא עונה במקומך";
    els.time.textContent = "";
    await wait(1300);
    if (!alive()) return;
    root.dataset.state = "answered";
    els.status.textContent = "המזכירה ענתה";
    startClock();

    for (const line of script.lines) {
      if (!alive()) return;
      if (line[0] === "ai") {
        const typing = document.createElement("li");
        typing.className = "line line--ai line--typing";
        typing.setAttribute("aria-hidden", "true");
        typing.innerHTML = "<i></i><i></i><i></i>";
        els.lines.append(typing);
        await wait(650);
        if (!alive()) return;
        typing.replaceWith(lineEl(line));
      } else {
        els.lines.append(lineEl(line));
      }
      await wait(Math.min(2200, 700 + line[1].length * 22));
    }
    if (!alive()) return;
    clearInterval(clock);
    els.note.hidden = false;
  }

  // Trade switcher
  els.switcher.replaceChildren(...scripts.map((s, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = s.label;
    btn.setAttribute("aria-pressed", String(i === 0));
    btn.addEventListener("click", () => {
      els.switcher.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
      play(s);
    });
    return btn;
  }));
  els.switcher.hidden = false;

  // Play the first example once the panel is on screen
  const io = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting)) { io.disconnect(); play(scripts[0]); }
  }, { threshold: 0.35 });
  io.observe(root);

})();
