# Animações de combate — aprovação e tarefa de integração
Aprovação do usuário: 30/11/2026, ambas as bibliotecas Quaternius UAL 1 e 2. Sem nova aprovação de fonte necessária. Não alterar geometria/material dos cinco GLBs.
## Fontes
- https://quaternius.itch.io/universal-animation-library — Standard, 15 MB informado, CC0 na página do autor.
- https://quaternius.itch.io/universal-animation-library-2 — Standard, 17 MB informado, CC0 na página do autor.
- Arquivo independente de referência (não verificado nesta sessão): https://github.com/WaviestSun/atelier-packs — release characters-1 e packs-2; verificar licença e SHA-256 contra fonte antes de uso. Preferir download oficial.
## Tarefa executável em ambiente com rede e Blender
1. Baixar ZIPs oficiais Standard, preservar README/licença, SHA-256 e versão. Extrair GLBs sem root motion, listar nomes reais e durações dos clips; não assumir que todos os 250+ estão gratuitos.
2. Inspecionar assets/actors/eragon.glb, npc-worker-male.glb, npc-villager-female.glb, npc-healer-elder.glb e npc-young-villager.glb; registrar nomes dos ossos, hierarquia, rest pose, eixos, altura e transformações. Usar Blender para retargetar via mapa explícito por rig, corrigir rest pose, bake 30 fps, inspecionar pés, mãos, cotovelos e arma. Não substituir os GLBs originais.
3. Selecionar clipes reais para attack-unarmed, attack-armed, guard, dodge, hit e death. Se a edição Standard não tiver algum, marcar ausente; não inventar nome ou usar locomoção como golpe. Gerar bundle JSON por rig no formato {clips:[AnimationClip.toJSON(clip),...]}; nome semântico do clip; cada track nomeDoOsso.quaternion, times e values normalizados. Remover deslocamento do root (runtime controla colisão). Registrar clip original, licença, peso, origem e hash em manifesto. Não carregar pacotes inteiros no runtime.
4. Preencher src/core/combat-animation-catalog.js com URLs relativas ao próprio módulo (new URL(...,import.meta.url).href), um por rig: eragon, workerMale, adultFemale, elderFemale, youngFemale. Bump imports/caches em eragon.js, npc-runtime.js, main.js, boot.js, index.html. Validar todos os paths. Consultar ELEA_RUNTIME.combatAnimationDiagnostics.snapshot().
5. QA navegador: ataque de mãos vazias e arma, guarda, esquiva, hit interrupt, queda e pose final, retomar locomoção; verificar alinhamento de golpe com dano, mão/arma, colisão e desempenho mobile. Comparar screenshots antes/depois sem alterar cenário/câmera. Corrigir timing por clip, não marcar aprovado visualmente sem inspeção.
## Estado
Fonte aprovada, driver integrado no código, fonte binária indisponível, retarget e QA pendentes. O catálogo intencionalmente não contém links inexistentes. Saphira precisa de rig/animacões próprios.
