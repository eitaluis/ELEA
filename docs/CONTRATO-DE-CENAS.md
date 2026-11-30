# Contrato de integração de cenas

Este contrato permite que cada cidade/região seja construída e testada em seu próprio repositório e, depois, carregada pelo hub ELEA sem duplicar jogador, câmera, input ou sistemas globais.

## 1. Entrada do módulo

Cada localidade deverá expor um adaptador de cena versionado, por exemplo:

```js
export async function createEleaScene(context) {
  // Monta apenas o ambiente desta localidade.
  // Não cria um segundo jogador nem outro controlador global.
  return {
    id: "carvahall",
    root,
    colliders,
    walkableSurfaces,
    pointsOfInterest,
    portals,
    update(deltaSeconds) {},
    dispose() {}
  };
}
```

A assinatura final e os tipos serão implementados em `src/core/scene-contract.js`. O exemplo acima é ilustrativo até o contrato TypeScript/JavaScript ser fechado.

## 2. Contexto fornecido pelo hub

O hub fornece:
- instância compartilhada de Three.js, renderer e cena principal;
- root/container sob o qual o ambiente local deve ser montado;
- jogador compartilhado, posição, orientação e estado;
- controlador de movimento, câmera e input;
- relógio de jogo e sistema de interação;
- carregador de assets e registro de descarte;
- manifesto da localidade, coordenadas globais e configurações de qualidade;
- callbacks para transições e atualização do mapa.

O módulo da cidade não deve importar ou criar uma segunda cópia dessas dependências.

## 3. Saída obrigatória

Cada cena devolve:
- `id` e `version`;
- `root`: grupo Three.js que pode ser removido integralmente;
- `colliders`: obstáculos e suas formas/limites;
- `walkableSurfaces`: pisos, rampas e terrenos caminháveis;
- `pointsOfInterest`: pontos do mapa local, nomes, categoria e orientação de chegada;
- `portals`: conexões de entrada/saída para outras cenas;
- `spawnPoints`: pontos seguros de entrada;
- `update(dt)`: atualização de sistemas locais;
- `dispose()`: libera listeners, timers, geometria, material, textura, áudio e recursos próprios.

A cena não pode deixar listeners ou objetos órfãos depois de descarregada.

## 4. Manifesto de cada localidade

Cada repositório fornece um arquivo de metadados contendo pelo menos:

```json
{
  "id": "carvahall",
  "name": "Carvahall",
  "type": "settlement",
  "version": "0.1.0",
  "entry": "elea/scene.js",
  "globalOriginMeters": [0, 0, 0],
  "boundsMeters": {
    "min": [-900, -100, -900],
    "max": [900, 500, 900]
  },
  "spawnPoints": [],
  "portals": [],
  "pointsOfInterest": [],
  "assetManifest": "assets/manifest.json"
}
```

Os valores de exemplo não são coordenadas canônicas nem dimensões reais de Carvahall. Devem ser substituídos por valores pesquisados/validados antes de uso.

## 5. Portais e transições

Cada portal informa:
- cena de destino;
- ponto de chegada correspondente;
- posição e orientação de saída;
- limites/condições de ativação;
- se a transição é contínua ou uma viagem rápida;
- evidência e grau de certeza da conexão geográfica.

Uma transição contínua só é permitida quando terreno, altura, estrada, água, vegetação e escala coincidem nos dois lados. Se isso ainda não puder ser comprovado, usar uma transição explícita, sem fingir continuidade.

## 6. Assets e proveniência

Cada asset visível recebe uma entrada no manifesto de assets da própria cena:
- identificador, arquivo e grupo;
- página original e autor;
- licença exata e condições de redistribuição;
- formato, dimensões, triângulos, textura e dependências;
- rig/animações quando aplicável;
- modificações aplicadas;
- collider/interação;
- estado: pesquisado, apresentado, aprovado, integrado, testado ou aprovado visualmente.

Um arquivo hospedado no GitHub de terceiros não herda automaticamente licença MIT ou CC0. A licença deve ser confirmada na fonte original.

## 7. Regras de desempenho e integridade

- Proibido concentrar a cena inteira num único GLB gigantesco sem justificativa e LOD.
- Proibido embutir assets binários no HTML/JS.
- Separar terreno, arquitetura, objetos, vegetação, personagens e áudio.
- Modelos repetidos devem compartilhar geometria/material sempre que possível.
- Grandes áreas precisam de LOD e carregamento por distância/células.
- Recursos devem ser descarregados ao sair da cena, exceto os explicitamente compartilhados.
- Não duplicar Eragon, Saphira, câmera ou controladores globais dentro do repositório de cidade.
- Não alterar a escala global ou eixos locais sem atualizar manifesto e transições.

## 8. Verificação mínima antes da integração

- [ ] A cidade abre isoladamente pelo seu próprio `index.html`.
- [ ] A cena exporta o adaptador ELEA e respeita o contrato.
- [ ] O spawn fica em superfície caminhável, fora de paredes e objetos.
- [ ] Colisões, rampas e portas funcionam.
- [ ] Pontos locais aparecem no minimapa.
- [ ] Portais possuem destino e chegada válidos.
- [ ] Todos os assets têm proveniência e licença documentadas.
- [ ] A cena descarrega sem listeners ou objetos órfãos.
- [ ] Desktop e mobile exibem a mesma cena e o mesmo personagem.
- [ ] Teste de integração confirma carregamento, transição e retorno.
- [ ] Inspeção visual humana foi feita antes de marcar como aprovada.


## 9. Contrato de interações da localidade

A cena pode devolver/registrar uma coleção de interactables. Cada registro descreve, no mínimo:

- id estável e único na localidade;
- kind/ação semântica (por exemplo door, sit, lie-down, use, mount);
- alvo e ponto/âncora de interação no mundo;
- raio ou condição de disponibilidade;
- texto curto do prompt, localizado;
- estado atual e condição para executar (por exemplo, porta trancada ou criatura no ar);
- callbacks de início, conclusão e cancelamento, ou uma máquina de estados equivalente;
- referências opcionais à animação do objeto/personagem e à transformação final.

O runtime ELEA escolhe o alvo válido mais próximo (com desempate estável e verificações de visibilidade/alcance), mostra o prompt e consome a ação Interact (E). Ele coordena transições, animações, bloqueio temporário de movimento, conclusão/cancelamento e retorno ao controle normal. A localidade não deve registrar listeners de teclado próprios para a mesma interação.

Ações universais incluem abrir/fechar portas, sentar, deitar/descansar, usar/pegar objetos e montar/desmontar quando o estado do mundo permitir. Ações especiais podem existir, mas devem declarar um tipo/contrato reutilizável em vez de criar outra semântica para a mesma ação. Em mobile, o botão contextual deve acionar exatamente a mesma ação lógica de E.

Ao descarregar uma cena, todos os interactables e listeners vinculados a ela devem ser removidos. Interações em curso devem ser concluídas ou canceladas de forma segura antes da troca de localidade.