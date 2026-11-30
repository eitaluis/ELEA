# ELEA — mundo explorável de Alagaësia

**ELEA é uma nova construção do zero.** É o hub de um mundo 3D explorável, não um mapa estático ou um único cenário monolítico.

## Regra fundamental: reinício limpo

As construções antigas de CARVAHALL, ELLESMÉRA, TRONJHEIM e outras localidades são consideradas **legado descartado** para este novo ELEA. Elas não são bases de código, referência visual, conteúdo, assets, geometria ou módulos de integração.

Os repositórios antigos podem continuar existindo como arquivo histórico, mas nenhuma parte deles deve ser importada, clonada, adaptada ou presumida aprovada. Uma ideia ou asset antigo só poderá voltar se for pesquisado novamente, apresentado e aprovado dentro do pipeline atual.

## Arquitetura

- **ELEA:** runtime, personagens compartilhados, câmera, controle, interface, atlas e carregamento de cenas.
- **Cada localidade:** terá seu próprio repositório e será reconstruída do zero, com documentação, pesquisa, assets, cena e QA próprios.
- **Regiões naturais extensas:** podem ter repositórios próprios quando o escopo justificar.
- **Carregamento sob demanda:** somente a cena ativa e os vizinhos necessários permanecem carregados.
- **Desktop e mobile:** usam o mesmo mundo, modelos, física e gameplay; somente controles e disposição da interface variam.

## Estado atual

O primeiro index e a estrutura modular já existem. A cena inicial identificada como Carvahall é somente um espaço vazio de teste.

Eragon e Saphira aparecem como **silhuetas técnicas temporárias** feitas com geometria básica. Não são modelos finais, não definem anatomia, roupa, cor, proporção ou visual canônico e não reaproveitam nenhum GLB antigo.

Nenhum asset final de personagem, criatura ou cenário foi selecionado ou aprovado.

## Estrutura atual

    ELEA/
    ├── index.html
    ├── css/
    │   └── app.css
    ├── src/
    │   ├── main.js
    │   ├── core/
    │   │   └── input.js
    │   ├── player/
    │   │   ├── eragon.js
    │   │   └── saphira.js
    │   └── scenes/
    │       └── carvahall/
    │           └── empty.js
    ├── data/
    │   ├── world-manifest.json
    │   └── assets.json
    └── docs/
        ├── ARQUITETURA.md
        ├── CONTRATO-DE-CENAS.md
        ├── PIPELINE-DE-CONSTRUCAO.md
        ├── CHECKLIST.md
        ├── ESTADO-INICIAL.md
        └── REINICIO-LIMPO.md

## Próximas etapas

1. Validar o runtime vazio e as silhuetas de escala em desktop e mobile.
2. Pesquisar do zero a aparência e o modelo definitivo de Eragon e Saphira.
3. Apresentar candidatos reais, fontes, licenças e previews; aguardar aprovação antes de baixar ou integrar.
4. Construir Carvahall do zero, sem consultar a implementação antiga como base. Pesquisar os livros e fontes oficiais novamente.
5. Repetir o mesmo método para Ellesméra, Tronjheim e as demais localidades.
6. Integrar cada cena pelo contrato comum, sem duplicar personagens ou sistemas globais.

## Publicação

O GitHub Pages ainda precisa ser habilitado para disponibilizar uma versão jogável por URL. A existência dos arquivos no GitHub não equivale a teste visual no navegador.
