# Pesquisa inicial de atores — Eragon e Saphira

**Estado:** candidatos pesquisados e apresentados; nenhum modelo aprovado, baixado ou integrado.  
**Regra clean-slate:** não reutilizar GLBs, animações, materiais, poses ou decisões dos projetos históricos CARVAHALL/ELLESMÉRA/TRONJHEIM. Este documento registra candidatos novos.

## 1. Eragon — candidato de geração: Ara 3D Gen

Fontes:
- Página: https://ara3dgen.com/
- Documentação de personagens: https://ara3dgen.com/docs/characters/
- Exportação: https://ara3dgen.com/docs/exporting/
- Termos: https://ara3dgen.com/terms/

Dados verificados:
- Ferramenta de criação de humanos realistas; corpo, rosto, idade, altura, cabelo, roupas e acessórios são configuráveis.
- Três níveis de detalhe: low (aprox. 25–50 mil triângulos vestido), medium (aprox. 45–65 mil), high (aprox. 130–170 mil).
- Exporta GLB com rig e animações; idle, walk e run estão disponíveis na geração padrão. O esqueleto de jogo pode ser exportado com 65 ossos.
- A biblioteca tem adolescentes de 13 a 15 anos. A coleção também oferece peças separadas, incluindo túnica sem mangas, túnica woven, calças largas e botas de couro.
- A página oficial declara uso pessoal e comercial; os dados de personagem MakeHuman são CC0 e o código Ara é MIT.

Limitações:
- Não há um traje completo que seja comprovadamente o figurino canônico de Eragon. Montar um conjunto de peças (túnica, calças, botas, cinto) é uma interpretação e exige prévia visual antes da aprovação.
- As animações específicas de combate, sentar e deitar devem ser selecionadas/validadas separadamente.
- Ara 3D é um gerador, não um GLB individual de Eragon pronto. O personagem precisa ser configurado, exportado e inspecionado.

Recomendação: usar Ara 3D como ferramenta candidata para criar um jovem de aproximadamente 15 anos, com aparência e roupa próprias de um rapaz rural de Palancar Valley. Mostrar a prévia do corpo e do traje antes de exportar o GLB.

## 2. Saphira — candidato de modelo: Ice Dragon, Vinish.dev

Fontes:
- Página dos dragões: https://vinish.dev/free-3d-models/dragons
- Preview do Ice Dragon: https://vinish-models.pages.dev/dragons/ice-dragon.webp
- Página principal/licenças: https://vinish.dev/free-3d-models

Dados publicados:
- GLB, 65.600 triângulos, 2,9 MB.
- Dimensões informadas: 7,96 × 8,61 × 3,79 m (a interpretação dos eixos precisa ser validada no arquivo).
- Dragão ocidental quadrúpede, azul pálido, com cristais na cabeça/costas, asas congeladas e clava de cristal na cauda.
- Rigged/skinned; a biblioteca declara cinco clips para esta categoria (idle, walk, fly, roar, attack).
- Licença CC BY 4.0; uso comercial permitido com atribuição ao autor Vinish.dev.

Limitações:
- A estética de gelo/cristais não é a aparência de Saphira. Seria necessário remover/alterar coroa, cristais e clava da cauda e redesenhar a leitura azul-safira. Essas modificações só podem começar depois da aprovação do candidato.
- Confirmar a hierarquia de ossos, clips, escala, origem, orientação, materiais, UVs e comportamento no Three.js 0.160.0.
- A escala/idade de Saphira depende do recorte temporal de Carvahall e não será copiada de builds antigos.

Recomendação: candidato de estudo técnico, não escolha definitiva. A prévia atual evidencia o mismatch visual; não aprovar automaticamente só por ser quadrúpede, azul e animado.

## 3. O que está no runtime neste momento

- Eragon: manequim cinza procedural sem modelo final.
- Saphira: marcador cinza procedural sem anatomia final.
- Os dois são placeholders de escala/controle e devem ser substituídos por atores aprovados.
- Nenhum GLB legado está sendo carregado pelo runtime.

## 4. Portão de aprovação

- [x] Pesquisa inicial de ferramentas/modelos e licenças.
- [x] Prévia real apresentada na conversa.
- [ ] Aprovar ferramenta/configuração do Eragon.
- [ ] Aprovar candidato e adaptação de Saphira.
- [ ] Gerar/exportar os atores.
- [ ] Inspecionar GLB, skeleton, clips, escala e eixos.
- [ ] Integrar uma única fonte global no ELEA.
- [ ] Testar desktop/mobile e QA visual.

Nenhum arquivo de personagem foi baixado, gerado, modificado ou integrado.
