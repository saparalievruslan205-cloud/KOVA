import "@fontsource-variable/inter-tight";
import "./styles.css";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const compactViewport = matchMedia("(max-width: 767px)").matches;
const loader = document.querySelector("#loader");
const loaderBar = document.querySelector("#loader-bar");
const loaderValue = document.querySelector("#loader-value");
const heroAssetUrl = new URL("./assets/v2/hero.webp", import.meta.url).href;
const revealAssetUrl = new URL("./assets/v2/kova-reveal-v2.webp", import.meta.url).href;
const liftAssetUrl = new URL("./assets/v2/lift.webp", import.meta.url).href;
const desktopAssetUrls = [
  heroAssetUrl,
  new URL("./assets/v2/kova-master.webp", import.meta.url).href,
  revealAssetUrl,
  liftAssetUrl,
  new URL("./assets/v2/grip.webp", import.meta.url).href,
  new URL("./assets/v2/thermal.webp", import.meta.url).href,
  new URL("./assets/v2/hand.webp", import.meta.url).href,
  new URL("./assets/v2/pear.webp", import.meta.url).href,
  new URL("./assets/v2/stage.webp", import.meta.url).href,
  new URL("./assets/v2/crown.webp", import.meta.url).href,
  new URL("./assets/v2/final.webp", import.meta.url).href
];
const assetUrls = compactViewport
  ? [heroAssetUrl, revealAssetUrl, liftAssetUrl]
  : desktopAssetUrls;

let loaded = 0;
const total = assetUrls.length + (compactViewport ? 0 : 1);
const updateProgress = () => {
  const value = Math.round((loaded / total) * 100);
  loaderBar.style.width = `${value}%`;
  loaderValue.textContent = String(value).padStart(2, "0");
};
const loadImage = (url) => new Promise((resolve) => {
  const image = new Image();
  image.onload = image.onerror = () => { loaded += 1; updateProgress(); resolve(); };
  image.src = url;
});
const loadModel = async () => {
  const finish = () => { loaded += 1; updateProgress(); };
  try {
    const modelUrl = new URL("./assets/models/kova-base.obj", import.meta.url).href;
    await fetch(modelUrl).then((response) => response.text());
  } catch {}
  finish();
};

const assetLoad = Promise.all([...assetUrls.map(loadImage), ...(compactViewport ? [] : [loadModel()])]);
const timeout = new Promise((resolve) => setTimeout(resolve, 7000));
Promise.race([assetLoad, timeout]).then(startExperience);

function startExperience() {
  initControls();
  initMotion();
  requestAnimationFrame(() => {
    loader?.classList.add("is-done");
    document.body.classList.add("is-ready");
    setTimeout(() => loader?.setAttribute("aria-hidden", "true"), 550);
  });
}

function initControls() {
  const toggle = document.querySelector(".menu-toggle");
  const menu = document.querySelector("#mobile-menu");
  const setMenu = (open) => {
    toggle?.setAttribute("aria-expanded", String(open));
    menu?.setAttribute("aria-hidden", String(!open));
    menu?.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
  };
  toggle?.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
  menu?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
  addEventListener("keydown", (event) => { if (event.key === "Escape") setMenu(false); });

  const dialog = document.querySelector("#design-dialog");
  const opener = document.querySelector("[data-dialog-open]");
  opener?.addEventListener("click", () => dialog?.showModal());
  dialog?.querySelector("[data-dialog-close]")?.addEventListener("click", () => dialog.close());
  dialog?.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
  document.querySelectorAll('.footer-grid a[href="#"]').forEach((link) => link.addEventListener("click", (event) => event.preventDefault()));
  document.querySelector("[data-hero-activate]")?.addEventListener("click", (event) => {
    event.preventDefault();
    scrollTo({ top: scrollY + innerHeight * .52, behavior: "smooth" });
  });

  const observed = [...document.querySelectorAll("main section[id]")];
  const nav = [...document.querySelectorAll(".desktop-nav a")];
  const observer = new IntersectionObserver((entries) => {
    const current = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!current) return;
    nav.forEach((link) => link.toggleAttribute("aria-current", link.getAttribute("href") === `#${current.target.id}`));
  }, { rootMargin: "-35% 0px -55%", threshold: [0, .25, .6] });
  observed.forEach((section) => observer.observe(section));

  const quotes = [...document.querySelectorAll(".quotes blockquote")];
  const quoteTabs = [...document.querySelectorAll(".quote-dots button")];
  const setActiveQuote = (index) => {
    quotes.forEach((quote, quoteIndex) => quote.classList.toggle("is-active", quoteIndex === index));
    quoteTabs.forEach((tab, tabIndex) => {
      const active = tabIndex === index;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });
  };
  setActiveQuote(0);
  quoteTabs.forEach((tab, index) => tab.addEventListener("click", () => setActiveQuote(index)));
  const quotePanel = document.querySelector(".quotes");
  let touchStartX = 0;
  quotePanel?.addEventListener("pointerdown", (event) => { touchStartX = event.clientX; });
  quotePanel?.addEventListener("pointerup", (event) => {
    const difference = event.clientX - touchStartX;
    if (Math.abs(difference) < 36) return;
    const activeIndex = Math.max(0, quotes.findIndex((quote) => quote.classList.contains("is-active")));
    setActiveQuote((activeIndex + (difference < 0 ? 1 : quotes.length - 1)) % quotes.length);
  });

  const models = [...document.querySelectorAll(".model-grid article")];
  const setActiveModel = (index) => {
    models.forEach((model, modelIndex) => {
      const active = modelIndex === index;
      model.classList.toggle("is-selected", active);
      model.setAttribute("aria-pressed", String(active));
    });
  };
  const initialModel = Math.max(0, models.findIndex((model) => model.classList.contains("featured")));
  setActiveModel(initialModel);
  models.forEach((model, index) => {
    model.setAttribute("role", "button");
    model.setAttribute("tabindex", "0");
    model.addEventListener("click", () => setActiveModel(index));
    model.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setActiveModel(index); }
    });
  });

  return { setActiveQuote };
}

function initMotion() {
  const motion = gsap.matchMedia();
  const quotes = [...document.querySelectorAll(".quotes blockquote")];
  const quoteTabs = [...document.querySelectorAll(".quote-dots button")];
  const setActiveQuote = (index) => {
    quotes.forEach((quote, quoteIndex) => quote.classList.toggle("is-active", quoteIndex === index));
    quoteTabs.forEach((tab, tabIndex) => {
      const active = tabIndex === index;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });
  };
  setActiveQuote(0);

  motion.add("(prefers-reduced-motion: reduce)", () => {
    document.documentElement.classList.add("reduced-motion");
    document.documentElement.dataset.motionMode = "reduced";
    gsap.set(".quotes blockquote", { clearProps: "transform,opacity" });
    setActiveQuote(0);
  });

  motion.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
    document.documentElement.classList.remove("reduced-motion");
    document.documentElement.dataset.motionMode = "desktop";
    gsap.timeline({ defaults: { ease: "power3.out" } })
      .from(".hero h1", { yPercent: -18, opacity: 0, duration: .7 })
      .from([".hero-tagline", ".hero-notes", ".hero-copy", ".hero-card", ".preview-card", ".scroll-cue"], { y: 16, opacity: 0, stagger: .05, duration: .45 }, "-=.45");

    const heroScroll = gsap.timeline({
      scrollTrigger: { trigger: ".hero", start: "top top", end: "+=125%", pin: true, scrub: 1, anticipatePin: 1 }
    });
    heroScroll
      .to(".hero-media", { scale: 1.34, yPercent: -8, ease: "none" }, 0)
      .to(".hero-vignette", { opacity: .55, ease: "none" }, 0)
      .to(".hero h1", { opacity: 0, ease: "none" }, .22)
      .to(".hero-tagline", { y: -54, opacity: 0, ease: "none" }, .1)
      .to(".hero-copy", { xPercent: 52, y: -28, opacity: 0, ease: "none" }, .18)
      .to(".hero-card", { xPercent: -26, yPercent: 42, rotation: -3, scale: .82, opacity: 0, ease: "none" }, .22)
      .to(".preview-card", { xPercent: 42, yPercent: 58, scale: .75, opacity: 0, ease: "none" }, .24)
      .to(".hero-notes", { opacity: 0, y: -18, ease: "none" }, .2)
      .to(".scroll-cue", { y: 32, opacity: 0, ease: "none" }, .25);

    const desktopHeroElements = [".hero-media", ".hero-vignette", ".hero-tagline", ".hero-notes", ".hero-copy", ".hero-card", ".preview-card", ".scroll-cue"];
    let restoreHeroTimer;
    const restoreHeroAtTop = () => {
      if (scrollY > 2) return;
      clearTimeout(restoreHeroTimer);
      restoreHeroTimer = setTimeout(() => {
        if (scrollY <= 2) gsap.set(desktopHeroElements, { clearProps: "transform,opacity" });
      }, 0);
    };
    addEventListener("scroll", restoreHeroAtTop, { passive: true });
    addEventListener("scrollend", restoreHeroAtTop, { passive: true });

    const revealTl = gsap.timeline({ scrollTrigger: { trigger: "#reveal", start: "top top", end: "bottom bottom", scrub: .8 } });
    revealTl.fromTo(".webgl-wrap", { xPercent: -50, yPercent: -50, scale: .5, rotation: -8 }, { xPercent: -50, yPercent: -50, scale: 1.08, rotation: 7, ease: "none" }, 0)
      .from(".reveal-left", { x: -70, opacity: 0 }, .08).from(".reveal-right", { x: 70, opacity: 0 }, .3)
      .from(".tech-label", { scaleX: 0, opacity: 0, stagger: .15, transformOrigin: "left" }, .45)
      .to(".orbit-a", { rotation: 90, ease: "none" }, 0).to(".orbit-b", { rotation: -70, ease: "none" }, 0);

    gsap.timeline({ scrollTrigger: { trigger: "#lift", start: "top top", end: "bottom bottom", scrub: .9 } })
      .fromTo(".lift .feature-media", { scale: 1.16 }, { scale: 1.01, ease: "none" }, 0)
      .from(".lift .feature-copy", { opacity: 0, y: 55 }, .08).to(".lift .feature-copy", { y: -22, ease: "none" }, .5)
      .from([".lift .feature-equation", ".lift .measure-line"], { opacity: 0, y: 20, stagger: .08 }, .3);
    gsap.timeline({ scrollTrigger: { trigger: "#grip", start: "top top", end: "bottom bottom", scrub: .9 } })
      .fromTo(".grip .feature-media", { scale: 1.16 }, { scale: 1.01, ease: "none" }, 0)
      .from(".grip .feature-copy", { opacity: 0, y: 55 }, .08).to(".grip .feature-copy", { y: -22, ease: "none" }, .5)
      .from(".grip .material-chips", { opacity: 0, y: 20 }, .3);
    gsap.timeline({ scrollTrigger: { trigger: "#thermal", start: "top top", end: "bottom bottom", scrub: .9 } })
      .fromTo(".thermal .feature-media", { scale: 1.16 }, { scale: 1.01, ease: "none" }, 0)
      .from(".thermal .feature-copy", { opacity: 0, y: 55 }, .08).to(".thermal .feature-copy", { y: -22, ease: "none" }, .5)
      .from([".thermal .heat-rings", ".thermal .feature-equation"], { opacity: 0, y: 20, stagger: .08 }, .3);

    const rail = document.querySelector(".gallery-rail");
    const maxX = () => Math.max(0, rail.scrollWidth - innerWidth + innerWidth * .08);
    gsap.to(rail, { x: () => -maxX(), ease: "none", scrollTrigger: { trigger: "#gallery", start: "top top", end: "bottom bottom", scrub: .8, invalidateOnRefresh: true, onUpdate: ({ progress }) => {
      document.querySelector("#gallery-count").textContent = String(Math.min(7, Math.floor(progress * 7) + 1)).padStart(2, "0");
    }}});
    gsap.from(".gallery-stage header", { opacity: 0, y: 30, scrollTrigger: { trigger: "#gallery", start: "top 75%", end: "top 25%", scrub: .6 } });

    ScrollTrigger.create({ trigger: "#testimonials", start: "top top", end: "bottom bottom", onUpdate: ({ progress }) => {
      const active = Math.min(2, Math.floor(progress * 3));
      setActiveQuote(active);
    }});
    gsap.to(".testimonials-stage>img", { rotation: 18, scale: 1.1, ease: "none", scrollTrigger: { trigger: "#testimonials", start: "top top", end: "bottom bottom", scrub: 1 } });
    gsap.from(".model-grid article", { y: 80, opacity: 0, stagger: .12, scrollTrigger: { trigger: ".model-grid", start: "top 80%" } });
    gsap.fromTo(".finale-mask", { clipPath: "circle(150% at 26% 61%)" }, { clipPath: "circle(0% at 26% 61%)", ease: "none", scrollTrigger: { trigger: "#studio", start: "top top", end: "bottom bottom", scrub: .8 } });
    gsap.from(".finale-copy>*", { opacity: 0, y: 35, stagger: .1, scrollTrigger: { trigger: "#studio", start: "top 35%", end: "bottom bottom", scrub: .7 } });
    return () => {
      removeEventListener("scroll", restoreHeroAtTop);
      removeEventListener("scrollend", restoreHeroAtTop);
    };
  });

  motion.add("(max-width: 767px) and (prefers-reduced-motion: no-preference)", () => {
    document.documentElement.classList.remove("reduced-motion");
    document.documentElement.dataset.motionMode = "mobile";
    const mobileScrub = (trigger, start = "top 88%", end = "top 48%") => ({
      trigger,
      start,
      end,
      scrub: true,
      invalidateOnRefresh: true
    });
    gsap.timeline({ defaults: { ease: "power3.out" } })
      .from(".hero h1", { yPercent: -12, opacity: 0, duration: .55 })
      .from([".hero-tagline", ".hero-notes", ".hero-copy", ".hero-card", ".preview-card", ".scroll-cue"], { y: 14, opacity: 0, stagger: .04, duration: .36 }, "-=.32");

    gsap.timeline({ scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom top", scrub: .55, invalidateOnRefresh: true } })
      .to(".hero-media", { scale: 1.055, xPercent: -1.5, yPercent: -3, rotation: -1.2, ease: "none" }, 0)
      .to(".hero-vignette", { opacity: .52, ease: "none" }, 0)
      .to(".hero h1", { y: -10, rotation: -.8, ease: "none" }, 0);

    gsap.fromTo(".webgl-wrap", { scale: .88, rotation: 7, opacity: .15 }, {
      scale: 1,
      rotation: 0,
      opacity: 1,
      ease: "none",
      scrollTrigger: mobileScrub(".webgl-wrap", "top 88%", "center 48%")
    });
    gsap.fromTo(".reveal-left", { opacity: 0, y: 28 }, { opacity: 1, y: 0, ease: "none", scrollTrigger: mobileScrub(".reveal-left", "top 88%", "top 62%") });
    gsap.fromTo(".reveal-right", { opacity: 0, y: 28 }, { opacity: 1, y: 0, ease: "none", scrollTrigger: mobileScrub(".reveal-right", "top 90%", "top 64%") });
    gsap.fromTo(".label-a", { opacity: 0, y: 14, scaleX: .3 }, { opacity: 1, y: 0, scaleX: 1, transformOrigin: "left", ease: "none", scrollTrigger: mobileScrub(".label-a", "top 90%", "top 68%") });
    gsap.fromTo(".label-b", { opacity: 0, y: 14, scaleX: .3 }, { opacity: 1, y: 0, scaleX: 1, transformOrigin: "left", ease: "none", scrollTrigger: mobileScrub(".label-b", "top 90%", "top 68%") });

    gsap.fromTo(".lift .feature-media", { y: 24 }, { y: -12, ease: "none", scrollTrigger: mobileScrub(".lift .feature-stage", "top 96%", "bottom 10%") });
    gsap.fromTo(".lift .feature-copy", { opacity: 0, y: 30 }, { opacity: 1, y: 0, ease: "none", scrollTrigger: mobileScrub(".lift .feature-copy", "top 88%", "top 50%") });
    gsap.fromTo(".lift .measure-line", { opacity: 0, scaleX: 0 }, { opacity: 1, scaleX: 1, transformOrigin: "left", ease: "none", scrollTrigger: mobileScrub(".lift .measure-line", "top 90%", "top 62%") });
    gsap.fromTo(".lift .feature-equation", { opacity: 0, y: 12 }, { opacity: 1, y: 0, ease: "none", scrollTrigger: mobileScrub(".lift .feature-equation", "top 92%", "top 68%") });

    gsap.fromTo(".grip .feature-copy", { opacity: 0, y: 30 }, { opacity: 1, y: 0, ease: "none", scrollTrigger: mobileScrub(".grip .feature-copy", "top 88%", "top 50%") });
    gsap.fromTo(".grip .material-chips span", { opacity: .18, y: 14, backgroundColor: "rgba(16,9,4,.5)" }, {
      opacity: 1,
      y: 0,
      backgroundColor: "rgba(220,80,0,.42)",
      borderColor: "rgba(255,237,215,.82)",
      stagger: .15,
      ease: "none",
      scrollTrigger: mobileScrub(".grip .material-chips", "top 92%", "top 68%")
    });

    const thermalIndicator = document.querySelector(".thermal .feature-equation b");
    gsap.fromTo(".thermal .feature-copy", { opacity: 0, y: 30 }, { opacity: 1, y: 0, ease: "none", scrollTrigger: mobileScrub(".thermal .feature-copy", "top 88%", "top 50%") });
    const thermalTl = gsap.timeline({
      scrollTrigger: mobileScrub(".thermal .heat-rings", "top 90%", "top 54%"),
      onUpdate() {
        if (thermalIndicator) thermalIndicator.textContent = `${(.32 * (1 - this.progress())).toFixed(2)} W`;
      }
    });
    thermalTl
      .fromTo(".thermal .heat-rings i", { scale: .2, opacity: 0 }, { scale: 1, opacity: .82, stagger: .12, ease: "none" }, 0);
    gsap.fromTo(".thermal .feature-equation", { opacity: 0, y: 12 }, { opacity: 1, y: 0, ease: "none", scrollTrigger: mobileScrub(".thermal .feature-equation", "top 92%", "top 68%") });
    gsap.to(".thermal .feature-equation b", { color: "#dc5000", ease: "none", scrollTrigger: mobileScrub(".thermal .feature-equation", "top 88%", "top 64%") });

    gsap.utils.toArray(".gallery-card").forEach((card) => {
      const image = card.querySelector("img");
      const caption = card.querySelector("figcaption");
      gsap.timeline({ scrollTrigger: mobileScrub(card, "top 88%", "top 46%") })
        .fromTo(card, { opacity: .08, y: 34 }, { opacity: 1, y: 0, ease: "none" }, 0)
        .fromTo(image, { scale: 1.09 }, { scale: 1, ease: "none" }, 0)
        .fromTo(caption, { opacity: 0, y: 14 }, { opacity: 1, y: 0, ease: "none" }, .35);
    });
    const testimonialHeading = [".testimonials-stage > .eyebrow", ".testimonials-stage > h2"];
    gsap.set(testimonialHeading, { opacity: 0, y: 24 });
    gsap.to(testimonialHeading, { opacity: 1, y: 0, stagger: .08, ease: "none", scrollTrigger: mobileScrub(".testimonials-stage > h2", "top 88%", "top 56%") });
    gsap.fromTo(".testimonials-stage > img", { opacity: .12, y: 24, rotation: -3 }, { opacity: 1, y: 0, rotation: 0, ease: "none", scrollTrigger: mobileScrub(".testimonials-stage > img", "top 88%", "center 56%") });
    gsap.fromTo(".testimonial-intro", { opacity: 0, y: 20 }, { opacity: 1, y: 0, ease: "none", scrollTrigger: mobileScrub(".testimonial-intro", "top 88%", "top 62%") });
    gsap.fromTo(".model-grid article", { opacity: .08, y: 32 }, { opacity: 1, y: 0, stagger: .1, ease: "none", scrollTrigger: mobileScrub(".model-grid", "top 88%", "top 46%") });
    gsap.set(".finale-copy > *", { opacity: 0, y: 28 });
    gsap.to(".finale-copy > *", { opacity: 1, y: 0, stagger: .08, ease: "none", scrollTrigger: mobileScrub(".finale-copy", "top 88%", "top 48%") });
  });
  let refreshFrame;
  const refreshMotion = () => {
    cancelAnimationFrame(refreshFrame);
    refreshFrame = requestAnimationFrame(() => ScrollTrigger.refresh());
  };
  let viewportWidth = innerWidth;
  const refreshOnWidthChange = () => {
    if (Math.abs(innerWidth - viewportWidth) < 2) return;
    viewportWidth = innerWidth;
    refreshMotion();
  };
  document.fonts.ready.then(refreshMotion);
  addEventListener("load", refreshMotion, { once: true });
  addEventListener("pageshow", refreshMotion);
  addEventListener("orientationchange", refreshMotion);
  window.visualViewport?.addEventListener("resize", refreshOnWidthChange, { passive: true });
  document.querySelectorAll("img[loading='lazy']").forEach((image) => {
    if (!image.complete) image.addEventListener("load", refreshMotion, { once: true });
  });
}
