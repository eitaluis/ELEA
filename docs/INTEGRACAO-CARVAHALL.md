# Integração ELEA ↔ CARVAHALL

- Repositório da localidade: https://github.com/eitaluis/CARVAHALL
- Pin do runtime e modulepreload: 6fb910f6c4fccbaaf645961ed5e695e67b9abbcd
- Cena: elea/scene.js; token de boot/main: palancar-v2-6fb910f-camera.
- CARVAHALL fornece ambiente, topografia, hidrologia, atores locais e perfil ambiental. ELEA mantém câmera, atores, controles, interações, colisão e processamento compartilhado HDR/PMREM.
- ENV V2: terreno regional contínuo, Anora e Igualda animados, materiais aprovados via API Poly Haven, florestas instanciadas.
- HDR real só é declarado carregado quando RGBELoader e PMREM completam; fallback procedural/solid color reportado no diagnóstico.
- Eragon, Saphira proxy, NPCs e câmera próxima preservados. Fauna ainda em pesquisa/validação; não foi alterada nesta rodada.
- QA visual desktop/mobile, pesos e performance pendentes; DNS externo indisponível durante a implementação.
