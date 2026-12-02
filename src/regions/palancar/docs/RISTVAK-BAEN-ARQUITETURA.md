# Ristvak’baen — arquitetura, pesquisa de 02/12/2026
Estado: pesquisa e proposta de direção; aguardando aprovação explícita. Nenhuma geometria final, asset ou pouso integrado nesta etapa.

## Cânone
Eragon, Dragon Tales: Vrael refugiou-se em Utgard após ser ferido e foi derrotado ali por Galbatorix. Therinsford: montanha monolítica escura, cume ultrapassando as nuvens (corrige a lacuna do dossiê UTGARD-MATERIAIS-CANDIDATOS), ravinas nevadas, torre com pináculo deteriorado no cume, único acesso ao topo por voo. Edoc’sil significa Inconquistável, Ristvak’baen Lugar de Tristeza. Eldest, Arrow to the Heart e A Brief History of Alagaësia: construída pelos elfos para os Cavaleiros vigiarem o rei exilado Palancar. A narrativa de Brom situa a antiguidade do posto desde a fundação dos Cavaleiros, enquanto Eldest associa sua construção ao exílio de Palancar; não fixar uma data conciliatória inventada. Não se conhece planta, material exato, altura, ornamentação, mecanismo de pouso ou disposição interna. A edição ilustrada oficial (https://www.paolini.net/2023/03/13/illustrated-edition/) não forneceu imagem identificada desta torre na pesquisa pública realizada.

## Referências reais, apenas inspiração, sem reutilização de imagens
- Torre di Santa Maria, Suíça, torre pentagonal do século XIII, 18 m, sobre rochedo, circulação vertical em quatro pisos: https://www.graubuenden.ch/en/attractions/torre-di-santa-maria-xiii-sec
- Bergfried, silhueta de vigilância com telhado alto: https://burgen-pfalz.com/bauelemente/der-bergfried/
- Não importar arquitetura defensiva humana como cânone élfico.

## Modelos avaliados
- Tevy Round Tower v2, CC0, 10.3 x 26.25 x 10.3 m, GLB LOD0 10.030 tri / 2,5 MB; LOD1 5.570 / 745 KB; LOD2 1.548 / 135 KB; portas laterais. Fonte https://tevy.dev/models/round-tower ; preview https://tevy.dev/models/round-tower/v2/preview.webp. Silhueta compatível, mas íntegra, telhado completo, acessos a muralhas inexistentes em Utgard, interior não verificado. Não integrar como está.
- Tevy Wizard Tower v1, CC0, 8.58 x 21.61 x 8.58 m, GLB LOD0 13.408 tri / 1,2 MB; LOD1 8.700 / 464 KB; LOD2 4.982 / 169 KB. Fonte https://tevy.dev/models/wizard-tower ; preview https://tevy.dev/models/wizard-tower/v1/preview.webp. Rejeitada: casa de mago habitada, telhado curvo, enxaimel e luz nas janelas, não uma ruína dos Cavaleiros.
- Sketchfab Ruined Tower (Cianon, CC BY indicado na busca) e kovacsi0907: páginas não acessíveis na verificação direta, licença/dimensões/triângulos/interior não verificados; não usar.
- Sem download de GLB, portanto topologia, UV, canais, eixos, hierarquia, interiores, pivô e loaders não inspecionados nesta etapa.

## Material candidato
- Medieval Blocks 03 — Rob Tuytel, CC0, tile 2 m, pacote 4K 64,8 MB (não orçamento de runtime). https://polyhaven.com/a/medieval_blocks_03 ; https://cdn.polyhaven.com/asset_img/primary/medieval_blocks_03.png?height=780 . Recomendado para alvenaria antiga cuidadosamente aparelhada.
- Stone Brick Wall 001 — Dimitrios Savva (foto), Rico Cilliers (processamento), CC0, tile 2,5 m, pacote 4K 72,23 MB. https://polyhaven.com/a/stone_brick_wall_001 ; https://cdn.polyhaven.com/asset_img/primary/stone_brick_wall_001.png?height=110&quality=95&v=7b3d2c23 . Alternativa mais rugosa e escura.
- Preferir um único material 1K (albedo, normal GL, roughness), orçamento inicial 4 MiB transferidos, medir antes de publicar; sem displacement físico. Tamanho real 1K ainda desconhecido.

## Proposta interpretativa — aguarda aprovação
Geometria original: torre única de planta octogonal ou circular afacetada, fuste esguio, pináculo parcialmente quebrado mas legível à distância, aberturas estreitas, cantaria refinada, frisos discretos, ruína assimétrica, sem luz artificial ou ocupantes. Alvo inicial 24–28 m de altura e 8–10 m de largura, condicionado a fundação, visada e circulação reais. Dois pisos seguros, escada interna e nível superior parcialmente destruído; sem trono, tesouro, combate, fantasmas ou narrativa inventada. Pouso natural próximo, só por voo, sem atalho direto ao cume; validar largura real da Saphira, desnível, rota a pé, colisores, câmera e paridade desktop/mobile/online. Não assumir que a torre é habitada.

## Estado técnico
HEAD observado edabca7de6e6d5d65f620b1bf355cec9270bcf85. utgard-review.js ainda contém volume técnico 3 m de largura, 15 m de fuste e 6 m de pináculo; NÃO é medida de design. surveyUtgardLanding usa raio provisório 5,8 m, pouso desabilitado. Substituir o volume apenas após aprovação de direção, inspeção da fundação na nova largura e validação da rota. Preservar destinos 12, 22, 23, 24, e o runtime global. Orçamento inicial de geometria original: <= 30 mil triângulos LOD0, <= 3 mil LOD distante; medir não presumir. Carregar por proximidade, descartar ao sair. Não declarar pronto sem QA WebGL e inspeção real.
