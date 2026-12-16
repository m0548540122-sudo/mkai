// #contact: kinetic phone digits + lead form with inline validation and aria-live status.
export function init(section, ctx) {
  const { gsap, reduced, config = {} } = ctx;
  const cleanups = [];
  const tel = `tel:${config.demoLineIntl || "+972772223836"}`;
  const line = config.demoLine || "077-222-3836";

  // Kinetic phone number: digits are not Hebrew, so per-character split is safe here.
  const digits = section.querySelector(".contact__digits");
  if (digits && gsap && !reduced) {
    const label = digits.textContent.trim();
    digits.textContent = "";
    for (const ch of label) {
      const s = document.createElement("span");
      s.className = "contact__digit";
      s.setAttribute("aria-hidden", "true");
      s.textContent = ch;
      digits.appendChild(s);
    }
    const chars = digits.querySelectorAll(".contact__digit");
    gsap.set(chars, { yPercent: 40, opacity: 0 });
    let stop = null;
    stop = ctx.onVisible(digits, (vis) => {
      if (!vis) return;
      if (stop) stop();
      gsap.to(chars, { yPercent: 0, opacity: 1, duration: 0.9, ease: "expo.out", stagger: 0.045 });
    }, { threshold: 0.4 });
    const phone = section.querySelector(".contact__phone");
    const wave = () => gsap.fromTo(chars, { y: 0 }, { y: -10, duration: 0.22, ease: "power2.out", yoyo: true, repeat: 1, stagger: { each: 0.03, from: "end" }, overwrite: "auto" });
    if (phone && window.matchMedia("(pointer: fine)").matches) {
      phone.addEventListener("pointerenter", wave);
      cleanups.push(() => phone.removeEventListener("pointerenter", wave));
    }
    cleanups.push(() => stop && stop());
  }

  const form = section.querySelector(".contact__form");
  if (!form) return () => cleanups.forEach((f) => f());
  form.setAttribute("novalidate", "");
  const status = form.querySelector(".contact__status");
  const name = form.querySelector("#lead-name");
  const phoneIn = form.querySelector("#lead-phone");
  const submit = form.querySelector(".contact__submit");

  const setErr = (input, msg) => {
    const err = form.querySelector(`#${input.id}-err`);
    if (msg) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
    if (err) err.textContent = msg || "";
  };
  const phoneOk = (v) => {
    const d = v.replace(/[^\d+]/g, "").replace(/^\+972/, "0");
    return /^0\d{8,9}$/.test(d);
  };
  const checkName = () => { const ok = name.value.trim().length >= 2; setErr(name, ok ? "" : "כתבו שם, כדי שנדע למי לחזור."); return ok; };
  const checkPhone = () => { const ok = phoneOk(phoneIn.value); setErr(phoneIn, ok ? "" : "בדקו את המספר: 9 או 10 ספרות, למשל 050-0000000."); return ok; };
  const say = (html, kind) => { status.className = `contact__status contact__field--wide is-${kind}`; status.innerHTML = html; };

  const onBlurName = () => { if (name.value) checkName(); };
  const onBlurPhone = () => { if (phoneIn.value) checkPhone(); };
  const onInput = (e) => { if (e.target.getAttribute("aria-invalid") === "true") (e.target === name ? checkName : checkPhone)(); };
  name.addEventListener("blur", onBlurName);
  phoneIn.addEventListener("blur", onBlurPhone);
  form.addEventListener("input", onInput);

  const onSubmit = async (e) => {
    e.preventDefault();
    const okName = checkName();
    const okPhone = checkPhone();
    if (!okName || !okPhone) { (okName ? phoneIn : name).focus(); return; }
    const data = Object.fromEntries(new FormData(form));
    if (data.company) return; // honeypot
    delete data.company;

    if (!config.leadEndpoint) {
      say(`תודה, ${escapeHtml(data.name.trim())}. הטופס עוד לא מחובר לשליחה אוטומטית, אז הכי מהיר לחייג: <a href="${tel}"><bdi dir="ltr">${line}</bdi></a>`, "info");
      return;
    }
    submit.disabled = true;
    say("שולחים...", "info");
    try {
      const res = await fetch(config.leadEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, source: "mkai-site" }),
      });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      say("תודה! קיבלנו את הפרטים ונחזור אליכם בהקדם.", "ok");
    } catch (_) {
      say(`משהו לא עבד בשליחה. אפשר לחייג ישירות: <a href="${tel}"><bdi dir="ltr">${line}</bdi></a>`, "error");
    } finally {
      submit.disabled = false;
    }
  };
  form.addEventListener("submit", onSubmit);

  cleanups.push(() => {
    form.removeEventListener("submit", onSubmit);
    form.removeEventListener("input", onInput);
    name.removeEventListener("blur", onBlurName);
    phoneIn.removeEventListener("blur", onBlurPhone);
  });
  return () => cleanups.forEach((f) => f());
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
