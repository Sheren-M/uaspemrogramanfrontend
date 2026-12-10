using MenuApi.Data;
using MenuApi.Models;
using MenuApi.Security;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MenuApi.Controllers;

[ApiController]
[Authorize]
[Route("api/barang")]
public class BarangController(AppDbContext db) : ControllerBase
{
    private const string Menu = "/barang";

    [HttpGet, RequirePrivilege(Menu, PrivilegeAction.Read)]
    public async Task<ActionResult<List<BarangView>>> List([FromQuery] int? kategoriId)
    {
        var barangQuery = db.Barang.AsQueryable();
        if (kategoriId.HasValue)
            barangQuery = barangQuery.Where(b => b.KategoriId == kategoriId.Value);
        var query = from b in barangQuery.OrderBy(b => b.Kode)
                    join k in db.Categories on b.KategoriId equals k.Id
                    select new BarangView(b.Id, b.Kode, b.Nama, b.KategoriId, k.Name, b.Harga);
        return await query.ToListAsync();
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<BarangView>> Get(int id)
    {
        var item = await (from b in db.Barang
                          join k in db.Categories on b.KategoriId equals k.Id
                          where b.Id == id
                          select new BarangView(b.Id, b.Kode, b.Nama, b.KategoriId, k.Name, b.Harga)).FirstOrDefaultAsync();
        return item == null ? NotFound() : item;
    }

    [HttpPost, RequirePrivilege(Menu, PrivilegeAction.Create)]
    public async Task<ActionResult<BarangView>> Create(BarangDto dto)
    {
        var validation = await Validate(dto);
        if (validation != null) return validation;
        var kode = dto.Kode.Trim();
        if (await db.Barang.AnyAsync(b => b.Kode == kode))
            return BadRequest(new { message = "Kode barang sudah digunakan." });
        var barang = new Barang { Kode = kode, Nama = dto.Nama.Trim(), KategoriId = dto.KategoriId, Harga = dto.Harga };
        db.Barang.Add(barang);
        await db.SaveChangesAsync();
        return await GetView(barang.Id);
    }

    [HttpPut("{id:int}"), RequirePrivilege(Menu, PrivilegeAction.Update)]
    public async Task<ActionResult<BarangView>> Update(int id, BarangDto dto)
    {
        var validation = await Validate(dto);
        if (validation != null) return validation;
        var barang = await db.Barang.FindAsync(id);
        if (barang == null) return NotFound();
        var kode = dto.Kode.Trim();
        if (await db.Barang.AnyAsync(b => b.Id != id && b.Kode == kode))
            return BadRequest(new { message = "Kode barang sudah digunakan." });
        barang.Kode = kode;
        barang.Nama = dto.Nama.Trim();
        barang.KategoriId = dto.KategoriId;
        barang.Harga = dto.Harga;
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:int}"), RequirePrivilege(Menu, PrivilegeAction.Delete)]
    public async Task<IActionResult> Delete(int id)
    {
        var barang = await db.Barang.FindAsync(id);
        if (barang == null) return NotFound();
        if (await db.PenjualanDetail.AnyAsync(d => d.BarangId == id))
            return Conflict(new { message = $"Barang \"{barang.Kode}\" tidak dapat dihapus karena sudah digunakan pada transaksi penjualan." });
        db.Barang.Remove(barang);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("bulk-delete"), RequirePrivilege(Menu, PrivilegeAction.Delete)]
    public async Task<IActionResult> BulkDelete(BulkDeleteRequest request)
    {
        if (request.Ids == null || request.Ids.Count == 0)
            return BadRequest(new { message = "Tidak ada data yang dipilih." });
        var usedCodes = await (from b in db.Barang
                               join d in db.PenjualanDetail on b.Id equals d.BarangId
                               where request.Ids.Contains(b.Id)
                               select b.Kode).Distinct().ToListAsync();
        if (usedCodes.Count > 0)
            return Conflict(new { message = $"Barang berikut sudah digunakan pada transaksi penjualan dan tidak dapat dihapus: {string.Join(", ", usedCodes)}." });
        await using var tx = await db.Database.BeginTransactionAsync();
        var items = await db.Barang.Where(b => request.Ids.Contains(b.Id)).ToListAsync();
        db.Barang.RemoveRange(items);
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return Ok(new { deleted = items.Count });
    }

    private async Task<ActionResult<BarangView>?> Validate(BarangDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Kode)) return BadRequest(new { message = "Kode barang wajib diisi." });
        if (string.IsNullOrWhiteSpace(dto.Nama)) return BadRequest(new { message = "Nama barang wajib diisi." });
        if (dto.Harga < 0) return BadRequest(new { message = "Harga tidak boleh negatif." });
        if (!await db.Categories.AnyAsync(k => k.Id == dto.KategoriId))
            return BadRequest(new { message = "Kategori tidak valid." });
        return null;
    }

    private async Task<ActionResult<BarangView>> GetView(int id)
    {
        var item = await (from b in db.Barang
                          join k in db.Categories on b.KategoriId equals k.Id
                          where b.Id == id
                          select new BarangView(b.Id, b.Kode, b.Nama, b.KategoriId, k.Name, b.Harga)).FirstAsync();
        return item;
    }
}
