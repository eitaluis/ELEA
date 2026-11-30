# Pipeline de pesquisa e construção — ALAGAESIA / ELEA

Este é o procedimento obrigatório para qualquer elemento que apareça no mundo: terreno, rio, montanha, árvore, casa, interior, objeto, textura, personagem, criatura, animação, luz, partícula, áudio espacial ou interação.

## 00 — Identificar o elemento e o escopo
- Definir exatamente o que será construído e em qual repositório.
- Identificar dependências, vizinhos, escala e impacto no mundo.
- Verificar se o elemento já existe em uma versão aprovada de outro repositório. Reutilizar a fonte de verdade em vez de duplicar.

## 01 — Livro primeiro
- Pesquisar as passagens relevantes nos livros e materiais oficiais.
- Conferir contexto anterior e posterior, não apenas uma ocorrência de palavra.
- Registrar livro, capítulo/página quando possível.
- Separar: cânone textual, cânone visual/editorial, referência histórica, arte de fãs e interpretação de produção.
- Registrar o que a fonte não determina: forma, cor, tamanho, posição, material ou comportamento.

## 02 — Pesquisa visual
Ordem preferencial:
1. Christopher Paolini e materiais oficiais do universo.
2. Editora e ilustradores oficiais/creditados.
3. Referências históricas, arqueológicas, arquitetônicas e naturais confiáveis.
4. Artistas independentes e fan art, claramente identificados como não oficiais.

Cada imagem precisa indicar o que ela sustenta e o que não comprova.

## 03 — Pesquisa de assets reais, código e materiais
Pesquisar GitHub, Poly Haven, ambientCG, Sketchfab, Blender/OpenGameArt e fontes compatíveis.

Para cada candidato, verificar:
- página original, autor e licença explícita;
- arquivo, tamanho, formato, dimensões e orientação;
- malhas, hierarquia, UVs, materiais e texturas;
- triângulos, rig, ossos e animações quando houver;
- compatibilidade Three.js, loaders, CORS e dependências;
- custo de memória, draw calls e uso em mobile;
- adequação ao cânone e à direção visual;
- transformações necessárias e limitações.

Não escolher um asset apenas por ser gratuito. Rejeitar modelos com linguagem visual incompatível. Licença não confirmada significa asset não aprovado para integração.

## 04 — Painel visual e aprovação obrigatória
Antes de qualquer download, criação, alteração ou integração:
- apresentar imagens/previews reais dos candidatos;
- mostrar páginas originais e visualizador 3D quando disponível;
- comparar proporção, forma, material, escala, rig, animação, licença e custo;
- apresentar recomendação e incompatibilidades;
- aguardar aprovação explícita do usuário.

Pesquisa não é aprovação. Não baixar, modelar, substituir, alterar ou commitar asset visual novo antes do aceite explícito.

## 05 — Integração após aprovação
- Integrar apenas a opção aprovada.
- Manter o asset original e suas licenças conforme as condições da fonte.
- Salvar o arquivo na pasta correta, sem Base64 dentro de HTML/JS.
- Criar/atualizar ficha em `assets/manifest.json` e documento de pesquisa da peça.
- Ajustar escala, eixos, pivô, materiais, texturas, UVs, LOD e compressão.
- Implementar collider e interação coerentes.
- Manter o mesmo asset no desktop e mobile.

## 06 — QA visual e técnico
Inspecionar o elemento no ambiente real, não apenas isolado:
- frente, lados, costas e ângulos de jogo quando aplicável;
- escala relativa ao Eragon, portas, mobiliário, árvores e terreno;
- contato físico, clipping, colisões e navegação;
- materiais, iluminação, sombras, transparência e legibilidade;
- desktop e mobile em paisagem;
- carregamento, erros, FPS, memória e estabilidade.

## 07 — Estados de conclusão
Registrar separadamente:
1. pesquisado;
2. referências/previews apresentados;
3. aprovado pelo usuário;
4. integrado;
5. testado tecnicamente;
6. inspecionado visualmente;
7. aprovado visualmente.

Não declarar uma fase posterior com base apenas na anterior.

## 08 — Conversas separadas
Cada conversa fica responsável por uma peça ou grupo delimitado. Antes de alterar:
- ler o README, a arquitetura ELEA e o contrato de cenas;
- ler o dossiê e checklist da localidade responsável;
- confirmar a versão atual do asset e os arquivos afetados;
- atualizar o checklist e a proveniência;
- não duplicar runtime nem modificar ativos compartilhados sem coordenar a fonte de verdade.
