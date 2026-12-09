// ===== The title shrinks into the top bar =====
// Over the first stretch of scrolling each word of "Reach App for Climbers" shrinks in its own spot
// down to a small title, and the description rises with it to sit right under the title.
// Scrolling back up grows them back. The movement trails the scroll a little and eases in and out.
// (styles.css, "Project page")
const TITLE = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--size-title")); // size/title, from styles.css
const SMALL_TITLE = 24; // px: the small title's size, half again the menu's 16px, like in the reference
const STICK_END = 82; // px from the top where the description ends up, under the small title
const root = document.documentElement;
// Phones get a plain column (styles.css): no shrinking, sticking, cutting, sliding or fading there
const phone = matchMedia("(max-width: 700px)");
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (n) => Math.min(Math.max(n, 0), 1);

// The rest of the small text at the top isn't faded: it slides up and is cut off, as if going under
// the title (the tags, at the line the description sits on) or under the description (the course and collaboration)
const about = document.querySelector(".project__about");
const vanishing = document.querySelectorAll(".project__course, .project__collab, .project__tags, .project__visit");

// The research and graphic texts each stick a line under the text before them
const research = document.querySelector(".project__text--research");
function measureStacks() {
  const line = 16 * 1.15;
  const researchTop = STICK_END + about.offsetHeight + line;
  root.style.setProperty("--stick-research", `${researchTop}px`);
  root.style.setProperty("--stick-graphic", `${researchTop + (research?.offsetHeight ?? 0) + line}px`); // the Posters page has no texts below
}

// "Graphic Language & Direction": each letter, spaces included, gets its own span.
// On a phone the title and the subtitle take the spacing of the phone frame (data-phone) and stay put.
// ponytail: decided once on load, so turning a tablet across 700px keeps the first layout until a reload
const subtitle = document.querySelector(".project__subtitle");
if (phone.matches) document.querySelectorAll("[data-phone]").forEach((line) => { line.textContent = line.dataset.phone; });

// The top strip's opening (styles.css "Title intro"): every word rises into its spot. The title's words
// come one after another, 150ms apart like the home page's name; then the description, the course, the collaboration
// and the tags, each block at once, 150ms after the one before. Always split, so a page Chrome prepared can still
// play it once shown; it waits for the fonts, so the type doesn't swap mid-way.
// The title's words rise in windows, like the home page's; the texts' words cut themselves off instead
// (.intro__rise), since a window would push their lines apart
function splitWords(el, delay, windowed) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) texts.push(walker.currentNode);
  texts.forEach((text) => {
    text.replaceWith(...text.textContent.split(/(\s+)/).map((part) => {
      if (!part.trim()) return part;
      const word = document.createElement("span");
      word.textContent = part;
      word.style.setProperty("--d", `${delay()}ms`);
      if (!windowed) {
        word.className = "intro__rise";
        return word;
      }
      const mask = document.createElement("span");
      mask.className = "intro__word";
      mask.append(word);
      return mask;
    }));
  });
}
let beat = 0;
splitWords(document.querySelector(".project__title"), () => beat++ * 150, true);
// "Visit the site →" (Israel Museum Index) rises as one piece, so its hover line and its arrow's window stay whole
document.querySelectorAll(".project__about, .project__visit, .project__course, .project__collab, .project__tags").forEach((block) => {
  const at = beat++ * 150;
  if (block.matches(".project__visit")) {
    block.classList.add("intro__rise");
    block.style.setProperty("--d", `${at}ms`);
  } else splitWords(block, () => at);
});
document.fonts.ready.then(() => document.documentElement.classList.add("title-go"));
// The strip starts over at the moment the page is shown, however it got here: a link (with or without the page
// transition), a page Chrome prepared in the background while its link was pointed at (its animation could
// otherwise have run, unseen, before), or Back / Forward (the page comes back as it was left)
function replayStrip() {
  const root = document.documentElement;
  if (!root.classList.contains("title-intro")) return;
  root.classList.remove("title-intro");
  root.offsetHeight; // the browser takes in that it's gone, so putting it back starts it over
  root.classList.add("title-intro");
}
// The page's first picture rises in (styles.css) with the title, once the fonts are in. If it's a video it holds
// still until it's up (data-wait, which script.js respects), loading its first frame meanwhile, then plays
const risers = document.querySelectorAll("[data-rise]");
if (root.classList.contains("title-intro")) {
  risers.forEach((media) => {
    if (!media.matches("video")) return;
    media.dataset.wait = "";
    media.preload = "auto";
    media.addEventListener("transitionend", () => {
      delete media.dataset.wait;
      media.play().catch(() => {});
    }, { once: true });
  });
}
document.fonts.ready.then(() => risers.forEach((media) => media.classList.add("is-risen")));

addEventListener("pagereveal", replayStrip);
addEventListener("pageshow", (event) => event.persisted && replayStrip());
// HAVEN has no subtitle: then there are no letters to move
const subtitleLetters = phone.matches || !subtitle ? [] : [...subtitle.textContent].map((char) => {
  const letter = document.createElement("span");
  letter.textContent = char;
  return letter;
});
if (subtitleLetters.length) subtitle.replaceChildren(...subtitleLetters);
const visibleLetters = subtitleLetters.filter((letter) => letter.textContent.trim());

// Where each letter ends up: the same words with single spaces, closed up against the right edge.
// A hidden copy laid out like that tells how far each letter has to travel.
function measureSubtitle() {
  if (!visibleLetters.length) return;
  subtitleLetters.forEach((letter) => letter.style.setProperty("--go", 0));
  const packed = subtitle.cloneNode();
  packed.textContent = subtitle.textContent.trim().replace(/\s+/g, " ");
  packed.style.cssText = "visibility: hidden; left: auto; right: calc(15 * var(--x));";
  subtitle.after(packed);
  const range = document.createRange();
  let index = 0;
  [...packed.textContent].forEach((char, position) => {
    if (char === " ") return;
    range.setStart(packed.firstChild, position);
    range.setEnd(packed.firstChild, position + 1);
    const letter = visibleLetters[index++];
    letter.style.setProperty("--shift", `${range.getBoundingClientRect().left - letter.getBoundingClientRect().left}px`);
  });
  packed.remove();
}

let shown = 0; // the title's progress as drawn, trailing the scroll
let lastScroll = scrollY;
let goingUp = false;
let frame = null;

function update() {
  frame = null;
  const x = innerWidth / 1440; // 1px of the Figma frame
  const target = clamp(scrollY / (400 * x));
  shown += (target - shown) * 0.18;
  if (Math.abs(target - shown) < 0.001) shown = target;
  else frame = requestAnimationFrame(update);

  const progress = easeInOut(shown);
  const start = about.parentElement.offsetTop; // where the description sits in Figma (117px on Reach, 105 on Record Day)
  const stickTop = start + (STICK_END - start) * progress;
  root.style.setProperty("--title-scale", 1 + (SMALL_TITLE / (TITLE * x) - 1) * progress);
  root.style.setProperty("--stick-top", `${stickTop}px`);

  // Going down they're cut off at the line; coming back up they fade in instead, once they're
  // below the line again (the fade itself is a CSS transition on the site's ease)
  if (scrollY !== lastScroll) goingUp = scrollY < lastScroll; // frames without a scroll keep the last direction
  lastScroll = scrollY;
  vanishing.forEach((text) => {
    // Texts that start under the description are cut at its bottom, so the ones on the same line go together
    // (the museum's course and tags); "Visit the site", up beside the description, is cut under the title right away
    const underAbout = text.parentElement === about.parentElement || text.offsetTop >= about.parentElement.offsetTop + about.offsetHeight - 1;
    const line = underAbout ? about.getBoundingClientRect().bottom : stickTop;
    const cut = phone.matches ? 0 : line - text.getBoundingClientRect().top;
    if (goingUp) {
      text.style.clipPath = "";
      text.classList.toggle("is-faded", cut > 0);
    } else {
      text.classList.remove("is-faded");
      text.style.clipPath = cut > 0 ? `inset(${cut}px 0 0 0)` : "";
    }
  });

  // The subtitle's letters go one after another as it rises through the screen, the rightmost first
  if (!visibleLetters.length) return;
  const rise = clamp((innerHeight * 0.9 - subtitle.getBoundingClientRect().top) / (innerHeight * 0.6));
  visibleLetters.forEach((letter, index) => {
    const wait = (visibleLetters.length - 1 - index) / (visibleLetters.length - 1) * 0.5;
    letter.style.setProperty("--go", easeInOut(clamp((rise - wait) / 0.5)));
  });
}

function requestUpdate() {
  if (!frame) frame = requestAnimationFrame(update);
}

// Phones stop here: they only needed the phone frame's spacing above. Measuring and redrawing the page
// on every scroll is for effects a phone doesn't show (on phones nothing sticks or slides, styles.css)
if (!phone.matches) {
  root.style.setProperty("--stick-end", `${STICK_END}px`);
  document.fonts.ready.then(() => {
    measureSubtitle();
    measureStacks();
    update();
  });
  measureStacks();
  update();
  addEventListener("scroll", requestUpdate, { passive: true });
  addEventListener("resize", () => {
    measureSubtitle();
    measureStacks();
    requestUpdate();
  });
}
