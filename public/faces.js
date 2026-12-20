// The section pictures and how each sits in its circle.
// A crop is { s, x, y }: the picture's width, and its left / top offset, as fractions of the circle (or quarter) it fills.
// Saved crops come from data/crops.json (written by editor.html); FACES.start is the first guess, in CSS percent.
const FACES = {
  michael:   { name: 'הרב מיכאל ברג', url: 'images/michael.jpg', start: [185, 50, 18] },
  rav:       { name: 'הרב ברג', url: 'images/rav-berg.jpg', start: [170, 20, 9] },
  karen:     { name: 'קרן ברג', url: 'images/karen-berg.jpg', start: [135, 25, 0] },
  brandwein: { name: 'הרב ברנדוויין', url: 'images/brandwein.jpg', start: [112, 60, 40] },
  ashlag:    { name: 'הרב אשלג', url: 'images/ashlag.jpg', start: [135, 20, 40] },
  rashbi:    { name: 'רבי שמעון', url: 'images/rashbi.png', start: null, startHeight: [112, 38, 20] },
};

const natural = {};
function loadNatural(id) {
  return natural[id] || (natural[id] = new Promise(res => {
    const im = new Image();
    im.onload = () => res({ w: im.naturalWidth, h: im.naturalHeight });
    im.onerror = () => res({ w: 1, h: 1 });
    im.src = FACES[id].url;
  }));
}

// The first guess, turned from CSS percent into { s, x, y }.
async function startCrop(id) {
  const f = FACES[id], n = await loadNatural(id), ratio = n.h / n.w;
  let s, px, py;
  if (f.start) [s, px, py] = f.start, s /= 100;
  else { const [hp, a, b] = f.startHeight; s = (hp / 100) / ratio; px = a; py = b; }
  const w = s, h = s * ratio;
  return { s, x: (px / 100) * (1 - w), y: (py / 100) * (1 - h) };
}

async function loadCrops() {
  let saved = {};
  try { saved = await fetch('data/crops.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : {}); } catch (e) { /* none yet */ }
  const out = {};
  for (const id of Object.keys(FACES)) out[id] = saved[id] || await startCrop(id);
  return out;
}

function drawCrop(el, id, c) {
  const box = el.clientWidth;
  el.style.backgroundImage = `url('${FACES[id].url}')`;
  el.style.backgroundRepeat = 'no-repeat';
  el.style.backgroundSize = `${c.s * box}px auto`;
  el.style.backgroundPosition = `${c.x * box}px ${c.y * box}px`;
}

// Fills every element with data-face="id".
async function drawAllFaces(root = document) {
  const crops = await loadCrops();
  root.querySelectorAll('[data-face]').forEach(el => drawCrop(el, el.dataset.face, crops[el.dataset.face]));
  return crops;
}
