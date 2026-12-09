# Prompt para o Antigravity — Door Beyond Verse

Você é o agente responsável por continuar o desenvolvimento do jogo web **Door Beyond Verse** neste repositório.

## Objetivo do projeto

Continue evoluindo um jogo narrativo de exploração de realidades alternativas. O jogador percorre um corredor 3D, abre portas, visita mundos, resolve desafios, coleta artefatos e acompanha as escolhas em um mapa encadeado.

Preserve a identidade visual atual: ficção científica sombria, suspense cósmico, arquitetura metálica, luzes ciano e âmbar, tipografia editorial e textos em português brasileiro.

## Stack e comandos

- React 18 com Vite.
- JavaScript e JSX.
- React Router.
- Tailwind CSS.
- Three.js, OrbitControls, EffectComposer e UnrealBloomPass.
- Persistência standalone em `localStorage`, com fallback em `src/api/base44Client.js`.
- Comandos obrigatórios antes de cada entrega:

```bash
npm install --no-audit --no-fund
npm run build
npm run lint
```

Não adicione credenciais, chaves ou arquivos `.env` ao Git.

## Estado funcional atual

O projeto já possui:

1. Corredor 3D navegável em `src/components/corredor/Corredor3D.jsx`, com avatar, névoa, partículas, piso refletivo, bloom, portais, estrelas e iluminação ciano/âmbar.
2. Mundos narrativos em `src/pages/Mundo.jsx`, com desafio de memória, desafio de sequência, habilidades, artefatos, guia IA e encontro com eu alternativo.
3. Ambientes 3D procedurais em `src/components/mundo/Ambiente3D.jsx`, com variações para cidade, oceano, estação e anomalia, materiais PBR, sombras, névoa, partículas, bloom e descarte de recursos.
4. Caixa de artefatos em `src/pages/Caixa.jsx`, incluindo `FerramentasInterativas.jsx` com Lente do Vazio, Chave de Eco e Radar de Linhagens.
5. Mapa 2D e mapa 3D em `src/pages/Mapa.jsx`.
6. Mapa 3D procedural em `src/components/registro/Mapa3D.jsx`, com nós clicáveis, conexões encadeadas, estrelas, iluminação, bloom, órbita da câmera e abertura direta de uma fase.
7. Trilha musical em `public/audio/doorverse-suspense.mp3`.
8. Sistema de áudio em `src/lib/som.js`, com mute persistente, trilha em loop, cena sonora do mapa, drone ambiente e efeitos para foco, seleção, câmera, troca 2D/3D e entrada em fases.
9. Rotas principais em `public/manus-routes.json`.

## Regras de continuidade

- Leia `README.md`, `AGENTS.md` e este arquivo antes de editar.
- Não remova funcionalidades existentes para implementar novas ideias.
- Preserve `origin` como remote do Manus quando trabalhar no ambiente WebDev. O remote GitHub pode existir separadamente.
- Mantenha o site publicado no WebDev. O endereço atual é `https://doorverse-5twjgre8.manus.space` e a visibilidade é privada.
- Não force-puxe, não reescreva `main` e não faça reset destrutivo.
- Após alterações, rode build e lint. Verifique também as rotas e o Preview.
- Se uma interação depender de áudio, respeite o controle de mudo e as políticas de autoplay do navegador.
- Prefira efeitos procedurais em Three.js e Web Audio antes de adicionar dependências ou arquivos grandes.

## Próxima evolução recomendada

Implemente a próxima camada de progressão sem quebrar o modelo local:

- Fazer a conclusão dos desafios alterar visualmente o mapa e liberar conexões bloqueadas.
- Adicionar estados de fase: descoberta, visitada, desafio concluído, instável e bloqueada.
- Permitir que o jogador selecione uma rota no mapa 3D e siga o próximo mundo da cadeia.
- Criar feedback sonoro e visual para conexões desbloqueadas.
- Melhorar o realismo do mapa com labels discretos, profundidade de campo controlada, partículas por estabilidade e câmera que enquadra a rota selecionada.
- Persistir favoritos, notas pessoais e progresso de rota em `localStorage`.
- Manter boa experiência em telas móveis, com controles acessíveis e fallback para o mapa 2D.

## Critérios de aceitação

A entrega só está pronta quando o mapa 2D continua funcionando, o mapa 3D permite selecionar nós e abrir fases, a progressão é persistida, o áudio respeita mute, `npm run build` passa, `npm run lint` passa e o site pode ser publicado sem depender de serviços locais.

Comece inspecionando a implementação existente. Faça mudanças incrementais, valide cada etapa e descreva no final os arquivos alterados, os testes executados e os próximos riscos técnicos.
