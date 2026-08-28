import "@fontsource-variable/inter-tight";
import "./styles.css";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const compactViewport = matchMedia("(max-width: 767px)").matches;
const loader = document.querySelector("#loader");
const loaderBar = document.querySelector("#loader-bar");
const loaderValue = document.querySelector("#loader-value");
const desktopAssetUrls = [
  "/assets/v2/hero.webp", "/assets/v2/kova-master.webp", "/assets/v2/kova-reveal-v2.webp", "/assets/v2/lift.webp",
  "/assets/v2/grip.webp", "/assets/v2/thermal.webp", "/assets/v2/hand.webp",
  "/assets/v2/pear.webp", "/assets/v2/stage.webp", "/assets/v2/crown.webp",
  "/assets/v2/final.webp"
];
const assetUrls = compactViewport
  ? ["/assets/v2/hero.webp", "/assets/v2/kova-reveal-v2.webp", "/assets/v2/lift.webp"]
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
    await fetch("/assets/models/kova-base.obj").then((response) => response.text());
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
    gsap.set(".quotes blockquote", { clearProps: "transform,opacity" });
    setActiveQuote(0);
  });

  motion.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
    document.documentElement.classList.remove("reduced-motion");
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
    gsap.timeline({ defaults: { ease: "power3.out" } })
      .from(".hero h1", { yPercent: -12, opacity: 0, duration: .55 })
      .from([".hero-tagline", ".hero-notes", ".hero-copy", ".hero-card", ".preview-card", ".scroll-cue"], { y: 14, opacity: 0, stagger: .04, duration: .36 }, "-=.32");

    gsap.timeline({ scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom top", scrub: .55, invalidateOnRefresh: true } })
      .to(".hero-media", { scale: 1.055, xPercent: -1.5, yPercent: -3, rotation: -1.2, ease: "none" }, 0)
      .to(".hero-vignette", { opacity: .52, ease: "none" }, 0)
      .to(".hero h1", { y: -10, rotation: -.8, ease: "none" }, 0);

    gsap.timeline({ scrollTrigger: { trigger: "#reveal", start: "top 82%", toggleActions: "play none none reverse" } })
      .fromTo(".webgl-wrap", { scale: .94, rotation: 4, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: .72, ease: "power3.out" })
      .from([".reveal-left", ".reveal-right"], { opacity: 0, y: 18, stagger: .12, duration: .42 }, "-=.42")
      .from(".tech-label", { opacity: 0, y: 10, stagger: .12, duration: .35 }, "-=.22");

    gsap.timeline({ scrollTrigger: { trigger: "#lift", start: "top 78%", toggleActions: "play none none reverse" } })
      .from(".lift .feature-copy", { opacity: 0, y: 22, duration: .5 })
      .fromTo(".lift .feature-media", { y: 14 }, { y: -7, duration: .72, ease: "power2.out" }, 0)
      .from([".lift .measure-line", ".lift .feature-equation"], { opacity: 0, scaleX: .35, transformOrigin: "left", stagger: .1, duration: .38 }, "-=.36");

    gsap.timeline({ scrollTrigger: { trigger: "#grip", start: "top 78%", toggleActions: "play none none reverse" } })
      .from(".grip .feature-copy", { opacity: 0, y: 22, duration: .5 })
      .from(".grip .material-chips span", { opacity: 0, y: 10, stagger: .15, duration: .34 }, "-=.2")
      .to(".grip .material-chips span", { backgroundColor: "rgba(220,80,0,.34)", borderColor: "rgba(255,237,215,.7)", stagger: .24, duration: .28 }, "-=.55");

    const thermalIndicator = document.querySelector(".thermal .feature-equation b");
    gsap.timeline({ scrollTrigger: { trigger: "#thermal", start: "top 78%", toggleActions: "play none none reverse" } })
      .from(".thermal .feature-copy", { opacity: 0, y: 22, duration: .5 })
      .fromTo(".thermal .heat-rings i", { scale: .28, opacity: 0 }, { scale: 1, opacity: .8, stagger: .13, duration: .65, ease: "power2.out" }, "-=.2")
      .from(".thermal .feature-equation", { opacity: 0, y: 10, duration: .35 }, "-=.35")
      .from(".thermal .feature-equation b", { textShadow: "0 0 0 transparent", color: "#ffedd7", duration: .3 }, "<")
      .call(() => { if (thermalIndicator) thermalIndicator.textContent = "0.32 W"; }, undefined, "-=.5")
      .to(".thermal .feature-equation b", { color: "#dc5000", duration: .28 }, "<")
      .call(() => { if (thermalIndicator) thermalIndicator.textContent = "0.00 W"; }, undefined, "+=.28");

    gsap.utils.toArray(".gallery-card").forEach((card) => {
      const image = card.querySelector("img");
      const caption = card.querySelector("figcaption");
      gsap.timeline({ scrollTrigger: { trigger: card, start: "top 88%", toggleActions: "play none none reverse" } })
        .from(card, { opacity: 0, y: 20, duration: .45 })
        .from(image, { scale: 1.06, duration: .65, ease: "power2.out" }, 0)
        .from(caption, { opacity: 0, y: 10, duration: .32 }, "-=.28");
    });
    gsap.from(".testimonials-stage > :not(.quotes):not(.quote-dots)", { opacity: 0, y: 16, stagger: .07, duration: .45, scrollTrigger: { trigger: "#testimonials", start: "top 82%", toggleActions: "play none none reverse" } });
    gsap.from(".model-grid article", { opacity: 0, y: 22, stagger: .1, duration: .42, scrollTrigger: { trigger: ".model-grid", start: "top 88%", toggleActions: "play none none reverse" } });
    gsap.from(".finale-copy > *", { opacity: 0, y: 18, stagger: .08, duration: .42, scrollTrigger: { trigger: "#studio", start: "top 78%", toggleActions: "play none none reverse" } });
  });
  document.fonts.ready.then(() => ScrollTrigger.refresh());
  addEventListener("load", () => ScrollTrigger.refresh(), { once: true });
}
