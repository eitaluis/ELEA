# Interações locais — Carvahall

A implementação semântica é do runtime global ELEA. Carvahall apenas registra alvos, âncoras, condições e callbacks locais.

## Interações aprovadas pelo usuário

| Elemento | Ação | Resultado esperado |
|---|---|---|
| Porta externa de casa/comércio | Abrir porta | A folha gira na dobradiça; uma vez aberta, permanece aberta; jogador atravessa nos dois sentidos |
| Cadeira ou banco | Sentar | Personagem ocupa a âncora; movimento fica suspenso; E levanta |
| Cama | Deitar | Personagem ocupa a âncora deitada; movimento fica suspenso; E levanta |

Não implementar ação de fechar porta. A lógica global deve permanecer idêntica em todas as localidades.

## Interações locais propostas

| Local | Ação | Base |
|---|---|---|
| Poço de Fisk | Puxar água | *Eldest* descreve manivela e balde |
| Forja de Horst | Bombear fole (demonstração) | *Eragon* descreve fole e forja |
| Forja | Examinar bigorna/ferramentas | *Eragon* descreve os instrumentos |
| Seven Sheaves | Sentar nos bancos/mesas; examinar balcão | *Eragon* descreve balcão baixo e mesas de carvalho |
| Açougue | Examinar balcão | *Eragon* descreve corte e preparo da carne |
| Casa | Examinar mesa, fogão e prateleiras | Referência doméstica de Garrow, com distinção de que sua casa fica fora da vila |

## Contrato esperado

Cada registro local tem id estável, tipo semântico, texto do prompt, posição/âncora, alcance, disponibilidade e callback. O runtime global:
- escolhe a interação mais próxima e alcançável;
- mostra prompt no desktop e botão contextual no mobile;
- processa E;
- bloqueia/restaura movimento em sentar/deitar;
- conclui/cancela estados de forma segura;
- remove interações ao descarregar a cena.

## Limite do blockout

As poses atuais são proxies técnicos, não animações finais. Clipes de sentar/deitar e animações de porta/fole devem passar por pesquisa de asset, preview, aprovação e validação separadas antes de arte final.
