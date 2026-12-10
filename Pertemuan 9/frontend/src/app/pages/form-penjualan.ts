import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Barang, Kategori, PenjualanDetailInput } from '../core/penjualan.models';
import { PenjualanService } from '../core/penjualan.service';
import { errorMessage } from '../core/util';

interface DetailRow {
  kategoriId: number | null;
  barangId: number | null;
  barangList: Barang[];
  harga: number;
  qty: number;
}

@Component({
  selector: 'app-form-penjualan',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-head">
      <h1>{{ editId() ? 'Edit' : 'Form' }} Penjualan</h1>
    </div>
    @if (error()) { <div class="alert">{{ error() }}</div> }
    @if (success()) { <div class="alert ok">{{ success() }}</div> }

    <div class="card">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:1rem">
        <label>No Transaksi
          <input [value]="editId() ? noTransaksi() : 'Dibuat otomatis saat disimpan'" readonly />
        </label>
        <label>Tanggal
          <input type="date" [(ngModel)]="tanggal" name="tanggal" required />
        </label>
        <label>Customer
          <input [(ngModel)]="customer" name="customer" placeholder="Nama customer" required />
        </label>
        <label>Metode Pembayaran
          <select [(ngModel)]="metodePembayaran" name="metodePembayaran" required>
            <option value="Tunai">Tunai</option>
            <option value="Transfer">Transfer</option>
            <option value="QRIS">QRIS</option>
          </select>
        </label>
      </div>
    </div>

    <div class="card">
      <div class="page-head"><h3 style="margin:0">Detail Item</h3><button type="button" class="btn sm primary" (click)="addRow()">+ Tambah Baris</button></div>
      <table style="margin-top:.75rem">
        <thead><tr><th>Kategori</th><th>Barang</th><th class="num">Harga</th><th class="num">Qty</th><th class="num">Subtotal</th><th></th></tr></thead>
        <tbody>
          @for (r of rows(); track $index) {
            <tr>
              <td>
                <select [ngModel]="r.kategoriId" (ngModelChange)="kategoriChanged(r, $event)" [name]="'kategori'+$index">
                  <option [ngValue]="null">Pilih kategori</option>
                  @for (k of kategori(); track k.id) { <option [ngValue]="k.id">{{ k.name }}</option> }
                </select>
              </td>
              <td>
                <select [ngModel]="r.barangId" (ngModelChange)="barangChanged(r, $event)" [name]="'barang'+$index" [disabled]="!r.kategoriId">
                  <option [ngValue]="null">Pilih barang</option>
                  @for (b of r.barangList; track b.id) { <option [ngValue]="b.id">{{ b.kode }} - {{ b.nama }}</option> }
                </select>
              </td>
              <td class="num"><input [value]="formatNumber(r.harga)" readonly /></td>
              <td class="num"><input type="number" min="1" [(ngModel)]="r.qty" [name]="'qty'+$index" (ngModelChange)="calculate()" /></td>
              <td class="num">{{ r.harga * r.qty | currency:'IDR':'symbol':'1.0-0':'id-ID' }}</td>
              <td><button type="button" class="btn sm danger" (click)="removeRow($index)">Hapus</button></td>
            </tr>
          } @empty { <tr><td colspan="6">Belum ada item.</td></tr> }
        </tbody>
      </table>
    </div>

    <div class="card" style="max-width:420px;margin-left:auto">
      <label class="inline" style="justify-content:space-between;margin:.5rem 0"><strong>PPN (%)</strong><input type="number" min="0" max="100" step="0.01" [(ngModel)]="ppnPersen" name="ppnPersen" (ngModelChange)="calculate()" required style="width:180px;text-align:right" /></label>
      <div class="inline" style="justify-content:space-between;margin:.5rem 0"><strong>Nilai PPN</strong><span>{{ ppn() | currency:'IDR':'symbol':'1.0-2':'id-ID' }}</span></div>
      <label class="inline" style="justify-content:space-between;margin:.5rem 0"><strong>Total transaksi sebelum PPN</strong><input [value]="formatNumber(subtotal())" readonly style="width:180px;text-align:right" /></label>
      <label class="inline" style="justify-content:space-between;margin:.5rem 0"><strong>Total transaksi + PPN</strong><input [value]="formatNumber(total())" readonly style="width:180px;text-align:right" /></label>
    </div>

    <div class="actions pad">
      <button class="btn primary" (click)="save()" [disabled]="saving()">Simpan</button>
      <button class="btn" (click)="batal()">Batal</button>
    </div>
  `,
})
export class FormPenjualan {
  private service = inject(PenjualanService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  protected editId = signal<number | null>(null);
  protected noTransaksi = signal('OTOMATIS');
  protected kategori = signal<Kategori[]>([]);
  protected rows = signal<DetailRow[]>([]);
  protected subtotal = signal(0);
  protected ppn = signal(0);
  protected total = signal(0);
  protected ppnPersen: number | null = 2.5;
  protected error = signal('');
  protected success = signal('');
  protected saving = signal(false);
  protected tanggal = new Date().toISOString().substring(0, 10);
  protected customer = '';
  protected metodePembayaran = 'Tunai';

  constructor() {
    void this.init();
  }

  private async init() {
    try {
      this.kategori.set(await this.service.kategoriList());
      const allBarang = await this.service.barangList();
      const id = this.route.snapshot.paramMap.get('id');
      if (id) {
        this.editId.set(Number(id));
        const sale = await this.service.penjualanGet(Number(id));
        this.noTransaksi.set(sale.noTransaksi);
        this.tanggal = sale.tanggal.substring(0, 10);
        this.customer = sale.customer;
        this.metodePembayaran = sale.metodePembayaran;
        this.ppnPersen = sale.ppnPersen;
        this.rows.set(sale.detail.map(d => {
          const barang = allBarang.find(b => b.id === d.barangId);
          const kategoriId = barang?.kategoriId ?? null;
          return { kategoriId, barangId: d.barangId, barangList: kategoriId ? allBarang.filter(b => b.kategoriId === kategoriId) : [], harga: d.harga, qty: d.qty };
        }));
      } else {
        this.addRow();
      }
      this.calculate();
    } catch (e) { this.error.set(errorMessage(e)); }
  }

  protected addRow() {
    this.rows.update(rows => [...rows, { kategoriId: null, barangId: null, barangList: [], harga: 0, qty: 1 }]);
  }
  protected removeRow(index: number) {
    this.rows.update(rows => rows.filter((_, i) => i !== index));
    this.calculate();
  }
  protected async kategoriChanged(row: DetailRow, kategoriId: number | null) {
    row.kategoriId = kategoriId;
    row.barangId = null;
    row.harga = 0;
    row.barangList = kategoriId ? await this.service.barangList(kategoriId) : [];
    this.calculate();
  }
  protected barangChanged(row: DetailRow, barangId: number | null) {
    row.barangId = barangId;
    const barang = row.barangList.find(b => b.id === barangId);
    row.harga = barang?.harga ?? 0;
    this.calculate();
  }
  protected calculate() {
    const subtotal = this.rows().reduce((sum, r) => sum + r.harga * (r.qty > 0 ? r.qty : 0), 0);
    const ppn = this.ppnPersen !== null && Number.isFinite(this.ppnPersen)
      ? subtotal * this.ppnPersen / 100
      : 0;
    this.subtotal.set(subtotal);
    this.ppn.set(ppn);
    this.total.set(subtotal + ppn);
  }
  protected formatNumber(value: number) {
    return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(value);
  }

  protected async save() {
    this.error.set('');
    if (!this.customer.trim()) { this.error.set('Customer wajib diisi.'); return; }
    if (this.ppnPersen === null || !Number.isFinite(this.ppnPersen) || this.ppnPersen < 0 || this.ppnPersen > 100) {
      this.error.set('PPN harus berupa angka antara 0 sampai 100%.');
      return;
    }
    if (!this.rows().length) { this.error.set('Minimal satu item.'); return; }
    if (this.rows().some(r => !r.barangId)) { this.error.set('Semua barang wajib dipilih.'); return; }
    if (this.rows().some(r => r.qty <= 0)) { this.error.set('Qty harus lebih dari 0.'); return; }

    const dto = {
      tanggal: this.tanggal,
      customer: this.customer.trim(),
      metodePembayaran: this.metodePembayaran,
      ppnPersen: this.ppnPersen,
      detail: this.rows().map(r => ({ barangId: r.barangId!, qty: r.qty }))
    };
    this.saving.set(true);
    try {
      if (this.editId()) {
        await this.service.penjualanUpdate(this.editId()!, dto);
        await this.router.navigate(['/penjualan'], { queryParams: { updated: '1' } });
      } else {
        const created = await this.service.penjualanCreate(dto);
        await this.router.navigate(['/penjualan'], {
          queryParams: { saved: '1', noTransaksi: created.noTransaksi },
        });
      }
    } catch (e) { this.error.set(errorMessage(e)); }
    finally { this.saving.set(false); }
  }
  protected batal() { void this.router.navigateByUrl('/penjualan'); }
}
