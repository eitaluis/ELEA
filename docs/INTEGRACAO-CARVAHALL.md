# Integração ELEA ↔ CARVAHALL

- Localidade: https://github.com/eitaluis/CARVAHALL
- Commit fixado no runtime: 264b0e3a012f07b331ab10c5dfcef3a869b4f65d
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


## Correção técnica — portas (2026-11-30)
- Portas residenciais ampliadas para 1,50 m e portas dos três comércios para 1,55 m.
- Tábuas da folha alinhadas ao eixo da dobradiça.
- Simulação estática da passagem central com raio de colisão de 0,34 m passou nos três tipos de porta.
- Falta QA dentro do navegador com a câmera e a movimentação real.
