# ELEA ↔ CARVAHALL — integração inicial

- Repositório da localidade: https://github.com/eitaluis/CARVAHALL
- Commit fixado: e84c21da445d312548bcdd1d5f11d7191007b2f2
- Módulo de entrada: `elea/scene.js`
- Carregamento: import dinâmico por jsDelivr em URL fixada por commit.
- Runtime global: `src/core/interactions.js`, `src/core/collision.js`, `src/core/input.js`.
- Eragon e Saphira: proxies neutros locais, sem GLB, Ara3D, texturas ou animações antigas.
- A cidade não instancia o jogador nem o sistema global de input/câmera.
- `interactables` usa os tipos globais `door.open`, `sit`, `lie-down`, `use` e `inspect`.
- Portas nesta localidade só registram `door.open`; não há alvo de fechar.

## QA
- [x] Verificação estática da estrutura e do contrato nos arquivos.
- [ ] Abrir a URL jogável em navegador.
- [ ] Confirmar entrada/saída de todas as casas.
- [ ] Confirmar ausência de atravessar paredes e objetos.
- [ ] Confirmar sentar/levantar e deitar/levantar.
- [ ] Repetir os mesmos casos em mobile.
