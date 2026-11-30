# Checklist mestre — ELEA do zero

Este checklist vale para a nova produção. Nenhuma tarefa concluída em builds antigos conta como concluída aqui.

## Fase 0 — Reinício e fundação
- [x] Criar o repositório central ELEA.
- [x] Definir arquitetura modular e contrato de cenas.
- [x] Criar SKILL.md, AGENTS.md e pipeline de aprovação.
- [x] Criar o primeiro index modular.
- [x] Criar cenário de teste vazio.
- [x] Substituir dependências de modelos antigos por silhuetas técnicas neutras.
- [x] Registrar que os repositórios antigos estão excluídos da nova produção.
- [ ] Habilitar GitHub Pages.
- [ ] Abrir e validar o runtime em desktop.
- [ ] Abrir e validar o runtime em mobile.
- [ ] Corrigir erros observados e documentar QA.

## Fase 1 — Sistemas compartilhados
- [ ] Pesquisar e aprovar modelo definitivo de Eragon do zero.
- [ ] Pesquisar e aprovar modelo definitivo de Saphira do zero.
- [ ] Verificar proveniência, licença, escala, rig, animações e custo mobile.
- [ ] Projetar controlador, câmera, colisões e física-base dentro do ELEA.
- [ ] Definir sistemas de montaria e voo após pesquisa e aprovação.
- [ ] Testar desktop e mobile com os mesmos atores e lógica.

## Fase 2 — Primeira localidade: Carvahall, do zero
- [ ] Ler novamente as passagens de *Eragon* e livros subsequentes sobre Carvahall e Palancar.
- [ ] Criar novo dossiê de cânone com fontes e classificação de certeza.
- [ ] Pesquisar novas referências oficiais e naturais.
- [ ] Pesquisar e comparar assets de terreno, vegetação, água e arquitetura.
- [ ] Obter aprovação de assets antes de baixar/integrar.
- [ ] Construir terreno, hidrologia, vila, edifícios, objetos e pontos locais do zero.
- [ ] Implementar colisões, superfícies caminháveis, POIs e spawn.
- [ ] Testar ambiente isolado em desktop e mobile.

## Fase 3 — Próximas localidades, cada uma do zero
- [ ] Criar novo repositório e dossiê para Ellesméra.
- [ ] Pesquisar livros e referências de Ellesméra do zero.
- [ ] Aprovar e construir todos os assets de Ellesméra.
- [ ] Criar novo repositório e dossiê para Tronjheim.
- [ ] Pesquisar livros e referências de Tronjheim do zero.
- [ ] Aprovar e construir todos os assets de Tronjheim.
- [ ] Aplicar o mesmo processo às demais cidades/regiões.

## Fase 4 — Integração global
- [ ] Fechar contrato técnico de cenas.
- [ ] Implementar carregador, descarte e streaming.
- [ ] Construir atlas global com geografia fundamentada.
- [ ] Implementar portais e destinos após cada cena existir.
- [ ] Validar continuidade, escala e safe-spawns.
- [ ] Liberar viagem rápida apenas para destinos integrados e testados.

## Estados separados por asset/cena
- [ ] Pesquisado.
- [ ] Referências reais apresentadas.
- [ ] Candidato proposto.
- [ ] Aprovado pelo usuário.
- [ ] Integrado.
- [ ] Testado tecnicamente.
- [ ] Inspecionado visualmente.
- [ ] Aprovado visualmente.


## Fase G — Sistema global de interações
- [x] Definir e implementar o registro compartilhado de interactables no runtime ELEA.
- [x] Implementar seleção contextual de alvo, alcance, prioridade, prompt e ação E.
- [ ] Implementar estados comuns de interação: início, execução, conclusão, cancelamento e restauração do controle.
- [ ] Implementar portas abrir/fechar, assentos/sentar e camas/deitar como comportamentos reutilizáveis.
- [ ] Ligar animações e âncoras específicas de cada personagem/objeto sem duplicar a lógica do runtime.
- [x] Adaptar a mesma ação lógica para mobile com botão contextual.
- [ ] Validar persistência do padrão em Carvahall, Ellesméra, Tronjheim e novas localidades.
- [ ] Garantir descarte de registros/listeners e cancelamento seguro ao trocar de cena.


## Atualização — personagens compartilhados e movimentos (30/11/2026)
- [x] Copiar para ELEA o pack de movimentos aprovado na Casa Brooklin e seus créditos por clipe.
- [x] Importar o modelo Ara aprovado de Eragon em CARVAHALL sem trocar sua aparência.
- [x] Conectar corrida livre/equipado, salto ninja, aterrissagem e combo corpo a corpo.
- [x] Reservar F para ataque e E para ação contextual global; adicionar ataque no mobile.
- [x] Mapear em Saphira os clipes reais do GLB: Idle, Walk, Fly, Roar e Attack.
- [x] Criar transições de decolagem e pouso usando Fly e movimento do root.
- [ ] Inspecionar visualmente as animações de Eragon e Saphira em desktop e mobile.
- [ ] Confirmar se o clipe Attack de Saphira lê claramente como mordida.
- [ ] Apresentar e aprovar a direção visual do sopro de fogo antes de criar o efeito.
- [ ] Implementar futuramente a montaria Eragon–Saphira dentro do sistema global de interações.


## Fase H — Vida, magia e regeneração dos atores
- [x] Criar fonte global para a vida de Eragon, a vida de Saphira e a magia de Eragon.
- [x] Exibir os três indicadores no HUD compartilhado, com paridade desktop/mobile.
- [x] Implementar dano, cura, consumo de magia e regeneração gradual parametrizável.
- [ ] Conectar dano real às colisões, inimigos e eventos de combate conforme forem implementados.
- [ ] Conectar o consumo de magia a cada feitiço antes de sua execução.
- [ ] Validar o ritmo de regeneração e a legibilidade do HUD em desktop e mobile.



## Fase I — Sistema global de NPCs (compartilhado)
- [x] Definir a regra de população autônoma em toda localidade habitada.
- [x] Documentar runtime global ELEA versus roster/rotinas locais.
- [ ] Implementar registro e ciclo de vida compartilhado dos NPCs.
- [ ] Implementar máquina de estados, agenda, pausas e transições de tarefa.
- [ ] Implementar navegação sobre rotas/superfícies, respeitando colisores e portas.
- [ ] Implementar carregamento progressivo, LOD, limites de concorrência, telemetria e descarte.
- [ ] Definir schema validado de roster e API do runtime.
- [ ] Pesquisar/aprovar modelos, roupas, props e clipes antes da integração.
- [ ] Testar a mesma população e lógica em desktop e mobile.
- [ ] Confirmar ausência de interação direta com Eragon/Saphira sem solicitação.

## Fase J — Primeira população local: Carvahall
- [x] Registrar pesquisa inicial e separar cânone, inferência e períodos.
- [ ] Fixar o recorte temporal ativo antes de montar o roster.
- [ ] Pesquisar e comparar modelos humanos reais compatíveis com a direção visual.
- [ ] Apresentar prévias reais de homens, mulheres, jovens, idosos e corpos variados.
- [ ] Aprovar direção visual e vestuário antes de gerar modelos.
- [ ] Pesquisar/aprovar animações gerais e específicas de ofício.
- [ ] Definir roster, rotas, horários, estações e entradas/saídas.
- [ ] Integrar os NPCs ao runtime global, sem lógica paralela na cidade.
- [ ] Validar tarefas, colisões, densidade, desempenho, desktop e mobile.
