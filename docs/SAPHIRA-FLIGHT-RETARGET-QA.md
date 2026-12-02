# Saphira H12 — retarget de voo (02/12/2026)

Estado: prévia técnica privada, não aprovada visualmente, não integrada ao runtime, sem deploy. SilverSet é referência de comportamento, não fonte de código ou assets. AFK.ai Dragon, CC0 informado pelo autor (https://afk.ai/auto-rig/dragon), GLB fornecido pelo titular: 2.282.292 bytes, SHA-256 b949b8c2964a91bf593db0a6c15d3dceafe7b2e516b423fe1a9d4b9a7095dd47.

H12 original fornecida: 23.189.092 bytes, SHA-256 5cc1d8cf346113ccc73a23eaeebb57cd64d2dd0c673b1250cc9871bdb4205f12, coincide com manifesto privado. 350 articulações e 13 clipes de poses/transições, nenhum Fly. nativeFlightClip retorna null para original. AFK tem 100 articulações e 19 clipes além da pose. Eixos de avanço +Z e -Z respectivamente; esquerda anatômica X positivo em ambos. Retarget de deltas de rotação relativos a Fly Glide sobre Flight_Pose, com compensação de eixos e hierarquia e ganho conservador; 48 ossos mapeados, 56 tracks de rotação por clipe. Sem alterar bind, malhas, materiais, texturas, translações, escala ou 13 clipes existentes. 237 amostras a ~30 Hz, quaternions unitários/finitos, fechamento angular 0°. Skinning CPU e inspeção de prévia privada, não WebGL/PBR completo.

| Clipe QA | Origem | Duração | Razão máxima de comprimento de aresta vs Flight_Pose |
|---|---|---:|---:|
| Fly | Fly Flap | 0,75s | 2,291 |
| AFK_Glide | Fly Glide | 2s | 1,202 |
| AFK_Bank_Left | Fly Glide Left | 2s | 1,364 |
| AFK_Bank_Right | Fly Glide Right | 2s | 1,477 |
| AFK_Hover | Fly Hover | 1s | 2,057 |

Flap/hover exigem correção de estiramento localizado de membranas; pontas descem ~8,7 m abaixo da origem, não usar perto do terreno sem tratamento. Planagem é primeira candidata. Curvas não são bank físico. Cadência desacelerada somente na demonstração, não no GLB. Mergulho, decolagem, pouso pendentes. Cópia QA local: 18 clipes, 23.466.380 bytes, SHA-256 988d9e2157a545d475c097d06606bf54ad207f3003ee3d5d2def7faa31b104a8. Não substituir binário fixado pelo servidor; não publicar derivados restritos. Nenhuma alteração de asset ou runtime na main. Após aprovação da prévia, refinar membranas e cadência, implementar controlador próprio de voo livre, câmera e física com envelope animado; QA navegador e mobile pendentes.


## V2 — refinamento após avaliação do usuário
O usuário gostou da direção do retarget V1, mas rejeitou o ritmo robótico e as patas pendentes. Cópia privada V2: 23.645.020 bytes, SHA-256 b19bdb71323c649be0e019cf55feada08008887ae4364e1bbb344756dcb261e8. Mantém 350 articulações, malhas, materiais, texturas, bind e os 13 clipes originais. Cinco clipes experimentais refeitos: Fly 2,15 s, AFK_Glide 3,4 s, AFK_Bank_Left/Right 3,2 s, AFK_Hover 2,4 s. Filtragem periódica de rotações, atraso de fase distal, redução de amplitude e postura aérea das quatro patas, sem alterar translações ou comprimentos dos ossos. 435 amostras a aproximadamente 30 Hz; quaternions normalizados e ciclos fechados. Patas dianteiras elevadas ~3,21 m, traseiras ~3,07 m relativamente à Flight_Pose. Extremo inferior do batimento -4,42 m vs -8,68 m na V1. **Limitação:** ainda existem arestas localizadas com razão de comprimento até ~3,18 vs Flight_Pose, sobretudo em torno das juntas recolhidas; não declarar deformação resolvida integralmente. Prévia CPU real de 10 s a 1x, mistura experimental batimento/planagem/curva, comparação lateral. Sem física, inclinação do root, montaria, colisão aérea ou QA WebGL. Animações privadas, não publicar derivado restrito. Não substituir o GLB fixado no servidor. Aguarda avaliação visual do refinamento antes de integrar.
