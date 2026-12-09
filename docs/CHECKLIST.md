# Checklist mestre — ELEA do zero

Este checklist vale para a nova produção. Nenhuma tarefa concluída em builds antigos conta como concluída aqui.

## Fase 0 — Reinício e fundação
- [x] Criar o repositório central ELEA.
- [x] Definir arquitetura modular e contrato de cenas.
- [x] Criar SKILL.md, AGENTS.md e pipeline de aprovação.
- [x] Criar o primeiro index modular.
- [x] Criar cenário de teste vazio (etapa histórica, substituída pela vila visual).
- [x] Substituir dependências de modelos antigos por silhuetas técnicas neutras.
- [x] Registrar que os repositórios antigos estão excluídos da nova produção.
- [x] Habilitar GitHub Pages.
- [ ] Abrir e validar o runtime em desktop.
- [ ] Abrir e validar o runtime em mobile.
- [ ] Corrigir erros observados e documentar QA.

## Fase 1 — Sistemas compartilhados
- [ ] Pesquisar e aprovar modelo definitivo de Eragon do zero.
- [ ] Pesquisar e aprovar modelo definitivo de Saphira do zero.
- [ ] Verificar proveniência, licença, escala, rig, animações e custo mobile.
- [x] Implementar camera, movimento provisório e colisão básica no runtime ELEA.
- [ ] Refinar câmera/física e validar em navegador desktop/mobile.
- [ ] Definir sistemas de montaria e voo após pesquisa e aprovação.
- [ ] Testar desktop e mobile com os mesmos atores e lógica.

## Fase 2 — Primeira localidade: Carvahall, do zero
- [x] Ler e documentar as passagens de *Eragon* e *Eldest* sobre Carvahall e Palancar.
- [x] Criar dossiê de cânone com fatos textuais e limites de inferência.
- [x] Pesquisar referência oficial de Palencar Valley e analogias naturais/históricas para casas de toras.
- [x] Pesquisar e comparar candidatos reais de arquitetura, suas licenças e limitações.
- [x] Obter aprovação da direção arquitetônica original (sem aprovar automaticamente assets externos).
- [x] Construir primeira versão visual procedural do vale, Anora, catarata distante, casas de toras, telhados, varandas, forja, taverna, açougue e poço.
- [x] Implementar colisores básicos, spawn, POIs e interações locais; QA ainda pendente.
- [ ] Testar ambiente em navegador desktop e mobile; não marcar QA sem abrir e inspecionar a página.

## Fase 3 — Próximas localidades, cada uma do zero
- [ ] Criar novo repositório e dossiê para Ellesméra.
- [ ] Pesquisar livros e referências de Ellesméra do zero.
- [ ] Aprovar e construir todos os assets de Ellesméra.
- [ ] Criar novo repositório e dossiê para Tronjheim.
- [ ] Pesquisar livros e referências de Tronjheim do zero.
- [ ] Aprovar e construir todos os assets de Tronjheim.
- [ ] Aplicar o mesmo processo às demais cidades/regiões.

## Fase 4 — Integração global
- [ ] Fechar contrato técnico de cenas.
- [ ] Implementar carregador, descarte e streaming.
- [ ] Construir atlas global com geografia fundamentada.
- [ ] Implementar portais e destinos após cada cena existir.
- [ ] Validar continuidade, escala e safe-spawns.
- [ ] Liberar viagem rápida apenas para destinos integrados e testados.

## Estados separados por asset/cena
- [ ] Pesquisado.
- [ ] Referências reais apresentadas.
- [ ] Candidato proposto.
- [ ] Aprovado pelo usuário.
- [ ] Integrado.
- [ ] Testado tecnicamente.
- [ ] Inspecionado visualmente.
- [ ] Aprovado visualmente.


## Fase G — Sistema global de interações
- [x] Definir e implementar o registro compartilhado de interactables no runtime ELEA.
- [x] Implementar seleção contextual de alvo, alcance, prioridade, prompt e ação E.
- [ ] Completar estados comuns de interação: início, execução, conclusão, cancelamento e restauração do controle.
- [x] Implementar abrir portas, sentar/levantar e deitar/levantar como ações reutilizáveis no runtime global; Carvahall não registra ação de fechar porta.
- [ ] Ligar animações e âncoras específicas de cada personagem/objeto sem duplicar a lógica do runtime.
- [x] Adaptar a mesma ação lógica para mobile com botão contextual.
- [ ] Validar persistência do padrão em Carvahall, Ellesméra, Tronjheim e novas localidades.
- [ ] Garantir descarte de registros/listeners e cancelamento seguro ao trocar de cena.


## Estado atual dos atores compartilhados (reconstrução limpa)
- [x] Remover dos módulos ativos dependências de GLBs e packs de animação dos projetos legados.
- [x] Manter placeholders neutros de Eragon e Saphira apenas para escala e teste técnico.
- [ ] Pesquisar, apresentar e aprovar um novo modelo de Eragon para esta produção.
- [ ] Pesquisar, apresentar e aprovar um novo modelo de Saphira para esta produção.
- [ ] Verificar licença, origem, escala, rig, animações, eixos, loader e custo mobile de cada candidato.
- [ ] Integrar e testar os novos atores no runtime compartilhado ELEA.
- [ ] Inspecionar visualmente os atores em desktop e mobile.


## Fase H — Vida, magia e regeneração dos atores
- [x] Criar fonte global para a vida de Eragon, a vida de Saphira e a magia de Eragon.
- [x] Exibir os três indicadores no HUD compartilhado, com paridade desktop/mobile.
- [x] Implementar dano, cura, consumo de magia e regeneração gradual parametrizável.
- [ ] Conectar dano real às colisões, inimigos e eventos de combate conforme forem implementados.
- [ ] Conectar o consumo de magia a cada feitiço antes de sua execução.
- [ ] Validar o ritmo de regeneração e a legibilidade do HUD em desktop e mobile.



## Integração dos modelos humanos Ara — 30/11/2026

- [x] Gerar cinco GLBs rigados: Eragon e quatro arquétipos de habitantes.
- [x] Verificar GLB 2.0, rig, materiais embutidos e clipes Idle/Walk/Run.
- [x] Registrar licença MakeHuman CC0 e proveniência de animações CMU.
- [x] Integrar Eragon ao ator compartilhado do jogador.
- [x] Integrar quatro arquétipos ao runtime único de NPCs via SkeletonUtils.clone e AnimationMixer por ator.
- [x] Atribuir visualKey aos 12 habitantes de Carvahall sem criar lógica paralela por cidade.
- [x] Usar os mesmos GLBs e a mesma população em desktop e mobile.
- [ ] Abrir a cena publicada em navegador desktop e inspecionar orientação, escala, materiais e playback.
- [ ] Inspecionar em mobile landscape e medir FPS/memória/carga de texturas.
- [ ] Corrigir visual individual de Horst, Sloan, Gertrude, Katrina e demais personagens nomeados após revisão em jogo.
- [ ] Integrar clipes contextuais de sentar/deitar, ataque, reação a dano e tarefas de ofício.
- [ ] Integrar um modelo de Saphira adequado ao texto; o modelo atual ainda é placeholder técnico.

**Estado:** GLBs integrados a pedido explícito do usuário; QA visual desktop/mobile ainda pendente. A integração não equivale a aprovação visual final dos personagens nomeados.

## Fase I — Sistema global de NPCs (compartilhado)
- [x] Definir a regra de população autônoma em toda localidade habitada.
- [x] Documentar runtime global ELEA versus roster/rotinas locais.
- [x] Implementar o registro, criação e descarte compartilhados dos NPCs.
- [x] Implementar estados ambientais iniciais: caminhada, pausa, idle e permanência em estação.
- [x] Implementar seguimento de rotas explícitas com verificação dos colisores AABB e separação básica entre atores; navmesh/A* ainda não implementado.
- [x] Implementar visibilidade por distância, atualização reduzida para atores distantes, telemetria e descarte.
- [ ] Implementar navmesh/pathfinding geral, streaming por células e LOD de modelos finais.
- [x] Definir o formato inicial do roster local e expor diagnóstico do runtime.
- [ ] Pesquisar/aprovar modelos, roupas, props e clipes finais antes da integração.
- [x] Usar a mesma população e lógica em desktop e mobile.
- [ ] Testar a população em navegador desktop e mobile, incluindo FPS, colisões e estabilidade.
- [x] Confirmar ausência de interação direta com Eragon/Saphira nesta etapa.

## Fase J — Primeira população local: Carvahall
- [x] Registrar pesquisa inicial e separar cânone, inferência e períodos.
- [x] Fixar o recorte temporal ativo: cotidiano de *Eragon*, antes da crise dos Ra'zac.
- [ ] Finalizar e aprovar os modelos, roupas, rostos, ferramentas e props dos personagens.
- [ ] Apresentar/aprovar prévias finais dos personagens humanos e diversidade visual.
- [x] Definir roster inicial de 12 habitantes, rotas, pausas e pontos de atividade.
- [x] Integrar os NPCs ao runtime global, sem lógica paralela na cidade.
- [ ] Construir o curtume de Gedric e ligar suas ações a uma estação real.
- [ ] Integrar animações específicas de ferreiro, açougueiro, curtidor e culinária.
- [ ] Implementar entrada/saída de edifícios pela navegação global de NPCs.
- [ ] Validar tarefas, colisões, densidade, desempenho, desktop e mobile por teste visual.


## Acabamento ambiental de Carvahall — outono tardio
- [x] Recorte canônico confirmado em Eragon, Palancar Valley e Dragon Tales.
- [x] Perfil ambiental local e recoloração dos assets existentes integrados no código.
- [x] Pin de cena, modulepreload e tokens boot/main alinhados.
- [ ] Geada visível, HDRI real, Anora animado e Igualda em escala adequada.
- [ ] QA WebGL, desktop/mobile, shaders, performance e aprovação visual.


## ENV V2 — Palancar / Carvahall
- [x] Integrar reconstrução aprovada do terreno, cordilheira, Igualda, Anora e vegetação.
- [x] Integrar loader dos seis IDs aprovados e processamento HDR/PMREM compartilhado com fallback.
- [x] Sincronizar pin, modulepreload e boot, preservando câmera próxima e pesquisa de fauna.
- [x] Testes numéricos de topografia, leito, declive, terraços e escala da catarata.
- [ ] Validar todos os recursos remotos, CORS, shaders e custos efetivos em WebGL.
- [ ] PBR completo por bioma, geada física, campos e detalhes adicionais conforme aprovação/QA.
- [ ] Inspeção visual, interações e performance desktop/mobile; aprovação visual final pendente.


## Water & Cinematic Pass
- [x] Integração de água, penhasco e perfil de luz refinados.
- [x] Pipeline compartilhado linear, grade, AO aproximado, bloom desktop, FXAA, OutputPass, resize e fallback.
- [x] Sombra direcional acompanha ator sem alterar a direção solar.
- [ ] Confirmar compilação GLSL, assets HDR/PBR remotos, FPS, GPU, memória e inspeção visual desktop/mobile.
- [ ] Reflexos geométricos da cena (não apenas ambiente) e PBR completo de todos os biomas ainda pendentes.


## Correção técnica — tela preta ao entrar (30/11/2026)
- [x] Separar as texturas de profundidade dos dois render targets do EffectComposer r160 (o clone compartilhava Source).
- [x] Verificar erro WebGL após warm-up/resize e usar render direto quando o pós-processamento falhar; modo de diagnóstico `?render=direct`.
- [x] Atualizar tokens de pipeline, main e boot mantendo o pin rural de Carvahall.
- [ ] Reproduzir e confirmar correção em navegador desktop/mobile; validar efeitos e console. Causa do sintoma ainda não confirmada em GPU real.


## Recuperação de entrada — render direto temporário (30/11/2026)
- [x] Pós-processamento em modo opt-in `?render=cinematic`, mantendo cena, HDRI, luzes e conteúdo; modo direto padrão até QA.
- [x] Primeiro frame jogável antes de esconder o loading; captura de falha por estágio, perda de contexto e diagnóstico de posição/câmera.
- [ ] Confirmar imagem não preta, entrada, movimento e efeitos em navegador real; não declarar causa definitiva sem reprodução.

## Mobile horizontal — adaptação técnica
- [x] Controles de toque, corrida alternável, reset de entrada, HUD compacto, áreas seguras e aviso de rotação.
- [x] DPR móvel limitado, bloom não carregado no mobile, paralelização de etapas e diagnósticos de boot.
- [ ] QA visual e funcional em Safari iOS e Chrome Android, FPS, memória, tempo de carregamento frio/quente e paridade desktop.
- [ ] Reduzir peso dos GLBs sem substituir modelos ou perder materiais, rig e animações; medir antes/depois.


## Controle vertical de câmera — amplitude e direção
- [x] Mouse/arrasto para cima olha para cima; para baixo olha para baixo. Yaw preservado.
- [x] Olhar até 88° acima do horizonte e ampliar visão para baixo. Limitar somente os polos para estabilidade; desacoplar elevação do olhar e órbita baixa para não afundar a câmera ao olhar o céu.
- [ ] QA em jogo: mouse e toque, transição contínua entre órbita e olhar livre, retorno ao enquadramento de Eragon e obstruções em terreno/interiores.


## Revisão Cinematic V2
- [x] Substituir compositor opt-in por passagem única padrão com fallback e bypass direto.
- [x] Contraste tonal, separação quente/fria, AO aproximado e sombra mais concentrada.
- [x] Refinamento geológico/água, altura e posição de Igualda preservadas.
- [ ] Validar shaders, primeiro frame, HDR remoto e aparência/performance desktop/mobile. Difusão de highlights não é bloom completo; sem FXAA nesta revisão.


## Ambiente orientado por assets
- [x] Candidatos aprovados registrados, floresta por células, composição Tevy e materiais conectados ao runtime.
- [x] Pin/preload/boot atualizados preservando commits de interiores e inventário.
- [ ] Validar downloads, binários, CORS, GLSL, FPS e composição visual desktop/mobile.
- [ ] Preparar EXR Terrain001, decimar Mountainside e extrair Foam001; substituir o relevo físico e integrar nova água livre após validação.


## Preparação de assets — bloqueio resolvido
- [x] Downloads/conversões via Actions; pacote de 13 candidatos, 26 arquivos validado e fixado por SHA.
- [x] Terrain001 recuperado da malha STL original e conectado ao sampler compartilhado com proteção da vila/rios/rota sul; Foam001 e Mountainside integrados.
- [x] CI com binário real: 12.050 pontos protegidos, 416 pontos externos modificados, 26 hashes verificados, layout e sintaxe aprovados.
- [x] Sincronizar pin e cache preservando fauna/sobrevivência.
- [ ] Inspecionar WebGL, carregamento CDN, composição da catarata e desempenho desktop/mobile; aprovação visual não realizada.

## Igualda superior
- [x] Correção de ancoragem das rochas, queda desprendida e área superior técnica; destinos 7/8, percurso de voo guiado 9.
- [ ] Validar WebGL, rochas e água visualmente, trilha física de subida, arbustos canônicos e voo livre com Saphira aprovada.

## Solo de Carvahall
- [x] Refinamento dos assets de capim/solo aprovados; distribuição e exclusões verificadas numericamente; pin/cache atualizados.
- [ ] Inspeção de shader, densidade aparente, transições, sombras e custo em desktop/mobile.

### Figurinos masculinos v3
- [x] Fontes aprovadas, atribuição registrada, adaptação e exportação Blender.
- [x] Mapas 1K e validação estrutural dos GLBs.
- [ ] QA visual em jogo, encaixe dos ombros, desempenho desktop/mobile.
- [ ] Confirmar licença do figurino feminino e adaptar as três variantes.

## Crossplay — sincronização técnica
- [x] Reaplicar o piloto privado sobre a main atual, preservando pin, fauna, interiores, câmera e controles móveis.
- [x] Lobby técnico responsivo e detecção de host online; Pages permanece solo.
- [ ] CI e teste simultâneo Safari/Chrome + PC, latência, portas e desempenho.
- [ ] Deploy HTTPS confirmado e sincronização de sistemas ainda locais.

## Floresta reconstruída por biomas
- [x] Distribuição irregular por zonas, proteção de caminhos/campos/crista e máscara de material do terreno; reutilização de coníferas aprovadas.
- [x] LOD distante derivado dos GLBs, atualização de matrizes somente quando grupos mudam, pin e cache sincronizados.
- [ ] Confirmar captura dos impostores, densidade real e paridade em navegador; inspecionar capturas e medir custo em GPU física.

### NPC object transport — technical pilot
- [x] Ara clips / bind and track checks for all four archetypes, 1.78 MB total.
- [x] Actual worker rig, representative test object, two complete cycles; locality object identity and persistence implementation.
- [ ] Actual browser basket contact, path, clipping and performance (PC/mobile).
- [ ] Multiplayer authority/sync for NPCs and movable props; remaining everyday/professional actions.

## Material da Espinha
- [x] Remover fissuras sintéticas e recuperar os materiais PBR aprovados, sem alterar geometria.
- [x] 256 combinações de mapas testadas e pin/cache sincronizados.
- [ ] Compilação WebGL, inspeção de Igualda e montanhas, desempenho real desktop/mobile.

### Shallow basket correction
- [x] Actual basket dimensions and finger-base contact; two complete isolated cycles using worker rig.
- [ ] Actual barn browser QA and visual inspection; verify autonomous task with real colliders; multiplayer state sync.

## Igualda — composição por malhas
- [x] Corrigir conversão de atributos quantizados e posicionamento frontal de malhas aprovadas; preservar terreno físico, rio, crista, floresta e pin/cache.
- [ ] Confirmar composição real ativa no browser sem fallback; verificar capturas, cobertura do paredão, ausência de interseções visíveis e custo em GPU física.


## Estabilidade mobile — 01/12/2026
- [x] Render direto no mobile por padrão, DPR 0.75 e sombra 512; modo cinematic opt-in. Desktop mantém pipeline atual.
- [x] Sequenciar carregamento de localidade, atores, NPCs e HDR no mobile; carregar fauna e transporte após warm-up, com lotes sequenciais, sem reduzir população ou regras.
- [ ] Reproduzir encerramento da página no iOS, medir memória real e confirmar estabilidade, aparência e paridade solo/online. Causa raiz não confirmada; se persistir, medir assets e streaming da localidade.

## Espinha com DTM real
- [x] Preparar dois candidatos, fixar hashes, atribuir fonte/licença.
- [x] Integrar DTM dominante nas encostas e norte, retirar revestimento modular quando ativo e preservar terreno físico sul, canal, destinos e alturas protegidas.
- [x] CI com os dois binários reais e verificação da junção norte/sul.
- [ ] Confirmar DTM ativo no navegador, ausência de fallback, composição panorâmica, floresta e desempenho em GPU física.

## Igualda — revisão da água
- [x] Corrigir junções do véu e fluxo visual usando assets aprovados; testes com DTM real e pin sincronizado.
- [x] Atualizar QA para respeitar o modo mobile de baixo consumo.
- [ ] Inspecionar novas capturas panorâmicas, verificar água e acabamento da montanha, medir FPS em dispositivo físico.


## Estabilidade mobile — alocações ambientais (02/12/2026)
- [x] CARVAHALL 19585c0: buffers tipados pré-alocados para terreno, UV compartilhado, índices sem cópia intermediária; mesma malha e sampler de colisão.
- [x] Mobile: limitar KTX2 a um worker e serializar grupos de materiais, GLBs ambientais e Poly Haven. Preservar modelos e conteúdo.
- [x] Sincronizar pin, preload e cache do ELEA.
- [ ] Reproduzir crash do Safari em aparelho real, medir pico e verificar paridade visual. Causa raiz não comprovada.

## Espinha — acabamento V8
- [x] Inspecionar captura real V7 e preservar DTM/água aprovados tecnicamente.
- [x] Composição multiescala, exposição por terreno e ajustes de luz com os assets aprovados; pin/cache sincronizados.
- [ ] Confirmar shader V8, render desktop/mobile, panorama e custo em GPU física; aprovação visual.

### Baldor bellows pilot
- [x] Canonical activity; shared station reservation, contact and release; real skeleton test and Garrow regression.
- [ ] Browser actual forge, visual contact/pose, desktop/mobile, online synchronization; hammering and other profession actions.


## Monorepositório ELEA — decisão do usuário (02/12/2026)
- [x] ELEA único repositório de produção, módulos regionais internos; nenhum legado reutilizado.
- [ ] Copiar produção ativa de Palancar, binários preparados, licenças, documentação e testes; verificar hashes; trocar URLs apenas após cópia completa.
- [ ] Inventariar dependências externas e internalizar recursos redistribuíveis, sem expor Saphira privada ou credenciais. Validar Pages e Render.
- [ ] Streaming regional e de assets, telemetria persistente de boot e QA físico mobile; a migração de repositórios por si só não corrige o crash.


## Utgard / Ristvak’baen
- [x] Pesquisa literária, volume técnico e destinos 22–23 no ELEA.
- [x] Fundação, visada, posições e descarte simulado.
- [ ] QA WebGL, relevo/rocha/neve, aprovação da arquitetura arruinada e pouso seguro, interiores.

## Palancar interno — fechamento de migração
- [x] Cena, módulos e três pacotes preparados internos; registro regional, preload e boot/main sincronizados. A antiga branch garrow-v1 não é necessária: os 16 modelos estão em interiors-v2; eliminada a consulta ao pacote inexistente.
- [x] Importador de uma vez substituído por CI somente leitura, sem checkout do repositório antigo; validação dos hashes, módulos, registry e terreno real.
- [ ] Confirmar nova execução CI e browser QA de terreno/interiores no commit atual; Pages/Render e QA físico. Dependências de fornecedores licenciados ainda são distintas do repositório de produção.
- [x] Comparação V8/V9 46958869843 passou tecnicamente, mas V9 não resolveu visualmente a escarpa; não promovida.


## Utgard — passagem sul
- [x] Ondulação técnica e ponto 24, preservação do Anora e cume; estudo de pouso com raio de 5,8 m.
- [ ] Validar caminho da área de pouso à torre, dimensões do dragão real, navegação e WebGL; aprovar arte da ruína e neve.


## Mobile — residência v3 e diagnóstico
- [x] Descarte de fauna distante e diário local de boot.
- [ ] QA físico iOS, memória WebKit e retorno a espécies descarregadas; streaming integral pendente.

## Utgard — materiais aprovados (02/12/2026)
- [x] Aprovação explícita de Dark Rock e Snow 02 (CC0); código de overlay local e streaming por proximidade.
- [ ] Confirmar seis downloads 1K, diagnóstico, compilação GLSL/WebGL, mistura nas ravinas e descarte; QA desktop/mobile/online nos destinos 12, 22–24.
- [ ] Aprovar visual da montanha, arquitetura de Ristvak’baen e acesso seguro.

## Ristvak’baen — direção aprovada (02/12/2026)
- [x] Modelo original octogonal, pináculo arruinado, UV de 2 m, pisos e escada modelados em módulo separado (14564/3810 triângulos); material Medieval Blocks 03 aprovado.
- [x] Medir fundação do volume anterior: 24,09 m de desnível em 9 m; alternativas próximas obstruídas pela crista.
- [ ] Refino local do cume, fundação e visada; integrar geometria e textura licenciada (1K), validar colisão e navegação interna; não liberar pouso antes de QA.
- [ ] WebGL, screenshots e revisão desktop/mobile/online; manter volume técnico identificado até implantação segura.

## Ristvak’baen — implantação exterior
- [x] Refino local do cume e geometria exterior integrada, fundação e visada simuladas; LOD e descarte por distância.
- [ ] Confirmar carregamento real Medieval Blocks 03, WebGL, costura da célula e screenshots desktop/mobile; interior e pouso bloqueados.


## Correção de cache Palancar — 02/12/2026
- [x] Sincronizar grafo regional e testar importação real da cena; preservar única instância da topografia.
- [ ] Confirmar publicação e entrada solo/privada em navegador anteriormente afetado.

## Ristvak’baen — acesso H12
- [x] Auditar raio mínimo nativo de 36 m e colisão X/Z; diagnóstico de pegada e inclinação, nenhum pouso habilitado.
- [ ] Medir envelope real de pouso em pose do GLB privado e validar montagem global; reavaliar terreno sem plataforma artificial excessiva.
- [ ] Superfícies caminháveis empilhadas no runtime global, escada, câmera e colisão vertical; liberar interior só após QA.

## Ristvak’baen — navegação vertical
- [x] Resolver compartilhado de superfícies empilhadas e colisão por altura opt-in; escada e pisos registrados no modo interiorPreview; testes matemáticos de subida, descida e queda.
- [ ] QA de movimento e câmera em navegador desktop/mobile, inspeção PBR; habilitar acesso real somente com pouso H12 validado. Sem atalho público ao cume.


## Publicação conjunta — 02/12/2026
- [x] Regra permanente e verificador automático de SHA Pages/Render; /health informa revisão.
- [ ] Confirmar workflow de paridade em verde e publicação real nos dois serviços; regularizar auto-deploy Render ou configurar hook secreto se necessário.
- [x] Du Weldenvarden: correção de envelope dos troncos e regressão de geometria integradas em 7cfdfd8/43e24c2; CI de floresta 47002867279 aprovado e QA cinematográfico 47002760188 aprovado na revisão de correção. Não implica aprovação visual ou QA físico mobile.

## Inventário e equipamentos — V1 (02/12/2026)
- [x] Catálogo global com seleção, filtros, posse separada e estado de equipamento; I/toque.
- [x] Preservar Zar’roc integrada em modo de teste e bloqueios de ações; nenhum novo asset final.
- [ ] Verificar painel, saque/guarda e bone anchors em browser desktop/mobile.
- [ ] Obter binários aprovados de arco, flechas, aljava e clipes; medir licença, peso, rig e retarget.
- [ ] Saque/guarda animados, locomoção armada, arquearia, física, áudio, aquisição narrativa e persistência.
- [ ] Sincronização multiplayer; piloto continua sem equipamento online.
Ver [INVENTARIO.md](INVENTARIO.md).

## Inventário V2 — compatibilidade de movimentos
- [x] Auditar 69 juntas, hierarquia, rest transforms e inverse bind matrices do Eragon atual contra a fonte original de retarget.
- [x] Corrigir assinatura exata de Eragon e versionar cadeia de imports; preservar GLBs, clipes e locomoção.
- [x] Expor diagnóstico de fixação física Zar’roc, bainha e mão.
- [ ] Confirmar em WebGL os clipes efetivamente instalados, postura e contato da espada; desktop/mobile.
- [ ] Obter e validar binários dos clipes sword_enter/exit; integrar transições de saque e guarda com contato verificado.

## P0 — estabilidade mobile
- [x] Recuperação local antes do runtime após entrada interrompida e QA específico WebKit (emulação).
- [ ] Resultado WebKit, diagnóstico da sessão no celular e confirmação da causa; correção direcionada e duas entradas reais no Safari físico. Não considerar estabilidade entregue até validação.


## Saphira — inércia do chamado
- [x] Controlador nativo: aceleração/frenagem, orientação gradual e testes isolados (20/60/120 Hz, crista, proxy, reset e pouso bloqueado).
- [ ] Revisão privada com Fly compatível, envelope animado e QA real desktop/mobile; V3 não promovida. Publicação conjunta a verificar. Ver [SAPHIRA-RECALL-INERTIA.md](SAPHIRA-RECALL-INERTIA.md).

### Eragon — figurino de Herança
- [x] Asset aprovado pelo usuário, upload e validação de estrutura/rig/animação (47016025517), integração do GLB exclusivo de Eragon.
- [ ] QA visual de ombros, braços, movimento, combate e montaria; desktop/mobile; confirmação de publicação conjunta. Rosto e equipamentos finais pendentes.

## Mobile Renderer 2.0 — P0
- [x] Fase 01: política global adaptativa de orçamento e métricas por frame.
- [ ] Medir custo por categoria e validar perfil no Safari físico; metas 300k triângulos/150 draws/30 FPS não atingidas comprovadamente.
- [ ] Fase 02: LOD espacial de terreno e vegetação, agrupamento técnico e descarte.
- [ ] Fases 03–07: interiores, arquitetura, personagens, iluminação/água, streaming integral e crossplay; gate visual para variantes de assets.

## Mobile Renderer 2.0 — revisão integrada
- [x] Política adaptativa, residência de terreno, lote de caixas estáticas, orçamento de props/atores, variante técnica de água, LOD leste, instrumentação.
- [ ] Validação de costuras/teleporte e interiores, redução de geometria de personagens com aprovação visual, residência integral leste/arquitetura e materiais, medição de 300k/150/30 FPS, QA Safari físico e crossplay.


## Desktop startup — 03/12/2026
- [x] LODs de cada grupo de vegetação em paralelo no desktop (máximo três); mobile preserva a sequência. Fauna/transportes desktop começam após o primeiro frame; nenhuma redução de conteúdo. Etapas do terreno e tempo real de disponibilidade do botão registrados.
- [ ] Medir antes/depois em desktop real e navegador CI, download frio/quente, shader warmup, latência de H12. Verificar imports dos consumidores e publicação conjunta. UI final passa por aprovação visual.


## Interface global A — 03/12/2026
- [x] Opção A aprovada pelo usuário e integrada: entrada, HUD, inventário, mapa, locais, controles agrupados e lobby; sem novos assets. Créditos, teclado e ações touch preservados.
- [ ] QA visual em jogo desktop/mobile, validar publicação conjunta e desempenho.

## Paridade por recurso — 03/12/2026
- [x] Chamado H12 online para Eragon via controlador global e estado de animação idle/fly sincronizado; validação de protocolo retrocompatível. Publicação coalescida.
- [ ] QA de dois clientes autorizados, desktop/mobile, voo/chamado, colisões e áudio; verificar os dois deploys. Inventário, combate, fauna/NPCs e regiões online ainda exigem integração de estado compartilhado; H12 pública depende de direitos de distribuição. Não declarar paridade completa.

## Paridade regional — 03/12/2026
- [x] Corrigir teste de health que bloqueava deploy; habilitar entrada multiplayer regional negociada, isolar peers/portas, preservar exclusividade global; ampliar timeout de cold start privado.
- [ ] CI completo e deploy SHA comum; testar dois clientes reais na floresta, H12 e mobile, transferência contínua e persistência regional. Combate, inventário e NPCs ainda não autoritativos.

## Saphira — gameplay piloto (03/12/2026)
- [x] Chamado nativo H12 aceita Flight_Pose estática validada como piloto quando Fly ausente; Q/toque; mesma indicação idle/fly remota, raio de recall ampliado a 44 m, sem alterar o GLB. Teste sintético do seletor e controlador.
- [x] Assistência profunda H12 solo exposta via E/toque, no exterior e fora do raio; levantar após abaixar. Não é montar: Eragon permanece em solo.
- [ ] Validar ambos os GLBs pinados, clareiras reais e WebGL desktop/mobile/online. V18 não ganha capacidades H12. Montaria real/voo livre, animações corporais, autoridade online e publicação conjunta pendentes.

## Piloto montado com proxy — 03/12/2026
- [x] Montar, decolar, controlar voo, subir/descer, pousar e desmontar via E/teclado/toque no solo público com proxy. Lógica isolada, sem rig ou assento final. Ver [SAPHIRA-MOUNTED-FLIGHT-PILOT.md](SAPHIRA-MOUNTED-FLIGHT-PILOT.md).
- [ ] QA navegador desktop/mobile, calibração de assento H12/V18 e animação de subida/descida, colisão aérea completa, sincronização online; verificar publicação conjunta.

- [x] Piloto H12 montado: âncora por triângulo real, controles e câmera compartilhados, flag mounted para Eragon online, testes isolados. Sem troca do GLB.
- [ ] QA GLB pinado em browser solo e dois clientes, desktop/mobile, contato cavaleiro/sela, subida/descida, batimento e colisão completa.

## Release unificado v2 — 03/12/2026
- [x] Sincronizar pins do preload/runtime e cenas do corredor; gate de contratos e comparação de bytes em ambos os servidores.
- [ ] Confirmar execução da nova verificação, QA físico e resolver lacunas funcionais de paridade (H12 pública, montaria nativa, inventário/combate/NPCs online). Não confundir SHA comum com paridade funcional.

## Inventário compartilhado — 03/12/2026
- [x] Protocolo autoritativo de Zar’roc de teste, replica visual local/remota com RiderInventory comum; menu I e G/toque nos três acessos de Eragon.
- [ ] Testes CI e QA de dois clientes desktop/mobile; confirmar deploy conjunto. Combate online, armas adicionais, personagens e persistência pendentes.

### Night fire interaction
- [x] Eight entrance wall torches, one interior target and candle cluster registered; normal initial burning sources; bounded room-aware lighting.
- [x] Morn physical pickup/transport/contact/return technical pilot (actual skeleton and GLB marker data), negative contact case and regressions (47050255618).
- [ ] Actual tavern browser QA, pose quality, mobile performance, other villagers/places, dawn extinguishing and repeatable nightly schedules; server-synchronized NPC state.

- [x] Corrigido acesso da montaria experimental solo: raio de interação compatível com spawn, mensagens de bloqueio, oito saídas e preferência por clareira compatível. Regressão de alcance e bloqueio.
- [ ] QA de interação em browser privado autorizado e publicação conjunta.

### Inventário — 03/12/2026
- [x] Fontes aprovadas Mesh2Motion arquivadas com licença e hashes (sem ativação runtime).
- [ ] Retarget, calibração de grip/corda, nock/aljava e disparo reais.
- [ ] Tocha portátil Tevy: piloto de inventário compartilhado, verificar contato da mão, luz, interior/exterior, guardar, remover, desktop/mobile e dois clientes online; sem aprovação visual ainda.

- [x] Separar validação de pouso e saída do cavaleiro no piloto global; regressão adicionada. QA real e paridade de deploy pendentes. Ver SAPHIRA-MOUNTED-FLIGHT-PILOT.md.

- [x] Iluminação vilarejos A+B+C aprovada: plano 20/28/4, serviço existente, streaming e diagnóstico. A/C reaproveitam assets; B importação dedicada solicitada.
- [ ] Confirmar B GLBs/hash, posições reais aceitas, QA visual Carvahall/Therinsford/Garrow, LOD C, paridade e aparelho físico.

- [x] Braseiro B importado com 3 LODs e hashes; âncora real das brasas, teste de binários e de registro em browser adicionados.

- [x] Registro real Carvahall A+B+C verificado em duas entradas WebKit emuladas (e86ea41); job completo ainda falhou após entradas.
- [x] Suportes de lanternas agrupados em dois meshes instanciados, teste de residência/descarte; QA noturno ampliado aos três povoados.
- [ ] Confirmar CI, capturas noturnas, memória/frame time pós-instancing, recuperação WebKit e paridade no SHA ativo.

- [ ] Black Dragon V6: aparência aprovada, GLB exportado e candidato local registrado; confirmar CI/publicação, carregamento e animações em WebGL, licença, assento/colisão e paridade de gameplay antes da substituição automática. Ver SAPHIRA-NATIVE-PRIVATE.md.

- [ ] Black Dragon V6: preparar carregamento nativo privado em solo/online com versão e pin explícitos, atribuição e regressão; upload exato, ativação Render e QA ainda pendentes. Montaria/voo bloqueados até calibração; Pages permanece sem binário.

- [ ] V6: âncora exata do dorso em diagnóstico de rig e perfil global 45/70 m/s, intenção hover/glide/fly e câmera dinâmica implementados; assento/pose de solo, WebGL, protocolo e liberação funcional permanecem pendentes. Não confundir intenção visual com clipes ativos.

- [ ] Black Dragon V6 piloto solo privado liberado no código por autorização explícita; verificar CI, deploy, sessão real, assento, voo/pouso e controles mobile. Multiplayer e paridade completa pendentes.

- [ ] V6: corrigir divergência entre solo por URL e escolha de lobby na raiz privada; regressão adicionada, confirmar CI, publicação conjunta e teste autenticado real. Pages sem GLB restrito; multiplayer bloqueado.

- [ ] Feedback V6 solo: altitude contínua, teto 1500 m, pouso rápido com frenagem, mouse e inclinação, mapa montado sem teleporte; verificar CI, publicação, dispositivo e naturalidade de voo. Multiplayer V6 pendente.

- [ ] V7 BGE: binário verificado, integração privada com V6 reversível, marcha/corrida montadas experimentais e catálogo 21 clipes QA; verificar CI, Render/Pages, sessão autenticada, contato e clipes restantes. Multiplayer montado e paridade pública pendentes.

- [ ] Entrada privada V7: corrigida negociação de versão entre boot e login; CI/publicação e reprodução autenticada pendentes. Não ignorar checksum ou permitir fallback silencioso.

- [ ] V7: revisão de cadência, aceleração, frenagem, câmera, tempo de simulação e assento orientado ao dorso; verificar CI, release e teste autenticado. Escalada/desmontagem com contato real, nova pose aerodinâmica, BGE restantes e montaria online não concluídas.

- [ ] V7 assistência QA com clipe real abaixar/segurar/levantar e decolagem contínua; validar release e sessão. Escalada IK em 13 alturas ainda apresenta possível clipping (9–14/101 amostras); não habilitar escalada/desmontagem até corrigir contato contínuo.

- [ ] V7 ensaio de sequência integral explicitamente QA, seletor privado 21 clipes, postura aérea conservadora; verificar CI, publicação e inspeção real. Não promover escalada com contato não certificado, ataques, multiplayer ou QA mobile ainda falho.
