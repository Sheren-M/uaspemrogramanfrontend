import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../core/auth.service';
import { Barang, BarangForm, Kategori } from '../core/penjualan.models';
import { PenjualanService } from '../core/penjualan.service';
import { errorMessage } from '../core/util';

type BarangSortKey = 'kode' | 'nama' | 'kategoriNama' | 'harga';

@Component({
  selector: 'app-master-barang',
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-head">
      <h1>Master Barang</h1>
      @if (priv()?.create) { <button class="btn primary" (click)="add()">+ Tambah Barang</button> }
    </div>

    @if (error()) { <div class="alert">{{ error() }}</div> }

    @if (form(); as f) {
      <form class="card form" (ngSubmit)="save(f)">
        <h3>{{ editingId() ? 'Edit' : 'Tambah' }} Barang</h3>
        <label>Kode <input [(ngModel)]="f.kode" name="kode" required /></label>
        <label>Nama <input [(ngModel)]="f.nama" name="nama" required /></label>
        <label>Kategori
          <select [(ngModel)]="f.kategoriId" name="kategoriId" required>
            <option [ngValue]="null">Pilih kategori</option>
            @for (k of kategori(); track k.id) { <option [ngValue]="k.id">{{ k.name }}</option> }
          </select>
        </label>
        <label>Harga <input type="number" min="0" [(ngModel)]="f.harga" name="harga" required /></label>
        <div class="actions">
          <button class="btn primary" type="submit">Simpan</button>
          <button class="btn" type="button" (click)="form.set(null)">Batal</button>
        </div>
      </form>
    }

    <div class="card">
      <div class="actions" style="justify-content:space-between;align-items:center;flex-wrap:wrap">
        <div class="actions">
          <input placeholder="Cari kode/nama..." [ngModel]="search()" (ngModelChange)="search.set($event); page.set(1)" style="max-width:220px" />
          <select [ngModel]="filterKategori()" (ngModelChange)="filterKategori.set($event); page.set(1)" style="width:auto">
            <option [ngValue]="0">Semua kategori</option>
            @for (k of kategori(); track k.id) { <option [ngValue]="k.id">{{ k.name }}</option> }
          </select>
        </div>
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
          <th class="sortable" (click)="sort('kode')">Kode {{ sortIcon('kode') }}</th>
          <th class="sortable" (click)="sort('nama')">Nama {{ sortIcon('nama') }}</th>
          <th class="sortable" (click)="sort('kategoriNama')">Kategori {{ sortIcon('kategoriNama') }}</th>
          <th class="sortable num" (click)="sort('harga')">Harga {{ sortIcon('harga') }}</th>
          @if (showActions()) { <th>Aksi</th> }
        </tr></thead>
        <tbody>
          @for (b of paged(); track b.id) {
            <tr>
              <td><input type="checkbox" [checked]="selected().has(b.id)" (change)="toggle(b.id, $any($event.target).checked)" /></td>
              <td>{{ b.kode }}</td><td>{{ b.nama }}</td><td>{{ b.kategoriNama }}</td>
              <td class="num">{{ b.harga | currency:'IDR':'symbol':'1.0-0':'id-ID' }}</td>
              @if (showActions()) {
                <td class="actions">
                  @if (priv()?.update) { <button class="btn sm" (click)="edit(b)">Edit</button> }
                  @if (priv()?.delete) { <button class="btn sm danger" (click)="remove(b)">Hapus</button> }
                </td>
              }
            </tr>
          } @empty { <tr><td [attr.colspan]="showActions() ? 6 : 5">Belum ada data barang.</td></tr> }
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
export class MasterBarang {
  private auth = inject(AuthService);
  private service = inject(PenjualanService);
  protected priv = computed(() => this.auth.privilegeFor('/barang'));
  protected showActions = computed(() => !!(this.priv()?.update || this.priv()?.delete));
  protected items = signal<Barang[]>([]);
  protected kategori = signal<Kategori[]>([]);
  protected form = signal<BarangForm | null>(null);
  protected editingId = signal<number | null>(null);
  protected error = signal('');
  protected search = signal('');
  protected filterKategori = signal(0);
  protected sortKey = signal<BarangSortKey>('kode');
  protected sortAsc = signal(true);
  protected page = signal(1);
  protected pageSize = 5;
  protected selected = signal<Set<number>>(new Set());

  protected filtered = computed(() => {
    const search = this.search().toLowerCase();
    return this.items()
      .filter(b => !this.filterKategori() || b.kategoriId === this.filterKategori())
      .filter(b => !search || b.kode.toLowerCase().includes(search) || b.nama.toLowerCase().includes(search))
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

  constructor() { void this.load(); }

  protected async load() {
    try {
      this.error.set('');
      this.kategori.set(await this.service.kategoriList());
      this.items.set(await this.service.barangList());
    } catch (e) { this.error.set(errorMessage(e)); }
  }

  protected add() { this.editingId.set(null); this.form.set({ kode: '', nama: '', kategoriId: null, harga: 0 }); }
  protected edit(b: Barang) { this.editingId.set(b.id); this.form.set({ kode: b.kode, nama: b.nama, kategoriId: b.kategoriId, harga: b.harga }); }

  protected async save(f: BarangForm) {
    if (!f.kode.trim() || !f.nama.trim() || !f.kategoriId) { this.error.set('Kode, nama, dan kategori wajib diisi.'); return; }
    try {
      this.editingId()
        ? await this.service.barangUpdate(this.editingId()!, f)
        : await this.service.barangCreate(f);
      this.form.set(null);
      await this.load();
    } catch (e) { this.error.set(errorMessage(e)); }
  }

  protected async remove(b: Barang) {
    if (!confirm(`Hapus barang "${b.nama}"?`)) return;
    try { await this.service.barangDelete(b.id); await this.load(); }
    catch (e) { this.error.set(errorMessage(e)); }
  }

  protected async bulkDelete() {
    const ids = [...this.selected()];
    if (!ids.length || !confirm(`Hapus ${ids.length} barang terpilih?`)) return;
    try { await this.service.barangBulkDelete(ids); this.selected.set(new Set()); await this.load(); }
    catch (e) { this.error.set(errorMessage(e)); }
  }

  protected sort(key: BarangSortKey) {
    if (this.sortKey() === key) this.sortAsc.update(ascending => !ascending);
    else { this.sortKey.set(key); this.sortAsc.set(true); }
  }
  protected sortIcon(key: BarangSortKey) { return this.sortKey() !== key ? '' : (this.sortAsc() ? '▲' : '▼'); }
  protected toggle(id: number, checked: boolean) { const s = new Set(this.selected()); checked ? s.add(id) : s.delete(id); this.selected.set(s); }
  protected toggleAll(checked: boolean) { const s = new Set(this.selected()); this.paged().forEach(x => checked ? s.add(x.id) : s.delete(x.id)); this.selected.set(s); }
}
