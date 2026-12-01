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
