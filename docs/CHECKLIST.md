# Checklist geral — ELEA

Este checklist acompanha o avanço entre conversas. Um item só é marcado como concluído depois de implementado e verificado; pesquisa, aprovação e QA visual são estados diferentes.

## Fase A — Arquitetura global
- [x] Criar o repositório central ELEA.
- [x] Definir ELEA como hub de mundo, não como pasta de uma única cena monolítica.
- [x] Definir repositórios independentes por cidade e por região extensa.
- [x] Definir carregamento sob demanda e descarte de cenas.
- [x] Definir contrato comum para módulos de localidade.
- [x] Definir pipeline de pesquisa, proveniência e aprovação de assets.
- [x] Criar AGENTS.md e SKILL.md para orientar todas as conversas futuras.
- [ ] Implementar runtime global fino.
- [ ] Implementar carregador de cenas e ciclo de vida.
- [ ] Implementar manifesto e validação de versões dos módulos.
- [ ] Implementar gestão de memória, LOD e pré-carregamento de vizinhos.

## Fase B — Primeira área: Carvahall e Palancar
- [x] Localizar e auditar o repositório existente CARVAHALL.
- [x] Confirmar que CARVAHALL já possui módulos separados para terreno, rio/cataratas, vegetação, arquitetura, pontos/minimapa e personagem.
- [x] Localizar o personagem Eragon Ara 3D já utilizado.
- [x] Localizar o módulo atual de Saphira e registrar sua preservação como baseline.
- [ ] Auditar visualmente a build atual de Carvahall em desktop e mobile.
- [ ] Conferir os limites geográficos do cenário e a escala do vale.
- [ ] Revisar o Anora, Cataratas de Igualda, encostas e transição de relevo.
- [ ] Separar o que pertence ao núcleo de Carvahall do que pertence à região de Palancar.
- [ ] Criar o adapter `elea/scene.js` no repositório CARVAHALL.
- [ ] Declarar spawn, limites, POIs, colisores, portais e transformação global.
- [ ] Validar carregamento e descarte de CARVAHALL a partir do hub ELEA.

## Fase C — Primeira expansão da Espinha
- [ ] Pesquisar o percurso e os biomas da Espinha a partir de *Eragon* e materiais oficiais.
- [ ] Definir limite entre Palancar/Carvahall e a região selvagem.
- [ ] Criar ficha de terreno, rocha, solo, árvores, sub-bosque, trilhas, água e clima.
- [ ] Pesquisar e apresentar assets reais de cada grupo antes de integrar.
- [ ] Definir se o primeiro trecho ficará no repositório CARVAHALL ou em um módulo regional próprio.
- [ ] Construir a transição caminhável sem emenda visível.
- [ ] Implementar colisões, navegação e POIs do trecho inicial.
- [ ] Testar travessia nos dois sentidos em desktop e mobile.

## Fase D — Eragon e Saphira compartilhados
- [x] Localizar a versão atual do Eragon usada em CARVAHALL.
- [x] Localizar o controlador de movimento e estudo de animações de Carter no CASABROOKLIN.
- [ ] Comparar escala, rig, ossos e animações Ara dos dois personagens.
- [ ] Adaptar a velocidade, aceleração, orientação, câmera e input do Carter para Eragon.
- [ ] Reaproveitar/retargetar clipes de Carter somente após compatibilidade técnica comprovada.
- [ ] Manter a aparência e o modelo atual de Eragon.
- [ ] Preservar Saphira e sua integração atual sem substituição visual.
- [ ] Validar montar/desmontar, sela, escala adulta, câmera e controles.
- [ ] Verificar que desktop e mobile usam o mesmo personagem, criatura e física.

## Fase E — Mapa e viagem
- [ ] Implementar minimapa local padronizado.
- [ ] Implementar Atlas Global com camadas de regiões, cidades, rotas e relevos.
- [ ] Implementar lista de destinos centrais.
- [ ] Marcar separadamente destino planejado, cena existente, cena integrada e cena validada.
- [ ] Habilitar viagem rápida somente para destinos integrados e com spawn testado.
- [ ] Preservar M/N para pontos locais durante a primeira migração.
- [ ] Usar O para abrir o Atlas Global; Tab para o minimapa local.
- [ ] Criar controles equivalentes no mobile.
- [ ] Validar coordenadas, distância, destino e chegada sem atravessar objetos/terreno.

## Fase F — Expansão por localidades
- [ ] Criar contrato e checklist para cada novo repositório.
- [ ] Construir cada cidade/localidade em conversa própria, asset por asset.
- [ ] Integrar cenas ao grafo geográfico global.
- [ ] Verificar continuidade de estradas, rios, relevo e distâncias.
- [ ] Atualizar o Atlas e a lista de destinos sem carregar todas as cenas simultaneamente.

## Fase G — QA geral
- [ ] Verificar que não há dependências circulares ou duplicação do runtime.
- [ ] Testar transições entre localidades.
- [ ] Medir draw calls, triângulos, memória, carregamento e FPS.
- [ ] Testar desktop, mobile e mudanças de orientação.
- [ ] Confirmar que assets não aprovados não foram integrados.
- [ ] Confirmar proveniência, licença e créditos de cada asset.
- [ ] Atualizar documentação e releases.
