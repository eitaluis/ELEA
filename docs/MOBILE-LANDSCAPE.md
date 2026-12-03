# Mobile horizontal — adaptação técnica v1

Mesmo runtime, cena fixada, personagens, população, colisões e interações. Nenhum asset alterado. Sem combate novo: ataque continua stub no ator. Joystick analógico com zona morta, arrasto de câmera simultâneo, corrida alternável, pulo e ação contextual; reset de entrada em perda de foco/orientação. Layout usa estilo existente, áreas seguras e HUD compacto; retrato mostra instrução de rotação e pausa o loop.

Mobile limita DPR a 1, usa FXAA no compositor e não instancia/importa bloom; AO adaptativo existente permanece, assim como sombras 1024. Carvahall já selecionava texturas 1K e LODs móveis. Ator e localidade podem carregar em paralelo; NPCs e HDR também. O boot aguarda conteúdo essencial e expõe tempos acumulados em ELEA_RUNTIME.renderDiagnostics.snapshot(). O diagnóstico ?render=direct permanece disponível.

Cinco GLBs existentes totalizam 40.864.796 bytes; não foram comprimidos, removidos ou substituídos. A transferência real e memória ainda precisam de medição. Otimização de rede adicional deve validar compressão dos modelos e compatibilidade de rig/texturas.

QA pendente: Safari iOS e Chrome Android em horizontal (recortes e barra do navegador), dois dedos, corrida/pulo/interação, rotação e retorno de segundo plano, comparação desktop, FPS, tempo frio/quente e memória. Nenhuma aprovação visual ou benchmark é declarado.

## Regra permanente de atualização
As alterações das demais conversas entram no runtime compartilhado da main; a versão mobile não possui fork próprio. Novas mecânicas devem incluir controle touch e revisão de interface landscape no mesmo ciclo. A publicação do mesmo commit em Pages e Render deve ser verificada separadamente. Consulte AGENTS.md.

## Mobile: mitigação de falha repetida do Safari — residência v2
O aviso de falha repetida é compatível com encerramento do processo WebKit; a causa exata ainda não foi reproduzida. No HEAD analisado, os cinco GLBs humanos totalizam 61.492.668 bytes em disco e a fauna era disparada antes da entrada, inclusive em paralelo com a H12 privada. Carregamento sequencial anterior não limitava as imagens decodificadas retidas.
- Limites técnicos de textura por modelo no mobile: Eragon/H12 1024, NPCs/fauna 512; preservam proporção, materiais, rig e clipes. Imagens compartilhadas são redimensionadas uma vez; bitmap original liberado quando seguro. O desktop não recebe esses limites.
- Biblioteca NPC deixa de reter GLTFParser (cache de buffers), e GLBs usados somente para clipes de transporte são descartados após extrair os clipes.
- Fauna no mobile inicia após entrada e depois dos clipes de transporte; espécies entram uma por vez quando próximas de Eragon ou Saphira. Aves usam LOD baixo aprovado; roster e regras mantidos. Não há descarte por distância ainda: espécies visitadas continuam residentes; isso não é streaming completo nem garantia de estabilidade. Diagnósticos expõem contagens/estimativas, não memória real do WebKit.
- QA pendente: abertura fria, entrada privada H12, repetição de abertura e viagem entre regiões no Safari físico; comparar os diagnósticos com desktop e medir memória. Não afirmar causa definitiva ou correção confirmada sem reprodução.


## Residência mobile v3
- Descarte por espécie distante de Eragon e Saphira, com histerese de 80 m entre carga e descarga. Libera mixers, skeletons, malhas, materiais e texturas; conserva roster, posição, rotas, vida e estado de voo. Retorno recarrega os mesmos modelos. A simulação distante preexistente não muda. QA físico pendente; não é streaming integral.

- Diário local das últimas quatro sessões disponível em diagnostic.html, sem inicializar WebGL nem transmitir dados. Registra etapas de boot, entrada e falhas; não comprova a causa de um crash. QA Safari físico pendente.

## Mobile: safe boot v4 — 02/12/2026
A falha repetida do navegador continua sem reprodução física. A revisão encontrou três fatores técnicos: perfil seguro não era padrão mobile, warmup disparava render/streaming regional antes de entrar (inclusive antes do GLB privado), e diagnostic.html não era permitido pelo static server. Agora o mobile usa WebGL seguro por padrão, sem sombras dinâmicas, HDR/PMREM, partículas, wind shader ou reflexos; a qualidade normal pode ser comparada com ?gpu=normal. São concessões gráficas temporárias, não remoção de conteúdo. A primeira renderização é adiada até a entrada em landscape e a fauna começa após o primeiro frame. O KTX2Loader de vegetação é liberado após a transcodificação inicial, e referências ao parser de LODs são descartadas. O diagnóstico local fica disponível no Render. Medição física, inspeção visual e confirmação da causa continuam pendentes. Desktop normal preservado.

## Entrada mobile v5 — primeiro frame
Relato: boot conclui, clique Entrar no mundo causa recarga do navegador. O código disparava a decodificação de áudio (4 workers de Foley + 1 de ambiente), primeiro update de localidade, simulação e render simultaneamente. Agora o perfil mobile separa render inicial, update de localidade, render da localidade e primeiro frame de simulação em RAFs distintos; mantém overlay até apresentar simulação. Banco de áudio só inicia após 12 frames/1,5 s de simulação, sequencialmente com intervalo; contexto tenta 24 kHz e panning equalpower, sem remover sons. Fauna e clips de transporte iniciam depois do banco e de 4 s de simulação. Floresta regional processa 1 célula por ciclo mobile versus 10 desktop, sem mudar população, posição, LOD ou alcance. Diário registra as fases e contagens de GPU. Sem prova de que o áudio seja a causa única; Safari físico e pico de GPU ainda precisam ser medidos. Sem alterações em assets ou regras de mundo.

## Entrada mobile v6 — preparação gráfica em lotes
A versão v5 estava publicada e o relato de recarga persistiu. A malha norte única é agora dividida apenas no perfil móvel em células de 48 intervalos de linhas, com uma linha vizinha para cálculo de normais e índices de desenho sem duplicação; altura, topologia, colisões e materiais permanecem. A GPU prepara objetos visíveis em lotes de até 32 objetos e orçamento estimado de 4 MiB de geometria (um objeto individual pode exceder); camada de câmera temporária, máscaras restauradas após cada lote. Não é garantia de memória total nem controle do custo de compilação do driver. No celular o AudioContext só é criado no primeiro gesto após entrada; `?noaudio=1` permite diagnóstico sem áudio. Diário registra planejamento e cada lote antes de enviar à GPU; o teste físico continua necessário. Não foi reproduzida a causa exata no Safari. Desktop normal preservado.
