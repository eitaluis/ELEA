# Arquitetura do mundo

## 1. Responsabilidades por repositório

### ELEA — hub global
É responsável pelo runtime compartilhado e pela coordenação. Mantém:
- carregador de localidades e ciclo de vida das cenas;
- estado global do jogador e do mundo;
- controlador de Eragon e câmera compartilhados;
- mapa global, minimapa, destinos e portais;
- streaming, descarte de recursos, LOD e telemetria;
- manifesto que declara quais módulos existem, suas versões, limites e conexões.

Não mantém cópias dos cenários completos das cidades.

### Repositórios de cidades
Cada cidade permanece independente e pode ser aberta diretamente. Mantém:
- adaptador da cena para o contrato ELEA;
- terreno, geografia local, arquitetura, interiores, objetos, vegetação e sons próprios;
- colisores, superfícies caminháveis, pontos locais e portais;
- assets próprios e manifesto individual de proveniência;
- pesquisa de cânone, referências, checklist e testes locais.

### Repositórios regionais
Grandes áreas naturais e rotas que não pertencem a uma única cidade podem ter repositório regional próprio. Exemplo planejado: uma região explorável da Espinha, ligada a Carvahall por um portal/limite geográfico. Um módulo regional não substitui nem duplica a cidade.

## 2. Grafo de cenas, não um único mapa carregado

O mundo é uma rede de cenas 3D caminháveis. Cada cena declara:
- identidade e versão;
- origem e transformação no sistema de coordenadas do mundo;
- limites geográficos;
- entradas, saídas e pontos de transição;
- localidades adjacentes;
- spawn seguro do jogador;
- pontos locais e rotas;
- dependências de assets e orçamento de memória.

Quando o jogador se aproxima de uma borda conectada, ELEA prepara somente a cena vizinha necessária. Ao atravessar, o sistema transfere o jogador, preserva estado relevante e libera recursos que deixaram de ser usados. Para localidades distantes, o mapa oferece viagem rápida apenas quando a cena de destino estiver implementada e validada.

## 3. Coordenadas e escala

- Unidade de runtime: metro.
- Eixos e orientação: definidos no contrato de cena e idênticos em todos os repositórios.
- Cada cena pode usar uma origem local própria, mas declara sua transformação para a referência global.
- Distâncias de cânone, calculadas, cartográficas e inferidas não são misturadas sem rótulo.
- A escala visual do personagem, portas, casas, árvores, rios e relevo deve ser coerente entre cenas.
- Uma borda compartilhada precisa ter continuidade de terreno, altura, água, estrada e vegetação; não basta alinhar os nomes dos lugares.

## 4. Carregamento e desempenho

### Regra de memória
Não carregar todas as localidades simultaneamente. Prioridade:
1. cena atual em qualidade completa;
2. vizinho imediato em pré-carregamento leve, quando necessário;
3. destinos distantes apenas no manifesto e no mapa — sem baixar seus modelos.

### Organização dos assets
Não embutir GLB, imagens, áudio ou texturas como Base64 dentro de `index.html` ou de módulos JavaScript. Cada arquivo fica separado e inventariado.

Agrupar por função:
- terreno e rocha;
- água;
- vegetação;
- arquitetura e interiores;
- mobiliário e objetos;
- personagens e criaturas;
- áudio e efeitos.

Usar compressão apropriada, texturas em resolução proporcional à distância, instancing para repetição, LOD, frustum culling, carregamento assíncrono e descarte explícito de geometrias, materiais e texturas que saírem da cena.

### Índice HTML
O `index.html` será deliberadamente pequeno: metadados, interface-base e carregamento de `src/main.js`. Não será o lugar para armazenar a cidade inteira, centenas de definições de objetos ou catálogos de assets.

## 5. Personagem e controle compartilhados

- O personagem de referência é o Eragon 3D já usado em CARVAHALL. Não gerar um substituto nem trocar seu visual nesta etapa.
- O movimento será alinhado ao controlador aprovado de Carter em CASABROOKLIN, preservando a malha/rosto/roupa de Eragon.
- A compatibilidade do rig e dos clipes será verificada antes de reaproveitar animações adicionais.
- Saphira mantém o módulo e o modelo atuais de CARVAHALL como referência de continuidade. Não substituir nem reestilizar.
- Toda cena usa o mesmo sistema de altura, gravidade, câmera, colisão, input, interação e estado do jogador.
- Desktop e mobile carregam o mesmo conteúdo e a mesma física.

## 6. Mapa e transporte

Camadas diferentes:
- **minimapa local:** orientação durante a exploração da cena atual;
- **atlas global:** regiões, cidades, rios, montanhas, rotas e estado de desenvolvimento;
- **transporte rápido:** somente destinos com uma cena válida, spawn seguro e integração testada.

Teclas previstas:
- `O`: abrir/fechar Atlas Global (não conflita com os atalhos M/N atuais de pontos locais de CARVAHALL);
- `Tab`: mostrar/ocultar minimapa local;
- `M/N`: manter navegação entre pontos locais enquanto não for feita uma migração coordenada;
- botão **Mapa** no mobile: abrir o Atlas Global; o minimapa local terá controle separado.

As primeiras entradas do atlas podem aparecer como planejadas, mas não serão transportáveis até a cena existir. Não inventar coordenadas, distâncias ou spawns.

## 7. Conversas e frentes paralelas

Cada conversa pode trabalhar em uma cidade, personagem, criatura, estrada ou ambiente. Todas devem:
1. ler este documento e o contrato de cenas;
2. consultar o documento-base e checklist do repositório local;
3. pesquisar livro, arte oficial, referências e assets para o elemento específico;
4. manter arquivos e mudanças dentro do repositório responsável;
5. registrar fontes, licenças, decisões e QA;
6. testar a cena isolada e a integração com ELEA.

Nenhuma conversa deve copiar o runtime global nem criar uma segunda versão independente do personagem.
