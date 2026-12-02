# Estado de Carvahall — 30/11/2026

## Diagnóstico e evolução
A captura anterior mostrava um blockout cinza de caixas. Essa versão foi substituída por uma primeira construção visual original, modular e própria de Carvahall.

## Construído nesta etapa
- 5 residências baixas de toras com variação de telhado de palha/shingles.
- Varandas, pilares, corrimãos, degraus, portas com folhas móveis, batentes, janelas com caixilhos e chaminés.
- Interior de cada casa com piso de tábuas, lareira, mesa, cadeira, cama, prateleira e baú.
- Fachada e interior próprios para forja, Seven Sheaves e açougue.
- Fole, bigorna, recipiente de têmpera, rack de ferramentas, balcão, mesas, lareira e área dos fundos.
- Poço com manivela e balde.
- Terreno ondulado de Palancar Valley, caminho rural, curso do Anora, catarata distante, encostas, árvores, pedras e capim.
- Materiais procedurais de madeira, shingles, palha, terra e chão.
- Módulos separados por materiais, paisagem, arquitetura e orquestração.

## Cânone versus interpretação
Cânone: casas robustas de toras, baixas, com palha ou shingles, varandas largas e fumaça; Carvahall fica perto das Cataratas de Igualda, em Palancar Valley; Anora atravessa o vale; forja, taverna, açougue e poço aparecem no texto.
Interpretação: posição e dimensões dos edifícios, número de residências, plantas internas das casas genéricas, disposição do povoado, relevo procedimental, vegetação e composição de materiais.

## Ainda pendente
- QA visual real no navegador (desktop e mobile).
- Ajustar escala, câmera, colisão das paredes/portas/móveis e circulação interior.
- Rever transição de telhado/parede ao entrar, caso a câmera ainda fique obstruída.
- Adicionar variantes de edifício e props após novas referências.
- Testar e ajustar o roster autônomo de Carvahall já exposto ao runtime global ELEA; os corpos atuais são proxies cinza temporários e aguardam assets/aprovação visual.
- Arte final de Eragon e Saphira; os placeholders globais ainda não são os personagens finais.

## Asset gate
A direção arquitetônica original foi aprovada pelo usuário. A construção procedural continua sendo original. Cinco assets ambientais Tevy CC0 foram aprovados e integrados por URLs HTTPS versionadas/pinned; os binários permanecem hospedados na origem e não foram copiados para o repositório. O GLB Wooden Log Cabin da Mint permanece apenas pesquisado; não integra o cenário.


## Atualização — terreno irregular e assets ambientais (30/11/2026)

### Implementado no código
- A população do primeiro livro foi exposta em `npcPopulation` e conectada ao runtime autônomo compartilhado de ELEA. Horst, Albriech, Baldor, Sloan, Katrina, Morn, Gertrude, Elain, Gedric e moradores anônimos usam rotas locais; a aparência atual continua em proxies técnicos cinza.
- O heightfield de Palancar foi ampliado para 280 × 320 m e recebeu ondulações de múltiplas frequências, lombadas suaves, depressões e elevação progressiva nas bordas.
- O leito do Anora recebe uma depressão longitudinal; a estrada e o curso d'água continuam acompanhando a amostragem do relevo.
- Casas, pisos, paredes, telhados, portas, chaminés, fole, poço, assentos, camas e âncoras/pontos de interação passaram a receber a elevação local.
- O runtime compartilhado ajusta a altura de Eragon ao terreno a cada quadro quando está no chão; o salto usa a altura local como plano de aterrissagem. O placeholder de Saphira também é posicionado sobre o chão.
- Criado `elea/modules/natural-assets.js` com Three.js r160 GLTFLoader, KTX2Loader, Basis e MeshoptDecoder.
- Integrados por URLs versionadas/pinned os assets CC0 aprovados: Norway Spruce, Wild Grass Clump, Meadow Ground, Spruce Forest Floor e Forested Mountain Ridge.
- Materiais PBR utilizam mapas 1K; árvores e capim usam LOD por distância, com LOD0/1/2 no desktop e LOD1/2 no mobile; a cordilheira usa LOD2.
- Os materiais/vegetação procedurais anteriores permanecem como fallback quando a origem remota falhar.

### Limites de cânone
As ondulações, alturas e depressões são interpretação de produção para dar forma caminhável ao vale. O livro não fornece levantamento topográfico métrico nem coordenadas exatas. O curso do Anora, o vale, as cataratas e o caráter rural seguem o dossiê de cânone; as dimensões e o perfil de relevo não devem ser tratados como medidas do texto.

### Estado de validação
- [x] Assets aprovados pelo usuário e registrados no manifesto.
- [x] URLs remotas versionadas e loaders adicionados ao código.
- [x] Integração de altura com arquitetura, interações e movimento compartilhado.
- [ ] Abrir no navegador e inspecionar a forma do terreno, encaixe dos modelos e materiais.
- [ ] Testar portas, circulação, salto, colisões e pontos de interação em encostas.
- [ ] Medir download, FPS, memória e estabilidade no desktop e no mobile.
- [ ] Revisar visualmente o resultado final com o usuário.

**Atenção:** commits realizados não comprovam que os arquivos GLB/KTX2 foram carregados pelo navegador. A etapa de QA visual e WebGL permanece aberta.


## Acabamento ambiental — escala de textura, campo, estrada, céu e horizonte (30/11/2026)

### Problemas identificados na revisão visual
- O Meadow Ground tinha duas escalas de repetição aplicadas ao mesmo tempo: UVs artificiais de 8×10 na malha e repeat de textura de 140×160. Isso reduzia o padrão muito além do tile físico de 2 m e fazia o solo parecer uma cor quase uniforme.
- A estrada ainda usava o material procedural marrom de fallback, sem mapas PBR de cascalho.
- Existiam somente 48 tufos externos do modelo Wild Grass Clump para uma área de vale muito grande.
- O fundo da cena era definido explicitamente como cinza e a névoa também era cinza-claro.
- A cordilheira externa era um único modelo isolado, sem formar horizonte envolvente.

### Correções implementadas
- [x] UVs do terreno principal agora representam a dimensão física real: um tile do Meadow Ground por 2 m; repeat do material fica em 1×1 e o sampler KTX2 recebe `needsUpdate` após configurar RepeatWrapping.
- [x] Desktop carrega mapas KTX2 2K e mobile usa 1K; ambos mantêm a mesma escala física do material.
- [x] Estrada usa Forest Gravel Road PBR (4 m por repetição), com 48 repetições longitudinais e a faixa central/duas marcas de roda do asset.
- [x] Forest Floor usa UVs em escala métrica e repeat 1×1 nas áreas de transição.
- [x] Meadow Grass Patch foi adicionado em 900 instâncias determinísticas, conformadas ao relevo e agrupadas com InstancedMesh por LOD para reduzir draw calls. Desktop usa LOD0/1/2; mobile usa LOD1/2 na mesma distribuição espacial.
- [x] A vegetação baixa Wild Grass Clump aumentou de 48 para 92 pontos; as árvores seguem nas bordas do vale.
- [x] Scattered Cumulus 2K é carregado como panorama equiretangular de fundo. O runtime ainda usa Three.js r160: TextureLoader lê a camada JPEG comum; não se afirma decodificação do ganho Ultra HDR.
- [x] O céu de fallback agora é azul, a névoa recebe tom atmosférico azul, a câmera vê até 7.200 m e a iluminação combina hemisfério azul/esverdeado com sol quente de meia-manhã.
- [x] Seis segmentos do modelo Forested Mountain Ridge LOD1 formam o horizonte distante ao redor do vale.
- [x] O estado de carregamento individual dos assets fica disponível por `window.ELEA_RUNTIME.environmentDiagnostics.snapshot()`.

### Limites e validação restante
- O perfil e a posição do horizonte, o número de instâncias de capim e a distribuição de vegetação são interpretação de produção, não medidas canônicas dos livros.
- [ ] QA visual em navegador real para confirmar que os mapas KTX2, panorama JPG, GLBs, céu e montanhas carregam sem CORS/decoder errors.
- [ ] Revisar a escala percebida do Meadow Ground e densidade de capim em primeira pessoa.
- [ ] Conferir continuidade visual da cordilheira a partir do spawn e durante rotação de câmera 360°.
- [ ] Testar material da estrada, transição da floresta, FPS, memória e estabilidade em desktop/mobile.

**Importante:** os módulos foram atualizados e os endereços dos assets conferidos nas páginas oficiais do fornecedor; não foi possível executar a cena WebGL nesta sessão. Não marcar o acabamento visual como aprovado antes do QA no navegador.


## Acabamento de outono tardio — 30/11/2026
- [x] Reconfirmado o recorte anterior à primeira nevasca em *Eragon*, capítulos Palancar Valley e Dragon Tales.
- [x] Implementado perfil local de luz, exposição e névoa para consumo pelo ELEA e recoloração seletiva dos materiais de campo/capim existentes. Mantidos modelos, densidade, UVs, PBR, alfa, LODs, NPCs, arquitetura e interações.
- [ ] Inspecionar no navegador o resultado, inclusive compilação do shader e coerência com o céu JPEG existente. Não é HDRI de iluminação.
- [ ] Geada visível, rochas/ardósia, cascata e rio Anora animados, novo HDRI e solos extras: seleção específica de assets/design e integração pendentes.
- [ ] QA desktop/mobile e aprovação visual do resultado.


## ENV V2 — reconstrução aprovada (30/11/2026)
- [x] Terreno regional contínuo, terraços de construções, estrada conformada, leito próprio e catarata conectada de ~805m; removidos dodecaedros grandes e cordilheira radial.
- [x] Água animada, espuma e névoa; sem mecânica nova de natação.
- [x] Florestas determinísticas com modelo aprovado anterior, instancing e LOD.
- [x] Seis IDs Poly Haven aprovados registrados e loader integrado com fallback; HDR consumido pelo ELEA. DNS indisponível nesta sessão.
- [ ] Validar binários, CORS, pesos, shaders, colisões, rotas, FPS e memória em navegador desktop/mobile. Mapas adicionais integram albedo, PBR completo por bioma ainda pendente.
- [ ] Aprovação visual. Região além da área local é contexto; expansão de exploração/streaming não validada.

- [x] Correção numérica adicional: malha alinhada ao curso do rio, linhas de água compartilhadas com o terreno, interpolação triangular para atores/estrada. Verificados 5.505 pontos do rio regional, 680 de Igualda e 1.605 locais sem penetração nas amostras de 75% da largura. QA visual ainda aberto.


## Water & Cinematic Pass — 30/11/2026
- [x] Refinar corredor de Igualda sem alterar a distância de Garrow nem os limites regionais; evitar elevar todo o norte ao nível da água.
- [x] Água com margens amostradas do terreno, profundidade por vértice, duas normais animadas, Fresnel, espuma e névoa.
- [x] Ardósia visual por cor, estratos procedurais e canais normal/roughness do Mossy Rock aprovado quando disponíveis.
- [ ] Validar aparência e desempenho no navegador; reflexos da geometria da cena e PBR completo de todos os biomas não concluídos.


## Revisão de acabamento — Igualda e Anora
- [x] Refinamento da direção já aprovada: recuo dos ombros do penhasco, estratos não periódicos, relevo por normais e cortina externa de spray; água sem listras senoidais regulares.
- [ ] QA real de shader, aparência e FPS desktop/mobile. Nenhum novo asset externo. Não é arte final aprovada.


## Ambiente orientado por assets — 01/12/2026
- [x] Registro dos 13 candidatos aprovados, fontes CC0 e status separado.
- [x] Distribuição determinística em florestas densas e faixa ribeirinha ocidental; modelos adultos existentes, jovens se carregados; sombras de árvores próximas.
- [x] Composição de modelos Tevy aprovados com validação de dimensões e triângulos no carregamento; materiais granite/frost, sem substituir Mossy Rock carregado.
- [ ] Validar arquivos binários, CORS e render real. DNS impediu acesso aos fornecedores. A topografia física ainda é a anterior; montanhas e penhascos adicionais são composição visual, não nova superfície de colisão.
- [ ] Terrain001 (EXR), Mountainside (decimação), Foam001 (extrair máscara): preparação de arquivos e integração efetiva bloqueadas por falta de acesso ao binário. Não declarar reconstrução completa.

- [x] Floresta dividida em células de 160m para frustum culling; atualizações de matrizes limitadas por movimento. Granite Rock complementa Mossy Rock nas faces afastadas da queda; Frosted Meadow é máscara de cor localizada. FPS e custo real ainda pendentes.


## Correção de acesso a assets
- Pipeline de preparação externa reproduzível em `tools/prepare_palancar_assets.py`, workflow GitHub Actions e documentação `docs/PREPARACAO-ASSETS-PALANCAR.md`. Execução e resultados ainda não confirmados; não declarar binários preparados.


## Preparação e integração do pacote CC0 — 01/12/2026
- [x] GitHub Actions 46573733598: preparação completa de 26 arquivos (25.223.598 bytes), branch preparada em e8ce041dca89748067d77d335e0c68c3292b2926. Terrain001 recuperado do STL CC0 do mesmo asset, cobertura 100%, 1024² uint16; Mountainside 57.999 triângulos; Foam001 512²; Tevy 22 binários.
- [x] Loaders dos candidatos aprovados agora usam pacote imutável; Mountainside posicionado em dois pontos externos ao canal, Foam001 aplicado ao shader; Terrain001 misturado à topografia exterior norte com proteção do povoado, rio e corredor sul. Mesmo heightAt para malha/colisão.
- [ ] Verificar carregamento no navegador, materiais/shaders, enquadramento, peso real do frame, fauna e continuidade visual. Registro do terreno é interpretação; a catarata em queda livre ainda requer inspeção e refinamento.

- CI de integração criado para validar os hashes dos 26 arquivos e o heightmap real nas áreas protegidas; resultado depende da execução. A inspeção WebGL permanece pendente.

### Igualda — correção de ancoragem e área superior
- Ancoragem dos GLBs pelo terreno sob base rotacionada; rejeição de rochas que invadem corredor. Queda principal deslocada pelo vento e sem segunda superfície coplanar. Crista e clareira superior em teste, vegetação aprovada reutilizada, sem acampamento de Eldest. Rota técnica entregue ao runtime. QA visual pendente.

### Revisão do solo e capim — 01/12/2026
- Reutilização de Meadow Ground / Meadow Grass Patch aprovados: macrovariação tonal, segunda amostra rotacionada e máscara irregular de solo; normal de terreno reforçada. Distribuição de capim por manchas, alturas variadas, células de 32m, LOD0 curto e sombras recebidas. Sem alterar altura, colisão, construções, estrada ou população. Teste WebGL/FPS e aprovação visual pendentes.

### Reconstrução florestal por biomas — 01/12/2026
- Direção aprovada: vale agrícola aberto e Espinha antiga/florestada (Eragon, Discovery/Palancar Valley), ravina/crista e clareira preservadas (Eldest, Wounds of the Present). Densidades e coordenadas são interpretação.
- Distribuição determinística por zonas com ruído não periódico, distância mínima entre árvores, cinturão exterior; reutilização exclusiva de modelos aprovados. LOD distante derivado por renderização do GLB (não um novo asset artístico), células e atualizações de matrizes somente quando o grupo muda. Fallback mantém LODs de geometria se a captura não for suportada. Materiais do terreno acompanham a máscara florestal. 22.695 posições com terreno fallback e 68.089 verificações numéricas; terreno real pode alterar contagens. QA visual e custo real pendentes.

### Material da Espinha — correção de composição
- Logs do Browser QA anterior confirmaram Mossy Rock PBR 2K/1K e Granite Rock carregados. A mistura procedural cobria até 68% do albedo rochoso, desenhava linhas e perturbava normais independentemente dos mapas reais. Removida a sobreposição; albedo fotográfico triplanar com duas escalas, normal/roughness reais, mistura de granito mais seco longe de Igualda e faixa úmida localizada. Sem alterar geometria, altura, colisão, água ou árvores. Teste de injeção em 256 combinações de mapas; compilação WebGL e aprovação visual pendentes.

### Igualda — composição real de rochas aprovadas
- Auditoria do GLB Granite Cliff Face confirmou POSITION int16 normalizado e escala de nó 18.1157. Conversão explícita para Float32 antes de transformar, também nos demais modelos aprovados desse carregador.
- Composição localizada de geometria real Granite Cliff Face e Mountainside: mapear frente do relevo por altura, sobrepor peças irregulares com verso embutido, UV e materiais originais, excluir crista/piscina e manter margem do véu. Taludes/afloramentos existentes mantidos. Substrato físico preservado; revestimento não é superfície caminhável. Fallback explícito se composição não atingir mínimos de geometria. QA visual pendente.

### Espinha — relevo real
- Preparação e integração dos dois terrenos aprovados: Kartverket (DTM do recorte Romsdalen, CC BY 4.0) e Terrain002 (CC0), hash fixo, 4 MiB. Relevo principal real nas duas encostas e montanhas norte; material rochoso aprovado e colunas norte mais finas; remoção do revestimento modular dominante e meshes de horizonte redundantes enquanto DTM ativo. Preservação do canal, trilha de testes, vila e sul verificada por CI com dados reais. QA visual pendente.

### Igualda — continuidade da água e QA real
- Capturas Browser QA 46595440175 abertas: DTM carregado, mas enquadramento anterior cortava o topo e o véu tinha faixas muito longas. Ajuste do sistema de água aprovado: vértices de junção compartilhados, tesselação local, advecção em função do tempo de queda e espuma Foam001 em múltiplas escalas. Não altera relevo, leito, alturas ou destinos. Sem assets novos. Inspeção do novo render pendente.

### Espinha — material e iluminação V8
- QA 46677285125 passou nos dois perfis e confirmou DTM/água V7. Captura elevada mostrou repetição fina e falta de diferenciação rochosa de longe. Composição triplanar em três escalas dos mesmos mapas aprovados, amostra intermediária rotacionada, variação geológica em escala ampla e normal fina reduzida à distância. Visibilidade aproximada do horizonte solar calculada a partir do relevo em grade de 50 m, atributo normalizado de 1 byte por vértice, sem novo sampler; sem mudar alturas, água, árvores ou colisões. Perfil de luz aprovado recalibrado para reduzir saturação quente/altas luzes. QA visual pendente.
