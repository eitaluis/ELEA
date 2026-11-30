# ELEA — mundo explorável de Alagaësia

**ELEA é o projeto central de orquestração do mundo explorável de Christopher Paolini.** Não será um único cenário gigantesco nem um mapa 3D estático. Será uma experiência caminhável, dividida em cidades e regiões mantidas em repositórios próprios.

## Princípios

- **Exploração 3D real:** caminhar, correr, saltar, entrar em edifícios, percorrer trilhas e atravessar ambientes.
- **Um repositório por cidade/localidade** e repositórios próprios para grandes regiões naturais quando fizer sentido.
- **ELEA como hub:** controla o carregamento das cenas, personagem compartilhado, mapa global, destinos e transições.
- **Carregamento sob demanda:** somente a localidade atual e os vizinhos imediatos necessários ficam carregados.
- **Cânone separado de inferência:** medidas, posições, arquitetura e eventos recebem grau de confiabilidade e fonte.
- **Pesquisa asset-first:** cada elemento visual tem fonte, licença, dimensões, função, estado e validação próprios.
- **Desktop e mobile compartilham mundo, personagem, assets e lógica de jogo.** Apenas controles e disposição da interface podem variar.

## Repositórios de referência

- [CARVAHALL](https://github.com/eitaluis/CARVAHALL) — primeiro núcleo explorável e fonte atual do Eragon e de Saphira.
- [CASABROOKLIN](https://github.com/eitaluis/CASABROOKLIN) — referência técnica para o controlador de movimento de Carter; não é dependência visual do mundo.
- [ELEA](https://github.com/eitaluis/ELEA) — orquestração global, contrato de cenas, manifesto do mundo e mapa/viagem.

## Estrutura prevista

```text
ELEA/
├── index.html                 # bootstrap fino; sem cena pesada embutida
├── css/                       # interface global
├── src/
│   ├── core/                  # runtime, carregador e ciclo de vida das cenas
│   ├── player/                # personagem e controlador compartilhados
│   ├── navigation/            # mapa global, minimapa, portais e viagens
│   ├── streaming/             # carregamento, descarte, LOD e cache
│   └── ui/                    # HUD, menus e controles responsivos
├── data/
│   ├── world-manifest.json    # regiões, localidades e dependências
│   ├── destinations.json      # destinos e estado do transporte rápido
│   └── sources.json           # fontes geográficas e níveis de certeza
├── docs/
│   ├── ARQUITETURA.md
│   ├── CONTRATO-DE-CENAS.md
│   ├── PIPELINE-DE-CONSTRUCAO.md
│   └── CHECKLIST.md
└── tests/
    └── integration/            # testes de transição e carregamento
```

As cidades mantêm seus próprios `index.html` finos, cena, módulos, assets, documentação e checklist. O hub não copia seus modelos ou terrenos.

## Primeira área de produção

**Carvahall → Palancar Valley → transição para a Espinha.** A vila existente será auditada e preservada como ponto de partida. A geografia contígua será expandida sem criar uma quebra artificial na paisagem. A Espinha completa poderá receber um módulo/repositório regional próprio quando a área ultrapassar o escopo inicial de Palancar.

## Status

O repositório começa pela arquitetura e pelo contrato de integração. Nenhum asset visual novo será baixado, alterado ou integrado sem pesquisa e aprovação visual prévia.
