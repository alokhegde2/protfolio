(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Hero entrance
  requestAnimationFrame(() => document.body.classList.add("is-loaded"));

  // Nav: background on scroll
  const nav = document.getElementById("nav");
  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 40);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  // Mobile menu
  const toggle = document.querySelector(".nav__toggle");
  const menu = document.querySelector(".mobile-menu");
  const setMenu = (open) => {
    nav.classList.toggle("is-open", open);
    menu.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-hidden", String(!open));
    document.body.style.overflow = open ? "hidden" : "";
  };
  toggle.addEventListener("click", () => setMenu(!menu.classList.contains("is-open")));
  menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));

  // Count-up numbers
  const countUp = (el) => {
    const target = Number(el.dataset.count);
    if (reduceMotion) { el.textContent = target.toLocaleString("en-IN"); return; }
    const start = performance.now();
    const dur = 1800;
    const tick = (now) => {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(target * eased).toLocaleString("en-IN");
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  // Scroll reveal (staggered per batch)
  const io = new IntersectionObserver((entries) => {
    let i = 0;
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.style.transitionDelay = `${Math.min(i++ * 80, 320)}ms`;
      el.classList.add("is-visible");
      el.querySelectorAll("[data-count]").forEach(countUp);
      if (el.matches("[data-count]")) countUp(el);
      io.unobserve(el);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -60px 0px" });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  // Active nav link
  const links = [...document.querySelectorAll(".nav__links a")];
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === `#${entry.target.id}`));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  ["work", "services", "process", "about", "contact"].forEach((id) => {
    const s = document.getElementById(id);
    if (s) sectionObserver.observe(s);
  });

  // TrustBro phone screen carousel
  const screens = [...document.querySelectorAll(".phone__screens img")];
  const dots = [...document.querySelectorAll(".phone__dots i")];
  if (screens.length && !reduceMotion) {
    let current = 0;
    setInterval(() => {
      screens[current].classList.remove("is-active");
      dots[current]?.classList.remove("is-active");
      current = (current + 1) % screens.length;
      screens[current].classList.add("is-active");
      dots[current]?.classList.add("is-active");
    }, 3200);
  }

  // Parallax on phones and chips
  const parallax = [...document.querySelectorAll("[data-parallax]")];
  if (parallax.length && !reduceMotion) {
    let ticking = false;
    const update = () => {
      const vh = window.innerHeight;
      parallax.forEach((el) => {
        const rect = el.parentElement.getBoundingClientRect();
        const offset = (rect.top + rect.height / 2 - vh / 2) * Number(el.dataset.parallax);
        el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      });
      ticking = false;
    };
    update();
    window.addEventListener("scroll", () => {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
  }

  // Cursor glow (pointer devices only)
  const glow = document.querySelector(".cursor-glow");
  if (window.matchMedia("(pointer: fine)").matches && !reduceMotion) {
    document.body.classList.add("has-pointer");
    let x = 0, y = 0, gx = 0, gy = 0;
    window.addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; }, { passive: true });
    const loop = () => {
      gx += (x - gx) * 0.12;
      gy += (y - gy) * 0.12;
      glow.style.transform = `translate(${gx - 260}px, ${gy - 260}px)`;
      requestAnimationFrame(loop);
    };
    loop();
  }

  // Contact form: Web3Forms primary -> Google Apps Script fallback -> mailto/WhatsApp fail-safe
  const WEB3FORMS_ACCESS_KEY = "9d01bebb-7321-4ec1-8ce7-b0b39d14c58e";
  const GOOGLE_SCRIPT_URL = "";

  const form = document.getElementById("contact-form");
  const submitBtn = form?.querySelector('button[type="submit"]');
  const note = form?.querySelector(".form__note");

  const escapeHTML = (str) =>
    String(str).replace(/[&<>'"]/g, (tag) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "'": "&#39;",
      '"': "&quot;"
    }[tag] || tag));

  const setFormStatus = (html, isSuccess = true) => {
    if (!note) return;
    note.classList.toggle("is-success", isSuccess);
    note.classList.toggle("is-error", !isSuccess);
    note.innerHTML = html;
  };

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const name = (data.get("name") || "").toString().trim();
      const email = (data.get("email") || "").toString().trim();
      const message = (data.get("message") || "").toString().trim();
      const types = data.getAll("type").join(", ");
      const budget = (data.get("budget") || "").toString().trim() || "To be discussed";

      let ok = true;
      [["f-name", name], ["f-email", /^\S+@\S+\.\S+$/.test(email) ? email : ""], ["f-msg", message]].forEach(([id, val]) => {
        const field = document.getElementById(id).closest(".field");
        field.classList.toggle("has-error", !val);
        if (!val) ok = false;
      });
      if (!ok) {
        setFormStatus("Please fill in your name, a valid email and a few project details.", false);
        return;
      }

      const originalBtnHTML = submitBtn ? submitBtn.innerHTML : "";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending…";
      }
      if (note) {
        note.classList.remove("is-success", "is-error");
        note.textContent = "";
      }

      const subject = `New Portfolio Enquiry: ${name} (${budget})`;
      const lines = [`Client Name: ${name}`, `Client Email: ${email}`];
      if (types) lines.push(`Looking for: ${types}`);
      lines.push(`Budget Tier: ${budget}`, "", "Project Scope / Requirements:", message);
      const body = lines.join("\n");

      const mailtoHref = `mailto:alokhegde2@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      const waHref = `https://wa.me/919739245041?text=${encodeURIComponent(`Hi Alok, I am ${name} (${email}).${types ? ` Need: ${types}.` : ""} Budget: ${budget}. Project details: ${message}`)}`;

      try {
        // 1. Web3Forms Delivery
        if (WEB3FORMS_ACCESS_KEY && WEB3FORMS_ACCESS_KEY.trim() !== "") {
          const response = await fetch("https://api.web3forms.com/submit", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Accept": "application/json"
            },
            body: JSON.stringify({
              access_key: WEB3FORMS_ACCESS_KEY.trim(),
              name,
              email,
              type: types || "Not specified",
              budget,
              message,
              subject,
              from_name: "Alok Hegde Portfolio"
            })
          });

          const result = await response.json();
          if (response.ok && result.success) {
            setFormStatus(`Thank you ${escapeHTML(name)}! Your enquiry has been sent to alokhegde2@gmail.com. I will respond shortly.`, true);
            form.reset();
            return;
          }
          throw new Error(result.message || "Web3Forms dispatch failed");
        }

        // 2. Google Apps Script Delivery (Logs in Google Sheet + emails inbox)
        if (GOOGLE_SCRIPT_URL && !GOOGLE_SCRIPT_URL.includes("AlokHegdePortfolioApi")) {
          const scriptData = new FormData(form);
          scriptData.append("timestamp", new Date().toISOString());
          if (types) scriptData.append("projectType", types);

          await fetch(GOOGLE_SCRIPT_URL, {
            method: "POST",
            body: scriptData,
            mode: "no-cors"
          });

          setFormStatus(`Thank you ${escapeHTML(name)}! Your enquiry has been logged and sent to Alok Hegde.`, true);
          form.reset();
          return;
        }

        // 3. Direct Email & WhatsApp Fail-Safe
        window.location.href = mailtoHref;
        setFormStatus(
          `Opening your email app for alokhegde2@gmail.com. Or send directly: ` +
          `<a href="${waHref}" target="_blank" rel="noopener">WhatsApp</a> · <a href="${mailtoHref}">Email Client</a>`,
          true
        );
      } catch (err) {
        console.error("Submission error:", err);
        setFormStatus(
          `Gateway error: ${escapeHTML(err.message || "Network error")}. Send directly: ` +
          `<a href="${mailtoHref}">Email</a> · <a href="${waHref}" target="_blank" rel="noopener">WhatsApp</a>`,
          false
        );
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnHTML;
        }
      }
    });
  }

  // Footer: year + local time in Mangaluru
  document.getElementById("year").textContent = new Date().getFullYear();
  const timeEl = document.getElementById("local-time");
  const renderTime = () => {
    timeEl.textContent = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date());
  };
  renderTime();
  setInterval(renderTime, 30000);
})();
