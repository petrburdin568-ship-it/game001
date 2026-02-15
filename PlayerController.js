import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";

export class PlayerController {
  constructor(scene, platforms) {
    this.scene = scene;
    this.platforms = platforms;

    this.height = 1.8;
    this.radius = 0.35;
    this.walkSpeed = 4.4;
    this.sprintSpeed = 7.2;
    this.jumpSpeed = 8.8;
    this.gravity = 25;

    this.position = new THREE.Vector3(0, this.height * 0.5, 6);
    this.velocity = new THREE.Vector3();
    this.onGround = false;
    this.animState = "idle";

    this.keys = {
      forward: false,
      back: false,
      left: false,
      right: false,
      sprint: false,
      jumpPressed: false
    };

    this.group = new THREE.Group();
    this.group.position.copy(this.position);
    scene.add(this.group);

    this.buildModel();
    this.bindInput();
  }

  buildModel() {
    const skin = new THREE.MeshStandardMaterial({ color: 0xf4c38f, roughness: 0.8 });
    const shirt = new THREE.MeshStandardMaterial({ color: 0x355f87, roughness: 0.8 });
    const pants = new THREE.MeshStandardMaterial({ color: 0x37414b, roughness: 0.85 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.72, 0.34), shirt);
    torso.position.y = 1.08;

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.33), skin);
    head.position.y = 1.65;

    this.leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.7, 0.2), pants);
    this.rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.7, 0.2), pants);
    this.leftLeg.position.set(-0.14, 0.36, 0);
    this.rightLeg.position.set(0.14, 0.36, 0);

    this.leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, 0.18), skin);
    this.rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, 0.18), skin);
    this.leftArm.position.set(-0.42, 1.08, 0);
    this.rightArm.position.set(0.42, 1.08, 0);

    [torso, head, this.leftLeg, this.rightLeg, this.leftArm, this.rightArm].forEach((m) => {
      m.castShadow = true;
      m.receiveShadow = true;
      this.group.add(m);
    });
  }

  bindInput() {
    window.addEventListener("keydown", (e) => {
      if (e.code === "KeyW") this.keys.forward = true;
      if (e.code === "KeyS") this.keys.back = true;
      if (e.code === "KeyA") this.keys.left = true;
      if (e.code === "KeyD") this.keys.right = true;
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") this.keys.sprint = true;
      if (e.code === "Space") this.keys.jumpPressed = true;
    });

    window.addEventListener("keyup", (e) => {
      if (e.code === "KeyW") this.keys.forward = false;
      if (e.code === "KeyS") this.keys.back = false;
      if (e.code === "KeyA") this.keys.left = false;
      if (e.code === "KeyD") this.keys.right = false;
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") this.keys.sprint = false;
    });
  }

  getPosition() {
    return this.position;
  }

  isMovingOnGround() {
    const hSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    return this.onGround && hSpeed > 0.3;
  }

  getAnimState() {
    return this.animState;
  }

  update(dt, cameraYaw) {
    const raw = new THREE.Vector3(
      (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0),
      0,
      (this.keys.back ? 1 : 0) - (this.keys.forward ? 1 : 0)
    );

    const moving = raw.lengthSq() > 0;
    if (moving) {
      raw.normalize();
      raw.applyAxisAngle(new THREE.Vector3(0, 1, 0), cameraYaw);
    }

    const targetSpeed = this.keys.sprint ? this.sprintSpeed : this.walkSpeed;
    const desiredX = moving ? raw.x * targetSpeed : 0;
    const desiredZ = moving ? raw.z * targetSpeed : 0;

    const accel = this.onGround ? 14 : 5;
    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, desiredX, Math.min(1, dt * accel));
    this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, desiredZ, Math.min(1, dt * accel));

    if (this.keys.jumpPressed) {
      if (this.onGround) {
        this.velocity.y = this.jumpSpeed;
        this.onGround = false;
      } else if (moving) {
        this.tryLedgeClimb(raw);
      }
      this.keys.jumpPressed = false;
    }

    this.velocity.y -= this.gravity * dt;

    const prevPos = this.position.clone();
    this.position.addScaledVector(this.velocity, dt);

    this.resolveHorizontalCollisions();
    this.resolveVerticalCollisions(prevPos);

    if (moving) {
      this.group.rotation.y = Math.atan2(this.velocity.x, this.velocity.z);
    }

    this.group.position.copy(this.position);
    this.updateAnimation(dt, moving);
  }

  tryLedgeClimb(forwardDir) {
    const feet = this.position.y - this.height * 0.5;
    const probe = this.position.clone().addScaledVector(forwardDir, this.radius + 0.4);

    for (const p of this.platforms) {
      const insideTop = probe.x > p.minX && probe.x < p.maxX && probe.z > p.minZ && probe.z < p.maxZ;
      const topDiff = p.topY - feet;
      if (insideTop && topDiff > 0.15 && topDiff < 1.45) {
        this.position.y = p.topY + this.height * 0.5 + 0.02;
        this.velocity.y = 0;
        this.onGround = true;
        return;
      }
    }
  }

  resolveHorizontalCollisions() {
    const feet = this.position.y - this.height * 0.5;

    for (const p of this.platforms) {
      if (feet > p.topY - 0.08) {
        continue;
      }

      const nearestX = THREE.MathUtils.clamp(this.position.x, p.minX, p.maxX);
      const nearestZ = THREE.MathUtils.clamp(this.position.z, p.minZ, p.maxZ);
      const dx = this.position.x - nearestX;
      const dz = this.position.z - nearestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < this.radius * this.radius) {
        const dist = Math.sqrt(distSq) || 0.0001;
        const push = this.radius - dist;
        this.position.x += (dx / dist) * push;
        this.position.z += (dz / dist) * push;
      }
    }
  }

  resolveVerticalCollisions(prevPos) {
    const prevFeet = prevPos.y - this.height * 0.5;
    const feet = this.position.y - this.height * 0.5;
    let surfaceY = 0;

    for (const p of this.platforms) {
      const inside =
        this.position.x > p.minX + this.radius * 0.5 &&
        this.position.x < p.maxX - this.radius * 0.5 &&
        this.position.z > p.minZ + this.radius * 0.5 &&
        this.position.z < p.maxZ - this.radius * 0.5;

      if (!inside) {
        continue;
      }

      const canLand = prevFeet >= p.topY - 0.03 && feet <= p.topY + 0.18 && this.velocity.y <= 0;
      const stayOnTop = this.onGround && feet <= p.topY + 0.25;
      if (canLand || stayOnTop) {
        surfaceY = Math.max(surfaceY, p.topY);
      }
    }

    if (feet <= surfaceY) {
      this.position.y = surfaceY + this.height * 0.5;
      this.velocity.y = 0;
      this.onGround = true;
    } else {
      this.onGround = false;
    }
  }

  updateAnimation(dt, moving) {
    if (!this.onGround) {
      this.animState = "jump";
    } else if (moving) {
      this.animState = "run";
    } else {
      this.animState = "idle";
    }

    let swing = 0;
    if (this.animState === "run") {
      swing = Math.sin(performance.now() * 0.013) * 0.5;
    } else if (this.animState === "jump") {
      swing = 0.25;
    }

    this.leftLeg.rotation.x = swing;
    this.rightLeg.rotation.x = -swing;
    this.leftArm.rotation.x = -swing * 0.8;
    this.rightArm.rotation.x = swing * 0.8;

    const bob = this.animState === "run" ? Math.abs(Math.sin(performance.now() * 0.013)) * 0.04 : 0;
    this.group.position.y += bob * Math.min(1, dt * 60);
  }
}
