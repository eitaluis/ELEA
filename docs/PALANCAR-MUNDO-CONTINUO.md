# Vale Palancar — mundo contínuo em ELEA

Decisão do usuário (30/11/2026): o vale deve ser criado dentro do mundo ativo de ELEA, conectado fisicamente a Carvahall. Não criar jogo, viewer obrigatório, destino separado ou exigir novo repositório para esta etapa. A separação técnica de módulos/repos existentes não implica separação do mundo jogável.

## Baseline verificado
- ELEA `1a16de414b78815004344d5ae753135bb8b3c010`: import e modulepreload apontam para CARVAHALL `6c067fb3cac88ef594d490b70b30a3dbb6508696`; tokens boot/main sincronizados. Preservar mudanças concorrentes.
- CARVAHALL ENV V2: `elea/modules/topography.js`, `landscape.js`, `water.js`, `settlement.js`, `elea/scene.js`. Uma malha regional de X/Z ±3600 m, norte -Z, Carvahall na origem, cachoeira com parâmetro de 805 m. Estrada renderizada apenas de Z -130 a +134 m; rio amostrado de -2200 a +2200 m; contrato de superfície caminhável ainda declara limites locais ±140/160 m. Não confundir extensão da malha com região completa ou QA de navegação.
- O pacote independente v0.1 anterior não é baseline de integração e não deve substituir ENV V2.

## Direção de implementação
ELEA mantém jogador/companheiro/câmera/input/colisão/interações/NPC/fauna e streaming. CARVAHALL mantém o conteúdo já ativo enquanto o terreno regional é ampliado por módulos, com uma única fonte de altura e hidrografia. Sem segundo player, troca de página, teleporte entre vila e arredores ou terreno sobreposto. Não alterar a câmera, os NPCs ou o trabalho ambiental paralelo sem necessidade. Antes de modificar qualquer arquivo, verificar o HEAD atual de ambos os repositórios.

## Sequência e critérios de aceite
1. Conectar visual e fisicamente a estrada existente ao campo ao sul; reconciliar limites caminháveis, relevo, água e colisões; evitar caminhada para fora de malha ou sobre paredes íngremes. Testar ida e volta em WASD/toque.
2. Planejar escala regional a partir da distância textual Carvahall–Garrow (~10 milhas), sem tratar os 7,2 km atuais como dimensão canônica. Não comprimir distâncias sem explicitar a decisão; adotar células/LOD, sem eliminar conteúdo mobile.
3. Expandir Anora, Igualda, florestas, campos, trilhas e fauna de acordo com o recorte de fim de outono anterior aos Ra'zac; depois Garrow, Therinsford, Utgard/Edoc'sil e passagem sul. Usar a direção Lauterbrunnen/Yosemite aprovada; candidatos de assets específicos continuam sujeitos ao gate de SKILL.md. Não usar legado.
4. Validar em ELEA: uma sessão contínua, mesma instância de Eragon e estado, NPCs/portas/interiores preservados, sem costuras ou buracos de terreno, sem erros de carregamento, paridade desktop/mobile e medição de FPS/memória. Registrar pins, preload e cache após cada atualização.

Fontes: Eragon, Palancar Valley, Discovery, Dragon Tales, Therinsford; Eldest, Roran. A cachoeira tem aproximadamente meia milha ou mais de altura e Garrow vive a dez milhas de Carvahall; largura e comprimento totais do vale permanecem desconhecidos. Dimensões de implementação são interpretação de produção.

Estado: decisão arquitetural registrada; ENV V2 existente integrado conforme código, QA visual não confirmado; expansão integral e continuidade testada ainda pendentes.


## Etapa sul — integração 30/11/2026
CARVAHALL `4b69f0d6b9a56d265cd0dd811d1ff5c7ef9c9749`: corredor técnico contínuo até Z=18.000 m, recorte de 7,2 × 21,6 km (não dimensão canônica), com estrada e Anora prolongados e faixas de terreno criadas/descartadas por proximidade. A referência do futuro acesso de Garrow está a 16.093,44 m pela polilinha horizontal da estrada, conforme as dez milhas do livro; não equivale a uma fazenda construída. Núcleo preservado nos testes numéricos. ELEA limita o movimento aos limites disponíveis; nenhuma viagem rápida nova. A geometria regional é provisória, sem novos assets. QA WebGL, costuras visuais, FPS/memória, vegetação e destino construído seguem pendentes.


## Etapa rural — 30/11/2026
CARVAHALL `22f124b57460033f554ab39878eed0c2f8817237`: vegetação regional por células com os GLBs já aprovados de spruce e capim; áreas de cultivo provisórias, caminho lateral e reserva da casa/celeiro de Garrow, a dez milhas de percurso horizontal desde Carvahall e separados por 30,48 m. Declividade sul do rio/estrada corrigida; 171.895 verificações numéricas da primeira revisão e 17.400 verificações adicionais de declividade descendente. Sem novos assets ou construção final. QA WebGL, medição de FPS e aprovação visual pendentes. Ver `docs/PALANCAR-RURAL-GARROW.md` da localidade.


## Garrow — preparação arquitetônica
CARVAHALL `3816b7ce8aa5091887ac7a59f30d38ef17074812`: prévia técnica opcional via `?garrowBlockout=1`, apenas próxima da propriedade, sem novos assets finais ou colisões. Dimensões provisórias da casa, varanda, celeiro e reserva do poço; 73 verificações numéricas. Dossiê de referências e candidatos em `docs/GARROW-ARQUITETURA.md`. Gate visual permanece para arte final; QA WebGL pendente.


## Garrow e saltos de teste
CARVAHALL `99963cd9e6724613c70d4502c1a31711a287b7c3`: casa, varanda, celeiro, poço estático, interiores iniciais e portas de abertura única. Terreno local nivelado; 739 condições numéricas verificadas. Carregamento sob demanda dos materiais aprovados e olmos; CORS/binários e QA WebGL pendentes. Os números 1–6 e seletor touch permitem saltar dentro da cena contínua: Carvahall, Igualda (mirante inferior), campos, Anora, Garrow, vale sul em construção. São atalhos técnicos, não viagem rápida narrativa nem encurtamento do mundo. Não habilitar Therinsford/Utgard até construção de destinos seguros. Preserva estado e instância do jogador; reposiciona câmera e Saphira, reseta movimento, verifica bounds, colisões e alturas. Testes em navegador pendentes.


## Prioridade: interiores antes da expansão
CARVAHALL `e4cdc19e29fc9d86c5e88f2a22639e9b3988a1d5`: telhados permanecem, empenas corrigidas e 11 zonas interiores (5 casas, forja, taverna, açougue, casa/varanda/celeiro de Garrow). ELEA usa `src/core/interior-camera.js`, aproxima terceira pessoa dentro do imóvel, limita paredes e teto, fallback de olho em espaço apertado, restaura exterior e evita interações não-porta entre zonas. Layouts e assets finais exclusivos por edifício ainda pendentes; não expandir vale até revisão de interiores. Sem QA WebGL nesta sessão.


Refinamento: `c09af4aff9e47ce3448c25d41e9ee1891ed2c781` corrige o vínculo das divisórias de Sloan, acrescenta alvos de inspeção e banco de Garrow usando objetos existentes; sem animações novas. ELEA limita salto sob teto e evita câmera colada ao alvo ao sair perto de parede. A primeira pessoa de contingência é decisão de produção; QA de sensação de câmera pendente.


## Garrow — primeira passagem de interiores (01/12/2026)
CARVAHALL `4ce83410e4ef58475a80a6678774726ef9f1291e`: usuário aprovou quatro modelos CC0 da Poly Haven. Carregador 1K sob demanda com limites de pacote e triângulos, descarte por distância, fallback e métricas; segunda porta, layout provisório do quarto, interações de banco/descanso/lanterna. Os binários remotos não foram acessados no ambiente de execução, nem decimados; carregamento real e QA visual pendentes. Preservar câmera e NPCs regionais. Não expandir o vale antes dos interiores. Dossiê `docs/INTERIORES-PALANCAR.md`.


## Garrow — preparação do quarto
CARVAHALL `56dcd8532e448ef32937a328e48560560813de8b`: separação das âncoras de aproximação e pose, colisão da porta mantida até abertura quase completa. Proposta de novos móveis/objetos documentada em `docs/INTERIORES-PALANCAR.md`, ainda não integrada nem aprovada. ELEA preserva a posição no fallback sem clip. Fauna, sobrevivência, terreno e NPCs preservados. QA visual pendente.


## Garrow — oito novos modelos aprovados
CARVAHALL `1a2ee0b2d9f5b32db9ce896bff197a5ba2cbd5c8`: integração dos placements e carregadores de doze modelos aprovados no total, incluindo cama, cômoda, criado, estante, pedra/concha e utensílios. Workflow prepara GLBs de 1K com limites e hashes em branch isolada; status de execução e binários ainda não verificados. Pedra/concha bloqueadas até pacote otimizado; restantes com fallback aprovado. Sem novos assets de raiz, clipes ou alteração no terreno/fauna/NPCs. 50 verificações sintéticas no módulo e parsing; QA WebGL pendente. Ver manifesto e docs/INTERIORES-PALANCAR.md.


## Interiores da vila — base técnica
CARVAHALL `dbc0e140ce712784158dd2aaf70ea3e306f106d0`: reuso de mesa e cama já aprovadas em 7 mesas e 5 camas existentes, carregamento por proximidade, escala por instância e fallback. Cinco residências com colisões de mobiliário, correções de portas e âncoras de interação. 25 verificações de navegação em grade, sem teste visual. Não alterar NPCs/terreno; forja, taverna e açougue exigem correção conjunta das estações antes de adicionar colisores de trabalho. Diferenciação visual final por imóvel e pacote Garrow ainda pendentes. Preservada a revisão paralela de Igualda e Spine.


## Interiores comerciais — circulação
CARVAHALL `a88d292cbff33caa203927bb0ad98999afed443f`: colisores dos móveis existentes e rotas revisadas de Horst, Morn e Sloan, pontos de aproximação liberados. 2.175 verificações geométricas sintéticas (trajetos fechados e conectividade da entrada); não substituem execução e QA WebGL. Sem novos assets, elenco ou mecânicas; preservada a revisão paralela do solo/capim. Acabamentos e diferenciação visual dos interiores continuam pendentes do gate visual.


## Interiores — armazenamento e ferramentas aprovados
CARVAHALL `b73c0a95e035854a31c910600bf38937d1906d15`: quatro modelos CC0 aprovados com placements e carregadores, 14 instâncias planejadas entre Seven Sheaves, Horst, Garrow e cinco residências. Colisores condicionais ao carregamento; 964 verificações geométricas de colocação e circulação. Pipeline v2 publica apenas entradas validadas e permite pacote parcial. Cesto só após redução a 5.000 triângulos; binários e WebGL não verificados. Não declarar interiores finalizados; layouts e luz individual ainda pendentes. Sem alterar NPCs, terreno ou câmera.


## Prévia técnica dos interiores
CARVAHALL `9760b8f5076e9c1335b29026e3677195ed03965c`: `?interiorPreview=1` ativa cinco plantas distintas, aberturas de janelas em toras e Garrow, e perfis temporários de iluminação por ambiente. ELEA mantém pool global de até duas luzes pontuais, apenas para ambiente atual, sem novos mapas de sombra. Modo solo; versão padrão não muda. 187 verificações geométricas na localidade. Sem execução WebGL ou aprovação visual final.


## Recuperação dos modelos e QA dos interiores
CARVAHALL `c20653d4991bfb369d680f0f2ea66e21c3d4e399`: pipeline de preparação aprovado usa empacotamento sem perdas quando possível, Blender oficial fixado e verificação glTF, revalidação do pacote parcial e logs por asset. Ainda sem confirmação dos novos binários. ELEA adiciona QA opt-in de todos os interiores desktop/mobile, posicionamento técnico validado por colisão, limites de câmera, luz e diagnóstico; não simula caminhada pela porta. Não altera layout aprovado, áudio paralelo ou multiplayer. Execução WebGL externa ainda não verificada. As plantas e iluminação da prévia aguardam aprovação explícita; não promover ao jogo padrão.


## Vale sul — extensão técnica contínua
Pedido atual de 01/12/2026 permite retomar a expansão em paralelo aos interiores, sem liberar seus designs de prévia como definitivos. CARVAHALL `0965e3546957e4dddafc50fd67e878505fd25ed9`: malha estendida de z=18.000 a 36.000 m; mesma região, estrada, Anora, ponte técnica, área reservada para Therinsford, relevo provisório de Utgard e passagem sul. 282.200 verificações numéricas e 2.289 adicionais de ordenação de estrada/tabuleiro; sem WebGL. Preservadas as coordenadas anteriores e a distância canônica de Garrow. Coordenadas novas interpretativas. Teclas 1–9 preservadas; 10–14 via Shift+1 até Shift+5, menu Locais/touch para todos. Novos destinos explicitamente blockout, não vila completa, torre final ou população. A implantação de Therinsford requer moinho de Dempton, estábulo de Haberth, ponte, povoação e NPCs próprios; gate visual antes de assets finais. Preservados som espacial, floresta da Spine e piloto de transporte NPC. Novas expansões sempre incluem atalhos seguros.


## Florestas do vale e Therinsford — revisão regional
CARVAHALL `5c29731151d025a364d71e9cd18f8cb449110c68`: aplica o mesmo conjunto aprovado de abetos adultos/jovens e LOD distante em toda a região, com densidade determinada por zonas derivadas de Eragon/Eldest, exclusão de campos/estradas/água e reservas de construções. Mantém distribuição anterior de Carvahall e relevo real atualizado da Spine. Números de densidade são interpretação de produção, sem percentuais canônicos; olmos, cottonwoods e sorveira específicos ainda requerem representação/QA. 39.716 verificações de posicionamento/determinismo e 7.724 verificações de lote, via e destinos, sintéticas. Therinsford: 16 lotes técnicos (14 residências, moinho, estábulo), quatro vias ligadas à estrada principal, sem arquitetura final ou população. Atalhos 15–18 (Shift+6–9), mesmo menu touch; contornos de lotes em ?therinsfordPreview=1. QA visual e desempenho WebGL pendentes. Não afirmar vila ou floresta finalizada.


## Therinsford — primeira construção técnica explorável
CARVAHALL `07f5b3ab5c290faca35578ec5835c266652bf26a`: 17 edifícios temporários (14 casas, moinho de Dempton, estábulo de Haberth e forja de ferreiro sem nome), entradas, tetos, colisões, zonas de câmera e mobiliário de blockout. Residências abrem porta uma vez; locais de trabalho têm acesso aberto. Cânone Eragon, Therinsford e A Name of Power; acionamento do moinho não determinado, medidas e orientação interpretativas. 13 NPCs de teste com rotas próprias e modelos genéricos já integrados, sem diálogo/comércio e sem mover Roran da fazenda. Chaves 19–21 pelo menu Locais/O e touch, preservados atalhos 1–18. 13.573 verificações geométricas, sintaxe, simulação de construção com mock e abertura da porta; não QA WebGL. Sem novos assets finais. Ponte ainda tabuleiro técnico; cavalos/arreios e acabamento aguardam integração e revisão visual. Preservadas as alterações concorrentes.


## Therinsford — revisão integrada (02/12/2026)
CARVAHALL `47ac92d1149f845e95a5c784af3f980770419c52`: 45 placements de cinco GLBs anteriormente aprovados (14 camas, mesas e cômodas de cada tipo, 2 sacos, 1 martelo), carregamento por proximidade; três cavalos genéricos temporários de Haberth, guarda-corpos e dois apoios técnicos de ponte. 4.169 verificações numéricas/relatório e parsing. Pose de deitar pendente de medir colchão e testar animação. QA WebGL e desempenho mobile pendentes. Preservados os 21 destinos e alterações concorrentes de Baldor, combate, água, relevo e memória mobile. Utgard e antiga torre no cume fazem parte do percurso do vale; saída pela fenda leste para a planície (Eragon, Therinsford). Não considerar arte final.


## Utgard e Ristvak’baen — implantação técnica (02/12/2026)
Eragon, Therinsford: Utgard isolado, precipícios negros, ravinas nevadas, cume acima das nuvens, torre pontiaguda e arruinada; acesso ao cume somente aéreo, fenda oriental e trilha junto ao Anora. Eldest, Arrow to the Heart e A Brief History of Alagaësia: posto de vigilância construído pelos elfos para conter Palancar. Planta, medidas e população ativa não especificadas. Volume opaco temporário próximo ao cume, sem interior ou pouso habilitado; escala interpretativa. Atalhos 22 (vista da torre) e 23 (trilha sul), O/touch. 191 verificações numéricas e mock, incluindo fundação e posições sobre sampler sul atual sem DTM norte, mais visada em 199 pontos. Sem asset final novo; QA WebGL, arquitetura, neve e pouso pendentes. Módulo interno ELEA; nenhuma alteração no CARVAHALL.


## Utgard — passagem sul e estudo de pouso (02/12/2026)
Eragon, Therinsford: estrada torna-se trilha estreita, percorre colinas e depressões seguindo Anora e termina em elevação com vista para a planície. Utgard é rocha escura com ravinas nevadas, cume inalcançável a pé. Eldest confirma posto de vigilância élfico. Malha técnica: ondulação localizada no corredor z=28900–35500; rio, cume e localidades anteriores preservados. Elevação de 8,96 m sobre a geometria anterior no ponto 24 (O/touch); parâmetros interpretativos. Inclinação longitudinal máxima amostrada 6,8%. Diagnóstico de pouso: duas posições candidatas com raio provisório de 5,8 m e tolerância de altura de 2 m; acesso à torre não validado, sem pouso/salto ao cume. 33.672 verificações numéricas e mock no código equivalente antes da integração. Nenhum novo asset final; neve, rocha e ruína aguardam gate visual e QA WebGL. Sem nova região ou alteração de áudio/nuvens/combate.


## Therinsford — acabamento original inicial de Dempton e Haberth (02/12/2026)
Usuário autorizou a proposta anterior nesta conversa. Cânone: Eragon, A Name of Power (mós grandes, expansão do moinho) e Therinsford (vila maior e desordenada; celeiro periférico, portas duplas, duas fileiras de baias e arreios na parede oposta). Hidráulica, planta, dez partições de baias e medidas 13 × 12 m / 18 × 24 m são interpretação aprovada de produção. Módulo `src/regions/palancar/elea/modules/therinsford-blockout.js`: cantaria/madeira, fundação, telhados individualizados, tesouras e vigas; partições de madeira e suporte de arreios; estudo provisório de mós empilhadas; prompts ancorados nas estações reais. Preservados lotes, 19–21, população, outras edificações, colisão estática e câmera global. Materiais são os compartilhados existentes; não declarar novo PBR fotográfico. M3 CC0: https://3dassets.dev/assets/canal-town-and-windmill-mill-millstones-and-tun-cd6f8efc (3DAssets.dev, 2,80 × 2,16 × 2,84 m, 4,2k tri, clip spin, GLB https://cdn.3dassets.dev/assets/36644/v1/model.glb). M2 CC0: https://3dassets.dev/packs/medieval-watermill-and-granary (51 GLBs, 10,3 MB declarados). Download direto bloqueado por DNS nesta sessão; nenhum desses GLBs baixado, inspecionado, integrado ou manifestado como ativo. Moinho atual fica a aproximadamente 62 m do eixo do rio: validar canal e desnível reais antes de colocar roda ou animar mecanismo; evitar água fictícia. Resta acabamento de arreios, pelagens específicas, material PBR e revisão urbana orgânica. Teste em JS com topografia analítica da estrada sul: 4.236 amostras de rotas de 13 humanos e 3 cavalos sem colisão estática; mock de construção/descarte 501 malhas/geometrias, 17 zonas, âncoras de inspeção livres, destinos 19–21 preservados. Não é WebGL, não mede FPS e não valida animações/QA visual. Commits d9e540f e 7eb0580, cache completo therinsford-craft-v1-20261202 até c88dbd4. Publicação conjunta a confirmar separadamente. Nenhum asset externo adicionado nesta entrega.


## Therinsford — aberturas reais e auditoria hidráulica (03/12/2026)
Continuação da arquitetura original aprovada de moinho/estábulo. 14 vãos reais de luz e ventilação com caixilhos e barras de madeira, em paredes segmentadas (6 no moinho, 8 no estábulo). Mantidas as colisões de parede para evitar travessia de janelas gradeadas; não são entradas. Nenhum novo GLB ou textura externa, nem alteração do lote, NPC, rio ou estrada. Sampler triangular atual do setor sul, sem influência dos rasters do norte: moinho x=-127,899 z=26830, piso -0,988 m, Anora x=-65,899 e superfície -15,341 m; diferença 14,353 m. 2 km a montante a água está em -14,641 m (apenas +0,7 m). Portanto uma calha curta por gravidade não abastece uma roda na altura do piso. Uma captação com roda em nível baixo e transmissão, ou implantação do moinho junto a um canal na margem baixa, requer novo estudo e aprovação da alteração visual/espacial; não fingir mecanismo funcional. M2/M3 continuam não integrados, usuário não precisa baixar manualmente nesta etapa. Testes equivalentes em JS: 4.352 assertivas incluindo 4.236 amostras de rota; partição de área de paredes e ausência de sobreposição nos vãos; mock de 641 geometrias com descarte completo. 19–21 preservados. A contagem maior de malhas exige QA de desempenho real; mock não mede FPS nem iluminação. Commit d83dbbd; cadeia de cache therinsford-daylight-v2-20261203 até c04c5fb. QA visual WebGL, mobile físico e publicação conjunta pendentes.


## Therinsford — estábulo mobiliado e busca de implantação hidráulica (03/12/2026)
Continuação da planta aprovada: 10 cochos ocos de madeira, dois batentes/folhas abertas detalhadas em tábuas, travessas e ferragens. Colisores dos cochos e folhas registrados, corredores e baias dos cavalos preservados. Sem novos GLBs; selas, arreios e pelagens específicas continuam pendentes. Busca com sampler triangular atual: z=26200–27800 (passo 4 m), ambas margens, offsets 15–24 m (passo 1 m); 5.333 candidatos aprovados nos filtros preliminares de margem/estrada/seco, 9 pontos por implantação 13×12 m. Melhor escore geral na margem leste z=27028, x=-35,742, relevo 0,177 m mas piso 8,75 m acima da água; melhor escore oeste z=26656, x=-91,432, relevo 0,94 m e piso 11,59 m acima da água. Escore combina relevo e distância do objetivo de 1,7 m de altura acima da água. Não é prova de inexistência de solução fora da malha/limites testados; nenhum sítio verificado para roda convencional ao nível do edifício. Manter moinho no lote atual e Anora intacto, não executar relocação incompleta. Próximo estudo: roda em nível baixo e transmissão vertical ou terraço baixo com acesso caminhável e intervenção limitada, apresentar antes de mudança relevante. Teste com estrada e terreno reais da região sul (JS, sem WebGL): 4.234 pontos de rota, âncoras livres, 751 geometrias criadas/descartadas em mock, 10 cochos e duas folhas; destinos 19–21 preservados. Contagem maior de malhas requer QA real. Commit a919316 e cache therinsford-stable-v3-20261203. Nenhum download manual necessário nesta etapa; publicação conjunta e QA visual pendentes.
