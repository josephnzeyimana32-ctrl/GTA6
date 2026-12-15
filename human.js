import * as THREE from 'three';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

/**
 * REALWORLD Human Character System
 *
 * Loads a separately supplied, rigged human GLB model.
 * Supports skeletal animation clips named with idle/walk/run (case-insensitive),
 * optional facial morph targets, shadow setup, and simple character movement.
 *
 * IMPORTANT: This JavaScript is the character loader/controller. It does not
 * contain a photorealistic human mesh. Supply a licensed player.glb asset.
 */
export class RealHuman {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.options = {
      modelUrl: './assets/models/player.glb',
      heightMeters: 1.75,
      position: new THREE.Vector3(0, 0, 0),
      yaw: Math.PI,
      ...options
    };
    this.root = new THREE.Group();
    this.root.position.copy(this.options.position);
    this.root.rotation.y = this.options.yaw;
    this.scene.add(this.root);

    this.mixer = null;
    this.actions = {};
    this.activeAction = null;
    this.model = null;
    this.morphTargets = [];
    this.loaded = false;
    this.error = null;
  }

  async load() {
    const loader = new GLTFLoader();
    try {
      const gltf = await new Promise((resolve, reject) => {
        loader.load(this.options.modelUrl, resolve, undefined, reject);
      });

      this.model = gltf.scene;
      this.model.traverse((node) => {
        if (!node.isMesh) return;
        node.castShadow = true;
        node.receiveShadow = true;

        const materials = Array.isArray(node.material) ? node.material : [node.material];
        for (const material of materials) {
          if (!material) continue;
          // Preserve texture maps supplied with the model; use physically based shading.
          if ('roughness' in material && material.roughness == null) material.roughness = 0.78;
          if ('metalness' in material && material.metalness == null) material.metalness = 0.0;
          material.needsUpdate = true;
        }

        if (node.morphTargetDictionary && node.morphTargetInfluences) {
          this.morphTargets.push({
            mesh: node,
            dictionary: node.morphTargetDictionary,
            influences: node.morphTargetInfluences
          });
        }
      });

      // Normalize model height to the configured human height.
      const bounds = new THREE.Box3().setFromObject(this.model);
      const size = new THREE.Vector3();
      bounds.getSize(size);
      const currentHeight = size.y || 1;
      const scale = this.options.heightMeters / currentHeight;
      this.model.scale.setScalar(scale);

      // Center the model horizontally and place its feet at y=0.
      const scaledBounds = new THREE.Box3().setFromObject(this.model);
      const center = new THREE.Vector3();
      scaledBounds.getCenter(center);
      this.model.position.x -= center.x;
      this.model.position.z -= center.z;
      this.model.position.y -= scaledBounds.min.y;

      this.root.add(this.model);

      if (gltf.animations?.length) {
        this.mixer = new THREE.AnimationMixer(this.model);
        for (const clip of gltf.animations) {
          const name = clip.name.toLowerCase();
          if (name.includes('idle')) this.actions.idle = this.mixer.clipAction(clip);
          if (name.includes('walk')) this.actions.walk = this.mixer.clipAction(clip);
          if (name.includes('run')) this.actions.run = this.mixer.clipAction(clip);
          if (name.includes('jump')) this.actions.jump = this.mixer.clipAction(clip);
        }
        const first = this.actions.idle || gltf.animations[0];
        this.play(first === gltf.animations[0] && !this.actions.idle
          ? this.mixer.clipAction(first)
          : first);
      }

      this.loaded = true;
      return this;
    } catch (error) {
      this.error = error;
      throw new Error(
        `Could not load human model at ${this.options.modelUrl}. ` +
        `Check that player.glb exists at that exact path and is a valid GLB. ` +
        `Original error: ${error.message || error}`
      );
    }
  }

  play(action, fade = 0.18) {
    if (!action || action === this.activeAction) return;
    action.reset().fadeIn(fade).play();
    if (this.activeAction) this.activeAction.fadeOut(fade);
    this.activeAction = action;
  }

  setMovement(mode = 'idle') {
    if (!this.mixer) return;
    const action = this.actions[mode] || this.actions.idle;
    if (action) this.play(action);
  }

  setFace(expression, amount = 1) {
    // Works only when the supplied model includes compatible facial morph targets.
    const aliases = {
      blink: ['blink', 'eye_blink'],
      smile: ['smile', 'mouth_smile'],
      frown: ['frown', 'brow_down'],
      jawOpen: ['jaw_open', 'mouth_open']
    };
    const names = aliases[expression] || [expression];
    for (const target of this.morphTargets) {
      for (const name of names) {
        const key = Object.keys(target.dictionary).find(
          k => k.toLowerCase() === name.toLowerCase()
        );
        if (key !== undefined) {
          const index = target.dictionary[key];
          target.influences[index] = THREE.MathUtils.clamp(amount, 0, 1);
        }
      }
    }
  }

  setPosition(x, y, z) {
    this.root.position.set(x, y, z);
  }

  setRotation(yaw) {
    this.root.rotation.y = yaw;
  }

  update(deltaSeconds) {
    if (this.mixer) this.mixer.update(deltaSeconds);
  }

  dispose() {
    this.scene.remove(this.root);
    this.root.traverse((node) => {
      if (!node.isMesh) return;
      node.geometry?.dispose();
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      materials.forEach(material => material?.dispose());
    });
  }
}
