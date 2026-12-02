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