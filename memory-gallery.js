const MEMORIES = [
  {
    src: "photos/memory-01.jpg",
    alt: "第一张想珍藏的照片",
    title: "想珍藏的这一刻",
    date: "OUR MEMORY",
    caption: "有些瞬间不用多说，也会一直被记得。",
    x: 12,
    y: 56,
    shape: "portrait"
  },
  {
    src: "photos/memory-02.jpg",
    alt: "第二张想珍藏的照片",
    title: "一起记住的时光",
    date: "OUR MEMORY",
    caption: "普通的一天，因为有你而变得特别。",
    x: 28,
    y: 40,
    shape: "portrait"
  },
  {
    src: "photos/memory-03.jpg",
    alt: "第三张想珍藏的照片",
    title: "藏进星河的记忆",
    date: "OUR MEMORY",
    caption: "想把这份开心，好好收藏很久很久。",
    x: 47,
    y: 53,
    shape: "wide"
  },
  {
    src: "photos/memory-04.jpg",
    alt: "第四张想珍藏的照片",
    title: "那天留下的笑",
    date: "OUR MEMORY",
    caption: "每次想起，都会觉得那天格外明亮。",
    x: 67,
    y: 38,
    shape: "wide"
  },
  {
    src: "photos/memory-05.jpg",
    alt: "第五张想珍藏的照片",
    title: "继续收藏更多美好",
    date: "OUR MEMORY",
    caption: "新的一岁，希望还能一起留下更多回忆。",
    x: 86,
    y: 57,
    shape: "wide"
  }
];

export function createMemoryMap({ onClose, onContinue } = {}) {
  const dialog = document.getElementById("memory-map");
  const nodeLayer = document.getElementById("memory-nodes");
  const line = document.getElementById("memory-line");
  const preview = document.getElementById("memory-preview");
  const previewImage = document.getElementById("memory-preview-image");
  const previewDate = document.getElementById("memory-preview-date");
  const previewTitle = document.getElementById("memory-preview-title");
  const previewCaption = document.getElementById("memory-preview-caption");
  const closeButton = document.getElementById("memory-map-close");
  const previewClose = document.getElementById("memory-preview-close");
  const continueButton = document.getElementById("memory-continue");
  const burstLayer = document.getElementById("memory-burst");
  const meteorLayer = document.getElementById("memory-meteors");

  let lastFocus = null;
  let selected = null;
  let suppressRestore = false;
  let closeHandled = false;
  let lastPointer = null;
  let lastMeteorAt = -Infinity;
  const activePointers = new Set();

  line.setAttribute(
    "d",
    MEMORIES.map((memory, index) =>
      `${index === 0 ? "M" : "L"} ${memory.x} ${memory.y}`
    ).join(" ")
  );

  for (const [index, memory] of MEMORIES.entries()) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `memory-node is-${memory.shape || "wide"}`;
    button.dataset.memoryIndex = String(index);
    button.style.setProperty("--memory-x", `${memory.x}%`);
    button.style.setProperty("--memory-y", `${memory.y}%`);
    button.style.setProperty("--memory-index", String(index));
    button.setAttribute("aria-pressed", "false");
    button.setAttribute(
      "aria-label",
      `${memory.title}，${memory.date}。${memory.caption}`
    );

    const image = document.createElement("img");
    image.src = memory.src;
    image.alt = memory.alt;
    image.loading = "lazy";
    image.decoding = "async";

    const label = document.createElement("span");
    label.className = "memory-node-label";

    const date = document.createElement("small");
    date.textContent = memory.date;

    const title = document.createElement("strong");
    title.textContent = memory.title;

    label.append(date, title);
    button.append(image, label);
    button.addEventListener("pointermove", event => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const rect = button.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      button.style.setProperty("--tilt-x", `${-y * 14}deg`);
      button.style.setProperty("--tilt-y", `${x * 14}deg`);
    });
    button.addEventListener("pointerleave", () => {
      button.style.setProperty("--tilt-x", "0deg");
      button.style.setProperty("--tilt-y", "0deg");
    });
    nodeLayer.append(button);
  }

  function burstAt(clientX, clientY) {
    const rect = dialog.getBoundingClientRect();
    const left = clientX - rect.left;
    const top = clientY - rect.top;

    dialog.classList.remove("is-bursting");
    void dialog.offsetWidth;
    dialog.classList.add("is-bursting");
    burstLayer.style.setProperty("--flash-left", `${left}px`);
    burstLayer.style.setProperty("--flash-top", `${top}px`);
    setTimeout(() => dialog.classList.remove("is-bursting"), 760);

    for (let index = 0; index < 3; index++) {
      const wave = document.createElement("i");
      wave.className = "memory-shockwave";
      wave.style.setProperty("--burst-left", `${left}px`);
      wave.style.setProperty("--burst-top", `${top}px`);
      wave.style.setProperty("--wave-delay", `${index * 90}ms`);
      burstLayer.append(wave);
      setTimeout(() => wave.remove(), 1100);
    }

    for (let index = 0; index < 42; index++) {
      const particle = document.createElement("span");
      const angle = index / 42 * Math.PI * 2 + Math.random() * .22;
      const distance = 46 + Math.random() * 120;
      particle.style.setProperty("--burst-left", `${left}px`);
      particle.style.setProperty("--burst-top", `${top}px`);
      particle.style.setProperty("--burst-x", `${Math.cos(angle) * distance}px`);
      particle.style.setProperty("--burst-y", `${Math.sin(angle) * distance}px`);
      particle.style.setProperty("--burst-delay", `${Math.random() * 90}ms`);
      burstLayer.append(particle);
      setTimeout(() => particle.remove(), 1050);
    }

    navigator.vibrate?.(24);
  }

  function spawnMeteor(clientX, clientY, { strong = false, dx = -170, dy = 86 } = {}) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = dialog.getBoundingClientRect();
    const movement = Math.hypot(dx, dy);
    const directionX = movement > 1 ? dx / movement : -.89;
    const directionY = movement > 1 ? dy / movement : .45;
    const travel = (strong ? 210 : 105) + Math.random() * (strong ? 90 : 35);
    const angle = Math.atan2(directionY, directionX) * 180 / Math.PI;
    const meteor = document.createElement("i");
    meteor.className = `memory-meteor${strong ? " is-strong" : ""}`;
    meteor.style.setProperty("--meteor-left", `${clientX - rect.left}px`);
    meteor.style.setProperty("--meteor-top", `${clientY - rect.top}px`);
    meteor.style.setProperty("--meteor-angle", `${angle}deg`);
    meteor.style.setProperty("--meteor-width", `${strong ? 150 : 82 + Math.random() * 55}px`);
    meteor.style.setProperty("--meteor-x", `${directionX * travel}px`);
    meteor.style.setProperty("--meteor-y", `${directionY * travel}px`);
    meteor.style.setProperty("--meteor-duration", `${strong ? 720 : 520 + Math.random() * 160}ms`);
    meteorLayer.append(meteor);
    while (meteorLayer.children.length > 16) meteorLayer.firstElementChild.remove();
    setTimeout(() => meteor.remove(), 1200);
  }

  dialog.addEventListener("pointerdown", event => {
    activePointers.add(event.pointerId);
    lastPointer = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    spawnMeteor(event.clientX, event.clientY, { strong: true });
  });

  dialog.addEventListener("pointermove", event => {
    const touching = event.pointerType !== "mouse";
    if (touching && !activePointers.has(event.pointerId)) return;
    const previous = lastPointer;
    lastPointer = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    if (!previous) return;
    const dx = event.clientX - previous.x;
    const dy = event.clientY - previous.y;
    if (Math.hypot(dx, dy) < 5 || event.timeStamp - lastMeteorAt < 72) return;
    lastMeteorAt = event.timeStamp;
    spawnMeteor(event.clientX, event.clientY, { dx, dy });
  });

  for (const eventName of ["pointerup", "pointercancel"]) {
    dialog.addEventListener(eventName, event => {
      activePointers.delete(event.pointerId);
    });
  }

  function selectMemory(index, button) {
    const memory = MEMORIES[index];
    if (!memory) return;

    selected = button;
    previewImage.src = memory.src;
    previewImage.alt = memory.alt;
    previewDate.textContent = memory.date;
    previewTitle.textContent = memory.title;
    previewCaption.textContent = memory.caption;
    preview.hidden = false;
    dialog.classList.add("has-preview");

    nodeLayer.querySelectorAll(".memory-node").forEach(node => {
      node.setAttribute(
        "aria-pressed",
        String(node.dataset.memoryIndex === String(index))
      );
    });

    previewClose.focus({ preventScroll: true });
  }

  nodeLayer.addEventListener("click", event => {
    const button = event.target.closest("[data-memory-index]");
    if (!button) return;
    burstAt(event.clientX, event.clientY);
    selectMemory(Number(button.dataset.memoryIndex), button);
  });

  function finalizeClose() {
    if (closeHandled) return;
    closeHandled = true;
    preview.hidden = true;
    burstLayer.replaceChildren();
    meteorLayer.replaceChildren();
    activePointers.clear();
    lastPointer = null;
    dialog.classList.remove("has-preview", "is-bursting");
    selected = null;

    const restoreTarget = lastFocus;
    const shouldRestore = !suppressRestore;
    if (shouldRestore && restoreTarget?.isConnected) {
      setTimeout(() => {
        if (!restoreTarget.closest("[hidden]")) {
          restoreTarget.focus({ preventScroll: true });
        }
      }, 80);
    }

    suppressRestore = false;
    onClose?.();
  }

  function requestClose({ restore = true } = {}) {
    suppressRestore = !restore;
    if (dialog.open) dialog.close();
    finalizeClose();
  }

  closeButton.addEventListener("click", () => requestClose());

  previewClose.addEventListener("click", () => {
    const previous = selected;
    preview.hidden = true;
    dialog.classList.remove("has-preview");
    nodeLayer.querySelectorAll(".memory-node").forEach(node => {
      node.setAttribute("aria-pressed", "false");
    });
    if (previous) {
      previous.classList.add("just-viewed");
      setTimeout(() => previous.classList.remove("just-viewed"), 900);
      previous.focus({ preventScroll: true });
    }
    selected = null;
  });

  continueButton.addEventListener("click", () => {
    requestClose({ restore: false });
    onContinue?.();
  });

  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    requestClose();
  });
  dialog.addEventListener("close", finalizeClose);

  return {
    count: MEMORIES.length,
    open(focusTarget = document.activeElement) {
      if (!MEMORIES.length || dialog.open) return;
      lastFocus = focusTarget;
      closeHandled = false;
      lastPointer = null;
      activePointers.clear();
      dialog.showModal();
      nodeLayer.querySelector(".memory-node")?.focus({ preventScroll: true });
    },
    close(options = {}) {
      requestClose(options);
    }
  };
}
