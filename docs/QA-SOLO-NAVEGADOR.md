# QA de solo no navegador

Teste do runtime exato, com o pin de CARVAHALL existente, em Chromium/SwiftShader desktop e mobile emulado. Verifica boot, frames, Meadow Ground, Meadow Grass Patch, população de capim, render cinematográfico e erros de shader; captura vila e margem quando o salto está disponível. PNGs e relatório JSON no artifact. Não modifica conteúdo visual, gameplay, crossplay ou dependências do runtime. Software WebGL não equivale a benchmark de GPU física ou aprovação visual. DNS local bloqueou a execução na conversa; resultado depende da execução externa.


## Interiores
`tools/browser-qa-interiors.mjs`, workflow Browser QA - Palancar interiors: inicializa a versão `?interiorPreview=1` em dois perfis Chromium, usa probe solo opt-in validado pelo colisor para capturar as 11 zonas, verifica câmera abaixo do teto, modo interno, pool de luz, erros e retorno ao exterior. Guarda capturas, diagnósticos de assets e relatório no artifact. Posicionamento técnico, não teste de travessia física ou poses. Execução ainda não confirmada; não declarar QA concluído.
