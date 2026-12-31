import type { Page } from '@playwright/test'

/** Bilah keranjang hanya muncul setelah ada barang. */
export const openCart = (page: Page) => page.locator('.tray').click()
const phone = async (page: Page) => {
  await page.locator('.checkout').waitFor()
  return (await page.locator('.checkout-steps').count()) > 0
}
/** HP memakai tiga langkah, desktop menampilkan semuanya sekaligus. */
export async function toPromo(page: Page) {
  if (await phone(page)) await page.getByRole('button', { name: 'Lanjut ke promo' }).click()
}
export async function toReview(page: Page) {
  if (await phone(page)) await page.getByRole('button', { name: 'Tinjau pesanan', exact: true }).click()
}
export const submitOrder = (page: Page) =>
  page.getByRole('button', { name: /^(Buat pesanan|Ajukan pengalihan) Rp/ }).click()
export async function placeOrder(page: Page) {
  await toPromo(page)
  await toReview(page)
  await submitOrder(page)
}
