/*
  Projects. Photos live in images/<folder>/ (2400px) with a smaller copy in
  images/<folder>/thumb/ for the thumbnails. List the file names in order.
  A project without photos shows grey placeholders, as in the Figma file.
*/
const PROJECTS = [
  {
    name: "Arya",
    folder: "arya",
    photos: ["arya_01.jpg", "arya_02.jpg", "arya_03.jpg", "arya_04.jpg", "arya_05.jpg", "arya_06.jpg", "arya_07.jpg"],
  },
  {
    name: "Eojin",
    folder: "eojin",
    photos: ["eojin_00.jpg", "eojin_01.jpg", "eojin_02.jpg", "eojin_03.jpg", "eojin_04.jpg", "eojin_05.jpg", "eojin_06.jpg"],
  },
  {
    name: "Jeonghoon",
    folder: "jeonghoon",
    photos: ["jeonghoon_01.jpg", "jeonghoon_02.jpg", "jeonghoon_03.jpg", "jeonghoon_04.jpg"],
  },
  {
    name: "Jinyoung",
    folder: "jinyoung",
    photos: ["jinyoung_01.jpg", "jinyoung_02.jpg", "jinyoung_03.jpg", "jinyoung_04.jpg", "jinyoung_05.jpg", "jinyoung_06.jpg", "jinyoung_07.jpg"],
  },
];

const PLACEHOLDER_COUNT = 5;
const LINE = 18; // keep in sync with --line in style.css
const ROW_STEP = LINE + 3; // line height + list gap
const WORK_GAP = 18; // Work -> first name, keep in sync with --info-top
// top of name i inside the open list, measured from the Work label's top
const nameTop = (i) => LINE + WORK_GAP + i * ROW_STEP;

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
    return Array.from({ length: PLACEHOLDER_COUNT }, () => null);
  }
  return project.photos.map((file) => ({
    full: `images/${project.folder}/${file}`,
    thumb: `images/${project.folder}/thumb/${file}`,
  }));
}

function imageEl(src, alt) {
  const img = document.createElement("img");
  img.src = src;
  img.alt = alt;
  img.decoding = "async";
  return img;
}

/* ---------- Work list ---------- */

const itemButtons = PROJECTS.map((project, index) => {
  const li = document.createElement("li");
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = project.name;
  button.addEventListener("mouseenter", () => {
    state.hovered = index;
    render();
  });
  button.addEventListener("focus", () => {
    state.hovered = index;
    render();
  });
  button.addEventListener("click", () => selectProject(index));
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

function selectProject(index) {
  state.selected = index;
  state.open = false;
  state.hovered = null;
  state.info = false;
  render();
}

const mobile = window.matchMedia("(max-width: 600px)");

/* The list opens on click (desktop and mobile) and closes on a second
   click, a click elsewhere, Escape, or choosing a name. */
function toggleWork() {
  state.open ? closeWork() : openWork();
}

workLabel.addEventListener("click", toggleWork);
workCurrent.addEventListener("click", toggleWork);

document.addEventListener("click", (event) => {
  if (state.open && !work.contains(event.target)) closeWork();
});

work.addEventListener("focusout", (event) => {
  if (state.open && event.relatedTarget && !work.contains(event.relatedTarget)) closeWork();
});

/* ---------- Mobile: scrolling steps through the projects ---------- */

const SCROLL_STEP = 40; // px of swipe or wheel per project
let scrollAcc = 0;
let touchY = null;

function canScrollProjects() {
  return mobile.matches && state.photo === null && !state.info &&
    (state.open || state.selected !== null);
}

function scrollProjects(delta) {
  scrollAcc += delta;
  while (Math.abs(scrollAcc) >= SCROLL_STEP) {
    const dir = Math.sign(scrollAcc);
    scrollAcc -= dir * SCROLL_STEP;
    const current = state.selected === null ? -1 : state.selected;
    const next = Math.min(PROJECTS.length - 1, Math.max(0, current + dir));
    if (next !== state.selected) {
      state.selected = next;
      state.open = true;
      state.hovered = null;
      render();
    }
  }
}

const TAP_SLOP = 10; // finger movement below this is still a tap
let touchStartY = null;
let swiping = false;

document.addEventListener("touchstart", (event) => {
  touchStartY = event.touches[0].clientY;
  touchY = touchStartY;
  swiping = false;
  scrollAcc = 0;
}, { passive: true });

document.addEventListener("touchmove", (event) => {
  if (touchStartY === null || !canScrollProjects()) return;
  const y = event.touches[0].clientY;
  if (!swiping && Math.abs(y - touchStartY) < TAP_SLOP) return; // still a tap
  swiping = true;
  event.preventDefault();
  scrollProjects(touchY - y);
  touchY = y;
}, { passive: false });

document.addEventListener("touchend", () => {
  touchStartY = null;
  touchY = null;
});

document.addEventListener("wheel", (event) => {
  if (!canScrollProjects()) return;
  event.preventDefault();
  scrollProjects(event.deltaY);
}, { passive: false });

/* ---------- Info ---------- */

infoLabel.addEventListener("click", () => {
  state.info = !state.info;
  if (state.info) {
    state.selected = null;
    state.open = false;
  }
  render();
});

/* ---------- Thumbnails ---------- */

function renderThumbs(index, interactive) {
  thumbs.replaceChildren();
  const photos = photosOf(index);
  thumbs.style.setProperty("--count", photos.length);
  photos.forEach((photo, i) => {
    const el = document.createElement(interactive ? "button" : "div");
    el.className = "thumb";
    if (interactive) {
      el.type = "button";
      el.setAttribute("aria-label", `${PROJECTS[index].name} ${i + 1}`);
      el.addEventListener("click", () => openViewer(i));
    }
    if (photo) el.appendChild(imageEl(photo.thumb, ""));
    thumbs.appendChild(el);
  });
}

/* ---------- Viewer ---------- */

function openViewer(i) {
  state.photo = i;
  render();
  viewerBack.focus();
}

function closeViewer() {
  state.photo = null;
  render();
}

function step(delta) {
  const total = photosOf(state.selected).length;
  state.photo = (state.photo + delta + total) % total;
  render();
}

viewerPhoto.addEventListener("click", () => step(1));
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

function render() {
  const { open, hovered, selected } = state;

  // Work
  work.classList.toggle("is-open", open);
  work.classList.toggle("is-selected", selected !== null);
  work.classList.toggle("is-focusing", open && (hovered !== null || selected !== null));
  workLabel.setAttribute("aria-expanded", String(open));
  workCurrent.textContent = selected !== null ? PROJECTS[selected].name : "";

  const active = hovered !== null ? hovered : selected;
  itemButtons.forEach((button, i) => {
    button.classList.toggle("is-active", i === active);
    button.classList.toggle("is-underlined", i === selected);
  });

  // With a project selected the list opens upwards so that the project
  // name stays on the menu row.
  workList.style.top =
    open && selected !== null ? `${-nameTop(selected)}px` : "0px";

  // Info
  info.classList.toggle("is-open", state.info);
  app.classList.toggle("info-open", state.info);
  infoLabel.setAttribute("aria-expanded", String(state.info));

  // Thumbnails: preview while hovering a name, fixed once a project is chosen
  const shown = open && hovered !== null ? hovered : selected;
  const isSelectedRow = selected !== null;
  thumbs.classList.toggle("is-visible", shown !== null);
  thumbs.classList.toggle("is-selected", isSelectedRow);
  if (open && hovered !== null && hovered !== selected) {
    // Follow the hovered name: its bottom edge + 8px
    const listTop = selected !== null ? -nameTop(selected) : 0;
    const nameBottom = listTop + nameTop(hovered) + LINE;
    thumbs.style.setProperty("--thumb-top", `calc(${nameBottom}px + var(--thumb-gap-preview))`);
  } else {
    thumbs.style.removeProperty("--thumb-top");
  }
  // Only the chosen project's thumbnails open the viewer; a hover preview
  // of another name is just a picture. The key must include that, or the
  // preview's non-clickable thumbnails stay after the name is chosen.
  const interactive = isSelectedRow && shown === selected;
  const key = `${shown}|${interactive}`;
  if (shown !== null && key !== lastThumbs) {
    renderThumbs(shown, interactive);
  }
  lastThumbs = shown !== null ? key : "";

  // Viewer
  const viewing = state.photo !== null && selected !== null;
  viewer.hidden = !viewing;
  app.classList.toggle("viewer-open", viewing);
  if (viewing) {
    const photos = photosOf(selected);
    const photo = photos[state.photo];
    viewerPhoto.replaceChildren();
    if (photo) {
      viewerPhoto.appendChild(imageEl(photo.full, `${PROJECTS[selected].name} ${state.photo + 1}`));
      // warm the cache for the next photo
      const next = photos[(state.photo + 1) % photos.length];
      if (next) new Image().src = next.full;
    }
    viewerCount.textContent = `${state.photo + 1}/${photos.length}`;
  }
}

render();
