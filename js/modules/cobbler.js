// #cobbler: "show skeleton" toggles X-ray mode (html.xray) across the whole page.
export function init(section) {
  const root = document.documentElement;
  const btn = section.querySelector(".cobbler__toggle");
  const text = section.querySelector(".cobbler__toggle-text");
  const hint = section.querySelector(".cobbler__hint");
  if (!btn) return () => {};
  let added = [];

  function on() {
    const boxes = [document.querySelector(".nav"), ...document.querySelectorAll("main > section"), document.querySelector(".footer")].filter(Boolean);
    for (const el of boxes) {
      if (getComputedStyle(el).position === "static") { el.classList.add("xray-rel"); added.push(["class", el, "xray-rel"]); }
      const label = document.createElement("span");
      label.className = "xray-label";
      label.setAttribute("aria-hidden", "true");
      const tag = el.tagName.toLowerCase();
      label.textContent = el.id ? `${tag}#${el.id}` : `${tag}.${el.classList[0] || ""}`;
      el.appendChild(label);
      added.push(["node", label]);
    }
    // Outline grid/flex layout containers inside sections (bounded scan).
    const all = document.querySelectorAll("main section *");
    const limit = Math.min(all.length, 1500);
    for (let i = 0; i < limit; i++) {
      const el = all[i];
      if (el.closest("svg") || el.classList.contains("xray-label")) continue;
      const d = getComputedStyle(el).display;
      if (d === "grid" || d === "inline-grid" || (d === "flex" && el.children.length > 2)) {
        el.classList.add("xray-box");
        added.push(["class", el, "xray-box"]);
      }
    }
    const cols = document.createElement("div");
    cols.className = "xray-cols";
    cols.setAttribute("aria-hidden", "true");
    cols.innerHTML = "<span></span>".repeat(12);
    document.body.appendChild(cols);
    added.push(["node", cols]);
    root.classList.add("xray");
  }

  function off() {
    for (const [kind, el, cls] of added) {
      if (kind === "node") el.remove();
      else el.classList.remove(cls);
    }
    added = [];
    root.classList.remove("xray");
  }

  const onClick = () => {
    const next = btn.getAttribute("aria-pressed") !== "true";
    if (next) on(); else off();
    btn.setAttribute("aria-pressed", String(next));
    if (text) text.textContent = next ? "חזרה לאתר הרגיל" : "הציצו מאחורי הקלעים";
    if (hint) hint.textContent = next ? "עכשיו רואים את השלד: כל מסגרת היא חלק נפרד שאפשר להחליף או לשדרג בלי לפרק את השאר. ככה נבנה גם האתר שלכם." : "";
  };
  btn.addEventListener("click", onClick);
  return () => { btn.removeEventListener("click", onClick); off(); };
}
