/* Uji jadwal pelajaran kelas di ruang wali kelas. Data fiktif. node tests/pelajaran.cjs */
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
      await tutupSambutan(); S.kelas = [{ id: 'k1', nama: '11.4', mapel: 'Falak' }, { id: 'k2', nama: '10.1', mapel: 'Fikih' }]; S.set.nama = 'Guru Contoh'; saveSet();
      S.siswa = [{ id: 'm0', kelasId: 'k1', nama: 'Ahmad', nis: '1', no: 1 }]; await DB.taruh('kelas', S.kelas); await DB.taruh('siswa', S.siswa); go('home');
    });
    await p.waitForSelector('#splash', { state: 'detached' });
    const TEKS = 'Kelas 11.4\nSabtu\n07.15-07.55 Khitobah | Ust. Satu, S.H\n07.55-09.15 Tafsir | Ust. Dua, S.Pd\nRabu\n09.15-10.55 Fikih (Umum dan <i>salaf</i>) | Dr. KH. Tiga, Lc., MA\n10.55-12.15 Matematika (Wajib) | Ust. Empat, S.Komp., S.Pd\nKamis 12.15-12.55 Ke-NU-an', jw = () => p.evaluate(async () => (await DB.semua('meta')).filter((x) => x.k.startsWith('wj:')).map((x) => [x.k, x.v.l.length]));
    const alamat = 'http://127.0.0.1:' + server.address().port + '/' + hal, tautan = '#pelajaran=' + encodeURIComponent(TEKS);
    /* tautan: belum menjadi wali kelas, lalu kelas yang salah, lalu benar */
    await p.evaluate((h) => { location.hash = h; }, tautan); await p.waitForFunction(() => /Pilih dulu kelas wali/.test(document.querySelector('#toast').textContent));
    await p.evaluate(async () => { S.set.waliKelas = 'k2'; await DB.taruh('meta', { k: 'settings', v: S.set }); }); await p.evaluate((h) => { location.hash = h; }, tautan); await p.waitForSelector('#pj-t'); assert.match(await p.innerText('#pj-h'), /Kelasnya berbeda/); assert.equal(await p.isDisabled('#pj-ok'), true); await p.evaluate(() => Sheet.close());
    await p.evaluate(async () => { S.set.waliKelas = 'k1'; await DB.taruh('meta', { k: 'settings', v: S.set }); }); await p.goto('about:blank'); await p.goto(alamat + tautan); await p.waitForSelector('#pj-t'); assert.match(await p.innerText('#pj-h'), /5 pelajaran: Sabtu 2, Rabu 2, Kamis 1/); assert.deepEqual(await jw(), []); await snap('pel-isi');
    await p.evaluate(() => { window.__put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function () { throw Error('Simulasi gagal'); }; }); await p.click('#pj-ok'); await p.waitForFunction(() => /Gagal disimpan/.test(document.querySelector('#toast').textContent)); await p.evaluate(() => { IDBObjectStore.prototype.put = window.__put; });
    await p.click('#pj-ok'); await tutup(); assert.deepEqual(await jw(), [['wj:k1|2026-2027 Genap', 5]]);
    /* Rabu 20 Januari 10.00 */
    const layar = await p.innerText('#wali .scroll'); assert.match(layar, /Sedang berlangsung\s+Fikih \(Umum dan <i>salaf<\/i>\)[\s\S]*Berikutnya\s+Matematika/); assert.equal(await p.locator('#wali .scroll i').count(), 0); assert.equal(await p.locator('.pj-l .on').count(), 1); await snap('pel-hari');
    await p.click('[data-act=pelHari][data-v="6"]'); assert.match(await p.innerText('.pj-l'), /Khitobah[\s\S]*Ust\. Dua, S\.Pd/); assert.equal(await p.locator('.pj-l .on').count(), 0);
    await p.click('[data-act=pelKirim]'); assert.match(await p.inputValue('#bk-t'), /\*Jadwal pelajaran kelas 11\.4\*[\s\S]*\*Sabtu\*\n07\.15-07\.55 Khitobah, Ust\. Satu, S\.H/); await p.evaluate(() => Sheet.close());
    /* ubah: isi lama terbaca utuh; salah tulis dan bentrok */
    await p.click('[data-act=pelUbah]'); const isi = await p.inputValue('#pj-t'); assert.deepEqual(await p.evaluate((t) => uraiPelajaran(t).l, isi), await p.evaluate(() => pelKelas('k1'))); await p.fill('#pj-t', '07.15-07.55 A\nSabtu\nTafsir\n09.00-08.00 B\n07.15-08.00'); assert.match(await p.innerText('#pj-h'), /hari belum disebut[\s\S]*jam belum lengkap[\s\S]*jam tidak sah[\s\S]*mapel belum ditulis/); await p.fill('#pj-t', 'Sabtu\n07.15-08.35 A\n08.00-09.00 B'); assert.match(await p.innerText('#pj-h'), /Jam bertabrakan: Sabtu 08\.00 B/); await p.evaluate(() => Sheet.close());
    await p.evaluate((t) => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { readText: async () => t } }); pelajaranUbah(); }, TEKS); await p.waitForSelector('#pj-p'); await p.click('#pj-p'); await p.waitForFunction(() => /5 pelajaran/.test(document.querySelector('#pj-h').innerText)); await p.evaluate(() => Sheet.close());
    /* bertahan, ikut cadangan, tetap ada di semester lain, dan pulih */
    await p.reload(); await p.waitForFunction(() => window.__hudurSiap); assert.equal(await p.evaluate(() => pelKelas('k1').length), 5); assert.equal(await p.evaluate(() => Object.keys(bahanCadangan().wali.jadwal).length), 1); assert.equal(await p.evaluate(() => pelKelas('k1', '2026-2027 Ganjil').length), 0);
    await p.evaluate(() => waliBuka('jadwal'));
    for (const w of [320, 360, 390, 1280]) { await p.setViewportSize({ width: w, height: 800 }); for (const t of ['harian', 'jadwal', 'rekap']) { await p.evaluate((x) => { W.tab = x; renderWali(); }, t); assert.ok(await p.evaluate(() => { const e = document.querySelector('#wali .scroll'), s = document.querySelector('.wr-seg').getBoundingClientRect(), o = document.querySelector('.wr-seg .on').getBoundingClientRect(), i = document.querySelector('.wr-seg i').getBoundingClientRect(); return e.scrollWidth <= e.clientWidth && o.left >= s.left - 1 && o.right <= s.right + 1 && Math.abs(o.left - i.left) < 2; }), t + ' lebar ' + w); } if (w === 320) await snap('pel-320'); }
    /* dikosongkan, dan ikut terhapus bersama kelasnya */
    await p.evaluate(() => { W.tab = 'jadwal'; renderWali(); }); await p.evaluate(() => { S.wali.jadwal['k2|x'] = { l: [] }; simpanWali('jadwal', 'k2|x'); waliKelasDihapus('k2'); }); await p.click('[data-act=pelUbah]'); await p.fill('#pj-t', ''); await p.click('#pj-ok'); await tutup(); assert.deepEqual(await jw(), []); assert.match(await p.innerText('#wali .scroll'), /belum diisi/);
    assert.deepEqual(errors, []); console.log('OK: jadwal kelas wali: tautan, kelas salah, gagal simpan, sedang berlangsung, kirim, ubah, cadangan, lebar layar');
  } finally { await b.close(); server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
