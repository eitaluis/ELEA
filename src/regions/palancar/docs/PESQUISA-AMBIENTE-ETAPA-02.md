# Pesquisa visual — ambiente e Saphira (etapa 02)

**Estado:** opções pesquisadas, prévias reais apresentadas e cinco assets ambientais aprovados e integrados por URLs versionadas/pinned. Os arquivos binários permanecem hospedados na origem Tevy; não foram copiados para o repositório.
**Cânone textual:** em *Eragon*, “Palancar Valley”, o vale é tan/sandy, com grama morta ondulando; o povoado fica perto das Cataratas de Igualda e o Anora percorre o vale. A Espinha é descrita como floresta antiga, com árvores altas, casca quase negra e agulhas escuras. A vista do capítulo ocorre um pouco depois do meio-dia; não existe levantamento métrico das montanhas no livro.

## Candidatos ambientais

| Função | Candidato | Dados publicados | Avaliação |
|---|---|---|---|
| Árvores | [Norway Spruce](https://tevy.dev/models/norway-spruce) | 20,59 m; 41.432 tris; 4,5 MB; 3 LODs; CC0 | Boa conífera-base para bordas de floresta; precisa de variação de idade/forma para representar a mata antiga. |
| Capim | [Wild Grass Clump](https://tevy.dev/models/grass-clump) | 4.916 tris; 862 KB; 3 LODs; CC0 | Tufo com pontas verde-palha e espigas, bom para dispersão. |
| Capim denso | [Meadow Grass Patch](https://tevy.dev/models/meadow-grass-patch) | 11.024 tris; 907 KB; 3 LODs; CC0 | Patch de 40–70 cm com hastes secas; usar em áreas localizadas com instancing e LOD. |
| Solo principal | [Meadow Ground](https://tevy.dev/materials/meadow-ground) | 2 × 2 m; KTX2 PBR; 2K 5,7 MB / 1K 1,5 MB; CC0 | Melhor adequação à mistura de erva seca, palha morta e solo aparente do vale. |
| Solo exposto | [Desert Sand](https://tevy.dev/materials/desert-sand) | 4 × 4 m; KTX2 PBR; 1K 1,5 MB; CC0 | Areia quente com ripples suaves; complementar em zonas descobertas. |
| Floresta | [Spruce Forest Floor](https://tevy.dev/materials/forest-floor) | 2 × 2 m; KTX2 PBR; 1K 1,5 MB; CC0 | Humus, agulhas, musgo e galhos; transição da vila à mata/Spine. |
| Rocha | [Granite Rock Face](https://tevy.dev/materials/granite-rock) | 2 × 2 m; KTX2 PBR; 1K 1,4 MB; CC0 | Granito envelhecido, líquen e musgo para afloramentos e penhascos. |
| Estrada | [Forest Gravel Road](https://tevy.dev/materials/dirt-road) | 4 × 4 m; KTX2 PBR; 1K 1,5 MB; CC0 | Dois rastros e faixa central gramada; avaliar para estrada rural, não assumir que é cânone. |
| Horizonte | [Forested Mountain Ridge](https://tevy.dev/models/mountain-ridge) | 4 km de extensão; 39.999 tris; 1,4 MB; 3 LODs; CC0 | Candidato principal a cordilheira de meia distância, 1–5 km, com crista rochosa e floresta inferior. |
| Pico distante | [Alpine Mountain Peak](https://tevy.dev/models/mountain-peak) | 3,2 km de largura; 39.999 tris; 2,1 MB; 3 LODs; CC0 | Neve e scree nos picos; só usar ao fundo se a leitura espacial/época permitir. |
| Horizonte circular | [Mountain Horizon Ring](https://tevy.dev/models/mountain-backdrop) | 2.304 tris; 729 KB; 3 LODs; CC0 | Três camadas de montanhas com perspectiva baked. Preview específico não abriu; não recomendo selecionar até inspeção real. |
| Céu diurno | [Scattered Cumulus](https://tevy.dev/skies/scattered-cumulus) | HDR 2048×1024; 126 KB; 1K 42 KB; CC0 | Preview real de céu azul e cumulus; candidato mais alinhado à passagem clara do vale. |
| Céu minimalista | [Clear Noon](https://tevy.dev/skies/clear-noon) | HDR 2048×1024; 41 KB; 1K 16 KB; CC0 | Azul profundo e horizonte hazy; alternativa mais leve, sem nuvens. |
| Golden Hour | [Golden Hour](https://tevy.dev/skies/golden-hour) | HDR 2048×1024; 118 KB; 1K 40 KB; CC0 | Sol a 5°; bom para nascer/pôr do sol, não para a vista pouco depois do meio-dia. |

## Saphira — candidato de base anatômica

[Fire Dragon — Vinish.dev](https://vinish.dev/free-3d-models/dragons) · [preview original](https://vinish-models.pages.dev/dragons/fire-dragon.webp)

- Licença CC BY 4.0, exige atribuição e declaração da recoloração.
- GLB de 3 MB, 68.041 triângulos, 7,99 × 8,18 × 3,80 m.
- Rig e clips Idle, Walk, Fly, Roar e Attack.
- Dragão ocidental quadrúpede com asas membranosas, cauda longa e espinhos.
- Não é Saphira pronta: vermelho/laranja deve ser adaptado para azul-safira; conferir proporção jovem, cabeça, chifres, espinhos, hierarquia, pivô e animações. A aprovação seria apenas da base para teste/adaptação, não da aparência final.

## Composição técnica proposta

- Meadow Ground 1K como solo principal; Desert Sand 1K apenas nas clareiras mais descobertas.
- Wild Grass Clump + Meadow Grass Patch em instancing, com LOD1/2 a distância.
- Norway Spruce nas bordas, com variação de rotação/escala e LOD.
- Forested Mountain Ridge no horizonte de Palancar/Spine; Alpine Mountain Peak só na camada mais distante se necessário.
- Granite Rock Face em rochas/penhascos; manter colisores independentes.
- Scattered Cumulus como primeira escolha de céu diurno.
- Assets GLB/KTX2 serão testados no Three.js 0.160.0 com GLTFLoader/KTX2Loader/MeshoptDecoder antes de integração; escolher 1K no mobile e LOD1/2 distante.

## Gate

- [x] Cânone e limites de inferência revisados.
- [x] Páginas originais e licenças consultadas.
- [x] Previews reais apresentados na conversa.
- [x] Aprovação dos assets ambientais: Norway Spruce, Wild Grass Clump, Meadow Ground, Spruce Forest Floor e Forested Mountain Ridge.
- [ ] Aprovação de Saphira como base de teste.
- [ ] Validação técnica dos arquivos binários no runtime atual.
- [x] Integração por URLs remotas pinned, com GLTFLoader/KTX2Loader/MeshoptDecoder e LOD desktop/mobile.
- [ ] QA visual/físico em navegador desktop/mobile; integração no código ainda não significa inspeção visual ou aprovação final.

Os cinco assets ambientais aprovados foram referenciados pelo caminho original e versionado da origem Tevy, com licença CC0 1.0. Nenhum binário externo foi copiado para o repositório. Saphira permanece apenas como candidato pesquisado, sem aprovação ou integração.
