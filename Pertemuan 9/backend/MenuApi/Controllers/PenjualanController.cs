using MenuApi.Data;
using MenuApi.Models;
using MenuApi.Security;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MenuApi.Controllers;

[ApiController]
[Authorize]
[Route("api/penjualan")]
public class PenjualanController(AppDbContext db) : ControllerBase
{
    private const string Menu = "/penjualan";
    private static readonly string[] PaymentMethods = ["Tunai", "Transfer", "QRIS"];

    [HttpGet, RequirePrivilege(Menu, PrivilegeAction.Read)]
    public async Task<ActionResult<List<PenjualanView>>> List()
    {
        var headers = await db.Penjualan.OrderByDescending(p => p.Tanggal).ThenByDescending(p => p.Id).ToListAsync();
        var ids = headers.Select(p => p.Id).ToList();
        var details = await (from d in db.PenjualanDetail
                             join b in db.Barang on d.BarangId equals b.Id
                             where ids.Contains(d.PenjualanId)
                             orderby d.Id
                             select new
                             {
                                 d.PenjualanId,
                                 Detail = new PenjualanDetailView(d.Id, d.BarangId, b.Kode, b.Nama, d.Qty, d.Harga, d.SubtotalItem)
                             }).ToListAsync();
        var detailsBySale = details
            .GroupBy(item => item.PenjualanId)
            .ToDictionary(group => group.Key, group => group.Select(item => item.Detail).ToList());
        var result = new List<PenjualanView>();
        foreach (var h in headers)
        {
            detailsBySale.TryGetValue(h.Id, out var detail);
            result.Add(new PenjualanView(h.Id, h.NoTransaksi, h.Tanggal, h.Customer, h.MetodePembayaran, h.Subtotal, h.PpnPersen, h.Ppn, h.Total, detail ?? []));
        }
        return result;
    }

    [HttpGet("{id:int}"), RequirePrivilege(Menu, PrivilegeAction.Read)]
    public async Task<ActionResult<PenjualanView>> Get(int id)
    {
        var h = await db.Penjualan.FindAsync(id);
        if (h == null) return NotFound();
        var detail = await DetailView(id);
        return new PenjualanView(h.Id, h.NoTransaksi, h.Tanggal, h.Customer, h.MetodePembayaran, h.Subtotal, h.PpnPersen, h.Ppn, h.Total, detail);
    }

    [HttpPost, RequirePrivilege(Menu, PrivilegeAction.Create)]
    public async Task<ActionResult<PenjualanView>> Create(PenjualanDto dto)
    {
        var validation = await Validate(dto);
        if (validation != null) return validation;
        await using var tx = await db.Database.BeginTransactionAsync();
        var tanggal = dto.Tanggal == default ? DateTime.Today : dto.Tanggal;
        var no = await GenerateNoTransaksi(tanggal);
        var h = new Penjualan
        {
            NoTransaksi = no,
            Tanggal = tanggal,
            Customer = dto.Customer.Trim(),
            MetodePembayaran = dto.MetodePembayaran.Trim(),
            PpnPersen = dto.PpnPersen
        };
        db.Penjualan.Add(h);
        await db.SaveChangesAsync();
        await AddDetails(h, dto.Detail);
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return await Get(h.Id);
    }

    [HttpPut("{id:int}"), RequirePrivilege(Menu, PrivilegeAction.Update)]
    public async Task<ActionResult<PenjualanView>> Update(int id, PenjualanDto dto)
    {
        var validation = await Validate(dto);
        if (validation != null) return validation;
        var h = await db.Penjualan.FindAsync(id);
        if (h == null) return NotFound();
        await using var tx = await db.Database.BeginTransactionAsync();
        var oldDetails = await db.PenjualanDetail.Where(d => d.PenjualanId == id).ToListAsync();
        db.PenjualanDetail.RemoveRange(oldDetails);
        h.Tanggal = dto.Tanggal == default ? h.Tanggal : dto.Tanggal;
        h.Customer = dto.Customer.Trim();
        h.MetodePembayaran = dto.MetodePembayaran.Trim();
        h.PpnPersen = dto.PpnPersen;
        await AddDetails(h, dto.Detail);
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return NoContent();
    }

    [HttpDelete("{id:int}"), RequirePrivilege(Menu, PrivilegeAction.Delete)]
    public async Task<IActionResult> Delete(int id)
    {
        var h = await db.Penjualan.FindAsync(id);
        if (h == null) return NotFound();
        await using var tx = await db.Database.BeginTransactionAsync();
        var details = await db.PenjualanDetail.Where(d => d.PenjualanId == id).ToListAsync();
        db.PenjualanDetail.RemoveRange(details);
        await db.SaveChangesAsync();
        db.Penjualan.Remove(h);
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return NoContent();
    }

    [HttpPost("bulk-delete"), RequirePrivilege(Menu, PrivilegeAction.Delete)]
    public async Task<IActionResult> BulkDelete(BulkDeleteRequest request)
    {
        if (request.Ids == null || request.Ids.Count == 0)
            return BadRequest(new { message = "Tidak ada data yang dipilih." });
        await using var tx = await db.Database.BeginTransactionAsync();
        var details = await db.PenjualanDetail.Where(d => request.Ids.Contains(d.PenjualanId)).ToListAsync();
        db.PenjualanDetail.RemoveRange(details);
        await db.SaveChangesAsync();
        var headers = await db.Penjualan.Where(p => request.Ids.Contains(p.Id)).ToListAsync();
        db.Penjualan.RemoveRange(headers);
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return Ok(new { deleted = headers.Count });
    }

    private async Task<ActionResult<PenjualanView>?> Validate(PenjualanDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Customer)) return BadRequest(new { message = "Customer wajib diisi." });
        if (dto.PpnPersen < 0 || dto.PpnPersen > 100) return BadRequest(new { message = "PPN harus antara 0 sampai 100%." });
        if (string.IsNullOrWhiteSpace(dto.MetodePembayaran) ||
            !PaymentMethods.Contains(dto.MetodePembayaran.Trim(), StringComparer.OrdinalIgnoreCase))
            return BadRequest(new { message = "Metode pembayaran harus Tunai, Transfer, atau QRIS." });
        if (dto.Detail == null || dto.Detail.Count == 0) return BadRequest(new { message = "Minimal satu item penjualan." });
        if (dto.Detail.Any(d => d.BarangId <= 0)) return BadRequest(new { message = "Semua barang wajib dipilih." });
        if (dto.Detail.Any(d => d.Qty <= 0)) return BadRequest(new { message = "Qty harus lebih dari 0." });
        var ids = dto.Detail.Select(d => d.BarangId).Distinct().ToList();
        if (await db.Barang.CountAsync(b => ids.Contains(b.Id)) != ids.Count)
            return BadRequest(new { message = "Ada barang yang tidak ditemukan." });
        return null;
    }

    private async Task AddDetails(Penjualan h, List<PenjualanDetailInput> inputs)
    {
        decimal subtotal = 0;
        foreach (var input in inputs)
        {
            var barang = await db.Barang.FindAsync(input.BarangId)
                ?? throw new InvalidOperationException("Barang tidak ditemukan.");
            var itemSubtotal = barang.Harga * input.Qty;
            subtotal += itemSubtotal;
            db.PenjualanDetail.Add(new PenjualanDetail
            {
                PenjualanId = h.Id,
                BarangId = barang.Id,
                Qty = input.Qty,
                Harga = barang.Harga,
                SubtotalItem = itemSubtotal
            });
        }
        h.Subtotal = subtotal;
        h.Ppn = subtotal * h.PpnPersen / 100;
        h.Total = h.Subtotal + h.Ppn;
    }

    private async Task<string> GenerateNoTransaksi(DateTime tanggal)
    {
        var prefix = $"TRX-{tanggal:yyyyMMdd}-";
        var last = await db.Penjualan
            .Where(p => p.NoTransaksi.StartsWith(prefix))
            .OrderByDescending(p => p.NoTransaksi)
            .Select(p => p.NoTransaksi)
            .FirstOrDefaultAsync();
        var number = 1;
        if (last != null && int.TryParse(last[(last.LastIndexOf('-') + 1)..], out var lastNumber))
            number = lastNumber + 1;
        return prefix + number.ToString("0000");
    }

    private async Task<List<PenjualanDetailView>> DetailView(int penjualanId) =>
        await (from d in db.PenjualanDetail
               join b in db.Barang on d.BarangId equals b.Id
               where d.PenjualanId == penjualanId
               orderby d.Id
               select new PenjualanDetailView(d.Id, d.BarangId, b.Kode, b.Nama, d.Qty, d.Harga, d.SubtotalItem)).ToListAsync();
}
