import type { Product, State } from './domain.ts'

export const tiers = ['Standar', 'Kepala Cabang', 'Leader', 'Agen Terafiliasi', 'Agen Independen']
/** Nama cabang menurut urutan dibuat. Cabang ada sejak kepala cabang pertamanya dibuat. */
export const branchNames = (s: State) => [
  ...new Set(s.accounts.filter((x) => x.role === 1 && x.branch).map((x) => x.branch)),
]

type Story = NonNullable<Product['story']>
/** Tiga parfum ARASS & Co. Harga, stok, dan HPP diisi pemilik, jadi tidak ada di sini. */
const perfume = (key: Story['key'], category: string, tagline: string, text: string, ...notes: [string, string, string]) => ({
  name: key,
  category,
  unit: 'botol',
  photo: '/aset/landing/s' + key + '.webp',
  limit: 20,
  story: { key, tagline, text, notes: (['Top', 'Heart', 'Base'] as const).map((x, i) => [x, notes[i]!] as [string, string]) },
})
export const perfumes = [
  perfume(
    'MATARA',
    'Floral',
    'A soft floral embrace',
    'Ylang ylang di semprotan pertama, lalu peony, mawar, dan muguet yang lembut. Musk dan sandalwood menutupnya dengan hangat di kulit.',
    'Ylang ylang',
    'Peony, cyclamen, rose, muguet',
    'Musk, sandalwood',
  ),
  perfume(
    'MAJES',
    'Woody',
    'Bold. Warm. Luxurious.',
    'Saffron dan bergamot membuka, oud dan mawar mengambil alih, lalu amber, musk, dan caramel tinggal paling lama. Untuk malam ketika kamu ingin diingat.',
    'Saffron, fir, berries, bergamot, nagarmotha',
    'Oud, white floral, tageta, rose',
    'Amber, musk, mossy, caramel, cedarwood',
  ),
  perfume(
    'SEVRA',
    'Fresh',
    'Fresh. Floral. Refined.',
    'Bergamot dan green tea yang bersih, mawar dan melati yang anggun, lalu musk dan vetiver yang tenang. Ringan dipakai dari pagi sampai malam.',
    'Bergamot, green tea, thyme',
    'Rose, jasmine, clary sage, nutmeg',
    'Musk, vetiver',
  ),
]
