const DIFFICULTY_TIERS = [
  { key: "impossible",  title: "Impossible Demons",  icon: "data/impossible.png" },
  { key: "infinite",    title: "Infinite Demons",    icon: "data/infinite.png" },
  { key: "silent",      title: "Silent Demons",      icon: "data/silent.png" },
  { key: "divine",      title: "Divine Demons",      icon: "data/divine.png" },
  { key: "apocalyptic", title: "Apocalyptic Demons", icon: "data/apocalyptic.png" },
  { key: "slaughter",   title: "Slaughter Demons",   icon: "data/slaughter.png" },
  { key: "inhumane",    title: "Inhumane Demons",    icon: "data/inhumane.png" },
  { key: "horrendous",  title: "Horrendous Demons",  icon: "data/horrendous.png" },
  { key: "ultimate",    title: "Ultimate Demons",    icon: "data/ultimate.png" },
  { key: "supreme",     title: "Supreme Demons",     icon: "data/supreme.png" },
  { key: "radical",     title: "Radical Demons",     icon: "data/radical.png" },
  { key: "extreme",     title: "Extreme Demons",     icon: "data/extreme.png" },
  { key: "insane",      title: "Insane Demons",      icon: "data/insane.png" },
  { key: "hard",        title: "Hard Demons",        icon: "data/hard.png" },
  { key: "medium",      title: "Medium Demons",      icon: "data/medium.png" },
  { key: "easy",        title: "Easy Demons",        icon: "data/easy.png" }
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

const cardEl = document.getElementById("level-card");
const pointsEl = document.getElementById("level-points");
const faceEl = document.getElementById("level-face");
const nameEl = document.getElementById("level-name");
const dotsEl = document.getElementById("page-dots");

async function loadLevelsFromJson() {
  nameEl.textContent = "Loading...";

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
      nameEl.textContent = "No levels found";
      return;
    }

    buildDots();
    renderLevel();
  } catch (error) {
    nameEl.textContent = "Load error";
  }
}

function normalizeLevelData(data, fallbackPos) {
  const position = Number(data.position) || fallbackPos;

  return {
    position,
    name: data.name || "Unknown Level",
    difficulty: data.difficulty || "extreme",
    id: data.id !== undefined && data.id !== null ? String(data.id) : "N/A"
  };
}

function renderLevel() {
  if (!MAIN_LEVELS.length) return;

  const level = MAIN_LEVELS[currentIndex];
  const tier = getTierByDifficulty(level.difficulty);
  const points = calculateListPoints(level.position);
  const singularTier = tier.title.replace(/s$/, "");

  pointsEl.textContent = `${points.toFixed(2)} pts`;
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
      currentIndex = idx;
      renderLevel();
    });
    dotsEl.appendChild(dot);
  }
}

function nextLevel() {
  if (!MAIN_LEVELS.length) return;
  currentIndex = (currentIndex + 1) % MAIN_LEVELS.length;
  renderLevel();
}

function prevLevel() {
  if (!MAIN_LEVELS.length) return;
  currentIndex = (currentIndex - 1 + MAIN_LEVELS.length) % MAIN_LEVELS.length;
  renderLevel();
}

function openIdModal() {
  if (!MAIN_LEVELS.length) return;
  const level = MAIN_LEVELS[currentIndex];
  const tier = getTierByDifficulty(level.difficulty);
  const singularTier = tier.title.replace(/s$/, "");

  document.getElementById("id-modal-difficulty").textContent = singularTier;
  document.getElementById("id-modal-value").textContent = level.id;
  document.getElementById("btn-copy-id").textContent = "Copy";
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
    btn.textContent = "Copied";
    setTimeout(() => { btn.textContent = "Copy"; }, 1500);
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
