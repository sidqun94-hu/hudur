/* Uji Hudur 15.1: jurnal, tempel nilai, remedial. Data fiktif. node tests/jurnal-nilai.cjs */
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
    const snap = async (n) => { if (process.env.SNAP) { await p.evaluate(() => { document.querySelector('#toast').classList.remove('on'); return document.fonts.ready; }); await p.waitForTimeout(600); await p.screenshot({ path: path.resolve(process.env.SNAP, n + '.png') }); } };
    await p.goto('http://127.0.0.1:' + server.address().port + '/' + hal); await p.waitForSelector('#welcome:not([hidden])');
    await p.evaluate(async () => {
      await tutupSambutan();
      S.kelas = [{ id: 'k1', nama: '10.2', mapel: 'Fikih' }, { id: 'k2', nama: '10.3', mapel: 'Fikih' }, { id: 'k3', nama: '11.1', mapel: 'Fikih' }];
      S.siswa = ['k1', 'k2', 'k3'].flatMap((k) => ['Ali', 'Budi', 'Citra', 'Dina'].map((nama, i) => ({ id: k + 'm' + i, kelasId: k, nama, nis: '001' + i, no: i + 1 })));
      await DB.taruh('kelas', S.kelas); await DB.taruh('siswa', S.siswa); U.absen.kelasId = 'k1'; go('absen');
    });
    await p.waitForSelector('#splash', { state: 'detached' });
    /* jurnal dari layar absen */
    assert.match(await p.innerText('#jr-baris'), /belum diisi/);
    await p.locator('#abs-save button').click(); await p.waitForFunction(() => U.absen.sesi && U.absen.sesi.saved);
    await p.click('#jr-baris'); await p.fill('#f-materi', 'Zakat <b>mal</b>'); await p.fill('#f-tugas', 'Ringkasan'); await p.fill('#f-jurnal', 'Proyektor rusak'); await snap('jurnal-form'); await p.click('#jr-ok');
    await p.waitForFunction(() => /Zakat/.test(document.querySelector('#jr-baris').textContent)); await snap('absen');
    assert.equal(await p.locator('#jr-baris b').count(), 1, 'HTML di materi tidak dijalankan');
    assert.equal(await p.evaluate(() => U.absen.sesi.saved), true, 'mengisi jurnal tidak membatalkan absensi tersimpan');
    /* salin dari kelas setingkat, tidak dari tingkat lain */
    await p.evaluate(() => { U.absen.kelasId = 'k2'; go('home'); go('absen'); }); await p.click('#jr-baris'); await p.click('#jr-salin'); assert.equal(await p.inputValue('#f-tugas'), 'Ringkasan'); await p.click('#jr-ok'); await p.waitForFunction(() => /Zakat/.test(document.querySelector('#jr-baris').textContent));
    await p.evaluate(() => { U.absen.kelasId = 'k3'; go('home'); go('absen'); }); await p.click('#jr-baris'); assert.equal(await p.locator('#jr-salin').count(), 0); await p.evaluate(() => Sheet.close());
    /* gagal simpan: isian tetap ada */
    await p.click('#jr-baris'); await p.fill('#f-materi', 'Jinayat');
    await p.evaluate(() => { window.__put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function () { throw Error('Simulasi gagal'); }; });
    await p.click('#jr-ok'); await p.waitForFunction(() => /gagal disimpan/.test(document.querySelector('#toast').textContent)); assert.equal(await p.inputValue('#f-materi'), 'Jinayat');
    await p.evaluate(() => { IDBObjectStore.prototype.put = window.__put; }); await p.click('#jr-ok'); await p.waitForFunction(() => /Jinayat/.test(document.querySelector('#jr-baris')?.textContent));
    /* rekap jurnal dan pengingat */
    await p.evaluate(async () => { const s = [1, 2, 3].map((i) => ({ id: 's' + i, kelasId: 'k1', tanggal: '2027-01-1' + i, ke: i, materi: i === 1 ? 'Jenazah' : '', saved: true, sem: Core.semKey(S.set), createdAt: '' })); S.sesi.push(...s); S.rekam.push({ id: 's1:k1m1', sesiId: 's1', siswaId: 'k1m1', kelasId: 'k1', status: 'A', aktif: null, catatan: '' }); await DB.taruh('sesi', s); await DB.taruh('rekam', S.rekam); reindex(); go('home'); });
    assert.match(await p.innerText('[data-act=jurnalUbah]'), /2 belum diisi/i); await snap('beranda');
    await p.evaluate(() => { U.rekap.kelasId = 'k1'; U.rekap.mode = 'jurnal'; go('rekap'); }); assert.equal(await p.locator('.jr-daftar .row').count(), 4); assert.match(await p.innerText('.jr-daftar'), /Budi \(A\)/); await snap('rekap-jurnal');
    await p.click('[data-act=jurnalSaring]'); assert.equal(await p.locator('.jr-daftar .row').count(), 2); await p.locator('.jr-daftar .row').first().click(); await p.fill('#f-materi', 'Kurban'); await p.click('#jr-ok'); await p.waitForFunction(() => document.querySelectorAll('.jr-daftar .row').length === 1);
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-act=jurnalExcel]')]); assert.match(dl.suggestedFilename(), /^Jurnal 10.2 Fikih.*\.xlsx$/); if (process.env.SNAP) await dl.saveAs(path.resolve(process.env.SNAP, 'jurnal.xlsx'));
    await p.evaluate(() => { window.print = () => { window.__cetak = document.querySelector('#print-root').innerText; }; jurnalPdf(); }); await p.waitForFunction(() => window.__cetak); assert.match(await p.evaluate(() => window.__cetak), /JURNAL MENGAJAR GURU[\s\S]*Jenazah[\s\S]*Kurban/);
    if (process.env.SNAP) await p.pdf({ path: path.resolve(process.env.SNAP, 'jurnal.pdf'), preferCSSPageSize: true });
    await p.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    /* tempel nilai */
    await p.evaluate(() => { U.rekap.mode = 'nilai'; renderRekap(); nilaiIsi('asts'); });
    const nilai = () => p.evaluate(() => ['k1m0', 'k1m1', 'k1m2', 'k1m3'].map((m) => (nilaiKelas('k1', Core.semKey(S.set))[m] || {}).asts ?? null)), tempel = async (t) => { await p.click('[data-act=nilaiTempel]'); await p.fill('#tp-t', t); };
    await tempel('Nilai\n80\n\n65,5\n150'); assert.equal(await p.innerText('#tp-ok'), 'Isikan 2 nilai'); assert.match(await p.innerText('#tp-h'), /1 dilewati/); await p.click('#tp-ok'); await p.waitForSelector('[data-act=nilaiUrung]'); assert.deepEqual(await nilai(), [80, null, 65.5, null]);
    await tempel('No\tNama\tNilai\n1\tDina\t55\n2\tBudi\t60\n3\tEka\t90\n4\tAli\t70'); assert.match(await p.innerText('#tp-h'), /1 nilai lama akan ditimpa[\s\S]*1 tidak menemukan siswanya: Eka/); await snap('tempel'); await p.click('#tp-ok'); await p.waitForFunction(() => !Sheet.open); assert.deepEqual(await nilai(), [70, 60, 65.5, 55]);
    await p.click('[data-act=nilaiUrung]'); await p.waitForFunction(() => !U.rekap.urung); assert.deepEqual(await nilai(), [80, null, 65.5, null]);
    await p.locator('#nl-k1m1').focus(); await p.evaluate(() => { const d = new DataTransfer(); d.setData('text', '61\n62'); document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }); await p.waitForSelector('#tp-ok:not([disabled])'); await p.click('#tp-ok'); await p.waitForFunction(() => !Sheet.open); assert.deepEqual(await nilai(), [80, 61, 62, null]);
    /* remedial */
    await p.click('[data-act=remedial]'); assert.equal(await p.locator('.rm-r').count(), 2); await p.fill('#rm-k1m1', '95'); await p.fill('#rm-k1m2', '50'); assert.deepEqual(await p.locator('.rm-r b').allInnerTexts(), ['75', '62']); await snap('remedial');
    /* gagal simpan: lembar tetap terbuka dan tidak ada yang berubah */
    await p.evaluate(() => { window.__put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function () { throw Error('Simulasi gagal'); }; }); await p.click('#rm-ok'); await p.waitForFunction(() => /Gagal disimpan|Penyimpanan gagal/.test(document.querySelector('#toast').textContent)); await p.waitForSelector('#rm-ok:not([disabled])'); assert.deepEqual(await nilai(), [80, 61, 62, null]); await p.evaluate(() => { IDBObjectStore.prototype.put = window.__put; });
    await p.click('#rm-ok'); await p.waitForFunction(() => !Sheet.open);
    assert.deepEqual(await nilai(), [80, 75, 62, null]); assert.equal(await p.locator('.ni .rm-t').count(), 2); await snap('isi-nilai');
    await p.reload(); await p.waitForFunction(() => S.kelas.length === 3); await p.evaluate(() => { U.rekap.kelasId = 'k1'; U.rekap.mode = 'nilai'; go('rekap'); }); assert.equal(await p.locator('.nt .rm-t').count(), 2, 'remedial bertahan setelah dibuka ulang'); await snap('rekap-nilai');
    assert.match(await p.evaluate(() => htmlNilai(dataNilai(kelasById('k1'), Core.semKey(S.set)))), /75\*[\s\S]*hasil remedial/);
    await p.evaluate(() => nilaiIsi('asts')); await p.click('[data-act=remedial]'); assert.equal(await p.inputValue('#rm-k1m1'), '95'); await p.fill('#rm-k1m1', ''); await p.click('#rm-ok'); await p.waitForFunction(() => !Sheet.open); assert.deepEqual(await nilai(), [80, 61, 62, null], 'mengosongkan remedial mengembalikan nilai awal');
    await p.fill('#nl-k1m2', '77'); assert.equal(await p.evaluate(() => remedOf(kunciNilai('k1', Core.semKey(S.set)), 'k1m2', 'asts')), null, 'nilai yang diketik ulang menggugurkan remedial');
    /* cadangan membawa semuanya */
    const c = await p.evaluate(() => JSON.parse(JSON.stringify(bahanCadangan()))); assert.ok(c.set.remedial); assert.ok(c.sesi.some((s) => s.tugas === 'Ringkasan' && s.jurnal));
    /* lebar layar */
    for (const w of [320, 360, 412, 1280]) { await p.setViewportSize({ width: w, height: 800 }); for (const m of ['jurnal', 'nilai', 'hadir']) { await p.evaluate((x) => { U.rekap.mode = x; U.rekap.kol = null; renderRekap(); }, m); assert.ok(await p.evaluate(() => { const e = document.querySelector('#rekap-scroll'); return e.scrollWidth <= e.clientWidth; }), m + ' ' + w); } }
    /* luring */
    await p.waitForFunction(() => !!navigator.serviceWorker.controller); await p.context().setOffline(true); await p.reload(); await p.waitForFunction(() => S.kelas.length === 3 && typeof renderJurnal === 'function');
    assert.deepEqual(errors, []); console.log('OK: jurnal, salin paralel, gagal simpan, rekap, Excel, cetak, tempel nilai, urungkan, remedial, cadangan, lebar layar, luring');
  } finally { await b.close(); server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
