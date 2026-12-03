# Arquitetura — ELEA construído do zero

## 1. Princípio de produção

Esta arquitetura define uma reconstrução integral do mundo explorável de Alagaësia. As versões antigas de CARVAHALL, ELLESMÉRA, TRONJHEIM e demais localidades são legado descartado e não alimentam a nova produção.

O ELEA é o único repositório de produção. Runtime compartilhado e localidades permanecem separados por módulos internos (`src/regions/`), nunca por repositórios próprios. A migração da produção ativa de Palancar inclui código, assets preparados, documentação e testes; não inclui `legacy-archive`, ELLESMERA ou TRONJHEIM antigos. A migração dos módulos ativos e dos pacotes preparados foi concluída: Palancar e a prévia de Du Weldenvarden usam caminhos internos. Dependências de terceiros ainda existem; não confundir migração do mundo ativo com operação sem rede. Assets com restrição de redistribuição não entram na main pública.

## 2. Responsabilidades

### ELEA — hub global
Mantém exclusivamente os sistemas compartilhados novos:
- runtime e ciclo de vida das cenas;
- estado global do mundo e do jogador;
- personagem principal e companheiros definitivos, depois de pesquisa/aprovação;
- câmera, input, física-base e interações comuns;
- registro global de interactables e ações contextuais reutilizáveis;
- recursos globais dos atores (vida de Eragon, vida de Saphira e magia de Eragon), regeneração e HUD;
- atlas global, destinos e portais;
- streaming, descarte, LOD, telemetria e manifestos.

### Módulos de localidades
Cada localidade nova mantém:
- documentação de cânone e evidências;
- referências oficiais, naturais/históricas e de produção;
- terreno, geografia, arquitetura, interiores, objetos, vegetação e áudio;
- colisores, superfícies caminháveis, pontos locais e portais;
- manifesto de assets com origem, licença e medições;
- adaptador para o contrato ELEA, testes isolados e checklist.

### Módulos regionais
Grandes regiões naturais devem usar módulos internos, com fronteiras e streaming independentes dentro de ELEA. O tamanho do Git não determina o consumo de memória no navegador.

## 3. Grafo de cenas e carregamento

O mundo é uma rede de ambientes 3D caminháveis. Cada localidade declara identidade, versão, origem, limites, entradas/saídas, conexões, spawn seguro e dependências.

Somente a cena ativa e vizinhos imediatos necessários são carregados. Ao atravessar um limite, o hub transfere o jogador e descarta recursos que não são mais necessários. Viagem rápida fica desabilitada até a cena nova estar integrada e possuir spawn validado.

## 4. Escala e coordenadas

- Unidade de runtime proposta: metro.
- Convenção proposta: Y-up, forward -Z, sistema destro.
- Cada cena informa origem e transformação para o espaço global.
- Coordenadas, distâncias e limites não pesquisados permanecem nulos.
- A convenção técnica não é evidência de distância ou posição canônica.
- Continuidade de terreno, água, estrada e vegetação precisa ser verificada nos dois lados de um limite.

## 5. Personagens e sistemas compartilhados

Os atores finais serão pesquisados e selecionados do zero, sem modelos ou rigs importados de builds anteriores. As silhuetas primitivas atuais servem apenas para validar movimento e escala provisória.

O controlador final será projetado e testado dentro do ELEA. Não importar controladores de projetos anteriores. A aparência, anatomia, roupas, dimensões e comportamento visual de personagens/dragões dependem de pesquisa e aprovação específicas.

Toda localidade utiliza a mesma instância global de jogador, companheiros, câmera, física e input.

## 6. Performance e organização

- `index.html` permanece um carregador mínimo.
- Separar runtime, UI, controles, personagem, regiões, modelos, texturas, áudio e dados.
- Nunca embutir assets binários em HTML/JS.
- Usar LOD, instancing, culling e carregamento por distância/célula quando apropriado.
- Descarregar geometrias, materiais, texturas, listeners e timers ao sair de uma cena.
- Desktop e mobile compartilham exatamente a mesma geometria e lógica de jogo.

## 7. Atlas e viagem

O atlas global representa posições e ligações pesquisadas. Destinos sem cena construída aparecem apenas como planejados; não podem ser usados para viagem rápida.

Teclas projetadas: O para Atlas Global e Tab para mapa local. Controles equivalentes devem existir no mobile. As teclas só serão fixadas quando o sistema correspondente estiver implementado.

## 8. Projetos anteriores

Os repositórios antigos podem continuar online, mas ficam fora do grafo de dependências do novo ELEA. Não importar seus modelos, cenas, materiais, mapas, código, medidas, transformações ou aprovações. Qualquer exceção exige reavaliação documentada e aprovação explícita do usuário.


## 9. Interações e recursos globais

As localidades fornecem somente pontos de interação e callbacks próprios dos objetos. O hub ELEA seleciona o alvo disponível mais próximo, verifica alcance e prioridade, apresenta o prompt, recebe E/toque e coordena a execução. O sistema central suporta door.toggle, door.open, door.close, sit, lie-down, mount, dismount, inspect, talk, take e use.

A lógica local de uma porta pode mover sua malha; porém seleção, alcance, comando, prompt, disponibilidade e ciclo de interação permanecem globais. Camas, assentos e pontos de montaria seguem o mesmo padrão. Ao trocar de localidade, os registros anteriores são descartados e os da nova cena são registrados no mesmo sistema.

O hub mantém uma única fonte de verdade para os recursos dos personagens: vida de Eragon, vida de Saphira e magia de Eragon. Dano, cura e consumo de magia são enviados pelo recurso compartilhado; indicadores e regeneração não são implementados separadamente por cidade.



## 10. População autônoma em todas as localidades habitadas

Toda localidade que o livro apresenta como habitada recebe NPCs ativos. ELEA mantém um único runtime global de população (criação/descarte, estados, agenda, navegação, animação, streaming e desempenho); cada cidade ou região fornece seu próprio roster, profissões, tarefas, rotas, pontos de trabalho, recorte temporal e evidências narrativas. Não duplicar o runtime nas cidades nem transferir automaticamente o elenco/costumes de Carvahall.

O contrato e as regras estão em [Sistema global de NPCs](SISTEMA-GLOBAL-DE-NPCS.md). A pesquisa separa cânone, inferência e ambientação, sem misturar períodos. Interação direta com Eragon/Saphira não é comportamento padrão. Modelos, roupas, ferramentas e animações seguem o gate visual da SKILL antes de qualquer integração.

## Multiplayer privado (piloto)
Um único runtime e cena fixada para solo/online, desktop/mobile. O host Node oferece `/health` e API de sala; GitHub Pages mantém solo sem exigir servidor. O piloto sincroniza posições e portas abertas, não NPCs, fauna, recursos, poses ou inventário. Ver `MULTIPLAYER-PRIVADO.md`.

### Publicação e paridade contínuas
A main é a fonte única para as quatro modalidades. Toda atualização local integrada deve atualizar pin/preload/cache e toda nova ação deve ter equivalente touch no mesmo ciclo. Pages e Render publicam main; a branch experimental não é fonte de produção. Ver AGENTS.md. Paridade de conteúdo não implica sincronização de estado online.

## Publicação conjunta obrigatória — decisão do usuário (02/12/2026)
- TODA atualização de produção, inclusive assets, correções e alterações de conversas paralelas, usa a mesma `main` de ELEA e deve ser publicada em GitHub Pages e Render. Não manter versões divergentes por região, modo ou dispositivo.
- A entrega só é considerada publicada quando o SHA de Pages e o SHA ativo do Render correspondem ao mesmo commit de produção. O workflow `Release parity` verifica ambos; o `/health` do Render informa a revisão, nunca credenciais. Se houver divergência, tratar como pendência P0, não como entrega concluída.
- Preservar acesso Pages solo, Render solo/online, Saphira compartilhada com autorização, paridade desktop/mobile e cache/imports. QA explícito e assets restritos continuam sujeitos às regras existentes. Testar as modalidades relevantes, distinguir publicação de aprovação visual.
- Usar auto-deploy da main; se o serviço não acompanhar a main, corrigir o vínculo ou configurar o deploy hook secreto oficial do Render (`RENDER_DEPLOY_HOOK`) no GitHub Actions, sem gravar o URL no código. Ver `docs/PUBLICACAO-CONJUNTA.md`.
