# AGENTS — ELEA / ALAGAESIA

Before any task in this repository, read `SKILL.md`, `docs/ARQUITETURA.md`, `docs/CONTRATO-DE-CENAS.md`, and the relevant local repository's README, canon dossier and checklist.

## Non-negotiable project rules

- ELEA is the world hub, not a single monolithic 3D scene. Every city remains in its own repository; large wilderness regions may also have dedicated repositories.
- Keep `index.html` thin. Put runtime, UI, player, map, region loaders, city modules and assets in separate files/folders. Never embed GLB, textures, audio or large scene definitions as Base64 or huge inline scripts.
- Load only the active locality and necessary nearby streaming cells. Dispose assets/listeners/geometries/materials/textures when a scene is unloaded. Use measured LOD, instancing, compression and culling.
- Preserve each city's ability to run standalone. Integrate through the shared ELEA scene contract; do not copy the full city scene into the hub.
- One canonical shared source for Eragon, Saphira, player controller, camera and input. Do not create different versions of the same shared character in individual regions.
- Eragon's current approved appearance/model comes from CARVAHALL. Preserve his face, body, age, clothing and rig. The desired movement behavior comes from the Carter controller study in CASABROOKLIN; adapt controller behavior to Eragon only after confirming rig/clip compatibility.
- Preserve the current Saphira model and implementation from CARVAHALL. Do not replace, recolor, rescale or redesign her without a new explicit user request and visual approval.
- Desktop and mobile must use the same world geometry, player model, creature, assets, physics and gameplay logic. Only controls and UI layout may differ.
- Distinguish book canon, official visual/editorial canon, real-world reference, fan art and production interpretation. Never present an inference as a book fact.
- For every new visual or gameplay-facing element, follow the research and asset approval process in `SKILL.md`. Do not download, modify, create, replace, integrate or commit a new visual asset/design before the user explicitly approves the presented option.
- Verify original asset source, author, exact license, dimensions, format, topology, UVs, maps, rig/animations, axis/pivot, Three.js compatibility, loaders/decoders, CORS and real mobile cost. A host repository's license does not automatically cover third-party assets inside it.
- Keep every asset's provenance in its local `assets/manifest.json` and its project research dossier.
- Never claim a scene, asset or gameplay behavior was browser-tested or visually approved unless it was actually tested/reviewed.
- Keep global travel disabled for destinations that do not yet have an integrated scene and a validated safe spawn.
- Preserve scale and global coordinate transforms. Never invent distances/coordinates and label them canonical.
- In parallel conversations, modify only the assigned repository/element. Check shared-runtime and shared-asset dependencies before editing.

## GitHub Pages cache rule

When changing a JavaScript/CSS module, bump the matching version query string in its importer. If the root loader changes, bump the loader version in `index.html` too. Verify the final URLs and cache tokens before reporting the handoff.

## Status language

Always report separate statuses: researched, visual references shown, asset proposed, user-approved, integrated, technically tested, visually inspected and visually approved. Do not collapse these into a generic "done".
