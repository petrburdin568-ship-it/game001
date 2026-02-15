import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";
import { PlayerController } from "./PlayerController.js";
import { CameraController } from "./CameraController.js";
import { EnemyAI } from "./EnemyAI.js";
import { GameManager } from "./GameManager.js";

const app = document.getElementById("app");
const objectiveEl = document.getElementById("objective");
const statusEl = document.getElementById("status");
const promptEl = document.getElementById("prompt");
const victoryEl = document.getElementById("victory");

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xeecf98);
scene.fog = new THREE.Fog(0xeecf98, 25, 85);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 3, 8);

const hemi = new THREE.HemisphereLight(0xffe1b6, 0x6d512f, 1.1);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffd5a3, 1.55);
sun.position.set(-18, 28, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun);

const fill = new THREE.PointLight(0xffbb79, 0.65, 50);
fill.position.set(8, 4, -10);
scene.add(fill);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(130, 130),
  new THREE.MeshStandardMaterial({ color: 0x6e7f48, roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const platforms = [];

function addPlatform(x, z, width, depth, height, color = 0x7c6750) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({ color, roughness: 0.9 })
  );
  mesh.position.set(x, height * 0.5, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);

  platforms.push({
    mesh,
    minX: x - width * 0.5,
    maxX: x + width * 0.5,
    minZ: z - depth * 0.5,
    maxZ: z + depth * 0.5,
    topY: height
  });
}

function addTree(x, z, scale) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25 * scale, 0.36 * scale, 2.5 * scale, 10),
    new THREE.MeshStandardMaterial({ color: 0x64442d, roughness: 1 })
  );
  trunk.position.set(x, 1.25 * scale, z);
  trunk.castShadow = true;

  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(1.2 * scale, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0x3f6f3d, roughness: 1 })
  );
  crown.position.set(x, 3.0 * scale, z);
  crown.castShadow = true;

  scene.add(trunk, crown);
}

function addRuins() {
  const mat = new THREE.MeshStandardMaterial({ color: 0x8b7a62, roughness: 0.95 });
  for (let i = 0; i < 4; i += 1) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3.8 - i * 0.45, 0.8), mat);
    col.position.set(10 + i * 1.5, (3.8 - i * 0.45) * 0.5, -13.4 + (i % 2) * 1.2);
    col.castShadow = true;
    col.receiveShadow = true;
    scene.add(col);
  }

  const wall = new THREE.Mesh(new THREE.BoxGeometry(7, 2.6, 0.7), mat);
  wall.position.set(12.4, 1.3, -16.5);
  wall.castShadow = true;
  wall.receiveShadow = true;
  scene.add(wall);
}

function addBrokenBridge() {
  const supportMat = new THREE.MeshStandardMaterial({ color: 0x5f4c36, roughness: 0.9 });
  const plankMat = new THREE.MeshStandardMaterial({ color: 0x8e6a41, roughness: 0.95 });

  const supportA = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 1.2), supportMat);
  supportA.position.set(-5.2, 1.1, -5.5);
  supportA.castShadow = true;
  scene.add(supportA);

  const supportB = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3.0, 1.2), supportMat);
  supportB.position.set(-11.8, 1.5, -5.5);
  supportB.castShadow = true;
  scene.add(supportB);

  for (let i = 0; i < 5; i += 1) {
    if (i === 2) {
      continue;
    }
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.22, 1.7), plankMat);
    plank.position.set(-6.3 - i * 1.25, 2.4 + (i % 2) * 0.08, -5.5);
    plank.castShadow = true;
    plank.receiveShadow = true;
    scene.add(plank);
  }
}

for (let i = 0; i < 28; i += 1) {
  const x = (Math.random() - 0.5) * 70;
  const z = (Math.random() - 0.5) * 70;
  if (x > -16 && x < 18 && z > -20 && z < 12) {
    continue;
  }
  addTree(x, z, 0.9 + Math.random() * 0.6);
}

addPlatform(2.5, -2.2, 3.8, 3.2, 1.2);
addPlatform(6.0, -6.0, 3.6, 3.2, 2.4);
addPlatform(9.8, -9.8, 3.8, 3.2, 3.5);
addPlatform(12.8, -13.1, 5.2, 4.6, 4.5, 0x77624b);
addPlatform(-6.1, -5.5, 2.4, 2.0, 2.2, 0x6f5b46);
addRuins();
addBrokenBridge();

const artifact = new THREE.Mesh(
  new THREE.IcosahedronGeometry(0.35, 0),
  new THREE.MeshStandardMaterial({ color: 0xf4c66f, emissive: 0x7b4c12, emissiveIntensity: 0.6, roughness: 0.35 })
);
artifact.position.set(13.6, 5.2, -14.1);
artifact.castShadow = true;
scene.add(artifact);

const player = new PlayerController(scene, platforms);
const cameraController = new CameraController(camera, player.group, renderer.domElement);

const patrolPoints = [
  new THREE.Vector3(3, 0, -1),
  new THREE.Vector3(7, 0, -5),
  new THREE.Vector3(4, 0, -9)
];
const enemy = new EnemyAI(scene, patrolPoints);

const manager = new GameManager({
  objectiveEl,
  statusEl,
  promptEl,
  victoryEl,
  artifact
});

const clock = new THREE.Clock();

function animate() {
  const dt = Math.min(clock.getDelta(), 0.033);

  player.update(dt, cameraController.getYaw());
  cameraController.update(dt);
  const enemyInfo = enemy.update(dt, player.getPosition());

  artifact.rotation.y += dt * 1.4;
  artifact.position.y += Math.sin(performance.now() * 0.002) * 0.001;

  manager.update(dt, player, enemyInfo);
  renderer.render(scene, camera);

  requestAnimationFrame(animate);
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

window.addEventListener("resize", onResize);
animate();
