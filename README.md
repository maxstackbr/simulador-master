# Master Ibi Aram 2026 · Simulador de chaveamento

Site estático (Vite + React) em `https://maxstack.com.br/ranking/` que mostra a classificação do
6º Ranking Ibi Aram, atualizada do Letzplay de 2 em 2 horas, e monta as chaves das Categorias A e B
conforme o regulamento (`docs/regulamento.md`) e a imagem oficial (`docs/Masters_2026_Chaves.png`).
Visual segue a marca Max Stack (tokens de `site-maxstack`).

Specs: `docs/superpowers/specs/2026-10-18-simulador-chaveamento-design.md` (regras e interface) e
`docs/superpowers/specs/2026-10-18-sync-letzplay-notificacoes-design.md` (sincronização, notificações e decisões).

## O que o site mostra
Desde o fechamento do ranking (1º/dez) os classificados estão definidos e os jogos estão em andamento, então o site
mostra só as chaves A e B (sem tabela de ranking, trocas de posição ou desistências):
- dia, hora e quadra de cada jogo, e o placar por set dos jogos já realizados (travados, marcados "Resultado oficial");
- **simulação**: nos jogos que ainda vão acontecer, toque no vencedor; ele avança até a final e o campeão aparece como
  "simulado". Tocar de novo desfaz. Fica salvo no navegador (localStorage) e "Limpar simulação" zera.

## Resultados e grade do Master (`public/data/master.json`)
Fonte do site (lido do GitHub, como os demais dados: **lançar resultado ou mudar horário não exige deploy**, só commit na `main`).
- `jogadores`: os 16 classificados na ordem final (índice 0 = 1º). A = 1º–8º, B = 9º–16º; confrontos fixos em `src/lib/schedule.js`.
- `jogos.A1`…`B7`: `data` (AAAA-MM-DD), `hora`, `quadra` (`tucano` | `beija`) e, depois do jogo, `vencedor` (nome igual ao
  de `jogadores`), `placar` do ponto de vista do vencedor (`"6/3 6/2"`, `"7/6(4) 3/6 10/8"`) e `wo: true` para W.O.
- Atualize também `atualizadoEm` (aparece no topo). `npm test` confere o arquivo: nomes, vencedor no jogo, quadra sem
  dois jogos ao mesmo tempo e semis depois das quartas.
- O Letzplay (`letzplay.me/places/ibiaram/tourneys/73935`, torneios 499492 e 499493) não tem leitura automática das
  chaves: a página de chave fica atrás do desafio da Cloudflare. Copie de lá à mão.

## Como os dados chegam ao site
```mermaid
flowchart LR
  L[("Letzplay<br/>embed público")] -->|"a cada 2 h<br/>Chromium (Playwright)"| S["sync-letzplay.mjs<br/>GitHub Actions"]
  S -->|"jogo novo ou<br/>mudança de posição"| D[("public/data/*.json<br/>commit na main")]
  D -->|"raw.githubusercontent<br/>(cache ≤ 5 min)"| W["maxstack.com.br/ranking<br/>simulador"]
  S -->|"mudança publicada<br/>(+5 min p/ o cache expirar)<br/>ou falha"| N{{"notificações"}}
  N --> E["e-mail Resend<br/>caixa de contato"]
  N --> T["Telegram<br/>grupo RankingIbiAram<br/>botão: Abrir no WhatsApp"]
  T -.->|"2 toques"| G["grupo do WhatsApp"]
  classDef data fill:#eef3f8,stroke:#4a5d78,color:#1d2a3a
  classDef out fill:#e8f5ec,stroke:#2e7d4f,color:#143d26
  class L,D data
  class W,G out
```
- O site publicado lê `index.json`, `ranking.json` e `history/*.json` direto deste repositório
  (`raw.githubusercontent.com/maxstackbr/simulador-master/main/public/data/`, cache de até 5 min).
  Por isso **uma classificação nova não exige deploy do site** e o repositório precisa ser público.
- Em desenvolvimento (`npm run dev`) o site lê `public/data/` local.

## Atualização automática (`.github/workflows/sync-ranking.yml`)
Roda de 2 em 2 horas, aos 23 min (cron em UTC; fora do minuto 0, quando o GitHub mais atrasa e descarta
agendamentos), e no botão "Run workflow". A opção `test_notify` do botão só testa as
notificações: dispara e-mail e Telegram com título "🧪 Teste de notificação" e a leitura atual, sem gravar nem commitar nada. Ele:
1. lê classificação e jogos no domínio de embed do Letzplay (`embed.letzplay.me/ibiaram/rankings/47608/{table,matches}`)
   **com o Chromium do Playwright**: a Cloudflare do Letzplay devolve 403 + desafio para curl/fetch em IP de
   datacenter, e limita a taxa, então o sync baixa só o documento (sem imagens/scripts), valida cada resposta e
   tenta de novo em caso de bloqueio. Sem API oficial, o parser (`scripts/lib/letzplay.js`) tem testes com capturas reais;
2. compara com `public/data/ranking.json` e `public/data/matches.json`: jogos novos (só placar aprovado pelo adm;
   W.O. conta como jogo) e mudanças de posição;
3. se mudou, grava nova versão em `public/data` (atual, histórico, índice e `matches.json`) e faz commit na `main`
   como `ranking-bot`, com rebase e novas tentativas caso a `main` tenha andado nesse meio-tempo;
4. **espera 5 minutos** depois de publicar: o CDN do `raw.githubusercontent.com` guarda cada arquivo por até 5 min
   e ignora `no-cache` e query string, então sem a espera quem clicasse no link logo após o aviso poderia ver a
   classificação anterior. Como toda cópia em cache é anterior ao push, 5 min garantem que expirou em todo lugar;
5. **só quando algo mudou e foi publicado, ou a leitura falhou**, notifica com o resumo pronto para o WhatsApp,
   pelos dois canais, independentes entre si (se a publicação falhar, ninguém recebe "atualizado"; o próximo
   ciclo refaz tudo). O modo de teste e a falha não esperam, porque nada foi publicado:
   - e-mail para `contato@maxstack.com.br` (Resend) com o mesmo texto;
   - mensagem do bot `@simulador_master_bot` no Telegram (grupo RankingIbiAram), com o mesmo texto e o botão
     "Abrir no WhatsApp" (abre o app com o texto preenchido; falta só escolher o grupo e enviar); em falha,
     botão para a execução.
   Sem mudança, nenhuma notificação.

Travamentos: instalação do Chromium e leitura têm timeout próprio (20 e 15 min) e, se estourarem, viram falha
de leitura com aviso; o job tem timeout de 45 min. Um job que nem começa (preso na fila sem runner, como em
27/10/2026, que segurou o grupo de concorrência por 24 h) é pego pelo **vigia** (`.github/workflows/watchdog.yml`):
de hora em hora ele procura execução do sync ativa há mais de 60 min, cancela (liberando as próximas) e avisa
por e-mail e Telegram com o título "⚠️ Sincronização travada". No botão "Run workflow" do vigia, `max_minutes: 0`
cancela qualquer sync ativo, para testar o aviso.

Configuração no GitHub (Settings → Secrets and variables → Actions):
- secret `RESEND_API_KEY` (chave do Resend, só envio; sem ela o e-mail é pulado)
- secrets `TELEGRAM_BOT_TOKEN` (token do bot, do BotFather) e `TELEGRAM_CHAT_ID` (ID do chat; grupo é negativo,
  supergrupo começa com `-100`); sem um deles o Telegram é pulado. Se o grupo virar supergrupo, o ID muda e o
  log do passo do Telegram mostra o novo valor para o secret
- vars opcionais `EMAIL_TO` (padrão `contato@maxstack.com.br`) e `EMAIL_FROM` (padrão `Ranking Ibi Aram <site@maxstack.com.br>`)

Diagnóstico: cada run deixa em `sync/` (ignorado pelo git) o resumo, o `result.json` e o HTML lido de cada
página. Mudanças no sync devem ser testadas no runner do GitHub, não só localmente: de IP residencial o
Letzplay nem desafia, o que mascara problemas.

## Desistências confirmadas (`public/data/desistencias.json`)
Lista `nomes` (exatamente como no ranking) de quem avisou que não joga. O site aplica por padrão (marcados como
"não joga", quem está abaixo sobe); o visitante pode desfazer uma para simular, e "Limpar simulação" volta ao padrão.
O resumo do sync tira essas pessoas dos classificados e os convites passam para o próximo da fila. Como o site lê os
dados do GitHub, mudar a lista não exige deploy.

## Convites do Master (`.github/workflows/convites-master.yml`)
Manual (botão "Run workflow"): manda ao grupo do Telegram uma mensagem por classificado (16 primeiros ativos de
`public/data/ranking.json`) pedindo a confirmação prévia, cada uma com o botão "Abrir no WhatsApp" com o texto
preenchido; falta escolher o atleta e enviar. Texto em `scripts/lib/convite.js` (sem emoji, sem saudação de horário, sem posição/categoria/horário/quadra).
Inputs: `excluir` (padrão `Max D'angelo`) e `apenas` (reenviar só para alguns). Para ver os textos sem enviar:
`node scripts/send-convites.mjs --dry-run`.

## Atualização manual (plano B)
Se o Letzplay mudar o HTML ou a leitura falhar de vez:
1. exporte a planilha do Letzplay e rode `npm run update -- planilha.xlsx --label "Classificação de 1º/dez"`;
2. commit e push na `main`: o site lê os JSON do GitHub.

Planilha esperada: primeira aba com cabeçalho contendo `COLOCAÇÃO`, `JOGADOR`, `SITUAÇÃO`
(só "Ativo" entra na chave) e, opcionalmente, `JOGOS`, `VITÓRIAS`, `DERROTAS`, `APROVEITAMENTO (%)`.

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
npm run sync:dry            # lê o Letzplay e mostra o resumo sem gravar
npm run sync                # lê e grava nova versão em public/data (se mudou); --force grava mesmo sem mudança
npm run update -- caminho/da/classificacao.xlsx --label "Classificação de 1º/dez"   # plano B
npm run build               # dist/ para qualquer host estático
npm run build:site          # build com base /ranking/ e copia para ../site-maxstack/web/public/ranking
```

## Estrutura
- `src/lib/schedule.js` — confrontos fixos das chaves A e B e quadras
- `src/lib/bracket.js` — monta as chaves com resultados oficiais (`master.json`) e simulados; leitura do placar
- `src/lib/parseRanking.js` — leitura do xlsx (SheetJS), só no plano B
- `src/components/` — Header, Bracket, Match, SimulationBar, ThemeToggle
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
