# Gameplay reativo — protótipo técnico 30/11/2026
Branch gameplay/reactive-combat-v1. Não aprovado visualmente. Main preservada.
- Pedido explícito: combate NPC/NPC/Eragon/Saphira, reações e chamado mental. Eragon, Awakening: vínculo mental; Flight of Destiny: voo na fase posterior ao nascimento. O comando e a movimentação são interpretação de produção. Fogo não implementado.
- Q / SAPHIRA: chamado na cena carregada, deslocamento próximo por solo ou voo provisório, replanejamento quando Eragon se move, pouso livre de colisores estáticos conhecidos e NPCs. Não teleporta; não atravessa cenas; não há rig de dragão. Altura e raio são provisórios, não medidas canônicas. Colisores 2D não representam copas de árvores, telhados ou todos os obstáculos; QA de rota em cena obrigatório.
- F / ATACAR: ataque de teste, alcance e direção do corpo, dano, reações, vida, morte lógica, reação a testemunhas, saudação contextual E. Sem animações de golpes, defesa/esquiva, poses de morte ou armas físicas equipáveis: dependem de integração e gate visual. Contrato de itens disponível, nenhum item local registrado. Personalidade genérica determinística de teste; perfis nomeados e relações devem vir do roster da localidade. Sem reputação/persistência. Não há controle de voo livre nem caça de NPCs pela Saphira; defesa por alcance e API de mordida/rugido são protótipos.
- Sem alteração de câmera, cenário, roupas, população, assets finais ou pin de Carvahall. Modelo Saphira permanece proxy.
- Validação: casos isolados do motor de combate e chamado (alvo em movimento, voo/pouso, espaço bloqueado, caminhada, incapacidade, pouso afastado). QA browser desktop/mobile pendente. Não publicar como entrega final.

## Revisão técnica B
- Sincronizado com main 1a16de4 (Palancar V2, HDRI/PMREM e pin 6c067fb); câmera e assets mantidos. O vínculo mental avisa Saphira mesmo fora do alcance de testemunha e ela pode iniciar o retorno defensivo. Ataques explícitos entre os aliados bloqueados; ataque de Eragon aponta na direção da câmera. Estado final bloqueia novas interações.
- O retorno defensivo busca área segura próxima a Eragon, não garante que o inimigo esteja ao alcance da mordida. Personalidade e animações finais ainda pendentes.

## Revisão técnica C
- Ataque F/clique esquerdo sob pointer lock, guarda B/botão direito/botão mobile (reduz dano frontal, sem animação final), golpe fixa orientação no início; nenhuma regeneração após fim de jogo. NPC morto não executa mixer ou rotina. Posição/pose final de morte ainda depende de clipe aprovado.
- Chamado considera elevação amostrada ao longo da rota aérea; corrige mudança de destino em voo para não cair instantaneamente. Não garante clearance de árvores, edifícios ou água não registrados no contrato.
- Testes de lógica reproduzíveis em tests/reactive-gameplay.test.mjs; sem acesso à rede do navegador local, QA real pendente.

## Revisão técnica D
- C / ESQUIVAR: impulso curto na direção do movimento, ou recuo quando parado, com cooldown. Sem invulnerabilidade artificial: evasão depende do deslocamento. Golpes causam pequeno recuo físico testado contra colisores e atores. Movimento é interrompido durante preparação do golpe. G / SOLTAR reservado para itens registrados; botão oculto enquanto não houver equipamento.
- Nenhuma animação nova ou asset final integrado; o movimento atual é teste de controle, não uma animação aprovada. Clipes candidatos: Quaternius Universal Animation Library (CC0, https://quaternius.com/packs/universalanimationlibrary.html), CMU (https://mocap.cs.cmu.edu/). Retarget, pesos e clips exatos pendentes.

## Revisão E — equipamento técnico
- E/PEGAR e G/SOLTAR; posse exclusiva, perfil de ataque, coleta autônoma por NPC reativo. Localidade de teste 302321b: ferramenta de forja existente no blockout agrupada sem alterar aparência em repouso. Sem novos modelos. Anexação à mão exige osso direito inequívoco; sem fallback falso. Grip e compatibilidade real dos rigs não verificados; se osso ausente, coleta desabilitada. Diagnóstico equipmentDiagnostics. Restauração antes de descarregar. Perfis de coragem e relações no roster local, interpretação de produção. Main dos dois repositórios preservada.

## Revisão F — animações humanas
- 30/11/2026: usuário aprovou Universal Animation Library 1 e 2 (Quaternius). Aprovação de fonte para clipes humanos, não de substituição de personagens ou modelos de dragão. Fontes oficiais anunciam CC0 e edições Standard gratuitas; conferir licença inclusa.
- Implementado driver semântico compartilhado para attack-unarmed, attack-armed, guard, dodge, hit, death, com duração baseada no combate, transição para locomoção e retenção da pose final de morte. Clipes por rig em JSON, apenas tracks quaternion de ossos únicos, sem root motion. Diagnósticos expõem clipes instalados e faltantes.
- Catálogo vazio de propósito: download oficial e raw GitHub falharam por DNS; fetch GLB do conector retornou conteúdo vazio e blob não decodificável como texto. Nenhum clipe Quaternius foi instalado ou retargetado. QA visual pendente. Não substituir rig, malha, roupa, câmera nem pin local.
- Próximo: obter os dois ZIP Standard oficiais, inventariar ossos/clipes dos cinco GLBs Ara, retargetar offline (in-place), verificar pose neutra e escala, gerar bundles mínimos por rig, validar e preencher catálogo. Ver docs/ANIMACOES-COMBATE.md.

## Revisão G — fontes recebidas e inspecionadas
ZIPs Quaternius Standard 1/2 chegaram, licença CC0 incluída confirmada. 21 entradas extraídas localmente (20 nomes únicos), 4095 canais preservados. Nenhum asset foi integrado ao jogo; catálogo permanece vazio. Arquivos alvo Ara ainda inacessíveis ao sandbox. Incompatibilidades de guarda, esquiva e translação vertical de pelve registradas em docs/ANIMACOES-COMBATE.md. Não alterar pin/terreno/iluminação durante esta etapa de preparação.

## Revisão H — clipes humanos integrados
25 clipes retargetados nos 5 rigs Ara, carregados por catálogo gzip. Soco, golpe armado, reação de impacto, morte e roll. Guarda visual/combos UAL2 pendentes. Integração na branch, QA browser pendente. A main permanece intacta e avançou em cenário/renderização; não fazer merge sem resolver divergências.

- Correção adicional: skinning offline em todos os rigs e ajuste de contato da morte com piso plano. Faca embutida de Eragon ocultada até receber contrato de inventário, sem modificar GLB.

## Revisão I
45 clipes humanos (9 por rig), cadeia desarmada Jab/Cross/Hook com buffer limitado, reação de bloqueio armado e loop social de NPCs. Guarda desarmada e combos armados multi-hit não integrados. Não alterar cenário/pin/GLBs. QA navegador pendente.

## Revisão J — conciliação de gameplay e Zar’roc
Main de referência e8ec07d, CARVAHALL c43e11b, interiores, câmera, renderização e menu atuais preservados. CombatSystem registra Zar’roc como item privado; inventário controla a posse, a mão e a bainha; perfil provisório dano 34/alcance 2.05m/impacto .60s/recuperação .933s. NPCs não coletam a espada privada; G guarda Zar’roc ou solta ferramenta local. A aquisição ainda é teste explícito; sem entrega narrativa. Menus suspendem simulação, controles desktop/touch e limites/alcance interiores preservados. Saltos de QA não interrompem um golpe e cancelam voo anterior. O pin antigo do teste da forja NÃO foi reintroduzido: a ferramenta e perfis locais específicos dependem de portar contrato ao CARVAHALL atual. 14 cenários de regressão (84 asserts) e mock de inventário integrado; inspeção real browser não realizada por indisponibilidade de rede. PR permanece rascunho. Main não recebe combate sem QA. Sem alteração de assets visuais.

## Revisão K — atividades e coleta
Pin experimental CARVAHALL 7c94c7e, descendente da cena regional 8246c4c. Reutiliza ferramenta existente como proxy, declara colheita para Roran e trabalhadores rurais, perfis provisórios de temperamento. Dez clipes em cinco bundles; coleta por contato temporizado e posse exclusiva; trabalho interrompido por reação social/combate; pausa ao abrir menu. Não reativar Carter. Main avançou com novos modelos, fauna e multiplayer; conciliação requer nova verificação de rigs e contratos e não foi feita nesta etapa. Não publicar como entrega final.

## Revisão M — memória social, ferimentos e contrato de vida comum
NPCs lembram agressores diretos e eventos testemunhados (0–100); após retornar à rotina podem recusar saudação. Não iniciar agressão automática por proximidade. Ferimentos graves reduzem velocidade de fuga/luta. API memorySnapshot/restoreMemory valida valores e IDs antes de substituir; persistência em disco ainda não ligada à interface. CombatSystem pode compartilhar life de humano/animal com o runtime de sobrevivência; animais são alvos, nunca combatentes humanos, dano delegado ao callback de fauna e morte não encerra partida. Sem nova arte. Testes isolados ampliados.

## Revisão N — memória temporária
Pedido do usuário: nenhuma hostilidade permanente. Cada agressor tem memória temporária: 30 s de retenção, depois decaimento linear até zero aos 180 s desde a última ocorrência; novas agressões somam à intensidade remanescente, com limite 100. Expiração independente por agressor. Apenas tempo de simulação; menu/pausa não consomem prazo. Não persistir entre sessões. Snapshot v2 de diagnóstico/checkpoint inclui timestamps e não reinicia a duração; rejeita formato permanente v1. Sem criar agressão espontânea com base na memória. Valores provisórios de balanceamento.
