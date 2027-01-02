/* Uji perpindahan versi lama ke versi baru di HP yang sama, dengan service worker sungguhan. Data fiktif.
   node tests/pindah.cjs <folder versi lama> [folder versi baru] */
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const lama = path.resolve(process.argv[2]), baru = path.resolve(process.argv[3] || path.join(__dirname, '..')), mime = { '.js': 'application/javascript', '.html': 'text/html', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
let akar = lama; const server = http.createServer((q, s) => { const f = new URL(q.url, 'http://x').pathname.slice(1) || 'index.html'; if (!/^(fonts\/)?[\w.-]+$/.test(f) || !fs.existsSync(path.join(akar, f))) return s.writeHead(404).end(); s.setHeader('Content-Type', mime[path.extname(f)] || 'application/octet-stream'); s.setHeader('Cache-Control', 'max-age=600'); fs.createReadStream(path.join(akar, f)).pipe(s); });
(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); const b = await chromium.launch({ channel: 'chrome' }), errors = [];
  try {
    const c = await b.newContext({ viewport: { width: 360, height: 780 }, reducedMotion: 'reduce' }), p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', (e) => errors.push(e.message));
    const url = 'http://127.0.0.1:' + server.address().port + '/', ver = () => p.evaluate(() => APP.ver), isi = () => p.evaluate(async () => { const o = {}; for (const s of ['kelas', 'siswa', 'sesi', 'rekam', 'meta']) o[s] = (await DB.semua(s)).sort((a, b) => String(a.id || a.k).localeCompare(String(b.id || b.k))); return o; });
    /* waitForFunction tidak mengulang fungsi async, jadi ditunggu dengan putaran sendiri */
    const sw = async (v, buang) => { for (let i = 0; i < 60; i++) { if (await p.evaluate(async ([x, y]) => { const r = await navigator.serviceWorker.getRegistration(), k = await caches.keys(); return !!r && !!r.active && r.active.state === 'activated' && !r.installing && !r.waiting && !!navigator.serviceWorker.controller && k.includes(x) && !k.includes(y) && !!(await (await caches.open(x)).match('./index.html')); }, [v, buang || '-'])) return; await p.waitForTimeout(250); } throw Error('Service worker ' + v + ' tidak aktif'); };
    const vL = /const V = '([^']+)'/.exec(fs.readFileSync(path.join(lama, 'sw.js'), 'utf8'))[1], vB = /const V = '([^']+)'/.exec(fs.readFileSync(path.join(baru, 'sw.js'), 'utf8'))[1];
    await p.goto(url); await p.waitForSelector('#welcome:not([hidden])'); const v0 = await ver();
    /* pemakaian satu semester lewat fungsi aplikasi versi lama: 7 kelas x 32 siswa x 30 pertemuan */
    await p.evaluate(async () => {
      await tutupSambutan(); S.set.nama = 'Guru Contoh, S.Pd.'; S.set.sekolah = 'MA Contoh'; S.set.waliKelas = 'k0'; saveSet(); const sem = Core.semKey(S.set), t = today(), hr = (n) => Core.ymd(Core.addDays(Core.parseYmd(t), -n));
      for (let k = 0; k < 7; k++) { S.kelas.push({ id: 'k' + k, nama: (10 + k % 3) + '.' + (k + 1), mapel: k % 2 ? 'Falak' : 'Fikih' }); for (let i = 0; i < 32; i++) S.siswa.push({ id: 'k' + k + 'm' + i, kelasId: 'k' + k, nama: 'SISWA ' + k + ' ' + i, nis: '00' + k + i, no: i + 1, jk: 'L', hp: '', ortu: '' }); for (let n = 1; n <= 30; n++) { const sid = 's' + k + '_' + n; S.sesi.push({ id: sid, kelasId: 'k' + k, tanggal: hr(n * 2), ke: 31 - n, materi: n % 3 ? 'Materi ' + n : '', saved: true, sem, createdAt: '' }); for (let i = 0; i < 32; i++) S.rekam.push({ id: sid + ':k' + k + 'm' + i, sesiId: sid, siswaId: 'k' + k + 'm' + i, kelasId: 'k' + k, status: 'HHHHHISA'[(i + n) % 8], aktif: (i % 3) + 1, catatan: i === 3 ? 'Catatan' : '' }); } }
      for (const s of ['kelas', 'siswa', 'sesi', 'rekam']) await DB.taruh(s, S[s]); reindex();
      for (let k = 0; k < 7; k++) { for (let i = 0; i < 32; i++) setNilai('k' + k, sem, 'k' + k + 'm' + i, { asts: 60 + i }); simpanNilaiKelas(kunciNilai('k' + k, sem)); }
      for (let n = 1; n <= 20; n++) { const q = 'k0|' + hr(n); S.wali.hari[q] = { kid: 'k0', tgl: hr(n), sem, saved: true, st: { k0m1: 'A', k0m2: 'S', k0m3: 'H' }, ket: { k0m2: 'Demam' } }; simpanWali('hari', q); }
      S.wali.bina.b1 = { id: 'b1', kid: 'k0', mid: 'k0m1', tgl: t, jenis: 'Kedisiplinan', masalah: 'Terlambat', tindakan: '', lanjut: '', lanjutTgl: '', selesai: false }; simpanWali('bina', 'b1'); await new Promise((r) => setTimeout(r, 500));
    });
    const cad = await p.evaluate(() => JSON.parse(JSON.stringify(bahanCadangan()))); await sw(vL); await p.reload(); await p.waitForFunction(() => S.kelas.length === 7); const awal = await isi();
    /* terbit versi baru: buka, tunggu terunduh, buka lagi */
    akar = baru; await p.reload(); assert.equal(await ver(), v0, 'bukaan pertama masih memakai salinan lama yang utuh'); await sw(vB, vL); await p.reload(); await p.waitForFunction(() => S.kelas.length === 7); const v1 = await ver(); assert.notEqual(v1, v0);
    const kini = await isi(); for (const s of ['kelas', 'siswa', 'sesi', 'rekam']) assert.deepEqual(kini[s], awal[s], s); for (const m of awal.meta.filter((x) => x.k !== 'ui')) assert.deepEqual(kini.meta.find((x) => x.k === m.k), m, m.k);
    /* semua layar terbuka dengan data lama, dan fitur baru dapat dipakai */
    for (const t of ['home', 'jadwal', 'absen', 'rekap', 'kelas']) await p.evaluate((x) => go(x), t);
    for (const m of ['hadir', 'nilai', 'jurnal']) await p.evaluate((x) => { U.rekap.kelasId = 'k1'; U.rekap.mode = x; renderRekap(); }, m); assert.ok(await p.locator('.jr-daftar .row').count() === 30);
    for (const t of ['harian', 'siswa', 'bina', 'barang', 'rekap']) await p.evaluate((x) => waliBuka(x), t); await p.evaluate(() => waliBuka('barang')); await p.click('[data-act=barangBaru]'); await p.click('[data-bb=Peci]'); await p.locator('.br-p label').first().click(); await p.click('#br-ok'); await p.waitForFunction(() => !Sheet.open && barangKelas('k0').length === 1);
    await c.setOffline(true); await p.reload(); await p.waitForFunction(() => S.kelas.length === 7 && barangKelas('k0').length === 1); await c.setOffline(false);
    /* cadangan dari versi lama dapat dipulihkan di versi baru */
    await p.evaluate((o) => { window.__p = pulihkanDari(o); }, cad); await p.click('[data-r="1"]'); await p.evaluate(() => window.__p); assert.equal(await p.evaluate(() => S.rekam.length), 6720); assert.equal(await p.evaluate(() => Object.keys(S.wali.hari).length), 20);
    /* jalan pulang: versi lama masih dapat membaca datanya */
    akar = lama; await p.reload(); await sw(vL, vB); await p.reload(); await p.waitForFunction(() => S.kelas.length === 7); assert.equal(await ver(), v0); assert.equal(await p.evaluate(() => S.rekam.length), 6720);
    assert.deepEqual(errors, []); console.log('OK: ' + v0 + ' ke ' + v1 + ', 224 siswa, 210 pertemuan, 6.720 catatan hadir utuh; luring, cadangan lama, dan jalan pulang berfungsi');
  } finally { await b.close(); server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
