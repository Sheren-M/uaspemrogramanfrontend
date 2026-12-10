import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Penjualan } from '../core/penjualan.models';
import { PenjualanService } from '../core/penjualan.service';
import { errorMessage } from '../core/util';

@Component({
  selector: 'app-struk-penjualan',
  imports: [CommonModule],
  template: `
    @if (error()) { <div class="alert">{{ error() }}</div> }
    @if (sale(); as p) {
      <div class="page-head no-print">
        <h1>Struk Penjualan</h1>
        <div class="actions">
          <button type="button" class="btn" (click)="back()">Kembali</button>
          <button type="button" class="btn primary" (click)="print()">Cetak Struk</button>
        </div>
      </div>

      <article class="card receipt">
        <header class="receipt-header">
          <div class="brand-mark">ST</div>
          <h1>Sistem Toko</h1>
          <p>Struk Transaksi Penjualan</p>
        </header>

        <div class="receipt-meta">
          <div><span>No. Transaksi</span><strong>{{ p.noTransaksi }}</strong></div>
          <div><span>Tanggal</span><strong>{{ p.tanggal | date:'dd/MM/yyyy HH:mm' }}</strong></div>
          <div><span>Customer</span><strong>{{ p.customer }}</strong></div>
          <div><span>Pembayaran</span><strong>{{ p.metodePembayaran }}</strong></div>
        </div>

        <table class="receipt-table">
          <thead><tr><th>Barang</th><th class="num">Qty</th><th class="num">Harga</th><th class="num">Subtotal</th></tr></thead>
          <tbody>
            @for (d of p.detail; track d.id) {
              <tr>
                <td>{{ d.namaBarang }}<small>{{ d.kode }}</small></td>
                <td class="num">{{ d.qty }}</td>
                <td class="num">{{ d.harga | currency:'IDR':'symbol':'1.0-0':'id-ID' }}</td>
                <td class="num">{{ d.subtotalItem | currency:'IDR':'symbol':'1.0-0':'id-ID' }}</td>
              </tr>
            }
          </tbody>
        </table>

        <div class="receipt-totals">
          <div><span>Subtotal</span><strong>{{ p.subtotal | currency:'IDR':'symbol':'1.0-0':'id-ID' }}</strong></div>
          <div><span>PPN ({{ p.ppnPersen | number:'1.0-2':'id-ID' }}%)</span><strong>{{ p.ppn | currency:'IDR':'symbol':'1.0-0':'id-ID' }}</strong></div>
          <div class="receipt-grand-total"><span>Total</span><strong>{{ p.total | currency:'IDR':'symbol':'1.0-0':'id-ID' }}</strong></div>
        </div>
        <p class="receipt-thanks">Terima kasih telah berbelanja.</p>
      </article>
    }
  `,
})
export class StrukPenjualan {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private service = inject(PenjualanService);

  protected sale = signal<Penjualan | null>(null);
  protected error = signal('');

  constructor() {
    const rawId = this.route.snapshot.paramMap.get('id');
    const id = Number(rawId);
    if (!rawId || !Number.isInteger(id) || id < 1) {
      this.error.set('ID transaksi tidak valid.');
    } else {
      void this.load(id);
    }
  }

  private async load(id: number) {
    try {
      this.error.set('');
      this.sale.set(await this.service.penjualanGet(id));
    } catch (e) {
      this.error.set(errorMessage(e));
    }
  }

  protected back() {
    void this.router.navigateByUrl('/penjualan');
  }

  protected print() {
    window.print();
  }
}
