import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  template: `
    <h1>Selamat datang, {{ auth.user()?.fullName }}</h1>
    <p>Kelola data dan transaksi penjualan dari menu berikut.</p>

    <div class="row g-3 mb-4">
      @if (auth.privilegeFor('/barang')?.read) {
        <div class="col-md-4">
          <div class="small-box text-bg-primary">
            <div class="inner"><h3>Master Barang</h3><p>CRUD, filter, sorting, dan bulk delete</p></div>
            <a routerLink="/barang" class="small-box-footer">Kelola barang <span class="float-end">›</span></a>
          </div>
        </div>
      }
      @if (auth.privilegeFor('/penjualan')?.read) {
        <div class="col-md-4">
          <div class="small-box text-bg-success">
            <div class="inner"><h3>Daftar Penjualan</h3><p>Cari, urutkan, lihat detail, dan hapus transaksi</p></div>
            <a routerLink="/penjualan" class="small-box-footer">Lihat transaksi <span class="float-end">›</span></a>
          </div>
        </div>
      }
      @if (auth.privilegeFor('/penjualan/form')?.create) {
        <div class="col-md-4">
          <div class="small-box text-bg-warning">
            <div class="inner"><h3>Transaksi Baru</h3><p>Dropdown bertingkat dan PPN otomatis 2,5%</p></div>
            <a routerLink="/penjualan/form" class="small-box-footer">Buat transaksi <span class="float-end">›</span></a>
          </div>
        </div>
      }
    </div>

    <h2 class="h5">Hak akses menu</h2>
    <p>Berikut hak akses Anda pada setiap menu:</p>

    <div class="card">
      <table>
        <thead>
          <tr><th>Menu</th><th>Read</th><th>Create</th><th>Update</th><th>Delete</th></tr>
        </thead>
        <tbody>
          @for (m of auth.menus(); track m.id) {
            @if (m.url === '#') {
              <tr class="group"><td colspan="5">{{ m.name }}</td></tr>
              @for (c of m.children; track c.id) {
                <tr>
                  <td class="indent">{{ c.name }}</td>
                  <td>{{ c.privilege?.read ? '✔' : '–' }}</td>
                  <td>{{ c.privilege?.create ? '✔' : '–' }}</td>
                  <td>{{ c.privilege?.update ? '✔' : '–' }}</td>
                  <td>{{ c.privilege?.delete ? '✔' : '–' }}</td>
                </tr>
              }
            }
          } @empty {
            <tr><td colspan="5">Belum ada menu yang dapat diakses.</td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class Home {
  protected auth = inject(AuthService);
}
