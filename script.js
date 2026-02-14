// ====== Elementos del DOM ======
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("bestScore");
const rewardText = document.getElementById("rewardText");
const qrContainer = document.getElementById("qrContainer");

const music = document.getElementById("bgMusic");
const sfxEat = document.getElementById("sfxEat");
const sfxLose = document.getElementById("sfxLose");

const btnUp = document.getElementById("btnUp");
const btnDown = document.getElementById("btnDown");
const btnLeft = document.getElementById("btnLeft");
const btnRight = document.getElementById("btnRight");
const btnPause = document.getElementById("btnPause");
const btnRestart = document.getElementById("btnRestart");

const playerNameInput = document.getElementById("playerName");
const saveNameBtn = document.getElementById("saveName");
const leaderList = document.getElementById("leaderList");
const clearBoardBtn = document.getElementById("clearBoard");
const toast = document.getElementById("toast");

// ====== Configuración ======
const tileCount = 20;
const size = 16;
const baseTickMs = 120;
const MIN_TICK = 60;

let snake, food, dir, score, bestScore;
let paused = false;
let lastTime = 0;
let accTime = 0;
let tickMs = baseTickMs;
let rafId;

// ====== Persistencia ======
const LS_BEST = "amor-snake-best";
bestScore = Number(localStorage.getItem(LS_BEST) || 0);
bestScoreEl.textContent = bestScore;

// ====== LEADERBOARD ======
const LS_BOARD = "amor-snake-board";
let leaderboard = JSON.parse(localStorage.getItem(LS_BOARD) || "[]");

const LS_PLAYER = "amor-snake-player";
playerNameInput.value = localStorage.getItem(LS_PLAYER) || "";

// guardar nombre
saveNameBtn.addEventListener("click", () => {
  const name = playerNameInput.value.trim();
  if (!name) return showToast("Escribe tu nombre 💖");

  localStorage.setItem(LS_PLAYER, name);
  showToast("Nombre guardado ✅");
});

// render tabla
function renderLeaderboard() {
  leaderList.innerHTML = "";

  leaderboard
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .forEach(entry => {
      const li = document.createElement("li");
      li.textContent = `${entry.name} — ${entry.score}`;
      leaderList.appendChild(li);
    });
}

// guardar score
function saveScore() {
  const name = playerNameInput.value.trim() || "Jugador 💕";

  leaderboard.push({
    name,
    score,
    date: Date.now(),
  });

  localStorage.setItem(LS_BOARD, JSON.stringify(leaderboard));
  renderLeaderboard();
}

// limpiar tabla
clearBoardBtn.addEventListener("click", () => {
  leaderboard = [];
  localStorage.removeItem(LS_BOARD);
  renderLeaderboard();
  showToast("Tabla limpiada 🧹");
});

// ====== HiDPI ======
function setupHiDPI() {
  const dpr = Math.max(1, window.devicePixelRatio || 1);
  canvas.width = size * tileCount * dpr;
  canvas.height = size * tileCount * dpr;
  canvas.style.width = `${size * tileCount}px`;
  canvas.style.height = `${size * tileCount}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
setupHiDPI();

// ====== PREMIOS ======
function checkRewards() {
  if (score === 5) rewardText.textContent = "Vale Para Muchos besitos";
  if (score === 10) rewardText.textContent = "Vale para una besuqueda jejej";
  if (score === 20) rewardText.textContent = "Vale pora un pocholate";
  if (score === 30) rewardText.textContent = "Vale por una peli y unas palomitas de takis";

  if (score === 40) {
    rewardText.textContent = "💍 Premio especial desbloqueado";
    paused = true;
    btnPause.textContent = "▶️ Continuar";
    if (qrContainer) qrContainer.style.display = "block";
    showToast("🎉 Premio final desbloqueado 💖");
  }
}

// ====== Juego ======
function resetGame() {
  snake = [{ x: 10, y: 10 }];
  dir = { x: 1, y: 0 };
  score = 0;
  scoreEl.textContent = score;
  rewardText.textContent = "Ninguno aún 💕";
  if (qrContainer) qrContainer.style.display = "none";
  tickMs = baseTickMs;
  food = randomFoodPos(snake);
}

function randomFoodPos(exclude = []) {
  let pos;
  do {
    pos = {
      x: Math.floor(Math.random() * tileCount),
      y: Math.floor(Math.random() * tileCount),
    };
  } while (exclude.some(p => p.x === pos.x && p.y === pos.y));
  return pos;
}

function changeDir(direction) {
  const { x, y } = dir;
  if (direction === "up" && y !== 1) dir = { x: 0, y: -1 };
  if (direction === "down" && y !== -1) dir = { x: 0, y: 1 };
  if (direction === "left" && x !== 1) dir = { x: -1, y: 0 };
  if (direction === "right" && x !== -1) dir = { x: 1, y: 0 };
}

function growDifficulty() {
  if (score > 0 && score % 5 === 0) {
    tickMs = Math.max(MIN_TICK, tickMs - 6);
  }
}

function setBestScore() {
  if (score > bestScore) {
    bestScore = score;
    bestScoreEl.textContent = bestScore;
    localStorage.setItem(LS_BEST, String(bestScore));
  }
}

function update() {
  const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

  if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount)
    return gameOver();

  for (let part of snake) {
    if (head.x === part.x && head.y === part.y) return gameOver();
  }

  snake.unshift(head);

  if (head.x === food.x && head.y === food.y) {
    score++;
    scoreEl.textContent = score;

    checkRewards(); // ⭐ premios

    sfxEat.currentTime = 0;
    sfxEat.play().catch(() => {});
    food = randomFoodPos(snake);
    growDifficulty();
  } else {
    snake.pop();
  }

  setBestScore();
}

function draw() {
  ctx.fillStyle = "#fff0f5";
  ctx.fillRect(0, 0, size * tileCount, size * tileCount);

  ctx.font = "16px Arial";
  ctx.fillText("💖", food.x * size, food.y * size);

  snake.forEach((part, i) => {
    ctx.fillText(i === 0 ? "💘" : "💕", part.x * size, part.y * size);
  });
}

function loop(ts) {
  if (!lastTime) lastTime = ts;
  const dt = ts - lastTime;
  lastTime = ts;

  if (!paused) {
    accTime += dt;
    while (accTime >= tickMs) {
      accTime -= tickMs;
      update();
    }
    draw();
  }

  rafId = requestAnimationFrame(loop);
}

function togglePause() {
  paused = !paused;
  btnPause.textContent = paused ? "▶️ Continuar" : "⏸️ Pausa";
}

function gameOver() {
  sfxLose.currentTime = 0;
  sfxLose.play().catch(() => {});
  saveScore();
  showToast(`💥 ¡Perdiste! Puntos: ${score}`);
  resetGame();
}

// ====== UI ======
function showToast(msg, ms = 1800) {
  toast.textContent = msg;
  toast.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => (toast.hidden = true), ms);
}

function init() {
  resetGame();
  renderLeaderboard();
  cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(loop);
}

// ====== Eventos ======
btnUp.addEventListener("click", () => changeDir("up"));
btnDown.addEventListener("click", () => changeDir("down"));
btnLeft.addEventListener("click", () => changeDir("left"));
btnRight.addEventListener("click", () => changeDir("right"));
btnPause.addEventListener("click", togglePause);
btnRestart.addEventListener("click", resetGame);

window.addEventListener("resize", setupHiDPI);

init();
