/*
 * The photo viewer. Every link with data-photo on the page opens in it, in the order of the page.
 *
 * A photo is picked up from the place where it lies on the page and put back there when the viewer
 * closes. On a touch screen it follows the finger: sideways to the next photo, down to put it back.
 */

/** What this script keeps in the browser history while a photo is open. */
type LightboxState = { lightbox?: number } | null;

const PICK_UP = { duration: 340, easing: "cubic-bezier(0.2, 0.75, 0.2, 1)" };
const PUT_BACK = { duration: 280, easing: "cubic-bezier(0.3, 0.1, 0.2, 1)" };

/** The space between two photos while one makes way for the other, in pixels. */
const GAP = 24;
/** How far a finger has to move before it counts as a swipe. */
const SLOP = 8;
/** Pixels per millisecond. A quick flick is enough, even over a short distance. */
const FLICK = 0.35;

function setUpLightbox(dialog: HTMLDialogElement) {
  const find = (selector: string) => dialog.querySelector<HTMLElement>(selector)!;
  const stage = find(".stage");
  const strip = find(".strip");
  const shade = find(".shade");
  const controls = [...dialog.children].filter(
    (element): element is HTMLElement => element !== stage && element !== shade
  );
  const isCalm = matchMedia("(prefers-reduced-motion: reduce)");
  const pageTitle = document.title;
  const pictures = new Map<HTMLAnchorElement, HTMLPictureElement>();
  let links: HTMLAnchorElement[] = [];
  let current = 0;
  /** The gap that the open photo has left on the page. */
  let emptied: HTMLElement | null = null;
  let isClosing = false;
  /** Skips to the end of a movement that is still going on, such as one photo making way for the next. */
  let settle = () => {};

  const wrap = (index: number) => (index + links.length) % links.length;
  const getOpenIndex = () => (history.state as LightboxState)?.lightbox;
  const getImage = (index: number) => getPicture(index).querySelector("img")!;

  /** Creating a picture also starts its download, which is how neighbours are preloaded. */
  function getPicture(index: number): HTMLPictureElement {
    const link = links[index];
    const existing = pictures.get(link);
    if (existing) return existing;

    const { avif = "", fallback = "", sizes = "", width, height } = link.dataset;
    const thumbnail = link.querySelector("img")!;

    const source = document.createElement("source");
    source.type = "image/avif";
    source.sizes = sizes;
    source.srcset = avif;

    const image = document.createElement("img");
    image.className = "protected-image";
    image.alt = thumbnail.alt;
    image.width = Number(width);
    image.height = Number(height);
    image.style.setProperty("--ratio", String(image.width / image.height));
    // The thumbnail is already loaded, so show it until the large version arrives.
    if (thumbnail.currentSrc) image.style.backgroundImage = `url("${thumbnail.currentSrc}")`;

    const picture = document.createElement("picture");
    picture.append(source, image);
    image.src = fallback;
    pictures.set(link, picture);
    return picture;
  }

  /** Fills the gap on the page again. */
  function returnToPage() {
    if (!emptied) return;
    emptied.style.visibility = "";
    // A loose print also gets its shadow back, and that should not appear all at once.
    if (emptied.matches(".print") && !isCalm.matches) {
      emptied.animate([{ boxShadow: "0 0 0 transparent" }, {}], { duration: 200 });
    }
    emptied = null;
  }

  function takeFromPage(link: HTMLAnchorElement) {
    returnToPage();
    emptied = link.closest<HTMLElement>(".loose .print") ?? link;
    emptied.style.visibility = "hidden";
  }

  function show(index: number) {
    current = index;
    const { title = "", caption = "", show: showPath = "" } = links[index].dataset;
    const image = getImage(index);
    rest();
    strip.replaceChildren(getPicture(index));
    rest();
    takeFromPage(links[index]);

    find(".title").textContent = title;
    // It leads to the page of the show, if there is one.
    const showLink = document.createElement("a");
    showLink.href = showPath;
    showLink.textContent = caption;
    const captionLine = find(".caption");
    const hadFocus = captionLine.contains(document.activeElement);
    captionLine.replaceChildren(showPath ? showLink : caption);
    // Without this the arrow keys would stop working for someone who has just tabbed to that link.
    if (hadFocus) (showPath ? showLink : find(".next")).focus();
    find(".description").textContent = image.alt;
    find(".count").textContent = `${index + 1} / ${links.length}`;
    document.title = `${title} | ${dialog.dataset.brand}`;

    // The neighbours have to wait for this photo. On a slow connection it would otherwise share
    // the line with them and take much longer to appear.
    const loadNeighbours = () => {
      if (!dialog.open || current !== index) return;
      getPicture(wrap(index + 1));
      getPicture(wrap(index - 1));
    };
    if (image.complete) loadNeighbours();
    else image.addEventListener("load", loadNeighbours, { once: true });
  }

  function openDialog() {
    // Without its scrollbar the page would be a little wider and jump to the side.
    document.body.style.paddingRight = `${innerWidth - document.documentElement.clientWidth}px`;
    dialog.showModal();
  }

  function closeDialog() {
    // All at once: the "close" event comes a moment later, and that would be visible as a flash.
    returnToPage();
    document.body.style.paddingRight = "";
    dialog.close();
  }

  /**
   * Where a photo lies on the page, written as the styles that put the large photo exactly on top of
   * it: moved, made smaller, turned if the print lies crooked, and trimmed if the page trims it.
   */
  function getPlaceOnPage(index: number) {
    const link = links[index];
    const thumbnail = link.querySelector("img")!;
    const box = thumbnail.getBoundingClientRect();
    if (!thumbnail.offsetWidth || box.bottom < 0 || box.top > innerHeight) return null;

    const angle = parseFloat(link.closest<HTMLElement>(".print")?.style.rotate ?? "") || 0;
    const sin = Math.sin((angle * Math.PI) / 180);
    const cos = Math.cos((angle * Math.PI) / 180);
    const { offsetWidth, offsetHeight } = thumbnail;
    // The box around a print that lies crooked is larger than the print itself.
    const zoom = box.width / (offsetWidth * cos + offsetHeight * Math.abs(sin));
    const width = offsetWidth * zoom;
    const height = offsetHeight * zoom;

    // The size of the whole photo behind the part that can be seen, as with "object-fit: cover".
    const ratio = Number(link.dataset.width) / Number(link.dataset.height);
    const wholeWidth = Math.max(width, height * ratio);
    const wholeHeight = wholeWidth / ratio;
    const [focusX, focusY] = getComputedStyle(thumbnail)
      .objectPosition.split(" ")
      .map((part) => parseFloat(part) / 100);
    const hiddenX = 1 - width / wholeWidth;
    const hiddenY = 1 - height / wholeHeight;
    const shiftX = wholeWidth * hiddenX * (0.5 - focusX);
    const shiftY = wholeHeight * hiddenY * (0.5 - focusY);

    const image = getImage(index);
    const large = stage.getBoundingClientRect();
    const x = box.left + box.width / 2 - (large.left + large.width / 2);
    const y = box.top + box.height / 2 - (large.top + large.height / 2);
    const trim = [hiddenY * focusY, hiddenX * (1 - focusX), hiddenY * (1 - focusY), hiddenX * focusX];
    return {
      translate: `${x + shiftX * cos - shiftY * sin}px ${y + shiftX * sin + shiftY * cos}px`,
      rotate: `${angle}deg`,
      scale: String(wholeWidth / image.offsetWidth),
      clipPath: `inset(${trim.map((part) => `${(part * 100).toFixed(3)}%`).join(" ")})`,
    };
  }

  const getMovingParts = () => [shade, strip, ...strip.querySelectorAll("img"), ...controls];

  /** Stops every movement where it is now, so that the next one can start from there. */
  function hold() {
    settle();
    for (const element of getMovingParts()) {
      for (const animation of element.getAnimations()) {
        animation.commitStyles();
        animation.cancel();
      }
    }
  }

  /** The photo in the middle, whole and at full size, on a black background. */
  function rest() {
    for (const element of getMovingParts()) {
      for (const animation of element.getAnimations()) animation.cancel();
      for (const property of ["translate", "rotate", "scale", "clip-path", "opacity"]) {
        element.style.removeProperty(property);
      }
    }
  }

  /** Moves some parts and then calls `end`, or calls it at once when something else begins. */
  function move(movements: [HTMLElement, Keyframe][], options: KeyframeAnimationOptions, end: () => void) {
    const animations = movements.map(([element, to]) =>
      element.animate([{}, to], { ...options, fill: "forwards" })
    );
    const finish = () => {
      if (settle !== finish) return;
      settle = () => {};
      end();
    };
    settle = finish;
    animations[0].onfinish = finish;
  }

  // While a photo is open the address bar shows its own page, so it can be copied and shared,
  // and the Back button closes the photo instead of leaving the gallery.
  function open(index: number) {
    history.pushState({ lightbox: index }, "", links[index].href);
    openDialog();
    show(index);
    if (isCalm.matches) return;

    const place = getPlaceOnPage(index);
    if (place) {
      const whole = { translate: "0px 0px", rotate: "0deg", scale: "1", clipPath: "inset(0%)" };
      getImage(index).animate([place, whole], PICK_UP);
    }
    shade.animate({ opacity: [0, 1] }, { ...PICK_UP, easing: "ease-out" });
    for (const control of controls) {
      control.animate({ opacity: [0, 1] }, { duration: 200, delay: 160, fill: "backwards" });
    }
  }

  /** Puts the photo back on the page. `isInstant` when something else already shows that. */
  function close(isInstant = isCalm.matches) {
    if (isClosing) return;
    hold();
    if (isInstant) {
      closeDialog();
      return;
    }
    isClosing = true;
    const image = getImage(current);
    // Browsers cannot go from "none" to a trimmed photo step by step.
    image.style.clipPath ||= "inset(0%)";
    const place = getPlaceOnPage(current) ?? { opacity: 0, scale: "0.9" };
    for (const control of controls) {
      control.animate([{}, { opacity: 0 }], { duration: 120, fill: "forwards" });
    }
    move([[image, place], [shade, { opacity: 0 }]], PUT_BACK, closeDialog);
  }

  function step(offset: number) {
    if (isClosing) return;
    settle();
    const index = wrap(current + offset);
    history.replaceState({ lightbox: index }, "", links[index].href);
    show(index);
    // Out of sight behind the photo: so that its place is there when it is put back.
    links[index].scrollIntoView({ block: "nearest" });
  }

  window.addEventListener("popstate", (event) => {
    const index = getOpenIndex();
    if (index === undefined || !links[index]) {
      // Some browsers slide the page away themselves when someone swipes back.
      if (dialog.open) close(isCalm.matches || event.hasUAVisualTransition);
      return;
    }
    if (!dialog.open) openDialog();
    show(index);
  });

  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });

  dialog.addEventListener("close", () => {
    isClosing = false;
    settle = () => {};
    rest();
    // Once more, because the browser can also close the dialog without asking.
    returnToPage();
    document.body.style.paddingRight = "";
    document.title = pageTitle;
    links[current]?.focus({ preventScroll: true });
    if (getOpenIndex() !== undefined) history.back();
  });

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>("a[data-photo]");
    // Leave "open in a new tab" and similar clicks to the browser.
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // Looked up now, because the photos are put on the page by a script.
    links = [...document.querySelectorAll<HTMLAnchorElement>("a[data-photo]")];
    open(links.indexOf(link));
  });

  find(".close").addEventListener("click", () => close());
  find(".prev").addEventListener("click", () => step(-1));
  find(".next").addEventListener("click", () => step(1));
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") step(-1);
    if (event.key === "ArrowRight") step(1);
  });

  setUpTouch();

  /** Lets a finger move the photo. A mouse has the buttons for that. */
  function setUpTouch() {
    type Drag = { id: number; startX: number; startY: number; axis: "" | "x" | "y" };
    let drag: Drag | null = null;
    let last = { x: 0, y: 0, time: 0 };
    let speedX = 0;
    let speedY = 0;
    let ignoresClicks = false;

    // A photo that is zoomed in with two fingers has to be moved around in, not turned over.
    const isZoomed = () => (window.visualViewport?.scale ?? 1) > 1.01;
    window.visualViewport?.addEventListener("resize", () => {
      dialog.classList.toggle("is-zoomed", isZoomed());
    });

    /** Moves this photo sideways, with the next one right behind it. */
    function slide(x: number) {
      const offset = x < 0 ? 1 : -1;
      const neighbour = getPicture(wrap(current + offset));
      if (neighbour.parentElement !== strip || strip.children.length !== 2) {
        strip.replaceChildren(getPicture(current), neighbour);
      }
      neighbour.querySelector("img")!.style.translate = `${offset * (dialog.clientWidth + GAP)}px`;
      strip.style.translate = `${x}px`;
    }

    /** Pulls the photo down towards the page, which can be seen again behind it. */
    function pull(x: number, y: number) {
      const part = Math.min(1, Math.max(0, y) / (innerHeight * 0.6));
      const image = getImage(current);
      image.style.translate = `${x}px ${y}px`;
      image.style.scale = String(1 - part * 0.35);
      shade.style.opacity = String(1 - part * 0.9);
      for (const control of controls) control.style.opacity = String(Math.max(0, 1 - part * 4));
    }

    function letGo(x: number, y: number, isCancelled: boolean) {
      const { axis } = drag!;
      drag = null;
      if (axis === "") return;
      // The click that belongs to this movement comes right after it.
      ignoresClicks = true;
      setTimeout(() => (ignoresClicks = false), 60);

      const options = { duration: isCalm.matches ? 0 : 220, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" };
      if (axis === "x") {
        const isFlick = Math.abs(speedX) > FLICK && Math.sign(speedX) === Math.sign(x);
        const isFar = Math.abs(x) > dialog.clientWidth * 0.3;
        const offset = !isCancelled && (isFlick || isFar) ? -Math.sign(x) : 0;
        const translate = `${-offset * (dialog.clientWidth + GAP)}px`;
        move([[strip, { translate }]], options, () => {
          if (offset) {
            step(offset);
          } else {
            rest();
            strip.replaceChildren(getPicture(current));
          }
        });
        return;
      }

      const isFar = y > innerHeight * 0.16 || (y > 30 && speedY > FLICK);
      if (isFar && !isCancelled) {
        close();
        return;
      }
      const opaque = [shade, ...controls].map((part): [HTMLElement, Keyframe] => [part, { opacity: 1 }]);
      move([[getImage(current), { translate: "0px", scale: "1" }], ...opaque], options, rest);
    }

    dialog.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" || isClosing) return;
      if (!event.isPrimary) {
        // A second finger means zooming.
        if (drag) letGo(0, 0, true);
        return;
      }
      if (isZoomed()) return;
      settle();
      const { pointerId, clientX, clientY, timeStamp } = event;
      drag = { id: pointerId, startX: clientX, startY: clientY, axis: "" };
      last = { x: clientX, y: clientY, time: timeStamp };
      speedX = speedY = 0;
    });

    dialog.addEventListener("pointermove", (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const x = event.clientX - drag.startX;
      const y = event.clientY - drag.startY;

      if (drag.axis === "") {
        if (Math.hypot(x, y) < SLOP) return;
        const isSideways = Math.abs(x) > Math.abs(y);
        if (isSideways ? links.length < 2 : y < 0) {
          drag = null;
          return;
        }
        drag.axis = isSideways ? "x" : "y";
        dialog.setPointerCapture(event.pointerId);
        rest();
      }

      const time = Math.max(1, event.timeStamp - last.time);
      speedX += ((event.clientX - last.x) / time - speedX) * 0.5;
      speedY += ((event.clientY - last.y) / time - speedY) * 0.5;
      last = { x: event.clientX, y: event.clientY, time: event.timeStamp };
      if (drag.axis === "x") slide(x);
      else pull(x, y);
    });

    for (const type of ["pointerup", "pointercancel"] as const) {
      dialog.addEventListener(type, (event) => {
        if (!drag || event.pointerId !== drag.id) return;
        // Held still before letting go: that is not a flick.
        if (event.timeStamp - last.time > 80) speedX = speedY = 0;
        letGo(event.clientX - drag.startX, event.clientY - drag.startY, type === "pointercancel");
      });
    }

    dialog.addEventListener("click", (event) => {
      const isBackground = [dialog, shade, stage, strip].some((part) => part === event.target);
      if (isBackground && !ignoresClicks) close();
    });
  }
}

const dialog = document.querySelector<HTMLDialogElement>("#lightbox");
if (dialog) setUpLightbox(dialog);
