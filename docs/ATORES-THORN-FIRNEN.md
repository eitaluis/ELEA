# Thorn e Fírnen — seleção e preparação local

Decisão explícita do usuário (03/12/2026): Thorn usa o Red Dragon T01 anterior, não o GLB estático T03; Fírnen usa Black Dragon F02 de 3DHaupt, não a variante STL. Aprovação de modelo-base, não de acabamento visual ou publicação. H12 de Saphira e Eragon permanecem intactos. Não carregar estes atores no mundo narrativo até definir período e região.

## Proveniência e auditoria dos arquivos fornecidos

| | Thorn T01 | Fírnen F02 |
|---|---|---|
| Origem | https://sketchfab.com/3d-models/red-dragon-77e89ab9b88a444cb51339c2ed3959a3 | https://sketchfab.com/3d-models/black-dragon-with-idle-animation-fb0053a2e59b43868e934c239bf4eb36 |
| Autor | Sharksly, atribuição secundária ainda não confirmada na fonte original | 3DHaupt |
| Licença | não confirmada | autor declara uso não comercial/educacional; atribuição CC BY-NC 4.0 indicada por fonte secundária; conferir termos exatos da versão |
| Arquivo fornecido | red-dragon.zip / source/RedDragon.fbx | black-dragon-with-idle-animation.zip / source/ef2da8ba53194e35a4be77969cff3949.fbx.fbx |
| Triângulos do ator | 59.692 (corpo 46.388, olhos 1.056, dentes 12.248) | 37.986, excluindo piso demonstrativo de 12 triângulos |
| Nós FBX LimbNode | 265 (inclui terminais e auxiliares) | 231 (inclui terminais e auxiliares) |
| Movimento | dez stacks com 1 keyframe por curva, nenhuma sequência animada | Scene: 22,458 s, 1.503 curvas, 1.011 variáveis, até 530 keys |
| Texturas | 5 mapas 4096² | 2 mapas do ator 4096², 3 mapas do piso não necessários |

Fonte complementar do próprio criador: https://3dhaupt.com/black-dragon-rigged-and-game-ready-download/ anuncia walk, run, idle, jump, open wings, fly. Esses clips adicionais não estão validados no arquivo fornecido. Não assumir que licença de uma loja alternativa cobre esta cópia. Nenhum FBX ou textura enviado ao Git público.

## Candidatos de âncoras (nomes verificados no FBX; sem teste de pose)

| Função | Thorn | Fírnen |
|---|---|---|
| Tronco/montaria | chest | breast |
| Cabeça | head | head |
| Mandíbula | jaw | confirmar |
| Asas | upperWing.L / upperWing.R | w_C_L / w_C_R |
| Pelve | pelvis | pelvic_2 |
| Cauda | tail1 | tail_1 |

Não inferir offsets de montaria, proporções em metros, eixos de rotação ou boca de fogo a partir do nome do osso. Validar deformação/contato e rest matrices após importação.

## Implementação e QA

- [x] seleção pelo usuário e prévias técnicas anteriores
- [x] leitura binária de geometria, hierarquia, texturas e keyframes dos dois FBXs
- [x] preparação local de auditoria e script Blender para exportação de inspeção, sem execução Blender nesta sessão
- [ ] licença e autorização de distribuição verificadas; não publicar binários enquanto pendentes
- [ ] conversão local GLB, materiais PBR, descarte do piso de Fírnen, revisão de pesos (máximo quatro influências), eixos e escala
- [ ] verde-esmeralda de Fírnen e vermelho-rubi de Thorn, revisão visual real
- [ ] retarget de clips licenciados; preservar rigs e anatomias independentes
- [ ] adaptar runtime global sem copiar H12; âncoras de cavaleiros, fogo, movimento e descarte
- [ ] QA visual de todos os movimentos e montaria em desktop/mobile; confirmar escopo multiplayer e paridade de publicação antes da entrega

Nenhuma modificação de runtime, manifesto de assets ativos, cache, integração ou publicação visual nesta etapa. Não atribuir medidas canônicas ao rig. Brisingr/Inheritance não disponíveis na sessão anterior; não antecipar Fírnen na cronologia de Eragon/Eldest.
