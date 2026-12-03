# Saphira — paridade de entrada (02/12/2026)

Causa confirmada: a disponibilidade do GLB privado dependia de onlineAvailable; a prévia de Du Weldenvarden desativa multiplayer, portanto sempre usava proxy. Pages também não contém a API de assets. A entrada padrão do Pages permanece na própria origem, sem autorização ou dependência do Render; usa o proxy provisório existente. O modo Render privado exige autorização e não inicia silenciosamente com o proxy cinza se H12 estiver indisponível.

Du Weldenvarden solo usa o mesmo convite; a troca regional por recarga requer informar novamente o convite. Não é viagem contínua nem persistência. Multiplayer da floresta continua bloqueado. Outros dragões continuam proxies.

Clareira técnica reversível, não acabamento aprovado: centro (-111,-45), raio 36 m, preserva layout aleatório fora da exclusão de copas (6 vezes raio de tronco); 22 árvores do layout anterior foram removidas para permitir o ator adulto. O global consome companionLandingSites e verifica terreno e colisores; nenhum redimensionamento da H12. QA visual/copas reais pendente.

A licença dos assets privados continua pendente de confirmação de distribuição mais ampla. Nenhum binário nem segredo publicado. Convites existentes preservados.

Verificação estática/isolada de entrada, região, layout e posição; testes reais de render, animação, memória e dispositivos pendentes.

## Repouso vivo — candidato sobre a H12
O GLB efetivamente inspecionado contém 13 clipes. Ground_Compact_H11_Test tem duração de 3 s e nenhuma variação de rotação, enquanto o runtime não encontra Fly (há poses e transições de voo, não batidas de asa). Novo clipe gerado em runtime de 16 s: rotações locais pequenas de pescoço, cabeça e cauda; morfo de expansão respiratória só no tórax, ponderado pelas influências Spine1–3 e posição de bind. Patas e root não são escalados nem animados. Mesmo factory local/remoto, mesma malha; nenhuma alteração no GLB privado. A expressão e escultura H13 continuam em estudo, sem publicação. A animação é candidata e requer inspeção visual, compatibilidade do morph no Three.js, transições e memória em mobile. Não declarar voo/montaria ou piscadas.

## 03/12 — acesso explícito e candidata integral V17
O Pages continua público, sem convite, com marcador provisório; o novo link de entrada encaminha deliberadamente para o solo privado (mode=solo), preservando a região da floresta sem transportar segredos. Não há redirect automático. H12 e seus testes de montaria permanecem intactos no servidor privado.
A candidata integral V17, proveniente do OBJ fornecido pelo usuário, tem 120.000 triângulos, 59.991 vértices, 68 m de envergadura, 50,98 m de comprimento com cauda desenrolada, 13 articulações experimentais e dois clipes V17_Ground_Idle e V17_Wing_Check. GLB de 6.025.888 bytes, SHA-256 1f473144413a45e519a72de8c7612c0a95e2cbf7f34bedaa819b30aa090f4991. Só o importador local de QA aceita esse arquivo exato (verificação SHA-256 antes do parse, raio 38 m); a API e o carregador normal continuam estritos para H12. Asas ainda assimétricas e curvadas, nenhum voo/montaria final, licença e validação visual no navegador pendentes. Nenhum binário publicado.
