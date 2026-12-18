const DIFFICULTY_TIERS = [
  { key: "impossible",  title: "Impossible Demons",  icon: "data/impossible.png",  bgTop: "#5c0918", bgBottom: "#b81430", floor: "#780b1e" },
  { key: "infinite",    title: "Infinite Demons",    icon: "data/infinite.png",    bgTop: "#360c5e", bgBottom: "#7b1fa2", floor: "#4a1080" },
  { key: "silent",      title: "Silent Demons",      icon: "data/silent.png",      bgTop: "#1b2432", bgBottom: "#475569", floor: "#273347" },
  { key: "divine",      title: "Divine Demons",      icon: "data/divine.png",      bgTop: "#784b00", bgBottom: "#d99b00", floor: "#996000" },
  { key: "apocalyptic", title: "Apocalyptic Demons", icon: "data/apocalyptic.png", bgTop: "#7f1010", bgBottom: "#d92626", floor: "#9e1818" },
  { key: "slaughter",   title: "Slaughter Demons",   icon: "data/slaughter.png",   bgTop: "#690c1d", bgBottom: "#be123c", floor: "#881337" },
  { key: "inhumane",    title: "Inhumane Demons",    icon: "data/inhumane.png",    bgTop: "#7c2d12", bgBottom: "#ea580c", floor: "#9a3412" },
  { key: "horrendous",  title: "Horrendous Demons",  icon: "data/horrendous.png",  bgTop: "#78350f", bgBottom: "#d97706", floor: "#92400e" },
  { key: "ultimate",    title: "Ultimate Demons",    icon: "data/ultimate.png",    bgTop: "#1e3a8a", bgBottom: "#2563eb", floor: "#1d4ed8" },
  { key: "supreme",     title: "Supreme Demons",     icon: "data/supreme.png",     bgTop: "#064e3b", bgBottom: "#059669", floor: "#047857" },
  { key: "radical",     title: "Radical Demons",     icon: "data/radical.png",     bgTop: "#134e4a", bgBottom: "#0d9488", floor: "#0f766e" },
  { key: "extreme",     title: "Extreme Demons",     icon: "data/extreme.png",     bgTop: "#7f1d1d", bgBottom: "#dc2626", floor: "#991b1b" },
  { key: "insane",      title: "Insane Demons",      icon: "data/insane.png",      bgTop: "#581c87", bgBottom: "#9333ea", floor: "#6b21a8" },
  { key: "hard",        title: "Hard Demons",        icon: "data/hard.png",        bgTop: "#7c2d12", bgBottom: "#f97316", floor: "#9a3412" },
  { key: "medium",      title: "Medium Demons",      icon: "data/medium.png",      bgTop: "#713f12", bgBottom: "#eab308", floor: "#854d0e" },
  { key: "easy",        title: "Easy Demons",        icon: "data/easy.png",        bgTop: "#14532d", bgBottom: "#22c55e", floor: "#166534" }
];

function getTierByDifficulty(diff) {
  const key = String(diff || "extreme").toLowerCase().replace(/\s*demon(s)?$/i, "").trim();
  return DIFFICULTY_TIERS.find(t => t.key === key) || DIFFICULTY_TIERS[11];
}

function calculateListPoints(position) {
  const pos = Number(position) || 999;
  return 5500 / Math.sqrt(pos);
}

let MAIN_LEVELS = [];
let currentIndex = 0;

const appEl = document.getElementById("app");
const cardEl = document.getElementById("level-card");
const pointsEl = document.getElementById("level-points");
const faceEl = document.getElementById("level-face");
const nameEl = document.getElementById("level-name");
const tierLabelEl = document.getElementById("level-tier-label");
const orbsEl = document.getElementById("level-orbs");
const coinsEl = document.getElementById("level-coins");
const dotsEl = document.getElementById("page-dots");

async function loadLevelsFromJson() {
  nameEl.textContent = "LOADING...";
  tierLabelEl.textContent = "Fetching data/list.json";

  try {
    const res = await fetch("data/list.json");
    if (!res.ok) throw new Error("Failed to load data/list.json");
    const fileList = await res.json();

    const rawEntries = await Promise.all(
      fileList.map(async (entry) => {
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
    MAIN_LEVELS = validEntries.map((data, idx) => normalizeLevelData(data, idx + 1));

    if (MAIN_LEVELS.length === 0) {
      nameEl.textContent = "NO LEVELS";
      tierLabelEl.textContent = "Check data/list.json";
      return;
    }

    buildDots();
    renderLevel();
  } catch (error) {
    nameEl.textContent = "LOAD ERROR";
    tierLabelEl.textContent = "Run via Live Server / HTTP";
  }
}

function normalizeLevelData(data, fallbackPos) {
  const position = Number(data.position) || fallbackPos;
  const defaultOrbs = position <= 10 ? "500/500" : position <= 75 ? "450/450" : position <= 150 ? "400/400" : "350/350";
  const defaultCoins = position <= 50 ? 3 : position <= 150 ? 2 : 1;

  return {
    position,
    name: data.name || "Unknown Level",
    difficulty: data.difficulty || "extreme",
    id: data.id !== undefined && data.id !== null ? String(data.id) : "N/A",
    orbs: data.orbs || defaultOrbs,
    coins: data.coins !== undefined ? data.coins : defaultCoins
  };
}

function renderLevel(direction = null) {
  if (!MAIN_LEVELS.length) return;

  const level = MAIN_LEVELS[currentIndex];
  const tier = getTierByDifficulty(level.difficulty);
  const points = calculateListPoints(level.position);
  const singularTier = tier.title.replace(/s$/, "");

  appEl.style.setProperty("--bg-top", tier.bgTop);
  appEl.style.setProperty("--bg-bottom", tier.bgBottom);
  appEl.style.setProperty("--floor-color", tier.floor);

  cardEl.classList.remove("slide-left", "slide-right");
  void cardEl.offsetWidth;
  if (direction === "left") cardEl.classList.add("slide-left");
  if (direction === "right") cardEl.classList.add("slide-right");

  pointsEl.textContent = points.toFixed(2);
  faceEl.src = tier.icon;
  faceEl.alt = singularTier;
  nameEl.textContent = level.name;
  tierLabelEl.textContent = `${singularTier} • #${level.position}`;
  orbsEl.textContent = level.orbs;

  coinsEl.innerHTML = "";
  for (let i = 1; i <= 3; i++) {
    const coin = document.createElement("span");
    coin.className = `gd-coin ${i <= level.coins ? "earned" : "unearned"}`;
    coin.textContent = "★";
    coinsEl.appendChild(coin);
  }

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
    dot.title = `#${lvl.position} - ${lvl.name}`;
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

  document.getElementById("id-modal-value").textContent = level.id;
  document.getElementById("btn-copy-id").textContent = "COPY";
  document.getElementById("id-modal").classList.remove("hidden");
}

function closeIdModal() {
  document.getElementById("id-modal").classList.add("hidden");
}

document.getElementById("btn-next").addEventListener("click", nextLevel);
document.getElementById("btn-prev").addEventListener("click", prevLevel);
document.getElementById("btn-back").addEventListener("click", () => {
  currentIndex = 0;
  renderLevel("right");
});

cardEl.addEventListener("click", openIdModal);
document.getElementById("btn-info").addEventListener("click", openIdModal);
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
    btn.textContent = "COPIED!";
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

loadLevelsFromJson();
