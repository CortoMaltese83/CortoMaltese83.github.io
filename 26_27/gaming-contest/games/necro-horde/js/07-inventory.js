'use strict';
/* === 07-inventory.js - Sistema inventario === */
/* ==========================================================================
   6. INVENTORY SYSTEM: START ONLY WITH SPADA NORMALE [1] & LANTERNA NORMALE [2]
   ========================================================================== */
const weaponGroup = new THREE.Group();
camera.add(weaponGroup);

const rightArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.19, 0.56), matArmor);
rightArmMesh.position.set(0.38, -0.34, -0.45);
rightArmMesh.rotation.x = 0.25;
weaponGroup.add(rightArmMesh);

const swordPivot = new THREE.Group();
swordPivot.position.set(0.36, -0.26, -0.62);
weaponGroup.add(swordPivot);

// Sword Mesh Parts
const swordVisualGroup = new THREE.Group();
swordPivot.add(swordVisualGroup);

const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.24, 6), matWood);
const pommel = new THREE.Mesh(
  new THREE.OctahedronGeometry(0.05, 0),
  applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0xd4a437 }))
);
pommel.position.y = -0.14;
const guard = new THREE.Mesh(
  new THREE.BoxGeometry(0.30, 0.05, 0.07),
  applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0xd4a437 }))
);
guard.position.y = 0.13;
const bladeGeo = new THREE.CylinderGeometry(0.004, 0.068, 0.96, 4);
const bladeMesh = new THREE.Mesh(bladeGeo, matMetal);
bladeMesh.scale.set(1, 1, 0.35);
bladeMesh.position.y = 0.62;
swordVisualGroup.add(grip, pommel, guard, bladeMesh);

// Baguette Viewmodel Mesh (when slot [3] Baguette is equipped)
const baguetteVisualGroup = new THREE.Group();
baguetteVisualGroup.visible = false;
swordPivot.add(baguetteVisualGroup);

const fpBagBody = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.02, 6), matBaguette);
fpBagBody.position.y = 0.42;
const fpBagTip1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), matBaguette);
fpBagTip1.position.y = 0.94;
const fpBagTip2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), matBaguette);
fpBagTip2.position.y = -0.10;
baguetteVisualGroup.add(fpBagBody, fpBagTip1, fpBagTip2);
const matBagMold = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x84967a })), matBagIron = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x9aa3ad })), matBagFire = new THREE.MeshBasicMaterial({ color: 0xffa040 });
const fpBagFlame = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.45, 5), new THREE.MeshBasicMaterial({ color: 0xff7a1a })); fpBagFlame.position.y = 1.15; fpBagFlame.visible = false; baguetteVisualGroup.add(fpBagFlame);
const matBladeBone = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0xe9e2cc })), matBladeIron = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x8d97a3 })), matBladeFire = new THREE.MeshBasicMaterial({ color: 0xff8a2a });
const swordFlame = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.4, 5), new THREE.MeshBasicMaterial({ color: 0xff7a1a })); swordFlame.position.y = 1.25; swordFlame.visible = false; swordVisualGroup.add(swordFlame);
// piccone vero: manico di legno + testa a due punte curve
const pickVisualGroup = new THREE.Group(); pickVisualGroup.visible = false; swordPivot.add(pickVisualGroup);
const pkHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 1.0, 6), matWood); pkHandle.position.y = 0.38;
const pkCollar = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.1), matWood); pkCollar.position.y = 0.86;
const pkL = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.42, 5), matWood), pkR = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.42, 5), matWood);
pkL.position.set(-0.24, 0.8, 0); pkL.rotation.z = Math.PI / 2 + 0.3; pkR.position.set(0.24, 0.8, 0); pkR.rotation.z = -(Math.PI / 2 + 0.3);
const pkParts = [pkCollar, pkL, pkR]; pickVisualGroup.add(pkHandle, pkCollar, pkL, pkR);
const PICK_HEAD = {
  pick_base: applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0xe9e2cc })), pick_coal: applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x2b2b30 })),
  pick_cu: applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0xd2793a })), pick_cube: applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x9b7a4a })),
  pick_crystal: new THREE.MeshBasicMaterial({ color: 0x6fe8ff })
};

// Lantern Viewmodel Mesh
const leftArmPivot = new THREE.Group();
leftArmPivot.position.set(-0.42, -0.58, -0.44);
leftArmPivot.rotation.set(-0.45, 0.12, -0.08);
weaponGroup.add(leftArmPivot);

const leftGauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.52), matArmor);
leftGauntlet.position.set(0, 0, -0.15);
leftArmPivot.add(leftGauntlet);

const lanternHook = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.16), matRust);
lanternHook.position.set(0, 0.04, -0.44);
leftArmPivot.add(lanternHook);

const handLanternGroup = new THREE.Group();
handLanternGroup.position.set(0, -0.16, -0.48);
leftArmPivot.add(handLanternGroup);

const hlTop = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.13, 4), matRust);
hlTop.rotation.y = Math.PI / 4;
hlTop.position.y = 0.14;
const hlBottom = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.18), matRust);
hlBottom.position.y = -0.12;
const hlCoreMat = new THREE.MeshBasicMaterial({ color: 0x332211 });
const hlCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), hlCoreMat);
handLanternGroup.add(hlTop, hlBottom, hlCore);

const playerLanternLight = new THREE.PointLight(0xffb04a, 0, 60, 1.0);
playerLanternLight.position.set(0, 0.1, 0);
handLanternGroup.add(playerLanternLight);

let leftArmRaiseProgress = 0;

// Chemical Lantern Catalog & Name Translation State
let lanternNamesDecoded = false;
