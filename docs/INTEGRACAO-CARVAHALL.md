# Integração ELEA ↔ CARVAHALL

- Repositório da localidade: https://github.com/eitaluis/CARVAHALL
- Pin do runtime e modulepreload: 6c067fb3cac88ef594d490b70b30a3dbb6508696
- Cena: elea/scene.js; token de boot/main: palancar-v2-6c067fb-camera.
- CARVAHALL fornece ambiente, topografia, hidrologia, atores locais e perfil ambiental. ELEA mantém câmera, atores, controles, interações, colisão e processamento compartilhado HDR/PMREM.
- ENV V2: terreno regional contínuo, Anora e Igualda animados, materiais aprovados via API Poly Haven, florestas instanciadas.
- HDR real só é declarado carregado quando RGBELoader e PMREM completam; fallback procedural/solid color reportado no diagnóstico.
- Eragon, Saphira proxy, NPCs e câmera próxima preservados. Fauna ainda em pesquisa/validação; não foi alterada nesta rodada.
- QA visual desktop/mobile, pesos e performance pendentes; DNS externo indisponível durante a implementação.

- Revisão de malha: o leito e a água compartilham as linhas da malha; `heightAt` amostra a triangulação renderizada. Testes numéricos sem penetração nas amostras do rio regional; GPU/visual ainda pendentes.


## Water & Cinematic — 30/11/2026
- Pin do módulo: 5470b4f503b84ff88f0a05b6bf80fa79ac8eabc0. Boot/preload atualizados.
- Render global: EffectComposer/RenderPass, AO de contato aproximado por profundidade + grade, bloom desktop sutil, FXAA e OutputPass único. Resolução adaptativa, fallback direto se HDR target ou inicialização indisponíveis.
- Sombras acompanham o ator; câmera e corredor sul preservados. Ambiente procedural gera PMREM de fallback, não é HDR fotográfico.
- Diagnósticos: `window.ELEA_RUNTIME.renderDiagnostics.snapshot()` e `environmentDiagnostics.snapshot()`. CPU submit time não é GPU time. Testes WebGL/visual/medição GPU pendentes; DNS externo indisponível na sessão.


## Cinematic V2 — 01/12/2026
- Pin ativo: 40d1587c7fd31ee0d646427fc53646eb2ebb5fe7; boot/main: cinematic-slate-40d1587-camera-look2.
- A atualização de segurança anterior tornou o compositor opt-in. Substituído por alvo HDR linear e passagem única (grade, luz quente/sombra fria, AO de contato aproximado e difusão curta de highlights desktop), padrão em GPUs compatíveis; `?render=direct` mantém bypass explícito.
- Fallback direto com grade CSS apenas no canvas em caso de indisponibilidade de HDR/FBO; diagnóstico registra status, motivo e postRendered. Sem QA visual. Controle vertical recente, mobile e corredor Garrow preservados.


## Ambiente por assets — 01/12/2026
- Pin ativo: c43e11b0ecba83592964a737b5a5d21c46807d70; boot/main: palancar-assets-c43e11b. Preservados interiores, câmera, Zarroc e menu de testes existentes.
- Floresta determinística de 6.286 posições, células de 160m; composição Tevy com validação de dimensões e triângulos no carregamento. Status em environmentDiagnostics.
- Integração parcial: Terrain001, Mountainside e Foam001 requerem preparação offline. Binários externos e WebGL não validados nesta sessão. Terreno físico anterior permanece.


## Pacote Palancar validado — 01/12/2026
- Pin ativo: 2f47d0180c9517fef02d7acc53384ec9f8d57c81; token boot/main: palancar-prepared-2f47d01-fauna. Preserva integração de fauna/sobrevivência e movimentação atuais.
- 13 candidatos preparados no commit imutável e8ce041dca89748067d77d335e0c68c3292b2926; Terrain001 STL→heightmap uint16, Mountainside decimado, Foam001 e Tevy. 26 arquivos / 25.223.598 bytes.
- CI da localidade 46574578365: sucesso, hashes de 26 arquivos, 12.050 pontos protegidos, 416 pontos externos modificados e testes de layout. Não equivale a renderização WebGL validada.
- Os loaders usam o pacote fixo; aplicação de relevo exterior norte, modelos e máscara de espuma integrada. Queda livre definitiva, aparência e performance continuam sujeitas a QA visual.


## Igualda superior — 01/12/2026
- Pin 252f6e4c1f1ee44610fc18570d8817602f583fa0; boot/main igualda-upper-252f6e4. Preservada integração de interiores Garrow.
- Destinos técnicos 7 (crista) e 8 (clareira), 9 (voo guiado com proxy). Voo global apenas para teste de escala/continuidade; sem animação, controles livres, colisão aérea de props ou montagem final. Sem mudança de fauna, combate ou sobrevivência.
- Coordenadas locais são interpretação. A região ao norte não equivale à saída oeste para Teirm.


## Revisão do solo — 01/12/2026
- Pin 33f4b5ef5898565b54133febd3dafe7f66ee02c0; cache meadow-ground-33f4b5e. 4.973 posições determinísticas de manchas de capim, 80 células; máscaras orgânicas do solo, variação de tons e normais reforçadas. Sem novos assets nem alterações físicas. 24.865 verificações numéricas locais; shader GPU e FPS pendentes. Preservadas alterações concorrentes de interiores, voo e demais sistemas.


## Floresta da Espinha — reconstrução por biomas
- Pin 732761ab44d727be5f8e58066b665f6826e2c871; boot/main forest-biomes-732761a. Preservadas as revisões paralelas de interiores e áudio.
- Distribuição por zonas, 22.695 posições na topografia de fallback (5.477 jovens), exclusões e ancoragem aprovadas em 68.089 verificações numéricas. A contagem real depende do heightmap carregado.
- LOD distante gerado do GLB aprovado, 4 triângulos por árvore distante, horizonte de renderização até 1.800m quando suportado. Sem novos assets externos. Fallback de geometria a 620m documentado.
- QA de navegador verifica árvore adulta/jovem, contagem e paridade florestal e captura da cena. Não equivale a aprovação visual ou benchmark GPU física.

### NPC transport pilot (2026-12-01)
Pinned CARVAHALL c5c2fd38c667300796c981dfe71541d3c64f8b22 with real object registration and Garrow barn test stations, preserving concurrent forest and south blockout content; preload/cache coordinated. Candidate for gameplay review, not final visual QA.


## Material da Espinha — revisão PBR
- Pin 74c7dc91b83c44b0ced8114cada754d2ff12d47e; boot/main spine-pbr-74c7dc9. Corrigida sobreposição artificial no shader local: composição triplanar real, variação em duas escalas, normal/roughness rochosos e umidade localizada em Igualda. Nenhum novo asset ou mudança de topografia. 256 combinações de mapas verificadas em teste de injeção JS; QA WebGL e inspeção visual pendentes. Preservadas mudanças paralelas.


## Igualda — rocha real, não apenas shader
- Pin 88614477ccc8941f2756e6203de140dc050780f7; boot/main igualda-rock-shell-8861447-regional-hud. Mantidas revisões paralelas de HUD regional, áudio, lesões e conteúdo local de aves.
- Corrigido bake de GLBs quantizados; Granite Cliff Face e Mountainside registrados na frente da escarpa por altitude com verso embutido, UVs originais, separação amostrada do véu e lotes limitados. 17.784 verificações de projeção no terreno fallback; não equivalem a cobertura visual ou validação de todos os triângulos reais. Terreno e colisão existentes mantidos. QA de navegador verifica composição ativa, e não apenas carregamento do GLB.


## Espinha — relevo geográfico real
- Pin d71108ef486f3f8a6da0f1fd77c6a22b146e55ca; cache spine-real-dem-d71108e. Preservadas atualizações paralelas de fauna, combate, HUD e otimização mobile.
- Kartverket / Norwegian Mapping Authority (CC BY 4.0; recorte Romsdalen adaptado, rotacionado e reamostrado) e ambientCG Terrain002 (CC0). Pacote fixo e0ecf59c4d3f7e08de88c62faa6794391b38b124, 4 MiB. Créditos no template ambiental. Relevo domina ambas encostas e norte, sem revestimento modular quando ativo; material e vegetação aprovados reaproveitados.
- CI CARVAHALL 46595159201 aprovado com arquivos reais: 12.050 pontos protegidos, 2.394 pontos de relevo alterados, 1.197 por lado, 455 colunas norte/309 sul, desnível 805 m e seam verificado. Registro é interpretação de produção. Browser QA e qualidade artística pendentes.


## Igualda — revisão da água e captura real
- Pin 3e1f81e497e091d8173c3ed5f4d295a33894df06; boot/main igualda-flow-v7-3e1f81e. Preservadas as atualizações paralelas de Therinsford e combate/defesa de Saphira.
- Browser QA 46595440175 confirmou DTM real ativo, 20.450 árvores e mesmos assets em ambos os perfis; sem erros de shader. Falhou somente pelo requisito desatualizado de pós-processamento mobile. O modo direct-render-mobile-safe é uma escolha técnica válida; cinematográfico é opt-in.
- Água v7: vértices compartilhados nas junções, tesselação e advecção multiescala da espuma. CI 46677008472 aprovado: 34 vértices de junção coincidentes (102 componentes), 1.547 amostras do véu, folga mínima central de 2,30 m, 12.050 pontos de terreno protegidos. Novo QA exige revisão ativa, máscara Foam001 e destino inferior acessível. Capturas adicionais de câmera elevada em desktop; não é aprovação visual nem benchmark físico.


## Espinha — material e iluminação V8 (02/12/2026)
- Pin 4c1ac76bd9bf4283eda99b8529b171f986ee7f01; cache spine-exposure-v8-4c1ac76. Preservadas as revisões de forja, carregamento mobile, fauna, NPCs e demais sistemas.
- QA V7 46677285125 aprovado nos dois perfis: DTM, água, espuma, salto e população idêntica. Captura elevada inspecionada: repetição de textura fina e pouca variação geológica. V8 reutiliza mapas aprovados em três escalas, projeção intermediária rotacionada, normais finas atenuadas à distância, exposição aproximada por horizonte do relevo (50 m, atributo de 1 byte), perfil de luz recalibrado. Sem alterar terreno, água ou população. Teste de lógica/injeção: 20.769 asserções locais, não compilação GPU. QA visual e desempenho pendentes.

Baldor technical bellows station: pin e4d5a0f3904fee2fe1ec311aaba511bd8cd69a10; preload and cache coordinated; no new art, visual QA pending.


## Igualda — comparação técnica V9 (02/12/2026)
- QA V8 46882226800 passou em desktop/mobile com 20.450 árvores e 2.108/11.011 amostras de exposição sombreadas. Capturas V7/V8 inspecionadas: rocha mais legível, porém escarpa central ainda regular e estreita. Hipótese: transição de proteção do canal com larguras fixas mantém morfologia analítica junto à água.
- Respeitando decisão de monorepositório: nenhum commit em CARVAHALL. Workflow de comparação dentro do ELEA monta cópia temporária da produção ativa 47ac92d1149f845e95a5c784af3f980770419c52 em src/regions/palancar/elea, com os dois rasters aprovados (hashes validados, 4 MiB, Kartverket CC BY 4.0 / ambientCG CC0); baseline e variante de ombros baseada no gradiente do DTM usam o mesmo runtime, materiais, água e iluminação. Não publica os binários, não troca o pin de produção, não copia ativos restritos. A cópia temporária é só QA, não conclusão da migração.
- Variante técnica não final: faixa z -870..-605, distância ao canal protegida até w+18, mistura graduada conforme inclinação real, proteção da estrada. Testes numéricos com amostras sintéticas e regressão com DTM real, screenshots desktop/mobile. Não considerar solução visual até comparar os renders. Não há novos assets externos nem alteração do mundo público.
