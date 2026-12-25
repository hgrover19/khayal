import { expect, test, type Page } from '@playwright/test'

const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('khayal:v1') ?? '{}'))
const card = (page: Page, id: string) => page.locator(`[data-open="${id}"]`)

async function addWater(page: Page) {
  await card(page, 'water').click()
  await page.getByRole('button', { name: 'One more glass' }).click()
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

async function begin(page: Page) {
  await page.goto('/')
  // Straight to the app. The welcome has its own tests at the end.
  await page.evaluate(() => {
    localStorage.setItem('khayal:v1', JSON.stringify({ profile: { at: 1, value: { name: 'Asha' } } }))
    localStorage.setItem('khayal:welcomed', '1')
  })
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Asha')
}

test('logging food by tap or click, removing it, and keeping it after a reload', async ({ page, hasTouch }) => {
  await begin(page)
  const press = (name: RegExp | string) => {
    const button = page.getByRole('button', { name })
    return hasTouch ? button.tap() : button.click()
  }
  await press(/^Protein/)
  const dialog = page.getByRole('dialog', { name: 'Protein' })
  await expect(dialog).toBeVisible()
  const tile = page.getByRole('listitem').filter({ has: page.getByRole('button', { name: /^Add Dal/ }) })
  // Layout height, which the opening animation doesn't affect.
  const tileHeight = () => tile.evaluate((el: HTMLElement) => el.offsetHeight)
  const height = await tileHeight()
  await expect(page.getByRole('group', { name: 'Dal' })).toHaveCount(0)
  await press(/^Add Dal/)
  await expect(page.getByRole('group', { name: 'Dal' })).toHaveText('1')
  expect(await tileHeight()).toBe(height)
  await press('One more Dal')
  await press(/^Add Egg/)
  await expect(dialog).toContainText('1 more portion to go')
  await press('One less Dal')
  await expect(dialog).toContainText('2 more portions to go')
  await press('Done')
  await expect(dialog).toBeHidden()
  await page.reload()
  await expect(card(page, 'protein')).toHaveAccessibleName('Protein, 2 of 4 portions')
})

test('water follows the finger, rounds on release, and restores on interruption', async ({ page }) => {
  await begin(page)
  await addWater(page)
  await card(page, 'water').click()
  const glass = page.getByRole('slider', { name: 'Glasses of water' })
  await page.waitForTimeout(600)
  const box = (await glass.boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + box.height * 0.8
  const glassHeight = (box.height * 126) / 150 / 8

  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y - glassHeight * 3.2, { steps: 8 })
  await expect(glass).toHaveAttribute('aria-valuenow', '4')
  await page.mouse.up()
  await expect(page.getByRole('status')).toHaveText('4 of 8 glasses')

  await page.mouse.down()
  await page.mouse.move(x, y, { steps: 6 })
  await expect(glass).not.toHaveAttribute('aria-valuenow', '4')
  await glass.dispatchEvent('pointercancel')
  await expect(glass).toHaveAttribute('aria-valuenow', '4')
  await page.mouse.up()
  await expect(glass).toHaveAttribute('aria-valuenow', '4')
})

test('the whole check-in works from the keyboard, and focus returns to the card', async ({ page }) => {
  await begin(page)
  await card(page, 'water').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Close' })).toBeFocused()
  await page.keyboard.press('Tab')
  const glass = page.getByRole('slider')
  await expect(glass).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowDown')
  await expect(glass).toHaveAttribute('aria-valuenow', '1')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(card(page, 'water')).toBeFocused()

  await card(page, 'sleep').focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  const clock = page.getByRole('slider', { name: 'Hours of sleep' })
  await expect(clock).toHaveAttribute('aria-valuetext', '7 hours')
  await page.keyboard.press('ArrowUp')
  await page.getByRole('button', { name: 'Save 7½ hours' }).press('Enter')
  await expect(card(page, 'sleep')).toHaveAccessibleName('Sleep, 7½ hours')
})

test('the clock drags around, stops at both ends, and saves the time', async ({ page }) => {
  await begin(page)
  await card(page, 'move').click()
  await expect(page.getByRole('slider')).toHaveCount(0)
  await page.getByRole('button', { name: 'Stretch' }).click()
  const clock = page.getByRole('slider', { name: 'Minutes of Stretch' })
  await expect(clock).toHaveAttribute('aria-valuenow', '10')
  await page.waitForTimeout(500)
  const box = (await clock.boundingBox())!
  const at = (minutes: number) => {
    const a = (minutes / 120) * Math.PI * 2
    const r = (box.width * 94) / 240
    return [box.x + box.width / 2 + Math.sin(a) * r, box.y + box.height / 2 - Math.cos(a) * r] as const
  }
  const dragTo = async (from: number, to: number) => {
    for (let i = 1; i <= 20; i++) await page.mouse.move(...at(from + ((to - from) * i) / 20))
  }
  await page.mouse.move(...at(10))
  await page.mouse.down()
  await dragTo(10, 71)
  await expect(clock).toHaveAttribute('aria-valuenow', '70')
  // Going past the top holds at two hours instead of jumping back to nothing.
  await dragTo(71, 136)
  await expect(clock).toHaveAttribute('aria-valuenow', '120')
  await dragTo(136, 25)
  await page.mouse.up()
  await expect(clock).toHaveAttribute('aria-valuenow', '25')
  // An interrupted drag puts the old time back.
  await page.mouse.down()
  await dragTo(25, 45)
  await clock.dispatchEvent('pointercancel')
  await page.mouse.up()
  await expect(clock).toHaveAttribute('aria-valuenow', '25')

  await page.getByRole('button', { name: '5 minutes less' }).click()
  await page.getByRole('button', { name: 'Add 20 minutes' }).click()
  await expect(page.getByText('Stretch, 20 min')).toBeVisible()
  await expect(clock).toHaveCount(0)
})

test('looking at sleep without saving logs nothing', async ({ page }) => {
  await begin(page)
  await card(page, 'sleep').click()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(card(page, 'sleep')).toHaveAccessibleName('Sleep, How was last night?')
})

test('her own food gets a picture, counts, and can be removed without losing the day', async ({ page }) => {
  await begin(page)
  await card(page, 'protein').click()
  await page.getByRole('button', { name: 'Add your own food' }).click()
  const save = page.getByRole('button', { name: 'Add food' })
  await expect(save).toBeDisabled()
  await page.getByLabel('Food', { exact: true }).fill('Mystery ladoo')
  await expect(page.getByRole('button', { name: 'Yellow bowl' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByLabel('Food', { exact: true }).fill('Moong sprouts')
  await expect(page.getByRole('button', { name: 'Green bowl' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByLabel('How much is one portion?').press('Enter')
  const tile = page.getByRole('group', { name: 'Moong sprouts' })
  await expect(tile).toContainText('1')
  await expect(page.getByRole('dialog')).toContainText('3 more portions to go')

  await page.getByRole('button', { name: 'Add your own food' }).click()
  await page.getByRole('button', { name: 'Remove Moong sprouts' }).click()
  // Back goes one step, to the foods, and the day she ate it is unchanged.
  await page.goBack()
  await expect(tile).toContainText('1')
  await page.getByRole('button', { name: 'One less Moong sprouts' }).click()
  await expect(tile).toHaveCount(0)
  await page.goBack()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(card(page, 'protein')).toHaveAccessibleName('Protein, 0 of 4 portions')
})

test('going back closes the card, even straight after opening it', async ({ page }) => {
  await begin(page)
  await card(page, 'protein').click()
  await page.goBack()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  for (let i = 0; i < 3; i++) {
    await card(page, 'move').click()
    await page.keyboard.press('Escape')
  }
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(card(page, 'move')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Asha')
})

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })
  test('cards open in place without growing, and the water does not wave', async ({ page }) => {
    await begin(page)
    await card(page, 'water').click()
    const dialog = page.getByRole('dialog')
    await dialog.waitFor()
    const boxes = await dialog.evaluate(async (el) => {
      const seen: string[] = []
      for (let i = 0; i < 12; i++) {
        const r = el.getBoundingClientRect()
        seen.push([r.x, r.y, r.width, r.height].map(Math.round).join())
        await new Promise(requestAnimationFrame)
      }
      return [...new Set(seen)]
    })
    expect(boxes).toHaveLength(1)
    expect(await dialog.locator('.wave').evaluate((el) => getComputedStyle(el).animationName)).toBe('none')
    await dialog.getByRole('slider').press('ArrowUp')
    await expect(dialog.getByRole('slider')).toHaveAttribute('aria-valuenow', '1')
  })
})

test('a guided session is saved to today, and can be undone', async ({ page }) => {
  await begin(page)
  await page.getByRole('button', { name: 'Move', exact: true }).click()
  await card(page, 'mat').click()
  await page.getByRole('button', { name: 'Guide me' }).click()
  // Nothing is locked, whatever she has done before.
  for (const name of [/^Waking up/, /^Finding your centre/, /^Feeling strong/]) await expect(page.getByRole('button', { name })).toBeEnabled()
  await page.getByRole('button', { name: /^Waking up/ }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('heading', { name: 'Pelvic tilts' })).toBeVisible()
  await page.getByRole('button', { name: 'I’ve finished' }).click()
  await expect(page.getByText('This makes 1 of 3 sessions this week.')).toBeVisible()
  await page.getByRole('button', { name: 'Log 5 minutes' }).click()
  // Logging takes her home, where the movement ring counts it.
  await expect(page.getByRole('img', { name: /Movement, 1 of 3 this week/ })).toBeVisible()
  await page.getByRole('button', { name: 'Move', exact: true }).click()
  await expect(card(page, 'mat')).toHaveAccessibleName('Mat Pilates, 5 minutes today')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByText('0 of 3 sessions this week.')).toBeVisible()
})

test('a treadmill walk of any length is logged from the Move page', async ({ page }) => {
  await begin(page)
  await page.getByRole('button', { name: 'Move', exact: true }).click()
  // Nothing asks for a time until she has picked what she did.
  await expect(page.getByRole('slider')).toHaveCount(0)
  await card(page, 'walk').click()
  const clock = page.getByRole('slider', { name: 'Minutes of Treadmill walk' })
  await page.waitForTimeout(500)
  const box = (await clock.boundingBox())!
  // Straight to the left side of the clock, which is 90 minutes.
  await page.mouse.click(box.x + box.width / 2 - (box.width * 94) / 240, box.y + box.height / 2)
  await page.getByRole('button', { name: 'Add 90 minutes' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(card(page, 'walk')).toHaveAccessibleName('Treadmill walk, 90 minutes today')
  await expect(card(page, 'walk')).toBeFocused()
  await expect(page.getByText('1 of 3 sessions this week.')).toBeVisible()
  // The clock starts there next time.
  await page.reload()
  await page.getByRole('button', { name: 'Move', exact: true }).click()
  await card(page, 'walk').click()
  await expect(clock).toHaveAttribute('aria-valuenow', '90')
})

test('the plate fills the same day as the Protein card, and yesterday’s meal can be repeated', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-22T13:00:00-05:00'))
  await begin(page)
  // Yesterday, with a lunch.
  await page.evaluate(() => {
    const all = JSON.parse(localStorage.getItem('khayal:v1')!)
    const foods = { rajma: 1, yogurt: 1 }
    all['day:2026-12-21'] = { at: 1, value: { foods, water: 0, sleep: null, sessions: [], meals: { lunch: foods } } }
    localStorage.setItem('khayal:v1', JSON.stringify(all))
  })
  await page.reload()
  await page.getByRole('button', { name: 'Eat', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'What’s cooking?' })).toBeVisible()

  const plate = page.getByRole('list', { name: 'On the plate' })
  const total = page.getByText(/portions today$/)
  await expect(page.getByRole('button', { name: 'Lunch', exact: true })).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: 'Same as yesterday: Rajma, Yogurt' }).click()
  await expect(plate.getByRole('listitem')).toHaveCount(2)
  await expect(total).toHaveText('2 of 4 portions today')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(plate.getByRole('listitem')).toHaveCount(0)

  // Roti goes on the plate without counting as protein.
  await page.getByRole('button', { name: 'Breakfast' }).click()
  await page.getByRole('button', { name: /^Add Egg/ }).click()
  await page.getByRole('button', { name: /^Add Roti/ }).click()
  await page.getByRole('button', { name: 'One more Roti' }).click()
  await expect(page.getByRole('group', { name: 'Roti' })).toHaveText('2')
  await expect(total).toHaveText('1 of 4 portions today')
  // The bar follows her down to the last shelf.
  await page.getByRole('button', { name: 'Add new' }).scrollIntoViewIfNeeded()
  await expect(page.getByRole('group', { name: 'Roti' })).toBeInViewport()
  // Touching a food on the plate picks it, without adding more.
  await plate.getByRole('button', { name: 'Egg, 1' }).click()
  await page.getByRole('button', { name: 'One less Egg' }).click()
  await expect(plate.getByRole('listitem')).toHaveCount(1)
  await expect(page.locator('[data-food="egg"]')).toBeFocused()
  await page.locator('[data-food="egg"]').click()

  // The Protein card covers the whole day. What she adds there lands on the current meal's plate.
  await page.getByRole('button', { name: 'Today', exact: true }).click()
  await card(page, 'protein').click()
  await expect(page.getByRole('button', { name: /^Add Roti/ })).toHaveCount(0)
  await page.getByRole('button', { name: /^Add Dal/ }).click()
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(card(page, 'protein')).toHaveAccessibleName('Protein, 2 of 4 portions')
  await page.getByRole('button', { name: 'Eat', exact: true }).click()
  await expect(plate.getByRole('button')).toHaveAccessibleName('Dal, 1')
})

test('a plate can be saved, added again in one tap, and removed', async ({ page }) => {
  await begin(page)
  await page.getByRole('button', { name: 'Eat', exact: true }).click()
  const save = page.getByRole('button', { name: 'Save this meal' })
  const plate = page.getByRole('list', { name: 'On the plate' }).getByRole('button')
  await expect(save).toHaveCount(0)
  await page.getByRole('button', { name: 'Lunch', exact: true }).click()
  await page.locator('[data-food="dal"]').click()
  await page.locator('[data-food="roti"]').click()
  await page.locator('[data-food="roti"]').click()
  await save.click()
  await page.getByRole('button', { name: 'Save meal', exact: true }).click()
  await expect(save).toHaveAttribute('aria-pressed', 'true')

  await page.reload()
  await page.getByRole('button', { name: 'Eat', exact: true }).click()
  await page.getByRole('button', { name: 'Dinner', exact: true }).click()
  await expect(plate).toHaveCount(0)
  await page.getByRole('button', { name: 'Add saved meal: Dal, 2 Roti' }).click()
  await expect(plate).toHaveCount(2)
  await expect(page.getByText('2 of 4 portions today')).toBeVisible()
  // Changing the plate makes it a different meal.
  await page.locator('[data-food="rice"]').click()
  await expect(save).toHaveAttribute('aria-pressed', 'false')

  await page.getByRole('button', { name: 'Edit saved meals' }).click()
  await page.getByRole('button', { name: 'Remove saved meal: Dal, 2 Roti' }).click()
  await expect(page.getByRole('heading', { name: 'Saved meals' })).toHaveCount(0)
  await expect(plate).toHaveCount(3)
  await expect(page.locator('span[aria-hidden]', { hasText: 'Meal removed' })).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('button', { name: 'Add saved meal: Dal, 2 Roti' })).toBeVisible()
})

test('the plate can be cleared, and brought back', async ({ page }) => {
  await begin(page)
  await page.getByRole('button', { name: 'Eat', exact: true }).click()
  const plate = page.getByRole('list', { name: 'On the plate' }).getByRole('button')
  // Another meal's food stays where it is.
  await page.getByRole('button', { name: 'Breakfast', exact: true }).click()
  await page.locator('[data-food="egg"]').click()
  await page.getByRole('button', { name: 'Lunch', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Clear the plate' })).toHaveCount(0)
  await page.locator('[data-food="dal"]').click()
  await page.locator('[data-food="dal"]').click()
  await page.locator('[data-food="roti"]').click()
  await expect(page.getByText('3 of 4 portions today')).toBeVisible()
  await page.getByRole('button', { name: 'Clear the plate' }).click()
  await expect(plate).toHaveCount(0)
  await expect(page.getByText('1 of 4 portions today')).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(plate).toHaveCount(2)
  await expect(page.getByText('3 of 4 portions today')).toBeVisible()
})

test('a saved meal can have a name', async ({ page }) => {
  await begin(page)
  await page.getByRole('button', { name: 'Eat', exact: true }).click()
  await page.locator('[data-food="dal"]').click()
  await page.getByRole('button', { name: 'Save this meal' }).click()
  await page.getByLabel('Name (optional)').fill('Sunday lunch')
  await page.getByLabel('Name (optional)').press('Enter')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Add saved meal: Sunday lunch, Dal' })).toContainText('Sunday lunch')
})

test('the Pilates machine has levels, and waits while she sets it up', async ({ page }) => {
  await begin(page)
  await page.getByRole('button', { name: 'Move', exact: true }).click()
  await card(page, 'machine').click()
  await page.getByRole('button', { name: 'Guide me' }).click()
  await expect(page.getByRole('button', { name: 'Gentle' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Advanced' }).click()
  await page.getByRole('button', { name: /^Long and strong/ }).click()
  await expect(page.getByText('Set up:')).toBeVisible()
  await page.waitForTimeout(1300)
  await expect(page.getByRole('timer')).toHaveText('1:20')
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(page.getByRole('timer')).not.toHaveText('1:20')
  await page.getByRole('button', { name: 'Next' }).click()
  // Each exercise with its own set-up waits again.
  await expect(page.getByRole('heading', { name: 'The hundred' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
  await page.getByRole('button', { name: 'I’ve finished' }).click()
  await page.getByRole('button', { name: /^Log \d+ minutes/ }).click()
  // It opens on the level she did last.
  await page.getByRole('button', { name: 'Move', exact: true }).click()
  await card(page, 'machine').click()
  await page.getByRole('button', { name: 'Guide me' }).click()
  await expect(page.getByRole('button', { name: 'Advanced' })).toHaveAttribute('aria-pressed', 'true')
})

test('her own food can be added from the Eat page without counting as protein', async ({ page }) => {
  await begin(page)
  await page.getByRole('button', { name: 'Eat', exact: true }).click()
  await page.getByRole('button', { name: 'Add new' }).click()
  await page.getByLabel('Food', { exact: true }).fill('Masala chai')
  await expect(page.getByRole('button', { name: 'Brown glass' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByLabel('Food', { exact: true }).press('Enter')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('list', { name: 'On the plate' }).getByRole('button')).toHaveAccessibleName('Masala chai, 1')
  await expect(page.getByText('0 of 4 portions today')).toBeVisible()
})

test('yesterday can be filled in', async ({ page }) => {
  await begin(page)
  await page.getByRole('list', { name: 'Your past seven days' }).getByRole('button').nth(5).click()
  const today = page.getByRole('button', { name: /^Today, / })
  await expect(today).not.toHaveAttribute('aria-current')
  await addWater(page)
  const days = Object.keys(await stored(page)).filter((k) => k.startsWith('day:'))
  expect(days).toHaveLength(1)
  await today.click()
  await expect(today).toHaveAttribute('aria-current', 'date')
  await expect(card(page, 'water')).toHaveAccessibleName('Water, 0 of 8 glasses')
})

test('goals slide up over a blurred Today and change it straight away', async ({ page }) => {
  await begin(page)
  await page.getByRole('button', { name: 'Goals', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Goals' })
  await expect(dialog).toBeVisible()
  await page.waitForTimeout(700)
  const box = (await dialog.boundingBox())!
  expect(box.y).toBeGreaterThan(11)
  expect(box.height).toBeLessThan(page.viewportSize()!.height - 22)
  await page.getByRole('button', { name: 'One more Water goal' }).click()
  await page.getByRole('button', { name: 'One less Protein goal' }).click()
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Goals', exact: true })).toBeFocused()
  await expect(card(page, 'water')).toHaveAccessibleName('Water, 0 of 9 glasses')
  await expect(card(page, 'protein')).toHaveAccessibleName('Protein, 0 of 3 portions')
})

test('cards open as a pop-up over a blurred Today, and tapping outside closes it', async ({ page }) => {
  await begin(page)
  for (const id of ['protein', 'move', 'water', 'sleep']) {
    await card(page, id).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: /^(Done|Save)/ }).waitFor()
    await page.waitForTimeout(500)
    const box = (await dialog.boundingBox())!
    const view = page.viewportSize()!
    expect(box.x, id).toBeGreaterThan(11)
    expect(box.y, id).toBeGreaterThan(11)
    expect(box.y + box.height, id).toBeLessThan(view.height - 11)
    await page.mouse.click(4, 4)
    await expect(dialog).toHaveCount(0)
  }
})

test('Today fits the screen without scrolling, and the rings follow her goals', async ({ page, isMobile }) => {
  await begin(page)
  const fits = () => page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
  expect(await fits()).toBeLessThanOrEqual(0)
  if (isMobile) {
    // A small iPhone.
    await page.setViewportSize({ width: 375, height: 667 })
    expect(await fits()).toBeLessThanOrEqual(0)
  }
  const rings = page.getByRole('img', { name: /^Goals/ })
  await expect(rings).toHaveAccessibleName(/Water, 0 of 8 glasses/)
  await addWater(page)
  await expect(rings).toHaveAccessibleName(/Water, 1 of 8 glasses/)
  expect((await rings.boundingBox())!.height).toBeGreaterThan(150)
})

test('nothing scrolls sideways on any screen, down to a small phone', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 640 })
  await begin(page)
  for (const name of ['Today', 'Eat', 'Move', 'Progress']) {
    await page.getByRole('button', { name, exact: true }).click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBeLessThanOrEqual(0)
  }
})

test('Progress shows a week or a month, and any day in it', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-25T12:00:00-05:00'))
  await begin(page)
  await page.evaluate(() => {
    const all = JSON.parse(localStorage.getItem('khayal:v1')!)
    const day = (key: string, value: object) => (all[`day:${key}`] = { at: 1, value })
    day('2026-12-24', { foods: { dal: 4 }, water: 8, sleep: 7.5, sessions: [{ id: 'a', kind: 'walk', title: 'Walk', minutes: 20 }] })
    day('2026-12-10', { foods: { dal: 1 }, water: 3, sleep: null, sessions: [] })
    day('2026-11-20', { foods: {}, water: 8, sleep: null, sessions: [] })
    localStorage.setItem('khayal:v1', JSON.stringify(all))
  })
  await page.reload()
  await page.getByRole('button', { name: 'Progress', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Protein, 1 day at goal' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Movement, 20 min 1 session' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Later week' })).toBeDisabled()

  await page.getByRole('button', { name: 'Month', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'December' })).toBeVisible()
  // The days still to come can't be tapped.
  await expect(page.getByRole('button', { name: /^Saturday, December 26/ })).toBeDisabled()
  await page.getByRole('button', { name: 'Thursday, December 24, 4 of 4 goals reached' }).click()
  for (const text of ['4 portions', '20 min', '8 glasses', '7½ hours']) await expect(page.locator('section').getByText(text, { exact: true })).toBeVisible()

  await page.getByRole('button', { name: /^Protein, 1 day at goal/ }).click()
  const chart = page.getByRole('slider', { name: 'Protein by day' })
  await expect(chart).toHaveAttribute('aria-valuetext', 'Thursday, December 24, 4 portions')
  await chart.press('Home')
  await expect(chart).toHaveAttribute('aria-valuetext', 'Tuesday, December 1, nothing logged')
  // The pop-up grows from its card, so measure once it has stopped.
  let width = 0
  await expect.poll(async () => {
    const last = width
    width = (await chart.boundingBox())!.width
    return width === last
  }).toBe(true)
  const box = (await chart.boundingBox())!
  await page.mouse.click(box.x + (box.width * 9.5) / 25, box.y + 80)
  await expect(chart).toHaveAttribute('aria-valuetext', 'Thursday, December 10, 1 portion')
  await page.getByRole('button', { name: 'Close' }).click()

  await page.getByRole('button', { name: 'Earlier month' }).click()
  await expect(page.getByRole('heading', { name: 'November' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Water, 1 day at goal' })).toBeVisible()
  // Nothing was logged before this, so there is nowhere further back to go.
  await expect(page.getByRole('button', { name: 'Earlier month' })).toBeDisabled()
})

test('weight can be kept in pounds', async ({ page }) => {
  await begin(page)
  await page.getByRole('button', { name: 'Progress' }).click()
  await page.getByRole('button', { name: 'Weight, add your weight' }).click()
  await page.getByRole('button', { name: 'lb', exact: true }).click()
  await expect(page.getByLabel('Weight in lb')).toBeVisible()
})

test('a weight can be added for any date, followed over time and removed', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-25T12:00:00-05:00'))
  await begin(page)
  await page.getByRole('button', { name: 'Progress', exact: true }).click()
  await page.getByRole('button', { name: 'Weight, add your weight' }).click()
  const save = page.getByRole('button', { name: 'Save weight' })
  const weight = page.getByLabel('Weight in kg')
  const date = page.getByLabel('Date')
  await expect(date).toHaveValue('2026-12-25')
  await weight.fill('6')
  await expect(save).toBeDisabled()
  await weight.fill('63,5')
  await date.fill('2026-12-26')
  await expect(save).toBeDisabled()
  await date.fill('2026-12-25')
  await save.click()
  await date.fill('2026-12-01')
  await weight.fill('64.2')
  await save.click()

  const chart = page.getByRole('slider', { name: 'Weight over time' })
  await expect(chart).toHaveAttribute('aria-valuetext', 'December 25, 63.5 kg')
  await expect(page.getByText('0.7 kg less than on December 1')).toBeVisible()
  await chart.press('Home')
  await expect(chart).toHaveAttribute('aria-valuetext', 'December 1, 64.2 kg')

  await page.getByRole('button', { name: 'Remove December 25, 63.5 kg' }).click()
  await expect(page.getByRole('button', { name: /^Remove/ })).toHaveCount(1)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('button', { name: /^Remove/ })).toHaveCount(2)
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('button', { name: 'Weight, 63.5 kg' })).toBeVisible()
  // A weight on its own isn't a check-in, so it doesn't grow a flower.
  await page.getByRole('button', { name: 'Month', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Tuesday, December 1, nothing logged' })).toBeVisible()
})

test('the welcome asks one thing at a time and uses every answer', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome')
  await page.getByRole('button', { name: 'Begin' }).click()
  const next = page.getByRole('button', { name: 'Next' })
  const title = (name: string) => expect(page.getByRole('heading', { name })).toBeFocused()

  await title('What should we call you?')
  await expect(next).toBeDisabled()
  await page.getByLabel('Your name').fill('Asha')
  await page.getByLabel('Your name').press('Enter')
  await title('What do you like to eat?')
  await page.getByRole('button', { name: 'Rajma' }).click()
  await next.click()
  await title('How much protein each day?')
  await page.getByRole('button', { name: 'One less portion' }).click()
  await expect(page.getByText('3 portions')).toBeVisible()
  await next.click()
  await title('How much water each day?')
  await next.click()
  // Going back keeps what she chose.
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByText('3 portions')).toBeVisible()
  await next.click()
  await title('How much water each day?')
  await page.getByRole('button', { name: 'One less glass' }).click()
  await expect(page.getByText('7 glasses')).toBeVisible()
  await page.getByRole('button', { name: 'Aim for 8 glasses' }).click()
  await expect(page.getByText('8 glasses', { exact: true })).toBeVisible()
  await next.click()
  await title('How long would you like to sleep?')
  await next.click()
  await title('How do you like to move?')
  await page.getByRole('button', { name: 'Stretch' }).click()
  await next.click()
  await title('How often each week?')
  await page.getByRole('button', { name: 'One less session' }).click()
  await next.click()
  await title('Would you like to track your weight?')
  await page.getByLabel('Your weight today').fill('6')
  await expect(next).toBeDisabled()
  await page.getByLabel('Your weight today').fill('63.5')
  await next.click()
  await title('You’re all set, Asha')
  await page.getByRole('button', { name: 'Open Khayal' }).click()

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Asha')
  await expect(card(page, 'protein')).toHaveAccessibleName('Protein, 0 of 3 portions')
  await expect(card(page, 'move')).toHaveAccessibleName('Movement, 0 of 2 this week')
  await page.getByRole('button', { name: 'Eat', exact: true }).click()
  await expect(page.locator('[data-food]').first()).toHaveAttribute('data-food', 'rajma')
  await page.getByRole('button', { name: 'Move', exact: true }).click()
  await expect(page.locator('[data-open]').first()).toHaveAttribute('data-open', 'stretch')
  await page.getByRole('button', { name: 'Progress', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Weight, 63.5 kg' })).toBeVisible()
  // Only the first time.
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Asha')
})

test('the welcome can be seen again without losing anything', async ({ page }) => {
  await begin(page)
  await addWater(page)
  await page.goto('/?welcome')
  await expect(page.getByRole('heading', { name: 'Welcome Asha' })).toBeVisible()
  await expect(page.getByText('with love from Ravi')).toBeVisible()
  await page.getByRole('button', { name: 'Begin' }).click()
  // Her name is already known, so it goes straight to the food.
  await expect(page.getByRole('heading', { name: 'What do you like to eat?' })).toBeVisible()
  for (let i = 0; i < 6; i++) await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Skip for now' }).click()
  await page.getByRole('button', { name: 'Open Khayal' }).click()
  await expect(card(page, 'water')).toHaveAccessibleName('Water, 1 of 8 glasses')
})

test('the welcome fits every screen, with or without motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')
  const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  await expect(page.getByRole('button', { name: 'Begin' })).toBeVisible()
  await fits()
  await page.getByRole('button', { name: 'Begin' }).click()
  await page.getByLabel('Your name').fill('Asha')
  for (let i = 0; i < 7; i++) {
    await page.getByRole('button', { name: 'Next' }).click()
    await fits()
  }
})
