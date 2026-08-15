/* =============================================================
   MALUNAR MAP MAKER — MOTOR CARTOGRÁFICO
   -------------------------------------------------------------
   Gera o continente proceduralmente a partir das regiões:
     1. Ruído de valor (value noise) determinístico por semente
     2. Voronoi multiplicativamente ponderado + deformação por ruído
     3. Máscara de terra (união das influências) -> litoral orgânico
     4. Partições independentes por camada (bioma / política / religião),
        cada uma com seu próprio FATOR DE TAMANHO
   ============================================================= */

/* ---------- 1. Ruído determinístico ---------- */

function hash2(x, y, seed) {
  let h = x * 374761393 + y * 668265263 + seed * 1274126177;
  h = (h ^ (h >> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function smooth(t) { return t * t * (3 - 2 * t); }

function valueNoise(x, y, seed) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = smooth(xf), v = smooth(yf);
  const a = hash2(xi, yi, seed);
  const b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed);
  const d = hash2(xi + 1, yi + 1, seed);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbm(x, y, seed, octaves) {
  let sum = 0, amp = 1, freq = 1, norm = 0;
  for (let i = 0; i < (octaves || 4); i++) {
    sum += amp * valueNoise(x * freq, y * freq, seed + i * 7919);
    norm += amp;
    amp *= 0.5;
    freq *= 2.07;
  }
  return sum / norm;
}

/* ---------- 2. Malha de cálculo ---------- */

// Raio (em múltiplos do tamanho da ilha) do anel de mar que a mantém isolada
// do continente e das ilhas vizinhas.
const FOSSO_ILHA = 1.85;

/**
 * Constrói a malha e todas as partições de camada.
 * @param {object} world  Objeto MALUNAR_WORLD
 * @param {object} escalas  { bioma, politica, religiao } fatores de tamanho por camada
 * @param {number} [resOverride]  resolução alternativa (modo rascunho, para arrastar)
 */
function buildGrid(world, escalas, resOverride) {
  const W = world.meta.largura;
  const H = world.meta.altura;
  const res = Math.max(2, (resOverride || world.meta.resolucao) | 0);
  const cols = Math.ceil(W / res);
  const rows = Math.ceil(H / res);
  const seed = world.meta.seed | 0;
  const rug = world.meta.rugosidade;
  const gEscala = world.meta.escalaGlobal;

  const regioes = world.regioes;
  const n = regioes.length;

  // Pesos efetivos por camada (aqui entram os FATORES DE TAMANHO por camada)
  const pesoBioma = new Float64Array(n);
  const pesoPol = new Float64Array(n);
  const pesoRel = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const r = regioes[i];
    const base = (r.peso || 60) * gEscala;
    pesoBioma[i] = base * (escalas.bioma ?? 1);
    pesoPol[i] = base * (r.pesoPolitico ?? 1) * (escalas.politica ?? 1);
    pesoRel[i] = base * (r.pesoReligioso ?? 1) * (escalas.religiao ?? 1);
  }

  const total = cols * rows;
  const ownerBioma = new Int16Array(total).fill(-1);
  const ownerPol = new Int16Array(total).fill(-1);
  const ownerRel = new Int16Array(total).fill(-1);
  const land = new Uint8Array(total);
  const elev = new Float32Array(total);

  // Deformação de fronteira: desloca cada célula por ruído antes de medir.
  // Duas escalas: uma larga (golfos e penínsulas) e uma fina (recorte do litoral).
  const warpAmp = 96 * rug;
  const warpFreq = 0.0085;
  const warpAmp2 = 30 * rug;
  const warpFreq2 = 0.038;

  // Nível do mar: quanto maior, menos terra. O campo é uma soma de metaballs,
  // então regiões próximas se FUNDEM num continente contínuo em vez de virarem ilhas.
  const nivelMar = world.meta.nivelMar ?? 1.0;

  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const idx = gy * cols + gx;
      const px = gx * res + res / 2;
      const py = gy * res + res / 2;

      const wx = px
        + (fbm(px * warpFreq, py * warpFreq, seed + 11, 4) - 0.5) * 2 * warpAmp
        + (fbm(px * warpFreq2, py * warpFreq2, seed + 2203, 3) - 0.5) * 2 * warpAmp2;
      const wy = py
        + (fbm(px * warpFreq, py * warpFreq, seed + 977, 4) - 0.5) * 2 * warpAmp
        + (fbm(px * warpFreq2, py * warpFreq2, seed + 5501, 3) - 0.5) * 2 * warpAmp2;

      let bestB = -1, bestBv = Infinity;
      let bestP = -1, bestPv = Infinity;
      let bestR = -1, bestRv = Infinity;
      let campo = 0;          // soma metaball do continente
      let campoIlha = 0;      // melhor campo entre as ilhas (nunca soma com o continente)
      let ilhaDona = -1;
      let razaoIlha = Infinity;

      for (let i = 0; i < n; i++) {
        const r = regioes[i];
        const dx = wx - r.x, dy = wy - r.y;
        const d = Math.max(4, Math.sqrt(dx * dx + dy * dy));

        // Queda de 4ª potência: influência local forte, decai rápido à distância.
        const q = pesoBioma[i] / d;
        const q2 = q * q;
        const q4 = q2 * q2;

        if (r.ilha) {
          // Ilhas não se fundem com o continente nem entre si.
          if (q4 > campoIlha) { campoIlha = q4; ilhaDona = i; }
          const ri = d / pesoBioma[i];
          if (ri < razaoIlha) razaoIlha = ri;
        } else {
          campo += q4;
          const rb = d / pesoBioma[i];
          if (rb < bestBv) { bestBv = rb; bestB = i; }
        }

        const rp = d / pesoPol[i];
        if (rp < bestPv) { bestPv = rp; bestP = i; }

        const rr = d / pesoRel[i];
        if (rr < bestRv) { bestRv = rr; bestR = i; }
      }

      // A influência política e religiosa atravessa o mar: continua global.
      ownerPol[idx] = bestP;
      ownerRel[idx] = bestR;

      // Modulação continental: quebra a circularidade do campo e cria
      // baías, penínsulas, istmos e lagos interiores.
      const modulacao = 0.52 + fbm(px * 0.0068, py * 0.0068, seed + 313, 5) * 1.05
                             + (fbm(px * 0.021, py * 0.021, seed + 4409, 3) - 0.5) * 0.36 * rug;
      const limiar = nivelMar;
      const terraContinente = campo * modulacao;
      const terraIlha = campoIlha * modulacao;

      let campoTerra;
      if (terraIlha > limiar) {
        // Dentro de uma ilha: ela sempre vence o continente.
        land[idx] = 1;
        ownerBioma[idx] = ilhaDona;
        campoTerra = terraIlha;
      } else if (razaoIlha < FOSSO_ILHA) {
        // Fosso marítimo obrigatório ao redor de cada ilha.
        land[idx] = 0;
        ownerBioma[idx] = ilhaDona;
        campoTerra = 0;
      } else {
        land[idx] = terraContinente > limiar ? 1 : 0;
        ownerBioma[idx] = bestB >= 0 ? bestB : ilhaDona;
        campoTerra = terraContinente;
      }

      // Relevo: ruído em duas escalas + leve realce no miolo dos territórios
      const excesso = Math.max(0, campoTerra - limiar);
      const macro = fbm(px * 0.0055, py * 0.0055, seed + 55, 4);
      const micro = fbm(px * 0.022, py * 0.022, seed + 8821, 3);
      elev[idx] = Math.min(1,
        macro * 0.46 + micro * 0.30 + Math.min(1, excesso * 0.22) * 0.24);
    }
  }

  // Limpeza: remove ilhotas de 1-2 células soltas no oceano
  const land2 = land.slice();
  for (let gy = 1; gy < rows - 1; gy++) {
    for (let gx = 1; gx < cols - 1; gx++) {
      const idx = gy * cols + gx;
      let viz = 0;
      viz += land[idx - 1] + land[idx + 1] + land[idx - cols] + land[idx + cols];
      if (land[idx] === 1 && viz === 0) land2[idx] = 0;
      if (land[idx] === 0 && viz === 4) land2[idx] = 1;
    }
  }

  return {
    cols, rows, res, W, H,
    land: land2, elev,
    owner: { bioma: ownerBioma, politica: ownerPol, religiao: ownerRel },
    regioes
  };
}

/* ---------- 3. Extração de fronteiras ---------- */

/**
 * Devolve segmentos de fronteira entre células com donos diferentes.
 * campo: "bioma" | "politica" | "religiao"
 * apenasTerra: ignora segmentos no oceano
 */
function extractBorders(grid, campo, apenasTerra) {
  const { cols, rows, res, land } = grid;
  const own = grid.owner[campo];
  const segs = [];
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const idx = gy * cols + gx;
      if (apenasTerra && !land[idx]) continue;
      const x = gx * res, y = gy * res;
      if (gx + 1 < cols) {
        const j = idx + 1;
        if (own[idx] !== own[j] && (!apenasTerra || land[j])) {
          segs.push(x + res, y, x + res, y + res);
        }
      }
      if (gy + 1 < rows) {
        const j = idx + cols;
        if (own[idx] !== own[j] && (!apenasTerra || land[j])) {
          segs.push(x, y + res, x + res, y + res);
        }
      }
    }
  }
  return segs;
}

/** Segmentos de litoral (terra ao lado de mar). */
function extractCoast(grid) {
  const { cols, rows, res, land } = grid;
  const segs = [];
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const idx = gy * cols + gx;
      const x = gx * res, y = gy * res;
      if (gx + 1 < cols && land[idx] !== land[idx + 1]) segs.push(x + res, y, x + res, y + res);
      if (gy + 1 < rows && land[idx] !== land[idx + cols]) segs.push(x, y + res, x + res, y + res);
    }
  }
  return segs;
}

/** Centro de massa das células de uma região numa dada camada (para rótulos). */
function regionCentroids(grid, campo) {
  const { cols, rows, res, land } = grid;
  const own = grid.owner[campo];
  const n = grid.regioes.length;
  const sx = new Float64Array(n), sy = new Float64Array(n), cnt = new Float64Array(n);
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const idx = gy * cols + gx;
      if (!land[idx]) continue;
      const o = own[idx];
      if (o < 0) continue;
      sx[o] += gx * res + res / 2;
      sy[o] += gy * res + res / 2;
      cnt[o]++;
    }
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push(cnt[i] > 0
      ? { x: sx[i] / cnt[i], y: sy[i] / cnt[i], celulas: cnt[i], area: cnt[i] * res * res }
      : { x: grid.regioes[i].x, y: grid.regioes[i].y, celulas: 0, area: 0 });
  }
  return out;
}

/**
 * Agrupa regiões pelo valor de uma chave (ex.: política) e devolve,
 * para cada grupo, as células que ele ocupa — usado nas manchas de influência.
 */
function groupMask(grid, campo, chave) {
  const own = grid.owner[campo];
  const { cols, rows, land, regioes } = grid;
  const mapa = new Map();
  const donoGrupo = regioes.map(r => r[chave] || "livre");
  for (let idx = 0; idx < own.length; idx++) {
    if (!land[idx]) continue;
    const o = own[idx];
    if (o < 0) continue;
    const g = donoGrupo[o];
    if (!mapa.has(g)) mapa.set(g, []);
    mapa.get(g).push(idx);
  }
  return mapa;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { buildGrid, extractBorders, extractCoast, regionCentroids, groupMask, fbm, valueNoise };
}
