import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { Penjualan } from '../core/penjualan.models';
import { PenjualanService } from '../core/penjualan.service';
import { errorMessage } from '../core/util';

type PenjualanSortKey = 'noTransaksi' | 'tanggal' | 'customer' | 'metodePembayaran' | 'subtotal' | 'ppn' | 'total';

@Component({
  selector: 'app-daftar-penjualan',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-head">
      <h1>Daftar Penjualan</h1>
      @if (priv()?.create) { <button class="btn primary" (click)="router.navigateByUrl('/penjualan/form')">+ Transaksi Baru</button> }
    </div>
    @if (error()) { <div class="alert">{{ error() }}</div> }
    @if (savedNoTransaksi()) { <div class="alert ok">Transaksi {{ savedNoTransaksi() }} berhasil disimpan.</div> }
    @else if (updated()) { <div class="alert ok">Transaksi berhasil diperbarui.</div> }
    @else if (saved()) { <div class="alert ok">Transaksi penjualan berhasil disimpan.</div> }

    <div class="card">
      <div class="actions" style="justify-content:space-between;align-items:center;flex-wrap:wrap">
        <input placeholder="Cari nomor/customer..." [ngModel]="search()" (ngModelChange)="search.set($event); page.set(1)" style="max-width:260px" />
        @if (selected().size > 0) {
          <div class="actions" style="align-items:center">
            <strong>{{ selected().size }} dipilih</strong>
            @if (priv()?.delete) { <button class="btn danger" (click)="bulkDelete()">Hapus Terpilih</button> }
          </div>
        }
      </div>

      <table style="margin-top:.75rem">
        <thead><tr>
          <th><input type="checkbox" [checked]="allPageSelected()" [indeterminate]="somePageSelected()" (change)="toggleAll($any($event.target).checked)" /></th>
          <th class="sortable" (click)="sort('noTransaksi')">No Transaksi {{ sortIcon('noTransaksi') }}</th>
          <th class="sortable" (click)="sort('tanggal')">Tanggal {{ sortIcon('tanggal') }}</th>
          <th class="sortable" (click)="sort('customer')">Customer {{ sortIcon('customer') }}</th>
          <th class="sortable" (click)="sort('metodePembayaran')">Pembayaran {{ sortIcon('metodePembayaran') }}</th>
          <th class="sortable num" (click)="sort('subtotal')">Subtotal {{ sortIcon('subtotal') }}</th>
          <th class="sortable num" (click)="sort('ppn')">PPN {{ sortIcon('ppn') }}</th>
          <th class="sortable num" (click)="sort('total')">Total {{ sortIcon('total') }}</th>
          <th>Aksi</th>
        </tr></thead>
        <tbody>
          @for (p of paged(); track p.id) {
            <tr>
              <td><input type="checkbox" [checked]="selected().has(p.id)" (change)="toggle(p.id, $any($event.target).checked)" /></td>
              <td>{{ p.noTransaksi }}</td>
              <td>{{ p.tanggal | date:'dd/MM/yyyy' }}</td>
              <td>{{ p.customer }}</td>
              <td>{{ p.metodePembayaran }}</td>
              <td class="num">{{ p.subtotal | currency:'IDR':'symbol':'1.0-0':'id-ID' }}</td>
              <td class="num">{{ p.ppn | currency:'IDR':'symbol':'1.0-0':'id-ID' }}</td>
              <td class="num">{{ p.total | currency:'IDR':'symbol':'1.0-0':'id-ID' }}</td>
              <td class="actions">
                <button class="btn sm" (click)="toggleDetail(p.id)">Detail</button>
                <button class="btn sm" (click)="printReceipt(p.id)">Cetak</button>
                @if (priv()?.update) { <button class="btn sm" (click)="edit(p)">Edit</button> }
                @if (priv()?.delete) { <button class="btn sm danger" (click)="remove(p)">Hapus</button> }
              </td>
            </tr>
            @if (expanded() === p.id) {
              <tr>
                <td colspan="9" class="sale-detail-cell">
                  <table>
                    <thead><tr><th>Barang</th><th class="num">Qty</th><th class="num">Harga</th><th class="num">Subtotal</th></tr></thead>
                    <tbody>
                      @for (d of p.detail; track d.id) {
                        <tr><td>{{ d.kode }} - {{ d.namaBarang }}</td><td class="num">{{ d.qty }}</td><td class="num">{{ d.harga | currency:'IDR':'symbol':'1.0-0':'id-ID' }}</td><td class="num">{{ d.subtotalItem | currency:'IDR':'symbol':'1.0-0':'id-ID' }}</td></tr>
                      }
                    </tbody>
                  </table>
                </td>
              </tr>
            }
          } @empty { <tr><td colspan="9">Belum ada transaksi penjualan.</td></tr> }
        </tbody>
      </table>
      <div class="actions" style="justify-content:flex-end;align-items:center;margin-top:.75rem">
        <button class="btn sm" [disabled]="page() === 1" (click)="page.set(page()-1)">Sebelumnya</button>
        <span>Halaman {{ page() }} / {{ totalPages() }}</span>
        <button class="btn sm" [disabled]="page() >= totalPages()" (click)="page.set(page()+1)">Berikutnya</button>
      </div>
    </div>
  `,
})
export class DaftarPenjualan {
  private auth = inject(AuthService);
  private service = inject(PenjualanService);
  protected router = inject(Router);
  private route = inject(ActivatedRoute);
  protected priv = computed(() => this.auth.privilegeFor('/penjualan'));
  protected items = signal<Penjualan[]>([]);
  protected error = signal('');
  protected search = signal('');
  protected sortKey = signal<PenjualanSortKey>('tanggal');
  protected sortAsc = signal(false);
  protected page = signal(1);
  protected pageSize = 5;
  protected selected = signal<Set<number>>(new Set());
  protected expanded = signal<number | null>(null);
  protected saved = signal(false);
  protected updated = signal(false);
  protected savedNoTransaksi = signal('');

  protected filtered = computed(() => {
    const s = this.search().toLowerCase();
    return this.items()
      .filter(p => !s || p.noTransaksi.toLowerCase().includes(s) || p.customer.toLowerCase().includes(s))
      .sort((a, b) => {
        const key = this.sortKey();
        const av = a[key];
        const bv = b[key];
        const result = typeof av === 'number' && typeof bv === 'number'
          ? av - bv : String(av ?? '').localeCompare(String(bv ?? ''), 'id');
        return this.sortAsc() ? result : -result;
      });
  });
  protected totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize)));
  protected paged = computed(() => this.filtered().slice((this.page() - 1) * this.pageSize, this.page() * this.pageSize));
  protected allPageSelected = computed(() => this.paged().length > 0 && this.paged().every(x => this.selected().has(x.id)));
  protected somePageSelected = computed(() => this.paged().some(x => this.selected().has(x.id)) && !this.allPageSelected());

  constructor() {
    this.saved.set(this.route.snapshot.queryParamMap.get('saved') === '1');
    this.updated.set(this.route.snapshot.queryParamMap.get('updated') === '1');
    this.savedNoTransaksi.set(this.route.snapshot.queryParamMap.get('noTransaksi') ?? '');
    void this.load();
  }
  protected async load() {
    try { this.error.set(''); this.items.set(await this.service.penjualanList()); }
    catch (e) { this.error.set(errorMessage(e)); }
  }
  protected edit(p: Penjualan) { void this.router.navigate(['/penjualan/form', p.id]); }
  protected printReceipt(id: number) { void this.router.navigate(['/penjualan', id, 'struk']); }
  protected async remove(p: Penjualan) {
    if (!confirm(`Hapus transaksi "${p.noTransaksi}"?`)) return;
    try { await this.service.penjualanDelete(p.id); await this.load(); }
    catch (e) { this.error.set(errorMessage(e)); }
  }
  protected async bulkDelete() {
    const ids = [...this.selected()];
    if (!ids.length || !confirm(`Hapus ${ids.length} transaksi terpilih?`)) return;
    try { await this.service.penjualanBulkDelete(ids); this.selected.set(new Set()); await this.load(); }
    catch (e) { this.error.set(errorMessage(e)); }
  }
  protected sort(key: PenjualanSortKey) {
    if (this.sortKey() === key) this.sortAsc.update(ascending => !ascending);
    else { this.sortKey.set(key); this.sortAsc.set(true); }
  }
  protected sortIcon(key: PenjualanSortKey) { return this.sortKey() !== key ? '' : (this.sortAsc() ? '▲' : '▼'); }
  protected toggleDetail(id: number) { this.expanded.set(this.expanded() === id ? null : id); }
  protected toggle(id: number, checked: boolean) { const s = new Set(this.selected()); checked ? s.add(id) : s.delete(id); this.selected.set(s); }
  protected toggleAll(checked: boolean) { const s = new Set(this.selected()); this.paged().forEach(x => checked ? s.add(x.id) : s.delete(x.id)); this.selected.set(s); }
}
