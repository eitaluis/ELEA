# Integração ELEA ↔ CARVAHALL

- Localidade: https://github.com/eitaluis/CARVAHALL
- Commit fixado no runtime: 7c6b58adf042f7eae95658488a2641f1e3dd79ba
- Módulo: elea/scene.js
- Materiais procedurais: elea/modules/materials.js
- Terreno e hidrologia: elea/modules/landscape.js
- Casas, fachadas, interiores e objetos: elea/modules/architecture.js
- Orquestração: elea/modules/settlement.js

O ELEA fornece Eragon/Saphira, câmera, input, colisão, interações, HUD e ciclo de vida. A cena CARVAHALL fornece apenas o conteúdo da localidade.

## QA
- [x] Módulos verificados estaticamente.
- [x] Interações registradas pelo contrato global.
- [x] Link da localidade fixado ao commit atual.
- [ ] QA visual no navegador desktop e mobile.
- [ ] Testar colisões e passagem pelas portas.
- [ ] Testar sentar/deitar em cada cômodo.
