import { expect, test } from '@playwright/test'
import { ReceiverPage } from './pages/receiver.page'
import { TvPage } from './pages/tv.page'

test('la descarga para el proyector se abre aunque la app ya esté guardada en el navegador', async ({ page }) => {
  const tv = new TvPage(page)
  await tv.visitAppFirst()
  await tv.goto()
  await expect(tv.download).toBeFocused()
  await expect(tv.download).toHaveAttribute('href', 'ambient.apk')
  await tv.useHere.click()
  await expect(new ReceiverPage(page).root).toBeVisible()
})
