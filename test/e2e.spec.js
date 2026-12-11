// Telas do simulador no navegador (desktop e mobile), com as chaves já definidas.
import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

// public/data/master.json muda a cada resultado, então os cenários rodam contra um snapshot fixo:
// a página recebe test/fixtures/e2e-master.json no lugar de data/master.json.
const MASTER = readFileSync(new URL('./fixtures/e2e-master.json', import.meta.url), 'utf8')

const match = (page, id) => page.locator(`.match[data-id="${id}"]`)
const names = (page, id) => match(page, id).locator('.slot-name').allTextContents()

test.beforeEach(async ({ page }) => {
  await page.route('**/data/master.json', (route) => route.fulfill({ body: MASTER, contentType: 'application/json' }))
  await page.goto('/')
  await page.waitForSelector('.match')
  await page.evaluate(() => localStorage.removeItem('master-ibi-aram-chaves'))
  await page.reload()
  await page.waitForSelector('.match')
})

test('chaves fixas A e B, sem tabela de ranking', async ({ page }) => {
  expect(await names(page, 'A1')).toEqual(['Ueslen Silva', "Max D'angelo"])
  expect(await names(page, 'A2')).toEqual(['André Di Celio', 'Marinho Schramm'])
  expect(await names(page, 'A3')).toEqual(['João Andrade', 'Fabrício Costa'])
  expect(await names(page, 'A4')).toEqual(['Roberto Vilas', 'Franco Gonçales'])
  expect(await names(page, 'B1')).toEqual(['Thiago Atilio', 'Hugo Branquinho'])
  expect(await names(page, 'B2')).toEqual(['Henrique Carelli', 'Sergio Trevisan'])
  expect(await names(page, 'B3')).toEqual(['Marco Tempesta', 'Alexandre Scarpato'])
  expect(await names(page, 'B4')).toEqual(['Douglas Kuada', 'Lucas Claudio'])
  await expect(page.locator('table')).toHaveCount(0)
  await expect(page.locator('select')).toHaveCount(0)
})

test('horário e quadra de cada jogo', async ({ page }) => {
  await expect(match(page, 'A1').locator('.match-head')).toHaveText('Jogo 1 · Sex 11/dez · 07:00Tucano')
  await expect(match(page, 'A3').locator('.match-head')).toHaveText('Jogo 3 · Sex 11/dez · 19:00Beija-Flor')
  await expect(match(page, 'A7').locator('.match-head')).toHaveText('Jogo 7 · Dom 13/dez · 10:00Tucano')
  await expect(match(page, 'B3').locator('.match-head')).toHaveText('Jogo 3 · Sáb 12/dez · 07:00Tucano')
})

test('resultado oficial: placar por set, vencedor avança e o jogo fica travado', async ({ page }) => {
  const a1 = match(page, 'A1')
  await expect(a1.locator('.slot-winner .slot-name')).toHaveText('Ueslen Silva')
  expect(await a1.locator('.slot').nth(0).locator('.slot-set').allTextContents()).toEqual(['6', '6'])
  expect(await a1.locator('.slot').nth(1).locator('.slot-set').allTextContents()).toEqual(['3', '2'])
  await expect(a1.locator('.match-note')).toHaveText('Resultado oficial')
  await expect(a1.locator('.slot').first()).toBeDisabled()
  expect(await names(page, 'A5')).toEqual(['Ueslen Silva', 'André Di Celio'])
  expect(await names(page, 'A6')).toEqual(['Vencedor do jogo 3', 'Franco Gonçales'])
  expect(await names(page, 'B5')).toEqual(['Vencedor do jogo 1', 'Henrique Carelli'])
  await expect(page.locator('.simbar')).toContainText('4 de 14 jogos com resultado oficial')
})

test('simulação: vencedor avança até a final, aparece como campeão simulado e pode ser limpa', async ({ page }) => {
  await match(page, 'A3').locator('.slot').nth(1).click() // Fabrício
  expect(await names(page, 'A6')).toEqual(['Fabrício Costa', 'Franco Gonçales'])
  await expect(match(page, 'A3').locator('.match-note')).toContainText('Simulado')
  await match(page, 'A6').locator('.slot').nth(0).click()
  await match(page, 'A5').locator('.slot').nth(1).click() // André
  await match(page, 'A7').locator('.slot').nth(0).click()
  await expect(page.locator('.category-A .champion')).toContainText('André Di Celio')
  await expect(page.locator('.category-A .champion')).toContainText('simulado')
  await expect(page.locator('.simbar')).toContainText('4 resultados simulados')
  // tocar de novo desfaz; a semifinal perde o finalista simulado
  await match(page, 'A3').locator('.slot').nth(1).click()
  expect(await names(page, 'A6')).toEqual(['Vencedor do jogo 3', 'Franco Gonçales'])
  await expect(page.locator('.category-A .champion')).toHaveCount(0)
  // semifinal da B não jogável antes das quartas
  await expect(match(page, 'B5').locator('.slot').first()).toBeDisabled()
  await page.click('button:has-text("Limpar simulação")')
  await expect(page.locator('.match-simulated')).toHaveCount(0)
})

test('simulação sobrevive ao recarregar', async ({ page }) => {
  await match(page, 'B1').locator('.slot').nth(0).click()
  await page.reload()
  await expect(match(page, 'B1').locator('.slot-winner .slot-name')).toHaveText('Thiago Atilio')
  await expect(page.locator('.simbar')).toContainText('1 resultado simulado')
})

test('data da última atualização dos resultados em destaque', async ({ page }) => {
  await expect(page.locator('.updated')).toContainText('Resultados atualizados em')
  await expect(page.locator('.updated strong')).toContainText('2026')
})

test('chave da esquerda para a direita, com rolagem horizontal própria no celular', async ({ page, isMobile }) => {
  const cols = await page.locator('.round').evaluateAll((els) => els.slice(0, 3).map((e) => e.getBoundingClientRect().x))
  expect(cols[0]).toBeLessThan(cols[1])
  expect(cols[1]).toBeLessThan(cols[2])
  const scroll = await page.locator('.bracket-scroll').first().evaluate((e) => e.scrollWidth > e.clientWidth)
  expect(scroll).toBe(isMobile)
})

test('tema: claro por padrão, alterna para escuro e lembra a escolha', async ({ page }) => {
  await page.evaluate(() => localStorage.removeItem('theme'))
  await page.reload()
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  expect(bg).toBe('rgb(244, 247, 250)')
  await page.click('.icon-btn')
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark')
  await page.reload()
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark')
  await page.evaluate(() => localStorage.removeItem('theme'))
})

test('layout: sem rolagem horizontal da página e alvos de toque ≥ 44px', async ({ page }) => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
  expect(overflow).toBe(false)
  // no celular, conteúdo largo demais alarga o próprio viewport: compara com a largura da tela
  expect(await page.evaluate(() => window.innerWidth)).toBe(page.viewportSize().width)
  for (const sel of ['.icon-btn', '.slot']) {
    const h = await page.locator(sel).first().evaluate((el) => el.getBoundingClientRect().height)
    expect(h, sel).toBeGreaterThanOrEqual(44)
  }
})

test('jogos por quadra: agenda com uma coluna por quadra, só oficiais, sem janelas livres', async ({ page, isMobile }) => {
  // relógio fixo em sáb 12/dez 9h30 (Brasília): B1 e B4 em andamento
  await page.clock.setFixedTime(new Date('2026-12-12T12:30:00Z'))
  await page.reload()
  const sec = page.locator('#quadras')
  await expect(sec.locator('h2')).toHaveText('Jogos por quadra')
  await expect(sec.locator('.ag-cols b')).toHaveText(['Quadra Tucano', 'Quadra Beija-Flor'])
  await expect(sec.locator('> .ag-day .ag-day-title')).toHaveText(['Sáb 12/dez hoje', 'Dom 13/dez'])
  const sab = sec.locator('> .ag-day').first()
  await expect(sab.locator('.ag-time')).toHaveText(['7h', '9h', '14h', '14h30', '16h'])
  // 7h: B3 na Tucano e Beija-Flor ocupada
  const r7 = sab.locator('.ag-row').first()
  await expect(r7.locator('[data-court="tucano"] .ag-card')).toContainText('Marco Tempesta')
  await expect(r7.locator('[data-court="beija"] .ag-block')).toContainText('Ocupado · indisponível')
  await expect(r7.locator('[data-court="tucano"] .ag-card')).toHaveClass(/cs-cat-B/)
  // 9h: em andamento
  await expect(sab.locator('.ag-live')).toHaveCount(2)
  await expect(sab.locator('.ag-row').nth(1).locator('[data-court="beija"] .ag-now')).toHaveText('em andamento')
  await expect(sec).not.toContainText('livre')
  await expect(sec.locator('.cs-past .ag-day')).toHaveCount(4)
  await expect(sec.locator('.cs-past .ag-day').first()).toBeHidden()
  // simulação na chave não muda a agenda
  await match(page, 'B1').locator('.slot').nth(0).click()
  const tbd = sab.locator('.ag-row').nth(2).locator('[data-court="tucano"] .ag-tbd')
  await expect(tbd).toContainText('B1')
  await expect(tbd.locator(isMobile ? '.ag-short' : '.ag-long')).toBeVisible()
  await expect(tbd.locator(isMobile ? '.ag-long' : '.ag-short')).toBeHidden()
})
