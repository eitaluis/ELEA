# Gestos de Eragon na Expedição do proprietário

A Expedição usa a autorização já existente. Sem ela, o jogo conserva as animações e o comportamento anteriores, inclusive no Solo comum, multiplayer e outras campanhas. Nenhum ativo do dragão ou causa/efeito de magia foi alterado.

- O salto usa a partida do Carter já instalada, a suspensão Ninja e a aterrissagem Ninja. A colisão, altura e resposta de movimento não mudam.
- Usa Hit Chest na reação existente; a postura de duelo é a pose de defesa durante a guarda atual. Não cria um modo de duelo.
- Nas magias compatíveis, Spell Start prepara o gesto; o arremesso e a defesa entram no momento do efeito já definido. A pose original continua nos outros feitiços.
- Counter Give foi retargetado ao trabalhador existente, sem translação. O gesto só é acionado no balcão já inspecionável do Sloan, com ele visível e parado por perto. Não cria uma loja, troca de item ou diálogo novo.

As fontes e as licenças estão em `assets/animations/owner/source-credits.json`. Os arquivos fornecem somente chaves de rotação, sem modelos ou dados da Expedição. Para regenerar, usar Ara3D 0.18.1 sobre os dois GLB já enviados com o jogo, manter os nomes das animações nos packs de origem, exportar os bakes para uma pasta local e rodar `python tools/bake-owner-actions.py <eragon.glb preparado> <npc_worker_male.glb preparado>`.
