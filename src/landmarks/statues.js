// Loads statue models (.glb files) and stands them on their bases.
// A statue whose file is missing is simply skipped: its base stays empty.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { STATUE_SPOTS } from './statue-spots.js';

async function loadOne(spot, loader) {
  const response = await fetch(spot.file);
  if (!response.ok) return null;
  const data = await response.arrayBuffer();
  // A real .glb file starts with the letters "glTF". (A missing file can come
  // back as a web page instead, which this check catches.)
  if (new TextDecoder().decode(data.slice(0, 4)) !== 'glTF') return null;
  const gltf = await loader.parseAsync(data, '');
  const model = gltf.scene;

  // Scale to the statue's real height, center it, and stand it on its base
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const scale = spot.height / size.y;
  const center = box.getCenter(new THREE.Vector3());
  model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  model.scale.setScalar(scale);
  const holder = new THREE.Group();
  holder.name = `statue: ${spot.name}`;
  holder.add(model);
  holder.position.set(spot.x, spot.top, spot.z);
  holder.rotation.y = spot.turned ? 0 : spot.facing + spot.modelFront; // files from build-statues.mjs already face the right way
  return holder;
}

// Returns the statues that loaded: [{ spot, object }]
export async function loadStatues() {
  const loader = new GLTFLoader();
  const loaded = [];
  for (const spot of Object.values(STATUE_SPOTS)) {
    try {
      const object = await loadOne(spot, loader);
      if (object) loaded.push({ spot, object });
      else console.info(`Statue model not found (${spot.file}); the ${spot.name} base is shown without its statue.`);
    } catch (error) {
      console.error(`The ${spot.name} model could not be loaded.`, error);
    }
  }
  return loaded;
}
