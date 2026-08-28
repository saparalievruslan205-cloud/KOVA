import "@fontsource-variable/inter-tight";
import "./styles.css";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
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
}

function initMotion() {
  if (reducedMotion) {
    document.documentElement.classList.add("reduced-motion");
    return;
  }
  gsap.timeline({ defaults: { ease: "power3.out" } })
    .from(".hero h1", { yPercent: -18, opacity: 0, duration: .7 })
    .from([".hero-tagline", ".hero-notes", ".hero-copy", ".hero-card", ".preview-card", ".scroll-cue"], { y: 16, opacity: 0, stagger: .05, duration: .45 }, "-=.45");
  const desktop = matchMedia("(min-width: 768px)");
  if (desktop.matches) {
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
  } else {
    const mobileHeroElements = [".hero-media", ".hero-copy", ".hero-card", ".preview-card", ".hero-notes", ".scroll-cue"];
    let mobileHeroFrame;
    const updateMobileHero = () => {
      const progress = Math.min(1, Math.max(0, scrollY / (innerHeight * .62)));
      gsap.set(".hero-media", { scale: 1 + progress * .08, yPercent: progress * -3 });
      gsap.set(mobileHeroElements.slice(1), { y: progress * -18, opacity: 1 - progress });
    };
    const requestMobileHeroUpdate = () => {
      cancelAnimationFrame(mobileHeroFrame);
      mobileHeroFrame = requestAnimationFrame(updateMobileHero);
    };
    addEventListener("scroll", requestMobileHeroUpdate, { passive: true });
    addEventListener("resize", requestMobileHeroUpdate, { passive: true });
    updateMobileHero();
  }
  if (desktop.matches) {
    const revealTl = gsap.timeline({ scrollTrigger: { trigger: "#reveal", start: "top top", end: "bottom bottom", scrub: .8 } });
    revealTl.fromTo(".webgl-wrap", { xPercent: -50, yPercent: -50, scale: .5, rotation: -8 }, { xPercent: -50, yPercent: -50, scale: 1.08, rotation: 7, ease: "none" }, 0)
      .from(".reveal-left", { x: -70, opacity: 0 }, .08).from(".reveal-right", { x: 70, opacity: 0 }, .3)
      .from(".tech-label", { scaleX: 0, opacity: 0, stagger: .15, transformOrigin: "left" }, .45)
      .to(".orbit-a", { rotation: 90, ease: "none" }, 0).to(".orbit-b", { rotation: -70, ease: "none" }, 0);

    document.querySelectorAll(".feature-chapter").forEach((section, index) => {
      const media = section.querySelector(".feature-media");
      const copy = section.querySelector(".feature-copy");
      const extras = section.querySelectorAll(".feature-equation,.measure-line,.material-chips,.heat-rings");
      gsap.timeline({ scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: .9 } })
        .fromTo(media, { scale: 1.16, xPercent: 0 }, { scale: 1.01, xPercent: 0, ease: "none" }, 0)
        .from(copy, { opacity: 0, y: 55 }, .08).to(copy, { y: -22, ease: "none" }, .5)
        .from(extras, { opacity: 0, y: 20, stagger: .08 }, .3);
    });

    const rail = document.querySelector(".gallery-rail");
    const maxX = () => Math.max(0, rail.scrollWidth - innerWidth + innerWidth * .08);
    gsap.to(rail, { x: () => -maxX(), ease: "none", scrollTrigger: { trigger: "#gallery", start: "top top", end: "bottom bottom", scrub: .8, invalidateOnRefresh: true, onUpdate: ({ progress }) => {
      document.querySelector("#gallery-count").textContent = String(Math.min(7, Math.floor(progress * 7) + 1)).padStart(2, "0");
    }}});
    gsap.from(".gallery-stage header", { opacity: 0, y: 30, scrollTrigger: { trigger: "#gallery", start: "top 75%", end: "top 25%", scrub: .6 } });

    const quotes = [...document.querySelectorAll(".quotes blockquote")];
    const dots = [...document.querySelectorAll(".quote-dots i")];
    ScrollTrigger.create({ trigger: "#testimonials", start: "top top", end: "bottom bottom", onUpdate: ({ progress }) => {
      const active = Math.min(2, Math.floor(progress * 3));
      quotes.forEach((quote, i) => quote.classList.toggle("is-active", i === active));
      dots.forEach((dot, i) => dot.classList.toggle("is-active", i === active));
    }});
    gsap.to(".testimonials-stage>img", { rotation: 18, scale: 1.1, ease: "none", scrollTrigger: { trigger: "#testimonials", start: "top top", end: "bottom bottom", scrub: 1 } });
    gsap.from(".model-grid article", { y: 80, opacity: 0, stagger: .12, scrollTrigger: { trigger: ".model-grid", start: "top 80%" } });
    gsap.fromTo(".finale-mask", { clipPath: "circle(150% at 26% 61%)" }, { clipPath: "circle(0% at 26% 61%)", ease: "none", scrollTrigger: { trigger: "#studio", start: "top top", end: "bottom bottom", scrub: .8 } });
    gsap.from(".finale-copy>*", { opacity: 0, y: 35, stagger: .1, scrollTrigger: { trigger: "#studio", start: "top 35%", end: "bottom bottom", scrub: .7 } });
  } else {
    gsap.utils.toArray(".feature-copy,.gallery-card,.model-grid article").forEach((element) => {
      gsap.from(element, { opacity: 0, y: 22, duration: .55, scrollTrigger: { trigger: element, start: "top 88%", once: true } });
    });
  }
  document.fonts.ready.then(() => ScrollTrigger.refresh());
  addEventListener("load", () => ScrollTrigger.refresh(), { once: true });
}
