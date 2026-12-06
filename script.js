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
  [...track.children].forEach((card) => {
    const copy = card.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    track.appendChild(copy);
  });

  const speed = 26;
  let pausedUntil = 0;
  let last = performance.now();
  let drag = null;
  let blockClick = false;

  const marker = track.children[track.children.length / 2];
  const loopWidth = () => marker.offsetLeft;
  const wrap = () => {
    const width = loopWidth();
    if (width <= 0) return;
    if (reel.scrollLeft >= width) reel.scrollLeft -= width;
    else if (reel.scrollLeft < 0) reel.scrollLeft += width;
  };

  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!drag && now >= pausedUntil) {
      reel.scrollLeft += speed * dt;
      wrap();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  reel.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch" || event.button !== 0) return;
    drag = { x: event.clientX, left: reel.scrollLeft };
    blockClick = false;
    reel.classList.add("is-dragging");
    reel.setPointerCapture(event.pointerId);
  });

  reel.addEventListener("pointermove", (event) => {
    if (!drag) return;
    const dx = event.clientX - drag.x;
    if (Math.abs(dx) > 4) blockClick = true;
    reel.scrollLeft = drag.left - dx;
    wrap();
  });

  const endDrag = () => {
    if (!drag) return;
    drag = null;
    reel.classList.remove("is-dragging");
    pausedUntil = performance.now() + 1400;
  };
  reel.addEventListener("pointerup", endDrag);
  reel.addEventListener("pointercancel", endDrag);
  reel.addEventListener("click", (event) => {
    if (!blockClick) return;
    event.preventDefault();
    blockClick = false;
  }, true);

  reel.addEventListener("wheel", (event) => {
    event.preventDefault();
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    reel.scrollLeft += delta;
    wrap();
    pausedUntil = performance.now() + 1400;
  }, { passive: false });

  reel.addEventListener("touchstart", () => {
    pausedUntil = Number.POSITIVE_INFINITY;
  }, { passive: true });
  reel.addEventListener("touchend", () => {
    pausedUntil = performance.now() + 1400;
  }, { passive: true });

  reel.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    reel.scrollLeft += event.key === "ArrowRight" ? 220 : -220;
    wrap();
    pausedUntil = performance.now() + 1400;
  });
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
