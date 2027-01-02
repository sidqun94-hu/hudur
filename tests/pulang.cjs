/* Uji catatan siswa pulang di ruang wali kelas. Data fiktif. node tests/pulang.cjs */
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
    const snap = async (n) => { if (process.env.SNAP) { await p.evaluate(() => { document.querySelector('#toast').classList.remove('on'); return document.fonts.ready; }); await p.waitForTimeout(600); await p.screenshot({ path: path.resolve(process.env.SNAP, n + '.png') }); } }, tutup = () => p.waitForFunction(() => !Sheet.open); let db = () => p.evaluate(async () => (await DB.semua('meta')).filter((x) => x.k.startsWith('wg:')).map((x) => x.v));
    await p.goto('http://127.0.0.1:' + server.address().port + '/' + hal); await p.waitForSelector('#welcome:not([hidden])');
    await p.evaluate(async () => {
      await tutupSambutan(); S.kelas = [{ id: 'k1', nama: '11.4', mapel: 'Falak' }, { id: 'k2', nama: '10.1', mapel: 'Fikih' }]; S.set.waliKelas = 'k1'; S.set.nama = 'Guru Contoh'; saveSet();
      S.siswa = ['Ahmad', 'Bagas <i>x</i>', 'Citra', 'Dzaki', 'Fahmi'].map((nama, i) => ({ id: 'm' + i, kelasId: 'k1', nama, nis: '001' + i, no: i + 1 }));
      await DB.taruh('kelas', S.kelas); await DB.taruh('siswa', S.siswa); go('home'); waliBuka();
    });
    await p.waitForSelector('#splash', { state: 'detached' });
    if (!utama) {
      await p.evaluate(() => { waliTutup(); S.set.waliKelas = ''; });
      await p.getByRole('button', { name: 'Wali Kelas', exact: true }).click();
      await p.click('.sheet-b [data-act=kelolaKelasWali]');
      await p.waitForSelector('#s-kelas.on');
      await p.evaluate(() => { S.set.waliKelas = 'k1'; });
      await p.getByRole('button', { name: 'Wali Kelas', exact: true }).click();
      await p.waitForSelector('#wali.on[data-tab=ringkasan]');
      assert.match(await p.textContent('.wali-rumah'), /Belum ada siswa/);
      await p.click('#wali.on [data-act=kelolaKelasWali]');
      await p.waitForSelector('#s-kelas.on');
      assert.match(await p.innerText('#kelas-scroll'), /10\.1/);
      await p.getByRole('button', { name: 'Wali Kelas', exact: true }).click();
      await p.click('[data-act=waliHariIni]');
      assert.equal(await p.evaluate(() => W.tgl), '2027-01-20');
    }
    const tab = () => p.evaluate(() => waliBuka('pulang')), harian = (t) => p.evaluate((x) => { W.tgl = x; waliBuka('harian'); }, t), tekan = (n) => p.locator('.br-p label').nth(n).click();
    db = () => p.evaluate(async () => (await DB.semua('meta')).filter((x) => x.k.startsWith('wp:')).map((x) => x.v));
    /* laporan nihil tetap bisa dikirim */
    await tab(); await p.click('[data-act=pulangKirim]'); assert.match(await p.inputValue('#bk-t'), /^\*Laporan siswa tidak di pondok kelas 11\.4\*\nPer Rabu, 20 Januari 2027\n\nNihil\. Tidak ada siswa/); await p.evaluate(() => Sheet.close());
    /* absen hari ini terlanjur disimpan hadir */
    await harian('2027-01-20'); await p.click('[data-act=waliSimpan]'); await p.waitForFunction(() => hariDoc('k1', '2027-01-20').saved); await tab();
    await p.click('[data-act=pulangBaru]'); assert.equal(await p.isDisabled('#pl-ok'), true); await tekan(0); await p.locator('.br-p input[type=text]').nth(0).fill('demam, dijemput ayah'); await p.click('[data-pa=Sakit]');
    await p.fill('#pl-m', '2027-01-19'); await p.fill('#pl-s', '2027-01-18'); assert.match(await p.innerText('#pl-n'), /mendahului/); assert.equal(await p.isDisabled('#pl-ok'), true); await p.fill('#pl-s', '2027-01-22'); assert.match(await p.innerText('#pl-n'), /Izin 4 hari/); await p.locator('#pl-ok').scrollIntoViewIfNeeded(); await snap('pulang-form'); await p.click('#pl-ok');
    await p.waitForFunction(() => /Sesuaikan absen/.test(document.querySelector('#sheet').innerText)); await p.click('[data-r="1"]'); await p.waitForFunction(() => hariDoc('k1', '2027-01-20').st.m0 === 'S' && hariDoc('k1', '2027-01-20').saved); await tutup(); assert.match(await p.evaluate(() => hariDoc('k1', '2027-01-20').ket.m0), /Pulang: Sakit, demam, dijemput ayah, sampai 22 Jan/);
    /* beberapa siswa sekaligus, alasan sendiri, lewat batas */
    await p.click('[data-act=pulangBaru]'); assert.equal(await p.locator('.br-p input[type=checkbox]:disabled').count(), 1); await tekan(1); await tekan(2); await p.click('[data-pa=""]'); await p.fill('#pl-l', 'Khitanan <b>adik</b>'); await p.fill('#pl-m', '2027-01-15'); await p.fill('#pl-s', '2027-01-17'); await p.click('#pl-ok'); await p.waitForFunction(() => /Sesuaikan absen/.test(document.querySelector('#sheet').innerText)); await p.click('[data-r="0"]'); await tutup();
    assert.equal(await p.evaluate(() => hariDoc('k1', '2027-01-20').st.m1), 'H', 'pilihan Biarkan tidak mengubah absen'); assert.equal((await db()).length, 3); assert.equal(await p.locator('.pl-l').count(), 2); assert.match(await p.locator('.br-r').first().innerText(), /Lewat batas 3 hari/); await snap('pulang-daftar');
    /* izin mendatang */
    await p.click('[data-act=pulangBaru]'); await tekan(3); await p.click('[data-pa="Acara keluarga"]'); await p.fill('#pl-m', '2027-01-25'); await p.click('#pl-ok'); await tutup(); assert.equal(await p.evaluate(() => W.plSt), 'akan'); await p.click('[data-act=pulangSt][data-v=rumah]'); assert.equal(await p.locator('.br-r').count(), 3);
    /* laporan */
    if (!utama) {
      await p.click('[data-act=waliTab][data-v=ringkasan]');
      assert.equal(await p.locator('.wali-pulang-item').count(), 3);
      assert.match(await p.locator('.wali-pulang-item').first().innerText(), /Lewat 3 hari/);
      assert.doesNotMatch(await p.innerText('.wali-rumah'), /Dzaki|demam/);
      await p.setViewportSize({ width: 320, height: 700 });
      assert.ok(await p.locator('.wali-ringkas').evaluate((e) => e.scrollWidth <= e.clientWidth));
      await p.setViewportSize({ width: 360, height: 800 });
      assert.deepEqual(await p.locator('.wali-stat').allTextContents(), ['4 Hadir', '0 Izin', '1 Sakit', '0 Alpa']);
      if (process.env.SNAP) {
        await p.setViewportSize({ width: 360, height: 900 });
        await p.evaluate(() => { siswaById('m1').nama = 'Bagas'; renderWali(); });
        await snap('wali-ringkasan');
        await p.evaluate(() => { siswaById('m1').nama = 'Bagas <i>x</i>'; renderWali(); });
        await p.setViewportSize({ width: 360, height: 800 });
      }
      await p.click('[data-act=pulangRingkasan]');
      assert.equal(await p.evaluate(() => W.plSt), 'rumah');
    }
    await p.click('[data-act=pulangKirim]'); const t = await p.inputValue('#bk-t'); assert.match(t, /Sedang di rumah: 3 dari 5 siswa/); assert.match(t, /Ahmad\n   Alasan: Sakit, demam, dijemput ayah\n   Izin: 19 Januari 2027 s\.d\. 22 Januari 2027 \(4 hari\)|Ahmad\n   Alasan: Sakit, demam, dijemput ayah\n   Izin: 19 Januari s\.d\. 22 Januari 2027 \(4 hari\)/); assert.match(t, /Status: Lewat batas 3 hari, belum kembali/); await snap('pulang-kirim');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-act=pulangExcel]')]); assert.equal(dl.suggestedFilename(), 'Laporan siswa tidak di pondok kelas 11.4.xlsx');
    await p.evaluate(() => { window.print = () => { window.__c = document.querySelector('#print-root').innerText; }; }); await p.click('[data-act=pulangPdf]'); await p.waitForFunction(() => window.__c); assert.match(await p.evaluate(() => window.__c), /LAPORAN SISWA TIDAK DI PONDOK[\s\S]*3 catatan, dari 5 siswa[\s\S]*demam/); if (process.env.SNAP) await p.pdf({ path: path.resolve(process.env.SNAP, 'pulang.pdf'), preferCSSPageSize: true }); await p.evaluate(() => window.dispatchEvent(new Event('afterprint'))); await tutup();
    /* saran absen: hari yang belum disimpan */
    await harian('2027-01-19'); assert.deepEqual(await p.evaluate(() => ['m0', 'm1', 'm3'].map((m) => stHarian(hariDoc('k1', '2027-01-19'), m))), ['S', 'I', 'H']); assert.match(await p.innerText('.wr-hint'), /3 siswa sedang pulang.*2 di antaranya lewat batas/); await snap('pulang-harian'); await p.evaluate(() => waliSt('m2', 'A')); await p.click('[data-act=waliSimpan]'); await p.waitForFunction(() => hariDoc('k1', '2027-01-19').saved);
    assert.deepEqual(await p.evaluate(() => { const d = hariDoc('k1', '2027-01-19'); return [d.st.m0, d.st.m1, d.st.m2, d.st.m3]; }), ['S', 'I', 'A', 'H'], 'pilihan guru menang atas saran');
    /* kembali dan perpanjang */
    await tab(); await p.locator('.br-r', { hasText: 'Citra' }).locator('[data-act=pulangKembali]').click(); await p.fill('#pk-t', '2027-01-19'); await p.click('#pk-ok'); await tutup(); await p.locator('.br-r', { hasText: 'Bagas' }).locator('[data-act=pulangKembali]').click(); await p.fill('#pk-s', '2027-01-21'); await p.click('#pk-p'); await tutup(); assert.equal(await p.locator('.pl-l').count(), 0);
    assert.equal(await p.evaluate(() => stPulang('m2', '2027-01-19')), 'H', 'hari tiba dihitung di pondok'); assert.equal(await p.evaluate(() => stPulang('m2', '2027-01-18')), 'I'); assert.equal(await p.evaluate(() => stPulang('m3', '2027-01-25')), 'H', 'izin mendatang belum menandai absen');
    if (!utama) {
      await p.click('[data-act=waliTab][data-v=ringkasan]');
      assert.equal(await p.locator('.wali-pulang-item').count(), 2);
      assert.doesNotMatch(await p.textContent('.wali-rumah'), /Citra/);
      await p.click('[data-act=pulangRingkasan]');
    }
    await p.click('[data-act=pulangSt][data-v=kembali]'); assert.match(await p.innerText('.br-r'), /terlambat 1 hari/); assert.equal(await p.locator('#wali b b').count(), 0, 'HTML di alasan tidak dijalankan');
    /* gagal simpan, ubah, hapus */
    await p.click('[data-act=pulangSt][data-v=semua]'); await p.locator('.br-i', { hasText: 'Dzaki' }).click(); await p.fill('#pu-i', 'Nikah kakak'); await p.evaluate(() => { window.__put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function () { throw Error('Simulasi gagal'); }; }); await p.click('#pu-ok'); await p.waitForFunction(() => /Gagal disimpan/.test(document.querySelector('#toast').textContent)); await p.evaluate(() => { IDBObjectStore.prototype.put = window.__put; }); await p.click('#pu-ok'); await tutup(); assert.ok((await db()).some((x) => x.ket === 'Nikah kakak'));
    await p.locator('.br-i', { hasText: 'Dzaki' }).click(); await p.click('#pu-h'); await p.click('[data-r="1"]'); await tutup(); assert.equal((await db()).length, 3);
    /* profil, pengingat beranda, buka ulang, cadangan, siswa dihapus */
    await p.evaluate(() => waliProfil('m0')); assert.match(await p.innerText('#sheet'), /Sakit, demam/); await p.evaluate(() => Sheet.close()); await p.clock.setFixedTime(new Date('2027-01-24T03:00:00Z')); assert.match(await p.evaluate(() => kartuWali(true)), /2 siswa lewat batas izin pulang/);
    await p.reload(); await p.waitForFunction(() => S.kelas.length === 2); assert.equal(await p.evaluate(() => pulangKelas('k1').length), 3);
    await p.evaluate(() => { const o = JSON.parse(JSON.stringify(bahanCadangan())); S.wali = WALI_KOSONG(); window.__p = pulihkanDari(o); }); await p.click('[data-r="1"]'); await p.evaluate(() => window.__p); assert.equal(await p.evaluate(() => pulangKelas('k1').length), 3, 'ikut cadangan');
    await p.evaluate(() => hapusSiswaData('m0')); await p.waitForTimeout(200); assert.equal((await db()).some((x) => x.mid === 'm0'), false);
    for (const w of [320, 360, 412, 1280]) { await p.setViewportSize({ width: w, height: 800 }); for (const v of ['harian', 'siswa', 'bina', 'pulang', 'barang', 'rekap']) { await p.evaluate((x) => { waliBuka(x); }, v); assert.ok(await p.evaluate(() => { const e = document.querySelector('#wali .scroll'), s = [...document.querySelectorAll('.wr-seg button')]; return e.scrollWidth <= e.clientWidth && s.every((x) => x.scrollWidth <= x.clientWidth); }), v + ' ' + w); } }
    assert.deepEqual(errors, []); console.log('OK: laporan nihil, catat, beberapa siswa, lewat batas, saran absen, sesuaikan, kembali, perpanjang, ubah, hapus, WhatsApp, PDF, Excel, cadangan, lebar layar');
  } finally { await b.close(); server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
