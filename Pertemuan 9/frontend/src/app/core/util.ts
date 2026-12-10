import { HttpErrorResponse } from '@angular/common/http';

/** Ubah error HTTP menjadi pesan yang ramah untuk ditampilkan. */
export function errorMessage(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) return 'Tidak dapat terhubung ke server.';
    if (e.status === 403) return 'Anda tidak memiliki hak akses untuk aksi ini.';
    const message = e.error?.message ?? e.error?.detail ?? e.error?.title;
    if (typeof message === 'string' && message.trim()) return message;
    if (e.status >= 500) return `Server gagal memproses permintaan (HTTP ${e.status}). Periksa log backend.`;
    if (e.status) return `Permintaan gagal (HTTP ${e.status}).`;
  }
  return 'Terjadi kesalahan.';
}
