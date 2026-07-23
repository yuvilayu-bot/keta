const introStage = document.getElementById("introStage");
const centerLock = document.getElementById("centerLock");
const introLetters = [...document.querySelectorAll(".float-letter")];
const slots = [...document.querySelectorAll(".slot")];
const introStatus = document.getElementById("introStatus");
const openGame = document.getElementById("openGame");
const target = ["K","E","T","A"];
const selected = [];

function scatterIntroLetters() {
  const positions = {
    K:{left:8,top:18},
    E:{left:80,top:24},
    T:{left:72,top:75},
    A:{left:13,top:70}
  };
  introLetters.forEach(letter => {
    const p = positions[letter.dataset.letter];
    letter.style.left = p.left + "%";
    letter.style.top = p.top + "%";
  });
}

function renderSlots() {
  slots.forEach((slot,index) => {
    slot.textContent = selected[index] || "_";
    slot.classList.toggle("filled",Boolean(selected[index]));
  });

  const complete = selected.length === 4;
  const correct = complete && selected.every((value,index) => value === target[index]);

  introStatus.textContent = correct ? "Unlocked" : complete ? "Try again" : "Arrange the letters";
  openGame.disabled = !correct;
}

function addLetter(letter) {
  if (letter.dataset.used === "true" || selected.length >= 4) return;
  selected.push(letter.dataset.letter);
  letter.dataset.used = "true";
  letter.style.visibility = "hidden";
  renderSlots();
}

introLetters.forEach(letter => {
  let dragging = false;
  let moved = false;
  let offsetX = 0;
  let offsetY = 0;

  letter.addEventListener("pointerdown", event => {
    if (letter.dataset.used === "true") return;

    dragging = true;
    moved = false;
    letter.classList.add("dragging");
    letter.setPointerCapture(event.pointerId);

    const rect = letter.getBoundingClientRect();
    offsetX = event.clientX - rect.left;
    offsetY = event.clientY - rect.top;
  });

  letter.addEventListener("pointermove", event => {
    if (!dragging) return;

    moved = true;
    const stageRect = introStage.getBoundingClientRect();
    const letterRect = letter.getBoundingClientRect();

    let x = event.clientX - stageRect.left - offsetX;
    let y = event.clientY - stageRect.top - offsetY;

    x = Math.max(0, Math.min(stageRect.width - letterRect.width, x));
    y = Math.max(0, Math.min(stageRect.height - letterRect.height, y));

    letter.style.left = x + "px";
    letter.style.top = y + "px";
  });

  letter.addEventListener("pointerup", event => {
    if (!dragging) return;

    dragging = false;
    letter.classList.remove("dragging");

    const lockRect = centerLock.getBoundingClientRect();
    const droppedInside =
      event.clientX >= lockRect.left &&
      event.clientX <= lockRect.right &&
      event.clientY >= lockRect.top &&
      event.clientY <= lockRect.bottom;

    if (droppedInside) addLetter(letter);
  });

  letter.addEventListener("click", () => {
    if (!moved) addLetter(letter);
    moved = false;
  });
});

slots.forEach((slot,index) => {
  slot.addEventListener("click", () => {
    const removed = selected[index];
    if (!removed) return;

    selected.splice(index,1);
    const letter = introLetters.find(el => el.dataset.letter === removed);

    if (letter) {
      letter.dataset.used = "false";
      letter.style.visibility = "visible";
    }

    renderSlots();
  });
});

const stage = document.getElementById("stage");
const itemsLayer = document.getElementById("items");
const character = document.getElementById("character");
const levelComplete = document.getElementById("levelComplete");
const finalScreen = document.getElementById("finalScreen");
const memoryScreen = document.getElementById("memoryScreen");
const memoryList = document.getElementById("memoryList");
const completeIcon = document.getElementById("completeIcon");
const completeMessage = document.getElementById("completeMessage");
const nextLevelButton = document.getElementById("nextLevel");
const levelLabel = document.getElementById("levelLabel");
const windowTitle = document.getElementById("windowTitle");
const progress = document.getElementById("progress");
const weatherBadge = document.getElementById("weatherBadge");
const dots = [...document.querySelectorAll(".dot")];
const luckyClover = document.getElementById("luckyClover");
const luckyToast = document.getElementById("luckyToast");

const levels = [
  {
    title:"Collect Messages",
    label:"Collect 5 messages",
    icon:"💌✨",
    message:"Someone hopes you smiled today.",
    type:"collect",
    items:[["💌",18,18],["💌",63,16],["💌",79,52],["💌",43,43],["💌",25,69]]
  },
  {
    title:"Water the Flowers",
    label:"Help 4 flowers bloom",
    icon:"🌷✨",
    message:"Take your time. You do not have to bloom all at once.",
    type:"flowers",
    items:[["🥀",16,63],["🥀",38,68],["🥀",61,63],["🥀",80,68]]
  },
  {
    title:"Find the Melody",
    label:"Collect the notes in order",
    icon:"🎵✨",
    message:"The world feels warmer with your music in it.",
    type:"sequence",
    items:[["♪",16,25],["♫",66,18],["♪",78,56],["♬",37,60]]
  }
];

const weatherModes = [
  {name:"Sunny",className:"sunny"},
  {name:"Cherry Blossom",className:"cherry"},
  {name:"Windy",className:"windy"},
  {name:"Rain",className:"rain"},
  {name:"Night",className:"night"}
];

let levelIndex = Number(localStorage.getItem("ketaLevel") || 0);
if (!Number.isInteger(levelIndex) || levelIndex < 0 || levelIndex >= levels.length) levelIndex = 0;

let unlockedMessages = [];
try {
  unlockedMessages = JSON.parse(localStorage.getItem("ketaMessages") || "[]");
  if (!Array.isArray(unlockedMessages)) unlockedMessages = [];
} catch {
  unlockedMessages = [];
}

let completedCount = 0;
let sequenceIndex = 0;
let locked = false;
let luckyCollected = false;
let characterDragging = false;
let dragOffsetX = 0;
let dragOffsetY = 0;

function saveProgress() {
  localStorage.setItem("ketaLevel", String(levelIndex));
  localStorage.setItem("ketaMessages", JSON.stringify(unlockedMessages));
}

function applyRandomWeather() {
  const mode = weatherModes[Math.floor(Math.random() * weatherModes.length)];
  stage.classList.remove("sunny","cherry","windy","rain","night");
  stage.classList.add(mode.className);
  weatherBadge.textContent = mode.name;
}

function placeLuckyClover() {
  luckyCollected = false;
  luckyClover.classList.remove("collected");
  luckyClover.classList.toggle("hidden", Math.random() > 0.65);

  if (luckyClover.classList.contains("hidden")) return;

  luckyClover.style.left = (12 + Math.random() * 70) + "%";
  luckyClover.style.top = (18 + Math.random() * 52) + "%";
}

function showLuckyToast() {
  luckyToast.classList.add("show");
  window.setTimeout(() => luckyToast.classList.remove("show"), 1500);
}

function buildLevel() {
  locked = false;
  completedCount = 0;
  sequenceIndex = 0;

  levelComplete.classList.add("hidden");
  finalScreen.classList.add("hidden");
  memoryScreen.classList.add("hidden");

  itemsLayer.innerHTML = "";
  character.style.left = "7%";
  character.style.top = "65%";

  applyRandomWeather();
  placeLuckyClover();

  const level = levels[levelIndex];
  windowTitle.textContent = level.title;
  levelLabel.textContent = level.label;
  progress.textContent = `Level ${levelIndex + 1} / ${levels.length}`;

  dots.forEach((dot,index) => {
    dot.classList.toggle("active", index === levelIndex);
    dot.classList.toggle("done", index < levelIndex);
  });

  level.items.forEach((data,index) => {
    const item = document.createElement("div");
    item.className = "item";

    if (level.type === "flowers") item.classList.add("flower");
    if (level.type === "sequence") item.classList.add("note");

    item.textContent = data[0];
    item.style.left = data[1] + "%";
    item.style.top = data[2] + "%";
    item.dataset.index = String(index);
    item.dataset.done = "false";

    itemsLayer.appendChild(item);
  });
}

function overlaps(a,b) {
  return !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
}

function checkItems() {
  const level = levels[levelIndex];
  const charRect = character.getBoundingClientRect();
  const items = [...document.querySelectorAll(".item")];

  if (
    !luckyCollected &&
    !luckyClover.classList.contains("hidden") &&
    overlaps(charRect, luckyClover.getBoundingClientRect())
  ) {
    luckyCollected = true;
    luckyClover.classList.add("collected");
    showLuckyToast();
  }

  items.forEach(item => {
    if (item.dataset.done === "true") return;
    if (!overlaps(charRect,item.getBoundingClientRect())) return;

    const itemIndex = Number(item.dataset.index);

    if (level.type === "sequence" && itemIndex !== sequenceIndex) {
      item.classList.remove("wrong");
      void item.offsetWidth;
      item.classList.add("wrong");
      return;
    }

    item.dataset.done = "true";
    completedCount += 1;

    if (level.type === "flowers") {
      item.textContent = "🌷";
      item.classList.add("bloom");
    } else {
      item.classList.add("done");
    }

    if (level.type === "sequence") sequenceIndex += 1;
    if (completedCount === items.length) finishLevel();
  });
}

function finishLevel() {
  locked = true;

  const level = levels[levelIndex];
  completeIcon.textContent = level.icon;
  completeMessage.innerHTML = `<strong>${level.message}</strong>`;
  nextLevelButton.textContent = levelIndex === levels.length - 1 ? "Finish" : "Next level";

  if (!unlockedMessages.includes(level.message)) {
    unlockedMessages.push(level.message);
  }

  saveProgress();
  levelComplete.classList.remove("hidden");
}

function renderMemoryBox() {
  memoryList.innerHTML = "";

  if (unlockedMessages.length === 0) {
    const item = document.createElement("li");
    item.textContent = "No messages unlocked yet.";
    memoryList.appendChild(item);
    return;
  }

  unlockedMessages.forEach(message => {
    const item = document.createElement("li");
    item.textContent = message;
    memoryList.appendChild(item);
  });
}

character.addEventListener("pointerdown", event => {
  if (locked) return;

  characterDragging = true;
  character.classList.add("dragging");
  character.setPointerCapture(event.pointerId);

  const rect = character.getBoundingClientRect();
  dragOffsetX = event.clientX - rect.left;
  dragOffsetY = event.clientY - rect.top;
});

character.addEventListener("pointermove", event => {
  if (!characterDragging || locked) return;

  const stageRect = stage.getBoundingClientRect();
  const charRect = character.getBoundingClientRect();

  let x = event.clientX - stageRect.left - dragOffsetX;
  let y = event.clientY - stageRect.top - dragOffsetY;

  x = Math.max(0, Math.min(stageRect.width - charRect.width, x));
  y = Math.max(0, Math.min(stageRect.height - charRect.height, y));

  character.style.left = x + "px";
  character.style.top = y + "px";

  checkItems();
});

function stopCharacterDrag() {
  characterDragging = false;
  character.classList.remove("dragging");
}

character.addEventListener("pointerup", stopCharacterDrag);
character.addEventListener("pointercancel", stopCharacterDrag);

document.getElementById("memoryButton").addEventListener("click", () => {
  renderMemoryBox();
  memoryScreen.classList.remove("hidden");
  locked = true;
});

document.getElementById("closeMemory").addEventListener("click", () => {
  memoryScreen.classList.add("hidden");
  locked = false;
});

nextLevelButton.addEventListener("click", () => {
  levelComplete.classList.add("hidden");

  if (levelIndex < levels.length - 1) {
    levelIndex += 1;
    saveProgress();
    buildLevel();
  } else {
    dots.forEach(dot => {
      dot.classList.remove("active");
      dot.classList.add("done");
    });

    progress.textContent = "Complete";
    windowTitle.textContent = "KETA — Mini Journey";
    finalScreen.classList.remove("hidden");
  }
});

document.getElementById("playAgain").addEventListener("click", () => {
  levelIndex = 0;
  saveProgress();
  buildLevel();
});

document.getElementById("clearSave").addEventListener("click", () => {
  localStorage.removeItem("ketaLevel");
  localStorage.removeItem("ketaMessages");
  unlockedMessages = [];
  levelIndex = 0;
  buildLevel();
});

openGame.addEventListener("click", () => {
  document.getElementById("introScreen").classList.add("hidden");
  document.getElementById("gameScreen").classList.remove("hidden");
  buildLevel();
});

scatterIntroLetters();
renderSlots();
