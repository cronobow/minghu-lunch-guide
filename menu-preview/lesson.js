const lightbox = document.querySelector(".lightbox");
const frameImage = document.querySelector("#frame-image");
const frameClose = lightbox.querySelector(".lightbox-close");
const viewport = window.visualViewport;
const slideLinks = [...document.querySelectorAll(".open-frame")];
const slideCards = [...document.querySelectorAll(".slide")];
const slideSteps = [...document.querySelectorAll("[data-slide-step]")];
const slidePositions = [...document.querySelectorAll("[data-slide-position]")];
const sectionSteps = new Map([...document.querySelectorAll("[data-section-step]")]
  .map((link) => [Number(link.dataset.sectionStep), link.dataset.slideHref]));
const masthead = document.querySelector(".masthead");
const lessonBody = document.querySelector(".lesson-body");
let scrollRoom = 0;
let readerJump;
let openedFrame;

function updateSlideControls(index) {
  for (const button of slideSteps) {
    const direction = Number(button.dataset.slideStep);
    const target = index + direction;
    const outsideSection = target < 0 || target >= slideCards.length;
    button.disabled = outsideSection && !sectionSteps.has(direction);
  }

  const position = index < 0 ? "摘要" : `${index + 1} / ${slideCards.length}`;
  for (const output of slidePositions) {
    if (output.textContent !== position) output.textContent = position;
  }
}

function readerSlideIndex() {
  if (readerJump?.scrollY === window.scrollY) return readerJump.index;

  const readingLine = masthead.getBoundingClientRect().bottom + 36;
  const visible = slideCards.findLastIndex((card) => card.getBoundingClientRect().top <= readingLine);
  if (visible >= 0 && window.scrollY > 0 && Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight) {
    return slideCards.length - 1;
  }
  return visible;
}

function jumpToSlide(index) {
  const slide = slideCards[index];
  const topOffset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
  const target = window.scrollY + slide.getBoundingClientRect().top - topOffset;
  // A short final slide still needs room to reach the same reading line.
  const extra = Math.max(0, Math.ceil(target + window.innerHeight - document.documentElement.scrollHeight + scrollRoom));
  if (extra !== scrollRoom) {
    scrollRoom = extra;
    lessonBody.style.setProperty("--slide-scroll-room", `${scrollRoom}px`);
  }
  slide.scrollIntoView({ block: "start" });
  readerJump = { index, scrollY: window.scrollY };
  updateSlideControls(index);
}

function stepSlide(direction) {
  const next = readerSlideIndex() + direction;
  if (next < 0 || next >= slideCards.length) {
    const destination = sectionSteps.get(direction);
    if (destination) window.location.assign(destination);
    return;
  }

  jumpToSlide(next);
}

function positionFrameClose() {
  if (!lightbox.open || !viewport) return;

  // Pinch zoom changes the visible viewport without resizing the dialog.
  const right = Math.max(0, lightbox.clientWidth - viewport.offsetLeft - viewport.width);
  frameClose.style.setProperty("--viewport-top", `${viewport.offsetTop}px`);
  frameClose.style.setProperty("--viewport-right", `${right}px`);
  frameClose.style.setProperty("--viewport-inverse-scale", 1 / viewport.scale);
}

for (const link of slideLinks) {
  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    openedFrame = link;
    frameImage.alt = link.querySelector("img").alt;
    frameImage.src = link.href;
    lightbox.showModal();
    positionFrameClose();
  });
}

for (const button of slideSteps) {
  button.addEventListener("click", () => stepSlide(Number(button.dataset.slideStep)));
}

viewport?.addEventListener("resize", positionFrameClose);
viewport?.addEventListener("scroll", positionFrameClose);
lightbox.addEventListener("click", (event) => {
  if (event.target === frameImage && frameImage.naturalWidth) {
    // The element fills the dialog, but object-fit leaves space around the image.
    const box = frameImage.getBoundingClientRect();
    const scale = Math.min(box.width / frameImage.naturalWidth, box.height / frameImage.naturalHeight);
    const x = Math.abs(event.clientX - (box.left + box.width / 2));
    const y = Math.abs(event.clientY - (box.top + box.height / 2));
    if (x <= frameImage.naturalWidth * scale / 2 && y <= frameImage.naturalHeight * scale / 2) return;
  }
  lightbox.close();
});
lightbox.addEventListener("close", () => {
  updateReadingPosition();
  openedFrame.focus({ preventScroll: true });
});

const layout = document.querySelector(".lesson-layout");
const sidebar = document.querySelector("#lesson-sidebar");
const resizeHandle = document.querySelector(".sidebar-resize");
const sidebarToggle = document.querySelector("#sidebar-toggle");
const menuToggle = document.querySelector("#menu-toggle");
const mobile = matchMedia("(max-width: 55rem)");
const courses = [...sidebar.querySelectorAll(".course-toc")];
const sidebarStateKey = "lunch-training-sidebar-open";

function setSidebarOpen(open) {
  layout.classList.toggle("is-sidebar-collapsed", !open);
  sidebarToggle.setAttribute("aria-expanded", String(open));
  const action = open ? "收合課程目錄" : "展開課程目錄";
  sidebarToggle.setAttribute("aria-label", action);
  sidebarToggle.title = action;
}

function saveMenuChoice(key, open) {
  try {
    sessionStorage.setItem(key, String(open));
  } catch {
    // The native controls still work if tab storage is unavailable.
  }
}

function restoreMenuChoices() {
  try {
    const storedSidebar = sessionStorage.getItem(sidebarStateKey);
    if (storedSidebar !== null) setSidebarOpen(storedSidebar === "true");

    courses.forEach((course, index) => {
      const storedCourse = sessionStorage.getItem(`lunch-training-course-${index + 1}-open`);
      if (storedCourse !== null) course.open = storedCourse === "true";
    });
  } catch {
    // Keep the page defaults when tab storage is unavailable.
  }
}

sidebarToggle.addEventListener("click", () => {
  const open = layout.classList.contains("is-sidebar-collapsed");
  setSidebarOpen(open);
  saveMenuChoice(sidebarStateKey, open);
});

courses.forEach((course, index) => {
  course.querySelector("summary").addEventListener("click", () => {
    saveMenuChoice(`lunch-training-course-${index + 1}-open`, !course.open);
  });
});
restoreMenuChoices();

function setMenu(open) {
  layout.classList.toggle("is-menu-open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
}

menuToggle.addEventListener("click", () => setMenu(!layout.classList.contains("is-menu-open")));
mobile.addEventListener("change", () => setMenu(false));

document.addEventListener("click", (event) => {
  if (!sidebar.contains(event.target) && !menuToggle.contains(event.target)) setMenu(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && layout.classList.contains("is-menu-open")) {
    setMenu(false);
    menuToggle.focus();
  }
});

sidebar.addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");
  if (!link || !mobile.matches || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  const target = new URL(link.href);
  if (target.origin !== location.origin || target.pathname !== location.pathname || !target.hash) return;

  setMenu(false);
  const section = document.getElementById(decodeURIComponent(target.hash.slice(1)));
  if (section?.hasAttribute("tabindex")) section.focus({ preventScroll: true });
});

function updateReadingPosition() {
  if (!lightbox.open) updateSlideControls(readerSlideIndex());
}

window.addEventListener("scroll", updateReadingPosition, { passive: true });
window.addEventListener("resize", () => {
  if (!lightbox.open && readerJump?.scrollY === window.scrollY) jumpToSlide(readerJump.index);
  else updateReadingPosition();
});
function navigateToSlideFragment() {
  const index = slideCards.findIndex((card) => `#${card.id}` === location.hash);
  if (index >= 0) jumpToSlide(index);
  else updateReadingPosition();
}

window.addEventListener("pageshow", (event) => {
  if (event.persisted) {
    restoreMenuChoices();
    updateReadingPosition();
  } else navigateToSlideFragment();
});
window.addEventListener("hashchange", navigateToSlideFragment);
updateReadingPosition();

const arrowDirections = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 };
document.addEventListener("keydown", (event) => {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (!Object.hasOwn(arrowDirections, event.key)) return;
  if (event.target.closest?.("input, textarea, select, [contenteditable]")) return;
  if (lightbox.open || layout.classList.contains("is-menu-open")) return;

  event.preventDefault();
  stepSlide(arrowDirections[event.key]);
});

const minimumWidth = Number(resizeHandle.getAttribute("aria-valuemin"));
const maximumWidth = Number(resizeHandle.getAttribute("aria-valuemax"));

function setSidebarWidth(width) {
  const clampedWidth = Math.min(maximumWidth, Math.max(minimumWidth, Math.round(width)));
  layout.style.setProperty("--sidebar-width", `${clampedWidth}px`);
  resizeHandle.setAttribute("aria-valuenow", clampedWidth);
}

resizeHandle.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;

  resizeHandle.setPointerCapture(event.pointerId);
  layout.classList.add("is-resizing");
});

resizeHandle.addEventListener("pointermove", (event) => {
  if (resizeHandle.hasPointerCapture(event.pointerId)) {
    setSidebarWidth(event.clientX - layout.getBoundingClientRect().left - resizeHandle.offsetWidth / 2);
  }
});

resizeHandle.addEventListener("lostpointercapture", () => layout.classList.remove("is-resizing"));

resizeHandle.addEventListener("keydown", (event) => {
  const width = Number(resizeHandle.getAttribute("aria-valuenow"));
  const requestedWidths = {
    ArrowLeft: width - 16,
    ArrowRight: width + 16,
    Home: minimumWidth,
    End: maximumWidth,
  };

  if (!Object.hasOwn(requestedWidths, event.key)) return;

  event.preventDefault();
  setSidebarWidth(requestedWidths[event.key]);
});
