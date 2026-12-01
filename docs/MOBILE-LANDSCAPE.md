# Mobile horizontal — adaptação técnica v1

Mesmo runtime, cena fixada, personagens, população, colisões e interações. Nenhum asset alterado. Sem combate novo: ataque continua stub no ator. Joystick analógico com zona morta, arrasto de câmera simultâneo, corrida alternável, pulo e ação contextual; reset de entrada em perda de foco/orientação. Layout usa estilo existente, áreas seguras e HUD compacto; retrato mostra instrução de rotação e pausa o loop.

Mobile limita DPR a 1, usa FXAA no compositor e não instancia/importa bloom; AO adaptativo existente permanece, assim como sombras 1024. Carvahall já selecionava texturas 1K e LODs móveis. Ator e localidade podem carregar em paralelo; NPCs e HDR também. O boot aguarda conteúdo essencial e expõe tempos acumulados em ELEA_RUNTIME.renderDiagnostics.snapshot(). O diagnóstico ?render=direct permanece disponível.

Cinco GLBs existentes totalizam 40.864.796 bytes; não foram comprimidos, removidos ou substituídos. A transferência real e memória ainda precisam de medição. Otimização de rede adicional deve validar compressão dos modelos e compatibilidade de rig/texturas.

QA pendente: Safari iOS e Chrome Android em horizontal (recortes e barra do navegador), dois dedos, corrida/pulo/interação, rotação e retorno de segundo plano, comparação desktop, FPS, tempo frio/quente e memória. Nenhuma aprovação visual ou benchmark é declarado.

## Regra permanente de atualização
As alterações das demais conversas entram no runtime compartilhado da main; a versão mobile não possui fork próprio. Novas mecânicas devem incluir controle touch e revisão de interface landscape no mesmo ciclo. A publicação do mesmo commit em Pages e Render deve ser verificada separadamente. Consulte AGENTS.md.
