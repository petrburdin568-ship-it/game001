import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";

export class CameraController {
  constructor(camera, target, domElement) {
    this.camera = camera;
    this.target = target;
    this.dom = domElement;

    this.yaw = Math.PI;
    this.pitch = 0.32;
    this.distance = 6.3;
    this.height = 1.35;

    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;

    this.bindInput();
  }

  bindInput() {
    this.dom.addEventListener("contextmenu", (e) => e.preventDefault());

    this.dom.addEventListener("mousedown", (e) => {
      if (e.button === 0 || e.button === 2) {
        this.dragging = true;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
      }
    });

    window.addEventListener("mouseup", () => {
      this.dragging = false;
    });

    window.addEventListener("mousemove", (e) => {
      if (!this.dragging) {
        return;
      }

      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;

      this.yaw -= dx * 0.005;
      this.pitch -= dy * 0.0035;
      this.pitch = THREE.MathUtils.clamp(this.pitch, -0.12, 0.85);
    });

    this.dom.addEventListener("wheel", (e) => {
      this.distance += e.deltaY * 0.01;
      this.distance = THREE.MathUtils.clamp(this.distance, 3.2, 9.5);
    });
  }

  getYaw() {
    return this.yaw;
  }

  update(dt) {
    const targetPos = this.target.position.clone();
    const offset = new THREE.Vector3(
      Math.sin(this.yaw) * this.distance * Math.cos(this.pitch),
      Math.sin(this.pitch) * this.distance + this.height,
      Math.cos(this.yaw) * this.distance * Math.cos(this.pitch)
    );

    const desiredPos = targetPos.clone().add(offset);
    const smooth = 1 - Math.exp(-8 * dt);
    this.camera.position.lerp(desiredPos, smooth);

    const lookTarget = targetPos.clone().add(new THREE.Vector3(0, 1.1, 0));
    this.camera.lookAt(lookTarget);
  }
}
