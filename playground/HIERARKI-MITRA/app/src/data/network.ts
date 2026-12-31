export type RoleCode = 'KC' | 'LEADER' | 'AGEN_AFF' | 'AGEN_IND'
export type MemberStatus = 'Aktif' | 'Ditangguhkan' | 'Arsip'
export type StatusFilter = '' | 'Aktif' | 'Baru' | 'Ditangguhkan' | 'Arsip'
export type RoleFilter = '' | 'KC' | 'LEADER' | 'AGEN_ALL' | 'AGEN_AFF' | 'AGEN_IND'
export type Persona = 'admin' | 'kc' | 'leader'
export type DesignVersion = 'v4' | 'v5' | 'mobile'

export type StatusTagTone = 'new' | 'off' | 'warn' | 'arch' | 'ld'

export interface StatusTag {
  label: string
  tone: StatusTagTone
}

export interface Branch {
  id: string
  name: string
  city: string
  revenue: number
  orders: number
  fulfillment: number
  growth: string
  managedByHq: boolean
}

export interface Member {
  id: number
  name: string
  role: RoleCode
  branchId: string // branch.id or 'pusat'
  parentId: number | null // KC id for Leader, Leader id for Agen Aff, null for KC & Agen Ind
  inviterId?: number | null // NET-01: pengundang asal (tetap memantau walau sudah jadi Leader)
  phone: string
  email: string
  status: MemberStatus
  isNew: boolean
  passwordPending?: boolean // ID-01 #5: akun aktif tapi belum buat sandi (status terpisah)
  sanctionNote?: string // ID-03: penanda sanksi aktif bila ada
  sales: number
  orders: number
  lastActive: string
  joined: string
}

export interface NetworkSnapshot {
  branches: Branch[]
  members: Member[]
}

export interface UndoRecord {
  id: number
  summary: string
  prev: NetworkSnapshot
}

export const INITIAL_BRANCHES: Branch[] = [
  { id: 'solo', name: 'Solo', city: 'Surakarta, Jawa Tengah', revenue: 27100140, orders: 142, fulfillment: 94, growth: '+8,4%', managedByHq: false },
  { id: 'semarang', name: 'Semarang', city: 'Semarang, Jawa Tengah', revenue: 24707730, orders: 128, fulfillment: 91, growth: '+5,2%', managedByHq: false },
  { id: 'yogyakarta', name: 'Yogyakarta', city: 'Sleman, DI Yogyakarta', revenue: 21676998, orders: 114, fulfillment: 88, growth: '+3,7%', managedByHq: false },
  { id: 'bandung', name: 'Bandung', city: 'Bandung, Jawa Barat', revenue: 19180796, orders: 103, fulfillment: 86, growth: '+2,1%', managedByHq: false },
  { id: 'surabaya', name: 'Surabaya', city: 'Surabaya, Jawa Timur', revenue: 17420500, orders: 97, fulfillment: 89, growth: '+4,8%', managedByHq: false },
  { id: 'malang', name: 'Malang', city: 'Malang, Jawa Timur', revenue: 13281229, orders: 75, fulfillment: 72, growth: '-3,1%', managedByHq: true },
]

export const INITIAL_MEMBERS: Member[] = [
  // === CABANG SOLO ===
  { id: 101, name: 'Nina Marlina', role: 'KC', branchId: 'solo', parentId: null, phone: '0812-3001-0101', email: 'nina@demo.invalid', status: 'Aktif', isNew: false, sales: 14850000, orders: 54, lastActive: 'Hari ini · 09:20', joined: 'Jan 2025' },
  { id: 201, name: 'Amelia Rani', role: 'LEADER', branchId: 'solo', parentId: 101, phone: '0812-3001-0201', email: 'amelia@demo.invalid', status: 'Aktif', isNew: false, sales: 7420000, orders: 31, lastActive: 'Hari ini · 08:15', joined: 'Feb 2025' },
  // Double status: Baru + Belum buat sandi (ID-01 #5 & NET-02)
  { id: 301, name: 'Dimas Putra', role: 'AGEN_AFF', branchId: 'solo', parentId: 201, inviterId: 201, phone: '0812-3001-0301', email: 'dimas.p@demo.invalid', status: 'Aktif', isNew: true, passwordPending: true, sales: 0, orders: 0, lastActive: 'Belum bertransaksi', joined: '3 hari lalu' },
  { id: 302, name: 'Salma Putra', role: 'AGEN_AFF', branchId: 'solo', parentId: 201, inviterId: 201, phone: '0812-3001-0302', email: 'salma.p@demo.invalid', status: 'Aktif', isNew: false, sales: 2450000, orders: 12, lastActive: 'Kemarin', joined: 'Apr 2025' },
  { id: 303, name: 'Rahma Putra', role: 'AGEN_AFF', branchId: 'solo', parentId: 201, inviterId: 201, phone: '0812-3001-0303', email: 'rahma.p@demo.invalid', status: 'Aktif', isNew: false, sales: 1890000, orders: 9, lastActive: '2 hari lalu', joined: 'Mei 2025' },
  // Double status NET-01: Dian Sari sudah naik jadi Leader, tetapi tetap dipantau oleh pengundangnya Amelia Rani (#201)
  { id: 202, name: 'Dian Sari', role: 'LEADER', branchId: 'solo', parentId: 101, inviterId: 201, phone: '0812-3001-0202', email: 'dian.s@demo.invalid', status: 'Aktif', isNew: false, sales: 6180000, orders: 26, lastActive: 'Kemarin', joined: 'Mar 2025' },
  { id: 304, name: 'Bagas Kusuma', role: 'AGEN_AFF', branchId: 'solo', parentId: 202, inviterId: 202, phone: '0812-3001-0304', email: 'bagas@demo.invalid', status: 'Aktif', isNew: false, sales: 2150000, orders: 10, lastActive: '3 hari lalu', joined: 'Jun 2025' },
  { id: 305, name: 'Citra Putri', role: 'AGEN_AFF', branchId: 'solo', parentId: 202, inviterId: 202, phone: '0812-3001-0305', email: 'citra@demo.invalid', status: 'Aktif', isNew: false, sales: 1620000, orders: 7, lastActive: '5 hari lalu', joined: 'Jul 2025' },
  // Double status: Ditangguhkan + Sanksi harga
  { id: 306, name: 'Galih Pratama', role: 'AGEN_AFF', branchId: 'solo', parentId: 202, inviterId: 202, phone: '0812-3001-0306', email: 'galih@demo.invalid', status: 'Ditangguhkan', isNew: false, sanctionNote: 'Sanksi harga', sales: 420000, orders: 2, lastActive: '24 hari lalu', joined: 'Agu 2025' },

  // === CABANG SEMARANG ===
  { id: 102, name: 'Arif Rahman', role: 'KC', branchId: 'semarang', parentId: null, phone: '0812-3002-0102', email: 'arif@demo.invalid', status: 'Aktif', isNew: false, sales: 13200000, orders: 49, lastActive: 'Hari ini · 10:05', joined: 'Jan 2025' },
  { id: 203, name: 'Fajar Putra', role: 'LEADER', branchId: 'semarang', parentId: 102, phone: '0812-3002-0203', email: 'fajar@demo.invalid', status: 'Aktif', isNew: false, sales: 6900000, orders: 28, lastActive: 'Hari ini · 07:40', joined: 'Feb 2025' },
  // Double status: Baru + Ditangguhkan (sebelumnya ketiban else-if sehingga "Baru" hilang!)
  { id: 307, name: 'Dimas Sari', role: 'AGEN_AFF', branchId: 'semarang', parentId: 203, inviterId: 203, phone: '0812-3002-0307', email: 'dimas.s@demo.invalid', status: 'Ditangguhkan', isNew: true, sales: 0, orders: 0, lastActive: 'Belum bertransaksi', joined: '2 hari lalu' },
  { id: 308, name: 'Laila Sari', role: 'AGEN_AFF', branchId: 'semarang', parentId: 203, inviterId: 203, phone: '0812-3002-0308', email: 'laila@demo.invalid', status: 'Aktif', isNew: false, sales: 2680000, orders: 13, lastActive: 'Kemarin', joined: 'Mar 2025' },
  { id: 309, name: 'Tari Wulandari', role: 'AGEN_AFF', branchId: 'semarang', parentId: 203, inviterId: 203, phone: '0812-3002-0309', email: 'tari@demo.invalid', status: 'Aktif', isNew: false, sales: 1940000, orders: 8, lastActive: '4 hari lalu', joined: 'Apr 2025' },
  { id: 204, name: 'Desi Kirana', role: 'LEADER', branchId: 'semarang', parentId: 102, inviterId: 203, phone: '0812-3002-0204', email: 'desi@demo.invalid', status: 'Aktif', isNew: false, sales: 5450000, orders: 22, lastActive: 'Kemarin', joined: 'Mar 2025' },
  { id: 310, name: 'Novi Kusuma', role: 'AGEN_AFF', branchId: 'semarang', parentId: 204, inviterId: 204, phone: '0812-3002-0310', email: 'novi@demo.invalid', status: 'Aktif', isNew: false, sales: 1750000, orders: 7, lastActive: '2 hari lalu', joined: 'Mei 2025' },
  { id: 311, name: 'Rendi Wijaya', role: 'AGEN_AFF', branchId: 'semarang', parentId: 204, inviterId: 204, phone: '0812-3002-0311', email: 'rendi@demo.invalid', status: 'Aktif', isNew: false, sales: 1410000, orders: 6, lastActive: '6 hari lalu', joined: 'Jun 2025' },
  { id: 312, name: 'Vina Safitri', role: 'AGEN_AFF', branchId: 'semarang', parentId: 204, inviterId: 204, phone: '0812-3002-0312', email: 'vina@demo.invalid', status: 'Arsip', isNew: false, sales: 0, orders: 0, lastActive: 'Arsip · Okt 2025', joined: 'Feb 2025' },

  // === CABANG YOGYAKARTA ===
  { id: 103, name: 'Naufal Hadi', role: 'KC', branchId: 'yogyakarta', parentId: null, phone: '0812-3003-0103', email: 'naufal@demo.invalid', status: 'Aktif', isNew: false, sales: 11400000, orders: 42, lastActive: 'Hari ini · 09:50', joined: 'Jan 2025' },
  { id: 205, name: 'Elma Zahra', role: 'LEADER', branchId: 'yogyakarta', parentId: 103, phone: '0812-3003-0205', email: 'elma@demo.invalid', status: 'Aktif', isNew: false, sales: 5980000, orders: 24, lastActive: 'Hari ini · 08:30', joined: 'Feb 2025' },
  { id: 313, name: 'Dimas Dewi', role: 'AGEN_AFF', branchId: 'yogyakarta', parentId: 205, inviterId: 205, phone: '0812-3003-0313', email: 'dimas.d@demo.invalid', status: 'Aktif', isNew: false, sales: 2210000, orders: 11, lastActive: 'Kemarin', joined: 'Mar 2025' },
  { id: 314, name: 'Putri Ayu', role: 'AGEN_AFF', branchId: 'yogyakarta', parentId: 205, inviterId: 205, phone: '0812-3003-0314', email: 'putri.a@demo.invalid', status: 'Aktif', isNew: false, sales: 1680000, orders: 8, lastActive: '3 hari lalu', joined: 'Apr 2025' },
  { id: 315, name: 'Yusuf Maulana', role: 'AGEN_AFF', branchId: 'yogyakarta', parentId: 205, inviterId: 205, phone: '0812-3003-0315', email: 'yusuf@demo.invalid', status: 'Aktif', isNew: false, sales: 1320000, orders: 5, lastActive: '4 hari lalu', joined: 'Jun 2025' },
  { id: 206, name: 'Nanda Dewi', role: 'LEADER', branchId: 'yogyakarta', parentId: 103, phone: '0812-3003-0206', email: 'nanda@demo.invalid', status: 'Aktif', isNew: false, sales: 4920000, orders: 19, lastActive: '2 hari lalu', joined: 'Apr 2025' },
  { id: 316, name: 'Sinta Laras', role: 'AGEN_AFF', branchId: 'yogyakarta', parentId: 206, inviterId: 206, phone: '0812-3003-0316', email: 'sinta@demo.invalid', status: 'Aktif', isNew: false, sales: 1580000, orders: 6, lastActive: '2 hari lalu', joined: 'Mei 2025' },
  { id: 317, name: 'Rizky Akbar', role: 'AGEN_AFF', branchId: 'yogyakarta', parentId: 206, inviterId: 206, phone: '0812-3003-0317', email: 'rizky@demo.invalid', status: 'Aktif', isNew: false, sales: 1190000, orders: 5, lastActive: '7 hari lalu', joined: 'Jul 2025' },
  { id: 318, name: 'Intan Permata', role: 'AGEN_AFF', branchId: 'yogyakarta', parentId: 206, inviterId: 206, phone: '0812-3003-0318', email: 'intan@demo.invalid', status: 'Aktif', isNew: true, passwordPending: true, sales: 0, orders: 0, lastActive: 'Belum bertransaksi', joined: '1 hari lalu' },

  // === CABANG BANDUNG ===
  { id: 104, name: 'Ayu Pratiwi', role: 'KC', branchId: 'bandung', parentId: null, phone: '0812-3004-0104', email: 'ayu@demo.invalid', status: 'Aktif', isNew: false, sales: 10150000, orders: 38, lastActive: 'Hari ini · 11:10', joined: 'Feb 2025' },
  { id: 207, name: 'Riri Ratna', role: 'LEADER', branchId: 'bandung', parentId: 104, phone: '0812-3004-0207', email: 'riri@demo.invalid', status: 'Aktif', isNew: false, sales: 5120000, orders: 21, lastActive: 'Kemarin', joined: 'Mar 2025' },
  { id: 319, name: 'Dimas Laras', role: 'AGEN_AFF', branchId: 'bandung', parentId: 207, inviterId: 207, phone: '0812-3004-0319', email: 'dimas.l@demo.invalid', status: 'Aktif', isNew: false, sales: 1920000, orders: 9, lastActive: 'Kemarin', joined: 'Apr 2025' },
  { id: 320, name: 'Mega Jaya', role: 'AGEN_AFF', branchId: 'bandung', parentId: 207, inviterId: 207, phone: '0812-3004-0320', email: 'mega@demo.invalid', status: 'Aktif', isNew: false, sales: 1540000, orders: 7, lastActive: '3 hari lalu', joined: 'Mei 2025' },
  { id: 321, name: 'Hendra Gunawan', role: 'AGEN_AFF', branchId: 'bandung', parentId: 207, inviterId: 207, phone: '0812-3004-0321', email: 'hendra@demo.invalid', status: 'Aktif', isNew: false, sales: 1120000, orders: 5, lastActive: '5 hari lalu', joined: 'Jul 2025' },
  { id: 208, name: 'Dian Eka', role: 'LEADER', branchId: 'bandung', parentId: 104, phone: '0812-3004-0208', email: 'dian.e@demo.invalid', status: 'Ditangguhkan', isNew: false, sanctionNote: 'Sanksi aktif', sales: 980000, orders: 4, lastActive: '19 hari lalu', joined: 'Mar 2025' },
  { id: 322, name: 'Rani Puspita', role: 'AGEN_AFF', branchId: 'bandung', parentId: 208, inviterId: 208, phone: '0812-3004-0322', email: 'rani@demo.invalid', status: 'Aktif', isNew: false, sales: 1460000, orders: 6, lastActive: '4 hari lalu', joined: 'Jun 2025' },
  { id: 323, name: 'Taufik Hidayat', role: 'AGEN_AFF', branchId: 'bandung', parentId: 208, inviterId: 208, phone: '0812-3004-0323', email: 'taufik@demo.invalid', status: 'Aktif', isNew: false, sales: 1180000, orders: 5, lastActive: '6 hari lalu', joined: 'Agu 2025' },

  // === CABANG SURABAYA ===
  { id: 105, name: 'Indah Lestari', role: 'KC', branchId: 'surabaya', parentId: null, phone: '0812-3005-0105', email: 'indah@demo.invalid', status: 'Aktif', isNew: false, sales: 9650000, orders: 36, lastActive: 'Hari ini · 09:05', joined: 'Feb 2025' },
  { id: 209, name: 'Tya Sari', role: 'LEADER', branchId: 'surabaya', parentId: 105, phone: '0812-3005-0209', email: 'tya@demo.invalid', status: 'Aktif', isNew: false, sales: 4650000, orders: 18, lastActive: 'Kemarin', joined: 'Mar 2025' },
  { id: 324, name: 'Dimas Hadi', role: 'AGEN_AFF', branchId: 'surabaya', parentId: 209, inviterId: 209, phone: '0812-3005-0324', email: 'dimas.h@demo.invalid', status: 'Aktif', isNew: false, sales: 1840000, orders: 8, lastActive: 'Kemarin', joined: 'Apr 2025' },
  { id: 325, name: 'Fika Pratiwi', role: 'AGEN_AFF', branchId: 'surabaya', parentId: 209, inviterId: 209, phone: '0812-3005-0325', email: 'fika@demo.invalid', status: 'Aktif', isNew: false, sales: 1390000, orders: 6, lastActive: '3 hari lalu', joined: 'Jun 2025' },
  { id: 210, name: 'Nur Aini', role: 'LEADER', branchId: 'surabaya', parentId: 105, phone: '0812-3005-0210', email: 'nur@demo.invalid', status: 'Aktif', isNew: false, sales: 4180000, orders: 17, lastActive: '2 hari lalu', joined: 'Apr 2025' },
  { id: 326, name: 'Bima Saputra', role: 'AGEN_AFF', branchId: 'surabaya', parentId: 210, inviterId: 210, phone: '0812-3005-0326', email: 'bima@demo.invalid', status: 'Aktif', isNew: false, sales: 1520000, orders: 7, lastActive: '2 hari lalu', joined: 'Mei 2025' },
  { id: 327, name: 'Zahra Nabila', role: 'AGEN_AFF', branchId: 'surabaya', parentId: 210, inviterId: 210, phone: '0812-3005-0327', email: 'zahra@demo.invalid', status: 'Aktif', isNew: false, sales: 1210000, orders: 5, lastActive: '5 hari lalu', joined: 'Jul 2025' },

  // === CABANG MALANG (DALAM PENGELOLAAN PUSAT) ===
  { id: 106, name: 'Raka Mahendra', role: 'KC', branchId: 'malang', parentId: null, phone: '0812-3006-0106', email: 'raka@demo.invalid', status: 'Ditangguhkan', isNew: false, sales: 3200000, orders: 12, lastActive: 'Dialihkan ke Pusat', joined: 'Feb 2025' },
  { id: 211, name: 'Hana Asri', role: 'LEADER', branchId: 'malang', parentId: 106, phone: '0812-3006-0211', email: 'hana@demo.invalid', status: 'Aktif', isNew: false, sales: 4410000, orders: 18, lastActive: 'Hari ini · 08:45', joined: 'Mar 2025' },
  { id: 328, name: 'Dimas Asri', role: 'AGEN_AFF', branchId: 'malang', parentId: 211, inviterId: 211, phone: '0812-3006-0328', email: 'dimas.a@demo.invalid', status: 'Aktif', isNew: false, sales: 1760000, orders: 8, lastActive: 'Kemarin', joined: 'Apr 2025' },
  { id: 329, name: 'Wulan Anjani', role: 'AGEN_AFF', branchId: 'malang', parentId: 211, inviterId: 211, phone: '0812-3006-0329', email: 'wulan@demo.invalid', status: 'Aktif', isNew: false, sales: 1410000, orders: 6, lastActive: '3 hari lalu', joined: 'Jun 2025' },
  { id: 212, name: 'Ayu Asri', role: 'LEADER', branchId: 'malang', parentId: 106, phone: '0812-3006-0212', email: 'ayu.a@demo.invalid', status: 'Aktif', isNew: false, sales: 3680000, orders: 15, lastActive: '2 hari lalu', joined: 'Apr 2025' },
  { id: 330, name: 'Farel Pratama', role: 'AGEN_AFF', branchId: 'malang', parentId: 212, inviterId: 212, phone: '0812-3006-0330', email: 'farel@demo.invalid', status: 'Aktif', isNew: false, sales: 1290000, orders: 5, lastActive: '4 hari lalu', joined: 'Jul 2025' },

  // === AGEN INDEPENDEN (LANGSUNG PUSAT) ===
  { id: 401, name: 'Indri Maulida', role: 'AGEN_IND', branchId: 'pusat', parentId: null, phone: '0812-9000-0401', email: 'indri@demo.invalid', status: 'Aktif', isNew: false, sales: 4850000, orders: 19, lastActive: 'Hari ini · 10:15', joined: 'Jan 2025' },
  { id: 402, name: 'Kurnia Wibowo', role: 'AGEN_IND', branchId: 'pusat', parentId: null, phone: '0812-9000-0402', email: 'kurnia@demo.invalid', status: 'Aktif', isNew: false, sales: 3120000, orders: 13, lastActive: '2 hari lalu', joined: 'Mei 2025' },
  { id: 403, name: 'Nadira Salsabila', role: 'AGEN_IND', branchId: 'pusat', parentId: null, phone: '0812-9000-0403', email: 'nadira@demo.invalid', status: 'Aktif', isNew: true, passwordPending: true, sales: 0, orders: 0, lastActive: 'Belum bertransaksi', joined: '4 hari lalu' },
]

export const ROLE_META: Record<RoleCode, { label: string; short: string; tone: 'kc' | 'ld' | 'ag' | 'ind' }> = {
  KC: { label: 'Kepala Cabang', short: 'Kepala Cabang', tone: 'kc' },
  LEADER: { label: 'Leader', short: 'Leader', tone: 'ld' },
  AGEN_AFF: { label: 'Agen Terafiliasi', short: 'Agen', tone: 'ag' },
  AGEN_IND: { label: 'Agen Independen', short: 'Independen', tone: 'ind' },
}

export const VERSION_META: Record<DesignVersion, { code: string; name: string; ref: string; summary: string }> = {
  v4: {
    code: 'V4',
    name: 'Workspace Tanpa Sidebar Ganda (Desktop)',
    ref: 'Linear · V11 Nadia V3',
    summary: 'Pemilih cabang 1 baris di atas (tanpa sidebar kedua), kartu Leader jelas bisa diklik, dan konten bersih.',
  },
  v5: {
    code: 'V5',
    name: 'Bagan Visual Jaringan (Desktop)',
    ref: 'BambooHR · Rippling',
    summary: 'Klik kartu cabang langsung buka bagan, tombol kembali selalu siap, dan tabel seluruh mitra terpisah per cabang.',
  },
  mobile: {
    code: 'HP',
    name: 'Khusus HP (390px)',
    ref: 'Apple HIG · V11 Nadia V3',
    summary: '1 dropdown cabang, tombol kembali langsung, kartu Leader jelas bisa diketuk, dan tampilan tenang.',
  },
}

/**
 * Mengembalikan SEMUA status aktif/pengecualian secara bersamaan (mendukung double status!).
 * Tidak lagi pakai if/else-if yang menimpa status kedua.
 * - Status operasional: Ditangguhkan, Arsip, Baru, Belum buat sandi, Sanksi aktif
 * - Status ganda jaringan (PRD NET-01): Leader yang tetap dipantau Leader pengundangnya
 */
export function getMemberExceptionTags(
  member: Member,
  allMembers: Member[],
  persona?: Persona,
): StatusTag[] {
  const tags: StatusTag[] = []

  if (member.status === 'Ditangguhkan') {
    tags.push({ label: 'Ditangguhkan', tone: 'off' })
  } else if (member.status === 'Arsip') {
    tags.push({ label: 'Arsip', tone: 'arch' })
  }

  if (member.isNew) {
    tags.push({ label: 'Baru', tone: 'new' })
  }

  if (member.passwordPending) {
    tags.push({ label: 'Belum sandi', tone: 'warn' })
  }

  if (member.sanctionNote) {
    tags.push({ label: member.sanctionNote, tone: 'off' })
  }

  // PRD NET-01 Dua Sudut Pandang: Leader yang diundang Leader lain (peran/status ganda!)
  if (member.role === 'LEADER' && member.inviterId) {
    const inviter = allMembers.find((x) => x.id === member.inviterId)
    if (inviter && inviter.role === 'LEADER') {
      if (persona === 'leader') {
        tags.push({ label: 'Sudah jadi Leader', tone: 'ld' })
      } else {
        const firstName = inviter.name.split(' ')[0] ?? inviter.name
        tags.push({ label: `Binaan ${firstName}`, tone: 'ld' })
      }
    }
  }

  return tags
}

export function formatRp(value: number): string {
  return 'Rp' + Math.round(value).toLocaleString('id-ID')
}

export function formatRpCompact(value: number): string {
  if (value >= 1_000_000) {
    return 'Rp' + (value / 1_000_000).toFixed(1).replace('.', ',') + ' jt'
  }
  return formatRp(value)
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase()
}

export function canSeeMoney(persona: Persona): boolean {
  return persona !== 'leader'
}

export function canSeePhone(persona: Persona): boolean {
  return persona !== 'leader'
}

export function getScopedBranches(branches: Branch[], persona: Persona): Branch[] {
  return persona === 'admin' ? branches : branches.filter((b) => b.id === 'solo')
}

export function getScopedMembers(members: Member[], persona: Persona): Member[] {
  if (persona === 'admin') return members
  if (persona === 'kc') return members.filter((m) => m.branchId === 'solo')
  // PRD 3.2 NET-01: Leader Amelia Rani (#201) melihat agen binaan langsung
  // TERMASUK mitra yang sudah dipromosikan jadi Leader (Dian Sari, inviterId === 201),
  // tanpa melihat agen di bawah Dian Sari dan tanpa nominal Rupiah/HP.
  return members.filter(
    (m) => m.parentId === 201 || (m.role === 'LEADER' && m.inviterId === 201),
  )
}

export function matchesMemberFilter(
  member: Member,
  params: {
    query: string
    branchFilter: string
    roleFilter: RoleFilter
    statusFilter: StatusFilter
    persona: Persona
    branches: Branch[]
    allMembers: Member[]
  },
): boolean {
  if (params.branchFilter && member.branchId !== params.branchFilter) return false
  if (params.roleFilter === 'AGEN_ALL') {
    if (member.role !== 'AGEN_AFF' && member.role !== 'AGEN_IND') return false
  } else if (params.roleFilter && member.role !== params.roleFilter) {
    return false
  }
  if (params.statusFilter === 'Baru') {
    if (!member.isNew) return false
  } else if (params.statusFilter && member.status !== params.statusFilter) {
    return false
  }
  const q = params.query.trim().toLowerCase()
  if (!q) return true
  const branch = params.branches.find((b) => b.id === member.branchId)
  const parent = params.allMembers.find((m) => m.id === member.parentId)
  const haystack = [
    member.name,
    ROLE_META[member.role].label,
    branch ? branch.name + ' ' + branch.city : 'Pusat Independen',
    parent ? parent.name : '',
    canSeePhone(params.persona) ? member.phone : '',
    String(member.id),
  ]
    .join(' ')
    .toLowerCase()
  return haystack.includes(q)
}
