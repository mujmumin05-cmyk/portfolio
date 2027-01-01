/* Honeycomb portrait.
   Put data-honeycomb on a positioned box that holds one <img>.
   Tiles around the pointer flip to show the photo and turn back to honeycomb
   once the pointer has moved on. */

(function () {
  // Settings worth tuning
  const TILE_WIDTH = 60;      // rough tile width in px, adjusted to fit the box
  const GAP = 4;              // thin gap between tiles, at rest and once flipped, in px
  const WIDE_GAP = 14;        // gap just before a tile flips, in px
  const WIDEN_REACH = 5.8;    // how far from the pointer gaps start to widen, in tile widths
  const GAP_EASE = 65;        // ms, higher makes the gaps open and close more slowly
  const REACH = 3.4;          // how far from the pointer tiles flip, in tile widths
  const LINGER = 300;         // ms a tile keeps showing the photo after the mouse moves on
  const TOUCH_LINGER = 1200;  // the same after a finger lifts
  const SPREAD_SPEED = 2;     // px per ms, when the whole photo is shown or hidden
  const CLOSE_SPEED = 2.5;
  const RIPPLE = 70;          // ms the outermost tiles wait, so a flip spreads from the pointer
  const FLIP_TIME = 450;      // ms, keep in step with --flip-time in honeycomb.css
  const INTRO_HOLD = 1500;    // ms the photo shows on first view; 0 turns the intro off

  // Tile looks taken from the honeycomb artwork, repeated in a scattered order
  const LOOKS = ["both", "outline", "plain", "filled", "both", "plain", "outline",
    "both", "filled", "plain", "outline", "both", "plain"];

  // Where the honeycomb turns black. x and y are in % of the box's width and
  // height. size is the radius, in % of the two averaged. Everywhere else stays yellow.
  const DARK_AREAS = [
    { x: 92, y: 20, size: 50 },
    { x: 8, y: 66, size: 45 },
  ];
  const DARK_EDGE = 0.55;     // share of each area's radius spent fading from yellow to black

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  document.querySelectorAll("[data-honeycomb]").forEach(setUp);

  function setUp(box) {
    const photo = box.querySelector("img");
    if (!photo) return;
    if (photo.complete && photo.naturalWidth) start();
    else photo.addEventListener("load", start, { once: true });

    function start() {
      const comb = document.createElement("div");
      comb.className = "honeycomb";
      comb.setAttribute("aria-hidden", "true");
      photo.after(comb);

      // Shows or hides the whole photo, for touch screens and keyboards
      const button = box.querySelector("[data-photo-toggle]");
      if (button) {
        button.hidden = false;
        button.addEventListener("click", () => {
          touched = true;
          setOpen(!open);
        });
      }

      let tiles = [];
      let open = false;
      let touched = false; // the visitor has taken over from the intro

      function build() {
        const width = box.clientWidth;
        const height = box.clientHeight;
        if (!width || !height) return;

        const columns = Math.max(4, Math.round(width / TILE_WIDTH));
        const stepX = width / columns;
        const tileHeight = stepX * 2 / Math.sqrt(3);
        const stepY = tileHeight * 0.75;
        const fit = placePhoto(width, height);

        comb.textContent = "";
        tiles = [];
        for (let row = 0; row * stepY - tileHeight / 2 < height; row++) {
          const shift = row % 2 ? 0 : -stepX / 2;
          for (let col = 0; col * stepX + shift < width; col++) {
            const x = col * stepX + shift + GAP / 2;
            const y = row * stepY - tileHeight / 2 + GAP / 2;
            tiles.push(makeTile(x, y, stepX - GAP, tileHeight - GAP, row, col, fit));
          }
        }
      }

      // 0 is yellow, 1 and 2 are the steps between, 3 is black
      function shadeAt(x, y) {
        const width = box.clientWidth;
        const height = box.clientHeight;
        const scale = Math.sqrt(width * height);
        const depth = Math.max(0, ...DARK_AREAS.map((area) => {
          const away = Math.hypot(x - area.x / 100 * width, y - area.y / 100 * height);
          return (1 - away / (area.size / 100 * scale)) / DARK_EDGE;
        }));
        return Math.min(3, Math.ceil(depth * 3));
      }

      // Scale the photo to cover the box while keeping data-focus (x y w h, in %) in view
      function placePhoto(width, height) {
        const naturalWidth = photo.naturalWidth;
        const naturalHeight = photo.naturalHeight;
        const [fx, fy, fw, fh] = (box.dataset.focus || "0 0 100 100").split(" ").map((n) => n / 100);
        const cover = Math.max(width / naturalWidth, height / naturalHeight);
        const focus = Math.min(width / (fw * naturalWidth), height / (fh * naturalHeight));
        const scale = Math.max(cover, focus);
        const w = naturalWidth * scale;
        const h = naturalHeight * scale;
        const clamp = (value, min) => Math.min(0, Math.max(min, value));
        return {
          w, h,
          x: clamp(width / 2 - (fx + fw / 2) * w, width - w),
          y: clamp(height / 2 - (fy + fh / 2) * h, height - h),
        };
      }

      function makeTile(x, y, w, h, row, col, fit) {
        const el = document.createElement("div");
        const shade = shadeAt(x + w / 2, y + h / 2);
        const shadeClass = shade ? ` honeycomb__shade--${shade}` : "";
        const place = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
        el.className = "honeycomb__tile" + shadeClass + (open ? " is-flipped is-live" : reducedMotion.matches ? " is-live" : "");
        el.style.cssText = place;
        let bed = null;
        if (shade) {
          bed = document.createElement("div");
          bed.className = "honeycomb__bed" + shadeClass;
          bed.style.cssText = place;
          bed.innerHTML = `<svg viewBox="0 0 100 115.47"><path d="M50 0L100 28.9V86.6L50 115.47L0 86.6V28.9Z"/></svg>`;
          bed.style.visibility = "hidden";
          comb.append(bed);
        }

        const look = shade ? "shaded" : LOOKS[(row * 5 + col * 3 + (row * col) % 4) % LOOKS.length];
        el.innerHTML =
          `<svg class="honeycomb__face honeycomb__front honeycomb__front--${look}" viewBox="0 0 100 115.47">` +
          `<path d="M50 2.3L98 30V85.4L50 113.2L2 85.4V30Z"/></svg>` +
          `<div class="honeycomb__face honeycomb__back"></div>`;
        const back = el.lastChild;
        back.style.backgroundImage = `url("${photo.currentSrc || photo.src}")`;
        back.style.backgroundSize = `${fit.w}px ${fit.h}px`;
        back.style.backgroundPosition = `${fit.x - x}px ${fit.y - y}px`;
        comb.append(el);
        return { el, bed, w, gap: 0, cx: x + w / 2, cy: y + h / 2, flipped: open, near: false, live: open || reducedMotion.matches, timer: 0, turnedAt: -Infinity };
      }

      // Only tiles that are turning, showing the photo or next to the pointer are 3D,
      // so a wide honeycomb stays quick
      function wake(tile) {
        if (tile.live) return;
        tile.live = true;
        tile.el.classList.add("is-live");
        tile.fresh = true;
      }

      function flip(tile, flipped, fromX, fromY, delay = 0) {
        if (tile.flipped === flipped) return;
        const now = performance.now();
        // Tip the tile away from the pointer. Only re-aim it once it lies flat.
        if (flipped && now - tile.turnedAt > FLIP_TIME) {
          const dx = tile.cx - fromX;
          const dy = tile.cy - fromY;
          const length = Math.hypot(dx, dy);
          tile.el.style.setProperty("--axis-x", length < 1 ? 0 : (-dy / length).toFixed(3));
          tile.el.style.setProperty("--axis-y", length < 1 ? 1 : (dx / length).toFixed(3));
        }
        tile.el.style.setProperty("--delay", `${Math.round(delay)}ms`);
        tile.turnedAt = now + delay;
        wake(tile);
        if (tile.fresh) {
          getComputedStyle(tile.el).transform; // applies the flat start, so the turn animates
          tile.fresh = false;
        }
        tile.flipped = flipped;
        tile.el.classList.toggle("is-flipped", flipped);
        moveGaps();
      }

      // Gaps widen as the pointer comes closer, are widest as a tile starts to
      // turn, and close to the thin line again while it lands on the photo
      let pointer = null;
      let frame = 0;
      let lastFrame = 0;
      function moveGaps() {
        if (frame || reducedMotion.matches) return;
        lastFrame = performance.now();
        frame = requestAnimationFrame(stepGaps);
      }

      function gapFor(tile, now) {
        if (now < tile.turnedAt + FLIP_TIME * 0.4) return 1;
        if (tile.flipped || !pointer) return 0;
        const away = Math.hypot(tile.cx - pointer[0], tile.cy - pointer[1]) / tile.w;
        const near = Math.min(1, Math.max(0, (WIDEN_REACH - away) / (WIDEN_REACH - REACH)));
        return near * near * (3 - 2 * near);
      }

      function stepGaps(now) {
        const ease = 1 - Math.exp(-Math.max(0, now - lastFrame) / GAP_EASE);
        lastFrame = now;
        let moving = false;
        tiles.forEach((tile) => {
          const target = gapFor(tile, now);
          const turning = now < tile.turnedAt + FLIP_TIME + 80;
          if (tile.gap === target && !turning && !(tile.live && !tile.flipped && !target)) return;
          if (target) wake(tile);
          tile.gap += (target - tile.gap) * ease;
          if (Math.abs(target - tile.gap) < 0.002) tile.gap = target;
          if (tile.gap !== target || turning) moving = true;
          const scale = (1 - tile.gap * (WIDE_GAP - GAP) / tile.w).toFixed(4);
          tile.el.style.scale = scale;
          if (tile.bed) {
            tile.bed.style.scale = scale;
            tile.bed.style.visibility = turning ? "" : "hidden";
          }
          if (tile.live && !tile.flipped && !turning && !tile.gap) {
            tile.live = false;
            tile.el.classList.remove("is-live");
          }
        });
        frame = moving ? requestAnimationFrame(stepGaps) : 0;
      }

      function pointTo(next) {
        pointer = next;
        moveGaps();
      }

      function setOpen(next, x = box.clientWidth / 2, y = box.clientHeight / 2) {
        open = next;
        if (button) {
          button.textContent = next ? "Hide photo" : "Show photo";
          button.setAttribute("aria-pressed", String(next));
        }
        const speed = next ? SPREAD_SPEED : CLOSE_SPEED;
        tiles.forEach((tile) => {
          if (tile.near) return; // the pointer decides for these
          clearTimeout(tile.timer);
          const wait = reducedMotion.matches ? 0 : Math.hypot(tile.cx - x, tile.cy - y) / speed;
          tile.timer = setTimeout(() => flip(tile, next, x, y), wait);
        });
      }

      // Flip the tiles near the pointer's path since its last move, so a fast
      // sweep leaves no holes, and turn the others back after a short linger
      let last = null;
      function follow(x, y) {
        const reach = tiles.length ? tiles[0].el.offsetWidth * REACH : 0;
        const [fromX, fromY] = last || [x, y];
        const dx = x - fromX;
        const dy = y - fromY;
        const lengthSquared = dx * dx + dy * dy;
        tiles.forEach((tile) => {
          const along = lengthSquared
            ? Math.min(1, Math.max(0, ((tile.cx - fromX) * dx + (tile.cy - fromY) * dy) / lengthSquared))
            : 0;
          const passed = Math.hypot(tile.cx - fromX - along * dx, tile.cy - fromY - along * dy) < reach;
          const near = Math.hypot(tile.cx - x, tile.cy - y) < reach;
          if (passed) {
            clearTimeout(tile.timer);
            const away = Math.min(1, Math.hypot(tile.cx - x, tile.cy - y) / reach);
            flip(tile, true, x, y, reducedMotion.matches ? 0 : away * RIPPLE);
          }
          if (near) tile.near = true;
          else if (passed || tile.near) release(tile, LINGER);
        });
        last = [x, y];
        pointTo(last);
      }

      function release(tile, linger) {
        tile.near = false;
        clearTimeout(tile.timer);
        if (!open) tile.timer = setTimeout(() => flip(tile, false), linger);
      }

      function letGo(linger) {
        last = null;
        tiles.forEach((tile) => { if (tile.near) release(tile, linger); });
      }

      // The first touch or hover ends the intro
      function takeOver() {
        if (!touched && open) setOpen(false);
        touched = true;
      }

      function pointerAt(event) {
        const rect = box.getBoundingClientRect();
        return [event.clientX - rect.left, event.clientY - rect.top];
      }

      box.addEventListener("pointermove", (event) => {
        if (event.pointerType !== "mouse" && !last) return;
        follow(...pointerAt(event));
        takeOver();
      });
      box.addEventListener("pointerleave", (event) => {
        letGo(event.pointerType === "mouse" ? LINGER : TOUCH_LINGER);
        if (event.pointerType !== "mouse") pointTo(null);
      });

      // Gaps near the edge start to open before the mouse reaches the honeycomb
      document.addEventListener("pointermove", (event) => {
        if (event.pointerType === "mouse") pointTo(pointerAt(event));
      });
      document.documentElement.addEventListener("pointerleave", () => pointTo(null));

      // Touch: press to flip the tiles there, or slide sideways across them
      comb.addEventListener("pointerdown", (event) => {
        if (event.pointerType === "mouse") return;
        follow(...pointerAt(event));
        takeOver();
      });
      box.addEventListener("pointercancel", () => {
        letGo(TOUCH_LINGER);
        pointTo(null);
      });

      build();
      setOpen(false);

      let size = box.clientWidth + "x" + box.clientHeight;
      new ResizeObserver(() => {
        const next = box.clientWidth + "x" + box.clientHeight;
        if (next === size) return;
        size = next;
        tiles.forEach((tile) => clearTimeout(tile.timer));
        build();
      }).observe(box);

      // Show the photo once when it first comes into view, as a hint that it moves
      if (INTRO_HOLD && !reducedMotion.matches) {
        const watcher = new IntersectionObserver((entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          watcher.disconnect();
          setTimeout(() => { if (!touched) setOpen(true); }, 500);
          setTimeout(() => { if (!touched) setOpen(false); }, 1400 + INTRO_HOLD);
        }, { threshold: 0.4 });
        watcher.observe(box);
      }
    }
  }
})();
