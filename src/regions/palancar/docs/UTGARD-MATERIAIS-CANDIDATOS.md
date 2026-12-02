# Utgard — candidatos de materiais (02/12/2026)

Estado: Dark Rock e Snow 02 aprovados explicitamente em 02/12/2026; Dark Rock 02 não aprovado. Integração de código por proximidade; download, render e QA visual pendentes.

## Cânone verificado nos PDFs fornecidos
Eragon, Therinsford: campos dão lugar a espinheiros, ervas e roseiras; precipícios escarpados profundamente sulcados por ravinas nevadas, rocha negra que absorve luz; estrada vira trilha estreita de cascalho; torre com pináculo em ruínas no cume, acessível somente por voo. Não há tipo geológico, percentual de neve, planta, dimensões ou arquitetura detalhada. A afirmação anterior de cume acima das nuvens não é explícita nesta passagem. Eldest, Arrow to the Heart e A Brief History of Alagaësia: torre construída pelos elfos para vigilância pelos Cavaleiros sobre Palancar. Não autoriza presumir uma arquitetura gótica específica.

## Referência real
Aiguille du Dru, maciço do Mont Blanc, pela verticalidade e neve nos sulcos; não é modelo a copiar, não é geologia canônica nem asset autorizado. Mapa mundial oficial de Christopher Paolini: https://www.paolini.net/2024/08/01/elea-rectilinear/; não fornece desenho detalhado da torre.

## Candidatos reais
- Dark Rock — Amal Kumar, Poly Haven, CC0. https://polyhaven.com/a/dark_rock ; preview https://cdn.polyhaven.com/asset_img/primary/dark_rock.png?height=110&quality=95&v=d0e24f23 . Escala 2,4 m; pacote 4K exibido 66,72 MB. Recomendado: rocha carvão fraturada.
- Dark Rock 02 — Amal Kumar, Poly Haven, CC0. https://polyhaven.com/a/dark_rock_02 ; preview https://cdn.polyhaven.com/asset_img/primary/dark_rock_02.png?height=110&quality=95&v=50d8df4a . Escala 2 m; pacote 4K exibido 66,32 MB. Alternativa mais estratificada, não integrar ambas por padrão.
- Snow 02 — Rob Tuytel, Poly Haven, CC0. https://polyhaven.com/a/snow_02 ; preview https://cdn.polyhaven.com/asset_img/primary/snow_02.png?height=110&quality=95&v=0c06ec15 . Escala 2 m; pacote 4K exibido 85,08 MB. Neve fina sem pegadas marcadas, recomendada para ravinas.
Licença: https://polyhaven.com/license . PBR com diffuse, normal GL, roughness e ARM; não usar displacement para modificar a malha sem validação. Os pacotes integrais 4K não são orçamento do runtime. API de arquivos não retornou nesta pesquisa; peso real 1K não medido, sem download pré-aprovação.

## Proposta técnica após aprovação
Reutilizar o pipeline triplanar de terrain-materials.js, sem alterar Espinha ou áreas rurais. Máscara de Utgard restrita à montanha, neve favorecendo concavidades/altitude e superfícies que a retêm; parâmetros interpretativos, validar na malha. Não transformar a montanha inteira em neve, não modificar a altura por shader. Carregar apenas albedo, normal GL e roughness/ARM em 1K por proximidade; orçamento inicial de até 4 MiB de transferências comprimidas por material, a medir, e aproximadamente 16 MiB GPU por material para três mapas RGBA8 1K com mipmaps sem compressão. Reduzir canais/resolução ou usar compressão se necessário; não prometer FPS antes de medir. Nenhuma malha adicional obrigatória para os materiais, mesma cobertura desktop/mobile. Revisar shader/limite de samplers, descarte, compilação WebGL, captura nos destinos 22/23/24, verificar contraste, ausência de neve nas baixadas e ausência de alteração visual da Espinha. Aprovação da torre e acesso ao cume é etapa separada.

## Implementação autorizada — 02/12/2026
Dark Rock e Snow 02, 1K em ambos os dispositivos. Camada PBR separada sobre os mesmos vértices da montanha, máscara derivada de utgardRelief, neve por altitude, inclinação e ravinas; sem displacement. A camada isolada evita acrescentar seis samplers ao shader global e não modifica as regiões vizinhas, terreno físico ou água. Ativa a partir de z=25000, descarta recursos ao sair; limite 4 MiB por material (8 MiB total), tamanho real somente após consulta de metadados. Texturas são solicitadas pelo runtime ao fornecedor; DNS/API indisponíveis nesta sessão, nenhum binário baixado ou render WebGL confirmado. Verificar `assetStatus.topography.utgardMaterials`, destinos 12, 22–24 e GPU real. Torre e pouso seguem bloqueados. A máscara, limites e resolução são decisões de produção não canônicas.


## Preparação local — revisão 2
Seis JPEG 1K originais aprovados, selecionados pela API oficial, verificação de tamanho/MD5 do fornecedor, dimensões e SHA-256 local. Sem alteração de arte ou geometria. Pacote `assets/prepared/utgard-v1/` no próprio ELEA; contingência do fornecedor se manifesto indisponível. Limite 4 MiB por material, ~32 MiB RGBA8 estimados para seis mapas com mipmaps. Workflow prepara, valida, publica somente essa pasta e testa WebGL desktop/mobile nos destinos 22–24. Execução ainda não confirmada; DNS local indisponível. Não afirmar download/render antes do relatório.
