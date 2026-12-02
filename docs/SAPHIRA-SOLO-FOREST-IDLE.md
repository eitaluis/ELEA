# Saphira — paridade de entrada (02/12/2026)

Causa confirmada: a disponibilidade do GLB privado dependia de onlineAvailable; a prévia de Du Weldenvarden desativa multiplayer, portanto sempre usava proxy. Pages também não contém a API de assets. A entrada padrão do Pages encaminha para a origem privada do Render preservando a região; ?publicPreview=1 e modos QA continuam públicos/provisórios. Se o serviço privado não disponibilizar Saphira, a entrada normal não inicia silenciosamente com o proxy cinza.

Du Weldenvarden solo usa o mesmo convite; a troca regional por recarga requer informar novamente o convite. Não é viagem contínua nem persistência. Multiplayer da floresta continua bloqueado. Outros dragões continuam proxies.

Clareira técnica reversível, não acabamento aprovado: centro (-111,-45), raio 36 m, preserva layout aleatório fora da exclusão de copas (6 vezes raio de tronco); 22 árvores do layout anterior foram removidas para permitir o ator adulto. O global consome companionLandingSites e verifica terreno e colisores; nenhum redimensionamento da H12. QA visual/copas reais pendente.

A licença dos assets privados continua pendente de confirmação de distribuição mais ampla. Nenhum binário nem segredo publicado. Convites existentes preservados.

Verificação estática/isolada de entrada, região, layout e posição; testes reais de render, animação, memória e dispositivos pendentes.

## Repouso vivo — candidato sobre a H12
O GLB efetivamente inspecionado contém 13 clipes. Ground_Compact_H11_Test tem duração de 3 s e nenhuma variação de rotação, enquanto o runtime não encontra Fly (há poses e transições de voo, não batidas de asa). Novo clipe gerado em runtime de 16 s: rotações locais pequenas de pescoço, cabeça e cauda; morfo de expansão respiratória só no tórax, ponderado pelas influências Spine1–3 e posição de bind. Patas e root não são escalados nem animados. Mesmo factory local/remoto, mesma malha; nenhuma alteração no GLB privado. A expressão e escultura H13 continuam em estudo, sem publicação. A animação é candidata e requer inspeção visual, compatibilidade do morph no Three.js, transições e memória em mobile. Não declarar voo/montaria ou piscadas.
