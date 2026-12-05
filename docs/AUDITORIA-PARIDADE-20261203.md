# Auditoria de paridade — 03/12/2026

Base inspecionada: 22b3fe5e6e8a4b5de3ccdd70b656006a8ef35154. Uma única main e runtime. Pages aberto sem convite; Render privado solo/online com H12 protegida. Eragon usa o GLB global; remoto clona o mesmo visual, preservando visibilidade dos componentes. A versão ativa de Saphira é a H12 autorizada, não as candidatas V17/V18 em QA. Nenhuma promoção visual ou alteração de licença.

## Corrigido nesta etapa
- Chamado da Saphira por Eragon online usa CompanionRecall existente, a mesma configuração H12, colisão e terreno; ocupação inclui cavaleiros remotos. Teclado/toque. A animação idle/fly segue junto com o estado de posição do dragão, servidor aceita apenas valores conhecidos; compatibilidade com clientes anteriores preservada. Remoto usa o mesmo factory. Não sincroniza combate, montaria ou animações experimentais.
- Revisões rápidas: aguardar janela de 60 s antes do hook e verificar HEAD. Pages e Render ainda têm deploys independentes; paridade é confirmada pelo SHA e não inferida de um push. O Render estava live em 08bf893 durante a auditoria, após correção de senha; Pages tinha publicação 4bff88b observada, commits posteriores em fila/cancelados. Snapshot, não estado permanente.

## Lacunas restantes
| Recurso | Lacuna | Próximo requisito |
|---|---|---|
| H12 aberta | restrição de distribuição; proxy rotulado | confirmar licença/asset equivalente autorizado, sem expor bytes privados |
| Arya/Murtagh, Fírnen/Thorn | proxies técnicos | arte/rig e aprovação; não substituir por Eragon/Saphira |
| Voo livre/montaria | QA/experimental | aprovar animações, contato e colisão; protocolo compartilhado |
| Inventário e combate | solo funcional de teste | autoridade de servidor, equipamento/vida/dano e poses replicados |
| NPCs/fauna | mundo compartilhado, simulação parcial online | estado autoritativo por região, vida/rotinas e persistência |
| Du Weldenvarden e corredor | prévia solo; sala suporta Palancar | protocolo regional, coordenadas/transferência, isolamento por região |
| Clima e efeitos QA | opções experimentais | validar e promover configuração comum; não forçar preview |
| UI, materiais, terreno | runtime comum | validar visual nos três acessos, dispositivo físico, cache |
| Mobile | estabilidade/streaming não concluídos | QA Safari real, memória e frame pacing |

Não remover as travas de segurança online para fingir paridade. Nenhum asset novo, nenhum segredo acessado. Verificar CI e inspeção visual antes de entrega universal.

## Etapa regional — 03/12/2026
- Render anuncia regiões multiplayer suportadas em /health; sessão aceita Palancar (padrão retrocompatível) ou Du Weldenvarden. Estado, peers e portas isolados por região; convite e identidade permanecem exclusivos globalmente. Encontros Palancar não são carregados ou simulados no leste. A URL privada `?region=du-weldenvarden-west` permite selecionar sessão online com o mesmo lobby. Trocar região em sessão ativa continua bloqueado até implementação segura de transferência; entrar diretamente na região não é travessia contínua. Não altera assets, H12, aprovação de corredor ou limites de terreno.
- A conexão privada admite até 65 s por tentativa de health para acomodar cold start gratuito, com mensagem de reativação na segunda tentativa. Sem novos probes no solo aberto. Teste de contrato do health inclui versão e regiões, sem credenciais.
- QA de navegador autorizado em dois clientes ainda pendente; não declarar suporte visual validado.

## Paridade da floresta — v0.7.3 QA

HEAD inicial 285efccfcb2482697dc267e434577dbfcf05a526. Isolado e conectado já usam o mesmo factory de árvores; o frame global apenas translada a região. Divergências confirmadas de solo da aproximação, cobertura vegetal e iluminação/HDR; não atribuir diferença de escala ao modo sem medir. Nova revisão centraliza origem técnica da floresta e fonte aprovada Meadow Ground; entrada isolada solicita somente albedo da mesma fonte/resolução quando não emprestado de Palancar, com descarte próprio e diagnóstico de disponibilidade. Hash determinístico das posições/índices das geometrias e matrizes locais das instâncias near/far, não só contagem. QA Chromium compara destinos 23/53, mesmas condições de hora/clima/viewport/perfil, geometria e material declarado, e salva captura isolada adicional (não exige pixels iguais). Menu Locais do Pages solo oferece acesso explícito ao corredor QA, com recarga inicial informada; preserva trava online e privado. Testes 47049948317 pendentes. Não corrigimos ainda espessura dos troncos, cobertura de gramíneas/pedras da aproximação em todos os modos ou perfil HDR/cinemático, e não liberamos travessia no Render privado/online. Sem novos assets ou aprovação visual.

## Paridade da cobertura da aproximação — v0.7.4 QA

HEAD inicial 4f984bf854c3b3414f809a53a2c442d7e5b9a6bf. Contrato anterior 47049948317 aprovado; browser ainda na fila. `approach-cover.mjs` passa a ser a única definição de posições de gramíneas/pedras na aproximação (480 m de redução gradual, trilha/colisores preservados, semente no atlas e posições locais). O corredor não cria mais cobertura dentro da floresta. `landscape-cover-assets.mjs` reutiliza as factories de instâncias/LOD e normalização de pedras; a floresta empresta as gramíneas aprovadas já carregadas se disponíveis, ou carrega somente os mesmos LODs e paleta aprovada no acesso isolado. Pedras da aproximação vêm do GLB Rock Moss Set 01 já vendorizado na floresta, nos dois modos; o corredor continua usando os assets de Palancar. Sem novos modelos/texturas; alteração técnica de propriedade e composição QA, sem aprovação visual final. Descarte de células antes de descarte das fontes. Cache/imports sincronizados. Teste novo compara assinatura determinística da composição e descarte de instâncias; Chromium compara destinos equivalentes 41/54 e 23/53, confirma gramíneas/pedras residentes e captura imagens. Execução 47051749584 na fila nesta sessão. HDR/cinemática/vento, proporção dos troncos, performance mobile e travessia privada/multiplayer ainda não validados/corrigidos. Sem expansão para Osilon nem promoção do corredor à produção.

## Continuidade interior — v0.7.6 QA

A extensão de 384 m em duas células reutiliza o factory, as malhas, os materiais e os LODs de Du Weldenvarden, com destinos 56/57 e bounds ampliados na prévia pública isolada e conectada. O solo privado e online mantêm os limites anteriores até validar autoridade de sessão e paridade; exceção técnica explícita, não versão de produção. Teste 47451038632 pendente. Ver docs/EXPANSAO-LESTE-DU-WELDENVARDEN.md.
