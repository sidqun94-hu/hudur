const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const server = http.createServer((req, res) => {
  const file = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
  if (!/^(fonts\/)?[\w.-]+\.(js|html|webmanifest|woff2|svg|png)$/.test(file)) return res.writeHead(404).end();
  const mime = { '.js': 'application/javascript', '.html': 'text/html', '.webmanifest': 'application/manifest+json' };
  res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(path.join(__dirname, '..', file)).on('error', () => res.writeHead(404).end()).pipe(res);
});

async function run() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const errors = [];
    async function buka(memori) {
      const p = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
      p.setDefaultTimeout(6000);
      p.on('pageerror', e => errors.push(e.message));
      if (memori) await p.addInitScript(() => Object.defineProperty(window, 'indexedDB', { value: undefined }));
      await p.goto('http://127.0.0.1:' + server.address().port);
      await p.waitForSelector('#welcome:not([hidden])');
      await p.evaluate(async () => {
        await tutupSambutan();
        S.kelas = [{ id: 'k', nama: 'VII', mapel: 'IPA' }];
        S.siswa = ['Ali', 'Budi', 'Citra', 'Dina'].map((nama, i) => ({ id: 'm'+i, kelasId: 'k', nama, nis: '001'+i, no: i+1 }));
        await DB.taruh('kelas', S.kelas);
        await DB.taruh('siswa', S.siswa);
        go('absen');
      });
      return p;
    }
    const p = await buka(false);
    const rows = p.locator('#abs-rows .arow:visible');
    const save = p.locator('#abs-save button');
    await p.fill('#abs-query', '0012');
    assert.equal(await rows.locator('.name').innerText(), 'Citra');
    await rows.locator('[data-s="S"]').click();
    await p.fill('#abs-query', 'ALI');
    await rows.locator('[data-s="I"]').click();
    await p.selectOption('#abs-status', 'S');
    assert.equal(await rows.count(), 0);
    await p.click('#abs-reset');
    await p.selectOption('#abs-status', 'absen');
    assert.equal(await rows.count(), 2);
    assert.equal(await p.isVisible('[data-act="semuaHadir"]'), false);
    await rows.first().locator('[data-s="H"]').click();
    assert.equal(await rows.count(), 1);
    assert.equal(await p.evaluate(() => $('#abs-scroll').scrollWidth <= $('#abs-scroll').clientWidth), true);
    await save.click();
    await p.waitForFunction(() => $('#abs-save').textContent.includes('Tersimpan'));
    assert.equal(await p.evaluate(async () => (await DB.semua('rekam')).length), 4);
    await p.waitForFunction(() => !!navigator.serviceWorker.controller);
    await p.context().setOffline(true);
    await p.reload();
    await p.waitForFunction(() => S.kelas.length === 1);
    await p.evaluate(() => go('absen'));
    assert.equal(await p.evaluate(() => U.absen.rec.m2.status), 'S');
    await p.setViewportSize({width: 320, height: 700});
    await p.selectOption('#abs-status', 'S');
    assert.equal(await p.evaluate(() => $('#abs-scroll').scrollWidth <= $('#abs-scroll').clientWidth), true);
    await p.click('#abs-reset');
    await p.click('[data-act="semuaHadir"]');
    await p.click('[data-r="0"]');
    assert.equal(await p.evaluate(() => U.absen.rec.m2.status), 'S');
    await p.click('[data-act="semuaHadir"]');
    await p.click('[data-r="1"]');
    assert.equal(await p.evaluate(() => absCounts().H), 4);
    await p.evaluate(async () => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function(r) {
        if (this.name === 'rekam') throw Error('Simulasi gagal');
        return put.call(this, r);
      };
      try { await simpanAbsen(); } finally { IDBObjectStore.prototype.put = put; }
    });
    assert.equal(await save.innerText(), 'Simpan absensi');
    assert.equal(await p.evaluate(async () => (await DB.semua('sesi'))[0].saved), false);
    await p.evaluate(async () => {
      const pending = simpanAbsen();
      setStatus('m1', 'A');
      await pending;
    });
    assert.equal(await save.innerText(), 'Simpan absensi');
    assert.equal(await p.evaluate(async () => (await DB.semua('sesi'))[0].saved), false);
    await save.click();
    await p.waitForFunction(() => U.absen.sesi.saved);
    assert.equal(await p.evaluate(async () => (await DB.semua('rekam')).find(r => r.siswaId === 'm1').status), 'A');
    await p.setViewportSize({width: 1280, height: 800});
    await p.fill('#abs-query', 'Dina');
    await rows.locator('.dots').click();
    assert.equal(await p.evaluate(async () => (await DB.semua('rekam')).find(r => r.siswaId === 'm3').aktif), 1);
    await p.fill('#abs-date', '2026-01-15');
    assert.equal(await rows.count(), 4);
    await save.click();
    await p.waitForFunction(() => U.absen.sesi.saved);
    assert.equal(await p.evaluate(async () => (await DB.semua('sesi')).length), 2);
    const m = await buka(true);
    await m.click('#abs-save button');
    assert.match(await m.innerText('#abs-save'), /sementara/i);
    assert.deepEqual(errors, []);
    console.log('OK: pencarian, filter, simpan, luring, konfirmasi, pembatalan transaksi, edit saat simpan, memori');
  } finally { await browser.close(); }
}
run().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => server.close());
