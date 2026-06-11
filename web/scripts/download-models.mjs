import { mkdir, writeFile } from 'fs/promises';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dir = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dir, '..', 'public', 'models');

const MODELS = {
  'player.glb': 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/models/gltf/Soldier.glb',
  'fox.glb': 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Fox/glTF-Binary/Fox.glb',
  // Boss uses same rig; rendered larger + nine-tail decor in-game
  'boss_fox.glb': 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Fox/glTF-Binary/Fox.glb',
  // Lake turtle uses procedural model in-game; placeholder for future glTF swap
  'turtle.glb': 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Duck/glTF-Binary/Duck.glb',
};

await mkdir(OUT, { recursive: true });

for (const [name, url] of Object.entries(MODELS)) {
  console.log(`Downloading ${name}...`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed ${url}: ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const dest = join(OUT, name);
  await writeFile(dest, buf);
  console.log(`  -> ${dest} (${(buf.length / 1024).toFixed(0)} KB)`);
}

console.log('Done.');
