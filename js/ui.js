/* =============================================================
   MALUNAR MAP MAKER — INTERFACE E EDIÇÃO
   ============================================================= */

const clonar = o => JSON.parse(JSON.stringify(o));
const $  = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));

let world = clonar(MALUNAR_WORLD);
const canvas = $("#mapa");
const R = new MapRenderer(canvas, world);

/* ---------- redesenho agendado ---------- */
let pedido = null;
function pintar() {
  if (pedido) return;
  pedido = requestAnimationFrame(() => { pedido = null; R.desenhar(); });
}
function reconstruir() { R.marcarSujo(); pintar(); }

/**
 * Enquanto o dedo/mouse desliza, reconstrói em modo rascunho (malha grossa);
 * ao soltar, refaz na qualidade cheia. É o que mantém os controles
 * respondendo de imediato no celular.
 */
function reconstruirSuave() {
  R.rascunho = true;
  reconstruir();
}
function fimDoDeslize() {
  if (R.rascunho) { R.rascunho = false; reconstruir(); }
}
function ligarDeslize(input) {
  input.addEventListener("change", fimDoDeslize);
  input.addEventListener("pointerup", fimDoDeslize);
  input.addEventListener("pointercancel", fimDoDeslize);
}

/* =============================================================
   MODO JOGADOR / MESTRE
   -------------------------------------------------------------
   No modo jogador a pessoa só pode arrastar personagens no mapa: os
   painéis de camadas/edição ficam ocultos (CSS) e as demais interações
   do mapa — arrastar regiões/cidades/fendas, menu de contexto, excluir
   com Delete, salvar/carregar/restaurar o mundo — são desativadas aqui.
   ============================================================= */
let modoJogador = localStorage.getItem("malunar_modo_jogador") === "1";

function aplicarModoJogador() {
  document.body.classList.toggle("modo-jogador", modoJogador);
  const btn = $("#btnModo");
  btn.textContent = "Modo: " + (modoJogador ? "Jogador" : "Mestre");
  btn.classList.toggle("jogador", modoJogador);
  btn.title = modoJogador
    ? "No modo jogador só é possível mover os personagens no mapa"
    : "No modo mestre todas as ferramentas de edição ficam disponíveis";
  ["#btnSalvar", "#btnCarregar", "#btnReset"].forEach(sel => { $(sel).disabled = modoJogador; });
  if (modoJogador) { R.selecionado = null; fecharMenuContexto(); }
  redimensionar();
}

/* =============================================================
   PAINEL DE CAMADAS
   ============================================================= */
const CAMADA_TEM_FATOR = {
  bioma: "Tamanho das regiões",
  politica: "Alcance da influência",
  religiao: "Alcance da influência",
  fendas: "Raio das fendas",
  cidades: "Tamanho dos marcadores",
  aliancas: "Espessura das linhas",
  relevo: null,
  rotulos: null,
  diaNoite: null,
  nuvens: null,
  passaros: null,
  dragao: null,
  personagens: "Tamanho dos marcadores"
};
const CAMADA_RECONSTROI = { bioma: 1, politica: 1, religiao: 1 };

function montarCamadas() {
  const box = $("#listaCamadas");
  box.innerHTML = "";
  for (const [id, c] of Object.entries(R.camadas)) {
    const div = document.createElement("div");
    div.className = "camada";
    const rotFator = CAMADA_TEM_FATOR[id];
    div.innerHTML = `
      <div class="cab">
        <input type="checkbox" ${c.visivel ? "checked" : ""} id="vis_${id}">
        <label for="vis_${id}">${c.nome}</label>
      </div>
      <div class="sub">
        <span>Opac.</span>
        <input type="range" min="0" max="1" step="0.01" value="${c.opacidade}" data-tipo="opacidade">
        <output>${c.opacidade.toFixed(2)}</output>
        ${rotFator ? `
        <span title="${rotFator}">Tam.</span>
        <input type="range" min="0.2" max="2.5" step="0.01" value="${c.fator}" data-tipo="fator">
        <output>${c.fator.toFixed(2)}×</output>` : ""}
      </div>`;

    div.querySelector(`#vis_${id}`).onchange = e => {
      c.visivel = e.target.checked;
      pintar();
    };
    div.querySelectorAll("input[type=range]").forEach(inp => {
      inp.oninput = e => {
        const v = parseFloat(e.target.value);
        const tipo = e.target.dataset.tipo;
        c[tipo] = v;
        e.target.nextElementSibling.textContent = tipo === "fator" ? v.toFixed(2) + "×" : v.toFixed(2);
        if (tipo === "fator" && CAMADA_RECONSTROI[id]) reconstruirSuave(); else pintar();
      };
      if (inp.dataset.tipo === "fator" && CAMADA_RECONSTROI[id]) ligarDeslize(inp);
    });
    box.appendChild(div);
  }
}

/* =============================================================
   CONTROLES GLOBAIS DO MUNDO
   ============================================================= */
function ligarGlobais() {
  const esc = $("#rngEscala"), rug = $("#rngRug"), res = $("#rngRes"), seed = $("#numSeed"), mar = $("#rngMar");
  if (world.meta.nivelMar == null) world.meta.nivelMar = 1.0;
  esc.value = world.meta.escalaGlobal;
  rug.value = world.meta.rugosidade;
  res.value = world.meta.resolucao;
  seed.value = world.meta.seed;
  mar.value = world.meta.nivelMar;
  $("#outEscala").textContent = (+esc.value).toFixed(2);
  $("#outRug").textContent = (+rug.value).toFixed(2);
  $("#outRes").textContent = res.value + " px";
  $("#outMar").textContent = (+mar.value).toFixed(2);

  esc.oninput = e => { world.meta.escalaGlobal = +e.target.value; $("#outEscala").textContent = (+e.target.value).toFixed(2); reconstruirSuave(); };
  rug.oninput = e => { world.meta.rugosidade = +e.target.value; $("#outRug").textContent = (+e.target.value).toFixed(2); reconstruirSuave(); };
  mar.oninput = e => { world.meta.nivelMar = +e.target.value; $("#outMar").textContent = (+e.target.value).toFixed(2); reconstruirSuave(); };
  res.oninput = e => { world.meta.resolucao = +e.target.value; $("#outRes").textContent = e.target.value + " px"; reconstruirSuave(); };
  [esc, rug, mar, res].forEach(ligarDeslize);
  seed.onchange = e => { world.meta.seed = +e.target.value | 0; reconstruir(); };
  $("#btnSeed").onclick = () => {
    world.meta.seed = Math.floor(Math.random() * 9e7);
    seed.value = world.meta.seed;
    reconstruir();
  };
  $("#chkPontos").onchange = e => { R.mostrarPontos = e.target.checked; pintar(); };
}

/* =============================================================
   LEGENDA
   ============================================================= */
function montarLegenda() {
  const box = $("#legenda");
  const usados = k => new Set(world.regioes.map(r => r[k]));
  const grupo = (titulo, tabela, chave) => {
    const u = usados(chave);
    const itens = Object.entries(tabela).filter(([k]) => u.has(k));
    if (!itens.length) return "";
    return `<div class="grupo"><div class="titulo">${titulo}</div>` +
      itens.map(([, v]) => `<div class="legItem"><span class="amostra" style="background:${v.cor}"></span>${v.nome}</div>`).join("") +
      `</div>`;
  };
  const rel = {
    alianca: ["Aliança", "#3fa06a"], comercio: ["Comércio", "#c9a227"],
    vassalagem: ["Vassalagem", "#6a8fd0"], rivalidade: ["Rivalidade", "#d06a2a"], guerra: ["Guerra", "#c02f2f"]
  };
  box.innerHTML =
    grupo("Bioma", world.biomas, "bioma") +
    grupo("Política", world.politicas, "politica") +
    grupo("Religião", world.religioes, "religiao") +
    `<div class="grupo"><div class="titulo">Relações</div>` +
      Object.values(rel).map(([n, c]) => `<div class="legItem"><span class="amostra" style="background:${c}"></span>${n}</div>`).join("") +
    `</div>` +
    `<div class="grupo"><div class="titulo">Fenda do Véu</div>
       <div class="legItem"><span class="amostra" style="background:linear-gradient(90deg,#eee1ff,#a85ceb,#3060dc)"></span>quanto maior a bolinha, maior a fenda</div>
     </div>`;
}

/* =============================================================
   ABAS
   ============================================================= */
$$(".aba").forEach(b => b.onclick = () => {
  $$(".aba").forEach(x => x.classList.remove("ativa"));
  $$(".painelAba").forEach(x => x.classList.remove("ativa"));
  b.classList.add("ativa");
  $("#aba-" + b.dataset.aba).classList.add("ativa");
});

/* ---------- helpers de formulário ---------- */
function opcoes(tabela, sel) {
  return Object.entries(tabela)
    .map(([k, v]) => `<option value="${k}" ${k === sel ? "selected" : ""}>${v.nome}</option>`).join("");
}
function opcoesRegioes(sel) {
  return world.regioes.map(r => `<option value="${r.id}" ${r.id === sel ? "selected" : ""}>${r.nome}</option>`).join("");
}
function novoId(prefixo) {
  return prefixo + "_" + Math.random().toString(36).slice(2, 8);
}
function abrirItem(el) {
  el.classList.toggle("aberto");
}
function garantirDocumento(item) {
  if (!item.documento) item.documento = { url: "", topico: "" };
  return item.documento;
}
/* Monta o fragmento (#...) que leva o navegador até o tópico.
   - "heading=h.abc" ou ":~:text=..." já vêm prontos (é o que o Google Docs
     entrega em "Copiar link para o título") e são usados como estão.
   - "monte-do-ouro": âncora simples.
   - "Monte do Ouro" (com espaços): âncora + diretiva de texto, para o
     navegador rolar até o trecho mesmo quando a página não tem âncora. */
function fragmentoDoTopico(topico) {
  const bruto = String(topico || "").replace(/^#+/, "").trim();
  if (!bruto) return "";
  if (bruto.startsWith(":~:") || /^[\w.-]+=/.test(bruto)) return bruto;

  const ancora = bruto.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (!/\s/.test(bruto)) return ancora || bruto;

  // Na diretiva de texto o "-" também precisa ser escapado.
  const trecho = encodeURIComponent(bruto).replace(/-/g, "%2D");
  return `${ancora}:~:text=${trecho}`;
}
function urlDoDocumento(item) {
  const documento = item && item.documento;
  if (!documento || !documento.url) return null;
  try {
    const url = new URL(documento.url, document.baseURI);
    if (!["http:", "https:", "file:"].includes(url.protocol)) return null;
    const fragmento = fragmentoDoTopico(documento.topico);
    if (fragmento) url.hash = fragmento;
    return url.href;
  } catch {
    return null;
  }
}
function abrirDocumentoDoAlvo(alvo) {
  if (!alvo || !["regiao", "cidade"].includes(alvo.tipo)) return false;
  const item = alvo.tipo === "regiao"
    ? world.regioes.find(r => r.id === alvo.id)
    : world.cidades.find(c => c.id === alvo.id);
  const url = urlDoDocumento(item);
  if (!url) return false;
  window.open(url, "_blank", "noopener");
  return true;
}

/* =============================================================
   ABA REGIÕES
   ============================================================= */
function montarRegioes() {
  const box = $("#listaRegioes");
  const filtro = ($("#buscaRegiao").value || "").toLowerCase();
  const abertos = new Set(Array.from(box.querySelectorAll(".item.aberto")).map(e => e.dataset.id));
  box.innerHTML = "";
  const lista = world.regioes.filter(r => r.nome.toLowerCase().includes(filtro));
  if (!lista.length) { box.innerHTML = `<div class="vazio">Nenhuma região encontrada.</div>`; return; }

  for (const r of lista) {
    const documento = garantirDocumento(r);
    const bioma = world.biomas[r.bioma] || { cor: "#888", nome: "?" };
    const pol = world.politicas[r.politica] || { nome: "—" };
    const el = document.createElement("div");
    el.className = "item" + (abertos.has(r.id) ? " aberto" : "") +
      (R.selecionado && R.selecionado.tipo === "regiao" && R.selecionado.id === r.id ? " sel" : "");
    el.dataset.id = r.id;
    el.innerHTML = `
      <div class="cabecalho">
        <span class="bolinha" style="background:${bioma.cor}"></span>
        <span class="nome">${r.nome}</span>
        <span class="tagIlha" ${r.ilha ? "" : 'hidden'} title="Região insular">ILHA</span>
        <span class="tag">${pol.nome}</span>
      </div>
      <div class="corpo">
        <div class="grade2">
          <div class="full"><span class="rot">Nome</span><input type="text" data-c="nome" value="${r.nome.replace(/"/g, "&quot;")}"></div>

          <div class="full"><span class="rot">Tamanho do território <output>${r.peso}</output></span>
            <input type="range" data-c="peso" min="20" max="400" step="1" value="${r.peso}"></div>

          <div><span class="rot">Fator político <output>${(r.pesoPolitico ?? 1).toFixed(2)}</output></span>
            <input type="range" data-c="pesoPolitico" min="0.2" max="2.5" step="0.01" value="${r.pesoPolitico ?? 1}"></div>
          <div><span class="rot">Fator religioso <output>${(r.pesoReligioso ?? 1).toFixed(2)}</output></span>
            <input type="range" data-c="pesoReligioso" min="0.2" max="2.5" step="0.01" value="${r.pesoReligioso ?? 1}"></div>

          <div class="full"><label class="check"><input type="checkbox" data-c="ilha" ${r.ilha ? "checked" : ""}>
            Ilha — isolada do continente por um anel de mar</label></div>

          <div><span class="rot">Bioma</span><select data-c="bioma">${opcoes(world.biomas, r.bioma)}</select></div>
          <div><span class="rot">Política</span><select data-c="politica">${opcoes(world.politicas, r.politica)}</select></div>

          <div class="full"><span class="rot">Religião / culto</span><select data-c="religiao">${opcoes(world.religioes, r.religiao)}</select></div>

          <div><span class="rot">X</span><input type="number" data-c="x" value="${Math.round(r.x)}"></div>
          <div><span class="rot">Y</span><input type="number" data-c="y" value="${Math.round(r.y)}"></div>

          <div class="full"><span class="rot">Raças</span><input type="text" data-c="racas" value="${(r.racas || []).join(", ")}"></div>
          <div class="full"><span class="rot">Anotação</span><textarea data-c="nota">${r.nota || ""}</textarea></div>
          <div class="full"><span class="rot">Documento Word / página</span><input type="url" data-c="documentoUrl" placeholder="https://.../documento.docx" value="${(documento.url || "").replace(/"/g, "&quot;")}"></div>
          <div class="full"><span class="rot">Tópico ou âncora <small>(cole a âncora do título, ou o texto exato)</small></span><input type="text" data-c="documentoTopico" placeholder="heading=h.abc123 ou Monte do Ouro" value="${(documento.topico || "").replace(/"/g, "&quot;")}"></div>
        </div>
        <div class="rodapeItem">
          <button class="mini" data-acao="focar">Centralizar</button>
          <button class="mini" data-acao="duplicar">Duplicar</button>
          <button class="mini perigo" data-acao="remover">Remover</button>
        </div>
      </div>`;

    el.querySelector(".cabecalho").onclick = () => {
      abrirItem(el);
      R.selecionado = { tipo: "regiao", id: r.id };
      $$("#listaRegioes .item").forEach(x => x.classList.toggle("sel", x.dataset.id === r.id));
      pintar();
    };

    el.querySelectorAll("[data-c]").forEach(inp => {
      const campo = inp.dataset.c;
      const ev = inp.type === "range" ? "input" : "change";
      inp.addEventListener(ev, e => {
        let v = e.target.value;
        if (["peso", "pesoPolitico", "pesoReligioso", "x", "y"].includes(campo)) v = parseFloat(v);
        if (campo === "racas") v = v.split(",").map(s => s.trim()).filter(Boolean);
        if (campo === "documentoUrl" || campo === "documentoTopico") {
          documento[campo === "documentoUrl" ? "url" : "topico"] = v.trim();
          return;
        }
        if (campo === "ilha") {
          v = e.target.checked;
          el.querySelector(".tagIlha").hidden = !v;
        }
        r[campo] = v;
        const out = e.target.parentElement.querySelector("output");
        if (out) out.textContent = typeof v === "number" ? (campo === "peso" ? v : v.toFixed(2)) : v;
        if (campo === "nome") { el.querySelector(".nome").textContent = v; montarLegenda(); }
        if (campo === "bioma") el.querySelector(".bolinha").style.background = (world.biomas[v] || {}).cor || "#888";
        if (campo === "politica") el.querySelector(".tag").textContent = (world.politicas[v] || {}).nome || "—";
        if (["bioma", "politica", "religiao"].includes(campo)) montarLegenda();
        if (inp.type === "range") reconstruirSuave(); else reconstruir();
      });
      if (inp.type === "range") ligarDeslize(inp);
    });

    el.querySelector('[data-acao="focar"]').onclick = () => centralizarEm(r.x, r.y);
    el.querySelector('[data-acao="duplicar"]').onclick = () => {
      const novo = clonar(r);
      novo.id = novoId("reg");
      novo.nome = r.nome + " (cópia)";
      novo.x += 40; novo.y += 40;
      world.regioes.push(novo);
      montarTudo(); reconstruir();
    };
    el.querySelector('[data-acao="remover"]').onclick = () => {
      if (world.regioes.length <= 2) return alert("O mapa precisa de pelo menos 2 regiões.");
      if (!confirm(`Remover a região "${r.nome}"?\nCidades, personagens e relações ligadas a ela também serão removidos.`)) return;
      world.regioes = world.regioes.filter(x => x.id !== r.id);
      world.cidades = world.cidades.filter(c => c.regiao !== r.id);
      world.personagens = world.personagens.filter(p => p.regiao !== r.id);
      world.aliancas = world.aliancas.filter(a => a.de !== r.id && a.para !== r.id);
      R.selecionado = null;
      montarTudo(); reconstruir();
    };

    box.appendChild(el);
  }
}

/* =============================================================
   ABA CIDADES
   ============================================================= */
const TIPOS_CIDADE = { capital: "Capital", cidade: "Cidade", vila: "Vila", porto: "Porto", fortaleza: "Fortaleza", ruina: "Ruína" };

function montarCidades() {
  const box = $("#listaCidades");
  const filtro = ($("#buscaCidade").value || "").toLowerCase();
  const abertos = new Set(Array.from(box.querySelectorAll(".item.aberto")).map(e => e.dataset.id));
  box.innerHTML = "";
  const lista = world.cidades.filter(c => c.nome.toLowerCase().includes(filtro));
  if (!lista.length) { box.innerHTML = `<div class="vazio">Nenhuma cidade encontrada.</div>`; return; }

  for (const c of lista) {
    const documento = garantirDocumento(c);
    const reg = world.regioes.find(r => r.id === c.regiao);
    const el = document.createElement("div");
    el.className = "item" + (abertos.has(c.id) ? " aberto" : "") +
      (R.selecionado && R.selecionado.tipo === "cidade" && R.selecionado.id === c.id ? " sel" : "");
    el.dataset.id = c.id;
    el.innerHTML = `
      <div class="cabecalho">
        <span class="bolinha" style="background:#f0e6cf"></span>
        <span class="nome">${c.nome}</span>
        <span class="tag">${TIPOS_CIDADE[c.tipo] || c.tipo}</span>
      </div>
      <div class="corpo">
        <div class="grade2">
          <div class="full"><span class="rot">Nome</span><input type="text" data-c="nome" value="${c.nome.replace(/"/g, "&quot;")}"></div>
          <div><span class="rot">Tipo</span><select data-c="tipo">
            ${Object.entries(TIPOS_CIDADE).map(([k, v]) => `<option value="${k}" ${k === c.tipo ? "selected" : ""}>${v}</option>`).join("")}
          </select></div>
          <div><span class="rot">Região</span><select data-c="regiao">${opcoesRegioes(c.regiao)}</select></div>
          <div><span class="rot">Deslocamento X</span><input type="number" data-c="dx" value="${c.dx || 0}"></div>
          <div><span class="rot">Deslocamento Y</span><input type="number" data-c="dy" value="${c.dy || 0}"></div>
          <div class="full"><span class="rot">Anotação</span><textarea data-c="nota">${c.nota || ""}</textarea></div>
          <div class="full"><span class="rot">Documento Word / página</span><input type="url" data-c="documentoUrl" placeholder="https://.../documento.docx" value="${(documento.url || "").replace(/"/g, "&quot;")}"></div>
          <div class="full"><span class="rot">Tópico ou âncora <small>(cole a âncora do título, ou o texto exato)</small></span><input type="text" data-c="documentoTopico" placeholder="heading=h.abc123 ou Monte do Ouro" value="${(documento.topico || "").replace(/"/g, "&quot;")}"></div>
        </div>
        <div class="rodapeItem">
          <button class="mini" data-acao="focar">Centralizar</button>
          <button class="mini perigo" data-acao="remover">Remover</button>
        </div>
      </div>`;

    el.querySelector(".cabecalho").onclick = () => {
      abrirItem(el);
      R.selecionado = { tipo: "cidade", id: c.id };
      $$("#listaCidades .item").forEach(x => x.classList.toggle("sel", x.dataset.id === c.id));
      pintar();
    };
    el.querySelectorAll("[data-c]").forEach(inp => {
      inp.addEventListener("change", e => {
        let v = e.target.value;
        if (["dx", "dy"].includes(inp.dataset.c)) v = parseFloat(v) || 0;
        if (inp.dataset.c === "documentoUrl" || inp.dataset.c === "documentoTopico") {
          documento[inp.dataset.c === "documentoUrl" ? "url" : "topico"] = v.trim();
          return;
        }
        c[inp.dataset.c] = v;
        if (inp.dataset.c === "nome") el.querySelector(".nome").textContent = v;
        if (inp.dataset.c === "tipo") el.querySelector(".tag").textContent = TIPOS_CIDADE[v];
        pintar();
      });
    });
    el.querySelector('[data-acao="focar"]').onclick = () => { const p = R.posCidade(c); centralizarEm(p.x, p.y); };
    el.querySelector('[data-acao="remover"]').onclick = () => {
      if (!confirm(`Remover a cidade "${c.nome}"?`)) return;
      world.cidades = world.cidades.filter(x => x.id !== c.id);
      montarCidades(); pintar();
    };
    box.appendChild(el);
  }
}

/* =============================================================
   ABA PERSONAGENS
   ============================================================= */
const PALETA_PERSONAGEM = ["#e0483c", "#4a7ea0", "#3fa06a", "#c9a227", "#8a5cd6", "#d06a2a", "#c0508a", "#3f9e8c"];

function montarPersonagens() {
  const box = $("#listaPersonagens");
  const filtro = ($("#buscaPersonagem").value || "").toLowerCase();
  const abertos = new Set(Array.from(box.querySelectorAll(".item.aberto")).map(e => e.dataset.id));
  box.innerHTML = "";
  const lista = world.personagens.filter(p => p.nome.toLowerCase().includes(filtro));
  if (!lista.length) { box.innerHTML = `<div class="vazio">Nenhum personagem encontrado.</div>`; return; }

  for (const p of lista) {
    const reg = world.regioes.find(r => r.id === p.regiao);
    const el = document.createElement("div");
    el.className = "item" + (abertos.has(p.id) ? " aberto" : "") +
      (R.selecionado && R.selecionado.tipo === "personagem" && R.selecionado.id === p.id ? " sel" : "");
    el.dataset.id = p.id;
    el.innerHTML = `
      <div class="cabecalho">
        <span class="bolinha" style="background:${p.cor || "#e0483c"}"></span>
        <span class="nome">${p.nome}</span>
        <span class="tag">${reg ? reg.nome : "—"}</span>
      </div>
      <div class="corpo">
        <div class="grade2">
          <div class="full"><span class="rot">Nome</span><input type="text" data-c="nome" value="${p.nome.replace(/"/g, "&quot;")}"></div>
          <div><span class="rot">Cor do pino</span><input type="color" data-c="cor" value="${p.cor || "#e0483c"}"></div>
          <div><span class="rot">Território</span><select data-c="regiao">${opcoesRegioes(p.regiao)}</select></div>
          <div><span class="rot">Deslocamento X</span><input type="number" data-c="dx" value="${p.dx || 0}"></div>
          <div><span class="rot">Deslocamento Y</span><input type="number" data-c="dy" value="${p.dy || 0}"></div>
          <div class="full"><span class="rot">Anotação</span><textarea data-c="nota">${p.nota || ""}</textarea></div>
        </div>
        <div class="rodapeItem">
          <button class="mini" data-acao="focar">Centralizar</button>
          <button class="mini perigo" data-acao="remover">Remover</button>
        </div>
      </div>`;

    el.querySelector(".cabecalho").onclick = () => {
      abrirItem(el);
      R.selecionado = { tipo: "personagem", id: p.id };
      $$("#listaPersonagens .item").forEach(x => x.classList.toggle("sel", x.dataset.id === p.id));
      pintar();
    };
    el.querySelectorAll("[data-c]").forEach(inp => {
      inp.addEventListener("change", e => {
        let v = e.target.value;
        if (["dx", "dy"].includes(inp.dataset.c)) v = parseFloat(v) || 0;
        p[inp.dataset.c] = v;
        if (inp.dataset.c === "nome") el.querySelector(".nome").textContent = v;
        if (inp.dataset.c === "cor") el.querySelector(".bolinha").style.background = v;
        if (inp.dataset.c === "regiao") {
          el.querySelector(".tag").textContent = (world.regioes.find(r => r.id === v) || {}).nome || "—";
          // O deslocamento antigo era relativo ao território anterior: sem
          // zerá-lo o pino não cai dentro do novo território, só "some".
          p.dx = 0; p.dy = 0;
          const ix = el.querySelector('[data-c="dx"]'), iy = el.querySelector('[data-c="dy"]');
          if (ix) ix.value = 0;
          if (iy) iy.value = 0;
          const pos = R.posPersonagem(p);
          centralizarEm(pos.x, pos.y);
        }
        pintar();
      });
    });
    el.querySelector('[data-acao="focar"]').onclick = () => { const pos = R.posPersonagem(p); centralizarEm(pos.x, pos.y); };
    el.querySelector('[data-acao="remover"]').onclick = () => {
      if (!confirm(`Remover o personagem "${p.nome}"?`)) return;
      world.personagens = world.personagens.filter(x => x.id !== p.id);
      montarPersonagens(); pintar();
    };
    box.appendChild(el);
  }
}

/* =============================================================
   ABA FENDAS DO VÉU
   ============================================================= */
function montarFendas() {
  const box = $("#listaFendas");
  const filtro = ($("#buscaFenda").value || "").toLowerCase();
  const abertos = new Set(Array.from(box.querySelectorAll(".item.aberto")).map(e => e.dataset.id));
  box.innerHTML = "";
  const lista = world.fendas.filter(f => f.nome.toLowerCase().includes(filtro));
  if (!lista.length) { box.innerHTML = `<div class="vazio">Nenhuma fenda encontrada.</div>`; return; }

  for (const f of lista) {
    const el = document.createElement("div");
    el.className = "item" + (abertos.has(f.id) ? " aberto" : "") +
      (R.selecionado && R.selecionado.tipo === "fenda" && R.selecionado.id === f.id ? " sel" : "");
    el.dataset.id = f.id;
    el.innerHTML = `
      <div class="cabecalho">
        <span class="bolinha" style="background:radial-gradient(circle,#efe2ff,#a85ceb 45%,#3060dc)"></span>
        <span class="nome">${f.nome}</span>
        <span class="tag">${Math.round(f.tamanho * 100)}%</span>
      </div>
      <div class="corpo">
        <div class="grade2">
          <div class="full"><span class="rot">Nome</span><input type="text" data-c="nome" value="${f.nome.replace(/"/g, "&quot;")}"></div>
          <div class="full"><span class="rot">Tamanho da fenda <output>${f.tamanho.toFixed(2)}</output></span>
            <input type="range" data-c="tamanho" min="0.05" max="1.6" step="0.01" value="${f.tamanho}"></div>
          <div><span class="rot">X</span><input type="number" data-c="x" value="${Math.round(f.x)}"></div>
          <div><span class="rot">Y</span><input type="number" data-c="y" value="${Math.round(f.y)}"></div>
          <div class="full"><span class="rot">Anotação</span><textarea data-c="nota">${f.nota || ""}</textarea></div>
        </div>
        <div class="rodapeItem">
          <button class="mini" data-acao="focar">Centralizar</button>
          <button class="mini perigo" data-acao="remover">Remover</button>
        </div>
      </div>`;

    el.querySelector(".cabecalho").onclick = () => {
      abrirItem(el);
      R.selecionado = { tipo: "fenda", id: f.id };
      $$("#listaFendas .item").forEach(x => x.classList.toggle("sel", x.dataset.id === f.id));
      pintar();
    };
    el.querySelectorAll("[data-c]").forEach(inp => {
      const ev = inp.type === "range" ? "input" : "change";
      inp.addEventListener(ev, e => {
        let v = e.target.value;
        if (["tamanho", "x", "y"].includes(inp.dataset.c)) v = parseFloat(v);
        f[inp.dataset.c] = v;
        const out = e.target.parentElement.querySelector("output");
        if (out) out.textContent = (+v).toFixed(2);
        if (inp.dataset.c === "nome") el.querySelector(".nome").textContent = v;
        if (inp.dataset.c === "tamanho") el.querySelector(".tag").textContent = Math.round(v * 100) + "%";
        pintar();
      });
    });
    el.querySelector('[data-acao="focar"]').onclick = () => centralizarEm(f.x, f.y);
    el.querySelector('[data-acao="remover"]').onclick = () => {
      if (!confirm(`Remover a fenda "${f.nome}"?`)) return;
      world.fendas = world.fendas.filter(x => x.id !== f.id);
      montarFendas(); pintar();
    };
    box.appendChild(el);
  }
}

/* =============================================================
   ABA PODERES (políticas / religiões / biomas)
   ============================================================= */
function montarTabela(alvo, tabela, chaveUso, temCorEscura) {
  const box = $(alvo);
  box.innerHTML = "";
  for (const [k, v] of Object.entries(tabela)) {
    const uso = world.regioes.filter(r => r[chaveUso] === k).length;
    const el = document.createElement("div");
    el.className = "item";
    el.innerHTML = `
      <div class="cabecalho">
        <span class="bolinha" style="background:${v.cor}"></span>
        <span class="nome">${v.nome}</span>
        <span class="tag">${uso} reg.</span>
      </div>
      <div class="corpo">
        <div class="grade2">
          <div class="full"><span class="rot">Nome</span><input type="text" data-c="nome" value="${v.nome.replace(/"/g, "&quot;")}"></div>
          <div><span class="rot">Cor</span><input type="color" data-c="cor" value="${v.cor}"></div>
          ${temCorEscura ? `<div><span class="rot">Cor de sombra</span><input type="color" data-c="corEscura" value="${v.corEscura || v.cor}"></div>` : `<div></div>`}
          <div class="full"><span class="rot">Descrição</span><textarea data-c="desc">${v.desc || ""}</textarea></div>
        </div>
        <div class="rodapeItem">
          <button class="mini perigo" data-acao="remover">Remover</button>
        </div>
      </div>`;
    el.querySelector(".cabecalho").onclick = () => abrirItem(el);
    el.querySelectorAll("[data-c]").forEach(inp => {
      inp.addEventListener("input", e => {
        v[inp.dataset.c] = e.target.value;
        if (inp.dataset.c === "nome") el.querySelector(".nome").textContent = e.target.value;
        if (inp.dataset.c === "cor") el.querySelector(".bolinha").style.background = e.target.value;
        montarLegenda();
        reconstruir();
      });
    });
    el.querySelector('[data-acao="remover"]').onclick = () => {
      if (uso > 0) return alert(`Não é possível remover: ${uso} região(ões) ainda usam este item.`);
      delete tabela[k];
      montarTudo(); reconstruir();
    };
    box.appendChild(el);
  }
}

function montarPoderes() {
  montarTabela("#listaPoliticas", world.politicas, "politica", false);
  montarTabela("#listaReligioes", world.religioes, "religiao", false);
  montarTabela("#listaBiomas", world.biomas, "bioma", true);
}

/* =============================================================
   ABA ALIANÇAS
   ============================================================= */
const TIPOS_REL = { alianca: "Aliança", comercio: "Comércio", vassalagem: "Vassalagem", rivalidade: "Rivalidade", guerra: "Guerra" };
const COR_REL = { alianca: "#3fa06a", comercio: "#c9a227", vassalagem: "#6a8fd0", rivalidade: "#d06a2a", guerra: "#c02f2f" };

function montarAliancas() {
  const box = $("#listaAliancas");
  box.innerHTML = "";
  if (!world.aliancas.length) { box.innerHTML = `<div class="vazio">Nenhuma relação cadastrada.</div>`; return; }
  world.aliancas.forEach((a, i) => {
    const nomeDe = (world.regioes.find(r => r.id === a.de) || {}).nome || "?";
    const nomePara = (world.regioes.find(r => r.id === a.para) || {}).nome || "?";
    const el = document.createElement("div");
    el.className = "item";
    el.innerHTML = `
      <div class="cabecalho">
        <span class="bolinha" style="background:${COR_REL[a.tipo] || "#888"}"></span>
        <span class="nome">${nomeDe} → ${nomePara}</span>
        <span class="tag">${TIPOS_REL[a.tipo] || a.tipo}</span>
      </div>
      <div class="corpo">
        <div class="grade2">
          <div><span class="rot">De</span><select data-c="de">${opcoesRegioes(a.de)}</select></div>
          <div><span class="rot">Para</span><select data-c="para">${opcoesRegioes(a.para)}</select></div>
          <div class="full"><span class="rot">Tipo</span><select data-c="tipo">
            ${Object.entries(TIPOS_REL).map(([k, v]) => `<option value="${k}" ${k === a.tipo ? "selected" : ""}>${v}</option>`).join("")}
          </select></div>
          <div class="full"><span class="rot">Anotação</span><textarea data-c="nota">${a.nota || ""}</textarea></div>
        </div>
        <div class="rodapeItem"><button class="mini perigo" data-acao="remover">Remover</button></div>
      </div>`;
    el.querySelector(".cabecalho").onclick = () => abrirItem(el);
    el.querySelectorAll("[data-c]").forEach(inp => {
      inp.addEventListener("change", e => {
        a[inp.dataset.c] = e.target.value;
        montarAliancas(); pintar();
      });
    });
    el.querySelector('[data-acao="remover"]').onclick = () => {
      world.aliancas.splice(i, 1);
      montarAliancas(); pintar();
    };
    box.appendChild(el);
  });
}

/* =============================================================
   BOTÕES DE ADIÇÃO
   ============================================================= */
function ligarAdicoes() {
  $("#addRegiao").onclick = () => {
    const centro = R.telaParaMundo(R.larguraTela / 2, R.alturaTela / 2);
    world.regioes.push({
      id: novoId("reg"), nome: "Nova Região",
      x: Math.round(centro.x), y: Math.round(centro.y),
      peso: Math.round(90 * (world.meta.largura / 1000)),
      pesoPolitico: 1, pesoReligioso: 1, ilha: false,
      bioma: Object.keys(world.biomas)[0],
      politica: "livre", religiao: "nenhuma",
      racas: [], nota: ""
    });
    montarTudo(); reconstruir();
  };
  $("#addCidade").onclick = () => {
    if (!world.regioes.length) return;
    world.cidades.push({ id: novoId("cid"), nome: "Nova Cidade", regiao: world.regioes[0].id, tipo: "cidade", dx: 0, dy: 0 });
    montarCidades(); pintar();
  };
  $("#addPersonagem").onclick = () => {
    if (!world.regioes.length) return;
    const cor = PALETA_PERSONAGEM[world.personagens.length % PALETA_PERSONAGEM.length];
    world.personagens.push({ id: novoId("per"), nome: "Novo Personagem", regiao: world.regioes[0].id, cor, dx: 0, dy: 0, nota: "" });
    montarPersonagens(); pintar();
  };
  $("#addFenda").onclick = () => {
    const centro = R.telaParaMundo(R.larguraTela / 2, R.alturaTela / 2);
    world.fendas.push({ id: novoId("fen"), nome: "Nova Fenda", x: Math.round(centro.x), y: Math.round(centro.y), tamanho: 0.5, nota: "" });
    montarFendas(); pintar();
  };
  $("#addAlianca").onclick = () => {
    if (world.regioes.length < 2) return;
    world.aliancas.push({ de: world.regioes[0].id, para: world.regioes[1].id, tipo: "alianca", nota: "" });
    montarAliancas(); pintar();
  };
  $("#addPolitica").onclick = e => {
    e.stopPropagation();
    world.politicas[novoId("pol")] = { nome: "Novo poder", cor: "#8888aa", desc: "" };
    montarTudo();
  };
  $("#addReligiao").onclick = e => {
    e.stopPropagation();
    world.religioes[novoId("rel")] = { nome: "Novo culto", cor: "#aa88cc", desc: "" };
    montarTudo();
  };
  $("#addBioma").onclick = e => {
    e.stopPropagation();
    world.biomas[novoId("bio")] = { nome: "Novo bioma", cor: "#88aa77", corEscura: "#3a5533" };
    montarTudo();
  };

  $("#buscaRegiao").oninput = montarRegioes;
  $("#buscaCidade").oninput = montarCidades;
  $("#buscaPersonagem").oninput = montarPersonagens;
  $("#buscaFenda").oninput = montarFendas;
}

/* =============================================================
   INTERAÇÃO COM O MAPA
   ============================================================= */
let arrastando = null, panning = false, ultimo = null, espaco = false;
const ponteiros = new Map();     // pinça: todos os dedos ativos
const menuMapa = document.getElementById("menuMapa");
let pinca = null;
let inicioToque = null, moveu = 0;

const ehCelular = () => window.innerWidth <= 900;
const dedo = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
R.toque = dedo;

/* ---- menu de contexto do mapa (botão direito / toque longo) ---- */
function itemDoAlvo(alvo) {
  if (!alvo) return null;
  if (alvo.tipo === "regiao") return world.regioes.find(r => r.id === alvo.id) || null;
  if (alvo.tipo === "cidade") return world.cidades.find(c => c.id === alvo.id) || null;
  if (alvo.tipo === "personagem") return world.personagens.find(p => p.id === alvo.id) || null;
  if (alvo.tipo === "fenda")  return world.fendas.find(f => f.id === alvo.id) || null;
  return null;
}

function fecharMenuContexto() {
  if (!menuMapa || menuMapa.hidden) return;
  menuMapa.hidden = true;
}

function mostrarMenuContexto(px, py) {
  menuMapa.hidden = false;                       // precisa estar visível para medir
  const rect = canvas.getBoundingClientRect();
  const maxX = Math.max(6, rect.width  - menuMapa.offsetWidth  - 6);
  const maxY = Math.max(6, rect.height - menuMapa.offsetHeight - 6);
  menuMapa.style.left = Math.min(Math.max(6, px + 4), maxX) + "px";
  menuMapa.style.top  = Math.min(Math.max(6, py + 4), maxY) + "px";
}

function abrirMenuContextoDoEvento(e) {
  if (!menuMapa) return;
  const rect = canvas.getBoundingClientRect();
  const px = e.clientX - rect.left, py = e.clientY - rect.top;
  const m = R.telaParaMundo(px, py);
  const alvo = R.acharEm(m.x, m.y, R.toque ? 2.2 : 1);

  R.selecionado = alvo || null;
  if (alvo) sincronizarSelecao();
  pintar();
  tip.style.display = "none";

  const item = itemDoAlvo(alvo);
  const url  = urlDoDocumento(item);
  const titulo = menuMapa.querySelector(".titulo");
  const btnDoc = menuMapa.querySelector('[data-menu="abrir-documento"]');
  if (titulo) titulo.textContent = item ? (item.nome || "Sem nome") : "Nenhum item aqui";
  if (btnDoc) {
    btnDoc.disabled = !url;
    btnDoc.title = url || "Configure o link do documento na aba do item";
  }

  mostrarMenuContexto(px, py);
}

menuMapa?.addEventListener("pointerdown", e => e.stopPropagation());
menuMapa?.addEventListener("contextmenu", e => e.preventDefault());

menuMapa?.addEventListener("click", e => {
  const botao = e.target.closest("button[data-menu]");
  if (!botao || botao.disabled) return;
  e.preventDefault();

  if (botao.dataset.menu === "abrir-documento") abrirDocumentoDoAlvo(R.selecionado);
  fecharMenuContexto();
});

// Clique fora (em qualquer lugar da página) fecha o menu; um novo botão
// direito sobre o mapa reabre logo em seguida, no evento "contextmenu".
document.addEventListener("pointerdown", e => {
  if (menuMapa && !menuMapa.hidden && !menuMapa.contains(e.target)) fecharMenuContexto();
}, true);

document.addEventListener("keydown", e => {
  if (e.key === "Escape" && menuMapa && !menuMapa.hidden) {
    e.preventDefault();
    fecharMenuContexto();
  }
});

window.addEventListener("blur", fecharMenuContexto);
window.addEventListener("resize", fecharMenuContexto);

function centralizarEm(x, y) {
  R.view.k = Math.max(R.view.k, ehCelular() ? 1.0 : 1.6);
  R.view.x = R.larguraTela / 2 - x * R.view.k;
  R.view.y = R.alturaTela / 2 - y * R.view.k;
  pintar();
  if (ehCelular()) fecharPaineis();
}

canvas.addEventListener("pointerdown", e => {
  canvas.setPointerCapture(e.pointerId);
  const rect = canvas.getBoundingClientRect();
  const px = e.clientX - rect.left, py = e.clientY - rect.top;
  ponteiros.set(e.pointerId, { x: px, y: py });
  ultimo = { x: px, y: py };
  inicioToque = { x: px, y: py };
  moveu = 0;

  // Dois dedos: entra em modo pinça e cancela qualquer arrasto em andamento.
  if (ponteiros.size >= 2) {
    if (arrastando) { R.rascunho = false; reconstruir(); }
    arrastando = null;
    panning = false;
    pinca = null;
    canvas.classList.remove("arrastando");
    return;
  }

  // Botão direito não arrasta nem desloca: o menu abre no evento "contextmenu".
  if (e.button === 2) {
    ponteiros.delete(e.pointerId);
    try { canvas.releasePointerCapture(e.pointerId); } catch {}
    inicioToque = null;
    return;
  }

  if (e.button === 1 || espaco || e.shiftKey) { panning = true; canvas.classList.add("arrastando"); return; }

  const m = R.telaParaMundo(px, py);
  // no modo jogador o alvo só pode ser um personagem (nunca perde pro que estiver por baixo)
  const alvo = modoJogador
    ? R.acharPersonagemEm(m.x, m.y, e.pointerType === "mouse" ? 1 : 2.2)
    : R.acharEm(m.x, m.y, e.pointerType === "mouse" ? 1 : 2.2);
  if (alvo) {
    R.selecionado = alvo;
    const podeArrastar = alvo.tipo === "personagem" || !modoJogador; // modo jogador só move personagens
    if (!podeArrastar) {
      panning = true; canvas.classList.add("arrastando");
    } else if (alvo.tipo === "regiao") {
      const r = world.regioes.find(x => x.id === alvo.id);
      const alcance = (e.pointerType === "mouse" ? 14 : 30) / R.view.k;
      if (Math.hypot(r.x - m.x, r.y - m.y) < alcance) {
        arrastando = alvo;                    // pegou o ponto de controle: move a região
      } else {
        panning = true;                       // clicou no território: apenas seleciona e desloca o mapa
        canvas.classList.add("arrastando");
      }
    } else {
      arrastando = alvo;
    }
    sincronizarSelecao();
    pintar();
  } else {
    panning = true; canvas.classList.add("arrastando");
  }
});

canvas.addEventListener("pointermove", e => {
  const rect = canvas.getBoundingClientRect();
  const px = e.clientX - rect.left, py = e.clientY - rect.top;
  if (ponteiros.has(e.pointerId)) ponteiros.set(e.pointerId, { x: px, y: py });
  if (inicioToque) moveu = Math.max(moveu, Math.hypot(px - inicioToque.x, py - inicioToque.y));

  // ---- pinça: dois dedos dão zoom e deslocam ao mesmo tempo ----
  if (ponteiros.size >= 2) {
    const [a, b] = Array.from(ponteiros.values());
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    const meio = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    if (pinca && pinca.dist > 0) {
      const antes = R.telaParaMundo(meio.x, meio.y);
      R.view.k = Math.max(0.12, Math.min(14, R.view.k * (dist / pinca.dist)));
      const depois = R.telaParaMundo(meio.x, meio.y);
      R.view.x += (depois.x - antes.x) * R.view.k;
      R.view.y += (depois.y - antes.y) * R.view.k;
      R.view.x += meio.x - pinca.meio.x;
      R.view.y += meio.y - pinca.meio.y;
      pintar();
    }
    pinca = { dist, meio };
    return;
  }

  if (panning && ultimo) {
    R.view.x += px - ultimo.x;
    R.view.y += py - ultimo.y;
    ultimo = { x: px, y: py };
    pintar();
    return;
  }

  if (arrastando) {
    const m = R.telaParaMundo(px, py);
    if (arrastando.tipo === "regiao") {
      const r = world.regioes.find(x => x.id === arrastando.id);
      r.x = Math.round(m.x); r.y = Math.round(m.y);
      R.rascunho = true;             // malha grossa enquanto arrasta: fluido no celular
      reconstruir();
    } else if (arrastando.tipo === "fenda") {
      const f = world.fendas.find(x => x.id === arrastando.id);
      f.x = Math.round(m.x); f.y = Math.round(m.y);
      pintar();
    } else if (arrastando.tipo === "cidade") {
      const c = world.cidades.find(x => x.id === arrastando.id);
      const r = world.regioes.find(x => x.id === c.regiao);
      c.dx = Math.round(m.x - r.x); c.dy = Math.round(m.y - r.y);
      pintar();
    } else if (arrastando.tipo === "personagem") {
      const p = world.personagens.find(x => x.id === arrastando.id);
      const r = world.regioes.find(x => x.id === p.regiao);
      p.dx = Math.round(m.x - r.x); p.dy = Math.round(m.y - r.y);
      pintar();
    }
    ultimo = { x: px, y: py };
    return;
  }

  if (e.pointerType === "mouse") mostrarTooltip(px, py);
});

function terminar(e) {
  if (e && ponteiros.has(e.pointerId)) ponteiros.delete(e.pointerId);
  if (ponteiros.size < 2) pinca = null;
  if (ponteiros.size > 0) return;          // ainda há dedo na tela

  const cliqueDireito = e && e.button === 2;
  const eraArrasto = arrastando;
  if (arrastando) {
    atualizarCamposDoItem(arrastando);
    arrastando = null;
    if (R.rascunho) { R.rascunho = false; reconstruir(); }   // volta à qualidade cheia
  }
  panning = false;
  ultimo = null;
  canvas.classList.remove("arrastando");

  if (cliqueDireito || (menuMapa && !menuMapa.hidden)) { inicioToque = null; return; }

  const cliqueCurto = moveu < 10 && R.selecionado;

  // O catálogo agora abre pelo menu do botão direito; o toque curto no
  // celular continua abrindo o editor do item.
  if (cliqueCurto && ehCelular()) {
    abrirPainel("#painelEditor");
  }
  if (e && e.pointerType !== "mouse" && cliqueCurto) {
    const rect = canvas.getBoundingClientRect();
    mostrarTooltip(e.clientX - rect.left, e.clientY - rect.top);
    clearTimeout(tip._t);
    tip._t = setTimeout(() => { tip.style.display = "none"; }, 2600);
  }
  inicioToque = null;
}
canvas.addEventListener("pointerup", terminar);
canvas.addEventListener("pointercancel", terminar);
canvas.addEventListener("lostpointercapture", e => { if (ponteiros.has(e.pointerId)) terminar(e); });
canvas.addEventListener("contextmenu", e => {
  e.preventDefault();
  if (modoJogador) return; // sem menu de contexto no modo jogador
  abrirMenuContextoDoEvento(e);
});

canvas.addEventListener("wheel", e => {
  e.preventDefault();
  fecharMenuContexto();
  const rect = canvas.getBoundingClientRect();
  const px = e.clientX - rect.left, py = e.clientY - rect.top;
  const antes = R.telaParaMundo(px, py);
  const f = e.deltaY < 0 ? 1.14 : 1 / 1.14;
  R.view.k = Math.max(0.18, Math.min(14, R.view.k * f));
  const depois = R.telaParaMundo(px, py);
  R.view.x += (depois.x - antes.x) * R.view.k;
  R.view.y += (depois.y - antes.y) * R.view.k;
  pintar();
}, { passive: false });

window.addEventListener("keydown", e => {
  if (e.code === "Space" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
    espaco = true; e.preventDefault();
  }
  if (e.key === "Delete" && !modoJogador && R.selecionado && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
    const s = R.selecionado;
    if (s.tipo === "cidade") world.cidades = world.cidades.filter(c => c.id !== s.id);
    if (s.tipo === "personagem") world.personagens = world.personagens.filter(p => p.id !== s.id);
    if (s.tipo === "fenda") world.fendas = world.fendas.filter(f => f.id !== s.id);
    R.selecionado = null;
    montarTudo(); reconstruir();
  }
});
window.addEventListener("keyup", e => { if (e.code === "Space") espaco = false; });

/* ---------- tooltip ---------- */
const tip = $("#tooltip");
function mostrarTooltip(px, py) {
  const m = R.telaParaMundo(px, py);
  const alvo = modoJogador
    ? R.acharPersonagemEm(m.x, m.y, dedo ? 2.2 : 1)
    : R.acharEm(m.x, m.y, dedo ? 2.2 : 1);
  if (!alvo) { tip.style.display = "none"; return; }
  let html = "";
  if (alvo.tipo === "regiao") {
    const r = world.regioes.find(x => x.id === alvo.id);
    const b = world.biomas[r.bioma] || {}, p = world.politicas[r.politica] || {}, rel = world.religioes[r.religiao] || {};
    html = `<b>${r.nome}</b>
      <div class="meta">${b.nome || "—"} · ${p.nome || "—"} · ${rel.nome || "—"}</div>
      ${(r.racas || []).length ? `<div class="meta">Raças: ${r.racas.join(", ")}</div>` : ""}
      ${r.nota ? `<div style="margin-top:4px">${r.nota}</div>` : ""}`;
  } else if (alvo.tipo === "cidade") {
    const c = world.cidades.find(x => x.id === alvo.id);
    html = `<b>${c.nome}</b><div class="meta">${TIPOS_CIDADE[c.tipo] || c.tipo}</div>${c.nota ? `<div style="margin-top:4px">${c.nota}</div>` : ""}`;
  } else if (alvo.tipo === "personagem") {
    const p = world.personagens.find(x => x.id === alvo.id);
    const reg = world.regioes.find(x => x.id === p.regiao);
    html = `<b>${p.nome}</b><div class="meta">Personagem${reg ? " · " + reg.nome : ""}</div>${p.nota ? `<div style="margin-top:4px">${p.nota}</div>` : ""}`;
  } else {
    const f = world.fendas.find(x => x.id === alvo.id);
    html = `<b>${f.nome}</b><div class="meta">Fenda do Véu · intensidade ${Math.round(f.tamanho * 100)}%</div>${f.nota ? `<div style="margin-top:4px">${f.nota}</div>` : ""}`;
  }
  tip.innerHTML = html;
  tip.style.display = "block";
  const w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.left = Math.min(px + 14, R.larguraTela - w - 8) + "px";
  tip.style.top = Math.max(6, Math.min(py + 14, R.alturaTela - h - 8)) + "px";
}
canvas.addEventListener("pointerleave", () => tip.style.display = "none");

function sincronizarSelecao() {
  const s = R.selecionado;
  if (!s) return;
  const aba = { regiao: "regioes", cidade: "cidades", personagem: "personagens", fenda: "fendas" }[s.tipo];
  const btn = $$(".aba").find(b => b.dataset.aba === aba);
  if (btn) btn.click();
  const el = $(`#aba-${aba} .item[data-id="${s.id}"]`);
  if (el) {
    $$(`#aba-${aba} .item`).forEach(x => x.classList.remove("sel"));
    el.classList.add("sel", "aberto");
    el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
}

function atualizarCamposDoItem(alvo) {
  const el = $(`.item[data-id="${alvo.id}"]`);
  if (!el) return;
  if (alvo.tipo === "regiao") {
    const r = world.regioes.find(x => x.id === alvo.id);
    const ix = el.querySelector('[data-c="x"]'), iy = el.querySelector('[data-c="y"]');
    if (ix) ix.value = Math.round(r.x);
    if (iy) iy.value = Math.round(r.y);
  } else if (alvo.tipo === "fenda") {
    const f = world.fendas.find(x => x.id === alvo.id);
    const ix = el.querySelector('[data-c="x"]'), iy = el.querySelector('[data-c="y"]');
    if (ix) ix.value = Math.round(f.x);
    if (iy) iy.value = Math.round(f.y);
  } else if (alvo.tipo === "cidade") {
    const c = world.cidades.find(x => x.id === alvo.id);
    const ix = el.querySelector('[data-c="dx"]'), iy = el.querySelector('[data-c="dy"]');
    if (ix) ix.value = c.dx;
    if (iy) iy.value = c.dy;
  } else if (alvo.tipo === "personagem") {
    const p = world.personagens.find(x => x.id === alvo.id);
    const ix = el.querySelector('[data-c="dx"]'), iy = el.querySelector('[data-c="dy"]');
    if (ix) ix.value = p.dx;
    if (iy) iy.value = p.dy;
  }
}

/* =============================================================
   TOPO: tema, enquadrar, exportar, salvar, carregar, restaurar
   ============================================================= */
$("#btnModo").onclick = () => {
  modoJogador = !modoJogador;
  localStorage.setItem("malunar_modo_jogador", modoJogador ? "1" : "0");
  aplicarModoJogador();
};
$("#btnTema").onclick = () => {
  R.tema = R.tema === "pergaminho" ? "sombrio" : "pergaminho";
  $("#btnTema").textContent = "Tema: " + TEMAS[R.tema].nome;
  reconstruir();
};
$("#btnEnquadrar").onclick = () => { R.enquadrar(); pintar(); };

$("#btnPng").onclick = () => {
  const escala = 3;
  const W = world.meta.largura, H = world.meta.altura;
  const off = document.createElement("canvas");
  off.width = W * escala; off.height = H * escala;

  const antes = { canvas: R.canvas, ctx: R.ctx, view: { ...R.view }, dpr: R.dpr, lt: R.larguraTela, at: R.alturaTela, pontos: R.mostrarPontos };
  R.canvas = off; R.ctx = off.getContext("2d");
  R.dpr = escala; R.view = { x: 0, y: 0, k: 1 };
  R.larguraTela = W; R.alturaTela = H;
  R.mostrarPontos = false;
  R.desenhar();

  const url = off.toDataURL("image/png");
  R.canvas = antes.canvas; R.ctx = antes.ctx; R.view = antes.view;
  R.dpr = antes.dpr; R.larguraTela = antes.lt; R.alturaTela = antes.at; R.mostrarPontos = antes.pontos;
  pintar();

  const a = document.createElement("a");
  a.href = url;
  a.download = `malunar-mapa-${new Date().toISOString().slice(0, 10)}.png`;
  a.click();
};

$("#btnSalvar").onclick = () => {
  const dados = { world, camadas: R.camadas, tema: R.tema, versao: 1 };
  const blob = new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `malunar-mundo-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};

$("#btnCarregar").onclick = () => $("#arquivoJson").click();
$("#arquivoJson").onchange = e => {
  const f = e.target.files[0];
  if (!f) return;
  const fr = new FileReader();
  fr.onload = () => {
    try {
      const d = JSON.parse(fr.result);
      const w = d.world || d;
      if (!w.regioes || !w.biomas) throw new Error("Formato não reconhecido.");
      if (!w.personagens) w.personagens = [];   // compatibilidade com JSONs salvos antes deste recurso
      world = w;
      R.world = world;
      if (d.camadas) Object.assign(R.camadas, d.camadas);
      if (d.tema) { R.tema = d.tema; $("#btnTema").textContent = "Tema: " + TEMAS[R.tema].nome; }
      R.selecionado = null;
      montarCamadas(); montarTudo(); ligarGlobais(); reconstruir();
    } catch (err) {
      alert("Não foi possível carregar: " + err.message);
    }
  };
  fr.readAsText(f);
  e.target.value = "";
};

$("#btnReset").onclick = () => {
  if (!confirm("Restaurar o mundo original do documento? Todas as alterações não salvas serão perdidas.")) return;
  world = clonar(MALUNAR_WORLD);
  R.world = world;
  R.camadas = CAMADAS_PADRAO();
  R.selecionado = null;
  montarTudo(); montarCamadas(); ligarGlobais(); reconstruir();
};

/* =============================================================
   GAVETAS DE CELULAR
   ============================================================= */
const backdrop = $("#backdrop");

function abrirPainel(seletor) {
  $$("aside").forEach(a => a.classList.toggle("aberto", "#" + a.id === seletor));
  $$("#barraMobile button[data-painel]").forEach(b =>
    b.classList.toggle("ativo", b.dataset.painel === seletor));
  backdrop.classList.add("ativo");
}
function fecharPaineis() {
  $$("aside").forEach(a => a.classList.remove("aberto"));
  $$("#barraMobile button[data-painel]").forEach(b => b.classList.remove("ativo"));
  backdrop.classList.remove("ativo");
}
function alternarPainel(seletor) {
  const aberto = $(seletor).classList.contains("aberto");
  aberto ? fecharPaineis() : abrirPainel(seletor);
}

$$("#barraMobile button[data-painel]").forEach(b => {
  b.onclick = () => alternarPainel(b.dataset.painel);
});
$("#btnEnquadrarM").onclick = () => { fecharPaineis(); R.enquadrar(); pintar(); };
backdrop.onclick = fecharPaineis;

// Arrastar a gaveta para baixo pela alça fecha o painel
$$("aside").forEach(a => {
  let y0 = null;
  a.addEventListener("pointerdown", e => {
    if (!ehCelular()) return;
    if (e.clientY - a.getBoundingClientRect().top < 30) y0 = e.clientY;
  });
  a.addEventListener("pointermove", e => {
    if (y0 != null && e.clientY - y0 > 60) { fecharPaineis(); y0 = null; }
  });
  a.addEventListener("pointerup", () => { y0 = null; });
});

window.addEventListener("keydown", e => { if (e.key === "Escape") fecharPaineis(); });

function ajustarAjuda() {
  $("#ajuda").innerHTML = dedo
    ? "Toque para selecionar &bull; Pinça para zoom &bull; Arraste o ponto para mover"
    : "Arraste os pontos para mover &bull; Roda do mouse: zoom &bull; Espaço + arrastar: deslocar";
}

/* =============================================================
   BOOT
   ============================================================= */
function montarTudo() {
  montarRegioes();
  montarCidades();
  montarPersonagens();
  montarFendas();
  montarPoderes();
  montarAliancas();
  montarLegenda();
}

let larguraAnterior = window.innerWidth;
function redimensionar() {
  R.ajustarTamanho();
  // Ao girar o aparelho ou mudar muito de largura, reenquadra o mapa.
  if (Math.abs(window.innerWidth - larguraAnterior) > 80 || ehCelular()) R.enquadrar();
  larguraAnterior = window.innerWidth;
  pintar();
}
window.addEventListener("resize", redimensionar);
window.addEventListener("orientationchange", () => setTimeout(redimensionar, 250));

montarCamadas();
ligarGlobais();
ligarAdicoes();
montarTudo();
ajustarAjuda();
R.ajustarTamanho();
R.reconstruir();
R.enquadrar();
aplicarModoJogador();

// Redesenho periódico só para os efeitos atmosféricos (ciclo dia/noite e
// sombra de nuvens) continuarem transicionando mesmo sem interação do
// usuário. 5 quadros/s bastam: as transições são lentas.
setInterval(pintar, 200);
R.desenhar();
