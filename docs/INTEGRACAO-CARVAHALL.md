# Integração ELEA ↔ CARVAHALL

- Localidade: https://github.com/eitaluis/CARVAHALL
- Commit fixado no runtime: d9568b6fdf6401dd0e198d539c68234e7ea7ea7f
- Módulo: elea/scene.js
- O runtime global mantém personagens, câmera, input, colisão e interações.
- A cena local mantém arquitetura, interiores, objetos, terreno e materiais.

## Verificação da porta
- A versão fixada contém a chamada `building.door.update(dt)` no ciclo de atualização da arquitetura.
- O index e o modulepreload foram alinhados ao HEAD atual de CARVAHALL.
- GitHub Pages ainda necessita de QA visual e físico em navegador desktop/mobile.
