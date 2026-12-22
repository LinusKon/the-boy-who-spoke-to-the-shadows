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
  // The cuts and their PCM offsets change together between releases. Keep
  // the untouched landscape, music and textures in the browser cache.
  const updated=path==='/sounds/cuts.json'||path==='/sounds/voice.mp3'||
    path==='/interior/keepsakes.webp'||path==='/interior/residue.webp'||
    path==='/interior/linen.webp'||path==='/interior/ticking.webp'||
    path==='/land/maize.webp'||path==='/land/folia.webp';
  return '.' + path + (updated?'?v='+version:'');
}

export function fetchAsset(path) {
  // No object URL to pin the compressed textures, audio or rig after loading.
  if (import.meta.env.MODE === 'portable') return new Response(unpack(path));
  return fetch(assetURL(path));
}
