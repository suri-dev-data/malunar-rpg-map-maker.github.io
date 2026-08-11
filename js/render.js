/* =============================================================
   MALUNAR MAP MAKER — RENDERIZADOR EM CAMADAS
   -------------------------------------------------------------
   Cada camada tem:  visivel, opacidade e FATOR DE TAMANHO próprio.
     bioma      -> tamanho das regiões de bioma
     politica   -> alcance da influência política
     religiao   -> alcance da influência religiosa
     fendas     -> raio das bolinhas do véu
     cidades    -> tamanho dos marcadores
     aliancas   -> espessura e arqueamento das linhas
   ============================================================= */

const TEMAS = {
  pergaminho: {
    nome: "Pergaminho",
    papel: "#e9dcc0",
    oceano: "#a9bfc4",
    oceanoFundo: "#93adb4",
    tinta: "#3a2c1c",
    tintaSuave: "rgba(58,44,28,0.45)",
    litoral: "#4a3a24",
    rotulo: "#2e2213",
    rotuloHalo: "rgba(233,220,192,0.85)",
    grade: "rgba(58,44,28,0.07)",
    saturacaoBioma: 1.0,
    brilhoBioma: 1.0,
    vinheta: "rgba(90,66,36,0.30)"
  },
  sombrio: {
    nome: "Sombrio",
    papel: "#0e1016",
    oceano: "#0b1622",
    oceanoFundo: "#070d16",
    tinta: "#c8d2e0",
    tintaSuave: "rgba(200,210,224,0.35)",
    litoral: "#7fa6c4",
    rotulo: "#e6ecf5",
    rotuloHalo: "rgba(10,12,18,0.85)",
    grade: "rgba(160,180,210,0.06)",
    saturacaoBioma: 0.78,
    brilhoBioma: 0.42,
    vinheta: "rgba(0,0,0,0.55)"
  }
};

const CAMADAS_PADRAO = () => ({
  bioma:    { nome: "Bioma",                visivel: true,  opacidade: 1.00, fator: 1.00 },
  politica: { nome: "Influência política",  visivel: true,  opacidade: 0.42, fator: 1.00 },
  religiao: { nome: "Influência religiosa", visivel: false, opacidade: 0.38, fator: 1.00 },
  fendas:   { nome: "Fendas do Véu",        visivel: true,  opacidade: 0.95, fator: 1.00 },
  cidades:  { nome: "Cidades",              visivel: true,  opacidade: 1.00, fator: 1.00 },
  aliancas: { nome: "Alianças",             visivel: true,  opacidade: 0.85, fator: 1.00 },
  relevo:   { nome: "Relevo e fronteiras",  visivel: true,  opacidade: 1.00, fator: 1.00 },
  rotulos:  { nome: "Rótulos das regiões",  visivel: true,  opacidade: 1.00, fator: 1.00 }
});

/* ---------- utilidades de cor ---------- */
function hexToRgb(h) {
  h = h.replace("#", "");
  if (h.length === 3) h = h.split("").map(c => c + c).join("");
  const v = parseInt(h, 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
function mix(a, b, t) { return a.map((v, i) => Math.round(v + (b[i] - v) * t)); }
function rgba(c, a) { return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }
function ajusta(c, sat, bri) {
  const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  return c.map(v => Math.max(0, Math.min(255, Math.round((l + (v - l) * sat) * bri))));
}

/* =============================================================
   MapRenderer
   ============================================================= */
class MapRenderer {
  constructor(canvas, world) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.world = world;
    this.camadas = CAMADAS_PADRAO();
    this.tema = "pergaminho";
    this.view = { x: 0, y: 0, k: 1 };
    this.selecionado = null;      // { tipo:'regiao'|'cidade'|'fenda', id }
    this.destaque = null;
    this.grid = null;
    this.gridSujo = true;
    this.cacheCampos = {};
    this.mostrarPontos = true;
  }

  get t() { return TEMAS[this.tema]; }

  // Mantém marcadores e fendas proporcionais quando o plano do mapa cresce.
  get escalaMapa() { return this.world.meta.largura / 1000; }

  marcarSujo() { this.gridSujo = true; }

  /* ---------- reconstrução da malha ---------- */
  reconstruir() {
    const esc = {
      bioma: this.camadas.bioma.fator,
      politica: this.camadas.politica.fator,
      religiao: this.camadas.religiao.fator
    };
    this.grid = buildGrid(this.world, esc);
    this.centroides = regionCentroids(this.grid, "bioma");
    this.centroidesPol = regionCentroids(this.grid, "politica");
    this.centroidesRel = regionCentroids(this.grid, "religiao");
    this._pintarCampos();
    this._construirVetores();
    this.gridSujo = false;
  }

  /* ---------- camadas rasterizadas (bioma / política / religião) ---------- */
  _pintarCampos() {
    const g = this.grid, t = this.t;
    // Supersampling do cache: alto em mundos pequenos, moderado em mundos grandes
    // (evita estourar a memória com três canvas gigantes).
    const esc = Math.max(1, Math.min(2, 2600 / g.W));
    const mk = () => {
      const c = document.createElement("canvas");
      c.width = g.W * esc; c.height = g.H * esc;
      return c;
    };

    // --- bioma ---
    const cb = mk(), xb = cb.getContext("2d");
    xb.imageSmoothingEnabled = false;
    const biomas = this.world.biomas;
    for (let gy = 0; gy < g.rows; gy++) {
      for (let gx = 0; gx < g.cols; gx++) {
        const idx = gy * g.cols + gx;
        if (!g.land[idx]) continue;
        const r = g.regioes[g.owner.bioma[idx]];
        const b = biomas[r.bioma] || biomas.pradaria;
        let c = ajusta(hexToRgb(b.cor), t.saturacaoBioma, t.brilhoBioma);
        // sombreamento de relevo
        const e = Math.min(1, g.elev[idx]);
        const escuro = ajusta(hexToRgb(b.corEscura), t.saturacaoBioma, t.brilhoBioma);
        c = mix(escuro, c, 0.35 + e * 0.65);
        xb.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
        xb.fillRect(gx * g.res * esc, gy * g.res * esc, g.res * esc + 1, g.res * esc + 1);
      }
    }
    this.cacheCampos.bioma = cb;

    // --- influência política e religiosa ---
    const pintarInfluencia = (campo, chave, tabela) => {
      const c = mk(), x = c.getContext("2d");
      x.imageSmoothingEnabled = false;
      const own = g.owner[campo];
      for (let gy = 0; gy < g.rows; gy++) {
        for (let gx = 0; gx < g.cols; gx++) {
          const idx = gy * g.cols + gx;
          if (!g.land[idx]) continue;
          const r = g.regioes[own[idx]];
          const info = tabela[r[chave]] || { cor: "#888888" };
          const col = hexToRgb(info.cor);
          x.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
          x.fillRect(gx * g.res * esc, gy * g.res * esc, g.res * esc + 1, g.res * esc + 1);
        }
      }
      return c;
    };
    this.cacheCampos.politica = pintarInfluencia("politica", "politica", this.world.politicas);
    this.cacheCampos.religiao = pintarInfluencia("religiao", "religiao", this.world.religioes);
  }

  /* ---------- vetores em cache ---------- */
  _construirVetores() {
    const g = this.grid;
    const toPath = segs => {
      const p = new Path2D();
      for (let i = 0; i < segs.length; i += 4) {
        p.moveTo(segs[i], segs[i + 1]);
        p.lineTo(segs[i + 2], segs[i + 3]);
      }
      return p;
    };
    this.pathBioma = toPath(extractBorders(g, "bioma", true));
    this.pathPolitica = toPath(extractBorders(g, "politica", true));
    this.pathReligiao = toPath(extractBorders(g, "religiao", true));
    this.pathCosta = toPath(extractCoast(g));
  }

  /* ---------- transformação de tela ---------- */
  aplicarView(ctx) {
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.translate(this.view.x, this.view.y);
    ctx.scale(this.view.k, this.view.k);
  }
  telaParaMundo(px, py) {
    return { x: (px - this.view.x) / this.view.k, y: (py - this.view.y) / this.view.k };
  }

  ajustarTamanho() {
    const dpr = window.devicePixelRatio || 1;
    const r = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.max(1, Math.round(r.width * dpr));
    this.canvas.height = Math.max(1, Math.round(r.height * dpr));
    this.dpr = dpr;
    this.larguraTela = r.width;
    this.alturaTela = r.height;
  }

  enquadrar() {
    const W = this.world.meta.largura, H = this.world.meta.altura;
    const k = Math.min(this.larguraTela / W, this.alturaTela / H) * 0.94;
    this.view.k = k;
    this.view.x = (this.larguraTela - W * k) / 2;
    this.view.y = (this.alturaTela - H * k) / 2;
  }

  /* ---------- desenho ---------- */
  desenhar() {
    if (this.gridSujo || !this.grid) this.reconstruir();
    const ctx = this.ctx, t = this.t, W = this.world.meta.largura, H = this.world.meta.altura;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.fillStyle = t.oceanoFundo;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    this.aplicarView(ctx);

    // moldura do mundo + oceano
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    ctx.fillStyle = t.oceano;
    ctx.fillRect(0, 0, W, H);
    this._oceanoTexturado(ctx, W, H);

    const L = this.camadas;

    if (L.bioma.visivel) {
      ctx.globalAlpha = L.bioma.opacidade;
      ctx.drawImage(this.cacheCampos.bioma, 0, 0, W, H);
      ctx.globalAlpha = 1;
    }

    if (L.politica.visivel) {
      ctx.globalAlpha = L.politica.opacidade;
      ctx.globalCompositeOperation = this.tema === "sombrio" ? "screen" : "multiply";
      ctx.drawImage(this.cacheCampos.politica, 0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
    }

    if (L.religiao.visivel) {
      ctx.globalAlpha = L.religiao.opacidade;
      ctx.globalCompositeOperation = "overlay";
      ctx.drawImage(this.cacheCampos.religiao, 0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
    }

    if (L.relevo.visivel) this._fronteiras(ctx);
    if (L.aliancas.visivel) this._aliancas(ctx);
    if (L.fendas.visivel) this._fendas(ctx);
    if (L.cidades.visivel) this._cidades(ctx);
    if (L.rotulos.visivel) this._rotulos(ctx);
    if (this.mostrarPontos) this._pontosRegiao(ctx);

    this._vinheta(ctx, W, H);
    ctx.restore();

    // borda do mapa
    ctx.strokeStyle = t.tinta;
    ctx.lineWidth = 2 / this.view.k;
    ctx.strokeRect(0, 0, W, H);
  }

  _oceanoTexturado(ctx, W, H) {
    const t = this.t;
    ctx.save();
    ctx.strokeStyle = t.tintaSuave;
    ctx.globalAlpha = this.tema === "pergaminho" ? 0.10 : 0.07;
    ctx.lineWidth = 0.7;
    for (let y = 0; y < H; y += 14) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 12) {
        const o = (fbm(x * 0.02, y * 0.02, this.world.meta.seed + 4001, 3) - 0.5) * 5;
        if (x === 0) ctx.moveTo(x, y + o); else ctx.lineTo(x, y + o);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  _fronteiras(ctx) {
    const t = this.t, k = this.view.k;
    // fronteiras de bioma — traço fino
    ctx.save();
    ctx.strokeStyle = t.tintaSuave;
    ctx.lineWidth = Math.max(0.4, 0.8 / k);
    ctx.stroke(this.pathBioma);

    // fronteiras políticas — tracejado grosso
    if (this.camadas.politica.visivel) {
      ctx.strokeStyle = this.tema === "sombrio" ? "rgba(255,235,190,0.55)" : "rgba(60,30,20,0.7)";
      ctx.lineWidth = Math.max(0.8, 1.9 / k);
      ctx.setLineDash([6 / k, 4 / k]);
      ctx.stroke(this.pathPolitica);
      ctx.setLineDash([]);
    }
    // fronteiras religiosas — pontilhado
    if (this.camadas.religiao.visivel) {
      ctx.strokeStyle = this.tema === "sombrio" ? "rgba(210,180,255,0.5)" : "rgba(90,50,110,0.6)";
      ctx.lineWidth = Math.max(0.6, 1.4 / k);
      ctx.setLineDash([1.5 / k, 4 / k]);
      ctx.stroke(this.pathReligiao);
      ctx.setLineDash([]);
    }

    // litoral com halo
    ctx.strokeStyle = t.litoral;
    ctx.lineWidth = Math.max(1, 2.4 / k);
    ctx.stroke(this.pathCosta);
    ctx.restore();
  }

  _pos(regId) {
    const r = this.world.regioes.find(r => r.id === regId);
    return r ? { x: r.x, y: r.y } : null;
  }

  _aliancas(ctx) {
    const f = this.camadas.aliancas.fator;
    const k = this.view.k;
    const estilos = {
      alianca:    { cor: "#3fa06a", dash: [] },
      comercio:   { cor: "#c9a227", dash: [7, 5] },
      vassalagem: { cor: "#6a8fd0", dash: [12, 4, 3, 4] },
      rivalidade: { cor: "#d06a2a", dash: [3, 5] },
      guerra:     { cor: "#c02f2f", dash: [2, 3] }
    };
    ctx.save();
    ctx.globalAlpha = this.camadas.aliancas.opacidade;
    ctx.lineCap = "round";
    for (const a of this.world.aliancas) {
      const A = this._pos(a.de), B = this._pos(a.para);
      if (!A || !B) continue;
      const st = estilos[a.tipo] || estilos.alianca;
      const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
      const dx = B.x - A.x, dy = B.y - A.y;
      const len = Math.hypot(dx, dy) || 1;
      const arq = 0.14 * f;
      const cx = mx - dy / len * len * arq;
      const cy = my + dx / len * len * arq;

      ctx.strokeStyle = st.cor;
      ctx.lineWidth = Math.max(1, (2.2 * f) / Math.sqrt(k));
      ctx.setLineDash(st.dash.map(v => v * f));
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.quadraticCurveTo(cx, cy, B.x, B.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // nó central
      ctx.fillStyle = st.cor;
      const nx = 0.25 * A.x + 0.5 * cx + 0.25 * B.x;
      const ny = 0.25 * A.y + 0.5 * cy + 0.25 * B.y;
      ctx.beginPath();
      ctx.arc(nx, ny, Math.max(1.4, 2.6 * f / Math.sqrt(k)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _fendas(ctx) {
    const f = this.camadas.fendas.fator;
    ctx.save();
    ctx.globalAlpha = this.camadas.fendas.opacidade;
    ctx.globalCompositeOperation = "screen";
    for (const fe of this.world.fendas) {
      const R = (14 + fe.tamanho * 74) * f * this.escalaMapa;
      const gr = ctx.createRadialGradient(fe.x, fe.y, R * 0.05, fe.x, fe.y, R);
      gr.addColorStop(0.00, "rgba(238,225,255,0.98)");
      gr.addColorStop(0.22, "rgba(168,92,235,0.86)");
      gr.addColorStop(0.55, "rgba(104,62,214,0.55)");
      gr.addColorStop(0.80, "rgba(48,96,220,0.30)");
      gr.addColorStop(1.00, "rgba(28,60,190,0.00)");
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(fe.x, fe.y, R, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    // anel de contorno
    for (const fe of this.world.fendas) {
      const R = (14 + fe.tamanho * 74) * f * this.escalaMapa;
      ctx.strokeStyle = "rgba(160,120,255,0.55)";
      ctx.lineWidth = Math.max(0.5, 1 / this.view.k);
      ctx.beginPath();
      ctx.arc(fe.x, fe.y, R, 0, Math.PI * 2);
      ctx.stroke();
      if (this.selecionado && this.selecionado.tipo === "fenda" && this.selecionado.id === fe.id) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = Math.max(1, 2 / this.view.k);
        ctx.setLineDash([4 / this.view.k, 3 / this.view.k]);
        ctx.beginPath(); ctx.arc(fe.x, fe.y, R + 5 / this.view.k, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.restore();
  }

  posCidade(c) {
    const r = this.world.regioes.find(r => r.id === c.regiao);
    if (!r) return { x: 0, y: 0 };
    return { x: r.x + (c.dx || 0), y: r.y + (c.dy || 0) };
  }

  _cidades(ctx) {
    const f = this.camadas.cidades.fator;
    const t = this.t, k = this.view.k;
    const esc = f / Math.sqrt(Math.max(0.35, k));
    ctx.save();
    for (const c of this.world.cidades) {
      const p = this.posCidade(c);
      const sel = this.selecionado && this.selecionado.tipo === "cidade" && this.selecionado.id === c.id;
      const s = ({ capital: 9, fortaleza: 8, cidade: 6.5, porto: 6.5, vila: 5, ruina: 5.5 }[c.tipo] || 6) * esc;

      ctx.lineWidth = Math.max(0.6, 1.4 * esc * 0.5);
      ctx.strokeStyle = t.tinta;
      ctx.fillStyle = this.tema === "sombrio" ? "#f2e9d8" : "#fdf6e6";

      ctx.beginPath();
      if (c.tipo === "capital") {
        // estrela de 5 pontas
        for (let i = 0; i < 10; i++) {
          const ang = -Math.PI / 2 + i * Math.PI / 5;
          const rr = i % 2 ? s * 0.45 : s;
          const x = p.x + Math.cos(ang) * rr, y = p.y + Math.sin(ang) * rr;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.closePath();
      } else if (c.tipo === "fortaleza") {
        ctx.rect(p.x - s * 0.8, p.y - s * 0.8, s * 1.6, s * 1.6);
      } else if (c.tipo === "porto") {
        ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x + s, p.y + s * 0.7);
        ctx.lineTo(p.x - s, p.y + s * 0.7); ctx.closePath();
      } else if (c.tipo === "ruina") {
        ctx.moveTo(p.x - s, p.y + s * 0.6); ctx.lineTo(p.x - s * 0.4, p.y - s * 0.5);
        ctx.lineTo(p.x + s * 0.1, p.y + s * 0.2); ctx.lineTo(p.x + s * 0.7, p.y - s * 0.8);
        ctx.lineTo(p.x + s, p.y + s * 0.6); ctx.closePath();
      } else if (c.tipo === "vila") {
        ctx.arc(p.x, p.y, s * 0.7, 0, Math.PI * 2);
      } else {
        ctx.arc(p.x, p.y, s * 0.85, 0, Math.PI * 2);
        ctx.moveTo(p.x + s * 0.3, p.y); ctx.arc(p.x, p.y, s * 0.3, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();

      if (sel) {
        ctx.strokeStyle = "#e0483c";
        ctx.lineWidth = 2 / k;
        ctx.beginPath(); ctx.arc(p.x, p.y, s * 1.9, 0, Math.PI * 2); ctx.stroke();
      }

      // nome
      const fs = Math.max(7, 11 * esc);
      ctx.font = `600 ${fs}px "Iowan Old Style", Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.lineWidth = Math.max(1.5, 3 * esc * 0.5);
      ctx.strokeStyle = t.rotuloHalo;
      ctx.strokeText(c.nome, p.x, p.y + s * 1.15);
      ctx.fillStyle = t.rotulo;
      ctx.fillText(c.nome, p.x, p.y + s * 1.15);
    }
    ctx.restore();
  }

  _rotulos(ctx) {
    const t = this.t, k = this.view.k;
    const esc = 1 / Math.sqrt(Math.max(0.35, k));
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    this.world.regioes.forEach((r, i) => {
      const c = this.centroides[i];
      if (!c || c.celulas === 0) return;
      const fs = Math.max(9, Math.min(22, Math.sqrt(c.area) * 0.09)) * esc;
      ctx.font = `italic 600 ${fs}px "Iowan Old Style", Georgia, serif`;
      const txt = r.nome.toUpperCase();
      ctx.lineWidth = Math.max(2, fs * 0.32);
      ctx.strokeStyle = t.rotuloHalo;
      ctx.strokeText(txt, c.x, c.y);
      ctx.fillStyle = t.rotulo;
      ctx.globalAlpha = 0.82;
      ctx.fillText(txt, c.x, c.y);
      ctx.globalAlpha = 1;
    });
    ctx.restore();
  }

  _pontosRegiao(ctx) {
    const k = this.view.k;
    ctx.save();
    for (const r of this.world.regioes) {
      const sel = this.selecionado && this.selecionado.tipo === "regiao" && this.selecionado.id === r.id;
      ctx.beginPath();
      ctx.arc(r.x, r.y, (sel ? 5 : 3) / k, 0, Math.PI * 2);
      ctx.fillStyle = sel ? "#e0483c" : "rgba(255,255,255,0.75)";
      ctx.strokeStyle = "rgba(0,0,0,0.75)";
      ctx.lineWidth = 1 / k;
      ctx.fill(); ctx.stroke();
      if (sel) {
        ctx.setLineDash([5 / k, 4 / k]);
        ctx.strokeStyle = "#e0483c";
        ctx.lineWidth = 1.6 / k;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.peso * this.world.meta.escalaGlobal * this.camadas.bioma.fator, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.restore();
  }

  _vinheta(ctx, W, H) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, this.t.vinheta);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  /* ---------- interação ---------- */
  acharEm(x, y) {
    const k = this.view.k;
    const tolC = 12 / k, tolR = 10 / k;
    for (const c of this.world.cidades) {
      const p = this.posCidade(c);
      if (Math.hypot(p.x - x, p.y - y) < tolC) return { tipo: "cidade", id: c.id };
    }
    for (const f of this.world.fendas) {
      const R = (14 + f.tamanho * 74) * this.camadas.fendas.fator * this.escalaMapa;
      const d = Math.hypot(f.x - x, f.y - y);
      if (d < Math.max(tolR, R * 0.35)) return { tipo: "fenda", id: f.id };
    }
    for (const r of this.world.regioes) {
      if (Math.hypot(r.x - x, r.y - y) < tolR) return { tipo: "regiao", id: r.id };
    }
    // fallback: região dona da célula clicada
    const g = this.grid;
    if (g) {
      const gx = Math.floor(x / g.res), gy = Math.floor(y / g.res);
      if (gx >= 0 && gy >= 0 && gx < g.cols && gy < g.rows) {
        const idx = gy * g.cols + gx;
        if (g.land[idx]) return { tipo: "regiao", id: g.regioes[g.owner.bioma[idx]].id };
      }
    }
    return null;
  }
}
