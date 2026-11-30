# Sistema global de interações — ELEA

**Estado:** contrato arquitetural aprovado pelo usuário; implementação incremental pendente.

## Objetivo

As interações não pertencem isoladamente a uma cidade. O jogo deve ter um sistema global consistente, capaz de reconhecer objetos interativos em qualquer localidade e executar o comportamento correspondente por meio do runtime compartilhado.

Exemplos previstos: abrir/fechar portas, sentar em cadeiras, deitar/descansar em camas, usar/pegar objetos e montar/desmontar criaturas quando essa mecânica estiver habilitada.

## Separação de responsabilidades

**Runtime ELEA**
- Mapeia entradas físicas para ações nomeadas.
- Usa **E = Interact** como ação contextual padrão.
- Detecta e prioriza o alvo válido, verifica distância/visibilidade/condições e apresenta o prompt.
- Executa o ciclo de início, animação, conclusão e cancelamento.
- Coordena bloqueio temporário do movimento/câmera e restaura o controle.
- Expõe o mesmo comportamento lógico no desktop e no mobile.

**Cena/localidade**
- Registra os objetos interativos e suas âncoras.
- Informa tipo semântico, alcance, condições, texto de prompt e callbacks/estados específicos.
- Fornece animações e transformações locais necessárias.
- Remove os registros ao descarregar a cena; não implementa outro sistema de input.

**Personagem ou objeto**
- Fornece os clipes/poses que realmente possui.
- Pode declarar fallback compatível quando não houver clipe dedicado.
- Não controla a detecção global do alvo nem redefine a tecla.

## Contrato de dados inicial

Cada registro de interação deverá conter:
- id estável e único na localidade;
- kind semântico: door, sit, lie-down, use ou mount;
- alvo e âncora de interação no mundo;
- alcance;
- texto curto do prompt;
- função que valida disponibilidade;
- funções de início, atualização, conclusão e cancelamento;
- referências opcionais à animação e à transformação final.

O contrato é conceitual e pode ser tipado/refinado na implementação. A localidade não deve acoplar-se a nomes de teclas ou consultar diretamente o teclado.

## Ações e consistência

- **Door:** alterna abrir/fechar, respeita tranca/colisão e animação do objeto.
- **Sit:** alinha o personagem à âncora, toca a pose disponível e permite levantar.
- **Lie down / rest:** alinha o personagem à cama/colchonete, executa pose disponível e permite cancelar/levantar.
- **Use / pickup:** executa a ação contextual definida pelo objeto.
- **Mount / dismount:** mesma ação contextual, condicionada à proximidade e ao estado da criatura; desmontar pode ficar bloqueado durante o voo.

Ações especiais podem ter regras próprias, mas usam o mesmo mecanismo de registro, prompt, estado e ciclo de vida.

## Controles e acessibilidade

- Teclado: **E** executa a ação contextual em foco.
- Mobile: botão contextual aparece quando existe um alvo válido e dispara a mesma ação interact.
- Não criar um botão diferente por cidade para a mesma ação.
- O sistema deve aceitar futuramente bindings alternativos sem alterar o contrato das cenas.

## Regras de qualidade

- Um comportamento comum é implementado uma vez e reutilizado; diferenças locais são dados/parametrizações.
- Não iniciar interações fora de alcance ou em estados inválidos.
- Evitar que uma troca de cena deixe o personagem travado ou o objeto em transição eterna.
- Toda interação deve ter caminhos explícitos de sucesso, cancelamento e recuperação de erro.
- Personagem, objeto, física e câmera devem terminar em estados coerentes.
- Testar teclado/mouse e toque; a geometria e a regra de jogo permanecem iguais.

## Critérios de validação

1. Abrir e fechar portas em mais de uma localidade com a mesma ação.
2. Sentar e levantar; deitar e levantar com alinhamento correto à âncora.
3. Prompts aparecem somente para alvos válidos.
4. E e o botão contextual mobile acionam exatamente a mesma função.
5. Interações em curso não sobrevivem incorretamente a descarregamento/troca de cena.
6. Novas cidades conseguem registrar objetos sem duplicar o controlador global.

## Relação com Eragon e Saphira

Nesta etapa, E fica reservado como ação contextual global. O ataque de Eragon usa ação separada (F) e não conflita com interagir. A montaria de Saphira será registrada como mount quando a fase de montagem for iniciada; não será implementada por um sistema paralelo.
