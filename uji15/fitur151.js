'use strict';
/* Hudur 15.1: jurnal pertemuan, tempel nilai, dan remedial.
   Jurnal disimpan di catatan sesi: materi (sudah ada sejak versi lama), tugas, jurnal.
   Nilai remedial disimpan di S.set.remedial[kelas|semester][kolom][siswa] = { a: nilai awal, r: nilai remedial, k: KKTP }.
   Nilai yang dipakai tetap berada di S.nilai, jadi rekap, Excel, cetak, dan koreksi kamera tidak berubah. */

/* ---------- jurnal ---------- */
const jurnalIsi = (s) => !!(s && s.materi && s.materi.trim());
const jurnalBaris = (s) => '<button class="jr-baris" id="jr-baris" data-act="pertemuan">' + ico('note') + '<span><b>Jurnal</b>' + (jurnalIsi(s) ? esc(s.materi) : 'Materi belum diisi') + '</span>' + ico('arrow') + '</button>';
function sesiJurnal(kid, r) {
  const ada = sesiPeriode(kid, r), id = new Set(ada.map((s) => s.id));
  S.sesi.forEach((s) => { if (s.kelasId === kid && !id.has(s.id) && !s.saved && (s.materi || s.tugas || s.jurnal) && Core.inPeriod(s, r)) ada.push(s); });
  return ada.slice().sort((a, b) => a.tanggal.localeCompare(b.tanggal) || (a.ke || 0) - (b.ke || 0));
}
function takHadir(s) {
  if (!s.saved) return 'Absensi belum disimpan';
  const l = siswaKelas(s.kelasId, false).map((m) => [m, getRec(s.id, m.id)]).filter((x) => x[1] && x[1].status !== 'H');
  return l.length ? l.map((x) => x[0].nama + ' (' + x[1].status + ')').join(', ') : 'Nihil';
}
/* pertemuan sebelumnya di kelas ini, dan pertemuan bernomor sama di kelas lain dengan mapel sama */
function acuanJurnal(kid, tanggal, nomor) {
  const k = kelasById(kid), lalu = S.sesi.filter((s) => s.kelasId === kid && s.tanggal < tanggal && jurnalIsi(s)).sort((a, b) => b.tanggal.localeCompare(a.tanggal))[0];
  const sem = Core.semKey(S.set), sama = k && kelasUrut().filter((x) => x.id !== kid && x.mapel === k.mapel && cmpTingkat(x.nama) === cmpTingkat(k.nama));
  let par = null; (sama || []).some((x) => { const s = S.sesi.find((q) => q.kelasId === x.id && q.ke === nomor && (!q.sem || q.sem === sem) && jurnalIsi(q)); if (s) par = { k: x, s }; return !!s; });
  return { lalu, par };
}
/* "10.2" -> 10, "XI A" -> XI; kelas paralel hanya dicari pada tingkat yang sama */
const cmpTingkat = (n) => (/^\s*([0-9]+|[ivx]+)/i.exec(String(n)) || ['', String(n)])[1].toUpperCase();
function formJurnal(o) {
  const s = o.sesi || {}, k = kelasById(o.kelasId), a = acuanJurnal(o.kelasId, o.tanggal, o.ke);
  const ta = (id, label, v, ph, n) => '<div class="field"><label for="' + id + '">' + label + '</label><textarea id="' + id + '" rows="' + n + '" maxlength="600" placeholder="' + ph + '">' + esc(v || '') + '</textarea></div>';
  Sheet.show({
    title: 'Jurnal ' + Core.fmtPendek(o.tanggal),
    body: '<p class="note" style="margin-top:0">Kelas <b>' + esc(k.nama + ', ' + k.mapel) + '</b></p>' +
      (a.lalu ? '<p class="jr-lalu"><b>Pertemuan lalu, ' + Core.fmtPendek(a.lalu.tanggal) + '</b>' + esc(a.lalu.materi) + (a.lalu.tugas ? '<br>Tugas: ' + esc(a.lalu.tugas) : '') + '</p>' : '') +
      (a.par && !jurnalIsi(s) ? '<button class="btn ghost block jr-salin" id="jr-salin">' + ico('note') + '<span>Salin dari kelas ' + esc(a.par.k.nama) + ': ' + esc(a.par.s.materi) + '</span></button>' : '') +
      ta('f-materi', 'Materi', s.materi, 'Contoh: Syarat dan rukun zakat', 2) + ta('f-tugas', 'Tugas untuk siswa', s.tugas, 'Boleh dikosongkan', 2) + ta('f-jurnal', 'Catatan kelas', s.jurnal, 'Kendala, suasana kelas, tindak lanjut', 3) +
      '<div class="field jr-ke"><label for="f-ke">Pertemuan ke</label><input id="f-ke" type="number" inputmode="numeric" min="1" value="' + (o.ke || 1) + '"></div>',
    foot: (o.hapus ? '<button class="btn danger" data-act="hapusSesi">Hapus pertemuan</button>' : '') + '<button class="btn primary" id="jr-ok">Simpan jurnal</button>',
    onMount: (el) => {
      const b = $('#jr-salin', el); if (b) b.addEventListener('click', () => { $('#f-materi', el).value = a.par.s.materi; if (!$('#f-tugas', el).value) $('#f-tugas', el).value = a.par.s.tugas || ''; b.remove(); });
      $('#jr-ok', el).addEventListener('click', async (e) => {
        const btn = e.currentTarget, n = parseInt(val('f-ke'), 10), baru = { materi: val('f-materi'), tugas: val('f-tugas'), jurnal: val('f-jurnal') }; if (n > 0) baru.ke = n;
        btn.disabled = true;
        const t = o.sesi || ensureSesi();
        try { await DB.taruh('sesi', Object.assign({}, t, baru)); } catch (x) { console.error(x); btn.disabled = false; toast('Jurnal gagal disimpan. Coba lagi sebelum menutup.', 5000); return; }
        Object.assign(t, baru);
        Sheet.close().then(() => { o.sesudah(t); toast('Jurnal tersimpan'); });
      });
    }
  });
}
function jurnalDiAbsen(s) {
  const p = $('#abs-ke span'), b = $('#jr-baris'); if (p) p.textContent = 'Pertemuan ' + s.ke; if (b) b.outerHTML = jurnalBaris(s);
}
function jurnalUbah(d) {
  const s = S.sesi.find((x) => x.id === d.id); if (!s) return;
  formJurnal({ sesi: s, kelasId: s.kelasId, tanggal: s.tanggal, ke: s.ke, sesudah: () => { const y = $('#rekap-scroll').scrollTop; if (U.tab === 'rekap') { renderRekap(); $('#rekap-scroll').scrollTop = y; } else refresh(); } });
}
function renderJurnal() {
  const R = U.rekap, el = $('#rekap-scroll'), k = kelasById(R.kelasId), r = periodFor('semester', R.sem), l = sesiJurnal(k.id, r), kosong = l.filter((s) => !jurnalIsi(s)).length, lihat = (R.jrKosong && kosong ? l.filter((s) => !jurnalIsi(s)) : l).slice().reverse();
  let h = '<div class="rk-head"><h1>Rekap jurnal</h1><div class="rk-tools"><button class="chipbtn" data-act="pilihKelas" data-t="rekap">' + esc(k.nama) + ', ' + esc(k.mapel) + ico('chev') + '</button><button class="chipbtn" data-act="pilihSem">' + esc(Core.semNama(stDari(R.sem)).replace(/^Semester /, '')) + ico('chev') + '</button></div></div>' + modeRekap('jurnal');
  if (!l.length) h += '<div class="empty"><h3>Belum ada pertemuan</h3><p>Jurnal diisi dari layar Absen. Setiap pertemuan yang tersimpan muncul di sini.</p><button class="btn primary" data-act="mulai" data-k="' + k.id + '">Mulai absen</button></div>';
  else h += '<div class="nl-aksi jr-aksi"><button class="btn primary" data-act="jurnalPdf">Cetak / PDF</button><button class="btn ghost" data-act="jurnalExcel">' + ico('down') + 'Excel</button></div>' +
    '<div class="nl-info"><span>' + (l.length - kosong) + ' dari ' + l.length + ' pertemuan berjurnal</span>' + (kosong ? '<button class="linkbtn" data-act="jurnalSaring">' + (R.jrKosong ? 'Tampilkan semua' : 'Lihat ' + kosong + ' yang kosong') + '</button>' : '') + '</div><div class="rows jr-daftar">' +
    lihat.map((s) => '<button class="row" data-act="jurnalUbah" data-id="' + esc(s.id) + '"><span class="badge">' + (s.ke || '–') + '</span><span class="row-main"><b class="' + (jurnalIsi(s) ? '' : 'jr-kosong') + '">' + (jurnalIsi(s) ? esc(s.materi) : 'Materi belum diisi') + '</b><span>' + Core.fmtPanjang(s.tanggal) + '</span>' + (s.tugas ? '<span>Tugas: ' + esc(s.tugas) + '</span>' : '') + (s.jurnal ? '<span>Catatan: ' + esc(s.jurnal) + '</span>' : '') + '<span>Tidak hadir: ' + esc(takHadir(s)) + '</span></span></button>').join('') + '</div>';
  el.innerHTML = h; el.classList.remove('fit'); masuk(el);
}
function bahanJurnal() {
  const k = kelasById(U.rekap.kelasId), st = stDari(U.rekap.sem), l = sesiJurnal(k.id, periodFor('semester', U.rekap.sem));
  return { k, st, nama: bersih('Jurnal ' + k.nama + ' ' + k.mapel + ' ' + st.semester + ' ' + st.tahun), head: ['Ke', 'Tanggal', 'Materi', 'Tugas', 'Catatan kelas', 'Tidak hadir'], rows: l.map((s) => [s.ke || '', Core.fmtPanjang(s.tanggal), s.materi || 'Belum diisi', s.tugas || '', s.jurnal || '', takHadir(s)]) };
}
function jurnalPdf() {
  const d = bahanJurnal();
  jalankanCetak('<section class="lp lp-jr">' + kopLp('Jurnal mengajar') + '<h1 class="lp-h">JURNAL MENGAJAR GURU</h1>' + metaLp([['Kelas', d.k.nama], ['Mata pelajaran', d.k.mapel], ['Tahun ajaran', d.st.tahun + ', Semester ' + d.st.semester], ['Guru', S.set.nama || '-']]) + tabelV(d.head, d.rows) +
    '<div class="lp-ttd"><div><span>Mengetahui,</span><span>Kepala Madrasah</span><i></i><span class="gr">(................................)</span></div><div><span>' + hx(Core.fmtPanjang(today())) + '</span><span>Guru ' + hx(d.k.mapel) + '</span><i></i><span class="gr"><b>' + hx(S.set.nama || '................................') + '</b></span></div></div></section>', d.nama);
}
function jurnalExcel() {
  const d = bahanJurnal(); return excelV(d.nama, 'Guru: ' + (S.set.nama || '-') + (S.set.sekolah ? ' · ' + S.set.sekolah : ''), d.head, d.rows, [6, 24, 40, 30, 34, 36]);
}
/* beranda: pertemuan 14 hari terakhir yang absensinya tersimpan tetapi jurnalnya kosong */
function jurnalKartu() {
  const batas = Core.ymd(Core.addDays(Core.parseYmd(today()), -14)), ks = new Set(kelasUrut().map((k) => k.id)), l = S.sesi.filter((s) => s.saved && !s.contoh && ks.has(s.kelasId) && s.tanggal >= batas && s.tanggal <= today() && !jurnalIsi(s)).sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  if (!l.length) return '';
  const k = kelasById(l[0].kelasId);
  return '<button class="v-card" data-act="jurnalUbah" data-id="' + esc(l[0].id) + '"><small>Jurnal · ' + l.length + ' belum diisi</small><b>' + esc(k.nama + ' · ' + k.mapel) + '</b>' + Core.fmtPanjang(l[0].tanggal) + ' ›</button>';
}

/* ---------- remedial ---------- */
const efektif = (x) => Math.max(x.a, Math.min(x.r, x.k));
const remedKol = (key, kol) => ((S.set.remedial || {})[key] || {})[kol] || {};
/* catatan remedial hanya berlaku bila nilai yang tersimpan memang hasilnya; nilai yang diganti lewat impor atau kamera otomatis menggugurkannya */
function remedOf(key, mid, kol) { const x = remedKol(key, kol)[mid], v = ((S.nilai[key] || {})[mid] || {})[kol]; return x && v === efektif(x) ? x : null; }
function lupaRemed(key, mid, kols) { let ada = false; kols.forEach((c) => { const o = remedKol(key, c); if (o[mid]) { delete o[mid]; ada = true; } }); if (ada) saveSet(); }
function catatRemed(key, mid, kol, x) { const a = S.set.remedial || (S.set.remedial = {}), b = a[key] || (a[key] = {}), c = b[kol] || (b[kol] = {}); c[mid] = x; }
const tandaR = (key, mid, kol) => { const x = remedOf(key, mid, kol); return x ? '<small class="rm-t" title="Remedial ' + fmtN(x.r) + ', nilai awal ' + fmtN(x.a) + '">R</small>' : ''; };
function kolIni() { const k = kelasById(U.rekap.kelasId), sem = semNilai(k), kol = U.rekap.kol; return { k, sem, kol, key: kunciNilai(k.id, sem), nm: namaKol(k.id, sem, kol), rows: dataNilai(k, sem).rows }; }
/* nilai dan catatan remedial ditulis dalam satu transaksi dan ditunggu tuntas; bila gagal, keduanya kembali seperti semula */
async function ubahNilai(key, fn) {
  const sn = JSON.stringify(S.nilai[key] || {}), sr = JSON.stringify((S.set.remedial || {})[key] || null);
  fn();
  try { await DB.taruh('meta', [{ k: 'nilai:' + key, v: S.nilai[key] || {} }, { k: 'settings', v: S.set }]); } catch (e) {
    S.nilai[key] = JSON.parse(sn); const r = JSON.parse(sr); if (r) (S.set.remedial || (S.set.remedial = {}))[key] = r; else if (S.set.remedial) delete S.set.remedial[key];
    saveSet(); throw e;
  }
}
function remedial() {
  const c = kolIni(), kktp = +S.set.kktp, n = nilaiKelas(c.k.id, c.sem);
  const l = c.rows.map((o) => { const x = remedOf(c.key, o.m.id, c.kol), v = (n[o.m.id] || {})[c.kol]; return { m: o.m, x, a: x ? x.a : v }; }).filter((o) => o.a != null && (o.x || o.a < kktp));
  if (!l.length) { toast('Tidak ada nilai di bawah KKTP ' + fmtN(kktp)); return; }
  Sheet.show({
    title: 'Remedial ' + c.nm,
    body: '<p class="note" style="margin-top:0">' + l.length + ' siswa di bawah KKTP. Nilai akhir remedial paling tinggi ' + fmtN(kktp) + ', dan nilai awal tetap tercatat. Kosongkan untuk kembali ke nilai awal.</p><div class="nl ni" id="rm-l">' +
      l.map((o) => '<div class="nl-r rm-r" data-m="' + esc(o.m.id) + '"><label class="nm" for="rm-' + esc(o.m.id) + '">' + esc(o.m.nama) + '<small>Awal ' + fmtN(o.a) + '</small></label><b></b><input id="rm-' + esc(o.m.id) + '" type="text" inputmode="decimal" autocomplete="off" maxlength="6" placeholder="–" value="' + (o.x ? fmtN(o.x.r) : '') + '"></div>').join('') + '</div>',
    foot: '<button class="btn ghost" data-act="tutup">Batal</button><button class="btn primary" id="rm-ok">Simpan remedial</button>',
    onMount: (s) => {
      const lukis = () => $$('.rm-r', s).forEach((r, i) => { const p = Core.bacaNilai($('input', r).value); $('input', r).classList.toggle('bad', !!p.salah); $('b', r).textContent = p.salah || p.v == null ? '' : fmtN(efektif({ a: l[i].a, r: p.v, k: kktp })); });
      $('#rm-l', s).addEventListener('input', lukis); lukis();
      $('#rm-ok', s).addEventListener('click', async (ev) => {
        const isi = $$('.rm-r input', s).map((i) => Core.bacaNilai(i.value)); if (isi.some((p) => p.salah)) { toast('Nilai harus angka 0 sampai 100'); return; }
        const b = ev.currentTarget; let j = 0; b.disabled = true;
        try { await ubahNilai(c.key, () => l.forEach((o, i) => {
          if (isi[i].v == null) { if (o.x) setNilai(c.k.id, c.sem, o.m.id, { [c.kol]: o.a }); return; }
          const x = { a: o.a, r: isi[i].v, k: kktp }; setNilai(c.k.id, c.sem, o.m.id, { [c.kol]: efektif(x) }); catatRemed(c.key, o.m.id, c.kol, x); j++;
        })); } catch (e) { b.disabled = false; gagalBarang(e); return; }
        U.rekap.urung = null;
        Sheet.close().then(() => { renderRekap(); toast(j + ' nilai remedial tersimpan'); });
      });
    }
  });
}

/* ---------- tempel nilai ---------- */
/* satu kolom angka = urut daftar siswa; ada nama atau NIS = dicocokkan. Baris kosong tetap memakan satu urutan. */
function bacaTempelan(teks) {
  const br = teks.replace(/\r\n?/g, '\n').replace(/\n+$/, '').split('\n').map((t) => t.split(/\t|;/).map((x) => x.trim())), huruf = (t) => /\p{L}/u.test(t), angka = (t) => t !== '' && !Core.bacaNilai(t).salah && Core.bacaNilai(t).v != null;
  const urai = br.map((c) => {
    if (c.length === 1) { const m = /^(?:\d{1,3}[.)]\s+)?(.*\p{L}.*?)\s+(\d{1,3}(?:[.,]\d+)?)$/u.exec(c[0]); if (m) c = [m[1], m[2]]; }
    const i = c.findIndex(huruf), nis = c.find((t) => /^\d{4,}$/.test(t)) || '', dari = i >= 0 ? i + 1 : nis ? c.indexOf(nis) + 1 : 0, sel = c.slice(dari).filter((t) => t !== '');
    return { nama: i >= 0 ? c[i] : '', nis, teks: sel.length ? sel[sel.length - 1] : '', ada: c.some((t) => t !== '') };
  });
  /* baris judul, misalnya "Nilai" atau "No, Nama, Nilai" */
  if (urai.length > 1 && !angka(urai[0].teks) && br[0].some(huruf) && br[0].every((t) => !angka(t))) urai.shift();
  const bernama = urai.filter((x) => (x.nama || x.nis) && angka(x.teks)).length, polos = urai.filter((x) => !x.nama && !x.nis && angka(x.teks)).length;
  if (bernama > polos) return { cara: 'nama', items: urai.filter((x) => (x.nama || x.nis) && x.teks !== '') };
  return { cara: 'urut', items: urai.map((x) => ({ teks: x.nama || x.nis || x.teks })) };
}
function rencanaTempel(teks, c) {
  const p = bacaTempelan(teks), n = nilaiKelas(c.k.id, c.sem), siswa = c.rows.map((o) => o.m), out = { cara: p.cara, l: [], tak: [], salah: [] };
  const masukkan = (m, t) => { const q = Core.bacaNilai(t); if (q.salah) out.salah.push(m.nama + ': ' + t); else if (q.v != null) { const lama = (n[m.id] || {})[c.kol]; if (lama !== q.v) out.l.push({ m, v: q.v, lama }); else out.sama = (out.sama || 0) + 1; } };
  if (p.cara === 'nama') { const r = Core.cocokNilai(siswa, p.items); r.cocok.forEach((x) => masukkan(x.m, x.it.teks)); out.tak = r.tak.map((x) => x.nama || x.nis); }
  else p.items.forEach((x, i) => { if (siswa[i]) masukkan(siswa[i], x.teks); else if (x.teks) out.tak.push('Baris ' + (i + 1) + ': ' + x.teks); });
  return out;
}
function nilaiTempel(awal) {
  const c = kolIni(); let R = null;
  Sheet.show({
    title: 'Tempel ' + c.nm,
    body: '<div class="field"><label for="tp-t">Salin dari Excel atau Google Sheet, lalu tempel di sini</label><textarea id="tp-t" rows="5" placeholder="85&#10;90&#10;78"></textarea></div><p class="note">Satu kolom angka diisikan menurut urutan daftar siswa. Bila ikut menyalin kolom nama atau NIS, nilainya dicocokkan ke siswanya.</p><div id="tp-h" aria-live="polite"></div>',
    foot: '<button class="btn ghost" data-act="tutup">Batal</button><button class="btn primary" id="tp-ok" disabled>Isikan</button>',
    onMount: (s) => {
      const t = $('#tp-t', s), ok = $('#tp-ok', s);
      const lihat = () => {
        R = t.value.trim() ? rencanaTempel(t.value, c) : null; ok.disabled = !R || !R.l.length; ok.textContent = R && R.l.length ? 'Isikan ' + R.l.length + ' nilai' : 'Isikan';
        if (!R) { $('#tp-h', s).innerHTML = ''; return; }
        const timpa = R.l.filter((x) => x.lama != null).length, w = (j, a) => (a.length ? '<p class="tp-w"><b>' + a.length + ' ' + j + '</b> ' + esc(a.slice(0, 6).join(', ')) + (a.length > 6 ? ', dan lainnya' : '') + '</p>' : '');
        $('#tp-h', s).innerHTML = '<p class="note"><b>' + (R.cara === 'nama' ? 'Dicocokkan menurut nama atau NIS.' : 'Diisikan menurut urutan daftar.') + '</b> ' + (timpa ? timpa + ' nilai lama akan ditimpa.' : 'Tidak ada nilai lama yang ditimpa.') + (R.sama ? ' ' + R.sama + ' nilai sudah sama.' : '') + '</p>' + w('dilewati karena bukan angka 0 sampai 100:', R.salah) + w('tidak menemukan siswanya:', R.tak) +
          '<div class="tp-l">' + R.l.map((x) => '<div><span>' + esc(x.m.nama) + '</span><b>' + (x.lama != null ? '<s>' + fmtN(x.lama) + '</s> ' : '') + fmtN(x.v) + '</b></div>').join('') + '</div>';
      };
      t.addEventListener('input', lihat); if (awal) { t.value = awal; lihat(); } else t.focus();
      ok.addEventListener('click', async () => {
        const u = { key: c.key, kol: c.kol, l: R.l.map((x) => ({ id: x.m.id, v: x.lama == null ? null : x.lama, rm: remedOf(c.key, x.m.id, c.kol) })) };
        const j = R.l.length, l = R.l; ok.disabled = true;
        try { await ubahNilai(c.key, () => l.forEach((x) => setNilai(c.k.id, c.sem, x.m.id, { [c.kol]: x.v }))); } catch (e) { ok.disabled = false; gagalBarang(e); return; }
        U.rekap.urung = u; Sheet.close().then(() => { renderRekap(); toast(j + ' nilai terisi'); });
      });
    }
  });
}
async function nilaiUrung() {
  const u = U.rekap.urung, c = kolIni(); if (!u || u.key !== c.key || u.kol !== c.kol) return;
  try { await ubahNilai(c.key, () => u.l.forEach((x) => { setNilai(c.k.id, c.sem, x.id, { [c.kol]: x.v }); if (x.rm) catatRemed(c.key, x.id, c.kol, x.rm); })); } catch (e) { gagalBarang(e); return; }
  U.rekap.urung = null; renderRekap(); toast('Tempelan dibatalkan');
}
const alatNilai = (key, kol) => '<div class="ni-alat"><button class="pick" data-act="nilaiTempel">Tempel nilai</button><button class="pick" data-act="remedial">Remedial</button>' + (U.rekap.urung && U.rekap.urung.key === key && U.rekap.urung.kol === kol ? '<button class="pick on" data-act="nilaiUrung">Urungkan tempelan</button>' : '') + '</div>';
document.addEventListener('paste', (e) => {
  const i = e.target; if (!i.closest || !i.closest('#rekap-scroll .nl-r') || i.tagName !== 'INPUT') return;
  const t = (e.clipboardData || window.clipboardData).getData('text'); if (!/[\n\t]/.test(t.trim())) return;
  e.preventDefault(); const b = i.closest('.nl-r'), n = $$('#rekap-scroll .nl-r').indexOf(b);
  nilaiTempel(bacaTempelan(t).cara === 'urut' ? '\n'.repeat(n) + t : t);
});
Object.assign(AKSI, {
  jurnalUbah, jurnalPdf, jurnalExcel, remedial, nilaiUrung, nilaiTempel: () => nilaiTempel(),
  jurnalSaring: () => { U.rekap.jrKosong = !U.rekap.jrKosong; renderRekap(); }
});
