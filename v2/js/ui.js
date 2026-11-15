// Nav, tabs, FAQ, steps progress, dock, lead form.
(function () {
  const safe = fn => { try { fn(); } catch (e) { console.warn(e); } };

  // nav
  safe(() => {
    const nav = document.getElementById("nav"), burger = nav.querySelector(".nav__burger");
    const onScroll = () => nav.classList.toggle("is-scrolled", scrollY > 8);
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    const close = () => { nav.classList.remove("is-open"); burger.setAttribute("aria-expanded", "false"); burger.setAttribute("aria-label", "פתיחת תפריט"); };
    burger.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      burger.setAttribute("aria-expanded", open); burger.setAttribute("aria-label", open ? "סגירת תפריט" : "פתיחת תפריט");
    });
    nav.querySelectorAll(".nav__links a").forEach(a => a.addEventListener("click", close));
    document.addEventListener("keydown", e => { if (e.key === "Escape" && nav.classList.contains("is-open")) { close(); burger.focus(); } });
  });

  // tabs (WAI-ARIA pattern, RTL arrows)
  safe(() => {
    const tabs = [...document.querySelectorAll('[role="tab"]')];
    const activate = (t, focus) => {
      tabs.forEach(x => { const on = x === t; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute("aria-controls")).hidden = !on; });
      if (focus) t.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => activate(t));
      t.addEventListener("keydown", e => {
        let n = null;
        if (e.key === "ArrowLeft") n = (i + 1) % tabs.length;
        if (e.key === "ArrowRight") n = (i - 1 + tabs.length) % tabs.length;
        if (e.key === "Home") n = 0;
        if (e.key === "End") n = tabs.length - 1;
        if (n !== null) { e.preventDefault(); activate(tabs[n], true); }
      });
    });
  });

  // FAQ
  safe(() => {
    const faq = [
      ["זה עובד גם כשהלקוח מתקשר מטלפון כשר?", "כן. זו שיחת טלפון רגילה לכל דבר. הלקוח לא צריך אינטרנט, אפליקציה או מסך."],
      ["הלקוחות ירגישו שהם מדברים עם מחשב?", "הם ישמעו קול טבעי שמבין דיבור חופשי. הכי טוב לבדוק בעצמכם: חייגו לקו הדמו 077-222-3836."],
      ["מה קורה כשהמוקדן לא יודע לענות?", "הוא לא ממציא. הוא אומר שיחזרו אליהם, רושם את הפרטים, או מעביר את השיחה אליכם — לפי מה שתבחרו."],
      ["אני צריך להחליף מספר טלפון?", "לא. מפנים את השיחות מהמספר הקיים שלכם, או רק את אלה שלא נענו."],
      ["כמה זמן לוקח להקים?", "מוקדן בסיסי עולה לאוויר תוך כמה ימים. הזמן תלוי בכמה דברים הוא צריך לדעת על העסק."],
      ["כמה זה עולה?", "זה תלוי בכמות השיחות ובמה שהמוקדן צריך לעשות. בשיחת ההיכרות תקבלו הצעה ברורה, בלי אותיות קטנות."],
      ["אני לא טכני. זה מתאים לי?", "בדיוק בשבילכם. אני בונה, מחבר ומתחזק. אתם רק מקבלים את הסיכומים."]
    ];
    document.getElementById("faq-list").innerHTML = faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("");
  });

  // steps progress follows scroll
  safe(() => {
    const steps = document.getElementById("steps"); if (!steps) return;
    const items = [...steps.children];
    const update = () => {
      const r = steps.getBoundingClientRect(), vh = innerHeight;
      const p = Math.min(1, Math.max(0, (vh * .8 - r.top) / (r.height + vh * .3)));
      steps.style.setProperty("--progress", p);
      items.forEach((li, i) => li.classList.toggle("is-done", p >= i / (items.length - 1) - .001 && p > 0));
    };
    addEventListener("scroll", update, { passive: true }); update();
  });

  // dock appears after the hero, hides near contact
  safe(() => {
    const dock = document.getElementById("dock"), hero = document.querySelector(".hero"), contact = document.getElementById("contact");
    let pastHero = false, atContact = false;
    const set = () => {
      const on = pastHero && !atContact;
      dock.classList.toggle("is-shown", on); dock.setAttribute("aria-hidden", !on);
      dock.querySelectorAll("a").forEach(a => a.tabIndex = on ? 0 : -1);
    };
    new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting; set(); }).observe(hero);
    new IntersectionObserver(([e]) => { atContact = e.isIntersecting; set(); }, { threshold: .15 }).observe(contact);
  });

  // lead form
  safe(() => {
    const form = document.getElementById("lead-form"), status = document.getElementById("form-status");
    const ENDPOINT = form.dataset.endpoint || ""; // set when the server endpoint exists
    const setErr = (id, msg) => {
      const input = document.getElementById(id), err = document.getElementById("e-" + id.slice(2));
      input.setAttribute("aria-invalid", msg ? "true" : "false"); err.textContent = msg || "";
      return !msg;
    };
    form.addEventListener("submit", async e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      if (d.website) return;
      const okName = setErr("f-name", d.name.trim().length < 2 ? "כתבו שם, לפחות 2 אותיות." : "");
      const okPhone = setErr("f-phone", /^0[0-9\-\s]{8,11}$/.test(d.phone.trim()) ? "" : "כתבו מספר טלפון ישראלי, למשל 050-1234567.");
      if (!okName || !okPhone) { status.className = "form__status err"; status.textContent = "יש שדות לתקן."; form.querySelector('[aria-invalid="true"]').focus(); return; }
      if (!ENDPOINT) { status.className = "form__status err"; status.textContent = "הטופס עוד לא מחובר. בינתיים התקשרו: 054-854-0122"; return; }
      const btn = form.querySelector('[type="submit"]'); btn.disabled = true; status.className = "form__status"; status.textContent = "שולח…";
      try {
        const res = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) });
        if (!res.ok) throw new Error(res.status);
        form.reset(); status.className = "form__status ok"; status.textContent = "קיבלתי! אחזור אליכם בהקדם.";
      } catch (err) {
        status.className = "form__status err"; status.textContent = "השליחה לא הצליחה. הפרטים נשארו בטופס — נסו שוב או התקשרו 054-854-0122.";
      } finally { btn.disabled = false; }
    });
  });
})();
