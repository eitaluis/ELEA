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
- Every locality is rebuilt from zero in its own repository; large natural regions may also have dedicated repositories.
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
- For parallel conversations, modify only the assigned repository/element and verify its dependencies against the clean-slate rules.
- Report research, preview shown, candidate, approval, integration, technical QA and visual QA as separate states.


## Interações globais de gameplay

- Todas as interações aprovadas devem pertencer a um sistema global reutilizável, não a scripts independentes por cidade.
- O runtime compartilhado é responsável por input contextual (ação padrão: **E**), seleção da interação possível, prompts, condições, estado, animações, bloqueio/liberação de movimento e conclusão/cancelamento.
- Cada localidade registra seus objetos e pontos de interação por meio do contrato compartilhado. Ela não redefine teclas nem cria uma segunda implementação de portas, assentos, camas ou montarias.
- Ações como abrir/fechar portas, sentar, deitar/descansar, pegar/usar objetos e montar/desmontar devem manter semântica consistente em Carvahall, Ellesméra, Tronjheim e em toda nova região.
- Desktop e mobile devem disparar a mesma ação lógica; somente a apresentação do botão contextual e o meio de entrada diferem.
- O personagem/objeto fornece a animação compatível; o sistema global coordena o momento e os estados. Não presumir que todos os personagens possuem o mesmo clipe.
- Implementar cada comportamento uma vez no runtime comum e parametrizar os pontos/âncoras/condições no conteúdo local.