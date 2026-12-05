# Saphira H12 — entrega nativa privada (condicional)

## Objetivo
O mesmo jogo no Render, solo e multiplayer, desktop/mobile, carrega a candidata H12 automaticamente ao entrar com o convite já existente. Sem seleção manual de arquivo por jogador. O GitHub Pages continua sem o asset licenciado; a mesma main controla os dois ambientes. O modo de prévia local anterior continua disponível somente para inspeção pessoal.

## Fonte persistente (ainda não provisionada)
O serviço existente usa o plano free do Render: o disco local é efêmero; não guardar a única cópia nele. Quando os direitos de distribuição forem confirmados, usar um repositório GitHub **privado** de assets, acessível apenas ao titular e a um token de leitura do servidor. Não incluir arquivos licenciados no repo público ELEA. O conector disponível não cria repositórios privados nem transfere diretamente estes binários; a fonte precisa ser provisionada pelo titular ou por uma ferramenta autorizada que possa transferir arquivos.

Arquivos na raiz da fonte privada:
- Saphira_H12.glb — 23.189.092 bytes, SHA-256 5cc1d8cf346113ccc73a23eaeebb57cd64d2dd0c673b1250cc9871bdb4205f12
- Saphira_H12_mobile.glb — 11.793.664 bytes, SHA-256 41bd1baed529cc00b624a00501f7388459b90901b54e0c0c9d9390ac5427f234

Configurar no dashboard do Render (somente depois de verificar direitos):
- ELEA_SAPHIRA_PRIVATE_REPO: owner/repo privado
- ELEA_SAPHIRA_PRIVATE_REF: hash de commit de 40 dígitos da fonte
- ELEA_SAPHIRA_PRIVATE_TOKEN: token granular de leitura Contents, limitado ao repo privado; inserir diretamente no dashboard, nunca no chat ou no código
- ELEA_SAPHIRA_ALLOWED_SLOTS: índices 1,2,3 dos convites autorizados (se todos os participantes estiverem autorizados, 1,2,3)
- ELEA_SAPHIRA_PRIVATE_ENABLED: 1

Sem configuração completa, a função permanece inativa. O servidor valida a identidade dos convites, limita tentativas, lê a revisão fixa do GitHub, verifica tamanho e SHA-256, mantém cache em memória e retorna apenas via POST com no-store. Os bytes são necessários à renderização client-side: a autenticação evita acesso público, mas não impede extração pelo participante autorizado. **Não é uma solução que, por si, comprove conformidade de licença.** Não ativar para terceiros sem permissão. A licença Envato Elements restringe extração/reuso de asset separado; a licença CC BY-NC-SA da cabeça foi informada pelo usuário e não confirmada diretamente. Compatibilidade do híbrido não verificada. Fontes: https://help.elements.envato.com/hc/en-us/articles/360000628966-Envato-Elements-License e https://creativecommons.org/licenses/by-nc-sa/4.0/ .

## Runtime
A H12 usa o rig e os 13 clipes existentes, escala de produção 67,867 m de envergadura, clipe experimental Ground_Compact_H11_Test em repouso, alinhamento de eixo e altura. Clone de rig independente para a Saphira associada a Eragon remoto. Arya e Murtagh mantêm seus dragões provisórios, sem copiar Saphira. Solo privado pede o mesmo convite; sessão multiplayer mantém protocolo de posição/yaw. Não há sincronização de poses de voo, montaria, locomoção ou novos comportamentos. Posicionamento em clareira heurístico; se não houver espaço não entra como Eragon; deslocamentos de teste não teletransportam a dragonesa para o interior de casas. O voo guiado do proxy fica desativado quando a entrega nativa estiver configurada. Não alterar escala entre dispositivos; apenas resolução de textura.

## Critério de pronto
Servidor autorizado, fonte persistente, permissão documentada, teste real de carregamento em todos os dispositivos, identificação de Saphira em clientes locais e remotos, ausência de falhas/duplicações e colisões aparentes. A mera publicação deste código não significa que o GLB esteja hospedado ou que o modelo esteja visível.

## Revisão 02/12/2026 — chamado com H12
Fonte privada ELEA-ASSETS possui os dois arquivos com nomes/tamanhos previstos (metadados Git conferidos; SHA-256 validado pelo servidor quando entregar). Provisionamento/autorização/deploy não confirmados; não alterar credenciais/licenças. Solo autorizado Eragon conserva combate e inventário com H12. O controlador usa envelope conservador medido em repouso (mínimo 36 m), anéis proporcionais, altitude maior, orientação +X e voo em vez de caminhada. Usa somente um clipe Fly existente, com tracks finitos e checagem de translação horizontal dos roots identificados; se ausente/incompatível, não desloca H12. Decolagem/pouso reutilizam Fly e translação do root, não são clipes dedicados. Proteção H12 aproxima/intimida; sem mordida até calibrar cabeça, alcance, pose e contato. Sem prova de colisão com copas ou volumes animados. Proxy permanece no modo público/QA até fonte legalmente disponibilizada; nenhuma redistribuição. Inspeção real e deploy pendentes.

A entrada/atalhos do modo privado agora medem o envelope de repouso antes de escolher clareira. Amostram terreno ao redor e mantêm o ponto inicial de Eragon pelo menos 5 m além do raio conservador. Sem prova de colisão com árvores ou geometria animada; posicionamento ainda heurístico.

## Paridade das três entradas — 02/12/2026
A decisão mais recente (02/12/2026) revoga a exigência de autorização no Pages: toda entrada pública utiliza a representação provisória existente e não solicita os bytes privados. Render privado continua usando o factory global e os bytes autorizados. QA explícito (`publicPreview=1`, prévia de interior ou arquivo local) continua separado. Acesso não anônimo, não amplia convites nem concede direitos de redistribuição. CORS limitado a Pages, health e endpoint de Saphira; manter credenciais somente no servidor. Revisão H12 de produção permanece a atual; V3 de voo ainda em avaliação. Validar deploy e os três modos antes de declarar paridade visual.

## Piloto de movimento acessível — 03/12/2026
Pedido explícito para ativar gameplay antes do próximo GLB. Sem substituir a H12 ou divulgar o modelo. A H12 original não tem Fly. O seletor aceita somente Flight_Pose única, estática, com tracks de quaternion unitário e sem translação, se não houver Fly válido. A cópia H12_Flight_QA anexada (mesmos clipes originais) foi inspecionada: Flight_Pose, 37 canais de rotação, variação zero; extremos Y -0,386/10,052 m e raio horizontal de vértices 37,34 m. Parâmetro de recall provisório 44 m; posição inicial mantém seu raio anterior. Pose aérea somente em cruzeiro, repouso compacto em subida/descida/espera; sem batimento ou áudio de asas falso. Rótulo de chamado técnico. Mesmo protocolo idle/fly existente no online. Isso não valida a trajetória com copas ou colisores altos e pode impedir recall em clareiras apertadas. H12 privada solo: E/toque em exterior seguro, a distância radius+1 até radius+22, aciona reverência profunda já calibrada; E levanta após pose held. Bloqueia recall e viagem durante assistência. Não prende ou transporta Eragon e não é montaria. Sem alteração de binários, licença ou credenciais; sem efeito V18. QA do modelo pinado/browser e publicação ainda pendentes. 


## Black Dragon V6 — aprovação visual e prévia local (04/12/2026)
Usuário aprovou a candidata V4/V6 e solicitou integração. GLB autocontido 19.446.040 bytes, SHA-256 597e85936ba432434939311dcc4a7747655c45624b1ec8fb511698fab12107d8, 167 juntas, 37.762 triângulos, cor e normal map. Fonte Dennis Haupt (3DHaupt), Black Dragon with Idle Animation; atribuição de terceiros indica CC BY-NC 4.0, licença da página original ainda não verificada. Sem binário na main ou ativação de distribuição. Conversão de FBX Idle (12 Hz), Fly/Glide/Hover e Mount_Assist experimentais, quatro influências por vértice; erro p99 amostrado <=0,035 m e máximo <=0,142 m. Inspeção no mundo via ?saphiraPreview=1, seleção GLB pessoal e clipes; mantém os guards sem voo/montaria jogáveis, sem autorização server-side. Raio de inspeção conservador existente, não dimensões canônicas. Próximos: licença, QA WebGL, envelope e assento medidos, piloto compartilhado e protocolo online antes da promoção.
