// Gera as chaves do Master para impressão/compartilhamento (PDF A4 paisagem + PNG) a partir de
// public/data/master.json, com placares oficiais. Uso: node scripts/gerar-chaves.mjs [pasta-de-saída]
// Saída padrão: docs/chaves/Master_2026_Chave_{A,B}.{pdf,png}
import { readFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { buildMaster } from '../src/lib/bracket.js'

const root = resolve(import.meta.dirname, '..')
const outDir = resolve(process.argv[2] ?? `${root}/docs/chaves`)
const master = JSON.parse(readFileSync(`${root}/public/data/master.json`, 'utf8'))
const { categories } = buildMaster(master)

const COURT_COLOR = { tucano: '#2b6fd6', beija: '#e07b12' }
const COURT_BG = { tucano: '#dce9fb', beija: '#fde6cf' }
const COURT_NOTE = { tucano: 'bosque', beija: "caixa d'água" }
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const shortDay = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return `${['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][new Date(y, m - 1, d).getDay()]} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`
}
const hourLabel = (h) => (h ? h.replace(':', 'h').replace(/h00$/, 'h') : '')

function matchHtml(m) {
  const court = m.court?.id
  const color = COURT_COLOR[court] ?? '#999'
  const rows = m.slots
    .map((s) => {
      const won = m.official && s.player?.name === m.winner
      const lost = m.official && s.player && !won
      const name = s.player ? esc(s.player.name) : `<i>${esc(s.label)}</i>`
      const seed = s.player ? `${s.player.seed}º` : ''
      let score = ''
      if (m.walkover) score = won ? '<span class="wo">W.O.</span>' : ''
      else score = s.games.map((g) => `<span class="g">${g.g}${g.tb != null ? `<sup>${g.tb}</sup>` : ''}</span>`).join('')
      return `<div class="row ${won ? 'won' : ''} ${lost ? 'lost' : ''}"><span class="seed">${seed}</span><span class="name">${name}</span><span class="score">${score}</span></div>`
    })
    .join('')
  const when = m.date ? `${shortDay(m.date)} · ${hourLabel(m.time)}` : ''
  return `<div class="match" style="--c:${color}">
    <div class="head"><span>Jogo ${m.number}</span><b>${when}</b></div>
    ${rows}
    <div class="court" style="background:${COURT_BG[court] ?? '#eee'};color:${color}"><b>${esc(m.court?.name ?? '')}</b> <small>(${COURT_NOTE[court] ?? ''})</small></div>
  </div>`
}

function pageHtml(cat) {
  const [qf, sf, fin] = cat.rounds
  const champ = cat.championOfficial ? `<div class="champ">🏆 Campeão: <b>${esc(cat.champion)}</b></div>` : ''
  const updated = new Date(master.atualizadoEm)
  const upd = `${String(updated.getDate()).padStart(2, '0')}/${String(updated.getMonth() + 1).padStart(2, '0')} às ${String(updated.getHours()).padStart(2, '0')}h${String(updated.getMinutes()).padStart(2, '0')}`
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><style>
  @page { size: A4 landscape; margin: 0 }
  * { box-sizing: border-box; margin: 0; padding: 0 }
  body { width: 297mm; height: 210mm; padding: 11mm 13mm 9mm; font-family: 'DejaVu Sans', Arial, sans-serif; color: #1d2330; display: flex; flex-direction: column }
  header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 1.5px solid #1d2330; padding-bottom: 3mm }
  h1 { font-size: 17pt } h2 { font-size: 10pt; font-weight: normal; margin-top: 1mm }
  header .r { text-align: right; font-size: 8pt; line-height: 1.5 }
  .cols { flex: 1; display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0 14mm; margin-top: 4mm; position: relative }
  .col { display: flex; flex-direction: column }
  .col h3 { font-size: 7pt; letter-spacing: .12em; color: #555; margin-bottom: 2mm }
  .stack { flex: 1; display: flex; flex-direction: column; justify-content: space-around }
  .match { border: 1px solid #ccd; border-left: 4px solid var(--c); border-radius: 3px; font-size: 8.5pt; background: #fff; position: relative }
  .head { display: flex; justify-content: space-between; font-size: 6.5pt; color: #555; padding: 1.2mm 2mm .8mm; border-bottom: 1px solid #eee }
  .head b { color: #1d2330 }
  .row { display: flex; align-items: center; padding: 1mm 2mm; min-height: 6.2mm }
  .row + .row { border-top: 1px solid #f0f0f0 }
  .seed { width: 7mm; font-size: 6.5pt; color: #777 }
  .name { flex: 1 } .name i { color: #888; font-size: 7.5pt }
  .won .name { font-weight: bold } .lost .name { color: #888 }
  .score { display: flex; gap: 1.6mm }
  .g { width: 4mm; text-align: center; font-variant-numeric: tabular-nums } .g sup { font-size: 5pt }
  .won .g { font-weight: bold } .lost .g { color: #888 }
  .wo { font-size: 7pt; font-weight: bold; color: #2a8a3e }
  .court { font-size: 6.5pt; padding: 1mm 2mm } .court small { font-weight: normal; font-size: 5.5pt }
  .champ { margin-top: 4mm; text-align: center; font-size: 11pt; padding: 2.5mm; border: 1.5px solid #c9a227; border-radius: 4px; background: #fbf4dc }
  footer { display: flex; justify-content: space-between; font-size: 6.5pt; color: #555; border-top: 1px solid #ccd; padding-top: 2mm; margin-top: 3mm }
  footer .leg span { margin-right: 6mm } footer .leg i { display: inline-block; width: 2.5mm; height: 2.5mm; margin-right: 1mm; vertical-align: -.3mm }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible }
  </style></head><body>
  <header><div><h1>Master Ranking Ibi Aram 1 · 2026</h1><h2>${esc(cat.name)} · Masculino livre · ${esc(cat.subtitle)}</h2></div>
  <div class="r">Residencial Ibi Aram 1<br>Atualizado em ${upd}</div></header>
  <div class="cols" id="cols">
    <div class="col"><h3>QUARTAS DE FINAL</h3><div class="stack">${qf.matches.map(matchHtml).join('')}</div></div>
    <div class="col"><h3>SEMIFINAIS</h3><div class="stack">${sf.matches.map(matchHtml).join('')}</div></div>
    <div class="col"><h3>FINAL</h3><div class="stack" style="justify-content:center"><div>${fin.matches.map(matchHtml).join('')}${champ}</div></div></div>
  </div>
  <footer><div class="leg"><span><i style="background:${COURT_COLOR.tucano}"></i>Quadra Tucano (bosque)</span><span><i style="background:${COURT_COLOR.beija}"></i>Quadra Beija-Flor (caixa d'água)</span></div>
  <div>Melhor de 3 sets, no-ad, super tie-break no 3º · tolerância de 15 min</div></footer>
  <script>{
  // Linhas da chave: liga cada par de jogos ao jogo da rodada seguinte.
  const cols = document.getElementById('cols'), box = cols.getBoundingClientRect()
  const ms = [...cols.querySelectorAll('.col')].map((c) => [...c.querySelectorAll('.match')].map((m) => m.getBoundingClientRect()))
  let p = ''
  for (let r = 0; r < 2; r++) ms[r + 1].forEach((t, i) => {
    const ty = t.top + t.height / 2 - box.top, tx = t.left - box.left
    ;[ms[r][2 * i], ms[r][2 * i + 1]].forEach((s) => {
      const sx = s.right - box.left, sy = s.top + s.height / 2 - box.top, mx = (sx + tx) / 2
      p += 'M' + sx + ' ' + sy + 'H' + mx + 'V' + ty + 'H' + tx
    })
  })
  cols.insertAdjacentHTML('beforeend', '<svg><path d="' + p + '" fill="none" stroke="#8a93a6" stroke-width="1"/></svg>')
  }</script></body></html>`
}

mkdirSync(outDir, { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1123, height: 794 }, deviceScaleFactor: 2 })
page.on('pageerror', (e) => console.error('erro na página:', e.message))
for (const cat of categories) {
  await page.setContent(pageHtml(cat), { waitUntil: 'load' })
  const base = `${outDir}/Master_2026_Chave_${cat.id}`
  await page.pdf({ path: `${base}.pdf`, width: '297mm', height: '210mm', printBackground: true })
  await page.screenshot({ path: `${base}.png`, fullPage: true })
  console.log(`${base}.pdf / .png`)
}
await browser.close()
