/* =============================================================
   MALUNAR — DADOS DO MUNDO
   -------------------------------------------------------------
   Este arquivo é a "fonte da verdade" do mapa. Tudo aqui pode ser
   editado pela interface do software (e salvo de volta em JSON),
   mas você também pode editar este arquivo na mão.

   Sistema de coordenadas: plano lógico de 1800 x 1200.
   O motor cartográfico gera o continente proceduralmente a partir
   destes pontos + pesos, respeitando as adjacências do documento.
   ============================================================= */

const MALUNAR_WORLD = {
  meta: {
    nome: "Malunar",
    era: "1600 A.C. (Depois da Catástrofe)",
    seed: 20260810,
    largura: 1800,
    altura: 1200,
    // Escala global de todas as regiões (multiplica todos os pesos)
    escalaGlobal: 1.0,
    // Rugosidade das fronteiras / costa (0 = liso, 1 = muito recortado)
    rugosidade: 0.55,
    // Nível do mar: maior = menos terra e mais ilhas; menor = continente mais cheio
    nivelMar: 1.0,
    // Densidade da malha de cálculo (px por célula). Menor = mais detalhe, mais lento.
    resolucao: 6
  },

  /* -----------------------------------------------------------
     BIOMAS — retirados de "Criaturas, Encontros e Biomas"
     ----------------------------------------------------------- */
  biomas: {
    pradaria:            { nome: "Pradaria",                cor: "#b7c46a", corEscura: "#5f6b30" },
    pradariaPipas:       { nome: "Pradaria das Pipas",      cor: "#cfd47a", corEscura: "#6f7436" },
    planicieTormentas:   { nome: "Planície das Tormentas",  cor: "#8d93a8", corEscura: "#3e4459" },
    montanhaNeve:        { nome: "Montanhas da Neve",       cor: "#e6eef5", corEscura: "#8fa4b5" },
    montanhaVerde:       { nome: "Montanhas Verdes",        cor: "#7e9c63", corEscura: "#3b4f2c" },
    floresta:            { nome: "Floresta",                cor: "#6f9b5a", corEscura: "#31492a" },
    florestaTitanica:    { nome: "Floresta Titânica",       cor: "#4c7a4a", corEscura: "#1f3620" },
    bosque:              { nome: "Bosque",                  cor: "#9cb56b", corEscura: "#4c5c30" },
    bosqueCerejeiras:    { nome: "Bosque das Cerejeiras",   cor: "#d9a2b8", corEscura: "#7c4c5e" },
    pantano:             { nome: "Pântano",                 cor: "#6f8a5e", corEscura: "#2f4030" },
    pantanoMortomelos:   { nome: "Pântano de MortoMelos",   cor: "#7b7f4c", corEscura: "#3b3d22" },
    pantanoRadioativo:   { nome: "Pântano Radioativo",      cor: "#9ec44f", corEscura: "#4a6416" },
    deserto:             { nome: "Deserto",                 cor: "#e3cf9a", corEscura: "#8a7642" },
    desertoEscarlate:    { nome: "Deserto Escarlate",       cor: "#d08a6a", corEscura: "#7c3b26" },
    desertoEspadas:      { nome: "Deserto das Espadas",     cor: "#c9b394", corEscura: "#6d5c42" },
    desertoTempestade:   { nome: "Deserto da Tempestade",   cor: "#b5a58f", corEscura: "#5b5045" },
    labirintoIlhas:      { nome: "Labirinto das Ilhas",     cor: "#8fae86", corEscura: "#3f5540" },
    caverna:             { nome: "Subterrâneo / Caverna",   cor: "#6d6a7d", corEscura: "#2e2c3c" },
    vulcanico:           { nome: "Vulcânico",               cor: "#a8705c", corEscura: "#54281f" },
    ilhaIsushi:          { nome: "Ilha Isushi",             cor: "#a8c0b0", corEscura: "#4b6357" },
    abissal:             { nome: "Abissal",                 cor: "#3f5b74", corEscura: "#15243a" },
    veu:                 { nome: "Véu",                     cor: "#8f7fd4", corEscura: "#392a75" },
    mar:                 { nome: "Mar",                     cor: "#4a7ea0", corEscura: "#1d3f5c" }
  },

  /* -----------------------------------------------------------
     PODERES POLÍTICOS
     ----------------------------------------------------------- */
  politicas: {
    monteOuro:     { nome: "Reino de Monte do Ouro", cor: "#d4af37", desc: "Monarquia expansionista e capitalista liberal sob o Rei Sokvar; a alta burguesia governa por baixo dos panos." },
    andorinhas:    { nome: "Andorinhas Silenciosas", cor: "#b4472e", desc: "Conselho das 4 famílias (FalaVentus, Sol Azul, Deserto Negro, CristaForja). Supremacia humana por manipulação e corrupção." },
    shinguru:      { nome: "Shinguruseibā (Isushi)", cor: "#c94f4f", desc: "Governo semi-feudal capitalista; províncias trocam de líder pelo Desafio do Fio." },
    arlibonas:     { nome: "Barões Arlibonas",       cor: "#a8802a", desc: "Distopia anarcocapitalista movida a corporações e kirotons de bronze." },
    durandino:     { nome: "Coroa Durandina",        cor: "#c9c9d6", desc: "Aristocracia de Argentum-Coroa (Karadiva); vaidade elevada a princípio de Estado." },
    makaieth:      { nome: "Antiga Makaieth",        cor: "#6b4f8f", desc: "Herdeiros onumbrios da velha era, senhores das bibliotecas de seres velados." },
    kanith:        { nome: "Império de Kanith",      cor: "#7a2f3a", desc: "Potência expansionista; sua ofensiva quebrou-se contra as muralhas de Guarunta." },
    guarunta:      { nome: "Domo de Guarunta",       cor: "#3f9e8c", desc: "O lugar mais bem guardado de Malunar; resistiu historicamente à expansão de Kanith." },
    portus:        { nome: "Conclave de Portus",     cor: "#c1642a", desc: "Cidade-forja esculpida na boca de um vulcão, regida pelas escolas de ferreiros." },
    profundo:      { nome: "Conselho dos Tirânicos", cor: "#4c4470", desc: "Cidades puritas cryptus regidas por Tirânicos do Pesadelo que leem os ecos oníricos." },
    panthos:       { nome: "Casta Real Panthos",     cor: "#8a6a3f", desc: "Panthos reais mantêm as ilhas flutuantes como feudos para impedir a união dos não-reais." },
    abissal:       { nome: "Cortes Tortum",          cor: "#2f5f7a", desc: "Metrópole abissal erguida sobre cemitérios de naufrágios; subir é execução." },
    livre:         { nome: "Territórios Livres",     cor: "#8d8d8d", desc: "Sem soberano reconhecido: vilas, acampamentos e rotas de aventureiros." },
    tribal:        { nome: "Confederações Tribais",  cor: "#5f8b3f", desc: "Matriarcados semi-tribais e aldeias autônomas de floresta e pântano." }
  },

  /* -----------------------------------------------------------
     RELIGIÕES, CULTOS E ORGANIZAÇÕES
     ----------------------------------------------------------- */
  religioes: {
    shuttenhard:  { nome: "Igreja de Shutenhard",        cor: "#e0c04a", desc: "O deus Lobo de três faces e Sokvar, o Rei Dourado. Expande os territórios da igreja." },
    morgis:       { nome: "Filhos de Morgis",            cor: "#7b6f5a", desc: "Igualdade utópica quando todos os símbolos forem apagados. Patrocinam rebeliões." },
    kolindra:     { nome: "Seguidoras de Kolindra",      cor: "#a63232", desc: "Deusa da morte e da guerra. Buscam uma nova guerra divina e a recompensa pós-morte em batalha." },
    molinkades:   { nome: "Igreja de Molinkades",        cor: "#8c5a3c", desc: "Deus da redenção. Ascetismo severo e autopunição carnal; o mundo já está corrompido." },
    ancoras:      { nome: "Âncoras da Mente",            cor: "#3d7f9e", desc: "Cultuam as criaturas abissais anciãs como divindades." },
    conclave:     { nome: "Conclave Escoriado",          cor: "#6d4b6b", desc: "Deus Samori Zar. Removem maldições cobrando pedaços da autoimagem." },
    ossuaria:     { nome: "Ossuária",                    cor: "#c2b49a", desc: "Calcificam a vida para impedir o esquecimento do mundo; uma necrópole monumental." },
    exodo:        { nome: "Êxodo",                       cor: "#4a4a6a", desc: "Cinco conselheiros mapeando anomalias para guiar a última migração além do véu." },
    icamiabas:    { nome: "Seguidores das Icamiabas",    cor: "#3f8f5f", desc: "Boitatá. Matriarcado semi-tribal rico em mitos, de florestas e pântanos." },
    pycnoporus:   { nome: "Círculo do Pycnoporus",       cor: "#c85a2a", desc: "Culto ao Grande Cogumelo consciente; curandeiros itinerantes que espalham esporos." },
    cordyceps:    { nome: "Heréticos do Cordyceps",      cor: "#8a9a3a", desc: "Criam homúnculos com poros do Cordyceps Titan para expandir seu domínio." },
    sobek:        { nome: "Mumificadores de Sobek",      cor: "#5f7a3f", desc: "Caçam crocodilianos para mumificá-los e manifestar o domínio aquático de Sobek." },
    escorpiao:    { nome: "Escorpião Vermelho",          cor: "#b03030", desc: "Ordem herética de assassinos dos desertos. Matam apenas por dinheiro." },
    soltamilus:   { nome: "Culto a Soltamilus",          cor: "#5a6f9e", desc: "Arquitetos de Labirinto de Sasae." },
    librianef:    { nome: "Culto Folnar a Librianef",    cor: "#7a5a9e", desc: "Sasaeano. Ligado aos Largatitans, discípulos ou escravos de Librianef." },
    palhaco:      { nome: "Loucos do Deus Palhaço",      cor: "#c0508a", desc: "Cultuam aparentemente um som de buzina. Espalham caos de maneira desordenada." },
    raiz:         { nome: "Sentinelas da Raiz",          cor: "#4f7a3a", desc: "Diplomatas dos animais; intervêm sem derramar uma gota de sangue." },
    seiva:        { nome: "Comunhão da Seiva Vermelha",  cor: "#9e3050", desc: "Canibalismo litúrgico; corpos costurados em orações de carne." },
    nenhuma:      { nome: "Sem culto dominante",         cor: "#7d7d7d", desc: "Nenhuma fé organizada exerce influência clara." }
  },

  /* -----------------------------------------------------------
     REGIÕES — o esqueleto do continente.
     x, y  ......... posição no plano 1000x700
     peso .......... tamanho base do território
     pesoPolitico .. multiplicador da mancha de influência política
     pesoReligioso . multiplicador da mancha de influência religiosa
     ----------------------------------------------------------- */
  regioes: [
    // ---- Cluster do Nordeste: montanhas, florestas antigas ----
    { id: "ikishai",    nome: "Ikishai",                   x: 1428, y: 158,  peso: 99,  pesoPolitico: 0.9, pesoReligioso: 0.7, bioma: "montanhaNeve",      politica: "panthos",    religiao: "nenhuma",     ilha: true, racas: ["Panthos"],                    nota: "Dimensão onírica de ilhas flutuantes; monólito piramidal invertido sobre solo escarlate." },
    { id: "lua",        nome: "Lua",                       x: 1545, y: 332, peso: 90,  pesoPolitico: 0.8, pesoReligioso: 0.9, bioma: "montanhaNeve",      politica: "makaieth",   religiao: "exodo",       ilha: true, racas: ["Onumbrio"],                   nota: "Cratera de prata monolítica; obsidiana brotando de pedestais polidos." },
    { id: "makaieth",   nome: "Antiga Makaieth",           x: 1293, y: 395, peso: 126,  pesoPolitico: 1.35, pesoReligioso: 1.1, bioma: "montanhaVerde",     politica: "makaieth",   religiao: "conclave",    racas: ["Onumbrio", "Velados"],        nota: "Teatro da Dor, Forja de Harkinvald e a Biblioteca de Seres Velados." },
    { id: "karadiva",   nome: "Argentum-Coroa (Karadiva)", x: 1104, y: 434, peso: 132,  pesoPolitico: 1.4,  pesoReligioso: 1.3, bioma: "floresta",          politica: "durandino",  religiao: "ossuaria",    racas: ["Durandinos"],                 nota: "Mármore escuro e espelhos; biblioteca lendária. Base da Ossuária e do Êxodo." },
    { id: "mauna",      nome: "Mauna",                     x: 1434, y: 530, peso: 111,  pesoPolitico: 1.0,  pesoReligioso: 0.9, bioma: "montanhaVerde",     politica: "livre",      religiao: "raiz",        racas: ["Humano", "Bubalmandra"],      nota: "Quatro degraus de oceano suspenso sobre uma chapada de 3 km." },
    { id: "amanteca",   nome: "Amanteca",                  x: 1044, y: 590, peso: 120,  pesoPolitico: 1.0,  pesoReligioso: 1.2, bioma: "florestaTitanica",  politica: "tribal",     religiao: "raiz",        racas: ["Humano", "Aruanas"],          nota: "Metrópole arbórea; a cidade respira e anuncia a caça do Tarrasque." },
    { id: "helios",     nome: "Helios",                    x: 1359, y: 686, peso: 108,  pesoPolitico: 1.1,  pesoReligioso: 1.0, bioma: "montanhaVerde",     politica: "kanith",     religiao: "molinkades",  racas: ["Humano", "Khephiriano"],      nota: "Crateras circulares na encosta abrigando distritos inteiros de mármore." },

    // ---- Faixa central: desertos, cânions e o coração político ----
    { id: "sunica",     nome: "Sunica",                    x: 1152, y: 809, peso: 129,  pesoPolitico: 1.3,  pesoReligioso: 1.1, bioma: "deserto",           politica: "kanith",     religiao: "escorpiao",   racas: ["Khephiriano", "Homoks", "Draconiano"], nota: "Pirâmides invertidas de mármore; campos de trabalho forçado e corridas de homoks." },
    { id: "gorgona",    nome: "Górgona",                   x: 1257, y: 947, peso: 117,  pesoPolitico: 1.15, pesoReligioso: 1.4, bioma: "desertoEscarlate",  politica: "livre",      religiao: "escorpiao",   racas: ["Naharim"],                    nota: "Casas-disco em caverna colossal; campo de obeliscos e a entrada do Labirinto." },
    { id: "abudan",     nome: "Abudan",                    x: 984, y: 848, peso: 105,  pesoPolitico: 0.95, pesoReligioso: 1.0, bioma: "deserto",           politica: "livre",      religiao: "escorpiao",   racas: ["Khephiriano"],                nota: "Desfiladeiro de arenito com cúpulas-disco e cataventos; Vale Ossificado ao lado." },
    { id: "monteOuro",  nome: "Monte do Ouro",             x: 828, y: 989, peso: 144,  pesoPolitico: 1.75, pesoReligioso: 1.6, bioma: "montanhaVerde",     politica: "monteOuro",  religiao: "shuttenhard",  racas: ["Humano"],                     nota: "Mármore branco e a Estátua de Shuttenhard de três faces de lobo sobre a cidade." },
    { id: "portus",     nome: "Portus",                    x: 624, y: 908, peso: 117,  pesoPolitico: 1.2,  pesoReligioso: 1.3, bioma: "vulcanico",         politica: "portus",     religiao: "kolindra",    racas: ["Humano", "Durandinos"],       nota: "Esculpida na boca de um vulcão; Forja Trovão de cristais do véu." },
    { id: "kabita",     nome: "Kabitá",                    x: 786, y: 758, peso: 99,  pesoPolitico: 1.0,  pesoReligioso: 0.8, bioma: "bosque",            politica: "livre",      religiao: "morgis",      racas: ["Humano", "Tríades"],          nota: "Cidade ancorada a uma rocha voadora por balões e correntes; porto aéreo caótico." },
    { id: "vagalume",   nome: "Vagalume",                  x: 504, y: 1034, peso: 87,  pesoPolitico: 0.85, pesoReligioso: 0.9, bioma: "planicieTormentas", politica: "livre",      religiao: "palhaco",     racas: ["Humano", "Tríades"],          nota: "Módulos esféricos suspensos sobre um abismo de névoa incandescente." },
    { id: "profundo",   nome: "Profundo",                  x: 1464, y: 1019, peso: 114,  pesoPolitico: 1.1,  pesoReligioso: 1.35, bioma: "caverna",          politica: "profundo",   religiao: "conclave",    racas: ["Cryptus"],                    nota: "Berço dos cryptus e lar da 'Mãe'; rio de águas vermelho-sangue." },

    // ---- Oeste: pradarias, pântanos e a liga das vilas ----
    { id: "planicieAv", nome: "Planície dos Aventureiros", x: 657, y: 674, peso: 111,  pesoPolitico: 0.9,  pesoReligioso: 0.7, bioma: "pradariaPipas",     politica: "livre",      religiao: "morgis",      racas: ["Todas"],                      nota: "Acampamento nômade épico em torno de uma fortaleza móvel sobre rodas." },
    { id: "vilaAruana", nome: "Vila Aruana",               x: 600, y: 461, peso: 93,  pesoPolitico: 0.8,  pesoReligioso: 1.35, bioma: "florestaTitanica",  politica: "tribal",     religiao: "icamiabas",   racas: ["Aruanas"],                    nota: "Aldeia tribal na selva úmida; sacrifício anual em sangue aos bahamuts." },
    { id: "guarunta",   nome: "Guarunta",                  x: 489, y: 359, peso: 123,  pesoPolitico: 1.45, pesoReligioso: 0.9, bioma: "pradaria",          politica: "guarunta",   religiao: "nenhuma",     racas: ["Humano", "Tríades"],          nota: "Muralha de horizonte a horizonte e um domo em forma de flor colossal." },
    { id: "marami",     nome: "Marami",                    x: 372, y: 482, peso: 87,  pesoPolitico: 0.75, pesoReligioso: 1.1, bioma: "pantanoRadioativo", politica: "tribal",     religiao: "icamiabas",   racas: ["Aruanas", "Crocodiliano"],    nota: "Vilarejo feérico de coral abissal; água contaminada por radiação." },
    { id: "coralina",   nome: "Vila Coralina",             x: 465, y: 614, peso: 93,  pesoPolitico: 0.8,  pesoReligioso: 1.0, bioma: "pantano",           politica: "tribal",     religiao: "pycnoporus",  racas: ["Crocodiliano", "Humano"],     nota: "Casas-cogumelo sobre ruínas de uma civilização desconhecida." },
    { id: "krog",       nome: "Vila Krog",                 x: 372, y: 758, peso: 84,  pesoPolitico: 0.7,  pesoReligioso: 1.0, bioma: "pantanoMortomelos", politica: "livre",      religiao: "sobek",       racas: ["Crocodiliano"],               nota: "Vilarejo labiríntico sobre estacas no manguezal; alagamentos sazonais." },

    // ---- Mar, ilhas e o abismo ----
    { id: "balthartis", nome: "Balthartis",                x: 261,  y: 929, peso: 96,  pesoPolitico: 1.05, pesoReligioso: 1.2, bioma: "mar",               politica: "livre",      religiao: "ancoras",     ilha: true, racas: ["Humano", "Tortum"],           nota: "Metrópole portuária feita de carcaças de galeões num desfiladeiro marítimo." },
    { id: "sasae",      nome: "Ilhas Sasae",               x: 294,  y: 224,  peso: 114,  pesoPolitico: 1.25, pesoReligioso: 1.0, bioma: "ilhaIsushi",        politica: "shinguru",   religiao: "soltamilus",  ilha: true, racas: ["Humano", "Tríades"],          nota: "Arquipélago de Arlibonas (anarcocapitalista) e Isushi (semi-feudal)." },
    { id: "arlibonas",  nome: "Ilha Arlibonas",            x: 471, y: 173,  peso: 81,  pesoPolitico: 1.1,  pesoReligioso: 0.8, bioma: "labirintoIlhas",    politica: "arlibonas",  religiao: "librianef",   ilha: true, racas: ["Humano", "Kirotons"],         nota: "Distopia steampunk sob névoa tóxica; robôs de bronze patrulham as ruas." },
    { id: "abissal",    nome: "Abissal",                   x: 246, y: 1092, peso: 99,  pesoPolitico: 1.0,  pesoReligioso: 1.15, bioma: "abissal",          politica: "abissal",    religiao: "ancoras",     ilha: true, racas: ["Tortum"],                     nota: "Cidade no fundo oceânico erguida sobre cemitérios de naufrágios." },
    { id: "oasis",      nome: "Oásis",                     x: 1056, y: 1037, peso: 69,  pesoPolitico: 0.6,  pesoReligioso: 0.7, bioma: "desertoEspadas",    politica: "livre",      religiao: "nenhuma",     racas: ["Homoks"],                     nota: "Ponto de água e trégua entre as rotas de comboio do deserto." }
  ],

  /* -----------------------------------------------------------
     CIDADES — marcadores sobre as regiões.
     tipo: capital | cidade | vila | ruina | fortaleza | porto
     ----------------------------------------------------------- */
  cidades: [
    { id: "c_monteOuro",  nome: "Monte do Ouro",             regiao: "monteOuro",  tipo: "capital",   dx: 0,   dy: 0 },
    { id: "c_portus",     nome: "Portus",                    regiao: "portus",     tipo: "capital",   dx: 0,   dy: 0 },
    { id: "c_sunica",     nome: "Sunica",                    regiao: "sunica",     tipo: "capital",   dx: 0,   dy: 0 },
    { id: "c_balthartis", nome: "Balthartis",                regiao: "balthartis", tipo: "porto",     dx: 0,   dy: 0 },
    { id: "c_lua",        nome: "Lua",                       regiao: "lua",        tipo: "cidade",    dx: 0,   dy: 0 },
    { id: "c_karadiva",   nome: "Argentum-Coroa (Karadiva)", regiao: "karadiva",   tipo: "capital",   dx: 0,   dy: 0 },
    { id: "c_makaieth",   nome: "Antiga Makaieth",           regiao: "makaieth",   tipo: "capital",   dx: 0,   dy: 0 },
    { id: "c_mauna",      nome: "Mauna",                     regiao: "mauna",      tipo: "cidade",    dx: 0,   dy: 0 },
    { id: "c_ikishai",    nome: "Ikishai",                   regiao: "ikishai",    tipo: "cidade",    dx: 0,   dy: 0 },
    { id: "c_helios",     nome: "Helios",                    regiao: "helios",     tipo: "cidade",    dx: 0,   dy: 0 },
    { id: "c_isushi",     nome: "Ilha Isushi",               regiao: "sasae",      tipo: "cidade",    dx: 51,  dy: 60 },
    { id: "c_arlibonas",  nome: "Arlibonas",                 regiao: "arlibonas",  tipo: "cidade",    dx: 0,   dy: 0 },
    { id: "c_abudan",     nome: "Abudan",                    regiao: "abudan",     tipo: "cidade",    dx: 0,   dy: 0 },
    { id: "c_kabita",     nome: "Kabitá",                    regiao: "kabita",     tipo: "cidade",    dx: 0,   dy: 0 },
    { id: "c_gorgona",    nome: "Górgona",                   regiao: "gorgona",    tipo: "cidade",    dx: 0,   dy: 0 },
    { id: "c_profundo",   nome: "Profundo",                  regiao: "profundo",   tipo: "cidade",    dx: 0,   dy: 0 },
    { id: "c_guarunta",   nome: "Guarunta",                  regiao: "guarunta",   tipo: "fortaleza", dx: 0,   dy: 0 },
    { id: "c_marami",     nome: "Marami",                    regiao: "marami",     tipo: "vila",      dx: 0,   dy: 0 },
    { id: "c_coralina",   nome: "Vila Coralina",             regiao: "coralina",   tipo: "vila",      dx: 0,   dy: 0 },
    { id: "c_planicieAv", nome: "Cidade Acampamento",        regiao: "planicieAv", tipo: "vila",      dx: 0,   dy: 0 },
    { id: "c_krog",       nome: "Vila Krog",                 regiao: "krog",       tipo: "vila",      dx: 0,   dy: 0 },
    { id: "c_vagalume",   nome: "Vagalume",                  regiao: "vagalume",   tipo: "cidade",    dx: 0,   dy: 0 },
    { id: "c_aruana",     nome: "Vila Aruana",               regiao: "vilaAruana", tipo: "vila",      dx: 0,   dy: 0 },
    { id: "c_amanteca",   nome: "Amanteca",                  regiao: "amanteca",   tipo: "cidade",    dx: 0,   dy: 0 },
    { id: "c_abissal",    nome: "Abissal",                   regiao: "abissal",    tipo: "cidade",    dx: 0,   dy: 0 },
    { id: "c_oasis",      nome: "Oásis",                     regiao: "oasis",      tipo: "vila",      dx: 0,   dy: 0 },
    { id: "c_makLab",     nome: "Entrada do Labirinto",      regiao: "gorgona",    tipo: "ruina",     dx: 69,  dy: -51 },
    { id: "c_valeOss",    nome: "Vale Ossificado",           regiao: "abudan",     tipo: "ruina",     dx: -66, dy: 45 }
  ],

  /* -----------------------------------------------------------
     PERSONAGENS — pinos coloridos com o nome sobrevoando, presos
     a um território (região) com um deslocamento (dx, dy) próprio,
     igual às cidades. Começa vazio: é preenchido pela mesa de jogo.
     ----------------------------------------------------------- */
  personagens: [],

  /* -----------------------------------------------------------
     FENDAS DO VÉU — bolinhas com gradiente roxo→azul.
     tamanho: 0..1 (raio relativo). Quanto maior, maior a fenda.
     ----------------------------------------------------------- */
  fendas: [
    { id: "f_centro",   nome: "O Sumiço das Cidades",     x: 930, y: 758, tamanho: 1.00, nota: "Cidades inteiras somem silenciosamente no centro do continente, abalando toda a estrutura política." },
    { id: "f_gorgona",  nome: "Rasgo Congelante",         x: 1272, y: 986, tamanho: 0.62, nota: "Uma dobra na realidade revela um céu inferior onde o fogo congela a alma." },
    { id: "f_ikishai",  nome: "Fenda Onírica de Ikishai", x: 1350, y: 242, tamanho: 0.74, nota: "O próprio bioma é uma dimensão onírica que desafia a geometria euclidiana." },
    { id: "f_profundo", nome: "Berço da Mãe",             x: 1488, y: 1049, tamanho: 0.80, nota: "Aberração do véu nas entranhas: a luz é consumida por escuridão de veludo úmido." },
    { id: "f_vagalume", nome: "Câmara Ovóide",            x: 516, y: 1061, tamanho: 0.55, nota: "Entidade fundida a um trono de pistões produzindo frutos-máscara orgânicos." },
    { id: "f_lua",      nome: "Espelho de Lua",           x: 1560, y: 365, tamanho: 0.44, nota: "Reflexos deixam de refletir o céu e passam a puxar os originais para dentro." },
    { id: "f_marami",   nome: "Vazamento de Marami",      x: 357, y: 512, tamanho: 0.38, nota: "Água contaminada por radiação; a vila adoece lentamente." },
    { id: "f_planicie", nome: "Costura das Tormentas",    x: 678, y: 638, tamanho: 0.30, nota: "Um dos berços das invenções véu-científicas, onde a tempestade nunca cessa." },
    { id: "f_makaieth", nome: "Arquivo Velado",           x: 1314, y: 428, tamanho: 0.47, nota: "A Biblioteca de Seres Velados foi construída sobre uma fissura estável." },
    { id: "f_mar",      nome: "Maré de Ferro e Sangue",   x: 288,  y: 962, tamanho: 0.52, nota: "Carcaças de leviatãs emergem ainda pulsando, colagens de carne e engrenagem." },
    { id: "f_sasae",    nome: "Plano das Abraçadeiras",   x: 348, y: 272, tamanho: 0.58, nota: "Território inexplorado e temível dentro do domínio de Isushi." },
    { id: "f_veuOuro",  nome: "Esgoto de Monte do Ouro",  x: 855, y: 1019, tamanho: 0.33, nota: "Algo mora nos esgotos: uma boca escancarada que funde arquitetura e horror biológico." }
  ],

  /* -----------------------------------------------------------
     ALIANÇAS E RELAÇÕES ENTRE REGIÕES
     tipo: alianca | vassalagem | comercio | rivalidade | guerra
     ----------------------------------------------------------- */
  aliancas: [
    { de: "monteOuro",  para: "portus",     tipo: "comercio",   nota: "Rotas de minério e artigos véu-científicos entre a corte e a forja." },
    { de: "monteOuro",  para: "abudan",     tipo: "vassalagem", nota: "Abudan sob pressão expansionista pelas Montanhas Verdes." },
    { de: "monteOuro",  para: "kabita",     tipo: "comercio",   nota: "Porto aéreo escoando carga pesada da superfície." },
    { de: "monteOuro",  para: "guarunta",   tipo: "rivalidade", nota: "O domo recusa qualquer tutela da coroa dourada." },
    { de: "sunica",     para: "helios",     tipo: "alianca",    nota: "Eixo de Kanith unindo o deserto às crateras da encosta." },
    { de: "sunica",     para: "gorgona",    tipo: "comercio",   nota: "Comboios de assassinos e escravos entre as areias." },
    { de: "sunica",     para: "guarunta",   tipo: "guerra",     nota: "A expansão de Kanith quebrou-se historicamente nas muralhas de Guarunta." },
    { de: "karadiva",   para: "makaieth",   tipo: "alianca",    nota: "Bibliotecas irmãs ligadas pela floresta." },
    { de: "karadiva",   para: "amanteca",   tipo: "comercio",   nota: "Madeira titânica pela rota da Floresta Titânica." },
    { de: "makaieth",   para: "lua",        tipo: "alianca",    nota: "Linhagens onumbrias da velha era." },
    { de: "makaieth",   para: "ikishai",    tipo: "comercio",   nota: "Travessia pela Montanha de Neve até as ilhas flutuantes." },
    { de: "mauna",      para: "helios",     tipo: "alianca",    nota: "Águas suspensas irrigando as crateras de Helios." },
    { de: "mauna",      para: "makaieth",   tipo: "comercio",   nota: "Rota das Montanhas Verdes e da floresta." },
    { de: "guarunta",   para: "marami",     tipo: "alianca",    nota: "Liga dos pântanos: proteção mútua pelas pradarias." },
    { de: "guarunta",   para: "coralina",   tipo: "alianca",    nota: "Corredor de pântano e montanha entre o domo e a vila." },
    { de: "coralina",   para: "krog",       tipo: "alianca",    nota: "Botes de fundo chato ligando os canais do manguezal." },
    { de: "coralina",   para: "planicieAv", tipo: "comercio",   nota: "Planície aberta até o acampamento dos aventureiros." },
    { de: "planicieAv", para: "kabita",     tipo: "comercio",   nota: "Bosque e Planície das Tormentas até a cidade flutuante." },
    { de: "balthartis", para: "sasae",      tipo: "comercio",   nota: "Travessia marítima direta ao arquipélago." },
    { de: "balthartis", para: "abissal",    tipo: "alianca",    nota: "Âncoras da Mente cultuando os anciões que dormem abaixo." },
    { de: "sasae",      para: "arlibonas",  tipo: "rivalidade", nota: "Shinguruseibā contra a expansão corporativa dos Barões." },
    { de: "gorgona",    para: "profundo",   tipo: "alianca",    nota: "Labirinto e caverna: os cryptus circulam entre os dois." },
    { de: "vilaAruana", para: "amanteca",   tipo: "alianca",    nota: "Confederação da floresta contra a derrubada." },
    { de: "portus",     para: "vagalume",   tipo: "comercio",   nota: "Cristais do véu descendo ao abismo de névoa incandescente." }
  ]
};

/* -----------------------------------------------------------
   CATÁLOGO — documento único com a ficha de cada cidade.
   Preencha o tópico com a âncora do título dentro do documento:
   no Google Docs, título -> ⋮ -> "Copiar link para o título" e
   cole aqui só o trecho "heading=h.xxxxx". Vazio = abre o topo.
   ----------------------------------------------------------- */
const MALUNAR_DOC_CATALOGO =
  "https://docs.google.com/document/d/1J8IhKwtu5NxifvGd_4JI4Ta7NmL8ZSrtVwtfgUvJ7pc/edit?tab=t.0";

const MALUNAR_TOPICOS_CIDADE = {
  c_monteOuro:  "",  // Monte do Ouro
  c_portus:     "",  // Portus
  c_sunica:     "",  // Sunica
  c_balthartis: "",  // Balthartis
  c_lua:        "",  // Lua
  c_karadiva:   "",  // Argentum-Coroa (Karadiva)
  c_makaieth:   "",  // Antiga Makaieth
  c_mauna:      "",  // Mauna
  c_ikishai:    "",  // Ikishai
  c_helios:     "",  // Helios
  c_isushi:     "",  // Ilha Isushi
  c_arlibonas:  "",  // Arlibonas
  c_abudan:     "",  // Abudan
  c_kabita:     "",  // Kabitá
  c_gorgona:    "",  // Górgona
  c_profundo:   "",  // Profundo
  c_guarunta:   "",  // Guarunta
  c_marami:     "",  // Marami
  c_coralina:   "",  // Vila Coralina
  c_planicieAv: "",  // Cidade Acampamento
  c_krog:       "",  // Vila Krog
  c_vagalume:   "",  // Vagalume
  c_aruana:     "",  // Vila Aruana
  c_amanteca:   "",  // Amanteca
  c_abissal:    "",  // Abissal
  c_oasis:      "",  // Oásis
  c_makLab:     "",  // Entrada do Labirinto
  c_valeOss:    "",  // Vale Ossificado
};

MALUNAR_WORLD.cidades.forEach(c => {
  if (c.documento) return;
  c.documento = { url: MALUNAR_DOC_CATALOGO, topico: MALUNAR_TOPICOS_CIDADE[c.id] || "" };
});

if (typeof module !== "undefined" && module.exports) module.exports = MALUNAR_WORLD;
