/**
 * ALPINE LAB 3D — Three.js WebGL PBR Equipment & Exploded View Renderer
 * Real-time 360° OrbitControls + smooth Exploded View separating
 * Base, Steel Edges, Wood Core, Topsheet, and Bindings for Ski & Snowboard.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class Equipment3DRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.discipline = 'snowboard';
    this.exploded = false;
    this.explodeProgress = 0;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#101922');

    this.camera = new THREE.PerspectiveCamera(40, 16 / 10, 0.1, 40);
    this.camera.position.set(1.9, 1.35, 2.3);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 1.4;
    this.controls.minDistance = 1.6;
    this.controls.maxDistance = 6.0;

    const hemi = new THREE.HemisphereLight('#dce8ed', '#1e2f3d', 1.3);
    const key = new THREE.DirectionalLight('#ffffff', 2.0);
    key.position.set(3, 5, 4);
    const rim = new THREE.DirectionalLight('#65c9d5', 1.1);
    rim.position.set(-4, 2, -3);
    this.scene.add(hemi, key, rim);

    const grid = new THREE.GridHelper(6, 12, '#344858', '#1e2f3c');
    grid.position.y = -0.65;
    this.scene.add(grid);

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this._buildLayers();
    this._lastW = 0;
    this._lastH = 0;
  }

  _buildLayers() {
    this.layers = {};
    const makeLayer = (color, opts = {}) => {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(1, 0.024, 2.2),
        new THREE.MeshStandardMaterial({ color, ...opts })
      );
      this.root.add(mesh);
      return mesh;
    };

    this.layers.base = makeLayer('#0f172a', { roughness: 0.25, metalness: 0.2 });
    this.layers.edges = makeLayer('#65c9d5', { roughness: 0.15, metalness: 0.85, wireframe: false });
    this.layers.core = makeLayer('#b45309', { roughness: 0.65, metalness: 0.05 });
    this.layers.topsheet = makeLayer('#263747', { roughness: 0.3, metalness: 0.35 });

    this.bindingsGroup = new THREE.Group();
    const bindMat = new THREE.MeshStandardMaterial({ color: '#e66b3d', roughness: 0.35, metalness: 0.3 });
    this.bind1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.22), bindMat);
    this.bind2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.22), bindMat);
    this.bindingsGroup.add(this.bind1, this.bind2);
    this.root.add(this.bindingsGroup);
  }

  render(dt) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const w = Math.floor(rect.width);
    const h = Math.floor(rect.height);
    if (w !== this._lastW || h !== this._lastH) {
      this._lastW = w;
      this._lastH = h;
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }

    const targetExp = this.exploded ? 1 : 0;
    this.explodeProgress += (targetExp - this.explodeProgress) * Math.min(1, dt * 6);
    const exp = this.explodeProgress;

    const isBoard = this.discipline === 'snowboard';
    const wScale = isBoard ? 0.42 : 0.16;

    this.layers.base.scale.set(wScale, 1, 1);
    this.layers.edges.scale.set(wScale * 1.06, 0.7, 1.01);
    this.layers.core.scale.set(wScale * 0.94, 1.15, 0.96);
    this.layers.topsheet.scale.set(wScale, 1, 1);

    this.layers.base.position.y = -0.34 * exp - 0.03;
    this.layers.edges.position.y = -0.14 * exp - 0.01;
    this.layers.core.position.y = 0.08 * exp + 0.01;
    this.layers.topsheet.position.y = 0.28 * exp + 0.035;

    this.bindingsGroup.position.y = 0.42 * exp + 0.075;
    if (isBoard) {
      this.bind1.visible = true;
      this.bind2.visible = true;
      this.bind1.position.set(0, 0, 0.46);
      this.bind1.rotation.y = 0.25;
      this.bind1.scale.set(1, 1, 1);
      this.bind2.position.set(0, 0, -0.46);
      this.bind2.rotation.y = -0.2;
      this.bind2.scale.set(1, 1, 1);
    } else {
      this.bind1.visible = true;
      this.bind2.visible = false;
      this.bind1.position.set(0, 0, 0);
      this.bind1.rotation.y = 0;
      this.bind1.scale.set(0.48, 1, 2.2);
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
