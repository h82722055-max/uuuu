/* =========================================================
   SUMMIT — procedural 3D watch, built from primitives
   (no external model files — everything is generated here)
========================================================= */

const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0, 9);

/* ---------------- lighting ---------------- */
scene.add(new THREE.AmbientLight(0xfff6e8, 0.55));

const key = new THREE.DirectionalLight(0xfff2df, 1.4);
key.position.set(4, 6, 6);
scene.add(key);

const rim = new THREE.DirectionalLight(0xdfe6ff, 1.1);
rim.position.set(-6, -2, -4);
scene.add(rim);

const fill = new THREE.PointLight(0xffffff, 0.5);
fill.position.set(-3, 3, 5);
scene.add(fill);

/* ---------------- materials ---------------- */
const palette = {
  steel: { metal: 0xb9bdc4, dark: 0x82868f },
  onyx:  { metal: 0x2b2b2d, dark: 0x141415 },
  gold:  { metal: 0xc9a24d, dark: 0x8a6c2c },
};

function metalMat(hex) {
  return new THREE.MeshStandardMaterial({ color: hex, metalness: 0.92, roughness: 0.28 });
}

const metalMeshes = []; // meshes whose color swaps with material selection

const caseMat = metalMat(palette.steel.metal);
const darkMat = metalMat(palette.steel.dark);
const dialMat = new THREE.MeshStandardMaterial({ color: 0x121212, metalness: 0.4, roughness: 0.5 });
const crystalMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff, metalness: 0, roughness: 0.05, transmission: 0.9,
  transparent: true, opacity: 0.35, thickness: 0.2,
});
const handMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, metalness: 0.6, roughness: 0.3 });
const accentMat = new THREE.MeshStandardMaterial({ color: 0xb5322a, metalness: 0.3, roughness: 0.4 });

/* ---------------- watch group ---------------- */
const watch = new THREE.Group();
scene.add(watch);

const caseGroup = new THREE.Group();
watch.add(caseGroup);

// case body — openEnded (true) so it's a hollow ring, not a solid capped
// cylinder: otherwise the front cap sits in front of the dial and hides it
const caseBody = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.98, 0.42, 64, 1, true), caseMat);
caseBody.rotation.x = Math.PI / 2;
caseGroup.add(caseBody);
metalMeshes.push(caseBody);

// bezel ring
const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.93, 0.08, 16, 64), caseMat);
bezel.position.z = 0.22;
caseGroup.add(bezel);
metalMeshes.push(bezel);

// dial + crystal
const dial = new THREE.Mesh(new THREE.CircleGeometry(0.8, 64), dialMat);
dial.position.z = 0.19;
caseGroup.add(dial);

const crystal = new THREE.Mesh(new THREE.CircleGeometry(0.88, 64), crystalMat);
crystal.position.z = 0.27;
caseGroup.add(crystal);

// hour markers
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * Math.PI * 2;
  const r = 0.66;
  const tall = i % 3 === 0;
  const marker = new THREE.Mesh(
    new THREE.BoxGeometry(tall ? 0.05 : 0.03, tall ? 0.14 : 0.08, 0.02),
    handMat
  );
  marker.position.set(Math.sin(a) * r, Math.cos(a) * r, 0.2);
  marker.rotation.z = -a;
  caseGroup.add(marker);
}

// hands (pivoted at the dial centre)
function makeHand(length, width, mat, z) {
  const geo = new THREE.BoxGeometry(width, length, 0.015);
  geo.translate(0, length / 2, 0);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.z = z;
  return mesh;
}
const hourHand = makeHand(0.36, 0.05, handMat, 0.21);
const minHand = makeHand(0.56, 0.035, handMat, 0.215);
const secHand = makeHand(0.6, 0.012, accentMat, 0.22);
caseGroup.add(hourHand, minHand, secHand);

// crown
const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 24), caseMat);
crown.rotation.z = Math.PI / 2;
crown.position.set(1.06, 0, 0);
caseGroup.add(crown);
metalMeshes.push(crown);

// lugs
const lugPositions = [
  [-0.42, 0.86], [0.42, 0.86], [-0.42, -0.86], [0.42, -0.86],
];
lugPositions.forEach(([x, y]) => {
  const lug = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.16), caseMat);
  lug.position.set(x, y, 0);
  caseGroup.add(lug);
  metalMeshes.push(lug);
});

/* ---------------- bracelet ---------------- */
function buildStrand(fromY, dir) {
  const group = new THREE.Group();
  const pts = [
    new THREE.Vector3(0, fromY, 0),
    new THREE.Vector3(0, fromY + dir * 0.9, -0.15),
    new THREE.Vector3(0, fromY + dir * 2.1, -0.55),
    new THREE.Vector3(0, fromY + dir * 3.4, -1.1),
    new THREE.Vector3(0, fromY + dir * 4.6, -1.55),
  ];
  const curve = new THREE.CatmullRomCurve3(pts);
  const linkCount = 11;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < linkCount; i++) {
    const t = i / (linkCount - 1);
    const p = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const linkGeo = new THREE.BoxGeometry(0.62 - t * 0.1, 0.16, 0.22, 2, 1, 1);
    // slight barrel edge for polish
    const link = new THREE.Mesh(linkGeo, i % 2 === 0 ? caseMat : darkMat);
    dummy.position.copy(p);
    dummy.lookAt(p.clone().add(tangent));
    link.quaternion.copy(dummy.quaternion);
    link.position.copy(p);
    group.add(link);
    metalMeshes.push(link);
  }
  return group;
}
const braceletTop = buildStrand(0.86, 1);
const braceletBottom = buildStrand(-0.86, -1);
watch.add(braceletTop, braceletBottom);

watch.scale.setScalar(1.9);

/* =========================================================
   Scroll choreography
========================================================= */
const SECTIONS = 5;
const panels = [...document.querySelectorAll('.panel')];
const dots = [...document.querySelectorAll('.dot')];
const progressFill = document.getElementById('progressFill');

// camera / rotation targets per section (index 0..4)
const shots = [
  { pos: [0, 0, 9],    rot: [0.15, 0.5, 0],  wpos:[0,0,0] },              // hero
  { pos: [1.6, 0.2, 5.4], rot: [0.35, 1.9, 0.15], wpos:[0,0,0] },         // contours (profile-ish)
  { pos: [0.2, -1.4, 4.6], rot: [-0.55, 3.4, 0], wpos:[0,0.4,0] },        // bracelet close
  { pos: [0, 0.05, 4.2],  rot: [0.05, 6.4, 0], wpos:[0,0,0] },            // material — front on
  { pos: [-1.8, 0.6, 6.4], rot: [0.2, -2.0, -0.05], wpos:[0,0,0] },       // closing
];

let scrollProgress = 0; // 0..1 across whole page
let currentSection = 0;

function updateScroll() {
  const max = document.body.scrollHeight - window.innerHeight;
  scrollProgress = max > 0 ? window.scrollY / max : 0;
  const raw = scrollProgress * (SECTIONS - 1);
  currentSection = Math.round(raw);
  progressFill.style.height = `${scrollProgress * 100}%`;

  dots.forEach((d, i) => d.classList.toggle('active', i === currentSection));
  panels.forEach((p, i) => p.classList.toggle('in-view', i === currentSection));
}
window.addEventListener('scroll', updateScroll, { passive: true });

/* dot navigation */
dots.forEach((d) => {
  d.addEventListener('click', () => {
    const i = Number(d.dataset.i);
    const max = document.body.scrollHeight - window.innerHeight;
    window.scrollTo({ top: (i / (SECTIONS - 1)) * max, behavior: 'smooth' });
  });
});

/* material swatches */
let targetPalette = palette.steel;
document.querySelectorAll('.swatch').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.swatch').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    targetPalette = palette[btn.dataset.mat];
  });
});

/* =========================================================
   Render loop
========================================================= */
const clock = new THREE.Clock();
const tmpColorA = new THREE.Color();
const tmpColorB = new THREE.Color();

function lerp(a, b, t) { return a + (b - a) * t; }

function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();
  const raw = scrollProgress * (SECTIONS - 1);
  const idx = Math.min(SECTIONS - 2, Math.floor(raw));
  const localT = raw - idx;
  const a = shots[idx];
  const b = shots[Math.min(SECTIONS - 1, idx + 1)];

  const smooth = localT * localT * (3 - 2 * localT); // smoothstep

  camera.position.x = lerp(a.pos[0], b.pos[0], smooth);
  camera.position.y = lerp(a.pos[1], b.pos[1], smooth);
  camera.position.z = lerp(a.pos[2], b.pos[2], smooth);

  watch.rotation.x = lerp(a.rot[0], b.rot[0], smooth) + Math.sin(t * 0.25) * 0.02;
  watch.rotation.y = lerp(a.rot[1], b.rot[1], smooth) + t * 0.05;
  watch.rotation.z = lerp(a.rot[2], b.rot[2], smooth);

  watch.position.x = lerp(a.wpos[0], b.wpos[0], smooth);
  watch.position.y = lerp(a.wpos[1], b.wpos[1], smooth) + Math.sin(t * 0.6) * 0.03;
  watch.position.z = lerp(a.wpos[2], b.wpos[2], smooth);

  camera.lookAt(0, 0, 0);

  // live hands
  secHand.rotation.z = -t * 0.5;
  minHand.rotation.z = -t * 0.02;
  hourHand.rotation.z = -t * 0.0018;

  // material lerp
  tmpColorA.set(targetPalette.metal);
  tmpColorB.set(targetPalette.dark);
  caseMat.color.lerp(tmpColorA, 0.06);
  darkMat.color.lerp(tmpColorB, 0.06);

  renderer.render(scene, camera);
}
animate();

/* resize */
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* boot */
window.addEventListener('load', () => {
  updateScroll();
  panels[0].classList.add('in-view');
  setTimeout(() => document.getElementById('veil').classList.add('hide'), 900);
});

