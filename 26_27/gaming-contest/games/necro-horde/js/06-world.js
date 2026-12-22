'use strict';
/* === 06-world.js - Mondo: cimitero, alberi, decorazioni, tomba nascosta === */
/* ==========================================================================
   5. WORLD BUILDING: CEMETERY, VARIED TREES, DECORATIONS & HIDDEN GRAVE
   ========================================================================== */
const colliders = [];
const gravestones = [];
const streetLamps = [];

function addBoxCollider(cx, cz, w, d, extra = {}) {
  colliders.push({
    minX: cx - w * 0.5,
    maxX: cx + w * 0.5,
    minZ: cz - d * 0.5,
    maxZ: cz + d * 0.5,
    ...extra
  });
}

// Materials
const matGrass = applyPS1Shader(new THREE.MeshLambertMaterial({ map: textures.grass }));
const matCobble = applyPS1Shader(new THREE.MeshLambertMaterial({ map: textures.cobble }));
const matWood = applyPS1Shader(new THREE.MeshLambertMaterial({ map: textures.wood }));
const matDarkWood = applyPS1Shader(new THREE.MeshLambertMaterial({ map: textures.wood, color: 0x8a796b }));
const matRoof = applyPS1Shader(new THREE.MeshLambertMaterial({ map: textures.roof }));
const matStone = applyPS1Shader(new THREE.MeshLambertMaterial({ map: textures.stone }));
const matBark = applyPS1Shader(new THREE.MeshLambertMaterial({ map: textures.bark }));
const matBirchBark = applyPS1Shader(new THREE.MeshLambertMaterial({ map: textures.birchBark }));
const matFoliage = applyPS1Shader(new THREE.MeshLambertMaterial({ map: textures.foliage }));
const matAutumnFoliage = applyPS1Shader(new THREE.MeshLambertMaterial({ map: textures.autumnFoliage }));
const matPineFoliage = applyPS1Shader(new THREE.MeshLambertMaterial({ map: textures.pineFoliage }));
const matBone = applyPS1Shader(new THREE.MeshLambertMaterial({ map: textures.bone }));
const matMetal = applyPS1Shader(new THREE.MeshLambertMaterial({ map: textures.metal }));
const matCrimsonMetal = applyPS1Shader(new THREE.MeshLambertMaterial({ map: textures.crimsonMetal }));
const matBaguette = applyPS1Shader(new THREE.MeshLambertMaterial({ map: textures.baguette }));
const matArmor = applyPS1Shader(new THREE.MeshLambertMaterial({ map: textures.armor }));
const matRust = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x2b2422 }));
const matArcherHood = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x223b26 }));

// Ground & Cobblestone Path
const ground = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), matGrass);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const pathMain = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 58), matCobble);
pathMain.rotation.x = -Math.PI / 2;
pathMain.position.set(0, 0.04, 2);
matCobble.polygonOffset = true; matCobble.polygonOffsetFactor = -2; matCobble.polygonOffsetUnits = -2;
scene.add(pathMain);

// 4 OLD LAMPPOSTS ALONG THE PATH
function buildPathLampposts() {
  const lampCoords = [
    [-3.4, -14],
    [3.4, -3],
    [-3.4, 8],
    [3.4, 19]
  ];

  lampCoords.forEach(([lx, lz]) => {
    const lampGroup = new THREE.Group();
    lampGroup.position.set(lx, 0, lz);
    lampGroup.rotation.z = (lx < 0 ? -0.04 : 0.035);
    scene.add(lampGroup);

    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.7, 0.65), matStone);
    ped.position.y = 0.35;
    lampGroup.add(ped);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 3.6, 6), matRust);
    pole.position.y = 2.4;
    lampGroup.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.1, 0.1), matRust);
    arm.position.set(lx < 0 ? 0.25 : -0.25, 4.05, 0);
    lampGroup.add(arm);

    const cageX = lx < 0 ? 0.48 : -0.48;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.28, 4), matRust);
    cap.rotation.y = Math.PI / 4;
    cap.position.set(cageX, 3.92, 0);
    lampGroup.add(cap);

    const bulbMat = new THREE.MeshBasicMaterial({ color: 0x554433 });
    const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), bulbMat);
    bulb.position.set(cageX, 3.66, 0);
    lampGroup.add(bulb);

    const pLight = new THREE.PointLight(0xffaa44, 0, 22, 1.3);
    pLight.position.set(lx + cageX, 3.65, lz);
    scene.add(pLight);

    streetLamps.push({ light: pLight, bulbMat, phaseOffset: Math.random() * 10 });
    addBoxCollider(lx, lz, 0.65, 0.65);
  });
}
buildPathLampposts();

// Perimeter Cemetery Walls
const ARENA_HALF = 44;
function buildPerimeter() {
  for (let i = -ARENA_HALF; i <= ARENA_HALF; i += 4) {
    for (const zSide of [-ARENA_HALF, ARENA_HALF]) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(4, 3.4, 1.2), matStone);
      seg.position.set(i, 1.7, zSide);
      scene.add(seg);
      if (Math.abs(i) % 8 === 0) {
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.1, 4), matStone);
        cap.rotation.y = Math.PI / 4;
        cap.position.set(i, 3.9, zSide);
        scene.add(cap);
      }
    }
    for (const xSide of [-ARENA_HALF, ARENA_HALF]) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3.4, 4), matStone);
      seg.position.set(xSide, 1.7, i);
      scene.add(seg);
    }
  }
}
buildPerimeter();

// DAVE'S ABANDONED CABIN
const CABIN_X = 0;
const CABIN_Z = -24;
let cabinDoorPivot = null;
let cabinDoorOpen = false;
let cabinDoorBroken = false;
let cabinDoorCollider = null;
let daveGroup = null;
let daveJaw = null;
let daveHead = null;

function buildDavesCabin() {
  const cabin = new THREE.Group();
  cabin.position.set(CABIN_X, 0, CABIN_Z);
  scene.add(cabin);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(11, 0.3, 9), matWood);
  floor.position.set(0, 0.15, 0);
  cabin.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(11, 4.4, 0.5), matWood);
  backWall.position.set(0, 2.35, -4.25);
  cabin.add(backWall);
  addBoxCollider(CABIN_X, CABIN_Z - 4.25, 11, 0.7);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.4, 9), matWood);
  leftWall.position.set(-5.25, 2.35, 0);
  cabin.add(leftWall);
  addBoxCollider(CABIN_X - 5.25, CABIN_Z, 0.7, 9);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.4, 9), matWood);
  rightWall.position.set(5.25, 2.35, 0);
  cabin.add(rightWall);
  addBoxCollider(CABIN_X + 5.25, CABIN_Z, 0.7, 9);

  const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(4.3, 4.4, 0.5), matWood);
  frontLeft.position.set(-3.35, 2.35, 4.25);
  cabin.add(frontLeft);
  addBoxCollider(CABIN_X - 3.35, CABIN_Z + 4.25, 4.3, 0.7);

  const frontRight = new THREE.Mesh(new THREE.BoxGeometry(4.3, 4.4, 0.5), matWood);
  frontRight.position.set(3.35, 2.35, 4.25);
  cabin.add(frontRight);
  addBoxCollider(CABIN_X + 3.35, CABIN_Z + 4.25, 4.3, 0.7);

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.1, 0.55), matWood);
  lintel.position.set(0, 4.0, 4.25);
  cabin.add(lintel);

  const gableGeo = new THREE.BufferGeometry();
  const gableVerts = new Float32Array([
    -5.5, 4.5, 0,
     5.5, 4.5, 0,
     0.0, 7.1, 0
  ]);
  const gableUvs = new Float32Array([0, 0, 2, 0, 1, 1]);
  gableGeo.setAttribute('position', new THREE.BufferAttribute(gableVerts, 3));
  gableGeo.setAttribute('uv', new THREE.BufferAttribute(gableUvs, 2));
  gableGeo.computeVertexNormals();

  const doubleWoodMat = matWood.clone();
  doubleWoodMat.side = THREE.DoubleSide;

  const frontGable = new THREE.Mesh(gableGeo, doubleWoodMat);
  frontGable.position.set(0, 0, 4.25);
  cabin.add(frontGable);

  const backGable = new THREE.Mesh(gableGeo, doubleWoodMat);
  backGable.position.set(0, 0, -4.25);
  cabin.add(backGable);

  const atticFrame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.6), matDarkWood);
  atticFrame.position.set(0, 5.45, 4.25);
  const atticBoard1 = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.18, 0.68), matWood);
  atticBoard1.position.set(0, 5.45, 4.25);
  atticBoard1.rotation.z = 0.25;
  const atticBoard2 = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.18, 0.68), matWood);
  atticBoard2.position.set(0, 5.45, 4.25);
  atticBoard2.rotation.z = -0.32;
  cabin.add(atticFrame, atticBoard1, atticBoard2);

  const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.35, 10.2), matRoof);
  roofLeft.position.set(-2.95, 5.8, 0);
  roofLeft.rotation.z = 0.44;
  cabin.add(roofLeft);

  const roofRight = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.35, 10.2), matRoof);
  roofRight.position.set(2.95, 5.8, 0);
  roofRight.rotation.z = -0.44;
  cabin.add(roofRight);

  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 10.3), matDarkWood);
  ridgeBeam.position.set(0, 7.1, 0);
  cabin.add(ridgeBeam);

  for (const sideX of [-3.35, 3.35]) {
    const winHole = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.3, 0.56),
      new THREE.MeshBasicMaterial({ color: 0x09070c })
    );
    winHole.position.set(sideX, 2.3, 4.25);
    cabin.add(winHole);

    for (let b = 0; b < 3; b++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 0.64), matDarkWood);
      plank.position.set(sideX, 1.95 + b * 0.35, 4.25);
      plank.rotation.z = (b % 2 === 0 ? 0.14 : -0.18);
      cabin.add(plank);
    }
  }

  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.22, 2.2), matDarkWood);
  porchDeck.position.set(0, 0.11, 5.3);
  cabin.add(porchDeck);

  const postLeft = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.2, 0.28), matDarkWood);
  postLeft.position.set(-4.8, 2.2, 6.1);
  postLeft.rotation.z = 0.05;
  const postRight = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.2, 0.28), matDarkWood);
  postRight.position.set(4.8, 2.2, 6.1);
  postRight.rotation.z = -0.07;
  cabin.add(postLeft, postRight);

  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.55, 0.14), matDarkWood);
  signBoard.position.set(-3.35, 3.6, 4.65);
  signBoard.rotation.z = -0.16;
  cabin.add(signBoard);

  const fallenPlank = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.35), matDarkWood);
  fallenPlank.position.set(3.8, 0.26, 5.6);
  fallenPlank.rotation.y = 0.45;
  cabin.add(fallenPlank);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.5, 1.25, 7), matDarkWood);
  barrel.position.set(-4.3, 0.85, 5.4);
  cabin.add(barrel);

  // Cabin Door
  cabinDoorPivot = new THREE.Group();
  cabinDoorPivot.position.set(-1.15, 0.3, 4.25);
  const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.15, 0.22), matDarkWood);
  doorMesh.position.set(1.15, 1.58, 0);
  const doorBrace = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 0.28), matWood);
  doorBrace.position.set(1.15, 1.6, 0);
  doorBrace.rotation.z = 0.55;
  const knob = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.36), matRust);
  knob.position.set(2.0, 1.5, 0);
  doorMesh.add(doorBrace, knob);
  cabinDoorPivot.add(doorMesh);
  cabin.add(cabinDoorPivot);

  cabinDoorCollider = {
    minX: CABIN_X - 1.2,
    maxX: CABIN_X + 1.2,
    minZ: CABIN_Z + 3.9,
    maxZ: CABIN_Z + 4.6,
    isDoor: true
  };
  colliders.push(cabinDoorCollider);

  // Shop Counter
  const counter = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.15, 1.2), matWood);
  counter.position.set(0, 0.85, -1.6);
  cabin.add(counter);
  addBoxCollider(CABIN_X, CABIN_Z - 1.6, 5.6, 1.3);

  const counterSkull = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), matBone);
  counterSkull.position.set(-1.9, 1.62, -1.5);
  counterSkull.rotation.y = 0.4;
  cabin.add(counterSkull);

  // Dave the Skeleton Shopkeeper
  daveGroup = new THREE.Group();
  daveGroup.position.set(CABIN_X, 0.3, CABIN_Z - 2.9);
  scene.add(daveGroup);

  const coatMat = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x3b234a }));
  const scarfMat = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x8f2424 }));

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 1.4, 6), coatMat);
  torso.position.y = 1.15;
  daveGroup.add(torso);

  const shoulderL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.38), coatMat);
  shoulderL.position.set(-0.56, 1.68, 0);
  const shoulderR = shoulderL.clone();
  shoulderR.position.x = 0.56;
  daveGroup.add(shoulderL, shoulderR);

  for (let r = 0; r < 3; r++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.48), matBone);
    rib.position.set(0, 1.42 - r * 0.19, 0.08);
    daveGroup.add(rib);
  }
  const scarf = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.22, 6), scarfMat);
  scarf.position.y = 1.82;
  daveGroup.add(scarf);

  const daveArmL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.78, 0.15), matBone);
  daveArmL.position.set(-0.58, 1.28, 0.32);
  daveArmL.rotation.x = -0.85;
  const daveArmR = daveArmL.clone();
  daveArmR.position.x = 0.58;
  daveGroup.add(daveArmL, daveArmR);

  daveHead = new THREE.Group();
  daveHead.position.set(0, 2.22, 0);
  daveGroup.add(daveHead);

  const skull = new THREE.Mesh(new THREE.OctahedronGeometry(0.44, 0), matBone);
  daveHead.add(skull);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x2f7bff });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.1), eyeMat);
  eyeL.position.set(-0.15, 0.04, 0.36);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.15;
  daveHead.add(eyeL, eyeR);

  daveJaw = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.32), matBone);
  daveJaw.position.set(0, -0.32, 0.08);
  daveHead.add(daveJaw);

  const hatMat = applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x241811 }));
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.08, 7), hatMat);
  hatBrim.position.y = 0.32;
  const hatTop = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.72, 7), hatMat);
  hatTop.position.y = 0.68;
  hatTop.rotation.z = -0.08;
  const feather = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.18), scarfMat);
  feather.position.set(0.42, 0.65, -0.05);
  feather.rotation.z = -0.38;
  daveHead.add(hatBrim, hatTop, feather);
}
buildDavesCabin();

// HIDDEN GRAVESTONE (Looks identical to a normal gravestone except for the Baguette beside it!)
const SECRET_GRAVE_POS = new THREE.Vector3(14, 0, -12);
let worldBaguetteMesh = null;
let baguetteCollected = false;
let baguetteEaten = false;
let lastBaguetteEat = -1e9;

function buildHiddenGrave() {
  const gGroup = new THREE.Group();
  gGroup.position.copy(SECRET_GRAVE_POS);
  gGroup.rotation.y = -0.14;
  gGroup.rotation.z = 0.04;
  scene.add(gGroup);

  // Identical stone slab & rounded top as ordinary gravestones (no visible text or plaque!)
  const slab = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.75, 0.38), matStone);
  slab.position.y = 0.88;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.38, 6), matStone);
  top.rotation.x = Math.PI / 2;
  top.position.y = 1.75;
  gGroup.add(slab, top);

  const mound = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.22, 2.1),
    applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x2b1f16 }))
  );
  mound.position.set(0, 0.11, 1.35);
  gGroup.add(mound);

  // Collectible Baguette resting next to this gravestone
  worldBaguetteMesh = new THREE.Group();
  worldBaguetteMesh.position.set(SECRET_GRAVE_POS.x - 0.92, 0.38, SECRET_GRAVE_POS.z + 0.55);

  const bagBody = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.98, 6), matBaguette);
  bagBody.rotation.z = 0.35;
  bagBody.rotation.x = 0.18;
  const bagEnd1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), matBaguette);
  bagEnd1.position.set(-0.17, 0.46, 0.09);
  const bagEnd2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), matBaguette);
  bagEnd2.position.set(0.17, -0.46, -0.09);
  worldBaguetteMesh.add(bagBody, bagEnd1, bagEnd2);
  scene.add(worldBaguetteMesh);

  addBoxCollider(SECRET_GRAVE_POS.x, SECRET_GRAVE_POS.z, 1.2, 0.6);
  gravestones.push(new THREE.Vector3(SECRET_GRAVE_POS.x, 0, SECRET_GRAVE_POS.z + 1.4));
}
buildHiddenGrave();

// VARIED TREES & MAP DECORATIONS
function spawnTree(tx, tz, type) {
  const tGroup = new THREE.Group();
  tGroup.position.set(tx, 0, tz);

  if (type === 'pine') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 4.5, 6), matBark);
    trunk.position.y = 2.25;
    tGroup.add(trunk);
    for (let c = 0; c < 3; c++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.3 - c * 0.45, 2.8, 6), matPineFoliage);
      cone.position.y = 4.2 + c * 1.55;
      tGroup.add(cone);
    }
  } else if (type === 'birch') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.38, 6.2, 6), matBirchBark);
    trunk.position.y = 3.1;
    tGroup.add(trunk);
    const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 0), matAutumnFoliage);
    c1.position.set(0, 6.4, 0);
    const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 0), matAutumnFoliage);
    c2.position.set(-0.9, 5.4, 0.6);
    tGroup.add(c1, c2);
  } else if (type === 'dead') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.65, 5.2, 5), matBark);
    trunk.position.y = 2.6;
    trunk.rotation.z = 0.08;
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.4, 0.22), matBark);
    b1.position.set(-0.85, 4.4, 0);
    b1.rotation.z = 0.72;
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.0, 0.2), matBark);
    b2.position.set(0.8, 4.8, 0.2);
    b2.rotation.z = -0.68;
    tGroup.add(trunk, b1, b2);
  } else {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.75, 5.5, 6), matBark);
    trunk.position.y = 2.75;
    tGroup.add(trunk);
    const crown1 = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 0), matFoliage);
    crown1.position.set(0, 6.2, 0);
    const crown2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.9, 0), matFoliage);
    crown2.position.set(1.2, 5.1, 0.7);
    tGroup.add(crown1, crown2);
  }

  scene.add(tGroup);
  addBoxCollider(tx, tz, 1.2, 1.2);
}

function buildCemetery() {
  const maus = new THREE.Group();
  maus.position.set(25, 0, -6);
  scene.add(maus);
  const mBase = new THREE.Mesh(new THREE.BoxGeometry(7, 4.2, 8), matStone);
  mBase.position.y = 2.1;
  maus.add(mBase);
  const mRoof = new THREE.Mesh(new THREE.ConeGeometry(5.8, 2.8, 4), matRoof);
  mRoof.rotation.y = Math.PI / 4;
  mRoof.position.y = 5.6;
  maus.add(mRoof);
  addBoxCollider(25, -6, 7.2, 8.2);

  const graveSpots = [
    [-16, -12], [-22, -12], [-28, -12], [-16, -2], [-22, -2], [-28, -2],
    [-16, 8], [-22, 8], [-28, 8], [-16, 18], [-22, 18], [-28, 18],
    [14, 6], [20, 6], [26, 6], [14, 16], [20, 16], [26, 16],
    [-10, 24], [10, 24], [-24, 28], [24, 28]
  ];

  graveSpots.filter(([gx, gz]) => Math.hypot(gx + 31, gz - 21) > 14.5).forEach(([gx, gz], idx) => {
    const gGroup = new THREE.Group();
    gGroup.position.set(gx, 0, gz);
    gGroup.rotation.y = (Math.random() - 0.5) * 0.35;
    gGroup.rotation.z = (Math.random() - 0.5) * 0.14;

    if (idx % 3 === 0) {
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 0.35), matStone);
      vBar.position.y = 1.1;
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.4, 0.35), matStone);
      hBar.position.y = 1.55;
      gGroup.add(vBar, hBar);
    } else {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.75, 0.38), matStone);
      slab.position.y = 0.88;
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.38, 6), matStone);
      top.rotation.x = Math.PI / 2;
      top.position.y = 1.75;
      gGroup.add(slab, top);
    }

    const mound = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.22, 2.1),
      applyPS1Shader(new THREE.MeshLambertMaterial({ color: 0x2b1f16 }))
    );
    mound.position.set(0, 0.11, 1.35);
    gGroup.add(mound);

    scene.add(gGroup);
    addBoxCollider(gx, gz, 1.2, 0.6, {h: 0.9});
    gravestones.push(new THREE.Vector3(gx, 0, gz + 1.4));
  });

  const treeList = [
    [34, -28, 'pine'], [35, 12, 'oak'],
    [-32, 32, 'pine'], [-12, -33, 'pine'], [14, -32, 'oak'],
    [-22, -34, 'dead'], [24, -35, 'pine'], [-38, -14, 'pine'], [38, -16, 'dead'],
    [-18, 36, 'birch'], [18, 36, 'oak'],
    [-8, 37, 'pine'], [8, 37, 'dead'],  [29, -20, 'oak'],
    [-11, -18, 'dead'], [17, -22, 'birch']
  ];
  treeList.forEach(([tx, tz, type]) => spawnTree(tx, tz, type));

  const benchCoords = [[-7.5, 4, Math.PI / 2], [7.5, 12, -Math.PI / 2], [-7.5, -10, Math.PI / 2]];
  benchCoords.forEach(([bx, bz, rot]) => {
    const bench = new THREE.Group();
    bench.position.set(bx, 0, bz);
    bench.rotation.y = rot;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.7), matDarkWood);
    seat.position.y = 0.55;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 0.12), matDarkWood);
    back.position.set(0, 0.9, -0.3);
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.65), matStone);
    leg1.position.set(-0.95, 0.27, 0);
    const leg2 = leg1.clone();
    leg2.position.x = 0.95;
    bench.add(seat, back, leg1, leg2);
    scene.add(bench);
    addBoxCollider(bx, bz, 1.2, 1.2, {h: 0.8});
  });

  const rockSpots = [
    [-9, -18], [9, -19], [-12, 14], [11, 21], [29, 14], [-31, -6], [31, 2]
  ];
  rockSpots.forEach(([rx, rz], i) => {
    if (i % 2 === 0) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), matStone);
      rock.position.set(rx, 0.55, rz);
      rock.rotation.set(0.4, i, 0.2);
      scene.add(rock);
    } else {
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.8), matStone);
      ped.position.set(rx, 0.45, rz);
      const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.22, 0.7, 6), matRust);
      urn.position.set(rx, 1.25, rz);
      scene.add(ped, urn);
    }
    addBoxCollider(rx, rz, 1.1, 1.1, {h: 0.9});
  });

  for (const fx of [-13, 13]) {
    for (const fz of [-8, 2, 12]) {
      const fence = new THREE.Group();
      fence.position.set(fx, 0, fz);
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 3.6), matRust);
      railTop.position.y = 1.15;
      const railBot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 3.6), matRust);
      railBot.position.y = 0.35;
      fence.add(railTop, railBot);
      for (let b = -1.5; b <= 1.5; b += 0.5) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.35, 0.08), matRust);
        bar.position.set(0, 0.68, b);
        fence.add(bar);
      }
      scene.add(fence);
      addBoxCollider(fx, fz, 0.4, 3.6, {h: 1.1});
    }
  }
}
buildCemetery();
