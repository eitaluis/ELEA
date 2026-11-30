# Sistema global de NPCs — Alagaësia / ELEA

**Escopo obrigatório:** toda cidade, vila, fortaleza, aldeia, acampamento e qualquer outro lugar habitado do mundo Alagaësia/ELEA. Carvahall é a primeira localidade a receber população; não é uma exceção nem dona do sistema.

## 1. Regra do mundo

Todo lugar que o livro apresenta como habitado deve conter pessoas compatíveis com aquele lugar, período e contexto. A população deve produzir a sensação de uma comunidade em funcionamento: pessoas trabalhando, caminhando, transportando objetos, entrando e saindo de construções, conversando entre si, descansando e cumprindo tarefas coerentes com o espaço.

Não basta espalhar figuras paradas. Cada NPC deve ter uma rotina autônoma, ainda que simples, e ocupar um papel legível no ambiente.

A quantidade de pessoas não é arbitrária: deve respeitar a escala e a densidade descritas na fonte. Uma vila remota não recebe automaticamente a multidão de uma capital; uma fortaleza militar não recebe os mesmos ofícios de um vilarejo agrícola; uma cidade élfica não herda os costumes de uma comunidade humana.

## 2. Separação obrigatória de responsabilidades

### Runtime global — repositório ELEA

O runtime compartilhado é responsável pelo mecanismo, não pela cultura de cada localidade:

- registro, criação e ciclo de vida dos atores;
- máquina de estados e agenda de atividades;
- deslocamento entre pontos de rota e estações de trabalho;
- navegação sobre superfícies caminháveis e respeito a obstáculos/portas;
- orientação do corpo, transições, pausas, mudança de ritmo e variação temporal;
- carregamento de modelos e animações aprovados, mixers, mapas de clipes e anexação de ferramentas;
- streaming por proximidade, LOD, limites de concorrência e descarte;
- separação entre comportamento ambiental, social e interação direta com o jogador;
- diagnósticos e telemetria de população.

O runtime não define que um personagem seja ferreiro, agricultor, elfo, anão, mercador ou soldado. Também não escolhe as roupas, objetos, arquitetura ou agenda de uma localidade.

### Pacote local — repositório de cada localidade

Cada localidade fornece somente os dados e os recursos próprios daquele lugar:

- roster de habitantes e identidades nomeadas/anônimas;
- livro, capítulo, período e evidências de cada personagem/atividade;
- profissão, tarefa, estação de trabalho, objetos usados e rotas locais;
- horários, tempos de permanência, destinos e relações sociais;
- candidatos visuais e assets aprovados para cada NPC;
- mapeamento dos clipes necessários e observações de animação específica;
- notas que distinguem cânone textual, inferência funcional e ambientação.

Uma cidade pode configurar dezenas de rotinas diferentes sem duplicar o runtime. Outra cidade reutiliza o mesmo motor técnico, mas não recebe automaticamente nenhuma das pessoas, profissões, roupas, tarefas ou rotas de Carvahall.

## 3. Cânone, período e inferência

Cada NPC e cada atividade precisa ser classificado:

- **Cânone textual:** identidade, profissão, relação, local, ação ou costume explicitamente descrito no livro.
- **Visual oficial/editorial:** aparência mostrada em ilustração oficial ou autorizada; identificar artista e edição. Não transforma todos os detalhes da imagem em descrição textual.
- **Inferência funcional:** ação necessária para tornar visível uma profissão descrita (por exemplo, um ferreiro executando trabalho de forja).
- **Ambientação interpretativa:** rotina cotidiana plausível, usada quando o livro não detalha cada minuto da vida do morador. Deve ser marcada como interpretação e não contradizer a obra.

Toda definição inclui livro e período. **Não misturar épocas diferentes da saga na mesma população ativa.** Mudanças de governo, destruição, guerra, evacuação, retorno, reconstrução, crescimento ou morte de personagens exigem variantes temporais próprias. Uma localidade pode ter mais de um conjunto de população, mas só um recorte coerente deve estar ativo de cada vez.

Não transformar exemplos do jogador em fatos canônicos sem verificar o texto. Por exemplo, uma pessoa cortando madeira pode ser coerente com uma região rural, mas isso não prova que exista ali uma profissão local de lenhador. O documento da localidade deve registrar a diferença.

## 4. Comportamento autônomo

O ciclo básico de um NPC é:

`atividade → pausa → deslocamento → chegada → nova atividade → retorno ou próximo destino`

Estados genéricos sugeridos:

- `idle`: repouso, observação e pequenas mudanças de postura;
- `walk` / `run`: deslocamento entre pontos;
- `work`: ação em uma estação de trabalho;
- `carry`: transportar ferramenta, carga ou produto;
- `social`: conversa/gesto com outro NPC, quando sustentado pela rotina local;
- `enter` / `exit`: transição por uma porta ou passagem válida;
- `rest`: sentar, repousar ou dormir em local apropriado.

A localidade define quais estados e transições são usados; o runtime dá execução consistente a eles.

### Regras de movimento

- Rotas devem respeitar terreno, colisores, portas, mobiliário, água e áreas inacessíveis.
- NPCs não devem atravessar paredes, atalhos sólidos ou outros personagens.
- Evitar sobreposição e agrupamentos rígidos; variar distância interpessoal e fase de animação.
- A chegada a um ponto deve alinhar posição, orientação, altura do piso e objeto de trabalho.
- Entradas e saídas de edifícios precisam usar portas e passagens realmente disponíveis.
- Interrupções, mudanças de rota e descarregamento da cena devem terminar com segurança, sem atores congelados ou recursos órfãos.

### Uso do ambiente e de objetos

O NPC pode usar ferramentas, balcões, forjas, mesas, poços, carroças, bancos ou outros elementos do cenário quando essa ação fizer parte da definição local. O objeto precisa existir no cenário e o ponto de uso deve ser validado. Um prop deve seguir a mão, o ombro, a cabeça ou a estação correta durante toda a animação; não pode flutuar nem atravessar o corpo.

## 5. Relações sociais e limite de interação com o jogador

NPCs podem conversar, trabalhar em conjunto, trocar objetos e reagir uns aos outros quando a cena e o livro sustentarem isso.

**Não implementar automaticamente interação direta com Eragon ou Saphira.** Diálogos controlados, missões, comércio, combate, seguir o jogador, reconhecer sua presença, reagir ao jogador, oferecer ajuda ou bloquear passagem são sistemas separados. Só entram quando forem solicitados e aprovados para a localidade/período.

A população ambiental deve continuar funcionando sem depender de o jogador se aproximar ou emitir comandos.

## 6. Aparência e animação

A direção de personagem será pesquisada por localidade, mas seguirá um padrão técnico coerente com o mundo:

- variedade de gênero, faixa etária, altura, peso, estrutura corporal, pele, rosto, cabelo e vestuário;
- silhuetas e roupas coerentes com profissão, clima, cultura, recursos e período;
- personagens nomeados devem respeitar descrições textuais e visuais disponíveis;
- moradores anônimos podem variar, mas os detalhes não descritos são escolhas de produção;
- evitar clones com o mesmo rosto, roupa, proporções ou sincronização.

Ara 3D é um candidato técnico para os humanos: oferece rig, morphs de corpo/idade, GLB e animações gerais. Isso não aprova automaticamente um modelo, roupa ou coreografia para ELEA. Cada pacote de personagens precisa de prévias reais, origem/licença, avaliação do rig e custo mobile, e aprovação explícita antes de qualquer integração.

Animação genérica não deve ser apresentada como uma ação de ofício específica. Caminhar, carregar, conversar ou varrer pode usar clipes gerais compatíveis; bater metal, cortar carne, serrar madeira, curtir couro, colher ou manejar ferramentas exige clipe específico ou pose/coreografia criada e aprovada para aquela tarefa.

## 7. Contrato de dados local

O formato técnico final será consolidado no runtime ELEA. O pacote local deve conter, no mínimo, conceitos equivalentes a:

- `id`, `name`, `identityType` (nomeado/anônimo), `periodId`;
- `canonStatus`, `bookSource`, `chapter`, `evidenceNotes`;
- `profession`, `taskId`, `workstationId`;
- `modelAssetId`, parâmetros visuais aprovados e proveniência;
- `routeId`, `waypoints`, `speed`, `dwellRange`, `schedule`;
- `animationMap`, `props`, `socialLinks`;
- limites de atividade, condições de disponibilidade e notas de interpretação.

Os waypoints e estações são coordenadas de produção dentro da cena e não coordenadas canônicas, salvo quando o livro realmente as fornece.

## 8. Desktop, mobile e desempenho

Desktop e mobile usam a **mesma população, modelos, agenda, rotas, tarefas, lógica e densidade de mundo**. Só são permitidas diferenças técnicas de carregamento, resolução, LOD, distância de detalhe, orçamento de animação e interface/controle; não criar uma vila vazia ou população diferente no celular.

Usar carregamento progressivo por proximidade, limites de concorrência, redução de atualização para atores distantes, culling e descarte completo ao sair da cena. O jogador não deve precisar esperar a população inteira carregar para explorar.

## 9. Gate visual obrigatório

Antes de integrar qualquer modelo, roupa, ferramenta visual ou animação final:

1. pesquisar a passagem do livro e o período;
2. separar cânone, referência oficial e inferência;
3. localizar fontes visuais e analogias adequadas;
4. comparar assets reais e inspecionáveis;
5. verificar autor, licença, formato, escala, polígonos, texturas, rig, clipes, eixos, pivot, loaders e custo mobile;
6. apresentar prévias reais e comparação ao usuário;
7. aguardar aprovação explícita.

Blockout técnico pode testar escala, portas e circulação, mas não define anatomia, vestuário final ou aparência canônica. Não reaproveitar ativos, código, screenshots ou aprovações das localidades antigas.

## 10. Fases de implantação

1. Documentar e aprovar o contrato global de NPCs.
2. Implementar e testar o motor técnico no ELEA, sem depender de uma cidade específica.
3. Pesquisar a população e o período de uma localidade.
4. Apresentar e aprovar direção visual e animações reais.
5. Integrar modelos, tarefas, ferramentas, rotas e agenda locais.
6. Testar navegação, entrada/saída, colisões, estabilidade, desktop e mobile.
7. Inspecionar visualmente e registrar estados separados: pesquisado, apresentado, aprovado, integrado, testado e aprovado visualmente.

Carvahall é a primeira população local deste processo. Ellesméra, Tronjheim e qualquer lugar habitado no futuro deverão passar pelas mesmas etapas, usando o mesmo runtime e seu próprio dossiê de cânone.


## 11. Registro de decisão — base técnica humana (30/11/2026)

O usuário aprovou **Ara 3D Gen como base técnica de corpo humano e rig para NPCs humanos** de ELEA.

Escopo exato da aprovação:
- Aprova a ferramenta/tecnologia para construir corpos humanos e o esqueleto/skin weights.
- Não aprova automaticamente rostos específicos, aparência de personagens nomeados, cabelo, roupas, materiais, ferramentas, acessórios, animações específicas ou qualquer design final.
- Cada população local continua precisando de pesquisa narrativa e comparação visual própria.
- A decisão não cobre elfos, anões, Urgals, dragões, animais ou quaisquer corpos não humanos; esses exigem soluções próprias.

Referências técnicas atuais:
- Ara usa a anatomia MakeHuman CC0, com 935 morph targets e 219 controles de detalhe.
- O rig de jogo tem 65 ossos com nomes Mixamo; também existem as variantes lite de 25 ossos e full MakeHuman de 163 ossos.
- Exporta GLB/FBX com rig e animações; Three.js carrega GLB diretamente.
- O nível Low é listado em aproximadamente 25–50 mil triângulos por personagem vestido. A densidade ativa e o custo mobile precisam ser medidos no jogo; não assumir que todos os NPCs podem ficar simultaneamente em detalhe alto.
- Clones podem compartilhar geometria e texturas; usar esse recurso do runtime somente após teste de variação visual e desempenho.

Fontes: https://ara3dgen.com/docs/characters/ · https://ara3dgen.com/docs/rigging/ · https://ara3dgen.com/docs/engines/ · https://ara3dgen.com/docs/library/

**Estado da decisão:** plataforma de corpo/rig aprovada; trajes, aparência, animações e assets locais ainda passam pelo gate visual individual.


## 12. Primeira entrega técnica — runtime e Carvahall (30/11/2026)

O motor compartilhado foi implementado em `src/npc/npc-runtime.js` e conectado ao loop central de `src/main.js`. A primeira população local foi integrada em `CARVAHALL/elea/npc-population.js`, exposta pela cena da cidade no campo `npcPopulation`.

**Capacidades disponíveis nesta entrega**
- Criação/descarte centralizado dos atores, estados e atualização por frame.
- Rotas locais com pausas, caminhada, orientação, movimento corporal procedural e estados ambientais `idle`/`work`.
- Bloqueio por colisores AABB já fornecidos pela localidade, tentativa de desvio lateral e espaçamento simples entre NPCs.
- Visibilidade por distância e redução da frequência de simulação dos atores mais afastados.
- Diagnóstico consultável via `window.ELEA_RUNTIME.npcDiagnostics.snapshot()`.
- Desktop e mobile usam o mesmo roster e o mesmo comportamento; não há interação direta com Eragon/Saphira.

**Limites explícitos**
- A navegação ainda segue pontos de rota configurados, não um navmesh/A* universal.
- Não há streaming de NPCs por células nem LOD de personagem final.
- Os atores atuais são proxies cinza articulados com etiquetas de identificação. Não são os modelos finais aprovados.
- O estado de trabalho é apenas uma postura/movimento sutil genérico. Não simula fielmente tarefas de ofício.
- Rotas não incluem entrada/saída genérica de casas. O runtime não abre portas por conta própria.
- O curtume de Gedric ainda precisa de espaço/estação local.

**Validação**
- Sintaxe dos módulos e integração principal verificadas.
- QA em navegador, teste visual de percurso, medição de FPS, teste em dispositivos desktop/mobile e inspeção de interseções ainda pendentes. Não marcar como visualmente aprovado até realizar esses testes.
