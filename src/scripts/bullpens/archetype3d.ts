import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import type { ArchetypeData } from './archetypes';

type Vec3 = [number, number, number];

const SCALE = 1.4;
const clamp = (v: number) => Math.max(-3, Math.min(5, v)) * SCALE;
const toScene = (f: Vec3) => new THREE.Vector3(clamp(f[0]), clamp(f[1]), clamp(f[2]));

export function createArchetypeScene(
  container: HTMLElement,
  data: ArchetypeData,
  colorsFor: (k: number) => string[],
  onIteration: (iteration: number, total: number) => void,
) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const labels = new CSS2DRenderer();
  labels.domElement.className = 'scene-labels';
  container.appendChild(labels.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(7.5, 5, 9.5);
  const target = new THREE.Vector3(1, 1, 0);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(target);
  controls.enableDamping = !reduce;
  controls.enableZoom = false;
  controls.autoRotate = !reduce;
  controls.autoRotateSpeed = 0.6;
  controls.addEventListener('start', () => (controls.autoRotate = false));

  const ink = getComputedStyle(container).getPropertyValue('--color-text-muted').trim() || '#999';
  const axisMat = new THREE.LineBasicMaterial({ color: ink, transparent: true, opacity: 0.5 });
  const axes: [Vec3, string][] = [
    [[1, 0, 0], 'Pressure'],
    [[0, 1, 0], 'Uncertainty'],
    [[0, 0, 1], 'Competitiveness'],
  ];
  for (const [dir, name] of axes) {
    const a = new THREE.Vector3(...dir).multiplyScalar(-3 * SCALE);
    const b = new THREE.Vector3(...dir).multiplyScalar(5 * SCALE);
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), axisMat));
    const tag = document.createElement('span');
    tag.className = 'scene-axis';
    tag.textContent = `${name} →`;
    const obj = new CSS2DObject(tag);
    obj.position.copy(b);
    scene.add(obj);
  }

  const n = data.z.length;
  const positions = new Float32Array(n * 3);
  data.z.forEach((p, i) => toScene(p).toArray(positions, i * 3));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const colorAttr = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
  geometry.setAttribute('color', colorAttr);
  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ size: 0.12, vertexColors: true, transparent: true, opacity: 0.75, sizeAttenuation: true }),
  );
  scene.add(points);

  const centroidGroup = new THREE.Group();
  scene.add(centroidGroup);
  const sphere = new THREE.SphereGeometry(0.22, 24, 16);

  let history: Vec3[][] = [];
  let palette: THREE.Color[] = [];
  let frame = 0;
  let playing = false;
  let lastStep = 0;
  let raf = 0;

  const paint = (centroids: Vec3[]) => {
    const z = data.z;
    for (let i = 0; i < n; i++) {
      let best = 0;
      let bd = Infinity;
      for (let k = 0; k < centroids.length; k++) {
        const c = centroids[k];
        const d = (z[i][0] - c[0]) ** 2 + (z[i][1] - c[1]) ** 2 + (z[i][2] - c[2]) ** 2;
        if (d < bd) (bd = d), (best = k);
      }
      palette[best].toArray(colorAttr.array as Float32Array, i * 3);
    }
    colorAttr.needsUpdate = true;
    centroidGroup.children.forEach((m, k) => m.position.copy(toScene(centroids[k])));
  };

  const setK = (k: number) => {
    const run = data.runs[k];
    history = run.history;
    palette = colorsFor(k).map((c) => new THREE.Color(c));
    centroidGroup.clear();
    palette.forEach((c) => {
      const mesh = new THREE.Mesh(sphere, new THREE.MeshBasicMaterial({ color: c }));
      const ring = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 24, 16),
        new THREE.MeshBasicMaterial({ color: ink, wireframe: true, transparent: true, opacity: 0.6 }),
      );
      mesh.add(ring);
      centroidGroup.add(mesh);
    });
    replay();
  };

  const replay = () => {
    frame = 0;
    if (reduce) {
      frame = history.length - 1;
      playing = false;
    } else {
      playing = true;
    }
    paint(history[frame]);
    onIteration(frame, history.length - 1);
  };

  const resize = () => {
    const { width, height } = container.getBoundingClientRect();
    renderer.setSize(width, height);
    labels.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  let visible = true;
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(container);

  const tick = (t: number) => {
    raf = requestAnimationFrame(tick);
    if (!visible) return;
    if (playing && t - lastStep > 180) {
      lastStep = t;
      frame = Math.min(frame + 1, history.length - 1);
      paint(history[frame]);
      onIteration(frame, history.length - 1);
      if (frame === history.length - 1) playing = false;
    }
    controls.update();
    renderer.render(scene, camera);
    labels.render(scene, camera);
  };
  raf = requestAnimationFrame(tick);

  return {
    setK,
    replay,
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      renderer.dispose();
    },
  };
}
