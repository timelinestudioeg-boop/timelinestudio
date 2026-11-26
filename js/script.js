/* ==========================================================================
   Framo Studio — Portfolio scripts
   Vanilla JS, no dependencies.
   ========================================================================== */

/* --------------------------------------------------------------------------
   CONFIGURATION
   --------------------------------------------------------------------------
   FORM_ENDPOINT / WEB3FORMS_KEY
   Inquiries are delivered by Web3Forms (https://web3forms.com) to the inbox
   the access key was created for (framostudio.eg@gmail.com).
   The access key is not a secret: it only lets this form send to that inbox.
   Leave WEB3FORMS_KEY empty to fall back to opening the visitor's email app.
   (FormSubmit was used before and was replaced on 2026-11-26: its server
   answered with errors after ~30 s, so no inquiry reached the inbox.)
   -------------------------------------------------------------------------- */
const FORM_ENDPOINT = "https://api.web3forms.com/submit";
const WEB3FORMS_KEY = "4ee2be8e-8c01-4fe5-9949-b7f136a65f57";
const CONTACT_EMAIL = "framostudio.eg@gmail.com";
const WHATSAPP_URL = "https://wa.me/201133879828";
const SEND_TIMEOUT_MS = 20000; // give up after 20 s and show the email / WhatsApp fallback
const THEME_KEY = "framo-theme";

/* --------------------------------------------------------------------------
   Pre-paint setup (runs immediately, before the body is parsed)
   -------------------------------------------------------------------------- */
const root = document.documentElement;
const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

function readStoredTheme() {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch (error) {
    return null;
  }
}

// Dark is the default; light only if the visitor chose it before.
root.dataset.theme = readStoredTheme() === "light" ? "light" : "dark";

// Hide reveal elements only when JS runs and motion is allowed,
// so content is always visible without JS or with reduced motion.
if ("IntersectionObserver" in window && !reduceMotionQuery.matches) {
  root.classList.add("js-reveal");
}

/* --------------------------------------------------------------------------
   DOM-ready setup
   -------------------------------------------------------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  initThemeToggle();
  initMobileNav();
  initHeaderState();
  initActiveNav();
  initReveal();
  initTimecode();
  initStyleGallery();
  initPlaceholderLinks();
  initContactForm();
  setCurrentYear();
});

/* --------------------------------------------------------------------------
   Theme toggle
   -------------------------------------------------------------------------- */
function initThemeToggle() {
  const toggle = document.querySelector(".theme-toggle");
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (!toggle) return;

  const applyTheme = (theme) => {
    root.dataset.theme = theme;
    const isLight = theme === "light";
    toggle.setAttribute("aria-pressed", String(isLight));
    toggle.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
    if (metaTheme) metaTheme.setAttribute("content", isLight ? "#EDEDEA" : "#0B0B0C");
  };

  applyTheme(root.dataset.theme);

  toggle.addEventListener("click", () => {
    const next = root.dataset.theme === "light" ? "dark" : "light";
    applyTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (error) {
      /* storage unavailable — theme still applies for this visit */
    }
  });
}

/* --------------------------------------------------------------------------
   Mobile navigation
   -------------------------------------------------------------------------- */
function initMobileNav() {
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.getElementById("site-nav");
  if (!toggle || !nav) return;

  const desktopQuery = window.matchMedia("(min-width: 1121px)");

  const setOpen = (open, { returnFocus = false } = {}) => {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);

    if (open) {
      const firstLink = nav.querySelector("a");
      if (firstLink) firstLink.focus();
    } else if (returnFocus) {
      toggle.focus();
    }
  };

  toggle.addEventListener("click", () => {
    setOpen(toggle.getAttribute("aria-expanded") !== "true");
  });

  // Close after choosing a destination
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a") && nav.classList.contains("is-open")) setOpen(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false, { returnFocus: true });
    }
  });

  // Reset when resizing up to the desktop layout
  desktopQuery.addEventListener("change", (event) => {
    if (event.matches) setOpen(false);
  });
}

/* --------------------------------------------------------------------------
   Header background after scrolling past the top
   -------------------------------------------------------------------------- */
function initHeaderState() {
  const header = document.querySelector(".site-header");
  if (!header) return;

  let ticking = false;
  const update = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 24);
    ticking = false;
  };

  update();
  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  }, { passive: true });
}

/* --------------------------------------------------------------------------
   Active navigation link + animated indicator
   -------------------------------------------------------------------------- */
function initActiveNav() {
  const nav = document.getElementById("site-nav");
  const indicator = nav && nav.querySelector(".nav-indicator");
  const links = nav ? Array.from(nav.querySelectorAll(".nav-link")) : [];
  if (!links.length || !("IntersectionObserver" in window)) return;

  const linkById = new Map(links.map((link) => [link.getAttribute("href").slice(1), link]));
  const sections = Array.from(document.querySelectorAll("main section[id]"));
  let activeLink = null;

  const moveIndicator = () => {
    if (!indicator) return;
    if (!activeLink || activeLink.offsetParent === null) {
      indicator.classList.remove("is-visible");
      return;
    }
    const inset = 14; // matches link horizontal padding
    indicator.style.width = `${activeLink.offsetWidth - inset * 2}px`;
    indicator.style.setProperty("--indicator-x", `${activeLink.offsetLeft + inset}px`);
    indicator.classList.add("is-visible");
  };

  const setActive = (id) => {
    const link = linkById.get(id) || null;
    if (link === activeLink) return;
    if (activeLink) {
      activeLink.classList.remove("is-active");
      activeLink.removeAttribute("aria-current");
    }
    activeLink = link;
    if (activeLink) {
      activeLink.classList.add("is-active");
      activeLink.setAttribute("aria-current", "true");
    }
    moveIndicator();
  };

  // A section is "current" when it crosses the middle band of the viewport.
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) setActive(entry.target.id);
    });
  }, { rootMargin: "-45% 0px -50% 0px" });

  sections.forEach((section) => observer.observe(section));

  // Fonts loading or resizing changes link widths.
  window.addEventListener("resize", moveIndicator, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveIndicator);
}

/* --------------------------------------------------------------------------
   Scroll-triggered reveal animations
   -------------------------------------------------------------------------- */
function initReveal() {
  if (!root.classList.contains("js-reveal")) return;

  const items = Array.from(document.querySelectorAll(".reveal"));

  // Gentle stagger for siblings that reveal together
  items.forEach((item) => {
    const siblings = Array.from(item.parentElement.children).filter((el) => el.classList.contains("reveal"));
    const index = siblings.indexOf(item);
    item.style.setProperty("--reveal-delay", `${Math.min(index, 5) * 80}ms`);
  });

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

  items.forEach((item) => observer.observe(item));

  // If the visitor switches on reduced motion mid-visit, show everything.
  reduceMotionQuery.addEventListener("change", (event) => {
    if (event.matches) {
      items.forEach((item) => item.classList.add("is-visible"));
      observer.disconnect();
    }
  });
}

/* --------------------------------------------------------------------------
   Hero timecode — synced with the CSS playhead animation (25 fps)
   -------------------------------------------------------------------------- */
function initTimecode() {
  const display = document.querySelector("[data-timecode]");
  const playhead = document.querySelector(".playhead");
  const hero = document.querySelector(".hero");
  if (!display || !playhead || reduceMotionQuery.matches) return;

  const FPS = 25;
  const LOOP_MS = 12000; // keep in sync with the .playhead animation duration
  const pad = (n) => String(n).padStart(2, "0");
  let frameId = null;
  let lastFrame = -1;

  const getTime = () => {
    const animation = playhead.getAnimations ? playhead.getAnimations()[0] : null;
    const t = animation && typeof animation.currentTime === "number" ? animation.currentTime : performance.now();
    return t % LOOP_MS;
  };

  const tick = () => {
    const ms = getTime();
    const totalFrames = Math.floor((ms / 1000) * FPS);
    if (totalFrames !== lastFrame) {
      lastFrame = totalFrames;
      const seconds = Math.floor(totalFrames / FPS);
      display.textContent = `00:00:${pad(seconds)}:${pad(totalFrames % FPS)}`;
    }
    frameId = window.requestAnimationFrame(tick);
  };

  const start = () => { if (frameId === null) frameId = window.requestAnimationFrame(tick); };
  const stop = () => {
    if (frameId !== null) window.cancelAnimationFrame(frameId);
    frameId = null;
  };

  // Only run (and only animate the hero) while it's on screen.
  if ("IntersectionObserver" in window && hero) {
    new IntersectionObserver(([entry]) => {
      hero.classList.toggle("is-paused", !entry.isIntersecting);
      if (entry.isIntersecting) start(); else stop();
    }).observe(hero);
  } else {
    start();
  }
}

/* --------------------------------------------------------------------------
   Work styles & style gallery
   --------------------------------------------------------------------------
   Each .project-card[data-style] is one editing style. Its videos are listed
   in <script type="application/json" id="work-styles"> in index.html.
   Clicking a card opens a gallery: a player on top, every video of that style
   as thumbnails below.
   -------------------------------------------------------------------------- */
function initStyleGallery() {
  const dataEl = document.getElementById("work-styles");
  const modal = document.getElementById("video-modal");
  if (!dataEl || !modal) return;

  let styles = {};
  try {
    styles = JSON.parse(dataEl.textContent);
  } catch (error) {
    console.error("work-styles JSON is not valid:", error);
    return;
  }

  const frame = modal.querySelector(".video-frame");
  const title = modal.querySelector(".video-modal-title");
  const meta = modal.querySelector("[data-gallery-meta]");
  const now = modal.querySelector("[data-gallery-now]");
  const thumbs = modal.querySelector("[data-gallery-thumbs]");
  const closeBtn = modal.querySelector(".video-modal-close");
  const supportsDialog = typeof modal.showModal === "function";
  const pad = (n) => String(n).padStart(2, "0");

  const videosOf = (key) =>
    ((styles[key] && styles[key].videos) || []).filter((v) => v && v.url && !String(v.url).startsWith("YOUR_"));

  // Cards: show how many videos each style holds, open the gallery on click.
  document.querySelectorAll(".project-card[data-style]").forEach((card) => {
    const key = card.dataset.style;
    const videos = videosOf(key);
    const count = videos.length;
    const button = card.querySelector("[data-open-style]");
    const label = card.querySelector("[data-style-label]");
    const badge = card.querySelector("[data-style-count]");
    const name = (styles[key] && styles[key].title) || "this style";

    if (!count) {
      // No videos yet: send people to the contact form instead.
      if (label) label.textContent = "Request samples";
      if (badge) badge.remove();
      if (button) button.addEventListener("click", () => document.getElementById("contact").scrollIntoView());
      return;
    }

    const word = count === 1 ? "video" : "videos";
    if (label) label.textContent = `View ${count} ${word}`;
    if (badge) badge.textContent = `${count} ${word}`;
    if (button) button.setAttribute("aria-label", `View ${count} ${word}: ${name}`);

    card.classList.add("is-clickable");
    card.addEventListener("click", (event) => {
      if (event.target.closest("a")) return;
      open(key);
    });
  });

  function open(key, index = 0) {
    const videos = videosOf(key);
    if (!videos.length) return;
    if (!supportsDialog) {
      window.open(videos[index].url, "_blank", "noopener");
      return;
    }

    title.textContent = styles[key].title || "Videos";
    meta.textContent = `Style · ${videos.length} ${videos.length === 1 ? "video" : "videos"}`;
    thumbs.replaceChildren(
      ...videos.map((video, i) => {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "gallery-thumb" + (isVertical(video) ? " gallery-thumb--vertical" : "");
        btn.dataset.index = String(i);
        btn.setAttribute("aria-label", `Play ${video.title || "video " + (i + 1)}`);

        const pic = document.createElement("span");
        pic.className = "gallery-thumb-pic";
        const src = video.poster || youtubeThumb(video.url);
        if (src) {
          const img = document.createElement("img");
          img.src = src;
          img.alt = "";
          img.loading = "lazy";
          img.decoding = "async";
          pic.append(img);
        }
        const num = document.createElement("span");
        num.className = "gallery-thumb-num";
        num.textContent = pad(i + 1);
        const text = document.createElement("span");
        text.className = "gallery-thumb-title";
        text.textContent = video.title || `Video ${i + 1}`;

        btn.append(pic, num, text);
        btn.addEventListener("click", () => play(videos, i));
        li.append(btn);
        return li;
      })
    );
    thumbs.hidden = videos.length < 2;
    play(videos, index);
    modal.showModal();
  }

  function play(videos, index) {
    const video = videos[index];
    const embed = getEmbed(video.url);
    modal.classList.toggle("gallery--vertical", isVertical(video));
    if (embed) {
      frame.replaceChildren(embed());
    } else {
      // Unknown host: offer a link instead of a broken player.
      const link = document.createElement("a");
      link.href = video.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.className = "gallery-external";
      link.textContent = "Open video in a new tab";
      frame.replaceChildren(link);
    }
    now.textContent = `${pad(index + 1)} / ${pad(videos.length)} · ${video.title || ""}`;
    thumbs.querySelectorAll(".gallery-thumb").forEach((btn) => {
      const active = Number(btn.dataset.index) === index;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-current", active ? "true" : "false");
    });
  }

  if (!supportsDialog) return;
  closeBtn.addEventListener("click", () => modal.close());
  modal.addEventListener("click", (event) => {
    if (event.target === modal) modal.close();
  });
  // Remove the player on close so playback stops.
  modal.addEventListener("close", () => frame.replaceChildren());
}

function isVertical(video) {
  return Boolean(video.vertical) || /youtube\.com\/shorts\//i.test(video.url);
}

function youtubeThumb(url) {
  const id = String(url).match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return id ? `https://i.ytimg.com/vi/${id[1]}/hqdefault.jpg` : "";
}

/* Returns a factory that builds the right player element, or null. */
function getEmbed(url) {
  const youtube = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (youtube) return () => makeIframe(`https://www.youtube-nocookie.com/embed/${youtube[1]}?rel=0&autoplay=1&playsinline=1`);

  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return () => makeIframe(`https://player.vimeo.com/video/${vimeo[1]}`);

  if (/\.(mp4|webm|mov)(\?.*)?$/i.test(url)) {
    return () => {
      const video = document.createElement("video");
      video.src = url;
      video.controls = true;
      video.playsInline = true;
      video.preload = "metadata";
      video.autoplay = true; // the visitor chose this video in the gallery
      return video;
    };
  }
  return null;
}

function makeIframe(src) {
  const iframe = document.createElement("iframe");
  iframe.src = src;
  iframe.title = "Project video player";
  iframe.loading = "lazy";
  iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  iframe.allowFullscreen = true;
  return iframe;
}

/* --------------------------------------------------------------------------
   Placeholder links (social profiles not yet provided)
   Any link whose href still starts with "YOUR_" is disabled so visitors
   never land on a broken URL. Replace the href in index.html to enable it.
   -------------------------------------------------------------------------- */
function initPlaceholderLinks() {
  document.querySelectorAll('a[href^="YOUR_"]').forEach((link) => {
    link.classList.add("is-placeholder");
    link.removeAttribute("href");
    link.removeAttribute("target");
    link.removeAttribute("rel");
    link.setAttribute("aria-disabled", "true");
    link.setAttribute("title", "Profile link coming soon");

    const note = document.createElement("span");
    note.className = "visually-hidden";
    note.textContent = " (profile link coming soon)";
    link.append(note);
  });
}

/* --------------------------------------------------------------------------
   Contact form
   -------------------------------------------------------------------------- */
function initContactForm() {
  const form = document.getElementById("contact-form");
  if (!form) return;

  const status = form.querySelector(".form-status");
  const submitBtn = form.querySelector('button[type="submit"]');
  const fields = {
    name: form.elements.name,
    email: form.elements.email,
    project_type: form.elements.project_type,
    details: form.elements.details,
  };
  let attempted = false;

  const messages = {
    name: "Please enter your name.",
    email: "Please enter a valid email address.",
    project_type: "Please choose a project type.",
    details: "Please share a few details about your project.",
  };

  const validateField = (key) => {
    const field = fields[key];
    const errorEl = document.getElementById(`${field.id}-error`);
    const value = field.value.trim();
    let valid = value.length > 0;
    if (key === "email") valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
    if (key === "details") valid = value.length >= 10;

    field.setAttribute("aria-invalid", String(!valid));
    if (errorEl) {
      errorEl.textContent = valid ? "" : messages[key];
      if (valid) field.removeAttribute("aria-describedby");
      else field.setAttribute("aria-describedby", errorEl.id);
    }
    return valid;
  };

  // Live re-validation only after the first submit attempt
  form.addEventListener("input", (event) => {
    if (!attempted) return;
    const key = Object.keys(fields).find((k) => fields[k] === event.target);
    if (key) validateField(key);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    attempted = true;

    const results = Object.keys(fields).map((key) => [key, validateField(key)]);
    const firstInvalid = results.find(([, ok]) => !ok);
    if (firstInvalid) {
      fields[firstInvalid[0]].focus();
      return;
    }

    const data = new FormData(form);

    if (FORM_ENDPOINT && WEB3FORMS_KEY && !WEB3FORMS_KEY.startsWith("PASTE_")) {
      await sendToEndpoint(data);
    } else {
      openEmailFallback(data);
    }
  });

  async function sendToEndpoint(data) {
    submitBtn.disabled = true;
    setStatus("", "<p>Sending your inquiry…</p>");
    // Web3Forms: access_key picks the inbox; the other fields become rows of the email.
    const payload = {
      access_key: WEB3FORMS_KEY,
      subject: `New project inquiry — ${data.get("project_type")}`,
      from_name: "Framo Studio website",
      name: data.get("name"),
      email: data.get("email"), // used as the reply-to address
      "Project type": data.get("project_type"),
      "Estimated budget": data.get("budget") || "Not specified",
      "Project details": data.get("details"),
      botcheck: Boolean(data.get("_honey")), // spam trap; real visitors leave it empty
    };

    // Never leave the visitor waiting forever if the service is slow.
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), SEND_TIMEOUT_MS);
    const slowNote = window.setTimeout(() => {
      setStatus("", "<p>Still sending… this can take a few seconds.</p>");
    }, 4000);

    try {
      const response = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const result = await response.json().catch(() => ({}));
      // Web3Forms reports failures as success: false with a message
      if (!response.ok || String(result.success) === "false") {
        throw new Error(result.message || `Request failed: ${response.status}`);
      }
      form.reset();
      attempted = false;
      setStatus("is-success", "<p><strong>Thank you — your inquiry has been sent.</strong> The team will get back to you by email as soon as possible.</p>");
    } catch (error) {
      // The service's reason shows in the browser console.
      console.warn("Contact form not delivered:", error.name === "AbortError" ? "timed out" : error.message);
      setStatus("is-error", `<p>Sorry, your inquiry couldn't be sent right now. Please email us at <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> or message us on <a href="${WHATSAPP_URL}" target="_blank" rel="noopener noreferrer">WhatsApp</a>.</p>`);
    } finally {
      window.clearTimeout(timer);
      window.clearTimeout(slowNote);
      submitBtn.disabled = false;
    }
  }

  // No backend configured: hand the inquiry to the visitor's email app.
  // Nothing is sent by this website.
  function openEmailFallback(data) {
    const subject = `Project Inquiry — ${data.get("project_type")}`;
    const body = [
      `Name: ${data.get("name")}`,
      `Email: ${data.get("email")}`,
      `Project type: ${data.get("project_type")}`,
      `Estimated budget: ${data.get("budget") || "Not specified"}`,
      "",
      "Project details:",
      data.get("details"),
    ].join("\n");

    const mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    setStatus("", `
      <p><strong>Your email app should now open with this inquiry pre-filled.</strong> It is only sent once you press send there — this website doesn't deliver messages on its own yet.</p>
      <p class="form-status-actions">
        <a class="btn btn--ghost btn--small" href="${mailto}">Open email again</a>
        <a class="btn btn--ghost btn--small" href="mailto:${CONTACT_EMAIL}">Email ${CONTACT_EMAIL}</a>
      </p>
    `);

    window.location.href = mailto;
  }

  function setStatus(state, html) {
    status.className = `form-status ${state}`.trim();
    status.innerHTML = html;
  }
}

/* --------------------------------------------------------------------------
   Footer year
   -------------------------------------------------------------------------- */
function setCurrentYear() {
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
}
