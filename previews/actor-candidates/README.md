# ELEA — prévias reais de personagens (branch isolado)

**Estado:** candidatos técnicos/visuais em revisão. Nada nesta pasta está integrado ao runtime, à cena publicada ou ao branch `main`.

## Por que existe

A cena publicada ainda usa proxies cinza para Eragon, Saphira e habitantes. Esta branch cria arquivos GLB reais de candidatos humanos a partir da tecnologia Ara 3D Gen já aprovada como base técnica de corpo/rig. O workflow produz ZIPs de revisão com GLB, preview, parâmetros e licença; não altera `src/player`, `src/npc` ou `src/main.js`.

## Eragon — recorte do primeiro livro

**Cânone textual confirmado:** 15 anos; olhos castanhos intensos; sobrancelhas escuras; roupas gastas pelo trabalho; faca de caça com cabo de osso; arco de teixo em estojo de pele de cervo; mochila de armação de madeira.

**Interpretação deste candidato:** cabelo castanho escuro, tom de pele, túnica azul de linho, calças e botas são escolhas de prévia, não fatos canônicos confirmados no trecho. O candidato usa uma faca genérica Ara apenas para inspeção de proporção; ela não representa ainda a faca de cabo de osso. O arco, o tubo de buckskin e a mochila de armação ainda precisam de modelagem/seleção própria.

Arquivo de parâmetros: `eragon.json`. Exportação: detalhe médio, rig game Ara (66 juntas nos quatro arquétipos de NPC e 69 em Eragon; confirmado nos GLBs exportados), idle/walk/run.

## População de Carvahall — arquétipos, não personagens finais

- `carvahall-worker-male.json`: homem adulto trabalhador rural.
- `carvahall-villager-female.json`: mulher adulta da vila.
- `carvahall-elder-healer.json`: mulher idosa, arquétipo de curandeira.
- `carvahall-young-woman.json`: jovem moradora.

São amostras para avaliar a qualidade do corpo, rosto, roupa e movimento. Não definem por si só o rosto, a roupa ou a animação final de Horst, Gertrude, Katrina, Sloan ou qualquer outro indivíduo. A roupa de cada profissão continua sendo uma decisão local baseada no livro e sujeita à aprovação.

Exportação dos habitantes: detalhe low, mesmo rig game de 65 ossos e clipes de repouso/caminhada/corrida. A intenção é medir a leitura visual e o custo de crowd em desktop e mobile antes de multiplicar instâncias.

## Saphira — triagem de modelos existentes

Nenhum candidato está aprovado ou selecionado.

1. [Fire Dragon — prévia real](https://vinish-models.pages.dev/dragons/fire-dragon.webp) · [fonte e licença](https://vinish.dev/free-3d-models/dragons). Dragão ocidental quadrúpede, 68.041 triângulos, 3,0 MB, cinco clips, CC BY 4.0. A anatomia geral é a mais próxima dos dois primeiros candidatos analisados, mas a pele vermelha/asas laranja e os chifres são incompatibilidades; não foi recolorido nem alterado.
2. [Ice Dragon — prévia real](https://vinish-models.pages.dev/dragons/ice-dragon.webp) · mesma [fonte/licença](https://vinish.dev/free-3d-models/dragons). É azul-claro, mas tem coroa, cristais, asas congeladas e clava de cristal na cauda — incompatibilidades mais fortes com o texto.

**Direção canônica para comparar modelos de Saphira:** escamas azul-safira, olhos azul-gelo, cabeça aproximadamente triangular, pequenas presas brancas, garras claras, espinhos dorsais e asas membranosas com dedos ósseos. O tamanho precisa respeitar o estágio jovem do primeiro livro; não usar um dragão adulto por conveniência.

## Gate de produção

Nenhum candidato desta pasta pode ser copiado para o jogo até:
1. revisar o GLB real e seus quatro lados/poses em movimento;
2. confirmar a aparência e as adaptações necessárias;
3. aprovar explicitamente o candidato;
4. só então integrar e testar o mesmo modelo no runtime compartilhado desktop/mobile.

Apenas a base tecnológica Ara foi aprovada. Esta branch existe para fornecer material real para a próxima revisão, sem mexer no jogo publicado.


## Exportação concluída — 30/11/2026

Workflow: https://github.com/eitaluis/ELEA/actions/runs/46519995772

Pacote revisado: `elea-actor-visual-candidates`. Foram exportados cinco GLBs com materiais e clips Idle/Walk/Run. Medições extraídas diretamente dos GLBs:

| Candidato | Altura no GLB | Triângulos | Juntas | Materiais |
|---|---:|---:|---:|---:|
| Eragon | 1,73 m | 42.948 | 69 | 19 |
| Worker A | 1,77 m | 41.544 | 66 | 16 |
| Villager B | 1,61 m | 27.664 | 66 | 17 |
| Healer C | 1,59 m | 27.130 | 66 | 18 |
| Young Villager D | 1,52 m | 28.708 | 66 | 17 |

Essas medições são técnicas, não afirmações canônicas. Os GLBs foram exportados e estruturados; ainda falta inspeção visual em tempo real, teste dos clips no runtime ELEA e revisão das roupas/rostos. Saphira não está incluída.
