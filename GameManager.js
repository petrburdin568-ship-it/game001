export class GameManager {
  constructor({ objectiveEl, statusEl, promptEl, victoryEl, artifact }) {
    this.objectiveEl = objectiveEl;
    this.statusEl = statusEl;
    this.promptEl = promptEl;
    this.victoryEl = victoryEl;
    this.artifact = artifact;

    this.pickupRequested = false;
    this.victory = false;
    this.stepTimer = 0;

    this.audioCtx = null;
    this.musicStarted = false;

    window.addEventListener("keydown", (e) => {
      if (e.code === "KeyE") {
        this.pickupRequested = true;
      }
      this.ensureAudio();
    });

    window.addEventListener("pointerdown", () => this.ensureAudio(), { once: true });
  }

  ensureAudio() {
    if (this.audioCtx) {
      return;
    }
    this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    this.startMusic();
  }

  startMusic() {
    if (!this.audioCtx || this.musicStarted) {
      return;
    }

    const master = this.audioCtx.createGain();
    master.gain.value = 0.03;
    master.connect(this.audioCtx.destination);

    const drone = this.audioCtx.createOscillator();
    drone.type = "triangle";
    drone.frequency.value = 146.8;

    const pulse = this.audioCtx.createOscillator();
    pulse.type = "sine";
    pulse.frequency.value = 220;

    const pulseGain = this.audioCtx.createGain();
    pulseGain.gain.value = 0.0;

    pulse.connect(pulseGain);
    drone.connect(master);
    pulseGain.connect(master);

    drone.start();
    pulse.start();

    let open = false;
    setInterval(() => {
      if (!this.audioCtx || this.victory) {
        return;
      }
      const now = this.audioCtx.currentTime;
      pulseGain.gain.cancelScheduledValues(now);
      pulseGain.gain.setValueAtTime(open ? 0.005 : 0.0, now);
      pulseGain.gain.linearRampToValueAtTime(open ? 0.0 : 0.005, now + 0.35);
      open = !open;
    }, 380);

    this.musicStarted = true;
  }

  playFootstep() {
    if (!this.audioCtx) {
      return;
    }
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();

    osc.type = "square";
    osc.frequency.value = 80;
    gain.gain.value = 0.02;

    osc.connect(gain);
    gain.connect(this.audioCtx.destination);

    const now = this.audioCtx.currentTime;
    gain.gain.setValueAtTime(0.02, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

    osc.start(now);
    osc.stop(now + 0.07);
  }

  update(dt, player, enemyInfo) {
    if (this.victory) {
      this.promptEl.textContent = "Экспедиция завершена. Можно исследовать локацию дальше.";
      this.statusEl.textContent = "Статус: Победа.";
      return;
    }

    const playerPos = player.getPosition();
    const distanceToArtifact = playerPos.distanceTo(this.artifact.position);

    if (player.isMovingOnGround()) {
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.playFootstep();
        this.stepTimer = player.getAnimState() === "run" ? 0.23 : 0.35;
      }
    }

    if (distanceToArtifact < 2.2) {
      this.promptEl.textContent = "Нажмите E, чтобы подобрать скрытый артефакт.";
      if (this.pickupRequested) {
        this.victory = true;
        this.artifact.visible = false;
        this.objectiveEl.textContent = "Задание: Артефакт найден.";
        this.statusEl.textContent = "Статус: Маршрут завершён успешно.";
        this.victoryEl.classList.remove("hidden");
      }
    } else {
      this.promptEl.textContent = "Подсказка: артефакт спрятан в зоне высоких руин.";
    }

    if (!this.victory) {
      if (enemyInfo.state === "chase") {
        this.statusEl.textContent = enemyInfo.distance < 2.4
          ? "Статус: Враг рядом, срочно уходите по платформам!"
          : "Статус: Враг вас заметил и преследует.";
      } else {
        this.statusEl.textContent = "Статус: Тихо. Осматривайте джунгли и мост.";
      }
    }

    this.pickupRequested = false;
  }
}
