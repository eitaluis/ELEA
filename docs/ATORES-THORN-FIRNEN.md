# Thorn e Fírnen — seleção e preparação local

Decisão explícita do usuário (03/12/2026): Thorn usa o Red Dragon T01 anterior, não o GLB estático T03; Fírnen usa Black Dragon F02 de 3DHaupt, não a variante STL. Aprovação de modelo-base, não de acabamento visual ou publicação. H12 de Saphira e Eragon permanecem intactos. Não carregar estes atores no mundo narrativo até definir período e região.

## Proveniência e auditoria dos arquivos fornecidos

| | Thorn T01 | Fírnen F02 |
|---|---|---|
| Origem | https://sketchfab.com/3d-models/red-dragon-77e89ab9b88a444cb51339c2ed3959a3 | https://sketchfab.com/3d-models/black-dragon-with-idle-animation-fb0053a2e59b43868e934c239bf4eb36 |
| Autor | Sharksly, atribuição secundária ainda não confirmada na fonte original | 3DHaupt |
| Licença | não confirmada | autor declara uso não comercial/educacional; atribuição CC BY-NC 4.0 indicada por fonte secundária; conferir termos exatos da versão |
| Arquivo fornecido | red-dragon.zip / source/RedDragon.fbx | black-dragon-with-idle-animation.zip / source/ef2da8ba53194e35a4be77969cff3949.fbx.fbx |
| Triângulos do ator | 59.692 (corpo 46.388, olhos 1.056, dentes 12.248) | 37.986, excluindo piso demonstrativo de 12 triângulos |
| Nós FBX LimbNode | 265 (inclui terminais e auxiliares) | 231 (inclui terminais e auxiliares) |
| Movimento | dez stacks com 1 keyframe por curva, nenhuma sequência animada | Scene: 22,458 s, 1.503 curvas, 1.011 variáveis, até 530 keys |
| Texturas | 5 mapas 4096² | 2 mapas do ator 4096², 3 mapas do piso não necessários |

Fonte complementar do próprio criador: https://3dhaupt.com/black-dragon-rigged-and-game-ready-download/ anuncia walk, run, idle, jump, open wings, fly. Esses clips adicionais não estão validados no arquivo fornecido. Não assumir que licença de uma loja alternativa cobre esta cópia. Nenhum FBX ou textura enviado ao Git público.

## Candidatos de âncoras (nomes verificados no FBX; sem teste de pose)

| Função | Thorn | Fírnen |
|---|---|---|
| Tronco/montaria | chest | breast |
| Cabeça | head | head |
| Mandíbula | jaw | confirmar |
| Asas | upperWing.L / upperWing.R | w_C_L / w_C_R |
| Pelve | pelvis | pelvic_2 |
| Cauda | tail1 | tail_1 |

Não inferir offsets de montaria, proporções em metros, eixos de rotação ou boca de fogo a partir do nome do osso. Validar deformação/contato e rest matrices após importação.

## Regra obrigatória de animação compartilhada — decisão do usuário (03/12/2026)

Thorn e Fírnen devem reproduzir as mesmas animações, coreografias, transições e interações com o cavaleiro desenvolvidas e aprovadas para Saphira, incluindo a fonte Zubeia quando validada. A referência é a revisão aprovada vigente de Saphira, não uma cópia congelada de uma prévia. A decisão substitui a proposta de usar os clips próprios de Fírnen como biblioteca principal. Não criar repertório independente nem trocar o movimento por outro apenas porque acompanha o FBX. Os rigs e anatomias dos três dragões permanecem independentes; aplicar retarget compensando bind/rest pose, eixos locais, hierarquia, comprimento de membros, contato com solo e membranas, mantendo cadência, intenção, fases e sincronização dos clips aprovados. Reutilizar fonte de movimento autorizada e não redistribuir H12 ou derivados restritos.

- Dragão: mesma biblioteca semântica de repouso, locomoção, decolagem, batimento, planagem, curvas, pouso, ataques, fogo e demais ações à medida que forem aprovadas para Saphira. Zubeia é fonte indicada pelo usuário; conteúdo efetivo, licença e retarget ainda precisam de verificação. Os oito clips AFK V3 de QA descritos em docs/SAPHIRA-FLIGHT-RETARGET-QA.md não são uma revisão promovida; não marcar como finais.
- Pares: Eragon–Saphira, Murtagh–Thorn, Arya–Fírnen. Mesma coreografia e estados de montaria, assistência do dragão abaixando/inclinando, subida física do cavaleiro, assentamento, retorno do dragão à postura normal, postura montada, voo e desmontagem com novo abaixamento e descida; mesma animação humanoide aprovada, retargetada para cada rig. Demais interações aprovadas posteriormente para o par de referência seguem o mesmo contrato. Não presumir que todas já existem em produção.
- Reutilizar src/core/mount-sequence.js e a lógica global de interações; src/player/saphira-native.js e seus módulos de assistência são a implementação de referência, não copiar o ator H12. Perfis específicos de cada par declaram âncoras de assento, mãos, pés, aproximação, saída, IK, escala, envelope e colisão. Mesmo comportamento desktop/mobile; nenhuma nova tecla ou sistema local.
- Referência de montaria: docs/SAPHIRA-MONTARIA-SELA-CANDIDATOS.md. A assistência H12 e o candidato de subida Quaternius não equivalem a montaria completa validada. Não liberar ação se clipe, contato, âncora, espaço ou autorização estiverem ausentes.
- Gate de entrega: registrar fonte/revisão de cada clip e par, verificar cobertura e sincronismo equivalentes, ciclos, deformação, apoio das patas, mãos/pés/assento, ausência de clipping e transições no QA real. Propagar novas aprovações da Saphira aos outros dois, sem alterar a identidade visual nem promover automaticamente candidatos experimentais. Licenças e direitos de distribuição continuam obrigatórios.

## Implementação e QA

- [x] seleção pelo usuário e prévias técnicas anteriores
- [x] leitura binária de geometria, hierarquia, texturas e keyframes dos dois FBXs
- [x] preparação local de auditoria e script Blender para exportação de inspeção, sem execução Blender nesta sessão
- [ ] licença e autorização de distribuição verificadas; não publicar binários enquanto pendentes
- [ ] conversão local GLB, materiais PBR, descarte do piso de Fírnen, revisão de pesos (máximo quatro influências), eixos e escala
- [ ] verde-esmeralda de Fírnen e vermelho-rubi de Thorn, revisão visual real
- [ ] retarget da mesma biblioteca aprovada de Saphira, incluindo Zubeia após validação de fonte/licença; preservar rigs e anatomias independentes
- [ ] adaptar runtime global sem copiar H12; mesma sequência e clips de montaria para os três pares, âncoras/IK calibradas por par, fogo, movimento e descarte
- [ ] QA visual de todos os movimentos e montaria em desktop/mobile; confirmar escopo multiplayer e paridade de publicação antes da entrega

Nenhuma modificação de runtime, manifesto de assets ativos, cache, integração ou publicação visual nesta etapa. Não atribuir medidas canônicas ao rig. Brisingr/Inheritance não disponíveis na sessão anterior; não antecipar Fírnen na cronologia de Eragon/Eldest.


## Auditoria de deformação V2 — 03/12/2026

Os FBXs originais fornecidos foram reabertos localmente. Um script de auditoria binária verificou conexões OO entre LimbNode e Cluster, unicidade dos nomes dos candidatos, correspondência de quantidade de índices/pesos e ancestralidade das cadeias. Testes passaram para ambos os originais. Não houve edição de binários.

- Thorn: 185 ossos com pesos positivos (dos 265 nós); 53 ossos em 17 grupos semânticos iniciais. As quatro patas distais e as duas mãos das asas não descendem diretamente das respectivas cadeias proximais. Seis ligações exigem avaliar IK e bake em espaço global, não copiar rotações locais. 71 entradas de peso fora do intervalo [0, 1 + 1e-5] (máx. 1,031142).
- Fírnen: 118 ossos com pesos positivos (dos 231 nós); 49 ossos em 22 grupos semânticos iniciais. Quatro patas distais não descendem das respectivas cadeias proximais. 24 entradas fora do mesmo intervalo (incluindo negativos). Candidato de mandíbula identificado por pesos e parentesco com o lábio inferior, ainda sem confirmação por pose.
- Cadeias são candidatas parciais, não perfis completos de retarget. Revisar pesos, deformação de membranas, bind/rest transforms, contato de patas e offsets do cavaleiro antes de animar. Normalização dos pesos não executada.
- Pacote local V2 de preparação contém script de auditoria e resultado JSON reproduzível; não incluir metadados detalhados, FBX, texturas ou derivados restritos no Git público. O código de conversão Blender continua sem execução.
- Zubeia e Saphira V3 foram localizados na Biblioteca, mas a materialização dos dois arquivos foi recusada. Não é possível afirmar que os clips de Zubeia estão disponíveis nem transferir os movimentos da Saphira V3 nesta sessão. A V3 é QA, não produção. Nenhum clip alternativo foi aplicado.
- Manter src/core/mount-sequence.js e a revisão vigente da assistência H12 como dependência compartilhada. Não antecipar alterações concorrentes de montaria. Nenhum código de runtime, binário, import, cache ou publicação visual alterado.


## Zubeia — auditoria das duas fontes reapresentadas (03/12/2026)

Os dois arquivos foram anexados diretamente pelo usuário e extraídos nesta sessão. ZIP Cycles SHA-256 34b338b45d9dfae5639b6880b58748e8ac43ebefa9a15424e3c42e8a98f78841; 7z V4 SHA-256 8391dab6ee944e33c81e2d0eb7c2e3a59825d783d881292a85c3ce2d3e189fda. Ambos contêm .blend 3.6, dez texturas, cena 0–200 a 24 fps, rig de 1.311 ossos (372 nomes DEF-, 264 ORG-, 233 MCH-) e 145 drivers no objeto rig. Não confundir contagem de prefixos com número efetivo de ossos com pesos. Os hashes dos nomes dos ossos e dos pares centrais frame/valor por canal das Actions coincidem; não foi comparada a avaliação completa de constraints, drivers ou handles de interpolação.

| Action | Curvas | Variáveis | Frames |
|---|---:|---:|---|
| brow_angry | 770 | 99 | 0–10 |
| brow_happy | 162 | 54 | 0–10 |
| brow_sad | 334 | 93 | 0–10 |
| brow_surprise | 162 | 54 | 0–10 |
| cheekpuff | 88 | 30 | 0–10 |
| cover | 4479 | 0 | 100 |

Nenhuma Action ativa ou trilha NLA no rig, nenhum marcador da cena. Os arquivos não contêm Actions identificadas de caminhada, voo, decolagem, pouso, montaria ou combate. Cinco expressões faciais variáveis e uma pose estática não equivalem a biblioteca corporal. A regra do usuário permanece: compartilhar movimentos efetivamente desenvolvidos/aprovados para Saphira, inclusive os criados com referência em Zubeia; não atribuir a estes .blend clipes inexistentes. Retarget a partir de poses avaliadas/baked, nunca copiar controles ORG/MCH/IK brutos. Licença de Zubeia não fornecida nos arquivos; confirmar autoria e permissão de uso/derivação antes de distribuir. Nenhum original, textura, rig ou curvas publicado. Auditoria por leitura SDNA/FCurve, sem execução de scripts/drivers e sem Blender instalado. Script local e relatório reproduzidos com resultados idênticos. Sem retarget ou QA visual.

A revisão 7cd9ddc registra V17 como candidata local de QA de Saphira, não substituição da H12 privada. Não fixar nova referência de animação antes da aprovação correspondente; acompanhar também a sequência global de montaria em desenvolvimento. Nenhuma alteração do runtime ou publicação de assets nesta etapa.


## Conversão GLB local de inspeção — 03/12/2026

Os modelos-base aprovados T01 e F02 foram convertidos localmente sem Blender, usando matrizes de bind e clusters dos FBXs fornecidos, sem publicar os binários. A escala de origem foi convertida cm→m e não é escala canônica nem calibrada para gameplay. Thorn aponta -Z e Fírnen +Z. Cada ator preserva a malha original, UVs e normais; Fírnen exclui o piso de demonstração. Deduplicação de atributos preserva costuras. Os materiais de inspeção contêm apenas albedo JPEG 2K, original em Thorn e máscara cromática verde preliminar em Fírnen. Não representam PBR final.

| | Thorn | Fírnen |
|---|---:|---:|
| Triângulos | 59.692 | 37.986 |
| Vértices de renderização | 34.525 | 22.214 |
| Juntas de skin exportadas | 196 | 167 |
| Bytes GLB | 4.197.140 | 3.832.036 |
| SHA-256 | 5789c2ce959585066d6dfdb95fb8754296619c494243cb93f120c385cf11936d | 85fd58beb319f5d551362f2ed056d3e6c87f25236ecdb9e6094401da31a8ecaa |
| Animações exportadas | 0 | 0 |

Validação dos arquivos serializados: cabeçalho e tamanhos GLB, limites e índices de acessores, imagem decodificável, hierarquia acíclica, juntas e pesos válidos, máximo quatro influências e erro de soma <= 1,2e-7. Skinning CPU em bind com erro máximo de posição 3,82e-5 m (T01) e 6,63e-6 m (F02), na escala de origem. Parser independente trimesh leu as contagens exatas de faces. Pruning de quatro influências afetou 4.131 vértices do corpo de T01 e 2.072 de F02; maior fração descartada em um vértice 35,3% e 27,9%, respectivamente. Portanto, erro baixo em bind NÃO comprova deformação em movimento; revisar asas, rosto e patas em retarget e recuperar influências quando necessário. As juntas exportadas são clusters, não a totalidade dos controles do FBX.

Prévia CPU de duas vistas por modelo inspecionada, sem WebGL, PBR completo ou comparação dimensional entre atores. O pacote local ELEA-Thorn-Firnen-GLB-inspecao.zip contém os dois GLBs, scripts, relatórios e prévia; não inserir originais ou derivados no Git público. Os FBXs originais devem ser mantidos para retarget e recuperação de pesos. F02 não usa seu clip próprio como substituto da biblioteca de Saphira. Não foi feita transferência de animações, montaria, integração de runtime, teste de navegador ou publicação. Licenças continuam pendentes. Próximo gate: validar acabamento verde, normal maps/PBR, calibração de eixos e escala, retarget das fontes autorizadas efetivamente aprovadas na Saphira e QA de deformação/montaria. Não alterar H12 ou candidata V17 nem duplicar controlador.
