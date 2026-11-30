# Arquitetura — ELEA construído do zero

## 1. Princípio de produção

Esta arquitetura define uma reconstrução integral do mundo explorável de Alagaësia. As versões antigas de CARVAHALL, ELLESMÉRA, TRONJHEIM e demais localidades são legado descartado e não alimentam a nova produção.

O ELEA será formado por um hub central e localidades independentes, cada uma produzida do zero em seu próprio repositório. A separação de repositórios organiza o trabalho; não significa reaproveitar o conteúdo antigo.

## 2. Responsabilidades

### ELEA — hub global
Mantém exclusivamente os sistemas compartilhados novos:
- runtime e ciclo de vida das cenas;
- estado global do mundo e do jogador;
- personagem principal e companheiros definitivos, depois de pesquisa/aprovação;
- câmera, input, física-base e interações comuns;
- atlas global, destinos e portais;
- streaming, descarte, LOD, telemetria e manifestos.

### Repositórios de localidades
Cada localidade nova mantém:
- documentação de cânone e evidências;
- referências oficiais, naturais/históricas e de produção;
- terreno, geografia, arquitetura, interiores, objetos, vegetação e áudio;
- colisores, superfícies caminháveis, pontos locais e portais;
- manifesto de assets com origem, licença e medições;
- adaptador para o contrato ELEA, testes isolados e checklist.

### Repositórios regionais
Grandes regiões naturais podem ter repositório próprio quando o volume geográfico, de assets ou de equipe justificar.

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


## 8. Interações globais reutilizáveis

As interações de gameplay são um sistema compartilhado do ELEA, assim como câmera, input e personagem. O hub define a semântica e o runtime; cada localidade declara os objetos, pontos de ação, âncoras, condições e feedback específicos do lugar. Portas, cadeiras, camas, objetos utilizáveis e criaturas não devem implementar atalhos locais incompatíveis. A mesma ação contextual (E) deve funcionar em todas as cidades e regiões, com suporte equivalente em teclado/mouse e toque.

O runtime global controla prioridade/proximidade do alvo, prompt, validação, início, animação, bloqueio temporário de movimento quando necessário, conclusão, cancelamento e restauração do estado. A cena local apenas registra e atualiza os seus interactables e libera esses registros no descarregamento.