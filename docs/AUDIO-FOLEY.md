# Áudio compartilhado — Foley CC0

Primeira biblioteca de gravações: 22 arquivos OGG originais, comparados por hash Git com os arquivos fornecidos pelo usuário. Kenney RPG Audio (licença CC0 incluída no ZIP), Fantozzi (CC0 conforme página de origem). Metadados e hashes em data/assets.json.

- Banco carregado após gesto de entrada, 4 downloads/decode simultâneos; não bloqueia a entrada. Falhas individuais preservam fallback procedural.
- Variantes por superfície e ação; evita repetir imediatamente a mesma amostra. Mantém som inteiro e atenuação espacial existente.
- Areia como aproximação de terra e pedra como aproximação de cascalho; grama/madeira usam banco genérico provisório. O arquivo Fantozzi recebido não inclui grama.
- Portas usam abertura, móveis usam rangido, salto usa tecido como Foley provisório. Nenhum novo comportamento de NPC/dragão.
- Diagnóstico: window.ELEA_RUNTIME.audio.snapshot(): loadedSamples, sampleEvents, sampleFailures.
- Testes: análise de sintaxe e seleção de variantes; QA auditivo e decode real em desktop/mobile/multiplayer pendentes. Passos continuam por distância até calibração dos contatos do rig. Fauna, água, vento e Saphira precisam de fontes próprias.
