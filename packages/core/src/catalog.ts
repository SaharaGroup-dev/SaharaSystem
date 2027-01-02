import type { Brand, Product, State } from './domain.ts'

export const tiers = ['Standar', 'Kepala Cabang', 'Leader', 'Agen Terafiliasi', 'Agen Independen']
/** Nama cabang menurut urutan dibuat. Cabang ada sejak kepala cabang pertamanya dibuat. */
export const branchNames = (s: State) => [
  ...new Set(s.accounts.filter((x) => x.role === 1 && x.branch).map((x) => x.branch)),
]

type Story = NonNullable<Product['story']>
const perfume = (sku: string, key: Story['key'], category: string, tagline: string, text: string, ...notes: [string, string, string]) => ({
  sku,
  name: key as string,
  brand: 'ARASS & Co' as Brand,
  category,
  unit: 'botol',
  photo: '/aset/landing/s' + key + '.webp',
  limit: 20,
  story: { key, tagline, text, notes: (['Top', 'Heart', 'Base'] as const).map((x, i) => [x, notes[i]!] as [string, string]) },
})
/** Kandungan dan ukuran disalin dari label kemasan. */
const care = (sku: string, key: Story['key'], name: string, unit: string, tagline: string, text: string, content: string, size: string) => ({
  sku,
  name,
  brand: 'XANARA' as Brand,
  category: 'Perawatan kulit',
  unit,
  photo: '/aset/landing/s' + key + '.webp',
  limit: 20,
  story: { key, tagline, text, notes: [['Kandungan', content], ['Ukuran', size]] as [string, string][] },
})
/** Produk kedua brand di web utama. Harga, stok, dan HPP diisi pemilik, jadi tidak ada di sini. */
export const showcase = [
  perfume(
    'ARASS-001',
    'MATARA',
    'Floral',
    'A soft floral embrace',
    'Ylang ylang di semprotan pertama, lalu peony, mawar, dan muguet yang lembut. Musk dan sandalwood menutupnya dengan hangat di kulit.',
    'Ylang ylang',
    'Peony, cyclamen, rose, muguet',
    'Musk, sandalwood',
  ),
  perfume(
    'ARASS-002',
    'MAJES',
    'Woody',
    'Bold. Warm. Luxurious.',
    'Saffron dan bergamot membuka, oud dan mawar mengambil alih, lalu amber, musk, dan caramel tinggal paling lama. Untuk malam ketika kamu ingin diingat.',
    'Saffron, fir, berries, bergamot, nagarmotha',
    'Oud, white floral, tageta, rose',
    'Amber, musk, mossy, caramel, cedarwood',
  ),
  perfume(
    'ARASS-003',
    'SEVRA',
    'Fresh',
    'Fresh. Floral. Refined.',
    'Bergamot dan green tea yang bersih, mawar dan melati yang anggun, lalu musk dan vetiver yang tenang. Ringan dipakai dari pagi sampai malam.',
    'Bergamot, green tea, thyme',
    'Rose, jasmine, clary sage, nutmeg',
    'Musk, vetiver',
  ),
  care(
    'XANARA-001',
    'SERUM',
    'Serum',
    'botol',
    'Booster glow',
    'Dengan EGCG dari teh hijau, niacinamide, dan ceramide.',
    'EGCG, Symwhite 377, niacinamide, tranexamide acid, ceramide complex',
    '20 ml',
  ),
  care(
    'XANARA-002',
    'SOAP',
    'Face and Body Soap',
    'botol',
    'Mild & gentle formula',
    'Satu sabun lembut untuk wajah dan tubuh.',
    'Non-alkohol, non-perfume, ihrom friendly',
    '50 ml',
  ),
  care(
    'XANARA-003',
    'SUNSCREEN',
    'Sunscreen',
    'tube',
    'UV protection',
    'Teman harian saat beraktivitas di bawah matahari.',
    'Non-alkohol, non-perfume, ihrom friendly',
    '50 gr',
  ),
  care(
    'XANARA-004',
    'MIST',
    'Face Mist',
    'botol',
    'Glow and hydration breeze',
    'Sensasi segar dan lembap di sela kesibukan.',
    'Non-alkohol, non-perfume, ihrom friendly',
    '60 ml',
  ),
]
/** Harga kelima peran menurut harga umum: 100, 70, 80, 85, dan 90 persen, dibulatkan ke ribuan terdekat. */
export const rolePrices = (standard: bigint) => [100n, 70n, 80n, 85n, 90n].map((p) => ((standard * p + 50_000n) / 100_000n) * 1000n)
