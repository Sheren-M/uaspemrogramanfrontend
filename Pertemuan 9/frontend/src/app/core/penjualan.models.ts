export interface Kategori {
  id: number;
  name: string;
}

export interface Barang {
  id: number;
  kode: string;
  nama: string;
  kategoriId: number;
  kategoriNama: string;
  harga: number;
}

export interface BarangForm {
  kode: string;
  nama: string;
  kategoriId: number | null;
  harga: number;
}

export interface PenjualanDetailInput {
  barangId: number;
  qty: number;
}

export interface PenjualanDetail {
  id: number;
  barangId: number;
  kode: string;
  namaBarang: string;
  qty: number;
  harga: number;
  subtotalItem: number;
}

export interface Penjualan {
  id: number;
  noTransaksi: string;
  tanggal: string;
  customer: string;
  metodePembayaran: string;
  subtotal: number;
  ppnPersen: number;
  ppn: number;
  total: number;
  detail: PenjualanDetail[];
}

export interface PenjualanForm {
  tanggal: string;
  customer: string;
  metodePembayaran: string;
  ppnPersen: number;
  detail: PenjualanDetailInput[];
}
