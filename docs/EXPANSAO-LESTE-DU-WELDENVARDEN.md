# Expansão leste — Ceunon / Du Weldenvarden / Osilon

Estado: pesquisa inicial e fundação interna de uma frente paralela, 02/12/2026. Decisão explícita do usuário: expansão territorial dentro do próprio repositório ELEA, sem repositório novo. Nenhuma cena, coordenada definitiva, asset ou direção de arte aprovada. Não habilitar viagem. Responsável: módulos internos de expansão leste do ELEA, sem editar Carvahall ou os sistemas compartilhados durante a pesquisa.

## Evidência geográfica e recorte

- Eragon, "Palancar Valley": o Anora percorre o vale rumo ao sul e depois vira para o norte até o mar.
- Eragon, "Therinsford" e "Thunder Roar and Lightning Crackle": a saída segue um passo inclinado acompanhando o Anora; descida íngreme, pedras soltas, trilha descontínua, planície plana e seca, vento forte, arbustos resistentes. No sopé o Anora curva ao norte; a trilha se divide em três, ramo norte para Ceunon, leste para as planícies/Yazuac e sul. O texto não confirma uma estrada direta de Carvahall até Osilon nem uma travessia específica do rio rumo à floresta.
- Eragon, "Thieves in the Castle": Du Weldenvarden está aproximadamente à latitude de Carvahall, além das planícies; partes da borda ocidental foram ocupadas; Ceunon é uma grande cidade do norte e relativamente isolada.
- Eragon, "Ajihad": Osilon é cidade élfica; Ajihad suspeita de sua localização na borda ocidental da floresta, rumo a Carvahall. A posição relativa é corroborada pelo mapa oficial. O domínio élfico tem proteções contra entrada por meios mágicos.
- Eldest, "Arya Svit-kona" e "Ceris": a aproximação via Edda, no leste, apresenta copas de carvalhos, faias e bordos antigos, trilha estreita e arbustos; não transpor a geografia dessa entrada oriental para a entrada ocidental. Flores primaveris não são baseline de outono.
- Eldest, "The Pinewood City": no interior a floresta se torna dominada por pinheiros antigos, copas densas, pouca vegetação baixa, árvores de mais de 200 pés (61 m) perto de Ellesméra. Não atribuir esse porte a todas as árvores da borda ocidental.
- Mapa oficial do autor: https://www.paolini.net/wp-content/uploads/2016/06/MapAlagaesiaPrintOut.pdf — Ceunon está junto à costa/entrada ocidental; Osilon fica mais a leste dentro da floresta; Ellesméra ainda mais a leste. Mapa não é levantamento métrico. As rotas internas e dimensões permanecem desconhecidas.
- Referência oficial complementar: https://www.paolini.net/2015/01/19/map-of-alagaesia/
- Recorte de produção proposto: começo de Eragon, coerente com Palancar pré-destruição; descrições posteriores em Eldest são evidência ambiental, não autorização para importar eventos, estação ou estados narrativos. Brisingr, Inheritance e Murtagh não estão disponíveis como textos no projeto; pesquisa de Ceunon/Osilon requer revisão adicional antes de arquitetura ou população final.

## Ordem de trabalho

1. Manter a expansão em `src/regions/east/` e seus dados próprios, na main do ELEA. Ceunon, borda ocidental de Du Weldenvarden, Osilon e futuras áreas serão módulos/células da mesma expansão interna; nenhum repositório novo. Não reaproveitar ELLESMERA antigo.
2. Pesquisar e apresentar opções reais para borda ocidental (árvores mistas, chão, rochas, folhas, som e perfil ambiental); comparar alternativas de produção, licenças, peso, medidas e compatibilidade; aprovação explícita antes de criar/baixar/integrar assets finais. A aparência proposta ainda é interpretação. Priorizar bosque naturalista com transição de planície aberta para mata e, gradualmente, pinheiros monumentais; não selva tropical, não floresta neon. Evitar copiar a entrada de Ceris.
3. Primeiro recorte jogável sugerido: borda ocidental da floresta, entrada e trilha de teste, clareiras pequenas se justificadas, terreno irregular, raízes, troncos, vegetação de sub-bosque, som espacial e horizonte. Escala técnica reversível, sem metragem canônica inventada. Proxies apenas para teste, identificados.
4. Planejar conexão futura com a saída sul do Vale Palancar, passo do Anora, bifurcação e ramal norte até Ceunon. Definir fronteiras e continuidade com responsáveis dos dois lados; não alterar CARVAHALL nesta frente. Ceunon tem pesquisa urbana própria; nenhum salto sobre água ou atalho narrativo inventado.
5. Avançar da borda até Osilon. Localidade habitada exige pesquisa própria de arquitetura, costumes e NPCs autônomos; não copiar roster de Carvahall nem arquitetura de Ellesméra como fato. Ellesméra fica para etapa posterior.

## Contrato e integração

Ler AGENTS.md, SKILL.md, docs/ARQUITETURA.md, docs/CONTRATO-DE-CENAS.md e docs/PIPELINE-DE-CONSTRUCAO.md no HEAD atual. Verificar implementação real antes de editar; src/main.js ainda fixa uma URL CARVAHALL (snapshot 02/12/2026). Não assumir que o grafo regional já está operacional.

- Localidade fornece adaptador createEleaScene, id/version, root, colisores, superfícies caminháveis, spawn, pontos, portais, perfil ambiental, dados de fauna/áudio e NPCs quando habitada, update/dispose, manifesto e testes. Conferir assinatura efetiva antes de implementar. Metro, Y-up, sistema destro, forward -Z, conforme convenção do projeto; origem global e limites só após validação.
- ELEA mantém instâncias únicas de atores, câmera, input, áudio, recursos, NPC runtime, interações e rede; não criar duplicatas. Vegetação por instancing/LOD/células, descarte por região. Conteúdo idêntico desktop/mobile, solo/online; sincronização real deve ser testada, não presumida.
- Som de vento, folhas, passos por superfície, fauna local: pesquisar e apresentar candidatos licenciados, reutilizar motor global.
- Destino QA seguro novo em teclado e menu touch, sem reusar números; só ativar após terreno construído, colisões e spawn verificados. Rotular blockout. Atualizar pin/preload/cache juntos ao integrar código, respeitando alterações concorrentes e main como produção.
- Sem missões, diálogo, combate ou reação direta aos protagonistas sem pedido explícito.

## Checklist de estado

- [x] Pesquisa inicial de mapa oficial e passagens em Eragon/Eldest.
- [x] Escopo regional e separação de responsabilidades definidos como proposta.
- [ ] Confirmar recorte temporal com responsável do vale; aprofundar fontes.
- [x] Decisão de expansão interna no ELEA registrada.
- [ ] Implementar adaptador regional e conferir o contrato real em execução.
- [ ] Apresentar comparação visual real com origem/licença, dados técnicos e limitações.
- [ ] Aprovação explícita de direção e assets.
- [ ] Implementação local, testes técnicos, integração segura e inspeção desktop/mobile.
- [ ] Validar travessia e retorno, atualização de menu, publicação, paridade solo/online e limitações de sincronização.
- [ ] Aprovação visual do usuário.

## Integração interna

A expansão deve utilizar o mundo compartilhado: módulos internos por região, sem outro HTML, outra engine ou outra versão do jogo. O manifesto de planejamento `src/regions/east/manifest.json` não é registro de viagem nem prova de cena construída. Coordenadas, limites, spawn e atalhos permanecem indefinidos até levantamento da fronteira de Palancar e construção/teste da malha. O módulo carregado atualmente por CARVAHALL não será migrado ou substituído nesta tarefa. Não habilitar destinos por manifesto de planejamento.

Nenhuma alteração na cena atual, em assets ou em atalhos faz parte deste documento.

## Revisão de direção — 02/12/2026

Regra do usuário: todo o mundo ELEA, não só a expansão leste, fica exclusivamente no repositório ELEA; streaming independente de localização dos arquivos. Não criar repositórios de localidades/asset. Palancar ativo será migrado em tarefa coordenada, sem legado.

Cânone: Eldest, The Pinewood City — pinheiros perto de Ellesméra ultrapassam 61 m; um exemplar mede 21,34 m de circunferência (~6,79 m de diâmetro circular equivalente); troncos marrons altos, copas fechadas, pouca vegetação baixa, raízes retorcidas e musgo; árvores ficam mais espaçadas conforme aumentam de porte. Saphira encontra espaço para caminhar. Eldest também descreve desníveis e uma crista íngreme junto ao Gaena, não uma planície uniforme. Não transferir a geografia específica do Gaena à borda ocidental.

Direção solicitada: árvores monumentais com bases e raízes proporcionais, terreno fisicamente irregular, não plano. Proposta de produção: árvores hero originais com troncos afunilados, raízes volumétricas, copas altas; distribuição progressiva (borda com árvores antigas mistas; interior com gigantes), alturas intermediárias e declives ainda não canônicos. Heightfield determinístico, depressões, elevações, trilhas curvas e colisões coerentes, LOD/instancing; materiais PBR complementam mas não substituem a malha. Pouca vegetação baixa sob copas mais fechadas. Referência natural de escala: sequoias costeiras, não espécie canônica. Candidatos Poly Haven CC0: Pine Bark, Knotted Pine Bark, Pine Roots, Root Cluster 01, Rock Moss Set 01, Forest Floor. Ver https://polyhaven.com/license; medidas, autor, peso e QA dos arquivos ainda pendentes quando não disponíveis. Modelos de árvores normais não aprovados como árvores monumentais. Modelagem original proposta, aguarda aprovação explícita após comparação visual. Nenhum asset novo baixado ou integrado.

## Primeira prévia integrada — 02/12/2026

Usuário aprovou a proposta de árvores monumentais próprias, irregularidade do terreno e scans de raízes/rochas; solicitou execução direta no GitHub. A cena interna usa GLBs Pine Roots, Root Cluster 01 e Rock Moss Set 01 simplificados; mapas Knotted Pine Bark e Forest Floor em 1K. Arquivos físicos locais, licença CC0, hashes em assets/regions/east/du-weldenvarden/manifest.json. A prévia opt-in usa `?region=du-weldenvarden-west` no mesmo runtime. Palancar permanece padrão; sem viagem contínua/online até validar fronteiras e sincronização. Dimensões do recorte de 384 x 384 m e distribuição das árvores são interpretação de produção. Fauna ainda pendente. Não declarar aprovação visual da cena antes de inspecionar a execução. A prévia usa posições de teste 21–23 exclusivamente na região.

## Refinamento de árvores e navegação — 02/12/2026

Refinada a direção original aprovada: onze níveis irregulares de galhos principais, galhos secundários afunilados, copas com planos cruzados de agulhas e textura procedural original com alpha-test e mipmaps; bark/raízes/solo/rochas CC0 anteriores mantidos. LODs compartilham o esqueleto e preservam altura, layout e colisores. Ainda não inspecionado visualmente.

Menu Locais (O) e atalhos de HUD agora expõem Du Weldenvarden e retorno a Vale Palancar; destinos locais 21–23 aparecem com rótulo correto e nomes curtos. A troca regional é uma abertura de prévia solo com recarga, sem preservar estado da sessão. Desabilitada online e em modos especiais de QA/dragão privado; não é viagem narrativa ou portal contínuo. Registro interno único determina preload e módulo. Nenhuma mudança na geometria de Palancar.

## Revisão solicitada após captura real do usuário — 02/12/2026

A captura mostrou árvores espaçadas com copas abertas, chão uniforme, raízes curtas e bloqueio invisível de aproximação. Corrigida a direção original aprovada sem novos assets: povoamento irregular em malha nominal de 18 m, exemplares maiores, copas mais largas e baixas, maior densidade de agulhas, trilha reduzida e clareiras de QA preservadas. Seis raízes curvas por árvore percorrem o terreno; desníveis são rasterizados na mesma malha usada por heightAt, com cobertura de casca acompanhando a superfície. Colisores agora aproximam o tronco em vez de bloquear todo o raio radicular. Ajustada iluminação, exposição, neblina e variação de cor do solo. Dimensões são interpretação de produção; cena permanece em prévia e aguarda nova inspeção visual. Não alterar Palancar.

## Substituição aprovada — 02/12/2026

Aprovados os candidatos apresentados na conversa: anatomia monumental inspirada nas sequoias, Pine Trees Pack (LOLIPOP), Fir Tree 01, Pine Bark, Bark Brown 02, Tree Bark 03, Tree Roots (Falk Lochmann), Single Root, Ground024, Forest Leaves 02, Forest Ground 03 e Moss 01. Os nove assets CC0 foram importados no diretório `assets/regions/east/du-weldenvarden/v2/`, com hashes no manifesto. O runtime carrega as três cascas, mistura os mapas de cor dos três solos (normal/roughness da base), usa o atlas fotográfico de folhagem Fir Tree 01, instâncias de Single Root e Moss 01, e mantém o relevo físico e clareira de Saphira. Geometria original dos troncos/galhos revisada, não confundir com Pine Trees Pack. Os dois modelos CC BY do Sketchfab ainda requerem download oficial autenticado e atribuição; não importados. Nenhuma geometria de terceiros do Sketchfab foi copiada. Sem novo repositório ou mudanças em Palancar. A aprovação dos candidatos não é aprovação da cena resultante; inspeção e desempenho mobile pendentes.

## Revisão de escala e continuidade radicular — feedback do usuário

A captura da v0.4 mostrou que a floresta melhorou, mas raízes e troncos parecem peças de tonalidades diferentes e a escala ainda é insuficiente. A v0.5 revisa a direção já aprovada: aumento de altura e diâmetro (parâmetros de produção, não medidas canônicas), alinhamento das seis raízes à distribuição dos reforços do tronco, mesma variante de casca por árvore e respectivas raízes, bordas radiculares enterradas e scans secundários afastados da junção com material correspondente. Preservar trilha, destinos 21–23 e clareira de chegada de Saphira. Ainda não é arte final: inspeção visual, anatomia, folhagem, variação e acabamento de materiais pendentes, assim como os dois modelos Sketchfab que exigem autenticação. Nenhum novo asset importado nesta revisão.

## Geometria original de árvores — v0.6

Usuário aprovou Tree Trunk Photogrammetry, Pine Tree Trunk, Massive Tree Trunk, Island Tree 01, Tree Stump 01 e geometria completa Fir Tree 01. Os três modelos da Poly Haven (CC0) foram importados com dois níveis de detalhe, proveniência e hashes em assets/regions/east/du-weldenvarden/v3/manifest.json. As três variantes de Fir Tree 01 substituem troncos, galhos e copas procedurais na região quando carregados corretamente; proporções adaptadas ao porte previamente aprovado. Madeira inferior de Island Tree 01 compõe a base, com a mesma casca das raízes; sem folhas costeiras. Tree Stump 01 usado como madeira morta em posições fora dos pontos de chegada. Fallback anterior explícito em diagnóstico se a carga falhar. Três candidatos externos pendentes por falta de acesso oficial/verificação de licença; não importar de espelhos. Preservados terreno, destinos e clareira. QA visual e desempenho ainda não aprovados.

## Correção de carga e deformação — v0.6.1

Capturas reais da execução 46996408217 confirmaram as três malhas Fir Tree carregadas, mas mostraram deformação grave de silhueta, copas rarefeitas e abas de madeira no chão. A captura do usuário parece anterior; cache/publicação não confirmados. A v0.6.1 usa os troncos originais com escala horizontal constante e UV com costura corrigida, mantém a copa aprovada anterior enquanto a malha de folhagem original é reavaliada, e desativa o recorte Island Tree que gerou artefatos. Não usar fallback silencioso do tronco procedural: falha de carga deve bloquear a prévia e aparecer no log. Sem novos assets, sem alterar o terreno ou Palancar. QA de render e publicação pendentes.

## Correção de inicialização — v0.6.2

O erro `Source trunk is too wide for current forest collision envelope` foi reproduzido no teste real dos GLBs (46997322411) e no Chromium (46997236583). O limite anterior rejeitava toda a cena quando qualquer extremidade da malha excedia 9 unidades normalizadas. A correção calcula uma escala horizontal comum para os dois LODs de cada árvore usando os raios medidos do corpo inferior e da silhueta completa; não há retorno ao tronco procedural. A redução de largura pode afetar monumentalidade e requer inspeção. Diagnóstico expõe as medidas. Conexões com Palancar ainda são somente planejadas: coordenadas globais nulas e nenhum portal; não anunciar travessia física. Sem alteração de Palancar.

## Fundação física oeste — v0.7 (blockout técnico)

HEAD consultado: 4013be443c39bc35c08e3452629b1aec46f96cb9. Palancar ativo define `SOUTH.end=36000`, `SOUTH.exitZ=35500` (atalho 14), e o caminho existente termina em `roadX(36000)`. Essas são medidas técnicas de produção, não distâncias canônicas. A passagem descrita em Eragon continua a referência; a localização global e a extensão das planícies entre as duas áreas não foram determinadas. Não fixar uma estrada direta nem transformar os limites de teste em divisas canônicas.

Implementada uma aproximação a oeste de Du Weldenvarden na mesma cena, x=-960 a -192, z=-192 a 192, 768 m de extensão, quatro células de 192 m, em metros locais. A borda usa as alturas exatas do terreno florestal e o caminho coincide na entrada. O mesmo interpolador triangular atende render e física; o mapa global existente recebe limites e linha do caminho estendidos. Destinos QA 41 e 42, rotulados blockout, preservam 21–23 e usam o menu Locais/O/touch. Usa apenas o material de chão já aprovado, sem novos assets nem vegetação final. Nenhuma nova cidade ou NPC.

Próxima dependência: estabelecer frame global, levantamento do terreno e rio na saída de Palancar, trecho intermediário norte/east incluindo bifurcação canônica e transformação de fronteiras. Implementar streaming e transferência do estado do mesmo ator/companheira sem recarregar a página, com física/áudio/mapa e paridade de modos. Até validar essa cadeia, Palancar continua isolado e os atalhos regionais são prévias, não viagem narrativa. Quatro células do trecho técnico ainda são carregadas juntas com a floresta; não confundir divisão de geometria com streaming por distância. QA visual e de desempenho pendentes.

## Fundação das planícies — v0.18 Palancar (blockout técnico)

Fonte textual conferida no PDF de Eragon, capítulo Thunder Roar and Lightning Crackle: descida íngreme da montanha, trilha por vezes descontínua e pedras soltas; na base o Anora vira à esquerda e corre ao norte. Planícies secas, muito planas, expostas ao vento, com vegetação rasteira resistente. Bifurcação em três: norte para Ceunon, leste direto para Yazuac, sul sem destino especificado. Não há água entre Anora e Yazuac. Este trecho ocorre durante a viagem de Eragon e Brom após a saída do vale; a topografia é reutilizada no recorte inicial do jogo, sem importar acontecimentos ou NPCs posteriores.

A extensão técnica de 1200 m em Z (36000–37200), no frame existente de Palancar, reaproveita colunas exatas do terreno anterior e seus materiais. Três células de 400 m seguem o streaming existente. Um único interpolador triangular fornece altura de render e física. Caminho existente continua até reserva da bifurcação; destinos 43/44 são QA. Canal temporário continua a malha e o shader existentes do Anora; a curva canônica para o norte e os três braços da estrada não foram construídos, pois exigem levantamento geográfico e aprovação visual. Não constitui rota direta a Du Weldenvarden. Nenhuma nova flora ou asset baixado. Coordenadas globais da floresta permanecem indefinidas. Registro do mapa e perfil acústico local usam os sistemas existentes. QA de navegador da aproximação oeste anterior confirmou entrada e saltos, mas caminhada expirou; não declarar teste de travessia aprovado. Próxima dependência: resolver curva do rio e traçar corredor global, com streaming interregional.

## Fundação do corredor global — QA de geometria, não viagem ativa

Revisão anterior: teste 47009506487 aprovado (junção física da malha = 0, três células carregadas e descartadas). Fonte literária relida: Eragon, Thunder Roar and Lightning Crackle, Thieves in the Castle e a conversa posterior com Arya: dezenas de léguas entre Spine e Du Weldenvarden; floresta a leste, aproximadamente na latitude de Carvahall. Não há distância numérica exata para nossa rota. Ceunon é ramo norte, não passagem obrigatória à floresta.

Criados `src/core/region-frame.mjs` e `src/regions/east/east-link.mjs`: transformações translacionais de metros para altura, colisores, destinos e feições; corredor parametrizado que parte da borda leste das planícies e termina na borda oeste da aproximação da floresta, usa todos os nós originais de ambas as bordas, interpola a mesma triangulação usada pela malha e oferece carregamento/descarte de células de aproximadamente 2 km por proximidade. Para QA exclusivamente, origem da floresta [96000,0,0] e comprimento X de 91440 m; não aprovar como distância canônica nem fixar em produção. Nenhuma alteração visual final, nenhum novo asset, nenhuma montagem em runtime nesta etapa. O fluxo que vai da bifurcação à borda leste, inclusive a relação estrada/Anora, continua pendente; não existe estrada contínua confirmada. A próxima etapa é montagem opt-in no runtime único, com atualização segura de colisores, ambiente, NPCs e companheira sem recarregar, e validação de caminhada e voo. Teste de geometria e streaming: qa-east-link.yml.

## Montagem interregional explícita — piloto QA

HEAD inicial 125ba061ba3d9d382b8a96b09c2279293c8f1690. Geometria anterior aprovada no teste 47011935543 (junções de malha sem desnível, três células residentes no teste). Módulo `east-link-scene.mjs` compõe Palancar, o corredor e Du Weldenvarden no contrato de cena existente, sem segundo ator ou renderer. Acesso somente `?publicPreview=1&eastLinkQA=1`, sem lobby/online, sem modos especiais de dragão/interior. A floresta é solicitada a 4500 m da borda, com seus colisores, destinos e feições traduzidos para o frame mundial. O runtime mantém o array de colisores compartilhado, bloqueia terreno indisponível e atualiza a lista de destinos/mapa quando a floresta termina de carregar. Atalhos 45/46/47 no corredor; 51–55 da floresta na cena conjunta (21 é usado por Therinsford). Mantém o relógio, inventário, atores e NPCs na mesma sessão. Os perfis acústicos são selecionados pela posição; iluminação global de Palancar permanece temporariamente. Palancar e floresta são retidos após carregar nesta primeira QA (ocultação por distância, não descarte integral de região); as células intermediárias descarregam por distância. Não é arte final, nem viagem de produção, nem voo montado ou multiplayer validado. Contrato automatizado aprovado na execução 47014148198 com simulação dos factories e samplers reais; teste Chromium com caminhada nos últimos 12 m e verificação de runtime único ainda pendente nesta sessão. Nenhum asset novo. Publicação pendente.

## Borda florestal e transição atmosférica — v0.7.1 QA

Execução 47014148198 confirmou em Chromium a caminhada de x=95028 a x=95040.113, passando do corredor à aproximação da floresta sem recarga e com o mesmo runtime. Não valida o trajeto completo, montaria ou mobile. Nova revisão reutiliza os modelos/atlas de folhagem/cascas já aprovados, com instâncias determinísticas progressivamente mais densas e altas nos 768 m da aproximação, preservando trilha, destinos e terreno. Não cria novos assets; composição em prévia, sem aprovação visual final. As árvores menores da borda não possuem ainda rede radicular específica. O runtime compartilhado interpola os perfis existentes de luz/névoa/exposição pelo deslocamento e suavização temporal, preservando sky, relógio e o ciclo dia/noite; HDR, partículas, pós-processamento e mistura de solo no limite entre corredor e aproximação ainda precisam revisão. Nova execução 47015654280 testa densidade, colisão, continuidade de caminho e reversibilidade da interpolação; navegador/visual/publicação ainda não confirmados.

## Cobertura seca das planícies — QA

HEAD inicial 61a8a8267d3524f75f20bcde9fc1ffee301c3f4b. Execução 47015654280: contrato aprovado (143 árvores de borda, células 8/25/53/57, trilha livre, atmosfera reversível); Chromium expirou antes de habilitar botão Start. Causa não determinada. QA de navegador anterior 47014148198 permanece evidência de travessia apenas da revisão anterior. Novo teste imprime status, mensagem, erro e boot journal quando a inicialização falha.

Reutilizados `meadow-grass-patch` e `meadow-ground` já aprovados de Palancar, com factory de instâncias compartilhando as malhas/texturas/LODs carregadas. Corredor usa o material de campo seco existente, não uma textura nova; se indisponível, diagnóstico registra fallback de estrada e falta de gramíneas. `plains-cover.mjs` fornece amostragem determinística, manchas, variação de escala e exclusão do caminho/canal existente; `nearby-ground-cover.mjs` limita residência a células de 32 m num raio 65 m (descarte após 81 m), 1–2 novas células por intervalo, sem duplicar geometria ou textura e com mesmas posições por perfil. Não altera altura, colisões ou geografia, nem cria estrada canônica. Apenas no piloto explícito eastLinkQA. Preservadas alterações paralelas de mobile/Therinsford (conflito de SHA conciliado antes de atualizar pins). Sem novos downloads ou design final. Pedras, vegetação rasteira diversa, mistura real de solo na borda e validação visual continuam pendentes. Execução 47033116347: regressão de distribuição/residência, contrato e tentativa de navegador; resultado pendente nesta sessão. Não liberar produção.

## Pedras e transição de solo — v0.7.2 QA

HEAD inicial b3a9babbc5698522048467ac2b989f4a9d82a983. Contrato da cobertura anterior aprovado em 47033116347: 2035 instâncias, 22 células, 44 criadas e 44 descartadas. Browser ainda na fila, causa da falha de boot anterior não determinada. Nenhuma alteração de startup feita sem evidência.

Reutilizados os templates normalizados de Rock Moss Set 01 já carregados pelo proprietário Poly Haven de Palancar. Pedras pequenas de 9–23 cm de dimensão nominal antes do enterramento parcial, distribuídas deterministicamente, sem alterar colisões, com exclusão da estrada/Anora e inclinações locais. As células usam o sistema compartilhado de residência 32 m, 65 m/81 m; um lote novo por intervalo, sem duplicar geometria/material. Se o asset não estiver disponível, diagnóstico explícito e nenhuma pedra substituta. No corredor de QA, a textura de albedo de campo seco já carregada é emprestada ao shader da floresta, com coordenadas globais e mistura gradual ao longo dos 768 m da aproximação; normals/roughness do chão florestal preservados, portanto não é uma mistura PBR integral. Não altera a prévia isolada nem descarta a textura emprestada. Sem novos downloads, final visual não aprovado. Testes da revisão 47034104651 na fila; publicação, compilação de shader em navegador, inspeção e mobile pendentes. Nenhuma nova área, estrada ou alteração de lore.
