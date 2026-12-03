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

## V2 — desbloqueio dos clipes já existentes
O GLB atual de Eragon tem 69 juntas e assinatura 22218e7c. A comparação com o GLB exato usado no retarget anterior confirmou hierarquia e rest/bind equivalentes dentro das tolerâncias documentadas em COMPATIBILIDADE-RIGS.md. A assinatura exata atual foi corrigida; o carregador pode novamente aceitar os bundles de combate/trabalho existentes, sujeitos a validateClip. Sem alteração de Idle/Walk/Run, sem alteração de perfil de dano ou outros personagens.
Os GLBs da Zar’roc e bainha foram inspecionados: pivô no centro da empunhadura; lâmina +Y até 0,925 m; garganta da bainha em Y 0,091–0,112 m. `window.ELEA_RUNTIME.inventory.attachmentDiagnostics()` expõe âncoras, clipes instalados, parent, distância da mão ao grip e à garganta no espaço do mundo. Distâncias são instrumentação, não aprovação de contato; G ainda troca parent instantaneamente em modo de teste.
### Candidatos a saque e guarda
- Quaternius / KinemIQ: https://kinemiq.app/animations/sword-enter/ e https://kinemiq.app/animations/sword-exit/ — ambos CC0, 40 frames/30 fps (1,3 s), in-place, export GLB/FBX/BVH e prévia 3D. Ainda é necessário observar se representam fisicamente sacar e guardar a espada no quadril; os binários individuais não foram obtidos nem retargetados. O ambiente de execução local não resolve hosts externos; o visualizador/exportador exige JavaScript. Não substituir por animação genérica ou inventar frame de contato.
- Próximo gate técnico: obter arquivos via exportador autorizado, verificar licença/rig, calibrar contato mão–grip e percurso pela garganta com a bainha existente, só então tocar clipe e transferir o parent em evento validado. Sem novas animações ou armas nesta revisão.

## V3 — paridade de inventário (03/12/2026)
A mesma Zar’roc de teste está disponível para Eragon nas três entradas. O servidor decide grant/equip/stow/remove para a sessão autenticada, replica posse, mão/bainha e revisão, sem aceitar dados arbitrários de inventário via sync. O cliente local e o remoto usam RiderInventory e os mesmos GLBs/âncoras; sem nova arte. O comando online não concede dano, não ativa combate e não altera itens de cenário. Sem persistência após sair; demais itens e cavaleiros continuam pendentes. Entrada antiga mantém inventário online bloqueado se servidor não anuncia estado. Estado montado bloqueia mutação no servidor; chão/interações são checados no cliente como no piloto de movimento. Teste HTTP e visual em dois clientes ainda necessários; rig e saque animado não foram alterados.
