# Contrato de integração de cenas

Este contrato permite que cada cidade/região seja construída e testada em seu próprio módulo dentro do repositório ELEA e, depois, carregada pelo runtime compartilhado sem duplicar jogador, câmera, input ou sistemas globais.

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
    interactables,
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

Cada módulo regional fornece um arquivo de metadados contendo pelo menos:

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
- Não duplicar Eragon, Saphira, câmera ou controladores globais dentro do módulo de cidade.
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


## 9. Interactables — contrato global

Uma localidade devolve a lista interactables com dados e callbacks próprios dos objetos. O runtime comum mantém a tecla E, o botão contextual mobile, a seleção do alvo disponível mais próximo, alcance, prioridade, condições e execução.

Cada alvo declara:
- id estável;
- action comum, como door.toggle, door.open, door.close, sit, lie-down, mount, dismount, inspect, talk, take ou use;
- anchor (Object3D) ou position (vetor/array);
- label/prompt, maxDistance e prioridade;
- isAvailable(context), quando houver restrições;
- setOpen, perform ou onInteract para a operação específica do objeto.

Exemplo de porta: action door.toggle, anchor doorPivot, maxDistance 2.2 e setOpen(open, context) que anima a malha local da porta. A localidade não instala tecla E, não implementa seleção de alvo nem cria prompt separado.

Registre os alvos via ELEA_RUNTIME.interactions.registerMany(targets, sourceId) ou replaceSource(sourceId, targets). Ao descarregar a cena, remover os registros com unregisterSource(sourceId). Uma porta, cama, assento ou montaria nunca deve instalar seu próprio controle contextual.


## Perfil ambiental opcional (ENV V2)
A localidade pode devolver `environmentProfile` com `fog`, `fallbackSky`, `hemisphere`, `sun`, `exposure`, `hdrFile` (URL, id, tamanho e hash obtidos da fonte aprovada) e intensidades específicas para HDR. O ELEA aplica a luz, carrega HDR via RGBELoader/PMREM e descarta recursos; `assetStatus.hdrEnvironment` informa carregamento ou fallback. A localidade não instancia outro renderer nem outra iluminação global.


### Perfil cinematográfico opcional
`environmentProfile.cinematic` declara contraste, saturação, vinheta, intensidade de AO e bloom. ELEA implementa a aplicação, resize, adaptação de resolução e descarte. Localidades não criam compositores próprios. Conteúdo e gameplay são idênticos entre perfis de qualidade.


Cinematic V2 usa um alvo linear HDR, grade fullscreen e conversão tonal/de cor uma vez. `cinematic.splitTone` controla separação quente/fria. `renderDiagnostics.snapshot()` registra fallback e postRendered; `?render=direct` desativa a passagem. Substitui o compositor de dois alvos.


## Destinos opcionais de teste
`testDestinations` contém `{key,id,label,position:[x,y,z],yaw}`. A localidade só declara os pontos; ELEA valida limites, terreno e colisões e executa os saltos por teclado/seleção touch. Exclusivos para QA de locais existentes, sem viagem rápida narrativa ou alteração de escala. Não saltar enquanto o jogador estiver preso a uma interação. A cena continua a mesma, e o ciclo normal atualiza streaming antes de renderizar.


## Zonas internas e câmera compartilhada
`interiorZones`: lista de `{id,kind,bounds:[minX,minZ,maxX,maxZ],floorY,ceilingY,wallInset,cameraBlockers,profile,detailStatus}`. Eixos globais em metros; bounds referem-se às faces centrais das paredes. ELEA determina sala ativa pela posição do ator, limita câmera e raio de visão, evita enquadramento acima do teto e restaura órbita exterior ao sair. A localidade mantém teto/paredes renderizados e declara paredes internas no `cameraBlockers`; jamais cria câmera própria. Interações não-porta são filtradas por zona e divisórias; portas usam o contrato comum. Não é um sistema de portais/teleporte. Novos interiores precisam de QA visual e navegação.


### Aproximação versus pose em mobiliário
Alvos `sit`/`lie-down` podem declarar `posePosition` além de `position` (aproximação). O runtime usa a âncora de pose somente se o ator expuser `supportsInteractionPose(pose) === true`; sem clip compatível, a ação permanece lógica e não desloca o ator para cima do móvel. O ponto de retorno preserva a posição anterior. Implementação de novas animações requer aprovação visual e QA. Alvos antigos sem posePosition mantêm comportamento anterior.

### Rota técnica aérea opcional
`flightTestRoute` fornece id, label, points (XYZ), landing (XYZ) e `technical:true`. O ELEA executa o percurso guiado somente no menu de QA. Não é contrato de montaria final, não cria outro controlador na localidade.


### Prévia técnica de luz interna (opt-in)
Zonas podem declarar `previewLights` com `position:[x,y,z]`, `color` inteiro RGB, `intensity` 0–8, `range` 0–6 m, e `previewPlan` para diagnóstico. Somente `?interiorPreview=1` (solo) habilita a revisão. ELEA valida posições na zona e reutiliza duas luzes sem sombras; a localidade não instala outro motor de iluminação. É uma aproximação de teste, não iluminação final, sem garantia de ausência de vazamento de luz através de paredes. O modo padrão ignora os campos.


### Destinos de teste extensíveis
Chaves inteiras positivas únicas, estáveis e ordenadas; teclado 1–9, Shift+1–9 para chaves 10–18, menu Locais e seletor touch para todas as chaves (inclusive futuras >18). Descartar duplicados e destinos inseguros. Não sobrescrever 9 (voo técnico solo) enquanto existir. Cada extensão fornece seus destinos; estados temporários explicitamente rotulados.

### Ferramentas de coleta experimental
A localidade pode declarar combatItems com id, object3D existente, profile, pickup (distance/minHeight/maxHeight/contact/duration), gripRotation. ELEA registra E/toque e reserva no mesmo ObjectReservations usado pelo transporte NPC. Só rigs com clip pickup válido e bone WeaponR único podem coletar; no contato revalida distância da mão e do bone do cabo. G devolve a ferramenta de bancada ao suporte (não solta no chão). Sem duplicação de meshes. Dano/cancelamento/dispose liberam reserva. Sem tool genérico final/IK.

## Direção cinematográfica global (V5)
Toda cena usa os sistemas globais por padrão. O perfil `environmentProfile.cinematic` ajusta nuvens, neblina, intensidade de partículas e demais condições. `cinematic.particles` pode declarar `enabled`, `density` (0–1) e `color`. Uma cena subterrânea pode desabilitar partículas/efeitos de exterior conforme sua condição. Materiais de folhagem alpha-cutout PBR declaram `material.userData.eleaFoliage=true` ou `node.userData.eleaFoliage=true`; o contexto de cena oferece `registerFoliage(root)` para materiais recém-carregados por streaming. Água compatível registra `material.userData.eleaWaterReflection={uniforms,sample(x,y,z)}` (coordenadas locais da região) e meshes/partículas que não devem aparecer na captura declaram `node.userData.eleaReflectionExclude=true`. O motor seleciona o plano elegível mais próximo, não o nome do rio. Sem água elegível usa fallback. Previews de região preservam opções gráficas explicitamente permitidas (render/clouds/reflections/particles), não parâmetros de gameplay.

## Mapa técnico global
O atalho M e botão Mapa abrem a cartografia da região ativa, sem segunda cena WebGL. Usa regionBounds, heightAt, testDestinations e pose real do ator. Opcionais: mapFeatures [{kind:water|road,points:[[x,z],...]}]. Coordenadas locais em metros; eixo -Z para cima não é orientação canônica verificada. Não unir regiões até origens globais e continuidade validadas. Mapa técnico provisório, não atlas artístico final. O painel usa o mesmo fluxo modal de Locais.

## V8: movimento ambiental
Folhagem PBR alpha-cutout identificada semanticamente recebe pequena deformação pelo vento no shader compartilhado, com fase em coordenadas de mundo, incluindo materiais de profundidade das sombras direcionais. `cinematic.wind.strength` limita deslocamento (0–0.14 m); modo clássico/seguro ou `wind=0` desativa. Sem mover troncos, colisões, geometria de navegação ou LODs; a ancoragem é aproximação baseada na altura local do vértice, não rig de ramos. A cartografia solo pausa a simulação/renderização enquanto o painel está aberto, exceto voo guiado; multiplayer não é pausado. 

## Superfícies empilhadas (opt-in)
Além do terreno legado, walkableSurfaces aceita type `stacked`, bounds X/Z, triangles (três pontos XYZ mundiais por triângulo) e ceilingThickness opcional. O runtime global seleciona apoio pelo Y atual e resolve queda/salto. Colisores podem declarar minY/maxY; chamadas legadas sem altura conservam comportamento X/Z. Não altera heightAt de terreno. O piloto deve passar QA antes de liberar acesso narrativo.

## Day/night and fire actions (V9)
Shared clock (1440 real seconds / 24 in-game hours), solo session storage preserves hour across regional previews, server worldTime supplies online synchronization; `hour=0..23.999` fixed solo QA, `cycle=0` legacy static sky. Sky, directional light, hemisphere, fog, cloud shading, HDR probe intensity, exposure and HUD follow common time. Region may later declare fire fixtures and NPC action adapters; no automatically lit props by clock. FireLightingAction is technical contract pending visual clips, grip/ignition contact and regional registrations; no new behavior attached yet.

## Ativação de interações
O runtime revalida a seleção no momento da ação com posição real do ator, disponibilidade, distância e canReach; localidades fornecem target e callbacks, não bypass de alcance. Portas que se desabilitam após abrir perdem imediatamente o prompt. No online a mesma validação antecede o pedido ao servidor.

V10: one real second = one game minute; use actual elapsed active-play seconds, not physics dt. Map/hidden tab suspension remains. `fireFixtures` is an optional shared scene context service: load approved torch/candle with existing GLTF+KTX2+Meshopt loader, register stable ID, actual world-space flame anchor, separate flame nodes, root, and initial lit state; only explicit setLit changes state. Local light pool 2 safe / 3 mobile / 5 desktop; no shadow maps. No regional fixture or NPC binding in V10.

V11: first approved candle fixture on the Seven Sheaves bar. Global service loads vendored LOD via existing Three r160 Meshopt/KTX2 conventions, checks real bounds and flame anchor. Lazy near tavern, normal unlit; explicit public solo `firePreview=1` only for lighting inspection. Morn is intended task owner, no actual animation binding yet. Fire action reserves both target and portable source, requires return navigation and deposit contact. No automatic dusk ignition.

V12: shared weather preview consumes the global clock and existing cloud, wind, sky, solar/hemisphere and fog parameters. Explicit public solo `weather=dynamic|mist|overcast`, default unchanged and safe/classic disabled; dynamic profile repeats its deterministic 24-hour test pattern, not yet a persistent weather simulation. No rain or wet material yet. No additional render target or textures. Handheld torch approved candidate added to vendor list, asset and animation review pending. Source clip audit checks checksummed CC0 standard archives and current worker model, reports candidates, not a retarget or production NPC behavior.

V12a: solo QA adds mist at the same fixed 10:30 hour, camera, location and resolution as cinematic clear; reports pixel delta separately. Visual quality still requires inspection, not merely pixel change.

V13: global public solo `weather=rain` and dynamic cycle rain preview. One depth-tested line draw (1000 desktop / 420 mobile), hidden inside registered interiors, excluded from local water capture; pollen suppressed in rain. Terrain declares `material.userData.eleaWetGround=true` and shared hook modulates final color/roughness after existing regional texture composition. Only tagged terrain, no snow-specific mask, no roof shielding beyond interior volumes, no puddles, splashes, physical surface reflections or audio. No new textures or final art. QA adds fixed-hour rain profile. Default/safe/classic unchanged. Dynamic moisture is a deterministic recent-rain estimate, not saved hydrology.

V14: weather mist visibility interpolated in reciprocal distance (near-field native fog; unchanged at zero mist), extra bounded near-field optical density in existing desktop post pass. Interior native weather fog restored to clear range; no new pass. Existing foliage hook modulates roughness and diffuse for wetness, only rain/dynamic previews. Water surfaces may declare `material.userData.eleaRainWater=true`; shared rain hook perturbs normals using two procedural ripple grids (no new geometry, textures or reflection capture). Palancar Anora registers river, not waterfall; regions without eligible water have no ripples. This is a surface shading approximation, not rain collision/splashes or puddles. QA adds diagnostic assertions without lowering V12 pixel threshold.

V15: rain/dynamic previews add bounded shallow-ground candidate patches (sample actual heightAt; reject steep terrain, crests, outside bounds and interior footprints). Max 10 nearby patches, same placement rules for desktop/mobile. The terrain shader lowers roughness, flattens the normal and animates rings only within wet candidate patches; IBL specularity from existing environment, no actual standing water or mirror capture. One extra point draw for max 30 micro-splash droplets, disabled inside and during dry weather. No gameplay collisions or persistent hydrology. No new assets. Candidate visibility can vary with terrain and current camera; browser QA verifies shader and diagnostics, not visual correctness of every patch.

V16: explicit solo `weather=storm` and strongest phase of dynamic weather use shared rain, wet terrain, leaves and clouds. Diffuse cloud illumination only, single smooth pulse (strength <=.22, gaps >=24 s), no new lights/targets, disabled indoors and reduced-motion preference at entry. Scheduler uses active play seconds even with fixed inspection hour; delayed thunder metadata only, no thunder sound. Existing recorded rain audio from concurrent audio work retained. Safe/classic/online baseline unchanged. Storm QA reduced motion plus isolated pulse tests.

V17: áudio de trovão no WorldAudio consome thunderDue do mesmo estado climático; uma voz estéreo, variantes CC0 fornecidas pelo usuário, carregamento sob demanda e filtro de abrigo. Assets locais convertidos aguardando upload binário para assets/audio/weather; ausência de sample não gera som artificial. Sem mudança de temporização, animações, luz ou política solo/online.
