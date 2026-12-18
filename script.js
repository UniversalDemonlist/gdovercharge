const DIFFICULTY_TIERS = [
  { key: "impossible",  title: "Impossible Demons",  icon: "data/impossible.png",  points: 1000 },
  { key: "infinite",    title: "Infinite Demons",    icon: "data/infinite.png",    points: 800 },
  { key: "silent",      title: "Silent Demons",      icon: "data/silent.png",      points: 680 },
  { key: "divine",      title: "Divine Demons",      icon: "data/divine.png",      points: 580 },
  { key: "apocalyptic", title: "Apocalyptic Demons", icon: "data/apocalyptic.png", points: 500 },
  { key: "slaughter",   title: "Slaughter Demons",   icon: "data/slaughter.png",   points: 450 },
  { key: "inhumane",    title: "Inhumane Demons",    icon: "data/inhumane.png",    points: 400 },
  { key: "horrendous",  title: "Horrendous Demons",  icon: "data/horrendous.png",  points: 355 },
  { key: "ultimate",    title: "Ultimate Demons",    icon: "data/ultimate.png",    points: 310 },
  { key: "supreme",     title: "Supreme Demons",     icon: "data/supreme.png",     points: 270 },
  { key: "radical",     title: "Radical Demons",     icon: "data/radical.png",     points: 235 },
  { key: "extreme",     title: "Extreme Demons",     icon: "data/extreme.png",     points: 205 },
  { key: "insane",      title: "Insane Demons",      icon: "data/insane.png",      points: 160 },
  { key: "hard",        title: "Hard Demons",        icon: "data/hard.png",        points: 120 },
  { key: "medium",      title: "Medium Demons",      icon: "data/medium.png",      points: 80 },
  { key: "easy",        title: "Easy Demons",        icon: "data/easy.png",        points: 40 }
];

function getTierByDifficulty(diff) {
  const key = String(diff || "extreme").toLowerCase().replace(/\s*demon(s)?$/i, "").trim();
  return DIFFICULTY_TIERS.find(t => t.key === key) || DIFFICULTY_TIERS[11];
}

let MAIN_LEVELS = [];
let currentIndex = 0;

const cardEl = document.getElementById("level-card");
const pointsEl = document.getElementById("level-points");
const faceEl = document.getElementById("level-face");
const nameEl = document.getElementById("level-name");
const dotsEl = document.getElementById("page-dots");

async function loadLevelsFromJson() {
  nameEl.textContent = "LOADING...";

  try {
    const res = await fetch("data/list.json");
    if (!res.ok) throw new Error("Failed to load data/list.json");
    const rawList = await res.json();

    const fileList = Array.isArray(rawList)
      ? rawList
      : (Array.isArray(rawList.levels) ? rawList.levels : []);

    const rawEntries = await Promise.all(
      fileList.map(async (entry) => {
        if (Array.isArray(entry)) {
          return {
            name: entry[0],
            id: entry[1],
            difficulty: entry[2],
            points: entry[3]
          };
        }

        if (typeof entry === "object" && entry !== null) {
          return entry.cosmetic ? null : entry;
        }

        const fileName = entry.endsWith(".json") ? entry : `${entry}.json`;
        try {
          const lvlRes = await fetch(`data/${fileName}`);
          if (!lvlRes.ok) return null;
          const data = await lvlRes.json();
          return data.cosmetic ? null : data;
        } catch (err) {
          return null;
        }
      })
    );

    const validEntries = rawEntries.filter(Boolean);
    MAIN_LEVELS = validEntries.map((data) => normalizeLevelData(data));

    if (MAIN_LEVELS.length === 0) {
      nameEl.textContent = "NO LEVELS";
      return;
    }

    buildDots();
    renderLevel();
  } catch (error) {
    nameEl.textContent = "LOAD ERROR";
  }
}

function normalizeLevelData(data) {
  const tier = getTierByDifficulty(data.difficulty);
  return {
    name: data.name || "Unknown Level",
    difficulty: data.difficulty || "extreme",
    points: data.points !== undefined ? Number(data.points) : tier.points,
    id: data.id !== undefined && data.id !== null ? String(data.id) : "N/A"
  };
}

function renderLevel(direction = null) {
  if (!MAIN_LEVELS.length) return;

  const level = MAIN_LEVELS[currentIndex];
  const tier = getTierByDifficulty(level.difficulty);
  const singularTier = tier.title.replace(/s$/, "");

  cardEl.classList.remove("slide-left", "slide-right");
  void cardEl.offsetWidth;
  if (direction === "left") cardEl.classList.add("slide-left");
  if (direction === "right") cardEl.classList.add("slide-right");

  pointsEl.textContent = level.points;
  faceEl.src = tier.icon;
  faceEl.alt = singularTier;
  nameEl.textContent = level.name;

  document.querySelectorAll(".page-dot").forEach((dot, idx) => {
    dot.classList.toggle("active", idx === currentIndex);
  });
}

function buildDots() {
  dotsEl.innerHTML = "";
  const maxDots = Math.min(MAIN_LEVELS.length, 30);
  for (let idx = 0; idx < maxDots; idx++) {
    const lvl = MAIN_LEVELS[idx];
    const dot = document.createElement("button");
    dot.className = "page-dot" + (idx === currentIndex ? " active" : "");
    dot.title = lvl.name;
    dot.setAttribute("aria-label", `Go to ${lvl.name}`);
    dot.addEventListener("click", () => {
      if (idx === currentIndex) return;
      const dir = idx > currentIndex ? "left" : "right";
      currentIndex = idx;
      renderLevel(dir);
    });
    dotsEl.appendChild(dot);
  }
}

function nextLevel() {
  if (!MAIN_LEVELS.length) return;
  currentIndex = (currentIndex + 1) % MAIN_LEVELS.length;
  renderLevel("left");
}

function prevLevel() {
  if (!MAIN_LEVELS.length) return;
  currentIndex = (currentIndex - 1 + MAIN_LEVELS.length) % MAIN_LEVELS.length;
  renderLevel("right");
}

function openIdModal() {
  if (!MAIN_LEVELS.length) return;
  const level = MAIN_LEVELS[currentIndex];
  const tier = getTierByDifficulty(level.difficulty);
  const singularTier = tier.title.replace(/s$/, "");

  document.getElementById("id-modal-difficulty").textContent = singularTier;
  document.getElementById("id-modal-value").textContent = level.id;
  document.getElementById("btn-copy-id").textContent = "COPY";
  document.getElementById("id-modal").classList.remove("hidden");
}

function closeIdModal() {
  document.getElementById("id-modal").classList.add("hidden");
}

document.getElementById("btn-next").addEventListener("click", nextLevel);
document.getElementById("btn-prev").addEventListener("click", prevLevel);

cardEl.addEventListener("click", openIdModal);
document.getElementById("btn-close-id-modal").addEventListener("click", closeIdModal);
document.getElementById("id-modal").addEventListener("click", (e) => {
  if (e.target.id === "id-modal") closeIdModal();
});

document.getElementById("btn-copy-id").addEventListener("click", async () => {
  const idText = document.getElementById("id-modal-value").textContent;
  if (!idText || idText === "N/A") return;
  try {
    await navigator.clipboard.writeText(idText);
    const btn = document.getElementById("btn-copy-id");
    btn.textContent = "COPIED";
    setTimeout(() => { btn.textContent = "COPY"; }, 1500);
  } catch (err) {}
});

window.addEventListener("keydown", (e) => {
  const idOpen = !document.getElementById("id-modal").classList.contains("hidden");

  if (idOpen) {
    if (e.key === "Escape") closeIdModal();
    return;
  }

  if (e.key === "ArrowRight") nextLevel();
  if (e.key === "ArrowLeft") prevLevel();
  if (e.key === "Enter") openIdModal();
});

const duLink = document.createElement("a");
duLink.href = "https://pages.dev";
duLink.target = "_blank";
duLink.rel = "noopener noreferrer";
duLink.textContent = "Demonlist Ultimate ↗";
Object.assign(duLink.style, {
  position: "fixed",
  top: "22px",
  right: "24px",
  padding: "8px 14px",
  backgroundColor: "#1e2128",
  color: "#f3f4f6",
  border: "1px solid #2f3540",
  borderRadius: "10px",
  fontSize: "12px",
  fontWeight: "800",
  letterSpacing: "0.06em",
  textDecoration: "none",
  zIndex: "40",
  transition: "background-color 0.15s ease, border-color 0.15s ease"
});
duLink.addEventListener("mouseenter", () => {
  duLink.style.backgroundColor = "#262a33";
  duLink.style.borderColor = "#454d5d";
});
duLink.addEventListener("mouseleave", () => {
  duLink.style.backgroundColor = "#1e2128";
  duLink.style.borderColor = "#2f3540";
});
document.body.appendChild(duLink);

loadLevelsFromJson();
function preloadDifficultyFaces() {
  DIFFICULTY_TIERS.forEach(tier => {
    const img = new Image();
    img.src = tier.icon;
    if (img.decode) {
      img.decode().catch(() => {});
    }
  });
}

preloadDifficultyFaces();
const _unreleasedStyle = document.createElement("style");
_unreleasedStyle.textContent = `
  .gd-card.unreleased {
    opacity: 0.55 !important;
    filter: grayscale(100%) !important;
    cursor: not-allowed !important;
  }
  .gd-card.unreleased:hover {
    transform: none !important;
    background-color: #1b1e24 !important;
    border-color: #2b303a !important;
  }
  .gd-card.unreleased::after {
    content: "COMING SOON" !important;
    color: #9ca3af !important;
  }
  .gd-card.unreleased:hover .gd-face {
    transform: none !important;
  }
`;
document.head.appendChild(_unreleasedStyle);

function syncUnreleasedState() {
  if (typeof MAIN_LEVELS === "undefined" || !MAIN_LEVELS.length) return;
  const level = MAIN_LEVELS[currentIndex];
  const isUnreleased = String(level.id || "").trim().toLowerCase() === "unreleased";

  cardEl.classList.toggle("unreleased", isUnreleased);
  nameEl.textContent = isUnreleased ? `${level.name} (Coming Soon)` : level.name;
}

cardEl.addEventListener("click", (e) => {
  if (cardEl.classList.contains("unreleased")) {
    e.stopImmediatePropagation();
  }
}, true);

window.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && cardEl.classList.contains("unreleased")) {
    e.stopImmediatePropagation();
  }
}, true);

const _unreleasedStyle = document.createElement("style");
_unreleasedStyle.textContent = `
  .gd-card.unreleased {
    opacity: 0.55 !important;
    filter: grayscale(100%) !important;
    cursor: not-allowed !important;
  }
  .gd-card.unreleased:hover {
    transform: none !important;
    background-color: #1b1e24 !important;
    border-color: #2b303a !important;
  }
  .gd-card.unreleased::after {
    content: "COMING SOON" !important;
    color: #9ca3af !important;
  }
  .gd-card.unreleased:hover .gd-face {
    transform: none !important;
  }
`;
document.head.appendChild(_unreleasedStyle);

const _unreleasedObserver = new MutationObserver(() => {
  syncUnreleasedState();
});

function syncUnreleasedState() {
  if (typeof MAIN_LEVELS === "undefined" || !MAIN_LEVELS.length) return;
  const level = MAIN_LEVELS[currentIndex];
  const isUnreleased = String(level.id || "").trim().toLowerCase() === "unreleased";

  cardEl.classList.toggle("unreleased", isUnreleased);

  const targetText = isUnreleased ? `${level.name} (Coming Soon)` : level.name;
  if (nameEl.textContent !== targetText) {
    _unreleasedObserver.disconnect();
    nameEl.textContent = targetText;
    _unreleasedObserver.observe(nameEl, { childList: true, characterData: true, subtree: true });
  }
}

cardEl.addEventListener("click", (e) => {
  if (cardEl.classList.contains("unreleased")) {
    e.stopImmediatePropagation();
  }
}, true);

window.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && cardEl.classList.contains("unreleased")) {
    e.stopImmediatePropagation();
  }
}, true);

_unreleasedObserver.observe(nameEl, { childList: true, characterData: true, subtree: true });
syncUnreleasedState();

