const DIFFICULTY_TIERS = [
  { key: "impossible",  title: "Impossible Demons",  icon: "data/impossible.png",  points: 0 },
  { key: "infinite",    title: "Infinite Demons",    icon: "data/infinite.png",    points: 0 },
  { key: "silent",      title: "Silent Demons",      icon: "data/silent.png",      points: 0 },
  { key: "divine",      title: "Divine Demons",      icon: "data/divine.png",      points: 0 },
  { key: "apocalyptic", title: "Apocalyptic Demons", icon: "data/apocalyptic.png", points: 0 },
  { key: "slaughter",   title: "Slaughter Demons",   icon: "data/slaughter.png",   points: 425 },
  { key: "inhumane",    title: "Inhumane Demons",    icon: "data/inhumane.png",    points: 370 },
  { key: "horrendous",  title: "Horrendous Demons",  icon: "data/horrendous.png",  points: 325 },
  { key: "ultimate",    title: "Ultimate Demons",    icon: "data/ultimate.png",    points: 285 },
  { key: "supreme",     title: "Supreme Demons",     icon: "data/supreme.png",     points: 255 },
  { key: "radical",     title: "Radical Demons",     icon: "data/radical.png",     points: 230 },
  { key: "extreme",     title: "Extreme Demons",     icon: "data/extreme.png",     points: 203 },
  { key: "insane",      title: "Insane Demons",      icon: "data/insane.png",      points: 80 },
  { key: "hard",        title: "Hard Demons",        icon: "data/hard.png",        points: 60 },
  { key: "medium",      title: "Medium Demons",      icon: "data/medium.png",      points: 40 },
  { key: "easy",        title: "Easy Demons",        icon: "data/easy.png",        points: 20 }
];


function getTierByDifficulty(diff) {
  const key = String(diff || "extreme").toLowerCase().replace(/\s*demon(s)?$/i, "").trim();
  return DIFFICULTY_TIERS.find(t => t.key === key) || DIFFICULTY_TIERS[11];
}

function isLevelUnreleased(level) {
  return /^unreleased$/i.test(String(level && level.id || "").trim());
}

const _faceCache = new Map();

function preloadDifficultyFaces() {
  DIFFICULTY_TIERS.forEach(tier => {
    const img = new Image();
    img.src = tier.icon;
    if (img.decode) {
      img.decode().catch(() => {});
    }
    _faceCache.set(tier.key, img);
  });
}

function swapDifficultyFace(tier) {
  const currentFace = document.getElementById("level-face");
  if (!currentFace) return;

  const cached = _faceCache.get(tier.key);
  const newFace = cached ? cached.cloneNode(true) : document.createElement("img");

  if (!cached) {
    newFace.src = tier.icon;
  }

  newFace.id = "level-face";
  newFace.className = "gd-face";
  newFace.alt = tier.title.replace(/s$/, "");
  currentFace.replaceWith(newFace);
}

let MAIN_LEVELS = [];
let currentIndex = 0;

const cardEl = document.getElementById("level-card");
const pointsEl = document.getElementById("level-points");
const nameEl = document.getElementById("level-name");
const dotsEl = document.getElementById("page-dots");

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
  const unreleased = isLevelUnreleased(level);

  cardEl.classList.remove("slide-left", "slide-right");
  void cardEl.offsetWidth;
  if (direction === "left") cardEl.classList.add("slide-left");
  if (direction === "right") cardEl.classList.add("slide-right");

  cardEl.classList.toggle("unreleased", unreleased);

  pointsEl.textContent = level.points;
  swapDifficultyFace(tier);
  nameEl.textContent = unreleased ? `${level.name} (Coming Soon)` : level.name;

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
  if (isLevelUnreleased(level)) return;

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

preloadDifficultyFaces();
loadLevelsFromJson();
const _top150Tiers = new Set(["apocalyptic", "divine", "silent", "infinite", "impossible"]);

function hidePtsForTop150() {
  if (typeof MAIN_LEVELS === "undefined" || !MAIN_LEVELS.length) return;
  const level = MAIN_LEVELS[currentIndex];
  const tier = getTierByDifficulty(level.difficulty);
  const chip = document.querySelector(".points-chip") || document.querySelector(".gd-card-top");
  if (!chip) return;

  chip.style.visibility = _top150Tiers.has(tier.key) ? "hidden" : "visible";
}

const _ptsObserver = new MutationObserver(() => {
  hidePtsForTop150();
});

_ptsObserver.observe(pointsEl, { childList: true, characterData: true, subtree: true });
hidePtsForTop150();
let _activeListType = "main";
let _cachedMainLevels = [];
let _cachedExtraLevels = null;

const _switcherBar = document.createElement("div");
Object.assign(_switcherBar.style, {
  position: "fixed",
  top: "88px",
  left: "50%",
  transform: "translateX(-50%)",
  display: "flex",
  gap: "6px",
  padding: "4px",
  backgroundColor: "#181a20",
  border: "1px solid #2a2f37",
  borderRadius: "999px",
  zIndex: "35"
});

const _mainTabBtn = document.createElement("button");
const _extrasTabBtn = document.createElement("button");
_mainTabBtn.textContent = "Main Levels";
_extrasTabBtn.textContent = "Extras";

[_mainTabBtn, _extrasTabBtn].forEach(btn => {
  Object.assign(btn.style, {
    padding: "6px 14px",
    borderRadius: "999px",
    border: "none",
    fontSize: "11px",
    fontWeight: "800",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    cursor: "pointer",
    transition: "background-color 0.15s ease, color 0.15s ease"
  });
});

function updateSwitcherStyles() {
  const isMain = _activeListType === "main";
  _mainTabBtn.style.backgroundColor = isMain ? "#ffffff" : "transparent";
  _mainTabBtn.style.color = isMain ? "#121417" : "#8b949e";
  _extrasTabBtn.style.backgroundColor = !isMain ? "#ffffff" : "transparent";
  _extrasTabBtn.style.color = !isMain ? "#121417" : "#8b949e";
}

async function switchListMode(mode) {
  if (_activeListType === mode) return;
  if (_activeListType === "main" && MAIN_LEVELS.length) {
    _cachedMainLevels = [...MAIN_LEVELS];
  }

  _activeListType = mode;
  updateSwitcherStyles();

  if (mode === "main") {
    MAIN_LEVELS = [..._cachedMainLevels];
    currentIndex = 0;
    buildDots();
    renderLevel();
    return;
  }

  if (_cachedExtraLevels) {
    MAIN_LEVELS = [..._cachedExtraLevels];
    currentIndex = 0;
    buildDots();
    renderLevel();
    return;
  }

  nameEl.textContent = "LOADING...";
  try {
    const res = await fetch("data/extras.json");
    if (!res.ok) throw new Error();
    const rawList = await res.json();
    const items = Array.isArray(rawList) ? rawList : (rawList.levels || []);
    _cachedExtraLevels = items.map(item => normalizeLevelData(item));
    MAIN_LEVELS = [..._cachedExtraLevels];
    currentIndex = 0;
    buildDots();
    renderLevel();
  } catch (err) {
    nameEl.textContent = "NO EXTRAS";
    dotsEl.innerHTML = "";
  }
}

_mainTabBtn.addEventListener("click", () => switchListMode("main"));
_extrasTabBtn.addEventListener("click", () => switchListMode("extras"));

_switcherBar.appendChild(_mainTabBtn);
_switcherBar.appendChild(_extrasTabBtn);
document.body.appendChild(_switcherBar);
updateSwitcherStyles();
const _devOverlay = document.createElement("div");
Object.assign(_devOverlay.style, {
  position: "fixed",
  inset: "0",
  backgroundColor: "rgba(8, 9, 12, 0.88)",
  backdropFilter: "blur(6px)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: "9999",
  padding: "20px"
});

const _devBox = document.createElement("div");
Object.assign(_devBox.style, {
  width: "min(440px, 92vw)",
  backgroundColor: "#1b1e24",
  border: "2px solid #323743",
  borderRadius: "22px",
  padding: "32px 26px 26px",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "16px",
  textAlign: "center",
  boxShadow: "0 24px 60px rgba(0, 0, 0, 0.8), inset 0 1px 0 rgba(255, 255, 255, 0.08)"
});

const _devBadge = document.createElement("div");
_devBadge.textContent = "WARNING";
Object.assign(_devBadge.style, {
  backgroundColor: "#f59e0b",
  color: "#121417",
  fontSize: "12px",
  fontWeight: "900",
  letterSpacing: "0.14em",
  padding: "5px 14px",
  borderRadius: "8px",
  border: "2px solid #000000",
  boxShadow: "0 2px 0 #000000"
});

const _devMsg1 = document.createElement("p");
_devMsg1.textContent = "THIS IS STILL IN DEVELOPMENT, ONLY A FEW LEVELS ARE DONE.";
Object.assign(_devMsg1.style, {
  color: "#ffffff",
  fontSize: "15px",
  fontWeight: "800",
  lineHeight: "1.45"
});

const _devMsg2 = document.createElement("p");
_devMsg2.textContent = "THIS IS NOT FREE GEOMETRY DASH. THIS JUST HAS THE IDS FOR THE LEVELS.";
Object.assign(_devMsg2.style, {
  color: "#9ca3af",
  fontSize: "13px",
  fontWeight: "700",
  lineHeight: "1.45"
});

const _devBtn = document.createElement("button");
_devBtn.textContent = "I UNDERSTAND";
Object.assign(_devBtn.style, {
  marginTop: "6px",
  backgroundColor: "#6cd926",
  color: "#ffffff",
  fontSize: "13px",
  fontWeight: "900",
  letterSpacing: "0.06em",
  padding: "10px 22px",
  borderRadius: "10px",
  border: "2.5px solid #000000",
  boxShadow: "0 3px 0 #000000",
  cursor: "pointer",
  textShadow: "-1.5px -1.5px 0 #000000, 1.5px -1.5px 0 #000000, -1.5px 1.5px 0 #000000, 1.5px 1.5px 0 #000000"
});

_devBtn.addEventListener("click", () => {
  _devOverlay.remove();
});

_devBox.appendChild(_devBadge);
_devBox.appendChild(_devMsg1);
_devBox.appendChild(_devMsg2);
_devBox.appendChild(_devBtn);
_devOverlay.appendChild(_devBox);
document.body.appendChild(_devOverlay);
