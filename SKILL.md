---
name: alagaesia-world-reconstruction
description: Mandatory research, visual-reference, asset-first, approval and validation workflow for every visible or gameplay-facing element in the interactive ELEA / Alagaësia world.
---

# SKILL — ALAGAESIA / ELEA

This skill applies to every locality and every visible or player-facing element across ELEA: terrain, mountains, forests, rivers, roads, settlements, houses, interiors, props, surfaces, vegetation, characters, dragons, creatures, clothing, equipment, animations, lighting, VFX, audio, UI representations and interactions.

For a purely technical task with no visible, narrative or gameplay-facing subject (for example a syntax error in a non-visual utility), inspect the affected code and briefly state why a book/art/asset search is not applicable. Do not invent visual research to fill a checklist.

## Single production repository — user decision 02/12/2026

ELEA is the sole repository for all new world content, regions, systems, project-owned assets, data, tests and documentation. Separate internal modules under `src/regions/`, not repositories. Load on demand by region/cell; dispose resources outside the active area. The active clean-slate Palancar scene and prepared packages are now internal to ELEA; never migrate legacy builds. Third-party dependencies must be inventoried and vendored only with redistribution authorization. Public Git requires redistribution rights. Do not create new locality or asset repositories.

## Absolute approval gate

**Do not download, create, modify, replace, integrate or commit a final visual asset or final visual design until the user has seen the real options and explicitly approved one.** Temporary primitive blockouts are permitted only to test scale and controls; they must be visibly documented as non-final and must not establish character anatomy or canonical appearance.

**Clean-slate rule:** previous builds of CARVAHALL, ELLESMÉRA, TRONJHEIM and other localities are discarded legacy. No previous scene code, geometry, textures, materials, environment assets, character/creature models, animations, layouts or visual approvals may be reused as the baseline. Their repositories may remain historical archives only. Any element that may be reconsidered must be researched, licensed, presented and approved anew.

Required sequence:

1. Read the relevant book passages and official source material.
2. Separate canon from inference and adaptation.
3. Research official visual references and appropriate historical/natural analogues.
4. Search for real 3D models, textures, sounds, animation clips and open-source code.
5. Verify exact provenance, license and technical suitability.
6. Present an actual visual comparison in the conversation: reference images, asset previews, viewer links, provenance, license, fit, limitations and recommendation.
7. Stop and wait for explicit approval.
8. Only after approval, download/create/adapt/integrate the selected material.
9. Verify the shared runtime on desktop and mobile, document the result and update the checklist.

A request to research, a discussion, an uploaded reference, silence or approval of an unrelated asset is not approval for a new asset. If no candidate fits, present a referenced original-design proposal and wait for approval before modeling it.

## 1. Scope and source classification

For every element, record:

- **CANON — textual:** explicitly stated in a novel or official text.
- **CANON — official visual/editorial:** shown in officially commissioned/authorized book art or official author/publisher material. State the edition/artist when known.
- **HISTORICAL / NATURAL REFERENCE:** real-world architecture, material, terrain, ecology, craft or object used to resolve details not specified by the book.
- **FAN ART / COMMUNITY REFERENCE:** unofficial interpretation; useful for inspiration, never described as official/canonical.
- **PRODUCTION INTERPRETATION:** decisions needed to make the experience playable where sources are silent.

For each claim, retain book, chapter and page when available. Read the complete passage and nearby mentions, not only keyword snippets. Search other books when the same place/object changes across time. Do not import the appearance of another character/object into the target by assumption.

## 2. Research order

### Primary sources
1. The relevant books supplied by the user or otherwise available in the project workspace.
2. Christopher Paolini's official website, essays, maps, diagrams and official project announcements.
3. Official publisher editions, illustrated editions, maps and credited illustrator materials.

### Visual and contextual sources
4. Official illustrators and artists credited for relevant editions.
5. Reliable historical, archaeological, architectural, geological or ecological references.
6. Unofficial artists and fan communities, clearly labeled.

For every reference image, say what it supports (silhouette, scale, material, composition, climate, costume, architecture, lighting, movement, etc.) and what it does not establish. Maps are not automatically metric surveys; do not infer exact real-world distances from image pixels without corroboration.

## 3. Asset discovery and verification

Search relevant sources including GitHub, Poly Haven, ambientCG, Tevy, Sketchfab, BlenderKit, Blender/OpenGameArt, official Three.js examples, CC0 repositories and original creator pages.

For every candidate, record:

- Direct original source page and direct preview/viewer/download link when available.
- Creator and exact license, including attribution/share-alike/non-redistribution obligations.
- Format, file size, measured dimensions, unit, up-axis, forward axis and origin/pivot.
- Mesh/triangle count, topology, hierarchy, UVs, material slots and texture resolutions/maps.
- Rig, skeleton, bone names, clips, clip durations, retargeting needs and root-motion behavior where applicable.
- Loaders, decoder/transcoder versions, shader/material needs, CORS/runtime availability and local-hosting implications.
- Desktop and mobile cost: geometry, texture memory, draw calls, animation cost, file size and LOD availability.
- Fit to textual and visual sources; mismatches and required modifications.
- Whether the candidate overlaps an asset from an excluded legacy repository. Such an asset is not an approved source and cannot be reused; it must pass the full workflow again.

Reject a model even if free when it violates the visual direction, has no suitable license, is too heavy, cannot be inspected or requires an implausible adaptation. A source page's license must be checked directly. A GitHub repository's MIT license does not necessarily cover bundled models, images, fonts or third-party files.

## 4. Visual approval packet

Before integration, present:

- Relevant book-derived description and source citations.
- A concise canon / non-canon / unknown table.
- Official references when available, followed by real-world analogues and clearly labeled fan references.
- Actual preview images of each asset candidate, not only a textual description.
- Source links, creator, license, file format, dimensions, rig/animation details and compatibility findings.
- Comparison of silhouette, proportions, materials, style, scale, rig/animation, mobile weight and required modifications.
- A recommended option and trade-offs.
- What previously approved parts remain unchanged.

Use image cards/carousels or a compact visual board. Include a 3D viewer link when available. If a model has no inspectable preview, mark it unverified and do not represent a generic image as its preview. Then wait for explicit approval.

## 5. Implementation after approval

- Preserve approved assets and user-approved design details unless the user requests a change.
- Keep source binaries and modules separate; never embed large binary files in HTML/JS.
- Use version-pinned URLs for external assets where the source provides them; local hosting is preferred for stable published scenes when the license permits it.
- Do not hotlink production assets without evaluating provider availability, CORS and caching.
- Adapt pivot, scale, orientation, materials, UVs, LODs, colliders and attachment points from the model's actual hierarchy.
- Objects attached to characters must follow the correct bones and remain physically attached during idle, walk, run, turning, jump, combat and hit reactions.
- Avoid generic block/cylinder placeholders as final visual assets. Greybox may be used only to check scale and circulation and must remain clearly temporary.
- Use the shared player/controller and the locality scene contract. Do not fork Eragon/Saphira or global controls into city-specific implementations.
- Desktop and mobile share the same scene and asset set. Optimize only loading/resolution/LOD and input/UI as necessary; do not remove features from mobile arbitrarily.
- Add exact creator/source/license, file hash/version where useful, dimensions, triangle count, material/texture details and applied modifications to the local asset manifest.

## 6. World continuity and performance

- The hub ELEA owns global runtime/player/map/travel/streaming. Each city or region owns only its local scene content and local data.
- Keep each city independently runnable while also exposing the shared ELEA scene adapter.
- Load the active locality and only the necessary nearby region/streaming cells. Do not load every city at startup.
- Dispose scene-only event listeners, geometry, materials, textures, audio, animations and GPU resources when unloading a scene.
- Use instancing for repeated vegetation/architecture, LOD and culling for distant content, compressed textures, and async asset loading.
- A scene boundary must align terrain, water, roads, elevation, vegetation and coordinate transforms or use an explicit transition. Never fake continuity.
- Global travel is enabled only when the target scene, safe spawn, transform and transition have been integrated and tested.

## 7. Validation and handoff

Inspect the approved asset in the actual gameplay environment:

- Front, rear, sides and three-quarter views as applicable.
- Correct human/environment scale and relation to nearby objects.
- Ground contact, colliders, climbing/ramp/door traversal and camera obstruction.
- No floating, clipping, unwanted props, broken topology or visual discontinuities.
- Materials, texture scale, lighting, shadows, wind/animation and readability at distance.
- Desktop and mobile landscape with the same content.
- Load/network/console errors, FPS, memory, thermal stability and cleanup.

Keep separate states:
1. researched;
2. references/previews presented;
3. user-approved;
4. integrated;
5. technically tested;
6. visually inspected;
7. visually approved.

A passing automated check is not a visual approval. A successful download is not integration. An integrated asset is not automatically tested.

## 8. Parallel conversation rule

Every conversation should have one clearly bounded owner (for example: Eragon locomotion, Carvahall river, Spine spruce forest, Horst forge). Before editing, read the root ELEA docs, the relevant internal region README/dossier/checklist and the current implementation. Modify only the assigned internal module or files and record dependencies to shared assets/runtime. Do not duplicate or replace the shared player/dragon. Update the local checklist, global checklist and asset manifest consistently.


## Mandatory population in inhabited locations

Every city, village, fortress, settlement, camp or other location that the source describes as inhabited must receive a researched population of autonomous NPCs. This is a world-wide ELEA rule, not a city-specific feature.

- The central ELEA runtime owns the shared NPC lifecycle, state machine, schedule, locomotion, pathing, animation playback, streaming, LOD and disposal.
- Each locality owns only its own roster, identities, occupations, routines, routes, workstations, period, source evidence and approved local assets.
- Research the exact book and temporal snapshot. Separate explicit canon, official visual references, functional inference and ambient interpretation; never merge incompatible saga periods.
- Do not copy people, professions, customs or routines from one locality to another without narrative evidence.
- NPC-to-NPC and NPC-to-environment activity may run autonomously. Direct interactions with Eragon/Saphira (dialogue, quests, commerce, combat, following or reactions) require an explicit request.
- Models, costumes, tools and animation clips are visible/gameplay-facing assets and must pass the full preview, provenance, licensing and explicit-approval gate above.
- Desktop and mobile must have the same population and gameplay logic; only technical quality settings and interface/input may differ.
- See `docs/SISTEMA-GLOBAL-DE-NPCS.md` for the runtime/local-data contract and rollout checklist.

## Publicação conjunta obrigatória — decisão do usuário (02/12/2026)
- TODA atualização de produção, inclusive assets, correções e alterações de conversas paralelas, usa a mesma `main` de ELEA e deve ser publicada em GitHub Pages e Render. Não manter versões divergentes por região, modo ou dispositivo.
- A entrega só é considerada publicada quando o SHA de Pages e o SHA ativo do Render correspondem ao mesmo commit de produção. O workflow `Release parity` verifica ambos; o `/health` do Render informa a revisão, nunca credenciais. Se houver divergência, tratar como pendência P0, não como entrega concluída.
- Preservar acesso Pages solo, Render solo/online, Saphira compartilhada com autorização, paridade desktop/mobile e cache/imports. QA explícito e assets restritos continuam sujeitos às regras existentes. Testar as modalidades relevantes, distinguir publicação de aprovação visual.
- Usar auto-deploy da main; se o serviço não acompanhar a main, corrigir o vínculo ou configurar o deploy hook secreto oficial do Render (`RENDER_DEPLOY_HOOK`) no GitHub Actions, sem gravar o URL no código. Ver `docs/PUBLICACAO-CONJUNTA.md`.

## Uma entrega, três acessos — reforço 03/12/2026
- Nenhuma frente possui versão de produção própria. Solo aberto, solo privado e multiplayer são modos do mesmo runtime e commit; toda alteração aprovada deve integrar os três no mesmo ciclo de release, sem promoção de QA experimental ou cópias de assets. Não declarar entrega universal enquanto houver funcionalidade exclusiva não registrada/validada.
- Antes de disparar Render, `Release parity` executa contratos do servidor e teste dos pins compartilhados. A confirmação requer SHA de Pages e Render e igualdade SHA-256 dos arquivos públicos críticos com o checkout da revisão; commits intermediários podem ser superados, nunca apresentados como release completo. Enquanto deploys independentes estiverem em andamento, informar divergência temporária. Não prometer troca atômica entre provedores.
- Toda alteração na cena de Palancar ou floresta deve atualizar também os imports do corredor leste, registro, preload e entrypoint quando necessário. Registrar exceções explícitas (licença Saphira aberta, segurança de estado online, QA); não usar o proxy como se fosse o modelo final nem ativar combate/montaria online sem protocolo.
