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
  personagens: { nome: "Personagens",       visivel: true,  opacidade: 1.00, fator: 1.00 },
  aliancas: { nome: "Alianças",             visivel: true,  opacidade: 0.85, fator: 1.00 },
  relevo:   { nome: "Relevo e fronteiras",  visivel: true,  opacidade: 1.00, fator: 1.00 },
  rotulos:  { nome: "Rótulos das regiões",  visivel: true,  opacidade: 1.00, fator: 1.00 },
  diaNoite: { nome: "Ciclo dia e noite",    visivel: true,  opacidade: 0.60, fator: 1.00 },
  nuvens:   { nome: "Sombra de nuvens",     visivel: true,  opacidade: 0.45, fator: 1.00 },
  passaros: { nome: "Sombra de aves",       visivel: true,  opacidade: 0.55, fator: 1.00 },
  dragao:   { nome: "Sombra de dragão",     visivel: true,  opacidade: 0.60, fator: 1.00 }
});

/* ---------- ciclo dia/noite: paradas de cor ao longo de uma faixa espacial ----------
   As faixas de transição (madrugada/entardecer) são estreitas de propósito: o efeito
   é uma LINHA de varredura bem delineada, não um gradiente suave cobrindo o mapa todo. */
const PARADAS_CEU = [
  { p: 0.00, cor: [20, 25, 54],   int: 0.55 },  // noite
  { p: 0.02, cor: [235, 128, 68], int: 0.42 },  // linha do crepúsculo
  { p: 0.04, cor: [255, 250, 235],int: 0.04 },  // dia
  { p: 0.50, cor: [255, 250, 235],int: 0.04 },  // dia (permanece até a próxima faixa)
  { p: 0.52, cor: [235, 128, 68], int: 0.42 },  // linha do crepúsculo
  { p: 0.54, cor: [20, 25, 54],   int: 0.55 },  // noite
  { p: 1.00, cor: [20, 25, 54],   int: 0.55 }   // noite (fecha o ciclo)
];
function amostrarCiclo(fase) {
  for (let i = 0; i < PARADAS_CEU.length - 1; i++) {
    const a = PARADAS_CEU[i], b = PARADAS_CEU[i + 1];
    if (fase >= a.p && fase <= b.p) {
      const t = (fase - a.p) / (b.p - a.p);
      return { cor: mix(a.cor, b.cor, t), int: a.int + (b.int - a.int) * t };
    }
  }
  return { cor: PARADAS_CEU[0].cor, int: PARADAS_CEU[0].int };
}

/* ---------- utilidades de cor ---------- */
function hexToRgb(h) {
  h = h.replace("#", "");
  if (h.length === 3) h = h.split("").map(c => c + c).join("");
  const v = parseInt(h, 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
function mix(a, b, t) { return a.map((v, i) => Math.round(v + (b[i] - v) * t)); }
function rgba(c, a) { return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }
// gira um deslocamento (dx,dy) por um ângulo — usado para orientar silhuetas (aves,
// dragão) no sentido do voo, a partir de um desenho local desenhado "apontando para +x"
function girar(dx, dy, ang) {
  const c = Math.cos(ang), s = Math.sin(ang);
  return { x: dx * c - dy * s, y: dx * s + dy * c };
}
// hash2() sozinho, para sementes de mundo grandes, perde precisão de ponto flutuante
// no produto seed*constante e acaba sempre devolvendo valores abaixo de 0.5 — inofensivo
// para o ruído do terreno (que soma muitas amostras), mas fatal para uma escolha binária/
// categórica de uma amostra só (ex.: "de qual lado entra a ave", "o dragão aparece nesse
// ciclo?"). Somar duas amostras com chaves bem afastadas restaura a cobertura de [0,1).
function hash2Amplo(x, y, seed) {
  return (hash2(x, y, seed) + hash2(x, y + 104729, seed)) % 1;
}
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
    // Modo rascunho: malha mais grossa e cache sem supersampling enquanto o
    // usuário arrasta uma região. Essencial para não travar no celular.
    this.rascunho = false;
    this.toque = false;
    // Ponto de partida dos efeitos atmosféricos (ciclo dia/noite e nuvens),
    // usado como referência de tempo para as animações contínuas.
    this.tempoInicial = this._agora();
    this._nuvens = null;
  }

  _agora() { return (typeof performance !== "undefined" ? performance.now() : Date.now()); }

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
    const resRascunho = this.rascunho
      ? Math.max(9, (this.world.meta.resolucao | 0) * 2)
      : 0;
    this.grid = buildGrid(this.world, esc, resRascunho);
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
    // (evita estourar a memória com três canvas gigantes — inclusive no celular).
    const telaPequena = typeof window !== "undefined" && window.innerWidth <= 900;
    const esc = (this.rascunho || telaPequena)
      ? 1
      : Math.max(1, Math.min(2, 2600 / g.W));
    const mk = () => {
      const c = document.createElement("canvas");
      c.width = g.W * esc; c.height = g.H * esc;
      return c;
    };

    const passo = g.res * esc;

    /**
     * Pinta um campo agrupando células vizinhas de mesma cor numa única
     * chamada (run-length). Reduz de ~60 mil para ~3 mil retângulos por
     * camada — é o que mantém o mapa fluido no celular.
     */
    const pintarCampo = (chaveDe, corDe) => {
      const c = mk(), x = c.getContext("2d");
      x.imageSmoothingEnabled = false;
      for (let gy = 0; gy < g.rows; gy++) {
        let inicio = -1, chaveAtual = -1;
        for (let gx = 0; gx <= g.cols; gx++) {
          const idx = gy * g.cols + gx;
          const k = (gx < g.cols && g.land[idx]) ? chaveDe(idx) : -1;
          if (k !== chaveAtual) {
            if (inicio >= 0 && chaveAtual >= 0) {
              x.fillStyle = corDe(chaveAtual);
              x.fillRect(inicio * passo, gy * passo, (gx - inicio) * passo + 1, passo + 1);
            }
            inicio = gx;
            chaveAtual = k;
          }
        }
      }
      return c;
    };

    // --- bioma: dono + faixa de relevo (8 níveis, para as faixas se agruparem) ---
    const biomas = this.world.biomas;
    const NIVEIS = 8;
    const memo = new Map();
    this.cacheCampos.bioma = pintarCampo(
      idx => g.owner.bioma[idx] * NIVEIS + Math.min(NIVEIS - 1, (g.elev[idx] * NIVEIS) | 0),
      k => {
        let s = memo.get(k);
        if (s) return s;
        const r = g.regioes[(k / NIVEIS) | 0];
        const b = biomas[r.bioma] || biomas.pradaria;
        const nivel = (k % NIVEIS) / (NIVEIS - 1);
        const claro = ajusta(hexToRgb(b.cor), t.saturacaoBioma, t.brilhoBioma);
        const escuro = ajusta(hexToRgb(b.corEscura), t.saturacaoBioma, t.brilhoBioma);
        const c = mix(escuro, claro, 0.35 + nivel * 0.65);
        s = `rgb(${c[0]},${c[1]},${c[2]})`;
        memo.set(k, s);
        return s;
      }
    );

    // --- influência política e religiosa (só se a camada estiver ligada) ---
    const pintarInfluencia = (campo, chave, tabela) => {
      const own = g.owner[campo];
      return pintarCampo(
        idx => own[idx],
        i => (tabela[g.regioes[i][chave]] || { cor: "#888888" }).cor
      );
    };
    this.cacheCampos.politica = this.camadas.politica.visivel
      ? pintarInfluencia("politica", "politica", this.world.politicas) : null;
    this.cacheCampos.religiao = this.camadas.religiao.visivel
      ? pintarInfluencia("religiao", "religiao", this.world.religioes) : null;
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

    // Textura do oceano pré-calculada uma única vez: sem isso seriam
    // ~13 mil avaliações de ruído a cada quadro ao arrastar o mapa.
    const W = this.world.meta.largura, H = this.world.meta.altura;
    const p = new Path2D();
    for (let y = 0; y < H; y += 14) {
      for (let x = 0; x <= W; x += 12) {
        const o = (fbm(x * 0.02, y * 0.02, this.world.meta.seed + 4001, 3) - 0.5) * 5;
        if (x === 0) p.moveTo(x, y + o); else p.lineTo(x, y + o);
      }
    }
    this.pathOceano = p;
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
    // Camada de influência ligada agora e ainda sem cache: pinta sob demanda.
    if ((this.camadas.politica.visivel && !this.cacheCampos.politica) ||
        (this.camadas.religiao.visivel && !this.cacheCampos.religiao)) {
      this._pintarCampos();
    }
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
    if (L.personagens.visivel) this._personagens(ctx);
    if (this.mostrarPontos) this._pontosRegiao(ctx);

    this._cicloDiaNoite(ctx, W, H);
    this._sombraNuvens(ctx, W, H);
    this._sombraPassaros(ctx, W, H);
    this._sombraDragao(ctx, W, H);

    this._vinheta(ctx, W, H);
    ctx.restore();

    // borda do mapa
    ctx.strokeStyle = t.tinta;
    ctx.lineWidth = 2 / this.view.k;
    ctx.strokeRect(0, 0, W, H);
  }

  _oceanoTexturado(ctx) {
    if (!this.pathOceano) return;
    const t = this.t;
    ctx.save();
    ctx.strokeStyle = t.tintaSuave;
    ctx.globalAlpha = this.tema === "pergaminho" ? 0.10 : 0.07;
    ctx.lineWidth = 0.7;
    ctx.stroke(this.pathOceano);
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

  posPersonagem(p) {
    const r = this.world.regioes.find(r => r.id === p.regiao);
    if (!r) return { x: 0, y: 0 };
    return { x: r.x + (p.dx || 0), y: r.y + (p.dy || 0) };
  }

  /* ---------- personagens: pino colorido com o nome sobrevoando ---------- */
  _personagens(ctx) {
    const f = this.camadas.personagens.fator;
    const t = this.t, k = this.view.k;
    const esc = f / Math.sqrt(Math.max(0.35, k));
    ctx.save();
    ctx.globalAlpha = this.camadas.personagens.opacidade;
    for (const p of this.world.personagens) {
      const pos = this.posPersonagem(p);
      const sel = this.selecionado && this.selecionado.tipo === "personagem" && this.selecionado.id === p.id;
      const s = 10 * esc;
      const cabeca = { x: pos.x, y: pos.y - s * 2.2 };   // centro da "cabeça" do pino

      // corpo do pino: cabeça redonda + cauda triangular apontando para o local exato
      ctx.beginPath();
      ctx.arc(cabeca.x, cabeca.y, s, 0, Math.PI * 2);
      ctx.moveTo(cabeca.x - s * 0.52, cabeca.y + s * 0.85);
      ctx.lineTo(pos.x, pos.y);
      ctx.lineTo(cabeca.x + s * 0.52, cabeca.y + s * 0.85);
      ctx.closePath();
      ctx.fillStyle = p.cor || "#e0483c";
      ctx.fill();
      ctx.lineWidth = Math.max(0.8, 1.3 * esc * 0.5);
      ctx.strokeStyle = t.tinta;
      ctx.stroke();

      // furo claro no meio da cabeça (acabamento clássico de pino de mapa)
      ctx.beginPath();
      ctx.arc(cabeca.x, cabeca.y, s * 0.36, 0, Math.PI * 2);
      ctx.fillStyle = t.papel;
      ctx.fill();

      if (sel) {
        ctx.strokeStyle = "#e0483c";
        ctx.lineWidth = 2 / k;
        ctx.beginPath(); ctx.arc(cabeca.x, cabeca.y, s * 1.5, 0, Math.PI * 2); ctx.stroke();
      }

      // nome sobrevoando o pino
      const fs = Math.max(8, 11 * esc);
      ctx.font = `600 ${fs}px "Iowan Old Style", Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.lineWidth = Math.max(1.5, 3 * esc * 0.5);
      ctx.strokeStyle = t.rotuloHalo;
      ctx.strokeText(p.nome, cabeca.x, cabeca.y - s * 1.2);
      ctx.fillStyle = t.rotulo;
      ctx.fillText(p.nome, cabeca.x, cabeca.y - s * 1.2);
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
    const raio = this.toque ? 1.9 : 1;   // ponto maior quando se usa o dedo
    for (const r of this.world.regioes) {
      const sel = this.selecionado && this.selecionado.tipo === "regiao" && this.selecionado.id === r.id;
      ctx.beginPath();
      ctx.arc(r.x, r.y, (sel ? 5 : 3) * raio / k, 0, Math.PI * 2);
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

  /* ---------- ciclo de dia e noite: linha de varredura da direita p/ esquerda ----------
     Em vez de tingir o mapa inteiro de uma vez, a transição dia/noite é uma FAIXA
     que atravessa o mapa (sentido direita->esquerda) lentamente. Fora da faixa, o
     mapa fica uniformemente em pleno dia ou em noite cheia. */
  _cicloDiaNoite(ctx, W, H) {
    const cam = this.camadas.diaNoite;
    if (!cam || !cam.visivel || cam.opacidade <= 0) return;

    const PERIODO = 480000;      // 8 minutos por ciclo completo (bem lento)
    const P = W * 2.4;           // comprimento espacial do ciclo (dia+noite+faixas)
    const vel = P / PERIODO;     // px/ms
    const deslocamento = (this._agora() - this.tempoInicial) * vel;

    const faseEm = x => {
      const f = ((deslocamento + x) / P) % 1;
      return f < 0 ? f + 1 : f;
    };

    // paradas exatas de PARADAS_CEU que caem dentro da janela visível [0,W],
    // para uma faixa de transição nítida (sem depender de amostragem grosseira)
    const paradas = [];
    const kMin = Math.floor(deslocamento / P) - 1;
    const kMax = Math.ceil((deslocamento + W) / P) + 1;
    for (let k = kMin; k <= kMax; k++) {
      for (const s of PARADAS_CEU) {
        const x = (k + s.p) * P - deslocamento;
        if (x >= 0 && x <= W) paradas.push({ x, cor: s.cor, int: s.int });
      }
    }
    const b0 = amostrarCiclo(faseEm(0)), bW = amostrarCiclo(faseEm(W));
    paradas.unshift({ x: 0, cor: b0.cor, int: b0.int });
    paradas.push({ x: W, cor: bW.cor, int: bW.int });
    paradas.sort((a, b) => a.x - b.x);

    const grad = ctx.createLinearGradient(0, 0, W, 0);
    let ultimo = -1;
    for (const s of paradas) {
      let offset = s.x / W;
      if (offset <= ultimo) offset = Math.min(1, ultimo + 0.0002);
      ultimo = offset;
      grad.addColorStop(offset, rgba(s.cor, s.int * cam.opacidade));
    }

    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  /* ---------- núcleo de rasterização compartilhado: mesmo método usado pelas nuvens ----------
     Recebe uma lista de círculos ("caroços") já em coordenadas absolutas do mundo e
     rasteriza a silhueta em blocos, em dois níveis (núcleo escuro + borda), via
     varredura por linha (run-length) — em vez de um traço vetorial suave. Usado por
     nuvens, aves e dragão, restrito à caixa que efetivamente cobre os círculos (evita
     varrer o mapa inteiro para silhuetas pequenas). `res` é o tamanho do "pixel": as
     nuvens usam a mesma malha do terreno, mas aves e dragão são pequenos demais para
     essa granulação e passam um `res` próprio, bem mais fino, para o bloco continuar
     nítido em vez de virar pontos esparsos. */
  _rasterizarCarocos(ctx, carocos, corNucleo, corBorda, W, H, res) {
    res = res || (this.grid && this.grid.res);
    if (!res || !carocos.length) return;

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const c of carocos) {
      minX = Math.min(minX, c.x - c.r); maxX = Math.max(maxX, c.x + c.r);
      minY = Math.min(minY, c.y - c.r); maxY = Math.max(maxY, c.y + c.r);
    }
    minX = Math.max(0, minX); minY = Math.max(0, minY);
    maxX = Math.min(W, maxX); maxY = Math.min(H, maxY);
    if (maxX <= minX || maxY <= minY) return;

    const colIni = Math.floor(minX / res), colFim = Math.ceil(maxX / res);
    const rowIni = Math.floor(minY / res), rowFim = Math.ceil(maxY / res);

    const nivelDe = (px, py) => {
      let m = 0;
      for (const c of carocos) {
        const t = 1 - Math.hypot(px - c.x, py - c.y) / c.r;
        if (t > m) m = t;
      }
      return m;
    };
    const estadoDe = (px, py) => {
      const n = nivelDe(px, py);
      return n > 0.55 ? 2 : n > 0.20 ? 1 : 0;
    };

    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    for (let gy = rowIni; gy < rowFim; gy++) {
      const cy = gy * res + res / 2;
      let inicio = -1, estadoAtual = -1;
      for (let gx = colIni; gx <= colFim; gx++) {
        const e = gx < colFim ? estadoDe(gx * res + res / 2, cy) : -1;
        if (e !== estadoAtual) {
          if (inicio >= 0 && estadoAtual > 0) {
            ctx.fillStyle = estadoAtual === 2 ? corNucleo : corBorda;
            ctx.fillRect(inicio * res, gy * res, (gx - inicio) * res, res);
          }
          inicio = gx;
          estadoAtual = e;
        }
      }
    }
    ctx.restore();
  }

  /* ---------- sombras de nuvens: manchas pixeladas na mesma malha do terreno ----------
     Em vez de gradientes suaves, a sombra é rasterizada nas mesmas células da grade
     usada para pintar o bioma — mesma "granulação" do território, com contorno
     nítido em dois níveis (núcleo escuro + borda) em vez de um desvanecimento. */
  /* Cada nuvem é um AGLOMERADO de vários círculos ("caroços") sobrepostos ao
     redor de um centro comum — o formato clássico de nuvem-de-círculos — em
     vez de um único círculo isolado. O grupo inteiro deriva junto. */
  _gerarNuvens() {
    const W = this.world.meta.largura, H = this.world.meta.altura;
    const seed = (this.world.meta.seed | 0) + 7919;
    const qtdGrupos = 5;
    const grupos = [];
    for (let i = 0; i < qtdGrupos; i++) {
      const raioBase = (0.075 + hash2(i, 3, seed) * 0.075) * Math.max(W, H);
      const nCarocos = 5 + Math.floor(hash2(i, 6, seed) * 4); // 5..8 caroços
      const carocos = [];
      let extensao = 0;
      for (let j = 0; j < nCarocos; j++) {
        const ang = hash2(i, 100 + j, seed) * Math.PI * 2;
        const dist = hash2(i, 200 + j, seed) * raioBase * 1.05;
        const r = raioBase * (0.5 + hash2(i, 300 + j, seed) * 0.55);
        const dx = Math.cos(ang) * dist;
        const dy = Math.sin(ang) * dist * 0.6; // achata: nuvens são mais largas que altas
        carocos.push({ dx, dy, r });
        extensao = Math.max(extensao, Math.hypot(dx, dy) + r);
      }
      grupos.push({
        x: hash2(i, 1, seed) * W,
        y: hash2(i, 2, seed) * H,
        ang: hash2(i, 4, seed) * Math.PI * 2,
        vel: (0.006 + hash2(i, 5, seed) * 0.010) * (Math.max(W, H) / 1000),
        carocos,
        extensao
      });
    }
    return grupos;
  }
  _sombraNuvens(ctx, W, H) {
    const cam = this.camadas.nuvens;
    if (!cam || !cam.visivel || cam.opacidade <= 0 || !this.grid) return;
    if (!this._nuvens) this._nuvens = this._gerarNuvens();
    const dt = this._agora() - this.tempoInicial;
    const margem = Math.max(W, H) * 0.3;
    const perW = W + margem * 2, perH = H + margem * 2;

    const carocos = [];
    for (const g of this._nuvens) {
      const dx = Math.cos(g.ang) * g.vel * dt;
      const dy = Math.sin(g.ang) * g.vel * dt;
      const cx = (((g.x + dx + margem) % perW) + perW) % perW - margem;
      const cy = (((g.y + dy + margem) % perH) + perH) % perH - margem;
      for (const c of g.carocos) carocos.push({ x: cx + c.dx, y: cy + c.dy, r: c.r });
    }

    const corNucleo = `rgba(26,28,38,${0.68 * cam.opacidade})`;
    const corBorda = `rgba(48,51,64,${0.36 * cam.opacidade})`;
    this._rasterizarCarocos(ctx, carocos, corNucleo, corBorda, W, H);
  }

  /* ---------- sombra de aves: uma revoada de 5 cruzando o mapa a cada 15s ----------
     Cada ciclo de 15s sorteia (via hash2, determinístico por semente) um trajeto reto
     diferente; o grupo só é desenhado durante a curta janela de voo dentro do ciclo —
     o resto do tempo nada é pintado. O bando entra por um lado do mapa sorteado entre
     os quatro (esquerda/direita/cima/baixo) e sai por outro, para cruzar em direções
     variadas — horizontal, vertical ou diagonal — em vez de sempre atravessar de um
     lado a outro na horizontal. A duração do voo também é sorteada dentro de uma faixa
     sempre lenta, mas inconstante de um ciclo para o outro. As aves voam em formação de
     V (como um bando real), cada uma minúscula e também em forma de V com a ponta
     apontando no sentido do voo, rasterizadas com o mesmo método de círculos
     sobrepostos das nuvens. */
  _sombraPassaros(ctx, W, H) {
    const cam = this.camadas.passaros;
    if (!cam || !cam.visivel || cam.opacidade <= 0 || !this.grid) return;

    const PERIODO = 15000;              // uma revoada a cada 15s
    const VOO_MIN = 9000, VOO_MAX = 13000; // sempre lento, mas com duração inconstante entre ciclos
    const seed = (this.world.meta.seed | 0) + 4051;
    const dt = this._agora() - this.tempoInicial;
    const ciclo = Math.floor(dt / PERIODO);
    const fase = dt % PERIODO;
    const VOO = VOO_MIN + hash2Amplo(ciclo, 11, seed) * (VOO_MAX - VOO_MIN);
    if (fase > VOO) return; // fora da janela de voo deste ciclo

    const t = fase / VOO;
    const margem = Math.max(W, H) * 0.08;

    // ponto sobre um dos 4 lados do mapa (0=esquerda,1=direita,2=topo,3=base),
    // "frac" é a posição ao longo desse lado
    const pontoNoLado = (lado, frac) => {
      switch (lado) {
        case 0: return { x: -margem, y: margem + frac * (H - margem * 2) };
        case 1: return { x: W + margem, y: margem + frac * (H - margem * 2) };
        case 2: return { x: margem + frac * (W - margem * 2), y: -margem };
        default: return { x: margem + frac * (W - margem * 2), y: H + margem };
      }
    };
    const ladoIni = Math.floor(hash2Amplo(ciclo, 1, seed) * 4) % 4;
    let ladoFim = Math.floor(hash2Amplo(ciclo, 12, seed) * 3) % 3;
    if (ladoFim >= ladoIni) ladoFim++; // garante que a saída seja por um lado diferente da entrada

    const p0 = pontoNoLado(ladoIni, hash2Amplo(ciclo, 2, seed));
    const p1 = pontoNoLado(ladoFim, hash2Amplo(ciclo, 3, seed));
    const cx = p0.x + (p1.x - p0.x) * t;
    const cy = p0.y + (p1.y - p0.y) * t;
    const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x); // sentido do voo -> orienta a formação e cada ave

    const r = (0.006 + hash2Amplo(ciclo, 4, seed) * 0.003) * Math.max(W, H); // ave bem pequena
    const resAve = Math.max(1.5, r / 3); // malha própria, bem mais fina que a do terreno
    const espaco = r * 2.6; // espaçamento entre aves na formação
    const bate = 0.6 + Math.sin(dt * 0.018) * 0.4; // batida de asa contínua e sutil

    // formação em V (bando real), líder na ponta, seguida por dois pares atrás
    const FORMACAO = [
      { d: 0, l: 0 },
      { d: -1, l: 1 }, { d: -1, l: -1 },
      { d: -2, l: 2 }, { d: -2, l: -2 }
    ];

    const carocos = [];
    for (const f of FORMACAO) {
      const base = girar(f.d * espaco, f.l * espaco, ang);
      const px0 = cx + base.x, py0 = cy + base.y;
      // cada ave: um pequeno "V" de 3 caroços com a ponta voltada para o sentido do voo
      const tip = girar(r * 1.0, 0, ang);
      const asaE = girar(-r * 0.6, -r * 0.85 * bate, ang);
      const asaD = girar(-r * 0.6, r * 0.85 * bate, ang);
      carocos.push({ x: px0 + tip.x, y: py0 + tip.y, r: r * 0.55 });
      carocos.push({ x: px0 + asaE.x, y: py0 + asaE.y, r: r * 0.6 });
      carocos.push({ x: px0 + asaD.x, y: py0 + asaD.y, r: r * 0.6 });
    }

    const corNucleo = `rgba(20,20,26,${0.7 * cam.opacidade})`;
    const corBorda = `rgba(40,40,48,${0.4 * cam.opacidade})`;
    this._rasterizarCarocos(ctx, carocos, corNucleo, corBorda, W, H, resAve);
  }

  /* ---------- sombra de dragão: passagem rara de um dragão pequeno ----------
     Mesma lógica de janela de voo das aves, mas com ciclo bem mais longo e um
     sorteio extra (CHANCE) que decide se o dragão realmente aparece naquele ciclo —
     nem toda janela tem passagem, reforçando a raridade do evento. A silhueta é um
     corpo segmentado + cauda afunilando + asas em duas partes, todos "caroços"
     rasterizados com o mesmo método das nuvens, para uma arte pixelada bem definida. */
  _sombraDragao(ctx, W, H) {
    const cam = this.camadas.dragao;
    if (!cam || !cam.visivel || cam.opacidade <= 0 || !this.grid) return;

    const PERIODO = 90000;  // uma janela candidata a cada 90s
    const VOO = 7000;       // duração da passagem, em ms
    const CHANCE = 0.5;     // nem toda janela tem dragão -> aparições ocasionais
    const seed = (this.world.meta.seed | 0) + 8837;
    const dt = this._agora() - this.tempoInicial;
    const ciclo = Math.floor(dt / PERIODO);
    const fase = dt % PERIODO;
    if (fase > VOO) return;
    if (hash2Amplo(ciclo, 9, seed) > CHANCE) return; // esta janela não teve dragão

    const t = fase / VOO;
    const margem = Math.max(W, H) * 0.10;
    const lado = hash2Amplo(ciclo, 7, seed) < 0.5 ? -1 : 1;
    const y0 = margem + hash2Amplo(ciclo, 5, seed) * (H - margem * 2);
    const y1 = margem + hash2Amplo(ciclo, 6, seed) * (H - margem * 2);
    const xIni = lado < 0 ? -margem : W + margem;
    const xFim = lado < 0 ? W + margem : -margem;
    const cx = xIni + (xFim - xIni) * t;
    const cy = y0 + (y1 - y0) * t;
    const ang = Math.atan2(y1 - y0, xFim - xIni); // sentido do voo -> cabeça sempre na frente

    const r = (0.020 + hash2Amplo(ciclo, 8, seed) * 0.010) * Math.max(W, H);
    const resDragao = Math.max(2, r / 9); // malha própria, para a silhueta ficar bem definida
    const bate = 0.55 + Math.sin(dt * 0.006) * 0.45; // batida de asa lenta

    // desenho local "apontando para +x": cabeça na frente, corpo, cauda afunilando
    // atrás, e um par de asas em duas partes (interna + ponta) para mais detalhe
    const LOCAIS = [
      { x: 1.30, y: 0, r: 0.42 },              // cabeça
      { x: 0.70, y: 0, r: 0.52 },               // pescoço
      { x: 0.00, y: 0, r: 0.62 },               // torso
      { x: -0.75, y: 0, r: 0.55 },              // torso traseiro
      { x: -1.40, y: 0, r: 0.35 },              // início da cauda
      { x: -2.00, y: 0, r: 0.20 },              // ponta da cauda
      { x: -0.10, y: -0.95 * bate, r: 0.48 },   // asa esquerda (interna)
      { x: -0.60, y: -1.35 * bate, r: 0.32 },   // asa esquerda (ponta)
      { x: -0.10, y: 0.95 * bate, r: 0.48 },    // asa direita (interna)
      { x: -0.60, y: 1.35 * bate, r: 0.32 }     // asa direita (ponta)
    ];

    const carocos = LOCAIS.map(p => {
      const g = girar(p.x * r, p.y * r, ang);
      return { x: cx + g.x, y: cy + g.y, r: p.r * r };
    });

    const corNucleo = `rgba(14,14,18,${0.72 * cam.opacidade})`;
    const corBorda = `rgba(34,34,40,${0.4 * cam.opacidade})`;
    this._rasterizarCarocos(ctx, carocos, corNucleo, corBorda, W, H, resDragao);
  }

  _vinheta(ctx, W, H) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, this.t.vinheta);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  /* ---------- interação ---------- */
  /** @param {number} [folga] multiplicador do alvo de toque (2 no dedo, 1 no mouse) */
  // hit-test restrito a personagens — usado no modo jogador, para que um pino
  // nunca perca a prioridade para uma cidade/região por baixo dele (acharEm
  // normal testa cidades antes de personagens, e personagens costumam ficar
  // bem em cima de uma cidade)
  acharPersonagemEm(x, y, folga) {
    const k = this.view.k;
    const f = folga || 1;
    const tolC = 12 * f / k;
    for (const pz of this.world.personagens) {
      const p = this.posPersonagem(pz);
      if (Math.hypot(p.x - x, p.y - y) < tolC) return { tipo: "personagem", id: pz.id };
    }
    return null;
  }

  acharEm(x, y, folga) {
    const k = this.view.k;
    const f = folga || 1;
    const tolC = 12 * f / k, tolR = 10 * f / k;
    for (const c of this.world.cidades) {
      const p = this.posCidade(c);
      if (Math.hypot(p.x - x, p.y - y) < tolC) return { tipo: "cidade", id: c.id };
    }
    for (const pz of this.world.personagens) {
      const p = this.posPersonagem(pz);
      if (Math.hypot(p.x - x, p.y - y) < tolC) return { tipo: "personagem", id: pz.id };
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
