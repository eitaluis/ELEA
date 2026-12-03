# Publicação conjunta obrigatória

A main é a única fonte de produção. Toda atualização deve atingir GitHub Pages (solo) e Render (solo e multiplayer), desktop/mobile. Não confundir integração na main com deploy.

## Automação
- Pages permanece no mecanismo existente de publicação da main.
- Render permanece ligado à main com auto-deploy. O histórico observado mostra que o auto-deploy declarado nem sempre acompanha os commits. 
- `Release parity` roda a cada push da main, cancela verificações ultrapassadas, e compara o sucesso do run de Pages no SHA exato com `/health.revision` do Render (variável nativa RENDER_GIT_COMMIT). Falha em caso de divergência. Não altera assets ou sessões.
- Se o auto-deploy nativo não funcionar, reparar o vínculo no Render ou usar seu deploy hook oficial: configurar o URL como secret de Actions RENDER_DEPLOY_HOOK e desativar o auto-deploy nativo apenas após validar o hook para evitar dois deploys. O workflow aceita o secret opcional, nunca imprime o URL. Não usar um token público nem colocar o hook no Git. O secret não foi provisionado nesta alteração; não declarar sincronização garantida até validar.
- Verificação é de publicação, não uma garantia de que o jogo roda; manter testes de browser, QA mobile e autorização H12.

## Entrega
Registrar SHA da main, SHA publicado em Pages, SHA ativo no Render, resultado dos testes e limitações. Se um host estiver atrasado, tratar como pendência P0 e reparar/publicar antes de declarar entrega concluída. Nenhum fork de produção.

## Evidência de 02/12/2026
Floresta: 7cfdfd8 corrigiu ajuste dos troncos; 43e24c2 sincronizou teste de regressão. Validate Du Weldenvarden 47002867279 passou; Browser QA cinematic 47002760188 passou na revisão da correção. QA físico e visual final pendentes. Render estava ativo em e977a44, atrás de Pages e da main, mesmo com autoDeploy=yes. Não atribuir a causa da ausência de auto-deploy sem verificar integração.

## Revisão 03/12/2026
Deploy Hook confirmado ativo: revisão 08bf893 publicada no Render, com commits posteriores em fila; Pages também publica main. Alto volume de pushes gera cancelamentos e filas. A verificação aguarda uma janela de 60 s e confere HEAD antes de disparar novo hook, evitando solicitar publicação de revisões ultrapassadas. Não é uma barreira atômica entre hosts; aguardar a verificação do SHA exato e os testes. O secret existente não foi lido nem alterado.

### Regressão de publicação 03/12/2026
Render falhou no build 22b3fe5: o teste /health esperava contrato anterior, sem saphiraVersion. Teste atualizado para exigir versão nula sem asset e H12 quando configurada, sem expor fonte/segredos. Não altera variante ativa nem configuração privada. CI e novo deploy precisam confirmar.

## Release parity v2 — 03/12/2026
O histórico confirmou paridade em bc0ff7e e ac6403f. A revisão 33d9166 chegou a Pages enquanto Render construía; a validação de Palancar falhou por pins divergentes entre boot e main e o corredor ainda importava a cena anterior. Corrigidos pins do grafo de entrada/corredor. Novo gate executa contratos de servidor e teste de pins antes do hook; quando ambos os SHAs coincidem, compara os bytes dos arquivos públicos críticos com o checkout (não acessa assets privados). A publicação padrão de Pages continua independente e pode anteceder Render; não é troca atômica. Para controle atômico seria necessário outro mecanismo de promoção/roteamento, não disponível nesta configuração. Em caso de divergência, o release não fica verde. Não alterar licenças nem promover candidatas.
