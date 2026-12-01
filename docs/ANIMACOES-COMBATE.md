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

## Atualização — arquivos recebidos do usuário
Ambos ZIPs Standard recebidos e lidos em sandbox. License.txt confirma CC0 1.0 Universal. Cada GLB sem root motion contém 65 joints e 43 entradas de animação. Extraídos 12 clipes UAL1 e 9 UAL2 (inclui A_TPose nos dois); 4095 canais comparados, samples idênticos aos originais. Pacote local ELEA-Quaternius-clipes-selecionados.zip, 1500909 bytes, contém os dois GLBs de fonte e licenças. Não está no repositório nem no runtime; manifesto contém hashes e nomes. Nenhum binário Ara foi acessível pelo conector (fetch_file base64 vazio / fetch_blob falhou), e rede raw.githubusercontent.com falhou por DNS. Retarget não executado. O próximo insumo necessário são os cinco GLBs atuais de assets/actors, não outra cópia dos ZIPs Quaternius.

### Seleção e incompatibilidades de timing
- Punch_Jab 0.867 s; Punch_Cross 1 s; Sword_Attack 1.533 s; Sword_Regular_A 0.433 s; Hit_Chest 0.333 s; Death01 2.4 s.
- Sword_Block 1.233 s é um bloqueio armado pontual, não uma guarda desarmada em loop. Não mapear automaticamente para guard.
- Roll 1.467 s não deve ser acelerado até a esquiva atual de 0.28 s; requer ajuste de mecânica ou seleção de passo evasivo alternativo.
- Death01 e Roll incluem canais de tradução da pelve. O contrato atual de tracks exclusivamente quaternion não garante pose/altura correta; permitir somente tradução vertical retargetada de pelve após validar o eixo e sem deslocamento horizontal do ator.
- UAL2 fornece Melee_Hook e combos; ataques múltiplos exigem hit windows por golpe, não usar combo inteiro como um hit.
- Os outros clipes aprovados são fontes futuras para coleta, conversa, sentar/levantar e rotinas. Não adicionar ações ao runtime sem sincronização de interação.

## Atualização H — retarget executado
Cinco GLBs Ara recebidos no ZIP ELEA-main e inspecionados. Retarget offline de cinco clipes UAL1 por rig (25 clipes, 53 tracks por clip incluindo Hips.position). Calibração de orientação global usando direções anatômicas de segmentos, quaternion local reconstruído por hierarquia, deslocamento vertical de Hips e correção aproximada de pés; sem root motion horizontal. Validado numericamente e inspecionada prancha de esqueleto de Eragon. Não é teste de skinning em navegador, encaixe de arma ou IK. Arquivos gzip enviados como blobs Git e SHAs verificados contra arquivos locais. Total comprimido: 460118 bytes. Driver permite apenas Hips.position com X/Z iguais ao bind, quaternions de ossos únicos e valores finitos. Roll preserva 1.467s, movimento 0.65s limitado por colisão; ataque armado/desarmado com janela de golpe provisória. Guarda lógica segue sem clip; UAL2 recebido/aprovado mas combos e bloqueio pontual não integrados. Sem alteração dos GLBs, câmera, cenário ou pin. Main evoluiu paralelamente; não publicar sem reconciliar commits e QA real.
