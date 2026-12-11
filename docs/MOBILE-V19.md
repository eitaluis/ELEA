# ELEA mobile V19
Entrada mobile com menu compacto, câmera de Eragon separada do direcional e
movimentos de locomoção do Carter (ver atribuição específica). O modo solo
privado mantém a Saphira V7 original, validação exata dos bytes, rig e convite.
A importação das duas texturas JPEG usa uma por vez, com o mesmo limite anterior
de 1024 px. O trabalho evitado é o pico de abertura, não um novo visual.
A solução usa faixas de terreno com os mesmos vértices/triângulos, agrupamento de
molduras opacas imóveis, células de objetos e nível de detalhe dos seixos apenas
à distância. Seixos derivados de Rock Moss Set 01, Kless Gyzen / Poly Haven
(<https://polyhaven.com/a/rock_moss_set_01>), CC0, glTF 1K MD5
75113cc1c21806cca5d8badad4737af7, binário MD5 207a51c9f56d34732e9814bbf9cc07b1.
Os índices distantes são calculados com meshoptimizer 0.25.0 (ferramenta MIT
somente na geração), mantendo as posições, o material e as texturas originais.
Modo móvel solo privado opcional: visualMobile=nitido. Após o início na escala
leve, sobe a escala de desenho para 0,68 e o campo de visão renderizado de 350 m
a 525 m. Não muda o atlas, colisões ou rotas. Retire o parâmetro para o modo
leve. WebKit emulação iPhone validou esta comparação, não aparelho físico.
