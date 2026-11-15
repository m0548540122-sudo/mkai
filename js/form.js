// Lead form: validates, posts to config.leadEndpoint, else falls back to a phone call
(function () {
  const form = document.getElementById("lead-form");
  if (!form) return;
  const status = form.querySelector(".form__status");
  const cfg = window.MKAI_CONFIG || {};
  const setStatus = (msg, cls) => { status.textContent = msg; status.className = "form__status " + (cls || ""); };

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    if (data.company) return; // honeypot
    let bad = false;
    ["name", "phone"].forEach(n => {
      const el = form.elements[n];
      const invalid = n === "phone" ? !/^[0-9+\-\s]{9,15}$/.test(el.value.trim()) : el.value.trim().length < 2;
      el.setAttribute("aria-invalid", invalid);
      if (invalid) bad = true;
    });
    if (bad) return setStatus("נא למלא שם וטלפון תקינים", "err");

    if (!cfg.leadEndpoint) {
      setStatus("מעביר אתכם לשיחה…", "ok");
      location.href = "tel:" + cfg.phoneIntl;
      return;
    }
    const btn = form.querySelector("button");
    btn.disabled = true; setStatus("שולח…");
    try {
      const res = await fetch(cfg.leadEndpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!res.ok) throw new Error(res.status);
      form.reset();
      setStatus("תודה! קיבלתי ואחזור אליכם בהקדם ✓", "ok");
    } catch (err) {
      setStatus("משהו השתבש. התקשרו: " + cfg.phone, "err");
    } finally { btn.disabled = false; }
  });
})();
