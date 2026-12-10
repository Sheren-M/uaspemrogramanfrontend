import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL } from './config';
import { Barang, BarangForm, Kategori, Penjualan, PenjualanForm } from './penjualan.models';

@Injectable({ providedIn: 'root' })
export class PenjualanService {
  private http = inject(HttpClient);

  kategoriList() {
    return firstValueFrom(this.http.get<Kategori[]>(`${API_URL}/categories`));
  }

  barangList(kategoriId?: number) {
    let params = new HttpParams();
    if (kategoriId) params = params.set('kategoriId', kategoriId);
    return firstValueFrom(this.http.get<Barang[]>(`${API_URL}/barang`, { params }));
  }

  barangCreate(dto: BarangForm) {
    return firstValueFrom(this.http.post<Barang>(`${API_URL}/barang`, dto));
  }

  barangUpdate(id: number, dto: BarangForm) {
    return firstValueFrom(this.http.put(`${API_URL}/barang/${id}`, dto));
  }

  barangDelete(id: number) {
    return firstValueFrom(this.http.delete(`${API_URL}/barang/${id}`));
  }

  barangBulkDelete(ids: number[]) {
    return firstValueFrom(this.http.post(`${API_URL}/barang/bulk-delete`, { ids }));
  }

  penjualanList() {
    return firstValueFrom(this.http.get<Penjualan[]>(`${API_URL}/penjualan`));
  }

  penjualanGet(id: number) {
    return firstValueFrom(this.http.get<Penjualan>(`${API_URL}/penjualan/${id}`));
  }

  penjualanCreate(dto: PenjualanForm) {
    return firstValueFrom(this.http.post<Penjualan>(`${API_URL}/penjualan`, dto));
  }

  penjualanUpdate(id: number, dto: PenjualanForm) {
    return firstValueFrom(this.http.put(`${API_URL}/penjualan/${id}`, dto));
  }

  penjualanDelete(id: number) {
    return firstValueFrom(this.http.delete(`${API_URL}/penjualan/${id}`));
  }

  penjualanBulkDelete(ids: number[]) {
    return firstValueFrom(this.http.post(`${API_URL}/penjualan/bulk-delete`, { ids }));
  }
}
