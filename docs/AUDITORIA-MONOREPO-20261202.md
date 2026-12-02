# Auditoria de consolidação — 02/12/2026

Snapshot inspecionado: fe5f895aabc27e862b2acaa5fee39d050684d21a. Repositório único de produção: eitaluis/ELEA.

- Palancar: src/regions/palancar/elea/scene.js; código, docs, testes e pacotes preparados dentro de ELEA.
- Du Weldenvarden ocidental: src/regions/east/du-weldenvarden-west/scene.js; prévia solo selecionada pelo registro src/core/region-preview.mjs. Não representa travessia contínua nem integração narrativa definitiva.
- main e boot selecionam a região local; index não pre-carrega CARVAHALL externo. Prepared Palancar, Spine e interiors-v2 usam URLs relativas. O antigo pacote garrow-v1 não estava disponível na fonte; fallback preexistente mantido.
- Snapshot: 372 blobs, 172118798 bytes somados na árvore de trabalho (não é tamanho de histórico Git, download inicial ou RAM). Pacotes preparados de Palancar: 55499128 bytes; assets de east: 16955773 bytes.
- Ainda há fornecedores externos: Tevy (árvores, gramíneas, materiais e props), Poly Haven (metadata, texturas, HDR e props), Three.js/addons/Basis via unpkg e fontes remotas. Não declarar autossuficiência offline. Internalizar somente com licença e verificação de integridade; manter ativos privados fora do Git público. Não usar repositórios próprios antigos como dependência.
- Mobile: residência v2 limita texturas dos atores, posterga fauna e carrega espécies próximas; descarte de espécies por distância e streaming integral ainda pendentes. Crash WebKit não reproduzido em aparelho físico. Ver docs/MOBILE-LANDSCAPE.md.
- Próximo critério: inventário de dependências transitivas completo, nenhum recurso próprio em repo externo, QA por região desktop/mobile e multiplayer, medir pico de memória e preservar população/estado. Não ativar viagem contínua antes de validar fronteiras.
