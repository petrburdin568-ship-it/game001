import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";

export class EnemyAI {
  constructor(scene, patrolPoints) {
    this.scene = scene;
    this.patrolPoints = patrolPoints;
    this.currentPatrolIndex = 0;

    this.state = "patrol";
    this.chaseDistance = 7.0;
    this.loseDistance = 11.5;

    this.group = new THREE.Group();
    this.group.position.copy(patrolPoints[0]);
    this.group.position.y = 0.9;

    this.speedPatrol = 2.2;
    this.speedChase = 4.2;

    this.buildModel();
    scene.add(this.group);
  }

  buildModel() {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x6d2b2a, roughness: 0.8 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xdca56f, roughness: 0.8 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.8, 0.34), bodyMat);
    torso.position.y = 1.0;

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.32), skinMat);
    head.position.y = 1.6;

    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.7, 0.2), bodyMat);
    legL.position.set(-0.14, 0.35, 0);

    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.7, 0.2), bodyMat);
    legR.position.set(0.14, 0.35, 0);

    [torso, head, legL, legR].forEach((m) => {
      m.castShadow = true;
      this.group.add(m);
    });
  }

  update(dt, playerPos) {
    const enemyPos = this.group.position;
    const flatPlayer = new THREE.Vector3(playerPos.x, enemyPos.y, playerPos.z);
    const toPlayer = flatPlayer.clone().sub(enemyPos);
    const distance = toPlayer.length();

    if (distance < this.chaseDistance) {
      this.state = "chase";
    } else if (this.state === "chase" && distance > this.loseDistance) {
      this.state = "patrol";
    }

    let moveDir = new THREE.Vector3();
    let speed = this.speedPatrol;

    if (this.state === "chase") {
      moveDir.copy(toPlayer.normalize());
      speed = this.speedChase;
    } else {
      const target = this.patrolPoints[this.currentPatrolIndex];
      const patrolTarget = new THREE.Vector3(target.x, enemyPos.y, target.z);
      moveDir.copy(patrolTarget.sub(enemyPos));

      if (moveDir.length() < 0.3) {
        this.currentPatrolIndex = (this.currentPatrolIndex + 1) % this.patrolPoints.length;
      } else {
        moveDir.normalize();
      }
    }

    enemyPos.addScaledVector(moveDir, speed * dt);
    if (moveDir.lengthSq() > 0.01) {
      this.group.rotation.y = Math.atan2(moveDir.x, moveDir.z);
    }

    return {
      state: this.state,
      distance
    };
  }
}
