/* Uji pendataan barang siswa di ruang wali kelas. Data fiktif. node tests/barang.cjs */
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
    const snap = async (n) => { if (process.env.SNAP) { await p.evaluate(() => { document.querySelector('#toast').classList.remove('on'); return document.fonts.ready; }); await p.waitForTimeout(600); await p.screenshot({ path: path.resolve(process.env.SNAP, n + '.png') }); } }, tutup = () => p.waitForFunction(() => !Sheet.open), db = () => p.evaluate(async () => (await DB.semua('meta')).filter((x) => x.k.startsWith('wg:')).map((x) => x.v));
    await p.goto('http://127.0.0.1:' + server.address().port + '/' + hal); await p.waitForSelector('#welcome:not([hidden])');
    await p.evaluate(async () => {
      await tutupSambutan(); S.kelas = [{ id: 'k1', nama: '11.4', mapel: 'Falak' }, { id: 'k2', nama: '10.1', mapel: 'Fikih' }]; S.set.waliKelas = 'k1'; S.set.nama = 'Guru Contoh'; saveSet();
      S.siswa = ['Ahmad', 'Bagas <i>x</i>', 'Citra', 'Dzaki', 'Fahmi'].map((nama, i) => ({ id: 'm' + i, kelasId: 'k1', nama, nis: '001' + i, no: i + 1 }));
      await DB.taruh('kelas', S.kelas); await DB.taruh('siswa', S.siswa); go('home'); waliBuka();
    });
    await p.waitForSelector('#splash', { state: 'detached' });
    await p.click('[data-act=waliTab][data-v=barang]'); await p.click('.empty [data-act=barangBaru]');
    /* satu barang, beberapa siswa, keterangan per siswa */
    assert.equal(await p.isDisabled('#br-ok'), true); await p.click('[data-bb=Peci]');
    await p.locator('.br-p label').nth(0).click(); await p.locator('.br-p label').nth(2).click(); await p.locator('.br-p input[type=text]').nth(0).fill('Ukuran 7');
    await p.fill('#br-q', 'dza'); assert.equal(await p.locator('.br-p:visible').count(), 3, 'yang sudah dipilih tetap tampil saat mencari'); await p.locator('.br-p label').nth(3).click(); await p.fill('#br-q', ''); await snap('barang-form');
    assert.equal(await p.innerText('#br-ok'), 'Simpan 3 siswa'); await p.click('#br-ok'); await tutup(); assert.equal((await db()).length, 3);
    /* barang lain dengan nama sendiri, catatan ganda dicegah */
    await p.click('[data-act=barangBaru]'); await p.click('[data-bb=Peci]'); assert.equal(await p.locator('.br-p input[type=checkbox]:disabled').count(), 3); await p.click('[data-bb=""]'); await p.fill('#br-l', ' seragam  pramuka '); await p.click('[data-bk=belum]'); await p.locator('.br-p label').nth(1).click(); await p.locator('.br-p label').nth(0).click(); await p.fill('#br-t', '2027-01-12'); await p.click('#br-ok'); await tutup();
    assert.equal((await db()).filter((x) => x.barang === 'Seragam pramuka' && x.kondisi === 'belum').length, 2); assert.equal(await p.locator('#wali i', { hasText: 'x' }).count(), 0, 'HTML di nama tidak dijalankan');
    assert.match(await p.innerText('#wali .nl-sum'), /5[\s\S]*4[\s\S]*0/); await snap('barang-daftar');
    /* saring, kelompok, beres */
    await p.click('[data-act=barangPer]'); assert.equal(await p.locator('.br-g').count(), 4); await p.click('[data-act=barangPer]');
    await p.click('[data-act=barangJ][data-v=peci]'); assert.equal(await p.locator('.br-r').count(), 3);
    /* rekap teks */
    await p.click('[data-act=barangKirim]'); const t = await p.inputValue('#bk-t'); assert.match(t, /^\*Data peci kelas 11\.4\*\nPer Rabu, 20 Januari 2027, belum beres\n\nPeci \(3\)\n1\. Ahmad, hilang, Ukuran 7\n2\. Citra, hilang\n3\. Dzaki, hilang\n\nWali kelas: Guru Contoh$/); await snap('barang-kirim');
    await p.evaluate(() => { window.open = (u) => { window.__wa = u; }; }); await p.click('#bk-wa'); assert.equal(decodeURIComponent((await p.evaluate(() => window.__wa)).split('text=')[1]), t);
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-act=barangExcel]')]); assert.equal(dl.suggestedFilename(), 'Data peci kelas 11.4.xlsx'); if (process.env.SNAP) await dl.saveAs(path.resolve(process.env.SNAP, 'barang.xlsx'));
    await p.evaluate(() => { window.print = () => { window.__c = document.querySelector('#print-root').innerText; }; }); await p.click('[data-act=barangPdf]'); await p.waitForFunction(() => window.__c); assert.match(await p.evaluate(() => window.__c), /DATA PECI KELAS 11\.4[\s\S]*3 catatan, 3 siswa[\s\S]*Ukuran 7/); await p.evaluate(() => window.dispatchEvent(new Event('afterprint'))); await tutup();
    await p.locator('[data-act=barangBeres]').first().click(); await p.click('[data-bs=ketemu]'); await tutup(); assert.equal(await p.locator('.br-r').count(), 2); await p.click('[data-act=barangSt][data-v=beres]'); assert.match(await p.innerText('.br-r'), /Ahmad[\s\S]*ditemukan/);
    /* ubah, gagal simpan, hapus */
    await p.click('[data-act=barangSt][data-v=semua]'); await p.locator('.br-i', { hasText: 'Citra' }).click(); await p.fill('#bu-i', 'Ada nama di dalam');
    await p.evaluate(() => { window.__put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function () { throw Error('Simulasi gagal'); }; }); await p.click('#bu-ok'); await p.waitForFunction(() => /Gagal disimpan/.test(document.querySelector('#toast').textContent)); assert.equal(await p.evaluate(() => Object.values(S.wali.barang).some((x) => x.ket === 'Ada nama di dalam')), false); await p.evaluate(() => { IDBObjectStore.prototype.put = window.__put; }); await p.click('#bu-ok'); await tutup();
    await p.locator('.br-i', { hasText: 'Dzaki' }).click(); await p.click('#bu-h'); await p.click('[data-r="1"]'); await tutup(); assert.equal((await db()).length, 4);
    /* profil siswa, buka ulang, cadangan pulang pergi, siswa dihapus */
    await p.evaluate(() => waliProfil('m0')); assert.equal(await p.locator('#sheet .br-r').count(), 2); await p.locator('#sheet .br-h').last().scrollIntoViewIfNeeded(); await snap('barang-profil'); await p.evaluate(() => Sheet.close());
    await p.reload(); await p.waitForFunction(() => S.kelas.length === 2); assert.equal(await p.evaluate(() => barangKelas('k1').length), 4);
    await p.evaluate(() => { const o = JSON.parse(JSON.stringify(bahanCadangan())); S.wali = WALI_KOSONG(); window.__p = pulihkanDari(o); }); await p.click('[data-r="1"]'); await p.evaluate(() => window.__p); assert.equal(await p.evaluate(() => barangKelas('k1').length), 4, 'ikut cadangan');
    await p.evaluate(() => hapusSiswaData('m0')); await p.waitForTimeout(200); assert.equal((await db()).some((x) => x.mid === 'm0'), false);
    for (const w of [320, 360, 412, 1280]) { await p.setViewportSize({ width: w, height: 800 }); for (const v of ['harian', 'siswa', 'bina', 'pulang', 'barang', 'rekap']) { await p.evaluate((x) => { waliBuka(x); }, v); assert.ok(await p.evaluate(() => { const e = document.querySelector('#wali .scroll'), s = [...document.querySelectorAll('.wr-seg button')]; return e.scrollWidth <= e.clientWidth && s.every((x) => x.scrollWidth <= x.clientWidth); }), v + ' ' + w); } }
    assert.deepEqual(errors, []); console.log('OK: data massal, cegah ganda, saring, beres, ubah, hapus, gagal simpan, WhatsApp, PDF, Excel, profil, cadangan, lebar layar');
  } finally { await b.close(); server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
