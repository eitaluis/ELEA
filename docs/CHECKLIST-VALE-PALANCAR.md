# Checklist — construção do Vale Palancar

**Escopo:** região natural ao redor de Carvahall, no recorte inicial de *Eragon*.  
**Estado atual:** pesquisa concluída; comparação visual apresentada; aguardando aprovação antes da arte final.

## Preparação
- [x] Ler a passagem de “Palancar Valley” e o trecho da fazenda de Garrow na amostra editorial oficial.
- [x] Conferir o mapa editorial da Alagaësia e registrar seus limites como referência não métrica.
- [x] Separar cânone textual, ilustração oficial, inferência de produção e incógnitas.
- [x] Registrar a localização relativa de Igualda Falls, Anora, Carvahall, Garrow's Farm, Therinsford, Utgard e The Spine.
- [x] Pesquisar candidatos reais de montanha, piso e pedras de rio, com previews, licença e dados técnicos.
- [ ] Usuário aprovar a direção ambiental e os candidatos selecionados.

## Construção
- [x] Vale Palancar internalizado em ELEA, único repositório de produção (decisão de 02/12/2026).
- [ ] Medir a borda real da cena Carvahall e definir a transformação regional sem inventar coordenadas canônicas.
- [ ] Construir relevo irregular e células de streaming.
- [ ] Construir o Anora com fluxo, curvas, leito, margens e tributários.
- [ ] Construir Igualda Falls como grande marco vertical; medir a diferença de altitude do mirante à base sem confundir com a altura da queda.
- [ ] Aplicar materiais de solo distintos: terra tan/arenosa, capim morto, parcelas agrícolas, rocha e lama.
- [ ] Criar vegetação por zona: margem do rio, campos, árvores/olmos e encostas florestadas.
- [ ] Integrar a fazenda de Garrow a dez milhas de Carvahall, respeitando a descrição textual.
- [ ] Construir Therinsford e Utgard, sem adicionar povoados não documentados.
- [ ] Preparar rotas naturais, trilhas, ravinas e áreas de exploração da Espinha.

## População e gameplay
- [ ] Pesquisar o roster de Garrow's Farm e Therinsford para o mesmo período.
- [ ] Apresentar e aprovar modelos, roupas, ferramentas e animações locais antes de integrar.
- [ ] Usar exclusivamente o runtime global de NPCs e interações do ELEA.
- [ ] Respeitar colisões, terreno caminhável, água e portas; não permitir atravessar obstáculos.
- [ ] Garantir paridade desktop/mobile.

## Integração e QA
- [ ] Alinhar altura, água, terreno, vegetação e coordenadas entre Vale Palancar e Carvahall.
- [ ] Validar spawn seguro e contrato de cena.
- [ ] Confirmar streaming, descarte de recursos e custo de memória.
- [ ] Testar carregamento e percurso em navegador desktop.
- [ ] Testar carregamento e percurso em mobile landscape.
- [ ] Inspecionar visualmente os limites e o percurso completo.
- [ ] Só então habilitar a conexão e a viagem entre cenas.

## Utgard — 02/12/2026
- [x] Dark Rock e Snow 02 aprovados; código PBR regional sem alteração de relevo ou colisão.
- [ ] Download e compilação WebGL, inspeção de neve/rocha, memória e descarte desktop/mobile; torre e pouso pendentes.

- [x] Caminho local preferencial, validação do manifesto, checksum e contingência externa.
- [ ] Confirmar publicação do pacote utgard-v1 e capturas WebGL.

## Ristvak’baen — direção aprovada (02/12/2026)
- [x] Modelo original octogonal, pináculo arruinado, UV de 2 m, pisos e escada modelados em módulo separado (14564/3810 triângulos); material Medieval Blocks 03 aprovado.
- [x] Medir fundação do volume anterior: 24,09 m de desnível em 9 m; alternativas próximas obstruídas pela crista.
- [ ] Refino local do cume, fundação e visada; integrar geometria e textura licenciada (1K), validar colisão e navegação interna; não liberar pouso antes de QA.
- [ ] WebGL, screenshots e revisão desktop/mobile/online; manter volume técnico identificado até implantação segura.

## Ristvak’baen — implantação exterior
- [x] Refino local do cume e geometria exterior integrada, fundação e visada simuladas; LOD e descarte por distância.
- [ ] Confirmar carregamento real Medieval Blocks 03, WebGL, costura da célula e screenshots desktop/mobile; interior e pouso bloqueados.


## Correção de importação Ristvak — 02/12/2026
- [x] Canonical topography module com caminho novo e wrapper compatível; todos consumidores regionais atualizados, tokens sincronizados até boot/preload.
- [ ] Confirmar CI de importação real e acesso no navegador com cache anterior. Sem alteração de terreno/arte.

## Ristvak’baen — acesso H12
- [x] Auditar raio mínimo nativo de 36 m e colisão X/Z; diagnóstico de pegada e inclinação, nenhum pouso habilitado.
- [ ] Medir envelope real de pouso em pose do GLB privado e validar montagem global; reavaliar terreno sem plataforma artificial excessiva.
- [ ] Superfícies caminháveis empilhadas no runtime global, escada, câmera e colisão vertical; liberar interior só após QA.

## Ristvak — preparação e auditoria de acesso
- [x] Preferência por pacote local verificado de Medieval Blocks 03 e diagnóstico detalhado de QA.
- [x] Auditoria da escada existente e proposta de alinhamento (não integrada).
- [ ] Publicação do pacote ristvak-v1 e render; aprovar abertura/realinhamento, contrato de circulação multinível, pouso seguro e caminho à torre.

- [x] Diagnóstico privado H12 com envelope amostrado e nova busca do cume por raio conservador; sem liberar acesso.
- [ ] Executar diagnóstico com H12 real; validar contato das patas, ponto de montaria, trajetória e área de desembarque.

## Carvahall — robustez de interação
- [x] Revalidar alvo na ativação (distância, disponibilidade, alcance e coordenadas); limpar ação de porta desabilitada, preservar abertura única; mesmo guard antes de enviar evento online. 15 verificações isoladas passaram.
- [ ] Regressão navegador em desktop/mobile, inclusive abrir porta, entrar, sair e não oferecer fechamento.

- [x] Contrato de sequência de montaria e diagnóstico reversível de abaixar/inclinar Saphira com quatro apoios; assistência exige perfil calibrado no H12 real.
- [ ] Confirmar pacote Brown Leather, calibrar sela/ossos/patas, retarget Quaternius, validar montaria e desmontagem reais antes de liberar cume. QA interior anterior cancelado.

- [x] Brown Leather aprovado publicado localmente (2,05 MB). Gerador de sela por perfil medido e sequência de desmontagem com novo abaixamento.
- [ ] Medir perfil de encaixe real e construir sela sobre o rig; preparar fonte Quaternius e retarget; QA visual do par.

- [x] Retarget candidato ClimbUp_1m em Eragon real (20 juntas, 21 quadros; workflow 47012632371). Sem integração até teste visual/IK.
- [x] QA automatizado Utgard desktop/mobile: materiais locais, destinos 22–24, visada e descarte; inspeção visual humana pendente.

- [x] H12 real desktop/mobile auditada em runner privado; paridade de rig exata. Solver candidato de assistência passou 4/4 no GLB real, 49 amostras por transição, quatro contatos de pele; ligado ao modo privado de QA.
- [ ] Inspecionar pose visual e toda a malha, encaixar sela/apoios reais e sincronizar Eragon. H14 não inspecionada; acesso ao cume permanece bloqueado.
- [ ] QA real de entrada/saída pela porta de Carvahall com teclado e toque (workflow browser-qa-doors), sem confundir teste de carga com teste de travessia.

- [x] Candidato de assistência profunda com sete juntas de pescoço, cabeça e auditoria de toda a malha em 49 amostras; teste privado disparado.
- [ ] Selecionar pose que aproxime peito/cabeça do solo sem atravessar terreno; confirmar QA real, inspeção visual e encaixe da sela; manter montaria bloqueada.
- [ ] Carvahall: mobile passou 8/8 no QA da porta; desktop abriu uma vez e removeu prompt, mas entrada excedeu timeout. Diagnosticar antes de alterar física.

- [x] Reverência profunda H12 passou 4/4 no teste privado de toda malha: peito 41 cm, cabeça 38,5 cm, descida dorsal 2,37 m; modo QA privado integrado, 2,8 s.
- [ ] Inspecionar visualmente a reverência, medir assento e caminho real, testar interpenetração e terreno. Montaria normal ainda bloqueada.

- [x] Superfície central de assento H12 medida: 91/91 pontos em seis combinações; diagnóstico de lateral do pescoço e altura do embarque.
- [ ] Confirmar auditoria de alcance Eragon/H12; criar apoios e cinemática de escalada, medir correias ainda incompletas; não aprovar encaixe pela cobertura central isoladamente.
