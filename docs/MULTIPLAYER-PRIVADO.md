# Multiplayer privado — piloto 0.8.5

## Estado e limites
Piloto consolidado para a main como fonte única, com a branch feature/private-multiplayer mantida como referência de integração. Baseline anterior à consolidação: 3b636764977ed807479c3235bbccdfc53226a0b1. Não é release final. Mesmo pin, controles e runtime nos dois dispositivos. GitHub Pages sem API permanece solo; host Node com /health habilita o lobby. Voo técnico guiado permanece disponível em solo e é desabilitado online até sincronização própria.
- Três identidades únicas, convite individual reutilizável após sair, código de sessão em memória, sem convite ou token no Git.
- Seleção após carregar. Solo preservado; Eragon usa o candidato existente. Arya/Murtagh e dragões usam marcadores neutros, não designs canônicos aprovados. Exploração livre em recorte temporal de Carvahall: adaptação não canônica.
- HTTP snapshots a cada 125 ms com interpolação no cliente. O servidor valida identidade, protocolo, formato e frequência; posições são fornecidas por clientes confiáveis, sem validação de colisão no servidor. Não é infraestrutura anticheat.
- Portas door.open são monotônicas em memória. Clientes só aplicam IDs de portas que conhecem. Sem validação de proximidade no servidor. Assentos/poses, NPCs, fauna, relógio, inventário, vida e magia não estão sincronizados. Dano e alimentação via ações principais ficam bloqueados no online. Dragões não voam nem seguem o jogador ainda.
- Sem persistência ou reconexão após expiração. Sair/fechar libera imediatamente se a requisição chega, senão em 60 s. Reiniciar servidor limpa sessões e portas.
- Frontend público (inclui solo); acesso às partidas privadas por código. Sem aprovação visual ou teste 3D em dispositivos reais.

## Rodar local
Node.js 22+ e clone da main:
```sh
git clone --single-branch --branch main https://github.com/eitaluis/ELEA.git
cd ELEA
node server/generate-invites.mjs
```
Copie server/.env.example para server/.env e coloque a lista JSON gerada em ELEA_INVITES. Não publique o arquivo nem os códigos. Inicie:
```sh
node --env-file=server/.env server/index.mjs
```
Abra http://localhost:8787. Três abas com convites distintos permitem QA local; em rede local use IP da máquina, acrescente a origem exata http://IP:8787 em ELEA_ORIGINS e libere firewall somente na rede privada. HTTP local não é adequado para internet.

## Hospedar
Servidor Node e frontend juntos no mesmo serviço HTTPS. Exemplo: Render Web Service conectado ao repositório ELEA, branch main, diretório raiz do repo, build command `node --version`, start command `node server/index.mjs`, health check /health. Configure ELEA_INVITES como JSON de três segredos fortes no painel do host. ELEA_ORIGINS deve conter a origem HTTPS exata se o host não disponibilizar RENDER_EXTERNAL_URL. Não incluir barra final. Não use GitHub Pages sozinho para online. A configuração do serviço existente e seu deploy não foram verificados nesta integração. Se o serviço já estiver ligado à branch experimental, altere a branch de deploy para main sem criar um segundo serviço.

## Deploy simplificado no Render
O arquivo render.yaml na main define um Web Service Free, Node 22, /health e três variáveis ELEA_INVITE_1/2/3 com generateValue: true. No painel Render, New > Blueprint, conecte o repositório ELEA e selecione a branch main. Revise os recursos antes de aplicar. Após deploy, abra o serviço, copie seu endereço HTTPS e os três valores na seção Environment. Compartilhe cada código apenas com seu titular. Nenhum valor real é gravado no repositório; se ELEA_INVITES estiver configurado ele prevalece sobre as três variáveis. O plano Free é para piloto, pode suspender ou reiniciar e não oferece garantia de disponibilidade nem persistência de estado.

## Convidar
Envie o endereço HTTPS do serviço e um código individual distinto por mensagem privada. Cada pessoa abre o endereço, espera o carregamento, escolhe Eragon/Saphira, Arya/Fírnen ou Murtagh/Thorn, seleciona Sessão privada, informa o código e entra. O servidor rejeita códigos inválidos, usados simultaneamente ou personagem já ocupado. Para revogar convites, substitua segredos no host e reinicie. O jogo solo não usa convite. Evite colocar os códigos em URLs ou chats públicos.

## Testes
`node --test server/*.test.mjs`; CI valida protocolo, exclusividade, portas, static serving, troca de estados entre 3 clientes e sintaxe. QA pendente: três navegadores reais, câmera, colisões, animações e mobile; latência, porta real, spawn, limpeza de recursos, hospedagem e TLS. Nenhum teste de navegador é afirmado por CI.

## Entradas explícitas (02/12/2026)
- Solo público: https://eitaluis.github.io/ELEA/ — sem redirecionamento e sem convite; não acessa H12 privada.
- Solo privado: https://elea-private-pilot-uom8.onrender.com/?mode=solo — Eragon e Saphira H12; convite individual exigido pelo endpoint de asset, não pela criação de sala. Não chama join/sync/leave. A seleção de personagem e modo é ocultada. Troca de região conserva mode=solo, mas não o convite; nova autorização pode ser necessária.
- Multiplayer: https://elea-private-pilot-uom8.onrender.com/ — opções anteriores preservadas, incluindo sessão privada. O modelo H12 continua protegido, com hash e autorização originais. Não distribuir credenciais no Git ou URL. Os três caminhos usam a mesma main; QA real de deploy e dispositivo permanece necessário.

## Separação reforçada das entradas — 02/12/2026
Pages permanece solo inclusive com parâmetros online ou seleção antiga: a escolha é normalizada para Eragon e online=false, e o ponto de entrada de PrivateSession exige disponibilidade online e host não solo. A decisão mais recente substitui a autorização anterior de H12 no Pages: nenhuma entrada pública solicita convite, lobby, health ou asset privado; publicPreview=1 continua compatível. Render privado mantém a autorização. Sem alteração de licença, assets ou credenciais. Redirecionamento relatado no celular não foi reproduzido; verificar publicação e URL real no dispositivo.

## Senhas individuais simplificadas — 03/12/2026
Por solicitação do usuário, os três acessos privados aceitam senhas diferentes de 8–128 caracteres (letras, números e caracteres Base64/Base64URL, sem espaços). Recomenda-se 12 ou mais caracteres aleatórios, sem reutilizar senhas de outros serviços; 32+ continuam válidos. O piloto mantém autorização por slot e tokens de sessão aleatórios de 32 bytes. Cinco falhas de autenticação no mesmo endereço de conexão em cinco minutos bloqueiam temporariamente tanto join quanto download protegido; o limite anterior de 20 requisições/minuto continua. IPs compartilhados podem sofrer bloqueio conjunto, e o contador em memória não é proteção definitiva contra ataques distribuídos. Não registrar nem publicar senhas. ELEA_INVITES JSON tem precedência sobre ELEA_INVITE_1/2/3. Validar configuração antes de carregar recursos remotos. Segredos existentes não são alterados pelo código. Pages continua sem senha e sem asset privado.
