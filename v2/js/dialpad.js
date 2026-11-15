// Yemot-style IVR keypad demo.
(function () {
  const keysEl = document.getElementById("pad-keys"), screen = document.getElementById("pad-screen");
  if (!keysEl) return;
  const MENU = "שלום, הגעתם לקו המידע. לשעות פתיחה הקישו 1, להזמנה הקישו 2, לשיחה עם המוקדן החכם הקישו 3.";
  const RESP = {
    "1": "אנחנו פתוחים בימים א׳–ה׳ 9:00–19:00, וביום ו׳ עד 13:00. לחזרה לתפריט הקישו כוכבית.",
    "2": "להזמנה, אמרו בקול מה תרצו להזמין, והמוקדן ירשום. לחזרה לתפריט הקישו כוכבית.",
    "3": "מעביר למוקדן החכם… \"שלום! אפשר לשאול אותי כל דבר על העסק.\" לחזרה לתפריט הקישו כוכבית.",
    "*": MENU,
    "0": "מעביר לנציג אנושי בשעות הפעילות.",
    "#": MENU
  };
  const LETTERS = { "2": "ABC", "3": "DEF", "4": "GHI", "5": "JKL", "6": "MNO", "7": "PQRS", "8": "TUV", "9": "WXYZ" };
  ["1","2","3","4","5","6","7","8","9","*","0","#"].forEach(k => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "key"; b.dataset.k = k;
    b.setAttribute("aria-label", `מקש ${k === "*" ? "כוכבית" : k === "#" ? "סולמית" : k}`);
    b.innerHTML = `<span>${k}</span>${LETTERS[k] ? `<small aria-hidden="true">${LETTERS[k]}</small>` : ""}`;
    b.addEventListener("click", () => press(k));
    keysEl.appendChild(b);
  });
  function press(k) {
    screen.textContent = RESP[k] || "המקש הזה לא פעיל בדמו. נסו 1, 2 או 3.";
    const b = keysEl.querySelector(`[data-k="${CSS.escape(k)}"]`);
    if (b) { b.classList.add("is-hit"); setTimeout(() => b.classList.remove("is-hit"), 160); }
  }
})();
