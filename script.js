const timeDisplay = document.getElementById("time-display");
const statusText = document.getElementById("status-text");
const minutesInput = document.getElementById("minutes");
const secondsInput = document.getElementById("seconds");
const startButton = document.getElementById("start");
const pauseButton = document.getElementById("pause");
const resetButton = document.getElementById("reset");
const timerCard = document.querySelector(".timer-card");
const progressRing = document.querySelector(".dial-progress");
const chips = document.querySelectorAll(".chip");
const modeButtons = document.querySelectorAll(".mode-button");

const RING_LENGTH = 578;
let timerId = null;
let totalSeconds = 1500;
let remainingSeconds = totalSeconds;
let elapsedSeconds = 0;
let isRunning = false;
let audioContext = null;
let mode = "timer";

const formatTime = (seconds) => {
  const minutes = Math.floor(seconds / 60);
  const remainderSeconds = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainderSeconds).padStart(
    2,
    "0"
  )}`;
};

const updateDisplay = () => {
  if (mode === "timer") {
    timeDisplay.textContent = formatTime(remainingSeconds);
    const progress = remainingSeconds / totalSeconds;
    progressRing.style.strokeDashoffset = String(RING_LENGTH * (1 - progress));
    return;
  }

  timeDisplay.textContent = formatTime(elapsedSeconds);
  progressRing.style.strokeDashoffset = "0";
};

const updateStatus = (text) => {
  statusText.textContent = text;
};

const normalizeInput = () => {
  const minutes = Math.max(0, Math.min(180, Number(minutesInput.value) || 0));
  const seconds = Math.max(0, Math.min(59, Number(secondsInput.value) || 0));
  totalSeconds = Math.max(1, minutes * 60 + seconds);
  remainingSeconds = totalSeconds;
  updateDisplay();
};

const ensureAudio = async () => {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }

  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }
};

const playTone = (frequency, duration, startAt = 0) => {
  if (!audioContext) {
    return;
  }

  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;

  gainNode.gain.setValueAtTime(0.0001, audioContext.currentTime + startAt);
  gainNode.gain.exponentialRampToValueAtTime(
    0.5,
    audioContext.currentTime + startAt + 0.02
  );
  gainNode.gain.exponentialRampToValueAtTime(
    0.0001,
    audioContext.currentTime + startAt + duration
  );

  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);

  oscillator.start(audioContext.currentTime + startAt);
  oscillator.stop(audioContext.currentTime + startAt + duration);
};

const playAlarm = () => {
  playTone(880, 0.25, 0);
  playTone(660, 0.25, 0.3);
  playTone(880, 0.35, 0.6);
};

const startCountdown = () => {
  if (isRunning) {
    return;
  }

  isRunning = true;
  updateStatus("Focusing");

  timerId = window.setInterval(() => {
    remainingSeconds -= 1;
    updateDisplay();

    if (remainingSeconds <= 0) {
      clearInterval(timerId);
      timerId = null;
      isRunning = false;
      remainingSeconds = 0;
      updateStatus("Time's up!");
      playAlarm();
    }
  }, 1000);
};

const startStopwatch = () => {
  if (isRunning) {
    return;
  }

  isRunning = true;
  updateStatus("Running");

  timerId = window.setInterval(() => {
    elapsedSeconds += 1;
    updateDisplay();
  }, 1000);
};

const startTimer = async () => {
  if (isRunning) {
    return;
  }

  await ensureAudio();

  if (mode === "timer") {
    if (remainingSeconds <= 0) {
      normalizeInput();
    }
    startCountdown();
    return;
  }

  startStopwatch();
};

const pauseTimer = () => {
  if (!isRunning) {
    return;
  }

  clearInterval(timerId);
  timerId = null;
  isRunning = false;
  updateStatus("Paused");
};

const resetTimer = () => {
  clearInterval(timerId);
  timerId = null;
  isRunning = false;

  if (mode === "timer") {
    normalizeInput();
  } else {
    elapsedSeconds = 0;
    updateDisplay();
  }

  updateStatus("Ready");
};

const setMode = (nextMode) => {
  if (mode === nextMode) {
    return;
  }

  mode = nextMode;
  const isTimer = mode === "timer";
  timerCard.classList.toggle("mode-stopwatch", !isTimer);
  minutesInput.disabled = !isTimer;
  secondsInput.disabled = !isTimer;

  modeButtons.forEach((button) => {
    const isActive = button.dataset.mode === mode;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  resetTimer();
};

startButton.addEventListener("click", startTimer);
pauseButton.addEventListener("click", pauseTimer);
resetButton.addEventListener("click", resetTimer);

minutesInput.addEventListener("change", () => {
  if (mode === "timer") {
    resetTimer();
  }
});
secondsInput.addEventListener("change", () => {
  if (mode === "timer") {
    resetTimer();
  }
});

chips.forEach((chip) => {
  chip.addEventListener("click", () => {
    if (mode !== "timer") {
      return;
    }
    minutesInput.value = chip.dataset.minutes;
    secondsInput.value = "0";
    resetTimer();
  });
});

modeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setMode(button.dataset.mode);
  });
});

normalizeInput();
setMode("timer");
updateStatus("Ready");
