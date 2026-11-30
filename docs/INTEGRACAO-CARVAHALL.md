# Integração ELEA ↔ CARVAHALL

- Localidade: https://github.com/eitaluis/CARVAHALL
- Commit fixado no runtime: cfc66ad072dc5a9166eb75179111f11bad26c922
- Módulo: elea/scene.js
- Materiais procedurais: elea/modules/materials.js
- Terreno e hidrologia: elea/modules/landscape.js
- Casas, fachadas, interiores e objetos: elea/modules/architecture.js
- Orquestração: elea/modules/settlement.js

O ELEA fornece Eragon/Saphira (atualmente placeholders neutros), câmera, input, colisão, interações, HUD e ciclo de vida. A cena CARVAHALL fornece apenas o conteúdo da localidade. O açougue mantém uma passagem caminhável para o cômodo dos fundos.

## QA
- [x] Módulos verificados estaticamente.
- [x] Interações registradas pelo contrato global.
- [x] Link da localidade fixado ao commit atual.
- [ ] QA visual no navegador desktop e mobile.
- [ ] Testar colisões e passagem pelas portas.
- [ ] Testar sentar/deitar em cada cômodo.
