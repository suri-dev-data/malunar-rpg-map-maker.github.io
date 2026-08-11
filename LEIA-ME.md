# Malunar — Cartógrafo de Destinos

Gerador de mapa cartográfico dinâmico para o RPG **Malunar**, construído a partir do
documento do sistema (regiões, cidades, biomas, raças, religiões e organizações).

## Como abrir

Dê **duplo clique em `index.html`**. Funciona offline, sem instalar nada.
(Chrome, Edge ou Firefox.)

## Estrutura

```
index.html          interface
css/style.css       aparência do editor
data/world.js       ← O MUNDO. Todas as regiões, cidades, fendas e facções.
js/engine.js        geração procedural do continente
js/render.js        desenho das camadas
js/ui.js            editor, arrastar, salvar/carregar
```

Para alterar o mundo permanentemente, edite `data/world.js`.
Para alterações rápidas, use os painéis e depois **Salvar JSON**.

## Camadas

Cada camada no painel esquerdo tem **visibilidade**, **opacidade** e um
**fator de tamanho próprio**:

| Camada | O que o fator de tamanho controla |
|---|---|
| Bioma | Tamanho dos territórios de bioma (redesenha o continente) |
| Influência política | Até onde o poder de cada região se estende, independente do bioma |
| Influência religiosa | Alcance de cada culto, independente do bioma e da política |
| Fendas do Véu | Raio das bolinhas roxo→azul |
| Cidades | Tamanho dos marcadores e dos nomes |
| Alianças | Espessura e arqueamento das linhas |
| Relevo e fronteiras | Traços de bioma, política, religião e litoral |
| Rótulos | Nomes das regiões sobre o mapa |

Porque as três primeiras camadas usam pesos separados, é possível ter uma região de
bioma pequena com influência política enorme (Monte do Ouro), ou o contrário
(Górgona, culto grande e território modesto).

## Editando

**Regiões** — renomear, trocar bioma/política/religião, mudar tamanho do território
e os fatores político e religioso, mover, duplicar e remover.
Arraste o **ponto branco** da região no mapa para movê-la; o continente se refaz sozinho.

**Categoria Ilha** — marque a caixa *Ilha* em qualquer região e ela deixa de fazer
parte do continente: passa a gerar sua própria massa de terra e ganha um **anel de mar
obrigatório** ao redor, que corta qualquer terra vizinha. Ilhas próximas também não se
fundem entre si — formam arquipélagos com canais de água no meio.

Já vêm marcadas como ilha: **Ikishai**, **Lua**, **Balthartis**, **Ilhas Sasae**,
**Ilha Arlibonas** e **Abissal**.

A influência política e religiosa continua atravessando o mar, então um império
continental pode reivindicar uma ilha normalmente.

> Se uma região continental sumir do mapa, provavelmente ela caiu dentro do anel de mar
> de alguma ilha. Afaste as duas ou reduza o tamanho da ilha.

**Cidades** — nome, tipo (capital, cidade, vila, porto, fortaleza, ruína), região a
que pertence e deslocamento. Arraste o marcador no mapa.

**Fendas do Véu** — bolinhas com gradiente roxo→azul; o campo *tamanho* controla o
raio. Quanto maior a bolinha, maior a fenda.

**Poderes** — crie, renomeie e recolorate poderes políticos, religiões e biomas.
Só é possível remover um item que não esteja em uso.

**Alianças** — relações entre regiões: aliança, comércio, vassalagem, rivalidade e
guerra, cada uma com traço e cor próprios.

## Controles do mapa

| Ação | Como |
|---|---|
| Zoom | Roda do mouse |
| Deslocar | Arrastar o mapa, ou Espaço/Shift + arrastar |
| Mover região | Arrastar o ponto branco |
| Mover cidade ou fenda | Arrastar o marcador |
| Selecionar | Clicar (abre o item no painel direito) |
| Apagar cidade/fenda | Selecionar e apertar Delete |

## Mundo

Botões do topo: alternar tema (pergaminho / sombrio), enquadrar, **exportar PNG**
em 3× de resolução, **salvar JSON**, **carregar JSON** e restaurar o mundo original.

Controles globais no painel esquerdo:

- **Escala global** — aumenta ou reduz todas as regiões de uma vez.
- **Rugosidade** — quão recortadas ficam a costa e as fronteiras.
- **Nível do mar** — mais alto separa o continente em ilhas; mais baixo o preenche.
- **Detalhe da malha** — precisão do cálculo (menor = mais nítido e mais lento).
- **Semente** — sorteia um relevo e um litoral completamente novos, mantendo a
  geografia política intacta.

## Tamanho do plano

O mundo ocupa um plano lógico de **1800 × 1200**, com margens de oceano livres em volta
do continente — espaço de sobra para acrescentar novas regiões, ilhas, cidades e fendas
sem amontoar nada. Marcadores, rótulos e fendas se ajustam automaticamente ao tamanho
do plano, então tudo continua legível ao enquadrar o mapa inteiro.

Para ampliar ainda mais, altere `largura` e `altura` em `meta` no `data/world.js`.

## Sobre a geografia

As posições iniciais respeitam as adjacências declaradas no documento
("Territórios Próximos"): o eixo Karadiva–Makaieth–Ikishai–Mauna–Helios no nordeste,
o corredor desértico Sunica–Abudan–Górgona no centro, o bloco de pântanos
Guarunta–Marami–Vila Coralina–Vila Krog a oeste, e Balthartis abrindo o mar
para Sasae e para o Abissal.

O continente em si é gerado por um campo de metaballs sobre esses pontos, com
deformação por ruído — por isso a costa muda de forma a cada semente, mas as
vizinhanças continuam corretas.
