# Compatibilidade de ações com roupas e rigs
A revisão de gameplay retargetou 55 clipes Quaternius CC0 para cinco GLBs específicos enviados pelo usuário. Os GLBs de Eragon e workerMale mudaram de hash na main depois do retarget. Não pressupor compatibilidade por nome ou quantidade de ossos.
A assinatura em src/core/rig-compatibility.js compara nomes, hierarquia, pose local, ancestrais e inverse-bind matrices, quantizados a 1e-5. Assinaturas idênticas indicam compatibilidade estrutural conservadora, não equivalência de malha ou QA visual. A verificação no runtime de gameplay recusa bundles incompatíveis. O script Node tools/check-action-rigs.mjs e workflow action-rig-qa verificam os binários reais do checkout atual, sem depender de navegador, Three.js ou rede de assets.
A main recebe apenas a ferramenta de QA, não troca clipes, roupas, transporte, fauna, áudio ou multiplayer. Se houver divergência, corrigir retarget na branch experimental antes de integrar. Locomoção Carter rejeitada e permanece desligada.
Comando: node --experimental-default-type=module tools/check-action-rigs.mjs

## Eragon — equivalência estrutural da reexportação (02/12/2026)
Comparação direta dos dois GLBs ativos desta reconstrução, sem reutilizar conteúdo de builds excluídos: fonte dos clipes `0624a38d782f76fc080f31b9f85869a0c3e20970` (revisão e77245f, assinatura fbe2531b) e atual `1e497936a8c0ffab709fa4edcc01b57a896aa8a0` (assinatura 22218e7c). Uma skin e 69 juntas em ambos; nomes e cadeias de ancestrais idênticos. Comparação por componentes e quaternion normalizado, considerando q e -q equivalentes:
| Dado | Desvio máximo | Tolerância usada nesta comparação |
|---|---:|---:|
| Translação local | 6.254e-7 | 1e-5 |
| Escala local | 4.828e-6 | 1e-5 |
| Rotação angular | 0.000263° | 0.001° |
| Matriz inverse-bind | 7.034e-6 | 1e-5 |
Resultado: equivalência numérica aprovada. A assinatura quantizada original muda por precisão de exportação e sinal de quaternion próximo de 180°, não por uma alteração anatômica relevante. A main passa a aceitar exatamente 22218e7c para Eragon; não relaxa a verificação global, não altera workerMale ou outros rigs, não ativa Carter, não troca GLB/clipes. A validação de cada clip em tempo de execução permanece obrigatória. Testes numéricos feitos sobre os binários reais recuperados via GitHub; QA de skinning, poses e browser não realizado.
