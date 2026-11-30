# Reinício limpo — decisão de produção

**Data da decisão:** 30 de novembro de 2026

## Decisão

A nova produção de ELEA começa do zero. As versões antigas de CARVAHALL, ELLESMÉRA, TRONJHEIM e quaisquer outras localidades anteriores ficam fora do escopo e fora das dependências do mundo novo.

"Descartar" neste contexto significa não usar seus artefatos como fonte de produção. Os repositórios podem permanecer no GitHub como registro histórico; não serão apagados automaticamente.

## Escopo do que não pode ser reaproveitado

- Terreno, topografia, mapas internos, rios, estradas e limites.
- Casas, interiores, mobiliário, arquitetura, vegetação, rochas e materiais.
- Modelos de Eragon, Saphira, outras criaturas e personagens.
- Texturas, sons, animações, rigs, VFX e shaders específicos.
- Código de cena, controladores, colisões, posições, medidas, câmeras, HUDs e menus locais.
- Decisões artísticas, screenshots, layouts e aprovações visuais anteriores.

## O que pode existir como princípio técnico

Podem permanecer apenas princípios abstratos de engenharia, como separação modular, carregamento sob demanda, medição de desempenho e compatibilidade desktop/mobile. A nova implementação deve ser escrita, pesquisada e validada dentro do ELEA, sem importar o código anterior.

## Exceções

Nenhum artefato legado é exceção automática. Para reconsiderar qualquer item, será necessário:
1. identificar o item e sua fonte original;
2. repetir a análise de licença e compatibilidade;
3. apresentar prévia real e comparação;
4. obter aprovação explícita do usuário;
5. registrar a nova decisão e proveniência.

## Correção registrada

O primeiro bootstrap do ELEA chegou a importar os GLBs antigos de Eragon e do dragão. Essa dependência já foi retirada. O runtime agora usa somente silhuetas de teste neutras; os modelos finais serão selecionados novamente.
