# Preparação de assets aprovados — Palancar V1

Aprovação explícita: 01/12/2026, pacote ambiental de 13 candidatos. O ambiente do chat não resolve os hosts dos fornecedores (curl erro 6); isso não demonstra falha dos servidores nem do navegador do jogador.

O workflow `Prepare approved Palancar assets` executa ao publicar os arquivos de preparação em main e pode ser iniciado manualmente. Ele baixa os mesmos candidatos aprovados, valida GLB/KTX2 e integridade quando a fonte fornece hash, converte Terrain001 para heightmap uint16 com metadados, extrai máscara de Foam001 e decima Mountainside para até 65k triângulos. Os arquivos são publicados em artifact para diagnóstico. Somente se todas as etapas forem aprovadas pelo script é criada/atualizada por fast-forward a branch `prepared/palancar-v1`; nenhum código de gameplay é alterado pelo workflow. Se o push não for fast-forward, ele falha sem sobrescrever arquivos. Não utilizar a branch como dependência antes de verificar o SHA e relatório.

Fontes oficiais: ambientCG Terrain001 e Foam001; Poly Haven Mountainside (API com User-Agent ELEA); Tevy modelos/materiais v1 já aprovados. CC0. Nenhum arquivo adicional não aprovado.

Próxima etapa técnica após saída validada: fixar o SHA dos binários, registrar pesos medidos, apontar loaders para cópias próprias, registrar Terrain001 com a malha compartilhada e preservar casas, Anora e rota de Garrow; aplicar máscara de espuma; inserir Mountainside sem obstruir o leito. Inspecionar WebGL e desempenho desktop/mobile. A preparação não equivale a aprovação visual.

Se um link falhar, consultar o relatório do artifact e conferir o endereço oficial; não trocar por outro modelo sem aprovação.

## Correção da primeira execução
Logs de 01/12/2026: Tevy (22 arquivos) e Foam001 preparados; Terrain001 retornou HTTP 400 e Blender não encontrou NumPy. Segunda revisão consulta rawLink/downloadLink oficiais do mesmo Terrain001, aceita 4K como alternativa à mesma origem e valida assinatura EXR; instala python3-numpy no ambiente do Blender e testa import antes de converter. Nenhuma troca de asset.

## Terceira tentativa
Segunda execução confirmou Mountainside decimado para 57.999 triângulos, Foam001 e 22 binários Tevy. Somente os EXRs 2K/4K falharam com HTTP 400. A preparação aceita agora o OBJ oficial 1K do mesmo Terrain001 e a malha STL CC0 arquivada em https://commons.wikimedia.org/wiki/File:Terrain001_1K.stl (ambientCG/Lennart Demes). Converte a geometria em heightmap uint16, com validação de extensão, cobertura de raster e eixos registrados. Nenhum candidato novo.
