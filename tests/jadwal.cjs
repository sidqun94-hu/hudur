/* Uji mengganti seluruh jadwal. Data fiktif. node tests/jadwal.cjs */
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const utama = !!process.env.UTAMA, hal = utama ? 'index.html' : 'hudur.html'; /* UTAMA=1 menguji versi utama */
const akar = utama ? path.join(__dirname, '..') : path.join(__dirname, '..', 'uji15'), mime = { '.css': 'text/css', '.js': 'application/javascript', '.html': 'text/html', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, s) => { const f = new URL(q.url, 'http://x').pathname.slice(1) || hal; if (!/^(fonts\/)?[\w.-]+$/.test(f) || !fs.existsSync(path.join(akar, f))) return s.writeHead(404).end(); s.setHeader('Content-Type', mime[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(path.join(akar, f)).pipe(s); });
(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ channel: 'chrome' }), errors = [];
  try {
    const p = await b.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
    await p.clock.setFixedTime(new Date('2027-01-20T03:00:00Z')); p.setDefaultTimeout(6000); p.on('pageerror', (e) => errors.push(e.message));
    const snap = async (n) => { if (process.env.SNAP) { await p.evaluate(() => { document.querySelector('#toast').classList.remove('on'); return document.fonts.ready; }); await p.waitForTimeout(600); await p.screenshot({ path: path.resolve(process.env.SNAP, n + '.png') }); } }, tutup = () => p.waitForFunction(() => !Sheet.open);
    await p.goto('http://127.0.0.1:' + server.address().port + '/' + hal); await p.waitForSelector('#welcome:not([hidden])');
    await p.evaluate(async () => {
      await tutupSambutan(); const sl = (h, a) => [{ h, mulai: a, selesai: '' }]; S.kelas = [['10.2', 'Fikih', sl(6, '09:40').concat(sl(2, '09:40'))], ['10.3', 'Fikih', sl(3, '10:30')], ['10.4', 'Fikih', sl(1, '12:50')], ['11.1', 'Fikih', sl(1, '07:30')], ['12.4', 'Falak', sl(6, '07:30')], ['11.4', 'Falak', sl(2, '13:40')], ['11.4', 'Fikih', sl(4, '13:40')], ['10.5', 'Falak', []]].map(([nama, mapel, jadwal], i) => ({ id: 'k' + i, nama, mapel, jadwal, hari: jadwal.map((x) => x.h), jam: jadwal[0]?.mulai || '', urut: i }));
      S.siswa = [{ id: 'm0', kelasId: 'k0', nama: 'Ahmad', nis: '1', no: 1 }]; await DB.taruh('kelas', S.kelas); await DB.taruh('siswa', S.siswa); go('jadwal');
    });
    await p.waitForSelector('#splash', { state: 'detached' });
    const TEKS = 'Sabtu 10.2 Fikih 08.35-09.55\nAhad 10.3 Fikih 07.15-08.35\nSenin 11.1 Fikih 07.15-08.35\nSelasa 12.4 Falak 07.15-08.35\nSelasa 11.4 Falak 11.35-12.55\nRabu 10.5 Falak 11.35-12.55\nKamis 10.4 Fikih 10.15-11.35';
    const jd = () => p.evaluate(async () => Object.fromEntries((await DB.semua('kelas')).map((k) => [k.nama + ' ' + k.mapel, k.jadwal.map((x) => x.h + ' ' + x.mulai + '-' + x.selesai).join()]))), lama = await jd();
    /* lewat tombol; isi awal = jadwal sekarang */
    await p.click('[data-act=jadwalGanti]'); assert.match(await p.inputValue('#jg-t'), /^Sabtu 12\.4 Falak 07\.30\nSabtu 10\.2/); assert.equal(await p.isDisabled('#jg-ok'), true); await p.fill('#jg-t', 'Senin 9.9 Fikih 07.15-08.35'); assert.match(await p.innerText('#jg-h'), /kelasnya belum ada/); await p.fill('#jg-t', 'Senin 10.2 Fikih 08.35-07.15\n10.3 <i>x</i>'); assert.match(await p.innerText('#jg-h'), /jam tidak sah[\s\S]*jam belum lengkap/); assert.equal(await p.locator('#jg-h i').count(), 0);
    await p.fill('#jg-t', 'Senin 10.2 Fikih 07.15-08.35\nSenin 10.3 Fikih 08.00-09.00'); assert.match(await p.innerText('#jg-h'), /Jam bertabrakan: Senin 08\.00 kelas 10\.3/); await p.evaluate(() => Sheet.close()); assert.deepEqual(await jd(), lama);
    /* lewat tautan, pada aplikasi yang baru dibuka dan yang sedang terbuka */
    const alamat = 'http://127.0.0.1:' + server.address().port + '/' + hal, tautan = '#jadwal=' + encodeURIComponent(TEKS);
    await p.goto('about:blank'); await p.goto(alamat + tautan); await p.waitForSelector('#jg-t'); assert.equal(await p.inputValue('#jg-t'), TEKS); assert.equal(await p.evaluate(() => location.hash), ''); assert.deepEqual(await jd(), lama, 'membuka tautan tidak menyimpan apa pun');
    assert.match(await p.innerText('#jg-h'), /7 sesi per pekan[\s\S]*Jadwalnya dikosongkan[\s\S]*11\.4 Fikih/i); await snap('jadwal-ganti'); await p.evaluate(() => Sheet.close()); await p.evaluate((h) => { location.hash = h; }, tautan); await p.waitForSelector('#jg-t');
    /* gagal simpan lalu berhasil */
    await p.evaluate(() => { window.__put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function () { throw Error('Simulasi gagal'); }; }); await p.click('#jg-ok'); await p.waitForFunction(() => /Gagal disimpan/.test(document.querySelector('#toast').textContent)); assert.match(await p.evaluate(() => teksJadwal()), /12\.50/); await p.evaluate(() => { IDBObjectStore.prototype.put = window.__put; });
    await p.click('#jg-ok'); await p.waitForFunction(() => !Sheet.open);
    assert.deepEqual(await jd(), { '10.2 Fikih': '6 08:35-09:55', '10.3 Fikih': '0 07:15-08:35', '10.4 Fikih': '4 10:15-11:35', '11.1 Fikih': '1 07:15-08:35', '12.4 Falak': '2 07:15-08:35', '11.4 Falak': '2 11:35-12:55', '11.4 Fikih': '', '10.5 Falak': '3 11:35-12:55' });
    assert.equal(await p.evaluate(() => S.siswa.length), 1); await snap('jadwal-baru'); assert.equal(await p.evaluate(() => jadwalBerikut().k.nama), '10.5', 'Rabu 20 Januari pukul 10.00: berikutnya 10.5');
    await p.click('[data-act=jadwalUrung]'); await p.waitForFunction(() => !U.jadwalLama); assert.deepEqual(Object.entries(await jd()).map((x) => x[1].split(',').sort().join()), Object.entries(lama).map((x) => x[1].split(',').sort().join()));
    /* tombol Tempel: isi papan klip menggantikan jadwal lama; ditolak peramban: isian terpilih */
    await p.evaluate((t) => { window.__k = t; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { readText: async () => { if (window.__k == null) throw Error('ditolak'); return window.__k; } } }); jadwalGanti(); }, TEKS); await p.waitForSelector('#jg-t'); assert.ok(await p.evaluate(() => +getComputedStyle(document.querySelector('#jg-ok')).opacity < .6)); await p.click('#jg-p'); await p.waitForSelector('#jg-ok:not([disabled])'); assert.equal(await p.inputValue('#jg-t'), TEKS);
    await p.evaluate(() => { window.__k = null; }); await p.click('#jg-p'); await p.waitForFunction(() => /Isian sudah terpilih/.test(document.querySelector('#toast').textContent)); assert.equal(await p.evaluate(() => { const t = document.querySelector('#jg-t'); return t.selectionEnd - t.selectionStart === t.value.length; }), true); await p.evaluate(() => Sheet.close());
    /* mapel lain di kelas yang sama tidak boleh tertukar */
    assert.deepEqual(await p.evaluate(() => ['Selasa 10.2 Khitobah 11.35-12.55', 'Selasa 10.2 11.35-12.55', 'Selasa 11.4 11.35-12.55'].map((t) => { const r = rencanaJadwal(t); return r.semua.length + ' ' + r.salah.join(); })), ['0 Selasa 10.2 Khitobah 11.35-12.55 (mapel ini belum ada di kelas 10.2, yang ada: Fikih)', '1 ', '0 Selasa 11.4 11.35-12.55 (sebutkan mapelnya)']);
    /* nama hari sebagai judul dan hari Minggu */
    assert.deepEqual(await p.evaluate(() => rencanaJadwal('Minggu:\n- 10.3, Fikih (7:15 s.d. 8:35)\nSelasa\n11.4 Falak 11:35 – 12:55').semua.map((o) => o.k.id + o.x.h + o.x.mulai)), ['k1007:15', 'k5211:35']);
    for (const w of [320, 360, 1280]) { await p.setViewportSize({ width: w, height: 800 }); await p.evaluate(() => go('jadwal')); assert.ok(await p.evaluate(() => { const e = document.querySelector('#jadwal-scroll'); return e.scrollWidth <= e.clientWidth; }), 'lebar ' + w); }
    assert.deepEqual(errors, []); console.log('OK: ganti jadwal lewat tombol dan tautan, salah tulis, bentrok, gagal simpan, urungkan, lebar layar');
  } finally { await b.close(); server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
