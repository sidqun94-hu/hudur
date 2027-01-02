const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const server = http.createServer((req, res) => {
  const file = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
  if (!/^(fonts\/)?[\w.-]+\.(js|css|html|webmanifest|woff2|svg|png)$/.test(file)) return res.writeHead(404).end();
  const mime = { '.css':'text/css', '.js': 'application/javascript', '.html': 'text/html', '.webmanifest': 'application/manifest+json' };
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
      await p.clock.setFixedTime(new Date('2027-01-20T03:00:00Z'));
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
    const snap=async name=>{
      if(process.env.SNAP){
        await p.evaluate(async()=>{await document.fonts.ready; $('#toast').classList.remove('on');});
        await p.waitForTimeout(550);
        await p.screenshot({path:path.resolve(process.env.SNAP,name+'.png')});
      }
    };
    await p.waitForSelector('#splash',{state:'detached'});
    await snap('absen');
    const rows = p.locator('#abs-rows .arow:visible');
    async function filter(v) {
      await p.click('#v-filter');
      await p.locator('[name=vs][value="'+v+'"] + span').click();
      await p.click('#va');
    }
    const save = p.locator('#abs-save button');
    await p.fill('#abs-query', '0012');
    assert.equal(await rows.locator('.name').innerText(), 'Citra');
    await rows.locator('[data-act=alasanAbsen]').click(); await p.locator('[data-pilih="S"]').click();
    await p.fill('#abs-query', 'ALI');
    await rows.locator('[data-act=alasanAbsen]').click(); await p.locator('[data-pilih="I"]').click();
    await filter('S');
    assert.equal(await rows.count(), 0);
    await p.click('#abs-reset');
    await filter('absen');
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
    await filter('S');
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
    assert.equal(await save.innerText(), 'Simpan');
    assert.equal(await p.evaluate(async () => (await DB.semua('sesi'))[0].saved), false);
    await p.evaluate(async () => {
      const pending = simpanAbsen();
      setStatus('m1', 'A');
      await pending;
    });
    assert.equal(await save.innerText(), 'Simpan');
    assert.equal(await p.evaluate(async () => (await DB.semua('sesi'))[0].saved), false);
    await save.click();
    await p.waitForFunction(() => U.absen.sesi.saved);
    assert.equal(await p.evaluate(async () => (await DB.semua('rekam')).find(r => r.siswaId === 'm1').status), 'A');
    await p.setViewportSize({width: 1280, height: 800});
    await p.fill('#abs-query', 'Dina');
    await rows.locator('.dots').click();
    assert.equal(await p.evaluate(async () => (await DB.semua('rekam')).find(r => r.siswaId === 'm3').aktif), 1);
    await p.fill('#abs-date', '2027-01-14');
    assert.equal(await rows.count(), 4);
    await save.click();
    await p.waitForFunction(() => U.absen.sesi.saved);
    assert.equal(await p.evaluate(async () => (await DB.semua('sesi')).length), 2);
    await p.setViewportSize({width:360,height:800});
    await p.evaluate(()=>{
      S.set.waliKelas='k'; S.set.liburHari=[5]; S.set.liburan=[];
      S.kelas[0].jadwal=[{h:1,mulai:'08:00',selesai:'09:00'}];
      S.set.liburan.push({id:'r',nama:'Rapat awal semester',dari:today(),sampai:today(),libur:false});
      go('home');
    });
    await snap('home');
    await p.click('.v-date');
    await snap('kalender');
    await p.fill('#kal-n','Rapat guru');
    await p.fill('#kal-a','2027-01-14');
    await p.click('[data-act=liburTambah]');
    assert.equal(await p.evaluate(()=>liburInfo('2027-01-14')),'');
    await p.click('[data-act=editAgenda][data-id=r]');
    await p.fill('#kal-n','Rapat evaluasi');
    await p.click('[data-act=liburTambah]');
    assert.equal(await p.evaluate(()=>liburan().find(a=>a.id==='r').nama),'Rapat evaluasi');
    await p.click('[data-act=bulanV] >> nth=0');
    assert.equal(await p.getAttribute('#v-month','data-ym'),'2026-12');
    await p.evaluate(async()=>{await Sheet.close();go('jadwal'); W.tgl='2027-01-14';waliBuka('harian');});
    await snap('wali');
    await p.fill('#vw-q','0012');
    assert.equal(await p.locator('.wr-r:visible').count(),1);
    await p.click('.wr-r:visible [data-act=alasanAbsen]');
    await p.click('[data-pilih=S]');
    await p.click('[data-act=waliSimpan]');
    await p.waitForFunction(()=>hariDoc('k',W.tgl).saved);
    await p.click('[data-act=buku]');
    await snap('buku');
    assert.equal(await p.locator('#v-book input').count(),5);
    await p.selectOption('[data-day="5"][data-index="0"]','A');
    await p.check('#v-book input[value="5"]');
    await p.check('#v-book input[value="4"]');
    p.once('dialog',d=>d.accept());
    await p.click('#v-save');
    await p.waitForFunction(()=>hariSemua('k').length===3);
    assert.equal(await p.evaluate(async()=>{
      try{await DB.tambahHari([{k:'wh:k|2027-01-10',v:{}},{k:'wh:k|2027-01-14',v:{}}]);}catch{}
      return (await DB.semua('meta')).some(a=>a.k==='wh:k|2027-01-10');
    }),false);
    assert.deepEqual(await p.evaluate(()=>{
      const d=laporanBK('k','2027-01-08','2027-01-14',1,90);
      return [d.days.length,d.docs.length,d.rows[0].c.A,d.rows[2].c.S,d.rows[1].c.H];
    }),[6,3,1,1,3]);
    await p.evaluate(()=>{S.set.nama='Guru Contoh';S.set.sekolah='Madrasah Contoh';waliBuka('siswa');});
    await p.fill('#vw-q','0013');
    assert.equal(await p.locator('#wali button.row[data-act=waliProfil]:visible').count(),1);
    await p.evaluate(()=>waliBuka('rekap'));
    await p.click('[data-act=bk]');
    await p.uncheck('#bk-only');
    assert.equal(await p.locator('#bk-preview .v-line').count(),4);
    await p.evaluate(()=>{window.print=()=>{};});
    await p.click('#bk-p');
    await p.waitForSelector('#print-root .lp',{state:'attached'});
    const pdf=await p.pdf({format:'A4',printBackground:true});
    assert.ok(pdf.length>5000);
    await p.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
    const dl=p.waitForEvent('download');
    await p.click('#bk-x');
    const file=await (await dl).path();
    const sheet=await p.evaluate(bytes=>{
      const wb=XLSX.read(new Uint8Array(bytes),{type:'array'});
      return XLSX.utils.sheet_to_json(wb.Sheets.Laporan,{header:1});
    },Array.from(fs.readFileSync(file)));
    assert.equal(sheet[3][4],1);
    assert.equal(sheet[5][3],1);
    if(process.env.CONTOH){
      fs.writeFileSync(path.resolve(process.env.CONTOH,'Contoh-BK.pdf'),pdf);
      fs.copyFileSync(file,path.resolve(process.env.CONTOH,'Contoh-BK.xlsx'));
    }
    await p.evaluate(async()=>{
      await Sheet.close();waliTutup();U.rekap.mode='nilai';go('rekap');
    });
    await p.click('[data-act=studio]');
    await p.click('#ak-soal .ak-h');
    await p.click('#so-b summary');
    await p.fill('#vs-items','Penjumlahan | Berapa 2 + 3? | B | 4 | 5 | 6 | 7\nStrategi | Jelaskan cara menjumlahkan. | 2 poin untuk langkah dan 2 poin untuk hasil.');
    await p.click('#vs-save');
    await p.click('#vs-check');
    await p.waitForSelector('[data-out="1"]');
    const download=p.waitForEvent('download');
    await p.click('[data-out="1"]');
    const doc=fs.readFileSync(await (await download).path());
    const xml=await p.evaluate(bytes=>{
      const z=XLSX.CFB.read(new Uint8Array(bytes),{type:'array'});
      return new TextDecoder().decode(XLSX.CFB.find(z,'/word/document.xml').content);
    },Array.from(doc));
    assert.ok(xml.includes('Berapa 2 + 3?')&&!xml.includes('2 poin'));
    await p.evaluate(async()=>{
      await Sheet.close();
      S.ujian.s={id:'s',nama:'Uji',jenis:'asts',kelas:['k'],lembar:'madrasah',op:5,n:5,kunci:[...'ABCDE'],bobotU:20,sem:Core.semKey(S.set),tgl:today(),kertas:{m0:{j:[[0],[1],[2],[3],[]],r:[],ck:true,u:null}}};
      koreksiBuka('s');
    });
    await p.click('[data-act=skorButir]');
    for(let i=0;i<5;i++)await p.locator('#vu-list input').nth(i).fill(i===4?'0':'4');
    await p.click('#vu-save');
    await p.waitForFunction(()=>S.ujian.s.kertas.m0.u===80);
    assert.equal(await p.evaluate(()=>skorKertas(S.ujian.s,S.ujian.s.kertas.m0).akhir),80);
    await p.click('[data-act=analisisButir]');
    assert.equal(await p.locator('.sheet-b .v-grid tbody tr').count(),5);
    await p.evaluate(async()=>{
      await Sheet.close();koreksiTutup();
      for(let j=4;j<50;j++){
        S.siswa.push({id:'m'+j,nama:'Siswa Contoh Dengan Nama Panjang '+(j+1),no:j+1,nis:'000'+j,kelasId:'k'});
        hariSemua('k').forEach(d=>d.st['m'+j]='H');
      }
      S.siswa.forEach(m=>setNilai('k',Core.semKey(S.set),m.id,{asts:85,asat:90}));
      U.rekap.kelasId='k'; U.rekap.sem=Core.semKey(S.set);
      go('absen');U.absen.tanggal='2027-01-12';renderAbsen();
      await simpanAbsen();go('jadwal');
    });
    await snap('jadwal');
    for(const [name,print,exportFile] of [['Kehadiran','cetakRekap','eksporRekap'],['Nilai','cetakNilai','eksporNilai'],['Harian','waliCetak','waliExcel']]){
      await p.evaluate(f=>window[f](false),print);
      await p.waitForFunction(()=>document.querySelector('#print-root')?.textContent.includes('Panjang 50'));
      const bytes=await p.pdf({format:'A4',printBackground:true});
      await p.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
      if(process.env.SNAP)fs.writeFileSync(path.resolve(process.env.SNAP,name+'.pdf'),bytes);
      const down=p.waitForEvent('download');
      await p.evaluate(f=>window[f](false),exportFile);
      const workbook=fs.readFileSync(await (await down).path());
      const cells=await p.evaluate(arr=>{
        const book=XLSX.read(new Uint8Array(arr),{type:'array'});
        return XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]],{header:1}).flat();
      },Array.from(workbook));
      assert.ok(cells.includes('Siswa Contoh Dengan Nama Panjang 50'));
      assert.ok(cells.includes('00049'));
      if(name==='Nilai')assert.ok(cells.includes(85));
    }
    const m = await buka(true);
    await m.click('#abs-save button');
    assert.match(await m.innerText('#abs-save'), /sementara/i);
    assert.deepEqual(errors, []);
    console.log('OK: absensi, luring, transaksi, memori, Kaldik, buku kelas, BK, studio, skor, PDF, Word dan Excel');
  } finally { await browser.close(); }
}
run().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => server.close());
