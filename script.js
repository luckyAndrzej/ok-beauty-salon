const nav = document.getElementById("nav");
const toggle = document.querySelector(".nav-toggle");
const menu = document.getElementById("menu");

if (toggle && menu) {
  toggle.addEventListener("click", () => {
    const open = menu.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "Zamknij" : "Menu";
  });

  menu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      menu.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.textContent = "Menu";
    });
  });
}

if (nav) {
  const onScroll = () => nav.classList.toggle("is-stuck", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

const today = new Date().getDay();
document.querySelectorAll(".hours tr").forEach((row) => {
  row.classList.toggle("is-today", Number(row.dataset.day) === today);
});

const year = document.getElementById("year");
if (year) year.textContent = String(new Date().getFullYear());

document.querySelectorAll("[data-dialog]").forEach((button) => {
  button.addEventListener("click", () => {
    document.getElementById(button.dataset.dialog).showModal();
  });
});

const reel = document.querySelector(".reel");
const track = reel && reel.querySelector(".reel-track");
if (reel && track) {
  const set = document.createElement("div");
  set.className = "reel-set";
  while (track.firstChild) set.appendChild(track.firstChild);
  const copy = set.cloneNode(true);
  copy.setAttribute("aria-hidden", "true");
  track.append(set, copy);

  const duration = 70000;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const loopWidth = () => set.getBoundingClientRect().width;
  const currentOffset = () => {
    const value = getComputedStyle(track).transform;
    if (!value || value === "none") return 0;
    return -new DOMMatrix(value).m41;
  };
  const playFrom = (pixels) => {
    const width = loopWidth();
    const progress = width > 1 ? ((pixels % width) + width) % width : 0;
    const delay = width > 1 ? -(progress / width) * (duration / 1000) : 0;
    track.style.animation = "none";
    track.style.transform = "";
    void track.offsetWidth;
    track.style.animation = `reel ${duration}ms linear ${delay}s infinite`;
  };

  let offset = 0;
  let last = performance.now();
  let pointer = null;
  let dragging = false;
  let blockClick = false;

  const paint = () => {
    const width = loopWidth();
    if (width > 1) offset = ((offset % width) + width) % width;
    track.style.animation = "none";
    track.style.transform = `translate3d(${-offset}px, 0, 0)`;
  };

  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!dragging) offset += 26 * dt;
    paint();
    requestAnimationFrame(tick);
  };

  if (reduce) requestAnimationFrame(tick);
  else playFrom(0);

  const resume = () => {
    dragging = false;
    reel.classList.remove("is-dragging");
    if (reduce) return;
    playFrom(offset);
  };

  reel.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    offset = currentOffset();
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, offset, axis: "" };
    blockClick = false;
  });

  reel.addEventListener("pointermove", (event) => {
    if (!pointer || event.pointerId !== pointer.id) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (!pointer.axis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        pointer = null;
        return;
      }
      pointer.axis = "x";
      dragging = true;
      reel.classList.add("is-dragging");
      try { reel.setPointerCapture(event.pointerId); } catch (error) { /* pointer already gone */ }
    }
    if (Math.abs(dx) > 4) blockClick = true;
    offset = pointer.offset - dx;
    paint();
  });

  const endDrag = (event) => {
    if (!pointer || event.pointerId !== pointer.id) return;
    pointer = null;
    if (!dragging) return;
    resume();
  };
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  reel.addEventListener("wheel", (event) => {
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (!delta) return;
    event.preventDefault();
    offset = currentOffset() + delta;
    paint();
    if (!reduce) playFrom(offset);
  }, { passive: false });
}

const posts = document.getElementById("posts");
const sheetUrl = posts && posts.dataset.sheet;
if (posts && sheetUrl) {
  fetch(sheetUrl)
    .then((response) => (response.ok ? response.text() : Promise.reject()))
    .then((csv) => {
      const rows = csv.trim().split(/\r?\n/).slice(1).map((line) => {
        const cells = line.split(",").map((cell) => cell.trim().replace(/^"|"$/g, ""));
        return { href: cells[0], image: cells[1], alt: cells[2] || "Wpis na Instagramie" };
      }).filter((row) => row.href && row.image).slice(0, 3);
      if (!rows.length) return;
      posts.replaceChildren(...rows.map((row) => {
        const figure = document.createElement("figure");
        const link = document.createElement("a");
        link.href = row.href;
        link.target = "_blank";
        link.rel = "noopener";
        const image = document.createElement("img");
        image.src = row.image;
        image.alt = row.alt;
        link.appendChild(image);
        figure.appendChild(link);
        return figure;
      }));
    })
    .catch(() => {});
}
