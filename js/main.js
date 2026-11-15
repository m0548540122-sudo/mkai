// Page behaviour: nav, reveal, rotator, card spotlight, config binding
(function () {
  const cfg = window.MKAI_CONFIG || {};
  const safe = fn => { try { fn(); } catch (e) { console.warn(e); } };

  safe(() => { document.getElementById("year").textContent = new Date().getFullYear(); });

  // Bind phone numbers from config
  safe(() => {
    document.querySelectorAll(".js-phone").forEach(el => el.textContent = cfg.phone);
    document.querySelectorAll(".js-demo-num").forEach(el => el.textContent = cfg.demoLine);
    document.querySelectorAll('a[href^="tel:+97254"]').forEach(a => a.href = "tel:" + cfg.phoneIntl);
    document.querySelectorAll("a.demo__number").forEach(a => a.href = "tel:" + cfg.demoLineIntl);
  });

  // Nav: scrolled state + mobile menu
  safe(() => {
    const nav = document.getElementById("nav"), burger = nav.querySelector(".nav__burger");
    const onScroll = () => nav.classList.toggle("is-scrolled", scrollY > 20);
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    burger.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      burger.setAttribute("aria-expanded", open);
    });
    nav.querySelectorAll(".nav__links a").forEach(a => a.addEventListener("click", () => {
      nav.classList.remove("is-open"); burger.setAttribute("aria-expanded", "false");
    }));
  });

  // Reveal on scroll (staggered)
  safe(() => {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const el = en.target, sibs = [...el.parentElement.children].filter(x => x.classList.contains("reveal"));
        el.style.transitionDelay = Math.min(sibs.indexOf(el), 6) * 80 + "ms";
        el.classList.add("is-in"); io.unobserve(el);
      });
    }, { threshold: .12, rootMargin: "0px 0px -40px 0px" });
    document.querySelectorAll(".reveal").forEach(el => io.observe(el));
  });

  // Hero rotating words
  safe(() => {
    const el = document.getElementById("rotator");
    const words = ["שעונה לטלפון שלך", "שמביאה לקוחות", "שעובדת 24/7", "שחוסכת לך שעות", "שמדברת עברית"];
    let i = 0;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setInterval(() => {
      el.classList.add("is-out");
      setTimeout(() => { i = (i + 1) % words.length; el.textContent = words[i]; el.classList.remove("is-out"); }, 380);
    }, 2800);
  });

  // Card spotlight follows pointer
  safe(() => {
    document.addEventListener("pointermove", e => {
      const card = e.target.closest && e.target.closest(".card");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", (e.clientX - r.left) + "px");
      card.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });

  // "Hear demo" buttons in hero scroll to demo section
  safe(() => {
    document.querySelectorAll(".hero .js-demo-call").forEach(a => a.addEventListener("click", e => {
      e.preventDefault(); document.getElementById("demo").scrollIntoView({ behavior: "smooth" });
    }));
  });
})();
