import {version} from '../package.json';

// Each loader owns its decoded asset for the session. Release the encoded
// source as soon as it is consumed, including audio first used during play.
function unpack(path) {
  const node = document.querySelector(`script[data-asset="${path}"]`);
  if (!node) throw new Error(`Missing embedded asset: ${path}`);
  const bytes = Uint8Array.fromBase64(node.textContent);
  node.remove();
  return new Blob([bytes], {type: node.dataset.mime});
}

export function assetURL(path) {
  if (import.meta.env.MODE === 'portable') return URL.createObjectURL(unpack(path));
  // Meshes, textures and sound banks change together between releases.
  return '.' + path + '?v=' + version;
}

export function fetchAsset(path) {
  // No object URL to pin the compressed textures, audio or rig after loading.
  if (import.meta.env.MODE === 'portable') return Promise.resolve(new Response(unpack(path)));
  return fetch(assetURL(path));
}
