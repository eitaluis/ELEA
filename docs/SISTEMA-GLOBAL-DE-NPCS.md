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


## 13. Modelos humanos Ara integrados — 30/11/2026

A pedido explícito do usuário, cinco GLBs do pacote de candidatos Ara foram adicionados ao repositório e conectados ao runtime compartilhado:

- `assets/actors/eragon.glb`: Eragon, 1,71 m medidos no GLB, 42.948 triângulos, rig de 69 juntas, Idle/Walk/Run.
- `assets/actors/npc-worker-male.glb`: arquétipo masculino adulto, 1,76 m, 41.544 triângulos, rig de 66 juntas.
- `assets/actors/npc-villager-female.glb`: arquétipo feminino adulto, 1,60 m, 27.664 triângulos, rig de 66 juntas.
- `assets/actors/npc-healer-elder.glb`: arquétipo feminino idoso, 1,57 m, 27.130 triângulos, rig de 66 juntas.
- `assets/actors/npc-young-villager.glb`: arquétipo feminino jovem, 1,51 m, 28.708 triângulos, rig de 66 juntas.

Todos os cinco possuem materiais/texturas embutidos e clipes Idle/Walk/Run. Os valores são medições do arquivo, não alturas canônicas. A anatomia base deriva de MakeHuman CC0 1.0; animações derivam da CMU Graphics Lab Motion Capture Database, conforme `assets/actors/LICENSE-Ara-MakeHuman-CMU.txt`.

### Integração técnica

- Eragon é carregado por GLTFLoader no ator global, com AnimationMixer e crossfade Idle/Walk/Run.
- NPCs são carregados uma vez por arquétipo no runtime global e clonados com SkeletonUtils.clone; cada ator tem seu próprio AnimationMixer e compartilha geometria/material para reduzir memória.
- As localidades indicam apenas `visualKey`; Carvahall associa os 12 habitantes aos quatro arquétipos. A agenda, rotas, colisores, distância de simulação e diagnóstico permanecem no mesmo runtime.
- O GLB exporta personagens voltados para +Z; o visualRoot recebe correção de 180° para respeitar o forward -Z do runtime. A posição do chão é normalizada a partir dos bounds do modelo.
- Desktop e mobile usam os mesmos binários, esqueleto e animações; a qualidade adaptativa futura não troca a população.

### Limitações ainda abertas

- A exportação humana atual não inclui Saphira. O proxy cinza do dragão permanece separado, sem ser disfarçado como modelo final.
- Eragon só tem Idle/Walk/Run. Sentar/deitar continua registrado no sistema global, mas ainda não tem animações próprias neste GLB. Ataque, salto e reação a dano também aguardam clipes adequados.
- Os quatro modelos NPC são arquétipos de população; não significam retratos individualizados e visualmente aprovados de Horst, Albriech, Baldor, Sloan, Katrina, Morn, Gertrude, Elain ou Gedric. Em particular, a distribuição dos arquétipos precisa de inspeção visual e variação adicional.
- A rotina `work` ainda executa Idle; tarefas de ferreiro, açougueiro, curandeira, curtidor e culinária requerem coreografias/props próprios.
- A integração de GLB foi concluída, mas o QA visual em jogo, mobile, FPS, memória e aquecimento ainda não foi executado; não marcar como visualmente aprovada.

Estado separado: gerado ✓ · proveniência/licença registrada ✓ · integrado ✓ · QA visual em jogo pendente · aprovação visual final pendente.

## Fauna autônoma — regra global (30/11/2026)

A população ambiental também inclui animais domésticos, de trabalho e selvagens onde o livro e o bioma sustentam sua presença, inclusive em regiões naturais sem habitantes humanoides. Cada localidade pesquisa e declara espécies, evidências (livro/capítulo), período, habitat, população, grupos, rotinas, áreas de navegação e assets aprovados. Separar presença textual de extrapolação de período, densidade e comportamento interpretativos; nunca copiar fauna indiscriminadamente entre localidades.

O ELEA deve estender o runtime de NPCs existente com perfis de espécie/locomoção (terrestre, aérea, aquática quando aplicável), tamanho e colisão próprios, orientação/pivot, clipes semânticos específicos (andar, repousar, alimentar-se etc.), grupos e horários coerentes, streaming, LOD, áudio ambiental e descarte. Não criar um motor local nem usar fallback humanoide para animal. A população humana não pode ser reduzida para acomodar a fauna; manter orçamento de renderização e frequência de simulação independentes da quantidade lógica, com paridade de conteúdo desktop/mobile. Evitar rótulos de profissão sobre animais. Sem combate, caça, montaria, domesticação, comércio ou reação direta a Eragon/Saphira até pedido explícito. Saphira continua ator/companheira específica.

O gate visual permanece obrigatório para modelos, rigs, clipes e sons; preferir licenças que permitam publicação dos recursos no pipeline web. Primeiro apresentar candidatos reais e aprovar, depois integrar e testar.

**Estado:** diretriz solicitada pelo usuário; implementação de fauna e assets ainda pendentes. O runtime atual `src/npc/npc-runtime.js` tem catálogo humanoide fixo, fallback workerMale, altura mínima de 1,2 m, correção de orientação Ara e clipes Idle/Walk fixos; esses pressupostos devem ser substituídos por configuração de espécie antes de incluir animais. Não alterar câmera, vestuário nem trabalho humano em andamento nesta tarefa.


## Sobrevivência e fauna V1 — 01/12/2026

Pedido explícito: medo, fuga, ferimentos, morte e alimentação de Saphira. Os 32 animais registrados em CARVAHALL (3 cavalos, 17 cervos, 6 ovelhas, 4 cabras, 1 vaca, 1 burro) usam seis candidatos Vinish aprovados, com carregamento independente, hash SHA-256 dos arquivos fornecidos pelo usuário e fallback de URL original. Os 22 humanos permanecem. Galinhas, lobos e ursos pendentes de asset aprovado. Cada espécie tem vida, distâncias de alerta/pânico, velocidade de fuga e recuperação de medo próprias; rebanhos propagam percepção direta. Ferimentos reduzem velocidade; mortos não renascem na sessão. Sem gore. A pose de morte é um marcador técnico, não animação final. Saphira pode consumir animal morto em alcance e restaurar vida, nunca humanos; mordida técnica da proxy exige alcance e caminho livre, não tem perseguição nem animação final. F ou ATAQUE no mobile testa dano frontal com Zar’roc equipado no inventário de teste; não se concede arma ao iniciar. E ou ALIMENTAR junto do corpo quando Saphira está próxima. Não modificar locomoção, câmera ou inventário. Navegação local valida rios, terreno, troncos e edificações; QA em navegador, FPS, assets remotos e animações finais pendentes.


## Hospedagem própria da fauna — V1

Os seis GLBs originais aprovados são armazenados em `assets/animals/` no ELEA, sem alterar geometria ou animações. O catálogo contém as dimensões, triângulos, fonte, licença e SHA-256 conferidos nos ZIPs enviados pelo usuário. O script `tools/prepare_fauna.py` aceita os ZIPs originais em modo offline ou os endereços oficiais e só publica os seis juntos quando todos correspondem exatamente ao catálogo. O loader não usa mais URLs do fornecedor. Não mesclar a alteração sem os seis binários verificados e o relatório `validation.json`. O teste de navegador deve verificar carregamento, deslocamento e fuga; não equivale a QA visual final, FPS mobile ou caça finalizada. Nenhuma alteração de roster, câmera ou locomoção humana.

## Figurinos masculinos v3 — candidato autorizado para teste

Eragon e arquétipo workerMale recebem o figurino Red_Ilya aprovado, com quatro peças rigadas e mapas 1K. Importação, renderização de poses e exportação verificadas no Blender. Validação estrutural GLB confirma os clipes Idle/Walk/Run e juntas originais. Pequenas interseções nos ombros ainda existem. Licença feminina pendente; modelos femininos, rotinas, população, câmera e localidades preservados. QA visual no jogo e mobile pendente. Créditos em assets/actors/README.md.

## Aves de Palancar V1 — 01/12/2026

Cinco modelos Vinish aprovados, originais e LODs publicados com crédito CC BY 4.0 e hashes; seis clipes Idle, Walk, Peck, Call, Fly, Glide e skin preservados. Redução de cerca de 80% dos triângulos; distância de troca com histerese (6 m aves pequenas, 12 m galináceos, 18 m rapinantes). Roster local: 41 aves, 95 NPCs totais. `src/npc/bird-flight.js` controla repouso, decolagem, circuito aéreo, fuga, retorno, pouso e queda; medo e saúde compartilhados. Refúgios em solo aberto e altura relativa ao terreno; não há solver de copas/galhos ainda. Corujas não voam rotineiramente de dia; modo noturno depende de relógio global futuro. Galináceos têm voos curtos de fuga. Animais mortos no ar caem antes de poderem ser consumidos. Não há sons novos aprovados nem cascos atribuídos às aves. Respeito narrativo de Saphira a águias a implementar quando existir escolha de caça autônoma; não impedir dano explícito. Teste isolado de ciclo completo, fuga e morte passou; QA de WebGL, animações e FPS mobile pendente. Nenhum asset de fauna terrestre, modelo humano ou de Saphira modificado.

Integração corrigida diretamente sobre o runtime reativo atual (319faab), preservando clipes humanos de combate/trabalho, diagnóstico de rig, transporte e o pin mais recente da cena. Os sons específicos de aves permanecem pendentes; banco de natureza existente preservado. A verificação isolada não comprova a circulação no jogo completo.
