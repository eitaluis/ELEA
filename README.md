# ELEA — mundo explorável de Alagaësia

ELEA é o runtime compartilhado de um mundo 3D explorável. Cada localidade mantém seu próprio repositório e fornece apenas a cena e os objetos locais.

## Carvahall — primeira localidade em blockout

O repositório [CARVAHALL](https://github.com/eitaluis/CARVAHALL) contém a reconstrução limpa. O ELEA carrega a cena pelo módulo `elea/scene.js` versionado no commit da localidade.

### Interações globais
- E no desktop / botão contextual no mobile para o alvo próximo.
- Portas de Carvahall: abrir uma vez; depois permanecem abertas, sem ação de fechar.
- Cadeiras e bancos: sentar e levantar.
- Camas: deitar e levantar.
- Poço: girar a manivela e puxar o balde.
- Forja: bombear o fole e examinar a bigorna/ferramentas.
- Taverna e açougue: examinar o balcão; sentar às mesas.

## Estado de produção
- A cena atual é um blockout técnico de geometria básica, com três residências e espaços de comércio/ofício exploráveis.
- Telhados estão temporariamente ausentes no blockout para permitir inspecionar os interiores.
- Eragon e Saphira são marcadores geométricos neutros; não definem modelos, anatomia, cores ou escala finais.
- Nenhum asset de personagem, criatura, arquitetura, mobiliário ou ambiente foi aprovado ou integrado.
- O layout e as medidas do blockout são parâmetros reversíveis de circulação, não medidas canônicas.

## Controle de qualidade
O código e os documentos estão no GitHub. Ainda falta habilitar GitHub Pages e realizar teste visual real em navegador desktop e mobile. Uma gravação não testada não é marcada como concluída.


## Pesquisa de atores

Ver docs/PESQUISA-ATORES-CARVAHALL.md para os candidatos iniciais de Eragon e Saphira. Nenhum modelo foi aprovado ou integrado.
