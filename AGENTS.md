# AGENTS — ELEA / ALAGAËSIA

Before any task, read `SKILL.md`, `docs/ARQUITETURA.md`, `docs/CONTRATO-DE-CENAS.md`, `docs/PIPELINE-DE-CONSTRUCAO.md`, and the relevant current source dossier.

## Critical clean-slate rule

The previous CARVAHALL, ELLESMÉRA, TRONJHEIM and other locality builds are legacy and are **excluded completely** from the new ELEA production.

- Do not import, copy, clone, adapt or use their scene code, terrain, architecture, vegetation, materials, maps, characters, creatures, animations, layouts, screenshots or assets as starting points.
- Do not treat an earlier approval as approval for the new production.
- Do not rely on the old repository as evidence of visual quality, dimensions, scale, placement or compatibility.
- Any element that may be reconsidered must go through fresh source research, exact licensing checks, a new visual comparison and explicit user approval.
- Existing legacy repositories may remain online as historical archives. Their existence does not make them dependencies of ELEA.
- Current actor geometry in the bootstrap is only a temporary technical blockout, not an approved character design.

## Architecture rules

- ELEA is a world hub, not a monolithic scene.
- **User decision (02/12/2026, supersedes earlier per-region repository decisions): ELEA is the single production repository for every region, asset owned by the project, shared system, test and documentation.** Organize by internal modules under `src/regions/`. Migrate the active clean-slate Palancar production only; do not import legacy branches/builds. No new locality repositories. Existing external pins are temporary migration dependencies, not a valid final architecture. Keep private/restricted assets out of public Git history until redistribution is authorized.
- Keep `index.html` thin. Put runtime, UI, player, map, loaders, scene modules and assets in separate files/folders.
- Load only the active locality and necessary nearby streaming cells. Dispose listeners, geometries, materials and textures when a scene is unloaded.
- One canonical shared source inside the new ELEA production for player, companions, camera, controller and input.
- Desktop and mobile use the same world, models, assets, physics and gameplay. Only controls and UI layout may differ.
- Do not import code from the old projects to create the shared runtime. Write and validate the new systems in ELEA.
- All localities use a shared scene contract and a common scale/coordinate convention; never invent canonical coordinates or distances.

## Visual and source rules

- Distinguish textual canon, official visual/editorial material, real-world reference, fan art and production interpretation.
- Every visible or gameplay-facing element follows the mandatory research and approval workflow in `SKILL.md`.
- Do not download, create, modify, replace, integrate or commit final visual assets/designs before the user has seen the actual candidates and explicitly approved one.
- Verify author, original source, exact license, dimensions, format, topology, UVs, textures, rig, animations, axis/pivot, loader compatibility, CORS and desktop/mobile cost.
- Keep provenance in `data/assets.json` or the relevant locality's own asset manifest.
- Temporary technical proxies may be used only for scale/control tests. Label them clearly, avoid presenting them as finished art, and never infer canonical design from their proportions.
- Never claim browser-tested, visually inspected or visually approved unless that precise QA occurred.

## Runtime and delivery

- Keep global travel disabled until a destination has a new scene, integrated contract and validated safe spawn.
- Bump cache tokens when changing JS/CSS imported by GitHub Pages.
- For parallel conversations, modify only the assigned internal module/element and verify its dependencies against the clean-slate rules.
- Report research, preview shown, candidate, approval, integration, technical QA and visual QA as separate states.


## Interações globais de gameplay e recursos

- Toda interação aprovada pertence ao runtime compartilhado, nunca a um handler de teclado exclusivo de uma cidade.
- A ação contextual padrão é E no desktop e o botão contextual no mobile; ambos acionam o mesmo fluxo elea:interact.
- Cada localidade registra seus interactables pela API global. Cada alvo declara id estável, action, posição/âncora, alcance, prompt/rótulo, condição de disponibilidade e callback local de execução.
- Identificadores comuns incluem door.toggle, door.open, door.close, sit, lie-down, mount, dismount, inspect, talk, take e use.
- Abrir/fechar portas, sentar, deitar/descansar e montar/desmontar mantêm o mesmo contrato e semântica em Carvahall, Ellesméra, Tronjheim e qualquer localidade futura.
- A localidade fornece a geometria e o callback específico do objeto; o runtime global escolhe o alvo, valida alcance/condições, apresenta o prompt, recebe E/toque e coordena a ação.
- O runtime também é a fonte única dos recursos: vida de Eragon, vida de Saphira e magia de Eragon. Dano, cura e consumo de magia chamam a API global; regeneração, valores e HUD não são recriados por cidade.
- Desktop e mobile compartilham alvos, estado, física, regras e recursos. Somente o meio de entrada e o layout diferem.

## NPCs em todas as localidades habitadas

- Todo lugar habitado pelo livro deve receber NPCs com rotinas autônomas; habitantes não são apenas decoração estática.
- ELEA mantém o único runtime global de NPCs: criação/descarte, estados, agenda, movimento, navegação, animações, streaming, LOD e diagnóstico.
- Cada módulo regional fornece seu próprio roster, período, profissões, tarefas, rotas, estações, evidências narrativas e assets locais. Não duplicar o motor nas cidades.
- Pesquisar o livro e o período específico. Separar cânone textual, referência visual oficial, inferência funcional e ambientação interpretativa. Nunca misturar épocas incompatíveis.
- Não transportar profissões, costumes, população ou rotinas de Carvahall para Ellesméra, Tronjheim ou qualquer outra cidade sem evidência própria.
- NPCs podem usar o lugar e interagir entre si conforme a fonte. Não adicionar diálogo, missões, comércio controlado, combate, seguir ou reações a Eragon/Saphira sem solicitação explícita.
- Modelos, roupas, ferramentas e animações obedecem ao gate visual de `SKILL.md`: prévias reais e aprovação explícita antes de gerar/integrar.
- Desktop e mobile compartilham população e lógica; diferenças são apenas técnicas/de apresentação.
- Referência: `docs/SISTEMA-GLOBAL-DE-NPCS.md`.


## Execução direta pelo agente — preferência permanente do usuário (30/11/2026)
Quando houver acesso de escrita nesta conversa, o agente implementa, testa o que for possível, commita e integra diretamente nos repositórios ativos. Não delegar ao Codex nem pedir que o usuário aplique patches quando o próprio agente puder executar. Verificar permissões e HEAD antes de cada tarefa, preservar trabalho concorrente, respeitar o gate visual e atualizar pins/preloads/cache. Somente diante de bloqueio real e verificado apresentar alternativa, indicando precisamente a limitação. Não afirmar que uma alteração foi integrada ou testada sem evidência.


## Interiores habitáveis — prioridade do usuário (01/12/2026)
Todos os edifícios exploráveis de Palancar (e futuras localidades) devem ter layout, materiais, mobiliário e objetos próprios de sua função/habitantes, com interações globais e colisões. Não reutilizar um mesmo interior genérico como entrega final. Teto e paredes permanecem visíveis em gameplay; câmera interna automática, próxima ao ator e limitada à zona, com fallback de olho somente quando não houver espaço. O pedido de 01/12/2026 autoriza retomar a expansão de Therinsford/Utgard em paralelo à revisão de interiores; nenhum ambiente provisório deve ser apresentado como final. Novos assets continuam sujeitos ao gate visual e QA desktop/mobile.


## Paridade obrigatória de entrega — desktop, mobile e multiplayer (01/12/2026)
- A branch main do ELEA é a única fonte de produção para PC solo, mobile solo, PC multiplayer e mobile multiplayer. Não manter uma segunda versão mobile ou publicar produção pela branch experimental.
- Toda alteração de mundo, asset, NPC, interação, câmera ou gameplay, inclusive em conversas paralelas, precisa chegar à main compartilhada. Alterações de localidade chegam pela mesma main do ELEA; sincronizar imports, preload, manifestos e tokens de cache. Não depender de outros repositórios próprios no runtime final.
- Ao introduzir uma ação de teclado/mouse, entregar no mesmo ciclo a ação equivalente por toque e verificar o layout horizontal, áreas seguras, multitouch e custo técnico. Qualidade de renderização pode variar, mas conteúdo, população e mecânicas não podem ser removidos arbitrariamente.
- GitHub Pages (solo) e Render (solo/online) publicam main; verificar separadamente commit publicado e QA. Não confundir auto-deploy com publicação instantânea, nem paridade de código com sincronização de estado multiplayer. Documentar explicitamente limitações online do piloto e testes físicos pendentes.
- Não declarar uma entrega completa se a adaptação móvel necessária não estiver integrada; registrar bloqueios em vez de ocultar divergências.


## Atalhos de exploração a cada expansão (pedido permanente, 01/12/2026)
Toda ampliação física do mapa deve integrar pelo menos um novo destino de teste seguro e claramente rotulado, no teclado e na lista/menu touch comum. Preservar os números anteriores; não reutilizar atalhos de áreas existentes nem disponibilizar destinos fora da malha construída. 1–9 mantidos; 10–18 usam Shift+1–9; números adicionais permanecem acessíveis na lista global (O / Locais). O runtime valida terreno, limites, colisão, estado de interação e sessão; cada localidade só declara os destinos. Blockouts são rotulados como tais. Atalhos não encurtam o mundo nem implicam viagem narrativa ou acabamento visual. Registrar teste e pin/cache a cada expansão.

## Direção gráfica global obrigatória (decisão do usuário, 02/12/2026)
- Toda evolução de iluminação, atmosfera, nuvens, partículas, pós-processamento, sombras, vegetação e reflexos pertence ao runtime compartilhado do ELEA. Aplicar por padrão a todas as regiões construídas e futuras, conforme as condições do ambiente e o perfil técnico do dispositivo; não limitar a Carvahall/Palancar.
- Regiões declaram parâmetros, materiais/superfícies semânticas e condições interiores/exteriores. Não criar pipelines locais ou depender de nomes próprios de lugares no código global. Efeitos sem superfície aplicável (ex.: reflexo de rio em floresta sem água) permanecem inativos. Prévia experimental não é aprovação visual nem habilitação automática no mobile.
- Validar Palancar e Du Weldenvarden separadamente, incluindo modo leve, mudança de região, descarte e fallback. Preservar o gate visual e conteúdo idêntico entre dispositivos.

## QA gráfico solo (decisão do usuário, 02/12/2026)
- Comparações antes/depois sempre na versão pública solo, com `publicPreview=1` e sem sessão, lobby, convite ou probe do servidor multiplayer. Usar a mesma região, posição, câmera e qualidade; não confundir modo clássico com uma build histórica. A URL gráfica de GitHub Pages não deve redirecionar ao servidor privado. A versão normal privada permanece inalterada.

## Entradas solo e multiplayer — decisão 02/12/2026
- GitHub Pages `/ELEA/` abre solo público diretamente, sem redirecionamento, lobby ou probe privado. `publicPreview=1` continua compatível.
- Render `/?mode=solo` abre solo privado Eragon + Saphira H12 mediante convite autorizado, sem criar sessão, sem peers e sem seleção de multiplayer. Preservar mode=solo na troca regional. Render `/` mantém opções anteriores. H12 continua protegida pelo servidor, nunca publicada no Git público.

- Toda nova região deve alimentar o mapa global compartilhado com limites reais, altura e pontos registrados. Não criar mapa local independente nem inventar coordenadas canônicas. Atalho M e botão touch obrigatórios.

## Paridade obrigatória de Saphira — decisão do usuário 02/12/2026
- Um único personagem global, uma única revisão de produção aprovada e um único factory/controlador de Saphira em solo Pages, solo Render e multiplayer Render. Mesmas malhas/anatomia, rig, escala, animações e capacidades aprovadas; variantes mobile apenas técnicas e verificadas. A Saphira de Eragon não é copiada para outros cavaleiros.
- **Decisão posterior do usuário (02/12/2026): Pages é sempre solo público sem convite, login, lobby, probe ou solicitação de H12 privada.** Usar a representação provisória existente, identificada como tal, até disponibilizar um modelo aprovado e autorizado para distribuição pública. A paridade do runtime permanece obrigatória; esta é uma exceção explícita de disponibilidade do asset. Render privado continua exigindo autorização; não iniciar a entrada privada normal com proxy se H12 estiver indisponível. Não publicar GLB/segredos em Git público, nem ampliar público autorizado sem licença verificada.
- Toda atualização aprovada de Saphira deve atualizar os pins/hashes de desktop/mobile em conjunto, manter o factory compartilhado e validar todos os modos. Candidatas de voo/arte em revisão não substituem a produção automaticamente.

## Rotina de fogo ao entardecer (pedido 02/12/2026)
NPCs de regiões habitadas devem acender fontes de fogo reais próximas das suas rotinas ao entardecer, com deslocamento, objeto segurado, contato da chama e retorno à rotina; não acender todas por temporizador sem personagem. Fontes de fogo contextuais, sem inventar tocha em floresta não habitada. Registrar alvos e origem de chama, reservar tarefas, validar animação e contato, estado persistente e paridade. Novos assets e clips específicos seguem o gate visual.

- Relógio global: ciclo de 24 minutos reais por dia de Alagaësia (1 segundo real = 1 minuto no mundo); não atrelar à taxa de quadros. Preservar horário na troca de região; manter testes solo com hora fixa e transições contínuas.

## Publicação conjunta obrigatória — decisão do usuário (02/12/2026)
- TODA atualização de produção, inclusive assets, correções e alterações de conversas paralelas, usa a mesma `main` de ELEA e deve ser publicada em GitHub Pages e Render. Não manter versões divergentes por região, modo ou dispositivo.
- A entrega só é considerada publicada quando o SHA de Pages e o SHA ativo do Render correspondem ao mesmo commit de produção. O workflow `Release parity` verifica ambos; o `/health` do Render informa a revisão, nunca credenciais. Se houver divergência, tratar como pendência P0, não como entrega concluída.
- Preservar acesso Pages solo, Render solo/online, Saphira compartilhada com autorização, paridade desktop/mobile e cache/imports. QA explícito e assets restritos continuam sujeitos às regras existentes. Testar as modalidades relevantes, distinguir publicação de aprovação visual.
- Usar auto-deploy da main; se o serviço não acompanhar a main, corrigir o vínculo ou configurar o deploy hook secreto oficial do Render (`RENDER_DEPLOY_HOOK`) no GitHub Actions, sem gravar o URL no código. Ver `docs/PUBLICACAO-CONJUNTA.md`.

## Interface global — opção A aprovada (03/12/2026)
- Direção minimalista: painel escuro, dourado discreto, títulos clássicos, alinhamento à esquerda, grupos de ações, teclas identificadas, progresso estimado ligado a marcos reais. Créditos recolhíveis e acessíveis. Mesma identidade Pages/Render e desktop/mobile; `css/ui-a.css` é a camada compartilhada. Reutilizar componentes e IDs, preservar mecânicas, licenças e autorização. Validar foco, toque, erros e diálogos.

- Acesso privado: aceitar três senhas distintas de 8–128 caracteres, sem espaços, com alfabeto Base64/Base64URL. Recomendar senhas aleatórias de 12+ caracteres, manter autorização por slot, tokens de sessão fortes e limitação compartilhada de tentativas. Nunca registrar segredos ou alterar credenciais sem autorização explícita. Solo público permanece sem senha.

## Paridade de conteúdo e sistemas — decisão reforçada 03/12/2026
- Toda alteração de produção aprovada de personagem, rig, animação, material, cenário, interface, áudio, NPC, interação ou mecânica deve usar a fonte global e ser validada em solo aberto, solo privado e multiplayer (desktop/mobile). Não manter assets ou regras locais duplicados. Não confundir revisão experimental com produção aprovada; não liberar asset sem direitos nem ativar mecânica online sem sincronização/autoridade necessária. Divergências devem ser registradas por recurso e tratadas como pendência de paridade, nunca como entrega universal. Ver docs/AUDITORIA-PARIDADE-20261203.md.

## Uma entrega, três acessos — reforço 03/12/2026
- Nenhuma frente possui versão de produção própria. Solo aberto, solo privado e multiplayer são modos do mesmo runtime e commit; toda alteração aprovada deve integrar os três no mesmo ciclo de release, sem promoção de QA experimental ou cópias de assets. Não declarar entrega universal enquanto houver funcionalidade exclusiva não registrada/validada.
- Antes de disparar Render, `Release parity` executa contratos do servidor e teste dos pins compartilhados. A confirmação requer SHA de Pages e Render e igualdade SHA-256 dos arquivos públicos críticos com o checkout da revisão; commits intermediários podem ser superados, nunca apresentados como release completo. Enquanto deploys independentes estiverem em andamento, informar divergência temporária. Não prometer troca atômica entre provedores.
- Toda alteração na cena de Palancar ou floresta deve atualizar também os imports do corredor leste, registro, preload e entrypoint quando necessário. Registrar exceções explícitas (licença Saphira aberta, segurança de estado online, QA); não usar o proxy como se fosse o modelo final nem ativar combate/montaria online sem protocolo.

- M / Mapa: índice pesquisável da região carregada, alimentado por destinos, pontos de interesse e zonas internas registrados; seleção aproxima o terreno, nunca teletransporta automaticamente. Sublocais sem spawn seguro são informativos. Outras regiões seguem o fluxo de entrada permitido; não inventar coordenadas. Preservar identidade A e paridade touch/teclado.
