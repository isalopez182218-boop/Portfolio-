/* The rotating module in 3D. Loaded by script.js when its chapter opens. */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/* Part names by the prefix they carry in the CAD export. */
const PARTS = [
  ['P1_', 'Back plate', 'Carries the ring rollers, the gearmotor and the ball-screw stage.'],
  ['P2_', 'Open ring gear', '72-tooth form with an open side, so the machine drops onto the cable.'],
  ['P3_', 'Front plate', 'Holds the front row of ring rollers. Shown see-through.'],
  ['P4_', 'Pinion, 14 teeth', 'Two pinions linked by a belt, so one is always in mesh while the gap passes the other.'],
  ['P5', 'Tool bracket', 'Bolted to the ring. Carries the swing arm.'],
  ['P6_', 'Swing arm', 'Carries the spindle motor and cutting wheel.'],
  ['P7_', 'Depth eye', 'Connects the depth screw to the swing arm.'],
  ['P8_', 'Follower wheel', 'Rides on the cable, so depth is measured from the cable itself.'],
  ['P9_', 'Roller bushing', 'Spaces a V-groove roller off the plate.'],
  ['P10', 'Motor bracket', 'Holds the ring gearmotor.'],
  ['P11', 'Bearing block', 'Holds the linear bearings.'],
  ['P12', 'Nut adapter', 'Joins the ball-screw nut to the back plate.'],
  ['C_spindle', 'Spindle motor', 'Drives the cutting wheel through a belt.'],
  ['C_wheel', 'Cutting wheel', 'Replaced by a carbide insert in the current head.'],
  ['C_belt', 'Drive belt', 'GT2 timing belt.'],
  ['C_roller', 'V-groove roller', 'Ten rollers hold the ring on its rib.'],
  ['C_JGA25', 'Ring gearmotor', 'Drives the left pinion.'],
  ['C_ballscrew', 'Ball screw', 'Moves the ring along the cable.'],
  ['C_SFU', 'Ball-screw nut', ''],
  ['C_LM', 'Linear bearing', 'Rides the guide rod.'],
  ['C_rod', 'Guide rod', ''],
  ['C_hall', 'Home sensor', 'Finds the ring position for loading.'],
  ['C_685', 'Pinion bearing', ''],
  ['C_', 'Hardware', ''],
  ['cable', 'Cable, 2 in', 'The largest cable in the requirement.'],
];
const ON_RING = /^(P2_|P5|P6_|P7_|P8_|C_spindle|C_motor_pulley|C_arbor|C_belt_GT2_110|C_bearing|C_wheel|C_pin_|C_pivot|C_depth_rod|C_nut_M5|C_magnet)/;
const LEFT = /^(P4_pinion_L|C_pulley_L|C_shaft_L)/;
const RIGHT = /^(P4_pinion_R|C_pulley_R|C_shaft_R)/;

const tone = (name) =>
  /^P2_/.test(name) ? 0xf2701f :
  /^P4_/.test(name) ? 0xf2701f :
  /^P/.test(name) ? 0xe4e4e4 :
  /(spindle|JGA25|belt)/.test(name) ? 0x3b3b3b : 0xacacac;

export async function start(root) {
  const canvas = root.querySelector('canvas');
  const state = root.querySelector('.model-state');
  const bar = root.querySelector('.model-bar');
  const [title, detail] = root.querySelectorAll('.part b, .part span');
  const slider = root.querySelector('input');
  const reset = root.querySelector('button');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.005, 5);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 0.2;
  controls.maxDistance = 1.1;

  scene.add(new THREE.HemisphereLight(0xffffff, 0x808080, 2.7));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(0.6, 1, 0.8);
  scene.add(key);

  const { scene: machine } = await new GLTFLoader().loadAsync(root.dataset.model);
  machine.updateMatrixWorld(true);

  /* The ring turns about its thinnest dimension. */
  const ringBox = new THREE.Box3().setFromObject(machine.getObjectByName('P2_ring_gear'));
  const size = ringBox.getSize(new THREE.Vector3()).toArray();
  const axisIndex = size.indexOf(Math.min(...size));
  const axis = new THREE.Vector3().setComponent(axisIndex, 1);
  const pivot = { ring: new THREE.Group(), left: new THREE.Group(), right: new THREE.Group() };
  scene.add(machine, pivot.ring, pivot.left, pivot.right);
  const center = (name) => new THREE.Box3().setFromObject(machine.getObjectByName(name)).getCenter(new THREE.Vector3()).setComponent(axisIndex, 0);
  pivot.left.position.copy(center('P4_pinion_L'));
  pivot.right.position.copy(center('P4_pinion_R'));

  const nameOf = (mesh) => {
    for (let node = mesh; node; node = node.parent) if (/^(P\d|C_)/.test(node.name)) return node.name;
    return mesh.name;
  };
  const line = new THREE.LineBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.55 });
  const meshes = [];
  machine.traverse((node) => { if (node.isMesh) meshes.push(node); });
  for (const mesh of meshes) {
    const name = nameOf(mesh);
    mesh.userData.part = name;
    mesh.material = new THREE.MeshStandardMaterial({ color: tone(name), roughness: 0.62, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    mesh.userData.base = mesh.material.color.clone();
    if (/^P3_/.test(name)) Object.assign(mesh.material, { transparent: true, opacity: 0.16, depthWrite: false });
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 28), line);
    edges.raycast = () => {};
    mesh.add(edges);
  }
  for (const mesh of meshes) {
    const name = mesh.userData.part;
    if (ON_RING.test(name)) pivot.ring.attach(mesh);
    else if (LEFT.test(name)) pivot.left.attach(mesh);
    else if (RIGHT.test(name)) pivot.right.attach(mesh);
  }

  const bounds = new THREE.Box3().setFromObject(machine).union(ringBox);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.0254, 0.0254, 0.2, 72), new THREE.MeshStandardMaterial({ color: 0x6a6a6a, roughness: 0.8 }));
  cable.userData = { part: 'cable', base: cable.material.color.clone() };
  cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
  cable.position.setComponent(axisIndex, (bounds.min.getComponent(axisIndex) + bounds.max.getComponent(axisIndex)) / 2 + 0.025);
  scene.add(cable);
  meshes.push(cable);

  const target = ringBox.getCenter(new THREE.Vector3()).setComponent(axisIndex === 0 ? 1 : 0, 0);
  const radius = bounds.getBoundingSphere(new THREE.Sphere()).radius;
  const up = axisIndex === 1 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3().crossVectors(up, axis).normalize();
  camera.up.copy(up);
  let dirty = true;
  const home = () => {
    const direction = axis.clone().addScaledVector(side, -0.75).addScaledVector(up, 0.5).normalize();
    camera.position.copy(target).addScaledVector(direction, radius * 2.9);
    controls.target.copy(target);
    controls.update();
    dirty = true;
  };
  const turn = (degrees) => {
    const angle = THREE.MathUtils.degToRad(degrees);
    pivot.ring.setRotationFromAxisAngle(axis, angle);
    pivot.left.setRotationFromAxisAngle(axis, -angle * 72 / 14);
    pivot.right.setRotationFromAxisAngle(axis, -angle * 72 / 14);
    dirty = true;
  };
  home();
  slider.addEventListener('input', () => turn(Number(slider.value)));
  reset.addEventListener('click', () => { slider.value = 0; turn(0); home(); });

  /* Point at a part, or tap it, to read its name. */
  const ray = new THREE.Raycaster();
  let named = null;
  const pick = (event) => {
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2), camera);
    const name = ray.intersectObjects(meshes, false)[0]?.object.userData.part || null;
    if (name === named) return;
    named = name;
    for (const mesh of meshes) {
      mesh.material.color.copy(mesh.userData.base);
      if (name && mesh.userData.part === name) mesh.material.color.lerp(new THREE.Color(0xffffff), 0.45);
    }
    const [, label, note] = name ? PARTS.find(([prefix]) => name.startsWith(prefix)) || ['', 'Hardware', ''] : ['', 'Point at a part', ''];
    title.textContent = label;
    detail.textContent = note;
    dirty = true;
  };
  let down = null;
  canvas.addEventListener('pointermove', (event) => { if (event.pointerType === 'mouse' && !event.buttons) pick(event); });
  canvas.addEventListener('pointerdown', (event) => { down = [event.clientX, event.clientY]; });
  canvas.addEventListener('pointerup', (event) => { if (down && Math.hypot(event.clientX - down[0], event.clientY - down[1]) < 5) pick(event); down = null; });
  canvas.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: -0.12, ArrowRight: 0.12 }[event.key];
    if (!step) return;
    event.preventDefault();
    camera.position.sub(controls.target).applyAxisAngle(up, step).add(controls.target);
    controls.update();
    dirty = true;
  });
  controls.addEventListener('change', () => { dirty = true; });

  const fit = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = width < height ? 40 : 28;
    camera.updateProjectionMatrix();
    dirty = true;
  };
  new ResizeObserver(fit).observe(canvas);
  fit();

  renderer.setAnimationLoop(() => {
    if (!canvas.offsetParent) return;
    controls.update();
    if (dirty) { renderer.render(scene, camera); dirty = false; }
  });
  state.hidden = true;
  bar.hidden = false;
}
