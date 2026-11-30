# Estado inicial — ELEA / reinício limpo

## Decisão de produção

As construções anteriores de CARVAHALL, ELLESMÉRA, TRONJHEIM e demais localidades foram descartadas como bases da nova produção. Nenhum conteúdo desses projetos deve ser reaproveitado como ambiente, código, asset ou referência aprovada.

## Correção aplicada ao primeiro bootstrap

A primeira versão do index havia carregado o GLB de Eragon e o GLB Fire Dragon armazenados no repositório antigo CARVAHALL, além de repetir a lógica anterior de recoloração de Saphira. Essa dependência foi removida.

O runtime atual não solicita arquivos do CARVAHALL nem depende de nenhum dos repositórios antigos. Eragon e Saphira estão representados apenas por blockouts geométricos neutros e temporários, criados para testar câmera, escala de trabalho e controles. Eles não estabelecem aparência, anatomia, proporções finais, cor, vestuário ou visual canônico.

## O que existe

- index.html e runtime modular em Three.js 0.160.0.
- Espaço plano neutro provisório, identificado como Carvahall para marcar a primeira localidade pretendida; não é reconstrução geográfica.
- Controlador inicial de teclado e tela tátil.
- Silhueta técnica temporária de Eragon.
- Silhueta técnica temporária de Saphira.
- Manifesto de mundo e inventário de assets sem assets finais selecionados.

## O que não existe

- Nenhum modelo final de personagem ou dragão.
- Nenhum asset final de cenário.
- Terreno, relevo, vegetação, rio, construções, interiores ou POIs.
- Montaria, sela e voo.
- Atlas global, streaming e viagem rápida.
- Integração com qualquer build antiga.

## Regra para próximos passos

Toda construção começa pela leitura das fontes primárias e pela pesquisa nova. Todo asset final precisa de origem, licença, preview real e aprovação explícita antes de download, criação, adaptação ou integração.

## QA

Os módulos JavaScript devem passar por checagem de sintaxe e os manifestos por validação JSON. Isso não substitui a abertura em navegador. O protótipo ainda precisa de inspeção e teste real em desktop e mobile.
