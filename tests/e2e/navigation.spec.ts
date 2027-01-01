import {expect, test} from '@playwright/test'

const sections = ['about', 'experience', 'skills', 'contact']

for (const width of [320, 375, 390, 414, 768, 1280]) {
  test.describe(`navigation at ${width}px`, () => {
    test.use({viewport: {width, height: 812}})

    test.beforeEach(async ({page}) => {
      await page.goto('/')
    })

    test('every link is fully visible without sideways scrolling', async ({page}) => {
      const links = page.getByRole('navigation').getByRole('link')
      await expect(links).toHaveCount(5)

      for (const link of await links.all()) {
        await expect(link).toBeInViewport({ratio: 1})
      }

      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    })

    test('links do not overlap or touch', async ({page}) => {
      const boxes = await page
        .getByRole('navigation')
        .getByRole('link')
        .evaluateAll(links => links.map(link => link.getBoundingClientRect().toJSON() as DOMRect))

      for (const [index, a] of boxes.entries()) {
        for (const b of boxes.slice(index + 1)) {
          const separated = a.right < b.left || b.right < a.left || a.bottom < b.top || b.bottom < a.top
          expect(separated).toBe(true)
        }
      }
    })

    test('clicking a link reaches its section with the heading below the bar', async ({page}) => {
      const navigation = page.getByRole('navigation')

      for (const id of sections) {
        await navigation.locator(`.nav-links a[href="#${id}"]`).click()
        await expect(page).toHaveURL(new RegExp(`#${id}$`))
        await expect
          .poll(async () => {
            const nav = await navigation.boundingBox()
            const heading = await page.locator(`#${id} h2`).first().boundingBox()
            return nav !== null && heading !== null && heading.y >= nav.y + nav.height && heading.y < 812
          })
          .toBe(true)
      }
    })

    test('every link can be reached with the keyboard', async ({page}) => {
      for (const link of await page.getByRole('navigation').getByRole('link').all()) {
        await page.keyboard.press('Tab')
        await expect(link).toBeFocused()
        await expect(link).toBeInViewport({ratio: 1})
      }
    })
  })
}
