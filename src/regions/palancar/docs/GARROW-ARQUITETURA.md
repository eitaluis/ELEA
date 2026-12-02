# Garrow — preparação arquitetônica, prévia de escala e candidatos

Recorte: início de Eragon, Palancar Valley; Eldest, Roran complementa apenas a geografia. Casa caiada, telhado de shingles, chaminé de tijolos, varanda fechada com lenha/ferramentas, piso de tábuas, mesa antiga, fogão a lenha, utensílios na parede e segunda porta para o resto da casa. Celeiro opaco a 100 pés, com baias, carroça, dois cavalos Birka/Brugh, galinhas, vaca; sem porco nesse ano. Poço, olmos e capim alto. Não misturar a destruição posterior. Dimensões e distribuição interna são interpretação, não cânone.

Direção proposta (aguarda aprovação específica): casa original inspirada em arquitetura vernacular tcheca/romena, celeiro de madeira envelhecida. Referências fotográficas, não assets a incorporar: https://www.nmvp.cz/pro-media/tiskove-zpravy/investicni-aktivity-v-narodnim-muzeu-v-prirode-pokracuji-i-v-letosnim-roce1 ; https://etnomon.cimec.ro/index.asp?ID=D393609F6D5C40E2817754A9293F5EDF ; https://www.brancastletours.com/where-to-stay-bran-castle/ .

Candidatos, não baixados:
- https://polyhaven.com/a/white_plaster_rough_01 — Rob Tuytel, CC0, 8K original, tile 1 m, 64,59 MB pacote exibido; analogia visual da cal, não material histórico comprovado.
- https://polyhaven.com/a/wood_planks_grey — CC0, 8K original, madeira cinzenta para celeiro e peças de shingles modeladas; autor/peso final a confirmar.
- https://polyhaven.com/a/red_brick — CC0, 16K original, chaminé; autor/peso final a confirmar.
- https://vinish.dev/free-3d-models/broadleaf-trees — Elm Tree, vinish.dev, CC BY 4.0, GLB 708 KB/13.180 triângulos/12,21 × 13,68 × 15,08 m, nós trunk/leaves conforme fornecedor; requer ajuste visual de fim de outono, crédito, inspeção de binário e LOD.
Licença Poly Haven: https://polyhaven.com/license. Planejar mapas 1K mobile/2K desktop e medir payload real. Nenhum download ou integração de asset novo antes da aprovação.

Implementação técnica: garrow-preview.js, ativação explícita por ?garrowBlockout=1, linhas de volumes temporários próximas ao jogador, sem colisão ou alteração do jogo normal. Casa 9×7 m, celeiro 10×8 m, varanda 1,8 m de profundidade, poço apenas reserva; posições/dimensões não canônicas. Teste de 73 condições numéricas de altura, margem do rio, distância do celeiro e parsing JS. Sem QA WebGL. Não considerar a fazenda construída; arte, interiores, pisos/colisores, cultivos, olmos, fauna e NPCs pendentes.


## Implementação aprovada
Casa, varanda fechada, celeiro, poço, caminho, mobiliário inicial e portas de abertura única integrados em `garrow-farm.js`. Arquitetura procedural original conforme aprovação; dimensões interpretativas. Pisos e terreno nivelados. Texturas Poly Haven autorizadas solicitadas sob demanda via API oficial (1K/2K); fallback sem mapa; CORS/peso real não verificados. Elm Tree by vinish.dev, CC BY 4.0 — recoloured; quatro instâncias, download e LOD pendentes de QA. Interior inicial, poço estático, sem novos NPCs/animais. Atalhos técnicos declarados pela localidade. 739 verificações de fundações, pontos e distância entre edificações, parsing JS. WebGL pendente.
