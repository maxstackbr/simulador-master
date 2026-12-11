# Master Ibi Aram 2026 · Simulador de chaveamento

Site estático (Vite + React) em `https://maxstack.com.br/ranking/` com as chaves das Categorias A e B do Master,
montadas a partir da classificação final do 6º Ranking Ibi Aram (regulamento em `docs/regulamento.md`), com horários,
quadras e resultados, e simulação dos jogos que faltam.
Visual segue a marca Max Stack (tokens de `site-maxstack`).

Specs: `docs/superpowers/specs/2026-10-18-simulador-chaveamento-design.md` (regras e interface) e
`docs/superpowers/specs/2026-10-18-sync-letzplay-notificacoes-design.md` (sincronização, notificações e decisões).

## O que o site mostra
Desde o fechamento do ranking (1º/dez) os classificados estão definidos e os jogos estão em andamento, então o site
mostra só as chaves A e B (sem tabela de ranking, trocas de posição ou desistências):
- dia, hora e quadra de cada jogo, e o placar por set dos jogos já realizados (travados, marcados "Resultado oficial");
- **simulação**: nos jogos que ainda vão acontecer, toque no vencedor; ele avança até a final e o campeão aparece como
  "simulado". Tocar de novo desfaz. Fica salvo no navegador (localStorage) e "Limpar simulação" zera;
- **Jogos por quadra**: linha do tempo de cada dia (7h–22h) com os jogos oficiais em cada quadra, por categoria, e a hora
  atual no dia de hoje; dias anteriores recolhidos; horários bloqueados como "Ocupado". Cor = categoria (A violeta, B
  verde-água); a quadra é identificada pela linha, para não confundir com o azul/laranja das quadras na chave. Sem janelas livres nem alertas de folga, que são da visão do
  organizador (fica fora do repositório). A barra usa 1h30 por jogo só para o desenho (`src/lib/courts.js`).

## Resultados e grade do Master (`public/data/master.json`)
Fonte do site (lido do GitHub, como os demais dados: **lançar resultado ou mudar horário não exige deploy**, só commit na `main`).
- `jogadores`: os 16 classificados na ordem final (índice 0 = 1º). A = 1º–8º, B = 9º–16º; confrontos fixos em `src/lib/schedule.js`.
- `jogos.A1`…`B7`: `data` (AAAA-MM-DD), `hora`, `quadra` (`tucano` | `beija`) e, depois do jogo, `vencedor` (nome igual ao
  de `jogadores`), `placar` do ponto de vista do vencedor (`"6/3 6/2"`, `"7/6(4) 3/6 10/8"`) e `wo: true` para W.O.
- `bloqueios`: horários em que a quadra está ocupada por outro uso (`data`, `quadra`, `inicio`, `fim`). Aparecem só como
  "Ocupado · indisponível", sem motivo; o teste impede jogo marcado dentro de um bloqueio.
- Atualize também `atualizadoEm` (aparece no topo). `npm test` confere o arquivo: nomes, vencedor no jogo, quadra sem
  dois jogos ao mesmo tempo e semis depois das quartas.
- O Letzplay (`letzplay.me/places/ibiaram/tourneys/73935`, torneios 499492 e 499493) não tem leitura automática das
  chaves: a página de chave fica atrás do desafio da Cloudflare. Copie de lá à mão.

## Ranking e sincronização (encerrados)
O 6º Ranking fechou em 1º/dez e as posições dos classificados não mudam mais. A sincronização automática com o Letzplay
(`sync-ranking.yml`) e o vigia dela (`watchdog.yml`) foram desligados em 11/dez/2026: os workflows saíram do repositório,
e as notificações por e-mail e Telegram pararam junto. `public/data/ranking.json`, `history/` e `matches.json` ficam como
registro da última leitura (29/nov); os scripts (`scripts/sync-letzplay.mjs`, `scripts/lib/letzplay.js`, envio de e-mail
e Telegram) ficam no repositório e podem voltar num próximo ranking com os workflows do histórico do git.

## Convites do Master (`.github/workflows/convites-master.yml`)
Manual (botão "Run workflow"): manda ao grupo do Telegram uma mensagem por classificado (16 primeiros ativos de
`public/data/ranking.json`) pedindo a confirmação prévia, cada uma com o botão "Abrir no WhatsApp" com o texto
preenchido; falta escolher o atleta e enviar. Texto em `scripts/lib/convite.js` (sem emoji, sem saudação de horário, sem posição/categoria/horário/quadra).
Inputs: `excluir` (padrão `Max D'angelo`) e `apenas` (reenviar só para alguns). Para ver os textos sem enviar:
`node scripts/send-convites.mjs --dry-run`.

## Publicação do código em maxstack.com.br/ranking
Só necessária quando o código do simulador muda (os dados vêm do GitHub). `npm run build:site` gera o build com
base `/ranking/` e `VITE_DATA_URL` apontando para este repositório, e copia para `site-maxstack/web/public/ranking/`;
o nginx do site serve qualquer arquivo de `web/public` com `try_files`, então o deploy normal do site
(push na `main` do site-maxstack) publica em `https://maxstack.com.br/ranking/` sem mudanças em Caddy, DNS ou containers.

## Comandos
```bash
npm install
npm run dev                 # desenvolvimento (dados de public/data)
npm test                    # vitest: regras da chave, parser do Letzplay (HTML real), mensagem do Telegram
npm run e2e                 # playwright: telas e regras no navegador, desktop + mobile
npm run sync:dry            # (ranking encerrado) lê o Letzplay e mostra o resumo sem gravar
npm run sync                # lê e grava nova versão em public/data (se mudou); --force grava mesmo sem mudança
npm run update -- caminho/da/classificacao.xlsx --label "..."   # (ranking encerrado) grava classificação de planilha
npm run build               # dist/ para qualquer host estático
npm run build:site          # build com base /ranking/ e copia para ../site-maxstack/web/public/ranking
```

## Estrutura
- `src/lib/schedule.js` — confrontos fixos das chaves A e B e quadras
- `src/lib/bracket.js` — monta as chaves com resultados oficiais (`master.json`) e simulados; leitura do placar
- `src/lib/parseRanking.js` — leitura do xlsx (SheetJS), só no plano B
- `src/lib/courts.js` — jogos agrupados por dia e quadra para a seção "Jogos por quadra"
- `src/components/` — Header, Bracket, Match, SimulationBar, CourtSchedule, ThemeToggle
- `scripts/sync-letzplay.mjs` — leitura com Playwright, detecção de mudanças, gravação e resumo
- `scripts/send-email.mjs` · `scripts/send-telegram.mjs` — notificações (Resend, Telegram)
- `scripts/watchdog.mjs` · `scripts/lib/watchdog.js` — vigia: cancela e avisa execução do sync presa
- `scripts/update-ranking.mjs` · `scripts/publish-to-site.mjs` — plano B e publicação do código
- `scripts/lib/letzplay.js` — parser do embed, diff de posições e texto para WhatsApp
- `scripts/lib/version.js` — grava versão (atual + histórico + índice) · `scripts/lib/telegram.js` — mensagem do Telegram
  · `scripts/lib/html.js` — decodificação de entidades
- `public/data/` — `master.json` (fonte do site), e `ranking.json`, `index.json`, `history/`, `matches.json` (sync do ranking)
- `test/e2e.spec.js` — regras e telas, contra o snapshot fixo `test/fixtures/e2e-master.json` (os dados reais mudam sozinhos)
  · `test/letzplay.test.js`, `test/telegram.test.js`, `test/watchdog.test.js` — parser, Telegram e vigia · `test/fixtures/letzplay-*.html` — HTML real do Letzplay (tabela, jogos, um W.O.)
