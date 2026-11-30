# ELEA — mundo explorável de Alagaësia

**ELEA é o hub de um mundo 3D explorável.** Não é um mapa 3D estático nem um único cenário gigantesco. Cada cidade/região continua no seu próprio repositório; o ELEA centraliza os sistemas compartilhados e carrega a localidade ativa.

## O que já existe

- **Bootstrap web:** index.html abre o runtime modular do ELEA.
- **Cena inicial:** um espaço plano e deliberadamente vazio identificado como Carvahall — ainda sem vila, relevo, rio ou floresta.
- **Personagens compartilhados:** Eragon e Saphira são carregados dos assets já existentes no repositório CARVAHALL, sem copiar os GLBs para ELEA.
- **Controle inicial:** terceira pessoa, teclado no desktop e direcional/gestos táteis no mobile.
- **Separação de responsabilidades:** cenário local, personagens, controles e interface ficam em módulos diferentes.

## Como os repositórios se dividem

| Repositório | Responsabilidade |
|---|---|
| [ELEA](https://github.com/eitaluis/ELEA) | Hub, runtime, personagem compartilhado, câmera, controles, atlas global e carregamento de cenas |
| [CARVAHALL](https://github.com/eitaluis/CARVAHALL) | Ambiente, geografia, edifícios, trilhas, pontos locais e conteúdo próprio de Carvahall |
| [ELLESMÉRA](https://github.com/eitaluis/ELLESMERA) | Ambiente e conteúdo próprio de Ellesméra |
| [TRONJHEIM](https://github.com/eitaluis/TRONJHEIM) | Ambiente e conteúdo próprio de Tronjheim |
| [CASABROOKLIN](https://github.com/eitaluis/CASABROOKLIN) | Referência técnica de controle/movimento; não é dependência visual de Alagaësia |

O protótipo vazio de Carvahall dentro do ELEA **não substitui** o projeto CARVAHALL e ainda não é o adaptador definitivo de integração dele.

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
        └── ESTADO-INICIAL.md

### Quem faz o quê

- index.html: ponto de entrada mínimo.
- src/main.js: inicializa Three.js, câmera, iluminação e ciclo de jogo.
- src/core/input.js: teclado, pointer lock, joystick e gestos mobile.
- src/player/eragon.js e saphira.js: atores globais; não pertencem a uma cidade específica.
- src/scenes/carvahall/empty.js: apenas o piso provisório vazio. A futura cena real virá do CARVAHALL.

## Primeira área de produção

**Carvahall → Palancar Valley → transição para a Espinha.** A geografia e o ambiente serão construídos por fases e asset por asset, com pesquisa de fonte, licença, dimensões e compatibilidade antes da integração.

## Estado atual e limites

O bootstrap inicial foi criado, mas ainda não equivale à integração completa de Carvahall. Ainda faltam o adaptador definitivo da cena, carregamento/descarte formal, colisões de mundo, atlas global, portais e viagens rápidas. O piso atual é apenas um suporte técnico e não representa uma medida ou configuração canônica. A cena ainda precisa ser aberta e validada visualmente em desktop e mobile antes de marcar a etapa como testada.

Nenhum asset visual novo foi baixado ou incorporado nesta etapa. Foram reutilizados somente os dois modelos já presentes em CARVAHALL.
