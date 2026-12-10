import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';

/** Kerangka halaman: sidebar berisi menu dinamis (parent -> child) dari database. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="app-wrapper sidebar-expand-lg" [attr.data-bs-theme]="darkMode() ? 'dark' : 'light'" [class.sidebar-collapse]="sidebarCollapsed()" [class.sidebar-open]="sidebarOpen()">
      <nav class="app-header navbar navbar-expand bg-body border-bottom">
        <div class="container-fluid">
          <ul class="navbar-nav">
            <li class="nav-item">
              <button type="button" class="nav-link" aria-label="Tampilkan atau sembunyikan menu" (click)="toggleSidebar()">☰</button>
            </li>
            <li class="nav-item d-flex align-items-center topbar-title">
              <div><strong>Dashboard Toko</strong><small>Kelola transaksi dan data master</small></div>
            </li>
          </ul>
          <ul class="navbar-nav ms-auto align-items-center">
            <li class="nav-item">
              <button type="button" class="nav-link" [attr.aria-label]="darkMode() ? 'Gunakan tema terang' : 'Gunakan tema gelap'" (click)="toggleTheme()">
                {{ darkMode() ? '☼' : '☾' }}
              </button>
            </li>
            <li class="nav-item user-area">
              <div class="avatar">{{ auth.user()?.fullName?.charAt(0) }}</div>
              <div><strong>{{ auth.user()?.fullName }}</strong><small>{{ auth.user()?.username }}</small></div>
            </li>
            <li class="nav-item"><button class="btn logout" (click)="auth.logout()">Keluar</button></li>
          </ul>
        </div>
      </nav>

      <aside class="app-sidebar bg-body-secondary shadow" data-bs-theme="dark">
        <div class="sidebar-brand">
          <a routerLink="/" class="brand-link">
            <span class="brand-mark">ST</span>
            <span class="brand-text"><strong>Sistem Toko</strong><small>Panel Operasional</small></span>
          </a>
        </div>
        <div class="sidebar-wrapper">
          <nav class="mt-2" aria-label="Menu utama">
            <ul class="nav sidebar-menu flex-column">
              <li class="nav-item">
                <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" class="nav-link" (click)="closeSidebarOnMobile()">
                  <span class="nav-icon">⌂</span><p>Beranda</p>
                </a>
              </li>
          @for (m of auth.menus(); track m.id) {
            @if (m.url === '#') {
              <li class="nav-item" [class.menu-open]="isMenuOpen(m.id)">
                <button type="button" class="nav-link" (click)="toggleMenu(m.id)" [attr.aria-expanded]="isMenuOpen(m.id)">
                  <span class="nav-icon">▸</span><p>{{ m.name }}<span class="nav-arrow">›</span></p>
                </button>
                <ul class="nav nav-treeview" [hidden]="!isMenuOpen(m.id)">
                    @for (c of m.children; track c.id) {
                      <li class="nav-item">
                        <a [routerLink]="c.url" routerLinkActive="active" class="nav-link" (click)="closeSidebarOnMobile()">
                          <span class="nav-icon">◦</span><p>{{ c.name }}</p>
                        </a>
                      </li>
                    }
                </ul>
              </li>
            } @else {
              <li class="nav-item">
                <a [routerLink]="m.url" routerLinkActive="active" class="nav-link" (click)="closeSidebarOnMobile()"><span class="nav-icon">◦</span><p>{{ m.name }}</p></a>
              </li>
            }
          }
            </ul>
          </nav>
        </div>
      </aside>

      @if (sidebarOpen()) {
        <div class="sidebar-overlay" (click)="sidebarOpen.set(false)"></div>
      }

      <main class="app-main">
        <div class="app-content">
          <div class="container-fluid px-3 px-lg-4">
          <router-outlet />
          </div>
        </div>
      </main>
      <footer class="app-footer"><strong>Sistem Toko</strong><span class="ms-auto">Transaksi Penjualan</span></footer>
    </div>
  `,
})
export class Shell {
  protected auth = inject(AuthService);
  private collapsedMenus = signal<Set<number>>(new Set());
  protected sidebarCollapsed = signal(false);
  protected sidebarOpen = signal(false);
  protected darkMode = signal(true);

  protected toggleSidebar() {
    if (window.matchMedia('(min-width: 992px)').matches) {
      this.sidebarCollapsed.update(value => !value);
    } else {
      this.sidebarOpen.update(value => !value);
    }
  }

  protected toggleTheme() {
    this.darkMode.update(value => !value);
  }

  protected closeSidebarOnMobile() {
    if (window.matchMedia('(max-width: 991.98px)').matches) {
      this.sidebarOpen.set(false);
    }
  }

  protected isMenuOpen(id: number) {
    return !this.collapsedMenus().has(id);
  }

  protected toggleMenu(id: number) {
    this.collapsedMenus.update(collapsed => {
      const next = new Set(collapsed);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }
}
