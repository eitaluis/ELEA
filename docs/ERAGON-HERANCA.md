# Eragon — final de Herança (direção aprovada em 02/12/2026)
## Escopo e decisões
- Personagem global: aparência pós-Agaetí Blödhren, versão de fim de Inheritance. A região continua em seu período atual; esta combinação é adaptação de produção, não cronologia literal.
- Usuário escolheu exclusivamente Medieval Clothing Free, Red_Ilya, para Eragon. Não alterar roupas, corpos, modelos, rotinas ou população dos NPCs masculinos e femininos.
- Inventário: desenvolver espada Brisingr, arco, aljava, Aren e equipamentos removíveis. Zar’roc mantém apenas sua função de teste existente. Não alterar o perfil de combate, controles ou conceder automaticamente itens sem modelo.
## Figurino escolhido
Origem: https://sketchfab.com/3d-models/medieval-clothing-free-4df74f937a074e8daa9b512dc600422e
Autor Red_Ilya; 24.996 triângulos, 13,8k vértices, 4 mapas PBR 2K (base color, metallic, normal, roughness); listagem pública CC Attribution. O arquivo original ainda não está disponível nesta sessão; confirmar versão exata da licença, conteúdo, dimensões, peso e rig antes de redistribuir. Download autenticado: https://sketchfab.com/developers/download-api/downloading-models . Não confundir com Medieval Peasant Outfit Free e7aa183, que é o modelo atual.
Direção de produção: azul profundo/petróleo, couro natural, detalhes discretos; adaptar o asset escolhido exclusivamente a Eragon. Primeiro preservar o rig atual e suas animações; transformação anatômica em etapa separada com novo rig/retarget somente se necessário. Validar assinatura de rig (src/core/rig-compatibility.js), WeaponR/Hips, montaria, locomoção, combate, roupa em poses e orçamento de textura. Nenhum asset novo foi publicado.
## Evidência literária e referências
- Eragon, Discovery: jovem de 15 anos, olhos castanhos e sobrancelhas escuras. Eldest, The Gift of Dragons: transformação com face angulosa, orelhas afiladas, olhos oblíquos, pele clara, mandíbula mais forte e rosto mais largo do que elfos. Sem antigas cicatrizes. Não fixar idade exata no fim sem cronologia completa.
- Brisingr e Inheritance não estão disponíveis integralmente nos arquivos do projeto. Material oficial complementar: https://www.paolini.net/2016/03/02/encyclopedia-alagaesia-rhunon/ ; https://www.paolini.net/art/paolini-artwork/ (desenhos do próprio autor de Brisingr e Aren, referência visual, não licença de redistribuição).
- Cinturão de Beloth não entra como equipamento inicial; estado final do amuleto dos anões ainda requer revisão do livro. Não apresentar capa, paleta ou armadura selecionável como descrição textual exata.
## Aquisição de equipamentos
- Brisingr: base candidata Medieval fantasy sword de Aren Boada, 1,4k tri, espada/bainha, CC Attribution indicada. https://sketchfab.com/3d-models/medieval-fantasy-sword-60d045b447d341879cb43a19edd9b6f3 . Não é a espada canônica; requer revisão do desenho oficial e prévia da adaptação antes de publicação.
- Arco: Elite Archer Bow de Gw1p, 1,3k tri, albedo/metallic/normal, CC Attribution indicada. https://sketchfab.com/3d-models/elite-archer-bow-17c6d053475c42589d71c34a48b08931 . Aljava e flechas: candidato técnico panarth, https://sketchfab.com/3d-models/low-poly-medieval-weapons-free-pack-24db2937c7b947f7917674a617661219 ; aparência e licença exata ainda a validar.
- Aren: proposta de desenho original guiada pela arte oficial; apresentar prévia real antes de modelar final. Amuleto: confirmar cânone. Armadura: pesquisa e aprovação de modelo pendentes.
## Implementação técnica desta etapa
Catálogo de preparação em src/core/rider-inventory-catalog.mjs, exposto em RiderInventory.snapshot().catalog. Itens pendentes nunca são concedidos ou equipados; propriedade e equipagem do item de teste existente permanecem inalteradas. O catálogo ainda não é uma interface jogável nem um novo inventário funcional. Não altera o HUD, assets, física ou NPCs.
Testar: node tests/rider-inventory-catalog.test.mjs. Próximos gates: fonte original, ajuste/QA do GLB, prévia de cada equipamento, conexão do inventário ao runtime e revisão visual desktop/mobile.

### Interface V1
O catálogo acima foi preservado e conectado ao modal global de inventário. Itens iniciais de Discovery foram adicionados como entradas pendentes, não como concessão. A interface de seleção já está implementada; Zar’roc permanece o único equipamento de teste. Ver [INVENTARIO.md](INVENTARIO.md).

### Novo figurino — candidato técnico
FBX original do usuário, 24.996 triângulos de roupa, 56.332 total; GLB 12,7 MB. Rig 22218e7c e dados Idle/Walk/Run preservados. Rosto e anatomia ainda não alterados. Inspeção de pose estática local; movimento, montaria, combate e mobile pendentes. NPCs preservados.

Validação GitHub Actions 47016025517: rig e inverse bind preservados, malha do corpo inalterada, curvas de animação byte a byte idênticas, pesos normalizados; arquivos GLB de NPCs intactos. Integração exclusiva ao personagem global Eragon, sem alteração das rotinas, do inventário ou dos controles. Publicação e inspeção visual em jogo são etapas distintas.
