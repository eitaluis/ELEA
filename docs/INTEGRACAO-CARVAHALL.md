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
