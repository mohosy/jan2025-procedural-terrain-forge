const seedInput = document.getElementById("seed");
const scaleInput = document.getElementById("scale");
const octavesInput = document.getElementById("octaves");
const roughInput = document.getElementById("rough");
const waterInput = document.getElementById("water");
const paletteInput = document.getElementById("palette");
const contoursInput = document.getElementById("contours");
const randomSeedBtn = document.getElementById("randomSeed");
const generateBtn = document.getElementById("generate");
const statusEl = document.getElementById("status");

const canvas = document.getElementById("terrain");
const ctx = canvas.getContext("2d");

function hash2(x, y, seed) {
  let n = (x * 374761393 + y * 668265263 + seed * 700001) | 0;
  n = (n ^ (n >> 13)) * 1274126177;
  n = n ^ (n >> 16);
  return (n >>> 0) / 4294967295;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function valueNoise(x, y, seed) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const tx = x - xi;
  const ty = y - yi;

  const a = hash2(xi, yi, seed);
  const b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed);
  const d = hash2(xi + 1, yi + 1, seed);

  const sx = smoothstep(tx);
  const sy = smoothstep(ty);

  return lerp(lerp(a, b, sx), lerp(c, d, sx), sy);
}

function fractalNoise(x, y, seed, baseScale, octaves, roughness) {
  let amp = 1;
  let freq = baseScale;
  let sum = 0;
  let norm = 0;

  for (let i = 0; i < octaves; i += 1) {
    sum += amp * valueNoise(x * freq, y * freq, seed + i * 97);
    norm += amp;
    amp *= roughness;
    freq *= 2;
  }

  return sum / norm;
}

function biomeColor(height, water, palette) {
  if (height < water) {
    const t = height / water;
    return [
      Math.round(18 + 20 * t),
      Math.round(52 + 70 * t),
      Math.round(96 + 120 * t),
    ];
  }

  const t = (height - water) / (1 - water);

  if (palette === "mars") {
    if (t < 0.25) return [90, 62, 48];
    if (t < 0.5) return [134, 82, 58];
    if (t < 0.75) return [178, 108, 72];
    return [229, 188, 145];
  }

  if (palette === "ice") {
    if (t < 0.2) return [95, 136, 170];
    if (t < 0.5) return [152, 198, 220];
    if (t < 0.8) return [201, 229, 242];
    return [244, 250, 255];
  }

  if (t < 0.2) return [62, 114, 64];
  if (t < 0.45) return [97, 147, 86];
  if (t < 0.7) return [142, 128, 89];
  if (t < 0.88) return [163, 156, 149];
  return [238, 238, 238];
}

function renderTerrain() {
  const t0 = performance.now();

  const seed = Number(seedInput.value) | 0;
  const baseScale = Number(scaleInput.value);
  const octaves = Number(octavesInput.value);
  const roughness = Number(roughInput.value);
  const water = Number(waterInput.value);
  const palette = paletteInput.value;
  const contours = contoursInput.checked;

  const w = canvas.width;
  const h = canvas.height;
  const heights = new Float32Array(w * h);

  let idx = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      heights[idx] = fractalNoise(x, y, seed, baseScale, octaves, roughness);
      idx += 1;
    }
  }

  const img = ctx.createImageData(w, h);
  const d = img.data;

  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const i = y * w + x;
      const heightVal = heights[i];

      const [r0, g0, b0] = biomeColor(heightVal, water, palette);

      const dx = heights[i + 1] - heights[i - 1];
      const dy = heights[i + w] - heights[i - w];
      const shade = Math.max(0.45, Math.min(1.35, 0.95 + dx * 2.2 + dy * 1.4));

      let r = Math.round(r0 * shade);
      let g = Math.round(g0 * shade);
      let b = Math.round(b0 * shade);

      if (contours) {
        const contour = Math.abs((heightVal * 18) % 1 - 0.5);
        if (contour < 0.028) {
          r = Math.round(r * 0.72);
          g = Math.round(g * 0.72);
          b = Math.round(b * 0.72);
        }
      }

      const p = i * 4;
      d[p] = r;
      d[p + 1] = g;
      d[p + 2] = b;
      d[p + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);

  const t1 = performance.now();
  statusEl.textContent = `Rendered in ${(t1 - t0).toFixed(0)}ms`;
}

randomSeedBtn.addEventListener("click", () => {
  seedInput.value = String(Math.floor(Math.random() * 2_000_000_000));
  renderTerrain();
});

generateBtn.addEventListener("click", renderTerrain);

[scaleInput, octavesInput, roughInput, waterInput, paletteInput, contoursInput].forEach((el) => {
  el.addEventListener("input", renderTerrain);
  el.addEventListener("change", renderTerrain);
});

renderTerrain();
