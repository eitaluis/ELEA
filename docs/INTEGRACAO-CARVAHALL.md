# Integração ELEA ↔ CARVAHALL

A localidade é carregada por import dinâmico, com commit fixado no módulo src/main.js. A cena fornece apenas conteúdo local; player, Saphira, câmera, input, HUD e interações vivem no runtime ELEA.

- Repositório da localidade: https://github.com/eitaluis/CARVAHALL
- Commit do módulo de cena fixado: 38bd32ccc19f9ba4c2252b150d8b2cd935671f48
- Cena: elea/scene.js
- Materiais: elea/modules/materials.js
- Paisagem: elea/modules/landscape.js
- Arquitetura/interiores: elea/modules/architecture.js
- Orquestração: elea/modules/settlement.js

A construção visual foi feita com geometria procedural original em Three.js depois da aprovação do usuário à direção arquitetônica (casas de toras baixas, palha/shingles, varandas e interiores). Nenhum GLB externo foi integrado.

## QA
- [x] Sintaxe dos módulos verificada estaticamente.
- [x] Runtime recebe contexto de player para ocultar telhado da casa ocupada.
- [ ] Abrir Pages no navegador desktop.
- [ ] Abrir Pages no mobile landscape.
- [ ] Inspecionar escala e enquadramento.
- [ ] Testar abrir cada porta e atravessar.
- [ ] Testar sentar/deitar e levantar.
- [ ] Testar colisores e rota interna de cada casa.
