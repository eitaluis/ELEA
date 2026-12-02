# ELEA Cinematic v3 — atmosfera e água (2026-12-02)

Direção B+D, aprovada para evolução. Interpretação de produção, sem afirmar meteorologia canônica ou nova geometria. Nenhum asset externo novo.

- Atmosfera global: integral analítica da densidade exponencial limitada abaixo da altitude-base; espalhamento direcional aproximado Rayleigh/Mie, limitado para evitar excesso de brilho. Mantém fog regional, HDRI, um único alvo HDR, limite de névoa .58 e desativação em interiores. Não é um solver atmosférico físico completo. Mobile direto permanece intacto; opt-in cinematic aplica o mesmo modelo.
- Anora: reflexos ambientais PMREM já existentes ganham rugosidade animada (ondas e espuma), intensidade de reflexão ambiental .95 versus .72. Não reflete objetos locais dinamicamente. Preserva Fresnel, transparência, normal, leito, vazão visual, espuma, geometria, colisões e Igualda. Mesmo shader de água em mobile/desktop, sem nova passagem ou textura.
- ?render=classic mantém a água anterior e desliga a atmosfera pós-processada. Cache sincronizado HTML -> boot -> main/registry -> região -> settlement -> landscape -> water. Preservados tokens de módulos não alterados.
- QA requerido: comparação ao longo das margens e em altura, reflexos em ângulos rasantes, espuma, emendas da cachoeira, aproximação do sol, interiores, desempenho e falhas de shader. Não declarar validação visual antes de inspecionar o jogo.
- Pendente: nuvens físicas, sombras de nuvens, reflexos dinâmicos da geometria (SSR ou sonda local), AO avançado; não adicionar segunda passagem integral sem medir custo.
