# Inventário e equipamentos — V1
Em 02/12/2026 o usuário autorizou avançar com a interface proposta e direção Quaternius. O catálogo global existente do Eragon de final de Herança foi preservado. O painel I/toque separa seleção, posse e equipagem, em categorias Todos, Armas e Equipamentos. Símbolos tipográficos provisórios, sem outro renderizador ou novos modelos.
## Escopo e regras
- Eragon, Discovery e Palancar Valley: arco de teixo, flechas/aljava, faca de cabo de osso, mochila de estrutura de madeira; Zar’roc recebida de Brom depois, em A Rider's Blade. Entradas de diferentes fases são catálogo, não concessão narrativa; a direção do Eragon de final de Herança permanece a de ERAGON-HERANCA.md.
- Zar’roc é o único item físico do inventário nesta etapa, concedido explicitamente para teste solo. G/toque preservam sacar/guardar. O combate mantém a fonte de verdade da mão. Ferramentas da cena continuam separadas.
- Bloqueios: sessão online ou não-Eragon, morte, combate terminado, ator no ar, interação, defesa, ataque/ação pendente, esquiva, stagger, coleta. Ações não finalizam enquanto o painel pausa o piloto solo; feche o painel para concluir.
- Sem persistência de itens, aquisição narrativa, sincronização online ou novas animações.
## Pesquisa e bloqueios
- Quaternius UAL2: https://quaternius.itch.io/universal-animation-library-2 — CC0, Standard 17 MB; KinemIQ apresenta nock, aim e shoot como UAL2/CC0. Clipes ainda não adquiridos ou inspecionados; verificar assinatura/retarget do rig atual. Preservar Idle/Walk/Run.
- WonderFuel English Yew Longbow: https://www.fab.com/listings/a07f497b-a5c3-4ecf-9406-79ccaad494bb — gratuito, GLB/FBX, ~3k triângulos segundo autor; licença específica não exposta. Não baixar/redistribuir sem autorização. A licença Fab Standard não permite redistribuição independente.
- yd Archery Set: https://lpc.opengameart.org/content/archery-set — CC0 declarado, .blend 2 MB, arco/flechas/aljava/alvo; candidato alternativo não integrado. Inspecionar forma, rig, pivôs, escala, materiais.
## Próximos incrementos
1. Preparar ativos físicos, verificar anchors e rig. Saque/guarda com contato e transferência de parent no instante correto, cancelamento seguro.
2. Arquearia: aljava -> mão direita -> encaixe, mão esquerda no grip, corda/limbs, aim e release; munição/projétil apenas no evento de disparo.
3. Persistência e estado online autoritativo.
## QA
Testes de catálogo: node tests/rider-inventory-catalog.test.mjs. Validar I/Esc, toque em landscape, filtros, seleção sem aquisição, ciclo de Zar’roc, indisponibilidade online, G e ferramentas, carregamento e clipping em sessão real. Sem QA WebGL ou mobile físico nesta etapa.
