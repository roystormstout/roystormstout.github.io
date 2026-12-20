import { expect, test, type Page } from '@playwright/test'

// Use the same software rasterizer on developer machines and CI.
test.use({ launchOptions: { args: ['--disable-webgl'] } })

async function show(page: Page, id: string) {
  const project = page.locator(`#${id}`)
  await project.scrollIntoViewIfNeeded()
  await expect(project.locator('canvas').first()).toBeVisible()
  return project
}

test('the header controls hero and project motion together', async ({ page }) => {
  await page.goto('/')
  const header = page.getByRole('banner')
  const play = header.getByRole('button', { name: 'Play all animations' })
  const hero = page.getByRole('button', { name: 'Tap to nod / Drag to turn' })
  await expect(play).toBeVisible()
  await expect(page.locator('.cable')).toHaveCount(0)
  await expect(hero).toHaveCount(0)
  await play.press('Enter')
  await expect(page.locator('.cable-jacks > g')).toHaveCount(7)
  await expect(hero).toBeVisible()
  const paper = await show(page, 'paper')
  await expect(paper.locator('.mesh-stage')).toHaveAttribute('data-entered', '')
  await header.getByRole('button', { name: 'Pause all animations' }).click()
  await expect(page.locator('.cable')).toHaveCount(0)
  await expect(hero).toHaveCount(0)
  await show(page, 'paper')
  await expect(paper.locator('.mesh-stage')).not.toHaveAttribute('data-entered', '')
  await paper.getByRole('slider').press('End')
  await expect(paper.locator('.film-caption')).toContainText('hills')
})

test('the lead rewinds, reroutes through filtered projects and plugs into the deck', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const ports = page.locator('.cable-jacks > g')
  const connected = page.locator('.cable-jacks > [data-connected]')
  const plug = page.locator('.cable-plug')
  const input = page.locator('.deck-input')
  const grooves = page.locator('.deck-grooves').first()
  const meter = page.locator('.deck-meters span').first()
  await expect(ports).toHaveCount(7)
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(ports).toHaveCount(2)
  await page.locator('#killstreak summary').click()
  await page.locator('footer').scrollIntoViewIfNeeded()
  await expect(connected).toHaveCount(2)
  await expect(input).toHaveAttribute('data-connected', '')
  await expect(grooves).toHaveCSS('animation-play-state', 'running')
  await expect(meter).toHaveCSS('animation-play-state', 'running')
  const tip = await plug.boundingBox()
  const jack = await input.boundingBox()
  if (!tip || !jack) throw new Error('Missing cable or deck input')
  expect(Math.abs(tip.x + tip.width / 2 - jack.x - jack.width / 2)).toBeLessThan(2)
  expect(Math.abs(tip.y + tip.height - jack.y - jack.height / 2)).toBeLessThan(2)
  await page.getByRole('link', { name: 'Back to top' }).click()
  await expect(connected).toHaveCount(0)
  await expect(input).not.toHaveAttribute('data-connected', '')
  await expect(grooves).toHaveCSS('animation-play-state', 'paused')
  await expect(meter).toHaveCSS('animation-play-state', 'paused')
  await page.setViewportSize({ width: 360, height: 800 })
  await page.locator('#happyEnding .mesh-stage').evaluate(el => el.scrollIntoView({ block: 'center' }))
  await expect(ports.last()).toHaveAttribute('data-docked', '')
  await expect(page.locator('html')).toHaveJSProperty('scrollWidth', 360)
})

test('a lineup that fits onscreen connects without scrolling and rewinds after resize', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1024, height: 2400 })
  await page.goto('/?filter=play')
  const input = page.locator('.deck-input')
  const connected = page.locator('.cable-jacks > [data-connected]')
  await expect(connected).toHaveCount(2)
  await expect(input).toHaveAttribute('data-connected', '')
  const tip = await page.locator('.cable-plug').boundingBox()
  const jack = await input.boundingBox()
  if (!tip || !jack) throw new Error('Missing cable or deck input')
  expect(Math.abs(tip.y + tip.height - jack.y - jack.height / 2)).toBeLessThan(2)
  await page.setViewportSize({ width: 1024, height: 720 })
  await expect(connected).toHaveCount(0)
  await expect(input).not.toHaveAttribute('data-connected', '')
})

test('filtering retains open roles, billing units and the train position', async ({ page }) => {
  await page.goto('/')
  const bill = await show(page, 'azure')
  await bill.getByRole('button', { name: '+1 unit of usage' }).click()
  const paper = await show(page, 'paper')
  await paper.getByRole('slider').press('End')
  await paper.locator('summary').press('Enter')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByRole('article')).toHaveCount(2)
  await expect(paper).toBeHidden()
  await page.getByRole('button', { name: 'Research', exact: true }).click()
  await expect(page.getByRole('article')).toHaveCount(3)
  await show(page, 'paper')
  await expect(paper.locator('details')).toHaveJSProperty('open', true)
  await expect(paper.getByRole('slider')).toHaveAttribute('aria-valuenow', '100')
  await expect(paper.locator('.film-caption')).toContainText('hills')
  await page.getByRole('button', { name: 'All', exact: true }).click()
  await expect(bill.getByRole('status')).toContainText('$1.00')
})

test('direct links land on the requested project even with a conflicting filter', async ({ page }) => {
  await page.goto('/?filter=work#paper')
  await expect(page.locator('#paper')).toBeInViewport()
  await expect(page.getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page).toHaveURL('/#paper')
  await page.goto('/?filter=research#mahjong')
  await expect(page.locator('#mahjong')).toBeInViewport()
  await expect(page.getByRole('article')).toHaveCount(3)
})

test('both lineup links reveal the filters and navigation restores the category', async ({ page }) => {
  await page.goto('/')
  const filters = page.getByRole('group', { name: 'Filter projects' })
  await page.getByRole('link', { name: 'Projects', exact: true }).click()
  await expect(filters).toBeInViewport()
  await page.getByRole('link', { name: /Project lineup/i }).click()
  await expect(filters).toBeInViewport()
  await filters.getByText('Research').click()
  await page.reload()
  await expect(page.getByRole('article')).toHaveCount(3)
  await expect(filters.getByText('Research')).toHaveAttribute('aria-pressed', 'true')
  await filters.getByText('Work').click()
  await expect(page.getByRole('article')).toHaveCount(2)
  await page.goBack()
  await expect(filters.getByText('Research')).toHaveAttribute('aria-pressed', 'true')
  await page.goForward()
  await expect(filters.getByText('Work')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/glfeng/')
})

test('the door supports partial positions without dragging and reverses mid-swing', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const project = await show(page, 'happyEnding')
  const door = project.getByRole('button', { name: /door/i })
  const angle = project.getByRole('slider')
  await door.dragTo(door, { sourcePosition: { x: 60, y: 90 }, targetPosition: { x: 150, y: 90 } })
  const partial = Number(await angle.inputValue())
  expect(partial).toBeGreaterThan(10)
  expect(partial).toBeLessThan(100)
  await angle.click()
  expect(Math.abs(Number(await angle.inputValue()) - 50)).toBeLessThan(2)
  await door.click()
  await expect(angle).toHaveAttribute('aria-valuetext', 'Closed')
  await door.click()
  await expect(angle).toHaveAttribute('aria-valuetext', 'Open')
  await door.press('Enter')
  await expect(angle).toHaveAttribute('aria-valuetext', 'Closed')
  await angle.press('ArrowLeft')
  await expect(angle).toHaveValue('99')
})

test('tabbing through tall cards reaches each illustration without losing focus during loading', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/')
  await page.addStyleTag({ content: 'html { font-size: 200%; }' })
  await page.getByRole('button', { name: 'Play', exact: true }).focus()
  for (const project of await page.getByRole('article').all()) {
    await expect(project.locator('.rv-print-art')).toHaveJSProperty('inert', false)
    await page.keyboard.press('Tab')
    await expect(project.locator('canvas').first()).toBeVisible()
    await expect(project.locator('.rv-print-art :focus')).toHaveCount(1)
    await project.locator('summary').focus()
  }
})

test('a delayed renderer shows a still without activating invisible controls', async ({ page }) => {
  let release!: () => void
  const pending = new Promise<void>(resolve => { release = resolve })
  await page.route('**/assets/printRenderer-*.js', async route => {
    await pending
    await route.continue()
  })
  await page.goto('/')
  const xbox = page.locator('#xbox')
  const next = xbox.getByRole('button', { name: 'Show next game cover' })
  await xbox.scrollIntoViewIfNeeded()
  try {
    await expect(xbox.locator('img')).toHaveJSProperty('naturalWidth', 720)
    await next.focus()
    await expect(next).not.toBeFocused()
  } finally {
    release()
  }
  await expect(next.locator('canvas')).toBeVisible()
  await expect(xbox.locator('img')).toHaveCount(0)
  await next.focus()
  await expect(next).toBeFocused()
  const summary = xbox.locator('summary')
  const top = await summary.evaluate(element => element.getBoundingClientRect().top)
  await summary.click()
  expect(await summary.evaluate(element => element.getBoundingClientRect().top)).toBeCloseTo(top, 0)
})

test('missing renderer falls back to artwork, not empty controls', async ({ page }) => {
  await page.route('**/assets/printRenderer-*.js', route => route.abort())
  await page.goto('/')
  for (const project of await page.getByRole('article').all()) {
    await project.scrollIntoViewIfNeeded()
    const poster = project.locator('img.rv-print-art')
    await expect(poster).toBeVisible()
    await expect(poster).toHaveJSProperty('naturalWidth', 720)
    await expect(project.locator('[role="slider"],.mesh-action,.tile-run')).toHaveCount(0)
  }
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.locator('#killstreak img')).toHaveAttribute('src', '/prints/killstreak.webp')
  await page.locator('#killstreak summary').click()
  await expect(page.locator('#killstreak details ul')).toBeVisible()
})

test.describe('phone rendering', () => {
  test.use({
    viewport: { width: 360, height: 800 },
    hasTouch: true,
  })

  test('one controller button cycles the covers and wraps to the first', async ({ page }) => {
    await page.goto('/')
    const pad = await show(page, 'xbox')
    const button = pad.getByRole('button', { name: 'Show next game cover' })
    const frame = () => pad.locator('canvas').evaluate(canvas => canvas.toDataURL())
    const first = await frame()
    await button.tap()
    await expect(button).toHaveAccessibleDescription('Ringed planet')
    await expect.poll(async () => (await frame()) !== first).toBe(true)
    const second = await frame()
    await button.press('Enter')
    await expect(button).toHaveAccessibleDescription('Mountain peaks')
    await expect.poll(async () => ![first, second].includes(await frame())).toBe(true)
    await button.tap()
    await expect.poll(async () => (await frame()) === first).toBe(true)
  })

  test('the cart toggles only the highlighted game and remembers it while browsing', async ({ page }) => {
    await page.goto('/')
    const pad = await show(page, 'xbox')
    const next = pad.getByRole('button', { name: 'Show next game cover' })
    const cart = pad.getByRole('button', { name: 'A: Sunset highway in cart' })
    const image = () => pad.locator('canvas').evaluate(canvas => {
      const ctx = canvas.getContext('2d')
      const half = canvas.height / 2
      return {
        shelf: ctx.getImageData(0, 0, canvas.width, half).data.join(),
        pad: ctx.getImageData(0, half, canvas.width, half).data.join(),
      }
    })
    const before = await image()
    await cart.tap()
    await expect(cart).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(async () => (await image()).shelf !== before.shelf).toBe(true)
    expect((await image()).pad === before.pad).toBe(true)
    await next.tap()
    await expect(pad.getByRole('button', { name: 'A: Ringed planet in cart' })).toHaveAttribute('aria-pressed', 'false')
    await next.tap()
    await next.tap()
    await expect(cart).toHaveAttribute('aria-pressed', 'true')
    await cart.press('Space')
    await expect(cart).toHaveAttribute('aria-pressed', 'false')
    await expect.poll(async () => (await image()).shelf === before.shelf).toBe(true)
    await expect(next).toHaveAccessibleDescription('Sunset highway')
  })

  test('each arena rival moves the player and preserves the selected target on return', async ({ page }) => {
    await page.goto('/')
    const arena = await show(page, 'killstreak')
    const frame = () => arena.locator('canvas').evaluate(canvas => canvas.toDataURL())
    let previous = await frame()
    for (const side of ['left', 'back', 'right']) {
      const target = arena.getByRole('button', { name: `Dash at the ${side} rival` })
      if (side === 'back') await target.press('Enter')
      else await target.tap()
      await expect(target).toHaveAttribute('aria-pressed', 'true')
      await expect.poll(async () => (await frame()) !== previous).toBe(true)
      previous = await frame()
    }
    await show(page, 'xbox')
    await show(page, 'killstreak')
    await expect.poll(async () => (await frame()) === previous).toBe(true)
  })

  test('swiping over the controller continues assembly without changing the cover', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    const button = page.getByRole('button', { name: 'Show next game cover' })
    const start = await button.evaluate(async el => {
      await el.ownerDocument.fonts.ready
      const root = el.ownerDocument.documentElement
      root.scrollBy({ top: el.getBoundingClientRect().bottom - root.clientHeight + 24, behavior: 'instant' })
      return root.scrollTop
    })
    const canvas = button.locator('canvas')
    // Sample the top edge of the cover, not the moving car.
    const pose = () => canvas.evaluate(el => {
      const region = el.getContext('2d').getImageData(el.width * .4, 0, el.width * .2, el.height * .13)
      return region.data.join()
    })
    await expect(canvas).toBeVisible()
    const initial = await pose()
    const touch = await page.context().newCDPSession(page)
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 180, y: 680 }] })
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 190, y: 565 }] })
    await expect.poll(() => button.evaluate(el => el.ownerDocument.documentElement.scrollTop)).toBeGreaterThan(start)
    await expect.poll(async () => (await pose()) !== initial).toBe(true)
    // End the pan without a momentum fling before returning to the same scroll position.
    await touch.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
    await expect(button).toHaveAccessibleDescription('Sunset highway')
    await button.evaluate((el, top) => el.ownerDocument.documentElement.scrollTo({ top, behavior: 'instant' }), start)
    await expect.poll(async () => (await pose()) === initial).toBe(true)
  })

  test('the film buffer follows layout changes and preserves its pose', async ({ page }) => {
    await page.goto('/')
    const paper = await show(page, 'paper')
    const canvas = paper.locator('canvas')
    await expect(canvas).toHaveAttribute('width', '288')
    await expect(canvas).toHaveAttribute('height', '184')
    await paper.getByRole('slider').press('Home')
    await page.setViewportSize({ width: 420, height: 800 })
    await show(page, 'paper')
    await expect(canvas).toHaveAttribute('width', '320')
    await expect(paper.getByRole('slider')).toHaveAttribute('aria-valuenow', '0')
    await expect(paper.locator('.film-caption')).toContainText('approaches')
    await expect(page.locator('html')).toHaveJSProperty('scrollWidth', 420)
  })

  test('the scanner releases the cutaway when hidden and the tiles snap into place', async ({ page }) => {
    await page.goto('/')
    // Keep the grain overlay out of the software-rendered reference images.
    await page.addStyleTag({ content: '.rave::after { display: none; }' })
    const rover = await show(page, 'ironman')
    await expect(rover.locator('canvas')).toHaveCount(1)
    await rover.getByRole('slider').tap()
    await expect(rover.locator('canvas')).toHaveCount(2)
    await expect(rover.locator('canvas').last()).toBeVisible()
    const mahjong = await show(page, 'mahjong')
    await expect(rover.locator('canvas')).toHaveCount(0)
    const tiles = mahjong.getByRole('button', { name: /four-dot/ })
    await expect(tiles).toHaveScreenshot('tiles-apart.png', { maxDiffPixelRatio: .01 })
    await tiles.tap()
    await expect(tiles).toHaveAttribute('aria-pressed', 'true')
    await expect(tiles).toHaveScreenshot('tiles-joined.png', { maxDiffPixelRatio: .01 })
    await tiles.tap()
    await expect(tiles).toHaveScreenshot('tiles-apart.png', { maxDiffPixelRatio: .01 })
  })
})
