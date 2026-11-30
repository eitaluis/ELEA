# Estado inicial — ELEA / Carvahall vazio

## Escopo desta primeira base

Esta etapa cria somente o ponto de entrada do hub e confirma a separação entre runtime, atores compartilhados e ambiente local.

O espaço carvahall-empty contém um piso plano neutro de teste. Ele **não** é uma reconstrução do terreno, da vila nem do vale Palancar. Não há casas, árvores, floresta, estrada, rio, cataratas, montanhas, objetos, POIs ou colisões de cenário.

## Elementos presentes

- Eragon: modelo Ara 3D de 15 anos, versão low, carregado do repositório CARVAHALL; idle, walk, run e jump.
- Saphira: modelo Fire Dragon já utilizado em CARVAHALL, recolorido para azul-safira no runtime; escala adulta de referência com envergadura-alvo de 30,48 m; animação idle.
- Controle de Eragon: WASD/setas, Shift e Espaço no desktop; direcional, gesto de câmera, correr e pular em tela tátil.
- Engine: Three.js 0.160.0.

## Separação de responsabilidades

| Módulo | Responsabilidade |
|---|---|
| index.html | Entrada mínima |
| css/app.css | Interface e controles responsivos |
| src/main.js | Inicialização do mundo, luzes, câmera e render loop |
| src/core/input.js | Entrada desktop e mobile |
| src/player/eragon.js | Modelo, animações e movimento de Eragon |
| src/player/saphira.js | Modelo, recoloração, escala e idle de Saphira |
| src/scenes/carvahall/empty.js | Piso vazio provisório |

Personagens pertencem ao hub e permanecem únicos durante futuras trocas de cena. O módulo de Carvahall não cria uma segunda cópia de Eragon, Saphira, câmera ou controles.

## Assets e proveniência

Os dois GLBs continuam armazenados no repositório CARVAHALL e são requisitados por URL. Nenhum binário foi duplicado no ELEA.

- Eragon: assets/characters/generated/low/eragon.glb; o manifesto gerado em CARVAHALL registra Ara 3D Gen 0.20.0, dados de personagem CC0 MakeHuman e animações provenientes da CMU Graphics Lab Motion Capture Database.
- Saphira: assets/dragons/fire-dragon.glb; Fire Dragon de vinish.dev, documentado no CARVAHALL como CC BY 4.0, com recoloração azul-safira.

A origem e a licença estão registradas em data/assets.json. Qualquer asset futuro para o ambiente seguirá a pesquisa, comparação visual, verificação técnica e aprovação prévia definidas em SKILL.md.

## Ainda não implementado

- Adaptador definitivo para carregar a cena real do repositório CARVAHALL.
- Terreno canônico, floresta, vila, edifícios, Anora e cataratas de Igualda.
- Colisões de mundo, portas, interações, POIs e minimapa local.
- Montaria, sela e voo de Saphira no runtime central.
- Atlas global, portais, streaming entre regiões e viagem rápida.
- Teste visual e funcional confirmado em navegador desktop e celular.

## Critério de conclusão desta etapa

O commit cria os arquivos e o primeiro runtime. Isso não significa que houve validação visual em navegador. A etapa só deve ser marcada como testada depois de abrir o protótipo, confirmar os dois modelos, movimento, câmera e controles mobile, e registrar eventuais correções.
