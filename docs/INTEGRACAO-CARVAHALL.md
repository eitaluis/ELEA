# Integração ELEA ↔ CARVAHALL

- Repositório da localidade: https://github.com/eitaluis/CARVAHALL
- Pin do runtime e modulepreload: 6c067fb3cac88ef594d490b70b30a3dbb6508696
- Cena: elea/scene.js; token de boot/main: palancar-v2-6c067fb-camera.
- CARVAHALL fornece ambiente, topografia, hidrologia, atores locais e perfil ambiental. ELEA mantém câmera, atores, controles, interações, colisão e processamento compartilhado HDR/PMREM.
- ENV V2: terreno regional contínuo, Anora e Igualda animados, materiais aprovados via API Poly Haven, florestas instanciadas.
- HDR real só é declarado carregado quando RGBELoader e PMREM completam; fallback procedural/solid color reportado no diagnóstico.
- Eragon, Saphira proxy, NPCs e câmera próxima preservados. Fauna ainda em pesquisa/validação; não foi alterada nesta rodada.
- QA visual desktop/mobile, pesos e performance pendentes; DNS externo indisponível durante a implementação.

- Revisão de malha: o leito e a água compartilham as linhas da malha; `heightAt` amostra a triangulação renderizada. Testes numéricos sem penetração nas amostras do rio regional; GPU/visual ainda pendentes.


## Water & Cinematic — 30/11/2026
- Pin do módulo: 5470b4f503b84ff88f0a05b6bf80fa79ac8eabc0. Boot/preload atualizados.
- Render global: EffectComposer/RenderPass, AO de contato aproximado por profundidade + grade, bloom desktop sutil, FXAA e OutputPass único. Resolução adaptativa, fallback direto se HDR target ou inicialização indisponíveis.
- Sombras acompanham o ator; câmera e corredor sul preservados. Ambiente procedural gera PMREM de fallback, não é HDR fotográfico.
- Diagnósticos: `window.ELEA_RUNTIME.renderDiagnostics.snapshot()` e `environmentDiagnostics.snapshot()`. CPU submit time não é GPU time. Testes WebGL/visual/medição GPU pendentes; DNS externo indisponível na sessão.


## Cinematic V2 — 01/12/2026
- Pin ativo: 40d1587c7fd31ee0d646427fc53646eb2ebb5fe7; boot/main: cinematic-slate-40d1587-camera-look2.
- A atualização de segurança anterior tornou o compositor opt-in. Substituído por alvo HDR linear e passagem única (grade, luz quente/sombra fria, AO de contato aproximado e difusão curta de highlights desktop), padrão em GPUs compatíveis; `?render=direct` mantém bypass explícito.
- Fallback direto com grade CSS apenas no canvas em caso de indisponibilidade de HDR/FBO; diagnóstico registra status, motivo e postRendered. Sem QA visual. Controle vertical recente, mobile e corredor Garrow preservados.


## Ambiente por assets — 01/12/2026
- Pin ativo: c43e11b0ecba83592964a737b5a5d21c46807d70; boot/main: palancar-assets-c43e11b. Preservados interiores, câmera, Zarroc e menu de testes existentes.
- Floresta determinística de 6.286 posições, células de 160m; composição Tevy com validação de dimensões e triângulos no carregamento. Status em environmentDiagnostics.
- Integração parcial: Terrain001, Mountainside e Foam001 requerem preparação offline. Binários externos e WebGL não validados nesta sessão. Terreno físico anterior permanece.
