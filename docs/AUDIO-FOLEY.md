# Áudio compartilhado — Foley CC0

Primeira biblioteca de gravações: 22 arquivos OGG originais, comparados por hash Git com os arquivos fornecidos pelo usuário. Kenney RPG Audio (licença CC0 incluída no ZIP), Fantozzi (CC0 conforme página de origem). Metadados e hashes em data/assets.json.

- Banco carregado após gesto de entrada, 4 downloads/decode simultâneos; não bloqueia a entrada. Falhas individuais preservam fallback procedural.
- Variantes por superfície e ação; evita repetir imediatamente a mesma amostra. Mantém som inteiro e atenuação espacial existente.
- Areia como aproximação de terra e pedra como aproximação de cascalho; grama/madeira usam banco genérico provisório. O arquivo Fantozzi recebido não inclui grama.
- Portas usam abertura, móveis usam rangido, salto usa tecido como Foley provisório. Nenhum novo comportamento de NPC/dragão.
- Diagnóstico: window.ELEA_RUNTIME.audio.snapshot(): loadedSamples, sampleEvents, sampleFailures.
- Testes: análise de sintaxe e seleção de variantes; QA auditivo e decode real em desktop/mobile/multiplayer pendentes. Passos continuam por distância até calibração dos contatos do rig. Fauna, água, vento e Saphira precisam de fontes próprias.

## Revisão de mixagem e cadência
Passos reduzidos de 0.23 para 0.075 de ganho-base, impactos limitados a 280 ms, sem duas vozes de passo simultâneas por ator. Humanoides usam duas fases nominais por ciclo Walk/Run (18% e 68%), sem acumular distância em paralelo; fallback por distância para animais/clipes indisponíveis. Fases ainda não calibradas pelos ossos. Vento com rajadas suaves e filtro interno, água diferencia cachoeira quando perfil local informa. Sons ambientais continuam procedurais.

## Banco ambiental — preparação
A API registerSample aceita ambience.wind, ambience.river, ambience.waterfall e animal.call:<species>. Ambiência registrada substitui gradualmente o leito procedural, com transição rio/cachoeira e limpeza ao descartar. Chamadas animais sintéticas desabilitadas até existir gravação específica; não usar gravação de rebanho como vocalização individual. Freesound requer login e arquivos originais ainda não obtidos. Nenhum novo binário integrado. QA auditivo e tratamento de loops pendentes.

## Integração opcional do pacote ambiental
Carregamento automático dos caminhos assets/audio/nature/{river,waterfall,flock}.ogg após gesto inicial. Ausência ou erro de decode preserva fallback existente; flock não tem fallback. Rebanho: uma única fonte espacial no centro das ovelhas vivas próximas (mínimo duas, alcance 45 m), volume suave e abafado em interiores. ZIP preparado ainda precisa ser publicado no repo; este commit não inclui binários. Cabras pendentes de recorte individual e QA.

## Vocalizações individuais — cabras (02/12/2026)
Os oito OGGs CC0 de SamuelGremaud (Freesound 411815) publicados pelo usuário foram conferidos pelos hashes Git contra o ZIP preparado. Proveniência e intervalos originais em assets/audio/nature/goat-provenance.json. Os três loops ambientais anteriores também já estão no repositório. Carregamento automático pelo banco global; seleção entre variantes disponíveis sem repetição imediata, sem voz sintética em caso de falha. Uma chamada animal por vez no ouvinte, intervalo global de 6–11 s e individual de 35–85 s; primeira chamada 6–20 s após entrar no alcance (26 unidades); atenuação aproximada em interiores. Nenhuma alteração nas animações, passos ou gameplay. Diagnóstico animalCallVariants e eventTypes. QA de escuta e sincronização visual pendentes; seleção original espectral.

## Identidade acústica por bioma (02/12/2026)
Metadados acústicos compartilhados: Palancar usa pesos existentes de cobertura florestal e rocha exposta do terreno; a prévia de Du Weldenvarden usa a contagem de árvores reais em 24 unidades (normalização aproximada). Consulta no máximo 2 vezes por segundo. Vento provisório fica mais discreto sob copas, mais exposto em rochas, abafado em interiores; mudanças suavizadas pelo filtro e ganho. Diagnóstico acousticZone. Sem novas gravações, fauna, geometria ou alterações na cadência dos passos; integração de folhas, aves e insetos depende de fonte aprovada. Nenhuma inferência acústica aqui é cânone textual.

## Gravações florestais e ciclo diário (02/12/2026)
11 OGGs CC0 em assets/audio/nature, manifesto forest-provenance.json: wind, leaves, forest-birds e oito songbird. Hash Git e tamanho conferidos no repositório. Vento gravado substitui fallback procedural (filtro independente para interior/exposição); folhagem aumenta com cobertura e rajadas; cama difusa de aves distantes, não eventos atribuídos a atores, somente em vegetação e durante luz diurna. Oito frases individuais só para espécie genérica songbird visível/viva, distância 3D até 39 unidades, não usadas em corujas/águias/galinhas. Mesmo limite global de uma vocalização e pausa de 6–11s; cabras mantidas. Noite reduz cama e bloqueia novos cantos diurnos abaixo de daylight .25. Sem fallback artificial de folhas/aves. Ajustes de ganho são proposta de mixagem e requerem escuta; não representam fatos canônicos. Diagnóstico ambientLevels, recordedAmbience, animalCallVariants. Não modifica população, tempo, movimento ou assets visuais. QA de navegador físico e publicação pendentes.

## Foley de trabalho: piloto dos foles (02/12/2026)
Metadado regional audioCue na rota de Baldor: work.bellows, período de 1.5 s, offset inicial .725 s (pico nominal do ciclo após alcance de .35 s; fase auditiva ainda a calibrar). Motor global observa apenas sessão real de estação com diagnóstico working, reserva e contato validados pelo controlador existente. Um evento por cruzamento de ciclo, sem retroagir ao aproximar, limitado a 32 unidades e originado na ferramenta. Sem som sintético: ainda não há gravação publicada, portanto apenas contadores workCues; registerSample('work.bellows', url) poderá ativar amostra aprovada. Não são criadas marteladas, corte ou tarefas novas. Ganho e fase pendentes de QA auditivo; não altera comportamento ou animação de NPC.
