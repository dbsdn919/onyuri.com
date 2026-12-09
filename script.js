/*
  Projects. Photos are WebP files named in order, without extension (n),
  with their width / height ratio (r) so thumbnails keep the original shape:
  images/<folder>/<name>-2400.webp and -1200.webp (viewer, picked by screen
  size) and images/<folder>/thumb/<name>.webp (480px thumbnails).
  A project without photos shows grey placeholders, as in the Figma file.
*/
const PROJECTS = [
  {
    name: "Arya",
    folder: "arya",
    photos: [
      { n: "arya_01", r: 1.25 },
      { n: "arya_02", r: 1.5 },
      { n: "arya_03", r: 1.5 },
      { n: "arya_04", r: 1.5 },
      { n: "arya_05", r: 1.25 },
      { n: "arya_06", r: 1.5 },
      { n: "arya_07", r: 1.5 },
    ],
  },
  {
    name: "Eojin",
    folder: "eojin",
    photos: [
      { n: "eojin_00", r: 1.5 },
      { n: "eojin_01", r: 0.75 },
      { n: "eojin_02", r: 1.5 },
      { n: "eojin_03", r: 1.5 },
      { n: "eojin_04", r: 0.8 },
      { n: "eojin_05", r: 1.5 },
      { n: "eojin_06", r: 1.5 },
    ],
  },
  {
    name: "Jeonghoon",
    folder: "jeonghoon",
    photos: [
      { n: "jeonghoon_01", r: 1.25 },
      { n: "jeonghoon_02", r: 1.25 },
      { n: "jeonghoon_03", r: 1.25 },
      { n: "jeonghoon_04", r: 1.25 },
    ],
  },
  {
    name: "Jinyoung",
    folder: "jinyoung",
    photos: [
      { n: "jinyoung_01", r: 1.5 },
      { n: "jinyoung_02", r: 1.25 },
      { n: "jinyoung_03", r: 1.5 },
      { n: "jinyoung_04", r: 1.25 },
      { n: "jinyoung_05", r: 0.8 },
      { n: "jinyoung_06", r: 1.25 },
      { n: "jinyoung_07", r: 1.6698 },
    ],
  },
];

const PLACEHOLDER_COUNT = 5;
// Line height comes from --line in style.css: 18px (16px text) on
// desktop, 16px (14px text) on mobile. DESK_LINE is the desktop value.
const DESK_LINE = 18;
let LINE = DESK_LINE;
const readLine = () => {
  LINE = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--line")) || DESK_LINE;
};
readLine();
const LIST_GAP = 3; // keep in sync with --list-gap
const WORK_GAP = 18; // Work -> first name, keep in sync with --info-top
// top of name i inside the open list, measured from the Work label's top
const nameTop = (i) => LINE + WORK_GAP + i * (LINE + LIST_GAP);
// the same on desktop, where the thumbnail row is placed
const deskNameTop = (i) => DESK_LINE + WORK_GAP + i * (DESK_LINE + LIST_GAP);

const app = document.getElementById("app");
const work = document.getElementById("work");
const workList = document.getElementById("work-list");
const workLabel = document.getElementById("work-label");
const workCurrent = document.getElementById("work-current");
const workItems = document.getElementById("work-items");
const info = document.getElementById("info");
const infoLabel = document.getElementById("info-label");
const thumbs = document.getElementById("thumbs");
const viewer = document.getElementById("viewer");
const viewerPhoto = document.getElementById("viewer-photo");
const viewerCount = document.getElementById("viewer-count");
const viewerBack = document.getElementById("viewer-back");

const state = {
  open: false,       // Work list open
  hovered: null,     // index of the name under the pointer
  selected: null,    // index of the chosen project
  info: false,       // Info open
  photo: null,       // index of the photo in the viewer
};

function photosOf(index) {
  const project = PROJECTS[index];
  if (project.photos.length === 0) {
    return Array.from({ length: PLACEHOLDER_COUNT }, () => ({ placeholder: true, r: 1.25 }));
  }
  return project.photos.map(({ n, r }) => ({
    r,
    full: `images/${project.folder}/${n}-2400.webp`,
    mid: `images/${project.folder}/${n}-1200.webp`,
    thumb: `images/${project.folder}/thumb/${n}.webp`,
  }));
}

const VIEWER_SIZES = "(max-width: 600px) 100vw, (max-width: 1512px) calc(58.07vw + 172px), 69vw";

function imageEl(src, alt, srcset) {
  const img = document.createElement("img");
  img.alt = alt;
  img.decoding = "async";
  if (srcset) {
    img.srcset = srcset;
    img.sizes = VIEWER_SIZES;
  }
  img.src = src;
  // fade in over the grey placeholder once decoded
  img.classList.add("is-loading");
  const done = () => img.classList.remove("is-loading");
  img.addEventListener("load", done, { once: true });
  img.addEventListener("error", done, { once: true });
  if (img.complete) done();
  return img;
}

const viewerSrcset = (photo) => `${photo.mid} 1200w, ${photo.full} 2400w`;

/* Fetch the small thumbnails of every project once the page is idle, so
   hovering a name shows its row straight away. */
function preloadThumbs() {
  PROJECTS.forEach((_, i) => photosOf(i).forEach((photo) => !photo.placeholder && (new Image().src = photo.thumb)));
}
(window.requestIdleCallback || ((fn) => setTimeout(fn, 800)))(preloadThumbs);

/* ---------- Work list ---------- */

const canHover = window.matchMedia("(hover: hover)");

const itemButtons = PROJECTS.map((project, index) => {
  const li = document.createElement("li");
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = project.name;
  button.style.setProperty("--i", index + 1);   // reveal order (Work label is 0)
  // Hover previews only where there is a real pointer that hovers; on
  // touch-only screens a tap must not leave a "hover" behind. Keyboard
  // focus still previews.
  button.addEventListener("mouseenter", () => {
    if (!canHover.matches) return;
    state.hovered = index;
    render();
  });
  button.addEventListener("focus", () => {
    if (!canHover.matches && !button.matches(":focus-visible")) return;
    state.hovered = index;
    render();
  });
  // keyboard "click" (Enter/Space) has no pointer: detail is 0
  button.addEventListener("click", (event) => selectProject(index, event.detail === 0));
  li.appendChild(button);
  workItems.appendChild(li);
  return button;
});

// Leaving the whole list (not a single name) clears the highlight, so
// moving between names never flickers.
workItems.addEventListener("mouseleave", () => {
  state.hovered = null;
  render();
});

function openWork() {
  state.open = true;
  state.info = false;
  render();
}

function closeWork() {
  state.open = false;
  state.hovered = null;
  render();
}

/* Choosing a name: the name glides from its place in the list onto the
   menu row, and the previewed thumbnails glide to their selected place
   (measure before, measure after, animate the difference). Work and the
   other names go only once that is done. */
const MORPH_MS = 550;
const EASE_GLIDE = "cubic-bezier(0.45, 0.05, 0.2, 1)";
const FLY_MS = 400; // thumbnail <-> viewer

function morph(el, from, duration = MORPH_MS) {
  const to = el.getBoundingClientRect();
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  if (reduceMotion.matches || (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5)) return;
  el.animate(
    [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }],
    { duration, easing: EASE_GLIDE }
  );
}

let focusCurrent = false; // keyboard choice: focus the name once it is on the row

function selectProject(index, byKeyboard = false) {
  focusCurrent = byKeyboard;
  const previewing = thumbs.classList.contains("is-visible") &&
    thumbs.dataset.index === String(index);
  const thumbsFrom = previewing ? thumbs.getBoundingClientRect() : null;

  state.selected = index;
  state.open = false;
  state.hovered = null;
  state.info = false;
  render();

  // the name itself glides in render(), while the list holds still
  if (thumbsFrom) morph(thumbs, thumbsFrom);
}

const mobile = window.matchMedia("(max-width: 600px)");
// crossing 600px changes the line height: re-place the list
mobile.addEventListener("change", () => {
  readLine();
  render();
});

/* From a chosen project back to the plain list: the thumbnails fade
   out first, then the list glides down until Work is on the row. */
const THUMBS_OUT_MS = 250;
const COLOR_MS = 400; // names going grey / back to black
let leaving = null; // thumbnails fading before the list moves
let returning = null; // timer: list gliding back to Work

function backToWork(then = () => {}) {
  const project = state.selected;
  const glideList = () => {
    leaving = null;
    if (!state.open || state.selected !== project) return; // something else happened
    const listFrom = workList.getBoundingClientRect();
    state.selected = null;
    state.hovered = null;
    quietClose = false; // now a plain Work list: it closes with motion
    // Work is underlined at once; every name (the old choice too) stays
    // grey until Work is back on the row, then they turn black.
    if (!reduceMotion.matches) {
      clearTimeout(returning);
      returning = setTimeout(() => {
        returning = null;
        // grey -> black on the same curve
        work.classList.add("is-settling");
        render();
        setTimeout(() => work.classList.remove("is-settling"), COLOR_MS);
        then();
      }, MORPH_MS);
    }
    render();
    thumbs.getAnimations().forEach((a) => a.cancel());
    morph(workList, listFrom);
    if (reduceMotion.matches) then();
  };

  if (leaving || reduceMotion.matches || !thumbs.classList.contains("is-visible")) {
    if (!leaving) glideList();
    return;
  }
  leaving = thumbs.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: THUMBS_OUT_MS,
    easing: EASE_GLIDE,
    fill: "forwards",
  });
  work.classList.add("is-returning"); // Work underlined, names grey, at once
  leaving.finished.then(glideList, () => { leaving = null; });
}

/* The list opens on click (desktop and mobile) and closes on a second
   click, a click elsewhere, Escape, or choosing a name. */
function toggleWork() {
  state.open ? closeWork() : openWork();
}

workLabel.addEventListener("click", () => {
  // With a project chosen, Work goes back to the plain list
  if (state.selected !== null && state.open) {
    backToWork();
    return;
  }
  toggleWork();
});
workCurrent.addEventListener("click", toggleWork);

document.addEventListener("click", (event) => {
  if (tidying) return; // Info is putting Work away itself
  if (state.open && !work.contains(event.target)) closeWork();
});

work.addEventListener("focusout", (event) => {
  if (state.open && event.relatedTarget && !work.contains(event.relatedTarget)) closeWork();
});

/* ---------- Mobile: scrolling through the projects ---------- */

/* The list follows the finger (or wheel) 1:1 like a picker; the project
   nearest the menu row is selected as it passes, and on release the list
   settles on it. Work itself is the stop above the first project. */
const TAP_SLOP = 10;       // finger movement below this is still a tap
const SNAP_MS = 320;
const EASE_SETTLE = "cubic-bezier(0.25, 0.8, 0.25, 1)";
const THUMB_SWAP_MS = 250;
let dragging = false;      // the list's place is set by the finger
let scrollPos = 0;         // how far the list is pulled up, in px
let wheelIdle = null;
let scrollIdle = null;     // after settling: hide the rest of the list
let revealing = null;
const HIDE_AFTER_MS = 400;  // pause after the list settles before the rest fades
const REVEAL_MS = 300;

// The rest of the list (faded away after scrolling) comes back with a fade
function revealList() {
  if (reduceMotion.matches) return;
  work.classList.add("is-revealing");
  clearTimeout(revealing);
  revealing = setTimeout(() => work.classList.remove("is-revealing"), REVEAL_MS);
}

function canScrollProjects() {
  return mobile.matches && state.photo === null && !state.info && !tidying &&
    (state.open || state.selected !== null);
}

const stopOf = (index) => (index === null ? 0 : nameTop(index));
const maxPos = () => nameTop(PROJECTS.length - 1);

function nearestStop(pos) {
  let best = null;
  for (let i = 0; i < PROJECTS.length; i++) {
    if (Math.abs(nameTop(i) - pos) < Math.abs(stopOf(best) - pos)) best = i;
  }
  return best;
}

// Start following: take the list from wherever it is now (even mid-glide)
function beginScroll() {
  clearTimeout(scrollIdle);
  if (dragging) return;
  if (!state.open) {
    // Work and the other names come back as soon as scrolling starts
    state.open = true;
    state.hovered = null;
    render();
    revealList();
  }
  dragging = true; // from here the finger places the list
  scrollPos = work.getBoundingClientRect().top - workList.getBoundingClientRect().top;
  workList.getAnimations().forEach((a) => a.cancel());
  workList.style.top = `${-scrollPos}px`;
}

function moveScroll(pos) {
  // past either end the list gives a little, then resists
  const max = maxPos();
  const over = pos < 0 ? pos : pos > max ? pos - max : 0;
  scrollPos = pos - over + over * 0.3;
  workList.style.top = `${-scrollPos}px`;

  const next = nearestStop(scrollPos);
  if (next !== state.selected) {
    state.selected = next;
    state.hovered = null;
    render();
    thumbs.getAnimations().forEach((a) => a !== thumbsFade && a.cancel()); // a fade-out may finish
    if (next !== null && !reduceMotion.matches) {
      thumbs.animate([{ opacity: 0 }, { opacity: 1 }], { duration: THUMB_SWAP_MS, easing: EASE_GLIDE });
    }
  }
}

// Let go: settle on the chosen stop (a flick carries a little further)
function endScroll(velocity = 0) {
  if (!dragging) return;
  const releasedAt = scrollPos;
  const target = nearestStop(Math.min(maxPos(), Math.max(0, scrollPos + velocity * 120)));
  moveScroll(stopOf(target));
  dragging = false;
  render();
  workList.getAnimations().forEach((a) => a.cancel());
  const dy = stopOf(target) - releasedAt; // start from where it was let go
  if (!reduceMotion.matches && Math.abs(dy) > 0.5) {
    workList.animate(
      [{ transform: `translateY(${dy}px)` }, { transform: "none" }],
      { duration: SNAP_MS, easing: EASE_SETTLE }
    );
  }
  // A pause on a project: Work and the other names fade away
  clearTimeout(scrollIdle);
  scrollIdle = setTimeout(() => {
    if (dragging || !state.open || state.selected === null || !mobile.matches) return;
    fadeNextClose = true;
    state.open = false;
    state.hovered = null;
    render();
  }, SNAP_MS + HIDE_AFTER_MS);
}

let touchStartY = null;
let touchY = null;
let touchT = 0;
let velocity = 0;
let swiping = false;

// Move/end listeners go on the touched element itself: thumbnails are
// rebuilt as the selection changes, and a removed element's touch events
// no longer bubble up to the document.
function onTouchMove(event) {
  if (touchStartY === null || !canScrollProjects()) return;
  const y = event.touches[0].clientY;
  if (!swiping && Math.abs(y - touchStartY) < TAP_SLOP) return; // still a tap
  event.preventDefault();
  if (!swiping) {
    swiping = true;
    beginScroll();
  }
  const dt = Math.max(1, event.timeStamp - touchT);
  velocity = 0.8 * ((touchY - y) / dt) + 0.2 * velocity; // px per ms, smoothed
  moveScroll(scrollPos + (touchY - y));
  touchY = y;
  touchT = event.timeStamp;
}

function onTouchEnd(event) {
  const target = event.currentTarget;
  target.removeEventListener("touchmove", onTouchMove);
  target.removeEventListener("touchend", onTouchEnd);
  target.removeEventListener("touchcancel", onTouchEnd);
  if (swiping) endScroll(velocity);
  touchStartY = null;
  touchY = null;
  swiping = false;
}

document.addEventListener("touchstart", (event) => {
  touchStartY = event.touches[0].clientY;
  touchY = touchStartY;
  touchT = event.timeStamp;
  velocity = 0;
  swiping = false;
  const target = event.target;
  target.addEventListener("touchmove", onTouchMove, { passive: false });
  target.addEventListener("touchend", onTouchEnd);
  target.addEventListener("touchcancel", onTouchEnd);
}, { passive: true });

document.addEventListener("wheel", (event) => {
  if (!canScrollProjects()) return;
  event.preventDefault();
  beginScroll();
  moveScroll(scrollPos + event.deltaY * 0.5);
  clearTimeout(wheelIdle);
  wheelIdle = setTimeout(() => endScroll(0), 140);
}, { passive: false });

/* ---------- Info ---------- */

let tidying = false;

function openInfo() {
  state.info = true;
  state.selected = null;
  state.open = false;
  render();
}

/* Mobile, with a project chosen (or the list open): the thumbnails (and
   an open list) fade away, the project name gives way to a grey Work,
   and then Info opens. */
const TIDY_MS = 250;

function tidyThenOpenInfo() {
  tidying = true;
  clearTimeout(scrollIdle);
  const fade = (els, from, to) =>
    els.map((el) => el.animate([{ opacity: from }, { opacity: to }], {
      duration: TIDY_MS, easing: EASE_GLIDE, fill: "forwards",
    }));
  const out = fade([thumbs, workList], 1, 0);
  // (also if a fade gets cancelled: Info must still open in the end)
  const next = (anims, fn) => anims[0].finished.then(fn, fn);
  next(out, () => {
    state.selected = null;
    state.open = false;
    state.hovered = null;
    work.classList.add("is-dimmed"); // Work comes back already grey
    render();
    out.forEach((a) => a.cancel());
    const back = fade([workList], 0, 1);
    next(back, () => {
      back.forEach((a) => a.cancel());
      tidying = false;
      if (state.photo === null) openInfo();
      work.classList.remove("is-dimmed");
    });
  });
}

infoLabel.addEventListener("click", () => {
  if (tidying) return;
  if (state.info) {
    state.info = false;
    render();
    return;
  }
  if (mobile.matches && !reduceMotion.matches && (state.selected !== null || state.open)) {
    tidyThenOpenInfo();
    return;
  }
  openInfo();
});

/* ---------- Thumbnails ---------- */

function renderThumbs(index, interactive) {
  // Same project, now clickable: keep the loaded pictures (no reload flash)
  const reuse = thumbs.dataset.index === String(index) ? [...thumbs.children] : [];
  thumbs.dataset.index = index;
  thumbs.replaceChildren();
  const photos = photosOf(index);
  // Sizes for the CSS that places the row (desktop) or column (mobile):
  // sums of width/height ratios, so each thumbnail keeps its own shape.
  const sum = (list, f) => list.reduce((s, p) => s + f(p), 0);
  const pre = photos.slice(0, 2);
  const props = {
    "--count": photos.length,
    "--pre-n": pre.length,
    "--pre": sum(pre, (p) => p.r),
    "--sum": sum(photos, (p) => p.r),
    "--pre-inv": sum(pre, (p) => 1 / p.r),
    "--sum-inv": sum(photos, (p) => 1 / p.r),
  };
  Object.entries(props).forEach(([k, v]) => thumbs.style.setProperty(k, v));
  photos.forEach((photo, i) => {
    const el = document.createElement(interactive ? "button" : "div");
    el.className = "thumb";
    if (interactive) {
      el.type = "button";
      el.setAttribute("aria-label", `${PROJECTS[index].name} ${i + 1}`);
      el.addEventListener("click", () => openViewer(i));
    }
    el.style.setProperty("--r", photo.r);
    const old = reuse[i] && reuse[i].querySelector("img");
    if (old) el.appendChild(old);
    else if (!photo.placeholder) el.appendChild(imageEl(photo.thumb, ""));
    thumbs.appendChild(el);
  });
}

/* The same thumbnail size for every project: each project's row (or
   mobile column) must fit, so the size is the smallest that fits them all. */
(function fitThumbs() {
  const fits = (sumKey, room) => PROJECTS.map((_, i) => {
    const photos = photosOf(i);
    const sum = photos.reduce((s, p) => s + (sumKey === "r" ? p.r : 1 / p.r), 0);
    return `calc((${room} - ${photos.length - 1} * var(--thumb-gap)) / ${sum})`;
  }).join(", ");
  // Desktop rows also stay 14px above the bottom on a short screen (a
  // phone on its side): they start this far below the screen's middle.
  const below = deskNameTop(PROJECTS.length - 1) + DESK_LINE + 8 - DESK_LINE / 2; // --thumb-top, --row-top
  thumbs.style.setProperty("--fit-h",
    `min(9.7146vw, calc(50 * var(--vh) - ${below + 14}px), ${fits("r", "100vw - 120px")})`);
  thumbs.style.setProperty("--fit-w", `min(28.9199vw, ${fits("inv", "100 * var(--vh) - 28px")})`);
})();

/* ---------- Viewer ---------- */

/* Thumbnail <-> viewer: a copy of the picture flies between the two
   places (same curve as the other glides, a little quicker). */
let flight = null;

function fly(src, from, to, done) {
  if (flight) flight.finish();
  const img = new Image();
  img.className = "flyer";
  img.decoding = "sync";
  img.alt = "";
  img.src = src;
  Object.assign(img.style, {
    left: `${to.left}px`,
    top: `${to.top}px`,
    width: `${to.width}px`,
    height: `${to.height}px`,
  });
  document.body.appendChild(img);
  const anim = img.animate(
    [
      {
        transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)
          scale(${from.width / to.width}, ${from.height / to.height})`,
      },
      { transform: "none" },
    ],
    { duration: FLY_MS, easing: EASE_GLIDE }
  );
  const end = () => {
    if (flight !== current) return;
    flight = null;
    img.remove();
    done();
  };
  const current = { finish: () => { anim.cancel(); end(); } };
  flight = current;
  anim.finished.then(end, () => {});
}

// Where the photo actually shows inside the viewer frame (object-fit: contain)
function viewerPhotoRect(i) {
  const frame = viewerPhoto.getBoundingClientRect();
  const r = photosOf(state.selected)[i].r;
  let w = frame.width;
  let h = w / r;
  if (h > frame.height) {
    h = frame.height;
    w = h * r;
  }
  return {
    left: frame.left + (frame.width - w) / 2,
    top: frame.top + (frame.height - h) / 2,
    width: w,
    height: h,
  };
}

// The page behind the viewer fades out while the picture flies in, and
// back in while it flies home (Web Animations, so the CSS intro on these
// elements is left alone).
function pageLayers() {
  return [document.getElementById("logo"), work, info, thumbs];
}

function fadeAll(els, from, to) {
  return els.map((el) =>
    el.animate([{ opacity: from }, { opacity: to }], {
      duration: FLY_MS,
      easing: EASE_GLIDE,
      fill: "forwards",
    })
  );
}

function openViewer(i) {
  const thumb = thumbs.children[i];
  const thumbImg = thumb && thumb.querySelector("img");
  const from = thumb && thumb.getBoundingClientRect();

  if (flight) flight.finish();
  state.photo = i;
  render();
  viewerBack.focus({ preventScroll: true });

  if (!thumbImg || reduceMotion.matches) return;
  app.classList.add("is-entering");      // page stays visible under a clear viewer
  viewer.classList.add("is-landing");
  thumb.style.visibility = "hidden";
  const fades = fadeAll(pageLayers(), 1, 0);
  fly(thumbImg.currentSrc || thumbImg.src, from, viewerPhotoRect(i), () => {
    app.classList.remove("is-entering");
    viewer.classList.remove("is-landing");
    thumb.style.visibility = "";
    fades.forEach((a) => a.cancel());
  });
}

function closeViewer() {
  viewerHint.classList.remove("is-shown");
  const i = state.photo;
  const shown = [...viewerPhoto.querySelectorAll("img")]
    .reverse()
    .find((img) => img.complete && img.naturalWidth > 0 && !img.classList.contains("is-loading"));
  const from = shown ? viewerPhotoRect(i) : null;

  if (flight) flight.finish();
  state.photo = null;
  render();

  const thumb = thumbs.children[i];
  // focus goes back to the thumbnail of the photo that was open
  const refocus = () => thumb && thumb.focus({ preventScroll: true });
  if (!shown || !thumb || reduceMotion.matches) {
    refocus();
    return;
  }
  // the viewer stays (clear, photo hidden) while 1/n and Back fade out
  viewer.classList.add("is-leaving");
  thumb.style.visibility = "hidden";
  const fades = [
    ...fadeAll(pageLayers(), 0, 1),
    ...fadeAll([viewerCount, viewerBack], 1, 0),
  ];
  fly(shown.currentSrc || shown.src, from, thumb.getBoundingClientRect(), () => {
    viewer.classList.remove("is-leaving");
    thumb.style.visibility = "";
    fades.forEach((a) => a.cancel());
    if (state.photo === null) refocus();
  });
}

function step(delta) {
  const total = photosOf(state.selected).length;
  state.photo = (state.photo + delta + total) % total;
  render();
}

// Left half goes back, right half goes forward; the cursor shows which.
const onLeftHalf = (event) => {
  const r = viewerPhoto.getBoundingClientRect();
  return event.clientX < r.left + r.width / 2;
};
// With a mouse the pointer itself is hidden over the photo and the word
// "Prev" / "Next" takes its place
const viewerHint = document.getElementById("viewer-hint");

function showHint(event) {
  const left = onLeftHalf(event);
  viewerPhoto.classList.toggle("is-left", left);
  if (!canHover.matches) return;
  // the word stays centred on the pointer; the arrow hangs outside it
  viewerHint.textContent = left ? "Prev" : "Next";
  viewerHint.classList.toggle("is-prev", left);
  viewerHint.classList.add("is-shown"); // shown first, so its width can be measured
  // the word stands in for the pointer: centred on it
  const x = event.clientX - viewerHint.offsetWidth / 2;
  viewerHint.style.transform = `translate(${x}px, ${event.clientY - 9}px)`;
}

viewerPhoto.addEventListener("mousemove", showHint);
viewerPhoto.addEventListener("mouseenter", showHint);
viewerPhoto.addEventListener("mouseleave", () => viewerHint.classList.remove("is-shown"));
viewerPhoto.addEventListener("click", (event) => {
  // keyboard "click" (Enter/Space) has no position: go forward
  step(event.detail > 0 && onLeftHalf(event) ? -1 : 1);
});
viewerBack.addEventListener("click", closeViewer);

document.addEventListener("keydown", (event) => {
  if (state.photo !== null) {
    if (event.key === "ArrowRight") step(1);
    if (event.key === "ArrowLeft") step(-1);
    if (event.key === "Escape") closeViewer();
  } else if (event.key === "Escape") {
    state.open = false;
    state.info = false;
    render();
  }
});

/* ---------- Render ---------- */

let lastThumbs = "";

/* Thumbnails that have to go fade out instead of vanishing. If something
   else is already fading them (going back to Work, opening Info), they
   just go. Showing them again cancels the fade. */
const THUMBS_FADE_MS = 250;
let thumbsFade = null;

function setThumbsVisible(visible) {
  if (visible) {
    if (thumbsFade) {
      thumbsFade.cancel();
      thumbsFade = null;
      thumbs.classList.remove("is-leaving");
    }
    thumbs.classList.add("is-visible");
    return;
  }
  if (!thumbs.classList.contains("is-visible") || thumbsFade) return;
  if (reduceMotion.matches || thumbs.getAnimations().length > 0) {
    thumbs.classList.remove("is-visible");
    return;
  }
  thumbs.classList.add("is-leaving");
  const fade = thumbs.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: THUMBS_FADE_MS,
    easing: EASE_GLIDE,
    fill: "forwards",
  });
  thumbsFade = fade;
  const done = () => {
    if (thumbsFade !== fade) return; // shown again meanwhile
    thumbsFade = null;
    thumbs.classList.remove("is-visible", "is-leaving");
    fade.cancel();
  };
  // cancelled by someone else (e.g. a mobile swipe): still end up hidden
  fade.finished.then(done, done);
}

// Desktop: thumbnails always sit where they appear under the last name
// (Jinyoung) of the open list, for previews and the chosen project alike.
// (Mobile places its column in CSS.)
thumbs.style.setProperty(
  "--thumb-top",
  `calc(${deskNameTop(PROJECTS.length - 1) + DESK_LINE}px + var(--thumb-gap-preview))`
);
let wasOpen = false;
let wasInfo = false;
let lastSelected = null;

/* Closing: the lines go back up (bottom line first) before the list is
   hidden. Until then the element keeps its open layout. */
const OUT_MS = 300;
const OUT_STAGGER = 30;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let workClosing = null; // timer while Work is closing
let infoClosing = null; // timer while Info is closing

function animateOut(el, lines, done, fadeOnly = false) {
  // no motion: the caller's render goes straight to the closed state
  if (reduceMotion.matches || lines.length === 0) return null;
  lines.forEach((line, k) => line.style.setProperty("--o", fadeOnly ? 0 : lines.length - 1 - k));
  el.classList.add("is-closing");
  el.classList.toggle("is-fading", fadeOnly);
  return setTimeout(done, OUT_MS + (fadeOnly ? 0 : OUT_STAGGER * (lines.length - 1)));
}

let glide = null; // the chosen name moving onto the row
let quietClose = false; // list opened from a project closes without motion
let fadeNextClose = false; // the next close fades (mobile, after scrolling)

function cancelWorkClose() {
  clearTimeout(workClosing);
  workClosing = null;
  if (glide) glide.cancel();
  glide = null;
  work.classList.remove("is-closing", "is-holding", "is-fading");
  [workLabel, ...itemButtons].forEach((line) => line.classList.remove("is-staying"));
}

function cancelInfoClose() {
  clearTimeout(infoClosing);
  infoClosing = null;
  info.classList.remove("is-closing");
}

function render() {
  const { open, hovered, selected } = state;

  // Work
  if (open && !wasOpen) {
    cancelWorkClose();
    // Opened from a chosen project: no motion, opening or closing
    work.classList.toggle("is-quiet", selected !== null);
    quietClose = selected !== null;
    // The name already on the row when the list opens stays put; only the
    // others are revealed. Fixed at opening so a later swipe doesn't replay it.
    itemButtons.forEach((button, i) => button.classList.toggle("is-anchor", i === selected));
  } else if (!open && wasOpen) {
    // Whatever sits on the menu row stays; everything else goes back up.
    const chosen = selected !== lastSelected;
    const quiet = quietClose;
    const finish = () => {
      cancelWorkClose();
      render();
    };
    itemButtons.forEach((button) => button.classList.remove("is-anchor"));
    if (chosen && selected !== null && !reduceMotion.matches) {
      // The whole list glides until the chosen name is on the row (its
      // thumbnails glide too, see selectProject); then Work and the other
      // names fade out where they are, all together.
      const button = itemButtons[selected];
      button.classList.add("is-staying");
      const dy = work.getBoundingClientRect().top - button.getBoundingClientRect().top;
      glide = workList.animate(
        [{ transform: "none" }, { transform: `translateY(${dy}px)` }],
        { duration: MORPH_MS, easing: EASE_GLIDE, fill: "forwards" }
      );
      work.classList.add("is-holding");
      const lines = [workLabel, ...itemButtons].filter((line) => line !== button);
      workClosing = setTimeout(() => {
        work.classList.remove("is-holding");
        const out = animateOut(work, lines, finish, true);
        if (out === null) finish();
        else workClosing = out;
      }, MORPH_MS);
    } else {
      const stay = chosen ? null : selected === null ? workLabel : itemButtons[selected];
      const lines = [workLabel, ...itemButtons].filter((line) => line !== stay);
      if (stay) stay.classList.add("is-staying");
      if (fadeNextClose) {
        // a pause after scrolling on mobile: the others just fade
        workClosing = animateOut(work, lines, finish, true);
      } else {
        workClosing = animateOut(work, quiet || chosen ? [] : lines, finish);
      }
      fadeNextClose = false;
    }
  }
  wasOpen = open;
  lastSelected = selected;

  const shownOpen = open || workClosing !== null;
  work.classList.toggle("is-open", shownOpen);
  work.classList.toggle("is-selected", selected !== null);
  work.classList.toggle("is-focusing", shownOpen && (hovered !== null || selected !== null));
  work.classList.toggle("is-returning", returning !== null || leaving !== null);
  workLabel.setAttribute("aria-expanded", String(open));
  workCurrent.textContent = selected !== null ? PROJECTS[selected].name : "";
  // the chosen name in the list keeps focus while it glides; once the list
  // has gone, focus moves to the same name on the row
  if (focusCurrent && workClosing === null && selected !== null && !open) {
    focusCurrent = false;
    workCurrent.focus({ preventScroll: true });
  }

  const active = hovered !== null ? hovered : selected;
  itemButtons.forEach((button, i) => {
    button.classList.toggle("is-active", i === active);
    button.classList.toggle("is-underlined", i === selected);
  });

  // With a project selected the list opens upwards so that the project
  // name stays on the menu row. While closing it keeps its place.
  if (workClosing === null && !dragging) {
    workList.style.top =
      open && selected !== null ? `${-nameTop(selected)}px` : "0px";
  }

  // Info
  if (state.info && !wasInfo) {
    cancelInfoClose();
  } else if (!state.info && wasInfo) {
    infoClosing = animateOut(info, [...info.querySelectorAll(".info-group > *")], () => {
      cancelInfoClose();
      render();
    });
  }
  wasInfo = state.info;
  info.classList.toggle("is-open", state.info || infoClosing !== null);
  app.classList.toggle("info-open", state.info);
  infoLabel.setAttribute("aria-expanded", String(state.info));

  // Thumbnails: preview while hovering a name, fixed once a project is chosen
  const shown = open && hovered !== null ? hovered : selected;
  const isSelectedRow = selected !== null;
  setThumbsVisible(shown !== null);
  thumbs.classList.toggle("is-selected", isSelectedRow);
  // Only the chosen project's thumbnails open the viewer; a hover preview
  // of another name is just a picture. The key must include that, or the
  // preview's non-clickable thumbnails stay after the name is chosen.
  const interactive = isSelectedRow && shown === selected;
  const key = `${shown}|${interactive}`;
  if (shown !== null && key !== lastThumbs) {
    renderThumbs(shown, interactive);
  }
  lastThumbs = shown !== null ? key : "";

  renderViewer();
}

let preloadedProject = null;

// Once a project is chosen, fetch its viewer photos (the size the browser
// would pick) so opening one is instant.
function preloadViewer(index) {
  if (index === null || index === preloadedProject) return;
  preloadedProject = index;
  photosOf(index).forEach((photo) => {
    if (photo.placeholder) return;
    const pre = new Image();
    pre.sizes = VIEWER_SIZES;
    pre.srcset = viewerSrcset(photo);
    pre.src = photo.mid;
  });
}

function renderViewer() {
  const { selected } = state;
  preloadViewer(selected);
  const viewing = state.photo !== null && selected !== null;
  viewer.hidden = !viewing;
  app.classList.toggle("viewer-open", viewing);
  if (viewing) {
    const photos = photosOf(selected);
    const photo = photos[state.photo];
    viewerPhoto.replaceChildren();
    if (!photo.placeholder) {
      // The thumbnail is already loaded: it shows at once, and the sharp
      // photo covers it as soon as it is ready (no grey frame, no wait).
      const base = document.createElement("img");
      base.className = "viewer-base";
      base.alt = "";
      base.src = photo.thumb;
      viewerPhoto.append(
        base,
        imageEl(photo.mid, `${PROJECTS[selected].name} ${state.photo + 1}`, viewerSrcset(photo))
      );
      // warm the cache for the next photo (same size the browser would pick)
      const next = photos[(state.photo + 1) % photos.length];
      if (!next.placeholder) {
        const pre = new Image();
        pre.sizes = VIEWER_SIZES;
        pre.srcset = viewerSrcset(next);
        pre.src = next.mid;
      }
    }
    viewerCount.textContent = `${state.photo + 1}/${photos.length}`;
  }
}

render();
