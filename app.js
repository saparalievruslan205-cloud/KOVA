import "@fontsource-variable/inter-tight";
import "./styles.css";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const loader = document.querySelector("#loader");
const loaderBar = document.querySelector("#loader-bar");
const loaderValue = document.querySelector("#loader-value");
const assetUrls = [
  "/assets/v2/hero-background-v2.webp", "/assets/v2/kova-master.webp", "/assets/v2/kova-reveal-v2.webp", "/assets/v2/lift.webp",
  "/assets/v2/grip.webp", "/assets/v2/thermal.webp", "/assets/v2/hand.webp",
  "/assets/v2/pear.webp", "/assets/v2/stage.webp", "/assets/v2/crown.webp",
  "/assets/v2/final.webp"
];

let loaded = 0;
const total = assetUrls.length + 1;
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

const assetLoad = Promise.all([...assetUrls.map(loadImage), loadModel()]);
const timeout = new Promise((resolve) => setTimeout(resolve, 7000));
Promise.race([assetLoad, timeout]).then(startExperience);

function startExperience() {
  initControls();
  initSpatialInteractions();
  initMaterialLab();
  initHeroThree();
  initMotion();
  requestAnimationFrame(() => {
    loader?.classList.add("is-done");
    document.body.classList.add("is-ready");
    setTimeout(() => loader?.setAttribute("aria-hidden", "true"), 1000);
  });
}

function initMaterialLab() {
  const note = document.querySelector(".material-note");
  document.querySelectorAll(".material-node").forEach((node) => node.addEventListener("click", () => { document.querySelectorAll(".material-node").forEach((item) => item.classList.remove("is-active")); node.classList.add("is-active"); if (note) note.textContent = node.dataset.material; }));
  document.querySelector("[data-calibrate]")?.addEventListener("click", () => { const readout=document.querySelector(".calibration-readout"); if (!readout) return; readout.textContent="TABLE STATUS / 98.4% STABLE — KOVA RECOMMENDS COFFEE"; gsap.fromTo(readout,{opacity:0,y:8},{opacity:1,y:0,duration:.5}); });
}

async function initHeroThree() {
  const canvas = document.querySelector("#hero-canvas");
  if (!canvas || reducedMotion || innerWidth < 768) return;
  try {
    const [THREE, { OBJLoader }] = await Promise.all([import("three"), import("three/examples/jsm/loaders/OBJLoader.js")]);
    const model = await new Promise((resolve, reject) => new OBJLoader().load("/assets/models/kova-base.obj", resolve, undefined, reject));
    const renderer = new THREE.WebGLRenderer({ canvas, alpha:true, antialias:true, powerPreference:"high-performance" });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, 1, .1, 100); camera.position.set(0,4.6,5.8);
    const group = new THREE.Group(), box = new THREE.Box3().setFromObject(model), size = new THREE.Vector3(), center = new THREE.Vector3(); box.getSize(size); box.getCenter(center); model.position.sub(center); model.scale.setScalar(3.3 / Math.max(size.x,size.z));
    model.traverse((child) => { if (child.isMesh) child.material = new THREE.MeshStandardMaterial({color:0x704326,roughness:.88}); }); group.add(model);
    const disk = new THREE.Mesh(new THREE.CylinderGeometry(1.12,1.12,.07,64),new THREE.MeshStandardMaterial({color:0xffefd8,roughness:.78})); disk.position.y=.28;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.28,.055,16,72),new THREE.MeshStandardMaterial({color:0xdc5000,metalness:.72,roughness:.3})); ring.rotation.x=Math.PI/2; ring.position.y=.34; group.add(disk,ring); scene.add(group);
    scene.add(new THREE.HemisphereLight(0xffe1ba,0x172017,2)); const key=new THREE.DirectionalLight(0xffbb76,3.4); key.position.set(-3,6,5); scene.add(key); const fill=new THREE.PointLight(0xff6a18,5,10); fill.position.set(4,2,1); scene.add(fill);
    const resize=()=>{const r=canvas.getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();}; resize(); addEventListener("resize",resize,{passive:true});
    document.documentElement.classList.add("hero-webgl-ready");
    const frame=()=>{const hero=document.querySelector(".hero-scene");const x=Number(hero?.style.getPropertyValue("--hero-x"))||0,y=Number(hero?.style.getPropertyValue("--hero-y"))||0;group.rotation.x+=(.08+y*.12-group.rotation.x)*.07;group.rotation.y+=(x*.24-group.rotation.y)*.07;renderer.render(scene,camera);requestAnimationFrame(frame);}; frame();
  } catch {}
}

function initSpatialInteractions() {
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (reducedMotion || !finePointer) return;
  const cursor = document.createElement("div");
  cursor.className = "pointer-cursor";
  cursor.innerHTML = "<span></span>";
  document.body.append(cursor);
  const cursorText = cursor.querySelector("span");
  const scenes = {
    hero: document.querySelector(".hero-scene"),
    reveal: document.querySelector(".webgl-wrap"),
    testimonials: document.querySelector(".testimonials-stage")
  };
  const interactiveScenes = [...document.querySelectorAll("[data-scene]")];
  const state = { x: innerWidth / 2, y: innerHeight / 2, sx: innerWidth / 2, sy: innerHeight / 2, nx: 0, ny: 0, scene: null, down: false, drag: null, dragX: 0, dragY: 0, startX: 0, startY: 0, galleryX: 0, galleryStart: 0 };
  const setScene = (scene, event) => {
    state.scene = scene;
    if (!scene || !event) { state.nx = 0; state.ny = 0; return; }
    const rect = scene.getBoundingClientRect();
    state.nx = gsap.utils.clamp(-1, 1, ((event.clientX - rect.left) / rect.width) * 2 - 1);
    state.ny = gsap.utils.clamp(-1, 1, ((event.clientY - rect.top) / rect.height) * 2 - 1);
  };
  const activateCard = (card) => {
    document.querySelectorAll(".gallery-card").forEach((item) => item.classList.toggle("is-active", item === card));
    document.querySelectorAll(".gallery-card").forEach((item) => item.classList.toggle("is-muted", item !== card));
  };
  document.addEventListener("pointermove", (event) => {
    state.x = event.clientX; state.y = event.clientY;
    const scene = event.target.closest?.("[data-scene]") || (event.target.closest?.(".webgl-wrap") ? scenes.reveal : null);
    setScene(scene, event);
    const card = event.target.closest?.(".gallery-card");
    if (card) activateCard(card);
    if (state.down && state.drag) {
      const dx = event.clientX - state.startX; const dy = event.clientY - state.startY;
      if (state.drag === "gallery") gsap.set(".gallery-drag", { x: state.galleryStart + dx });
      else { state.dragX = gsap.utils.clamp(-1, 1, dx / 120); state.dragY = gsap.utils.clamp(-1, 1, dy / 120); }
    }
  }, { passive: true });
  document.addEventListener("pointerover", (event) => {
    const interactive = event.target.closest?.("[data-cursor],.gallery-card");
    if (!interactive) return;
    cursor.classList.add("is-hover");
    const label = interactive.dataset.cursor || "explore";
    cursor.classList.toggle("is-drag", label === "drag" || label === "explore");
    cursorText.textContent = label.toUpperCase();
  }, { passive: true });
  document.addEventListener("pointerout", (event) => {
    if (!event.relatedTarget?.closest?.("[data-cursor],.gallery-card")) cursor.classList.remove("is-hover", "is-drag");
    if (!event.relatedTarget?.closest?.("[data-scene],.webgl-wrap")) setScene(null);
  }, { passive: true });
  document.addEventListener("pointerdown", (event) => {
    const gallery = event.target.closest?.(".gallery-rail");
    const draggable = event.target.closest?.(".hero-product,.reveal-product-shell");
    if (!gallery && !draggable) return;
    state.down = true; state.startX = event.clientX; state.startY = event.clientY;
    state.drag = gallery ? "gallery" : draggable.classList.contains("hero-product") ? "hero" : "reveal";
    state.galleryStart = Number(gsap.getProperty(".gallery-drag", "x")) || 0;
    event.target.setPointerCapture?.(event.pointerId); cursor.classList.add("is-down");
  });
  const release = () => {
    if (!state.down) return;
    state.down = false; cursor.classList.remove("is-down");
    if (state.drag === "gallery") {
      const max = Math.max(0, document.querySelector(".gallery-drag").scrollWidth - innerWidth + innerWidth * .08);
      gsap.to(".gallery-drag", { x: gsap.utils.clamp(-max, 0, Number(gsap.getProperty(".gallery-drag", "x")) || 0), duration: .7, ease: "power3.out" });
    } else { gsap.to(state, { dragX: 0, dragY: 0, duration: .75, ease: "elastic.out(1,.55)" }); }
    state.drag = null;
  };
  document.addEventListener("pointerup", release, { passive: true });
  document.addEventListener("pointercancel", release, { passive: true });
  document.addEventListener("keydown", (event) => {
    const card = document.activeElement?.closest?.(".gallery-card");
    if (!card || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    const cards = [...document.querySelectorAll(".gallery-card")];
    const next = cards[gsap.utils.clamp(0, cards.length - 1, cards.indexOf(card) + (event.key === "ArrowRight" ? 1 : -1))];
    next.focus(); activateCard(next); next.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  });
  const tick = () => {
    state.sx += (state.x - state.sx) * .16; state.sy += (state.y - state.sy) * .16;
    gsap.set(cursor, { x: state.sx, y: state.sy });
    cursor.classList.toggle("is-active", Boolean(state.scene));
    scenes.hero?.style.setProperty("--hero-x", String(state.scene === scenes.hero ? state.nx + state.dragX : 0));
    scenes.hero?.style.setProperty("--hero-y", String(state.scene === scenes.hero ? state.ny + state.dragY : 0));
    scenes.reveal?.style.setProperty("--reveal-x", String(state.scene === scenes.reveal ? state.nx + state.dragX : 0));
    scenes.reveal?.style.setProperty("--reveal-y", String(state.scene === scenes.reveal ? state.ny + state.dragY : 0));
    scenes.testimonials?.style.setProperty("--testimonial-x", String(state.scene === scenes.testimonials ? state.nx : 0));
    scenes.testimonials?.style.setProperty("--testimonial-y", String(state.scene === scenes.testimonials ? state.ny : 0));
    interactiveScenes.forEach((scene) => {
      const active = scene === state.scene;
      scene.style.setProperty("--pointer-x", String(active ? (state.nx + 1) * 50 : 50));
      scene.style.setProperty("--pointer-y", String(active ? (state.ny + 1) * 50 : 50));
      scene.classList.toggle("is-pointer-active", active);
    });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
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
  const destinations = { "#hero": 0, "#features": () => document.querySelector("#lift")?.offsetTop || 0, "#comparison": () => document.querySelector("#comparison")?.offsetTop || 0, "#studio": () => document.querySelector("#studio")?.offsetTop || 0 };
  document.querySelectorAll("a[href='#hero'],a[href='#features'],a[href='#comparison'],a[href='#studio']").forEach((link) => link.addEventListener("click", (event) => { event.preventDefault(); const value=destinations[link.getAttribute("href")]; scrollTo({top:typeof value === "function" ? value() : value,behavior:reducedMotion ? "auto" : "smooth"}); setTimeout(()=>ScrollTrigger.refresh(),550); }));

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
    .from(".hero h1", { yPercent: -40, opacity: 0, duration: 1 })
    .from([".hero-tagline", ".hero-copy", ".hero-card", ".preview-card", ".scroll-cue"], { y: 24, opacity: 0, stagger: .08, duration: .7 }, "-=.55");
  const desktop = matchMedia("(min-width: 768px)");
  const heroScroll = gsap.timeline({
    scrollTrigger: {
      trigger: ".hero",
      start: "top top",
      end: desktop.matches ? "+=175%" : "+=115%",
      pin: true,
      scrub: desktop.matches ? 1 : .7,
      anticipatePin: 1
    }
  });
  heroScroll
    .to(".hero-depth--back", { scale: desktop.matches ? 1.08 : 1.04, yPercent: desktop.matches ? -3 : -2, ease: "none" }, 0)
    .to(".hero-vignette", { opacity: .55, ease: "none" }, 0)
    .to(".hero h1", { xPercent: desktop.matches ? -54 : -26, yPercent: -24, opacity: .28, ease: "none" }, .06)
    .to(".hero-tagline", { y: -54, opacity: 0, ease: "none" }, .1)
    .to(".hero-copy", { xPercent: desktop.matches ? 52 : 24, y: -28, opacity: 0, ease: "none" }, .18)
    .to(".hero-card", { xPercent: -26, yPercent: 42, rotation: -3, opacity: 0, ease: "none" }, .22)
    .to(".preview-card", { xPercent: 42, yPercent: 58, opacity: 0, ease: "none" }, .24)
    .to(".scroll-cue", { y: 32, opacity: 0, ease: "none" }, .25)
    .fromTo(".hero-scroll-lens", { opacity: 0, scale: .18, rotation: -18 }, { opacity: 1, scale: desktop.matches ? 1.4 : 1.1, rotation: 24, ease: "none" }, .3)
    .to(".hero-scroll-lens", { scale: desktop.matches ? 2.2 : 1.75, rotation: 76, opacity: .82, ease: "none" }, .56)
    .to(".hero-scroll-wash", { clipPath: "circle(150% at 52% 57%)", ease: "none" }, .69);
  if (desktop.matches) {
    const revealTl = gsap.timeline({ scrollTrigger: { trigger: "#reveal", start: "top top", end: "bottom bottom", scrub: .8 } });
    revealTl.fromTo(".webgl-wrap", { scale: .5, rotation: -8 }, { scale: 1.08, rotation: 7, ease: "none" }, 0)
      .from(".reveal-left", { x: -70, opacity: 0 }, .08).from(".reveal-right", { x: 70, opacity: 0 }, .3)
      .from(".tech-label", { scaleX: 0, opacity: 0, stagger: .15, transformOrigin: "left" }, .45)
      .to(".orbit-a", { rotation: 90, ease: "none" }, 0).to(".orbit-b", { rotation: -70, ease: "none" }, 0);

    document.querySelectorAll(".feature-chapter").forEach((section, index) => {
      const media = section.querySelector(".feature-media");
      const copy = section.querySelector(".feature-copy");
      const extras = section.querySelectorAll(".feature-equation,.measure-line,.material-chips,.heat-rings");
      gsap.timeline({ scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: .9 } })
        .fromTo(media, { scale: 1.16, xPercent: index === 1 ? -4 : 4 }, { scale: 1.01, xPercent: index === 1 ? 4 : -3, ease: "none" }, 0)
        .from(copy, { opacity: 0, y: 55 }, .08).to(copy, { y: -22, ease: "none" }, .5)
        .from(extras, { opacity: 0, y: 20, stagger: .08 }, .3);
    });

    const rail = document.querySelector(".gallery-rail");
    const dragRail = document.querySelector(".gallery-drag");
    const maxX = () => Math.max(0, dragRail.scrollWidth - innerWidth + innerWidth * .08);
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
    gsap.to(".testimonial-product", { rotation: 8, ease: "none", scrollTrigger: { trigger: "#testimonials", start: "top top", end: "bottom bottom", scrub: 1 } });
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
