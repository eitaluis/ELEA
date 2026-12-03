# Private west encounter preparation — 2026-12-02

User explicitly requested replacing Eevee and Charmander with the newly supplied archives. All six species, 12 reserved identities and future capture scope remain unchanged. This is a non-canonical personal crossover. This document records the new input baseline, not a public asset or a declaration of visual QA.

| Species | Source archive | SHA-256 | Status |
|---|---|---|---|
| Pikachu | pikachu.zip | 64d1ea8c2d50ef2de4f8cce29a15a185cfa5961e50c5815cc4c89b630e8e405b | FBX preparation |
| Eevee | eevee-pokemon.zip | f2a057cf3f500fbaca1c45fb3925c14b3f7e570fbddfd4560bead7097854b4a2 | Replacement; static GLB review |
| Bulbasaur | bulbasaur-by-stam.zip | 8fc13af4a84185d5723fd6fd03553506e7921761b7778fab206e6c86a80fa1fe | OBJ preparation |
| Bellsprout | bellsprout-rigged-pokemon.zip | c30ef5f8cad310973037a99af77484c2513e8c203b2fc8e5fa5729ba73582a63 | FBX preparation |
| Rowlet | Not supplied | — | Candidate still pending |
| Charmander | pokemon-charmander.zip | 793021497a8e921996f29ef73764942f47662d894b80143c67e15fcf8c67c79f | Replacement; static GLB review |

Eevee FBX 7400 has four meshes, 19,638 triangulated faces, no deformers or skeleton, four transform animation stacks. The archive contains two distinct 1024x1024 Color_AO.jpg files with the same path. Both material interpretations were exported and rendered for inspection; no definitive choice was made. Original animations are preserved only in the source FBX.

Charmander Blender 2.78 has 3,195 source vertices, 6,386 triangulated base faces, original 1024x1024 texture, no armature or actions. Base mesh and UV data were extracted directly from SDNA; modifiers were not evaluated. A likely source page is Katerina Novakova's Pokemon - Charmander (Sketchfab 1f18443b6a7a41b38a9be521731040a6), CC BY-SA declared there, exact association not confirmed. Eevee's author/source page remains unverified. Character rights are not established by mesh license alone.

Private review GLBs generated and reloaded offline, embedded textures and finite bounds verified:
- charmander-base.glb: 622672 bytes, SHA-256 4c96c1051c62209e43dc951cabdca258a2f50d9b76bebcd00e120a21e85351e3
- eevee-complete-texture1.glb: 2110760 bytes, SHA-256 0c906be5b5351fb6f3c3fe8e447761fc4bcea37f9575d74e410508871b2cb386
- eevee-complete-texture2.glb: 2118088 bytes, SHA-256 7482dd6016ee9d353f6bdaa93f36a8d95bf67c77bef053ef9a71043fda056300

No model binary is stored in this repository. The private preparation ZIP includes five original archives, three static GLBs, CPU-rendered previews and a preparation manifest. None is a server activation manifest. Runtime gate stays unchanged: verified locomotion clips, cleared rights, approved binary, private authenticated session. Rigging, source animation conversion, animation QA, rights verification, Rowlet and private hosting remain outstanding. No public spawn or unrelated runtime change.

## V0.4 — local preparation, no activation

Bellsprout: source FBX 7400 converted into a private review GLB, 518724 bytes, SHA-256 33bb4c252073eb26c733b9ab9499302be56662169717dd548617a721c2f20ca9. Original 4204 triangles, 25 deforming joints, five materials. Original bind matrices validated, weight normalization and top-four conversion discarded no significant weight. New experimental Idle and Walk clips are authored review animations, not original clips or final locomotion. CPU skinning confirmed finite geometry in ten sampled poses and rest-pose reproduction. Foot contact and WebGL remain unverified.

Bulbasaur: private material review GLB, 2360148 bytes, SHA-256 1aff060abada6dcc2fd7cff75e4c5ad2b8d4ed16b2e1df9637566834bd810d6f. Original 54656 triangles and UVs retained; body, bulb and eye maps associated by inspection because the source MTL is absent. Texture resolution capped at 1024. Unassigned teeth/claws use provisional neutral material. No rig or animations. Geometry optimization pending.

V0.4 private local ZIP preserves five original archives, existing Eevee/Charmander reviews, new GLBs, conversion scripts, rendered inspection and hashes. No restricted binary committed. Pikachu FBX 6100 and Rowlet source preparation remain pending; all rights and release gates remain unchanged. Previous private-server QA workflow 46976847566 completed successfully; this does not establish live visual loading of these models. Capture remains disabled.

## V0.5 — experimental animated review

Five supplied species now have local GLB skin/Idle/Walk candidates. Original archives and previous review GLBs retained. No private model binaries committed or loaded in production.

| Model | Deforming joints | Bytes | SHA-256 |
|---|---:|---:|---|
| Pikachu | 30 original | 882644 | 2e3112ab071edb33ab20a6dab90ec06dcb96dd714a0c2a69c1098b54179598e3 |
| Bellsprout | 25 original | 518724 | 33bb4c252073eb26c733b9ab9499302be56662169717dd548617a721c2f20ca9 |
| Charmander | 15 new | 1247504 | 8cd622c3851e5d5e317c6630e86c7814281fc041adab32d6fb4ccf5b873d8fa4 |
| Eevee texture 1 | 15 new | 4016016 | ea9e9c3e3a538da9301ad3fbabdcad6fa2722b47404d1baf5f2b7c7f784a25e2 |
| Eevee texture 2 | 15 new | 4023348 | 7ab9e2dadb0981a6c41053942546cd618027bd25df5d6f3fae64b5e89f15821b |
| Bulbasaur | 12 new | 3883968 | 5dd575db0089aa1f74174847364f91e3a1abaf02c8371438ae73c07e2431699a |

Pikachu old FBX 6100 parsed directly; all 30 cluster bind transforms agree, original weights retained with negligible truncation, four texture images embedded, 4500 triangles. CPU rendered preview exposes incorrect facial materials; do not approve. Source internal paths explicitly reference Pokemon XY and RandomTBush; no redistribution clearance.

New rigs use measured anatomical landmarks and provisional distance-based weights, with authored sinusoidal local-joint test cycles. Eevee source transforms baked and facing normalized; both material variants retained. Bulbasaur eye/bulb assigned to head/bulb joints; provisional materials unchanged. CPU rest-pose and finite-deformation checks on ten poses per candidate passed. GLB chunk lengths, internal buffer bounds and embedded image references checked. CPU textured pose board rendered; not WebGL QA or foot-lock validation. Some poses remain stiff. Rowlet still missing; no claim of six complete species. V0.5 ZIP contains scripts, originals, models, rendered previews and hash manifest. No activation or rights gate change. Capture/commands/powers disabled.

## V0.6 — local grounding and lossless buffer compaction

The earlier Pikachu facial defect was traced to the CPU preview sampler clamping negative UV coordinates. Repeat wrapping restores the source eyes, cheeks and mouth; no material or texture edit. Both Eevee texture variants remain unselected.

All six local animated GLB candidates (five species, two Eevee variants) gained a root-only vertical correction channel in Idle/Walk, with 49 keys each. 1,164 CPU-deformed pose samples (97 per clip) checked; worst sampled residual from the flat reference floor is 0.192 mm. This does not establish horizontal foot-lock, terrain adaptation or finished gait. Original geometry, joint weights, texture bytes, inverse bind matrices and rotation tracks verified unchanged by hashes after removing unused/duplicate buffer views. Five-model total using one Eevee variant: 10,548,856 → 8,543,624 bytes (-19.01%), no polygon decimation. Actual exported poses rendered locally. Chromium refused localhost with ERR_BLOCKED_BY_ADMINISTRATOR; WebGL/gameplay QA not performed.

Rowlet candidate fetched as bytes through GitHub connector at Pokemon-3D-api/assets@429de1288cea0d43f5b4f56305d2276e94239d65 models/opt/regular/722.glb; Git blob SHA 3b4d67c36b64972b142566781f9f3cb17aa48737, 283032 bytes, one mesh, zero skins/clips, required Draco/WebP. Embedded metadata credits JoaquínM, CC BY 4.0; original Sketchfab page unavailable, character rights unconfirmed. Could not transfer the file into local conversion environment. Not included in review pack. Rig and Idle/Walk/Fly remain outstanding.

Local V0.6 pack preserves sources and previous candidates, includes corrected preview, grounded review GLBs, scripts and manifest-review-v06.json. No restricted binaries committed, no public or private activation, no change to rights gate, capture or live NPC population. Bulbasaur remains 54656 triangles and provisional teeth/claws.

## V0.7 — Rowlet supplied, six-species review pack

User supplied the previously researched 722.glb. Exact SHA-256 e39974c02543c13a476f9399a5fa52fc71760bb263a75b01fd2ef5eeac0882c5, Git blob 3b4d67c36b64972b142566781f9f3cb17aa48737, 283032 bytes. Embedded author JoaquínM and CC BY 4.0 metadata, original source page still unverified; character rights not cleared. Actual Draco geometry decoded using the official Three.js r160 JS decoder: 20785 vertices, 37810 triangles, bounds approximately ±0.702 X, ±1 Y, ±0.736 Z, three 1024x1024 WebP textures. Original source has zero skins/clips. Connected-component inspection and projections show a compact folded-wing silhouette.

Local review GLB rowlet-rig-review.glb: 802996 bytes, SHA-256 d301f9c6ca7b6b9b6af11e5031993932779836cd256af289b72ce7720f172e03. Seven experimental joints, quantized two-influence weights derived from decoded source vertex order (FNV32 52627549), 49 keys/clip, Idle/Walk/Flutter. All 147 sampled deformations on decoded source finite. Original compressed geometry, texture bytes and original accessors preserved. Additional skin attributes stored outside Draco extension; Three.js r160 GLTFLoader addPrimitiveAttributes source confirms missing attributes are loaded after Draco. File structure and internal buffer ranges checked; actual WebGL load, textured pose review, horizontal foot contact, full wing extension and Fly remain unverified. Flutter is deliberately not named Fly; server validation still rejects this review candidate for release. No production activation, rights gate bypass, asset hosting, or public binary commit.

The local V0.7 ZIP now includes all six source species, experimental Idle/Walk review candidates, two Eevee material variants, Rowlet original/rig script and local review manifest. Existing five-species review data retained. The remaining work is actual visual and flight QA, source rights verification and authorized private hosting; public Pages solo remains unchanged.

## V0.8 — shared behavior implementation (no asset activation)

Implemented server-authoritative route progress and reactions for six optional species in the global NPC runtime. Per-species curiosity/panic/dragon thresholds and retreat speed; idle, patrol, observe, alert, flee and recover. Server receives existing authenticated room positions and emits encounter records only when a validated private pack exists. Client revalidates the exact server layout against current local terrain/colliders and interpolates on the validated route rather than cutting corners. Missing/stale snapshots hide encounters. Public solo does not gain assets, map markers or invites. Excluded encounters from the reactive combat registry. Idle/Walk are reused; flee is faster walking, not a finished running animation. No new sound, capture, ownership, attack, powers or full Rowlet flight.

Checks from current repository source: 36,000 authoritative poses and 36,000 interpolated poses remain within all twelve territories on synthetic terrain, six states exercised; current analytical Palancar layout resolves twelve slots and passes repeat validation (16 source modules evaluated). This is not browser QA or proof of exact loaded terrain; client rejects a layout if the actual sampled terrain differs or a collider blocks the path. V0.7 binary candidates are unchanged and not hosted. The Rowlet still lacks verified Fly; all release/licensing gates remain intact. Actual browser multiplayer parity and authorized private asset deployment remain outstanding.


## V0.9 — personal on-device activation path
Explicit user requested activation. Added a solo-only opt-in local file workflow (`?localEncounters=1`, Palancar). Select the personal `ELEA-Pokemon-Local-V08.elea-pack` on entering. Format ELEAPKM1 + six exact V0.7 review GLBs, 9,346,628 bytes, independently SHA-256 checked before parsing; no asset bytes uploaded, hosted, or committed. One Eevee material variant (texture1) chosen provisionally to avoid duplicates. Rowlet walks only; Flutter is not promoted to Fly. All twelve actors attach through the shared NPC runtime, using the existing local terrain validation and shared reaction simulation. Nothing changes without the explicit file selection and opt-in URL, and no public encounter marker is added. Hosted authenticated pack still requires rights clearance and verified Fly; local review does not set rightsCleared or server authorization. Actual browser and deployment checks remain distinct. Local file selection per entry (not persisted).


## Hosted activation correction
User rejected file selection and requests automatic presence in Pages solo and Render solo/online. Replaced local picker with proximity-based same-origin hosted release loader, and added Render startup loader for the identical release. The default release manifest is explicitly disabled: no redistribution permission has been established, no binaries published. A fully authorized manifest and exact matching pack are required; all six models are verified before solo attachment, Rowlet ground-only for this review revision. The existing private loader remains separate. No claim of live activation or visual QA.


## Owner-requested public delivery — 2026-12-02
User explicitly requests publishing and integrating the supplied Pokémon in Pages and Render, for personal use, after warning that Pages files can be downloaded publicly. This replaces the prior private-only configuration for this exact V0.7 pack. It does NOT establish permission from IP holders or model authors. No rightsCleared fields are asserted. Exact hashes only; no generic permission change to other assets. Manifest is AWAITING_BINARY until the existing 9,346,628-byte pack.bin is uploaded. Neither private Saphira nor other private assets are affected. User supplied source archives and previously approved selection; animation visual QA remains pending. The current environment can write text commits but cannot transfer local binary files to GitHub (direct git network DNS unavailable; connector accepts inline data but no local file handoff). Actual binary publication and live host QA remain pending. Upload only if entitled to redistribute the files.
