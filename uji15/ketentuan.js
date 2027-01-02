'use strict';
/* Hudur 15.5, Studio soal: ketentuan pembuatan soal dari surat panitia.
   Surat (PDF atau Word) dibaca di perangkat ini; yang disimpan hanya angka dan aturannya, bukan isi suratnya.
   S.set.ketentuan = [{ id, nama, kelas, surat, pg, op, hots, essay, hotsE, asing, asingE, stim, kertas, kiri, lain, font, ukuran, spasi, sumatif, batas, t }] */
const KT_ANGKA = [['pg', 'Jumlah pilihan ganda'], ['op', 'Opsi tiap soal'], ['hots', 'HOTS pilihan ganda, minimal'], ['asing', 'Bahasa asing pilihan ganda, minimal'], ['essay', 'Jumlah essay'], ['hotsE', 'HOTS essay, minimal'], ['asingE', 'Bahasa asing essay, minimal']];
const KT_LAIN = [['stim', 'Stimulus HOTS'], ['kertas', 'Kertas'], ['kiri', 'Batas kiri (cm)'], ['lain', 'Batas lain (cm)'], ['font', 'Huruf'], ['ukuran', 'Ukuran huruf'], ['spasi', 'Spasi'], ['sumatif', 'Nomor Sumatif'], ['batas', 'Batas pengumpulan']];
const ktDaftar = () => (S.set.ketentuan || []).slice().sort((a, b) => b.t - a.t);
const ktById = (id) => (S.set.ketentuan || []).find((x) => x.id === id) || KT_BAWAAN.find((x) => x.id === id) || null;

/* ---------- membaca surat ---------- */
function uraiKetentuan(teks) {
  const t = teks.replace(/\s+/g, ' '), amb = (r, s) => { const m = r.exec(s == null ? t : s); return m ? m[1].trim() : ''; }, angka = (x) => String(x).replace(',', '.').replace(/\.$/, '');
  const kiri = /batas kiri\s+([\d.,]+)\s*cm.{0,80}?masing-?\s?masing\s+([\d.,]+)\s*cm/i.exec(t), hrf = /jenis huruf\s+(.{3,40}?)\s+ukuran\s+(\d+)(?:\s+dengan\s+spa\w*\s+([\d.,]+))?/i.exec(t), sm = ['literasi', 'numerasi', 'sosial budaya'];
  const nama = amb(/perihal\s*:\s*permohonan\s+soal\s+(.{4,90}?\d{4}\s*\/\s*\d{4})/i).replace(/Asesmen Sumatif Tengah Semester/i, 'ASTS').replace(/Asesmen Sumatif Akhir Semester/i, 'ASAS').replace(/Asesmen Sumatif Akhir Tahun/i, 'ASAT').replace(/\s*\/\s*/, '/');
  const umum = { nama, surat: amb(/kudus,?\s*\d{5}\s+nomor.{0,80}?\s(\d{1,2} (?:januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember) \d{4})/i), kertas: amb(/jenis kertas\s+([A-Z]\d|folio|legal|letter)/i).toUpperCase(), kiri: kiri ? angka(kiri[1]) : '', lain: kiri ? angka(kiri[2]) : '', font: hrf ? hrf[1] : '', ukuran: hrf ? hrf[2] : '', spasi: hrf && hrf[3] ? angka(hrf[3]) : '', sumatif: amb(/sumatif\s+(\d)\b/i), batas: amb(/selambat-?\s?lambatnya\s+(?:hari\s+)?(.{5,45}?\d{4})/i).replace(/,?\s*tanggal\s*/i, ', '), asing: amb(/pilihan ganda diharuskan berbahasa asing.{0,60}?paling sedikit\s+(\d+)/i), asingE: amb(/soal ess?ay diharuskan berbahasa asing.{0,60}?paling sedikit\s+(\d+)/i) };
  /* satu surat bisa memuat aturan berbeda untuk X-XI dan XII */
  const bag = [], r = /(\d+)\s+soal pilihan ganda/gi; let m; while ((m = r.exec(t))) bag.push(m.index);
  return bag.map((a, i) => {
    const s = t.slice(a, Math.min(bag[i + 1] || t.length, a + 620)), h = [...s.matchAll(/minimal\s+(\d+)\s+soal\s+(?:ber)?tipe\s+hots/gi)], sb = [...t.slice(Math.max(0, a - 160), a).matchAll(/untuk kelas\s+([XVI]+(?:\s*(?:,|dan|-)\s*[XVI]+)*)/gi)].pop();
    return Object.assign({}, umum, { kelas: bag.length > 1 && sb ? sb[1].toUpperCase().replace(/\s*DAN\s*/g, ' dan ') : '', pg: amb(/(\d+)\s+soal/i, s), op: amb(/(\d+)\s+(?:option|opsi|pilihan jawaban)/i, s), essay: amb(/(\d+)\s+soal\s+(?:ess?ay|esai|uraian)/i, s), hots: h[0] ? h[0][1] : '', hotsE: h[1] ? h[1][1] : '', stim: h[0] ? sm.filter((x) => s.slice(h[0].index, h[0].index + 120).toLowerCase().includes(x)).join(', ') : '' });
  });
}
let pdfjsJanji = null;
const muatPdfjs = () => (window.pdfjsLib ? Promise.resolve() : pdfjsJanji || (pdfjsJanji = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'pdfjs.js'; s.onload = ok; s.onerror = () => { pdfjsJanji = null; s.remove(); no(Error('Pembaca PDF belum terunduh. Sambungkan internet, lalu coba lagi.')); }; document.head.appendChild(s); })));
async function bacaSurat(f) {
  if (f.size > 20e6) throw Error('Berkasnya terlalu besar. Batasnya 20 MB.');
  const u8 = new Uint8Array(await f.arrayBuffer()), awal = String.fromCharCode(...u8.slice(0, 4));
  if (awal === '%PDF') {
    await muatPdfjs(); pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdfjs-worker.js';
    const d = await pdfjsLib.getDocument({ data: u8, isEvalSupported: false }).promise; let t = '';
    try { for (let i = 1; i <= Math.min(d.numPages, 15); i++) t += (await (await d.getPage(i)).getTextContent()).items.map((x) => x.str + (x.hasEOL ? '\n' : '')).join('') + '\n'; } finally { d.destroy(); }
    if (t.replace(/\s/g, '').length < 80) throw Error('PDF ini berupa gambar, jadi teksnya tidak terbaca. Tempel teksnya atau isi angkanya sendiri.');
    return t;
  }
  if (awal.slice(0, 2) === 'PK') {
    await muatXlsx(); const c = XLSX.CFB.read(u8, { type: 'array' }), e = XLSX.CFB.find(c, '/word/document.xml'); if (!e) throw Error('Ini bukan berkas Word. Pilih PDF atau .docx.');
    const x = new DOMParser().parseFromString(new TextDecoder().decode(new Uint8Array(e.content)), 'application/xml');
    return [...x.getElementsByTagName('w:p')].map((p) => [...p.getElementsByTagName('w:t')].map((n) => n.textContent).join('')).join('\n');
  }
  throw Error('Berkas ini belum bisa dibaca. Pilih PDF atau .docx, bukan foto atau .doc lama.');
}

/* ---------- layar ---------- */
const ktNama = (k) => k.nama + (k.kelas ? ', kelas ' + k.kelas : '');
const ktAda = (x) => x !== '' && x != null && +x !== 0;
const ktRingkas = (k) => [ktAda(k.pg) ? k.pg + ' PG' : '', ktAda(k.essay) ? k.essay + ' essay' : '', ktAda(k.hots) ? 'HOTS ' + k.hots : '', ktAda(k.asing) ? 'bahasa asing ' + k.asing : ''].filter(Boolean).join(' · ');
const ktBeda = (a, b) => KT_ANGKA.concat(KT_LAIN.filter((x) => x[0] !== 'batas' && x[0] !== 'sumatif')).filter(([f]) => String(a[f]) !== String(b[f]) && (a[f] !== '' || b[f] !== '')).map(([f, n]) => n + ': ' + (a[f] === '' ? 'kosong' : a[f]) + ' → ' + (b[f] === '' ? 'kosong' : b[f]));
const ktJenis = (k) => (/ASTS|ASAS|ASAT/i.exec(k.nama) || [''])[0].toUpperCase();
async function ktSimpanSemua(l) { await DB.taruh('meta', { k: 'settings', v: Object.assign({}, S.set, { ketentuan: l }) }); S.set.ketentuan = l; }
function ketentuan(kembali) {
  const l = ktDaftar(), balik = typeof kembali === 'function' ? kembali : null;
  let pindah = false; const lanjut = () => { pindah = true; return Sheet.close(); };
  Sheet.show({
    onClose: () => { if (!pindah && balik) balik(); },
    title: 'Ketentuan pembuatan soal',
    body: '<p class="note" style="margin-top:0">Unggah surat panitia. Jumlah soal, HOTS, bahasa asing, dan aturan pengetikannya dibaca otomatis, lalu dipakai memeriksa naskah di Studio soal.</p><label class="btn primary block kt-u">' + ico('down') + '<span id="kt-l">Unggah surat (PDF atau Word)</span><input type="file" id="kt-f" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"></label><button class="btn ghost block" id="kt-m">Isi atau tempel sendiri</button><p class="tp-w" id="kt-e" role="alert" hidden></p>' +
      (l.length ? '<section class="br-g kt-d"><h3>Tersimpan<small>' + l.length + '</small></h3>' + l.map((k) => '<div class="br-r"><button class="br-i" data-kt="' + esc(k.id) + '"><b>' + esc(ktNama(k)) + '</b><span>' + esc(ktRingkas(k)) + '</span></button></div>').join('') + '</section>' : ''),
    foot: '<button class="btn ghost" id="kt-x">' + (balik ? 'Kembali ke Studio' : 'Tutup') + '</button>',
    onMount: (s) => {
      const er = $('#kt-e', s), salah = (t) => { er.textContent = t; er.hidden = !t; }; let sibuk = false;
      $('#kt-x', s).addEventListener('click', () => lanjut().then(() => balik && balik()));
      $('#kt-m', s).addEventListener('click', () => lanjut().then(() => ktForm([{}], '', balik)));
      $$('[data-kt]', s).forEach((b) => b.addEventListener('click', () => { const k = ktById(b.dataset.kt); lanjut().then(() => ktForm([k], '', balik)); }));
      $('#kt-f', s).addEventListener('change', async (e) => {
        const f = e.target.files[0]; if (!f || sibuk) return; sibuk = true; salah(''); $('#kt-l', s).textContent = 'Membaca surat...';
        try {
          const r = uraiKetentuan(await bacaSurat(f)); if (!r.length) throw Error('Jumlah soal pilihan ganda tidak ditemukan di surat ini. Periksa berkasnya atau isi sendiri.');
          lanjut().then(() => ktForm(r, f.name, balik));
        } catch (x) { console.warn(x); salah(x.name === 'PasswordException' ? 'PDF ini terkunci kata sandi.' : x.name === 'InvalidPDFException' ? 'PDF ini rusak atau tidak lengkap.' : x.message); $('#kt-l', s).textContent = 'Unggah surat (PDF atau Word)'; }
        sibuk = false; e.target.value = '';
      });
    }
  });
}
function ktForm(r, berkas, balik) {
  let i = 0; const k0 = (o) => Object.assign({ nama: '', kelas: '', surat: '' }, ...KT_ANGKA.concat(KT_LAIN).map(([f]) => ({ [f]: '' })), o), data = r.map(k0), ubah = !!data[0].id;
  const inp = (f, n, num) => '<div class="field"><label for="kt-' + f + '">' + n + '</label><input id="kt-' + f + '" data-f="' + f + '" maxlength="90" autocomplete="off"' + (num ? ' inputmode="numeric"' : '') + '></div>';
  let pindah = false; const lanjut = () => { pindah = true; return Sheet.close(); };
  Sheet.show({
    onClose: () => { if (!pindah && balik) ketentuan(balik); },
    title: ubah ? 'Ubah ketentuan' : 'Periksa ketentuan',
    body: (berkas ? '<p class="note" style="margin-top:0">Dibaca dari <b>' + esc(berkas) + '</b>. Cocokkan dengan suratnya sebelum disimpan.</p>' : '') + (data.length > 1 ? '<div class="wr-pil kt-p" role="group" aria-label="Kelas">' + data.map((k, j) => '<button class="pick" data-j="' + j + '">' + esc(k.kelas ? 'Kelas ' + k.kelas : 'Bagian ' + (j + 1)) + '</button>').join('') + '</div><p class="note">Surat ini memuat ' + data.length + ' aturan. Keduanya disimpan.</p>' : '') +
      '<div id="kt-b"></div>' + inp('nama', 'Nama ujian') + inp('kelas', 'Berlaku untuk kelas (kosongkan jika semua)') + '<div class="kt-g">' + KT_ANGKA.map(([f, n]) => inp(f, n, 1)).join('') + '</div><details class="kt-t"><summary>Pengetikan dan pengumpulan</summary><div class="kt-g">' + KT_LAIN.map(([f, n]) => inp(f, n)).join('') + '</div></details>' +
      (berkas || ubah ? '' : '<details class="kt-t"><summary>Isi dari teks surat</summary><div class="field"><label for="kt-tx">Tempel bagian ketentuannya</label><textarea id="kt-tx" rows="5"></textarea></div><button class="btn ghost block" id="kt-bt">Baca teks</button></details>') + (ubah ? '<button class="linkbtn bahaya" id="kt-h">Hapus ketentuan ini</button>' : ''),
    foot: '<button class="btn ghost" id="kt-n">Batal</button><button class="btn primary" id="kt-s">Simpan</button>',
    onMount: (s) => {
      const fs = $$('[data-f]', s), beda = () => {
        const k = data[i], lama = ubah ? null : ktDaftar().find((x) => x.kelas === k.kelas && ktJenis(x) === ktJenis(k)) || ktDaftar().find((x) => ktJenis(x) === ktJenis(k)), b = lama ? ktBeda(lama, k) : [], ksg = KT_ANGKA.filter(([f]) => k[f] === '').map((x) => x[1].toLowerCase());
        $('#kt-b', s).innerHTML = (ksg.length && berkas ? '<p class="tp-w"><b>Belum terbaca:</b> ' + esc(ksg.join(', ')) + '. Isi sesuai surat.</p>' : '') + (lama ? '<div class="kt-c"><b>' + (b.length ? 'Berubah dari ' : 'Sama dengan ') + esc(ktNama(lama)) + '</b>' + b.map((x) => '<span>' + esc(x) + '</span>').join('') + '</div>' : '');
      }, lukis = () => { fs.forEach((x) => { x.value = data[i][x.dataset.f]; x.classList.remove('bad'); }); $$('.kt-p .pick', s).forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-pressed', j === i); }); beda(); };
      fs.forEach((x) => x.addEventListener('input', () => { data[i][x.dataset.f] = x.value.trim(); beda(); })); $$('.kt-p .pick', s).forEach((b) => b.addEventListener('click', () => { i = +b.dataset.j; lukis(); })); lukis();
      const pulang = () => lanjut().then(() => ketentuan(balik));
      $('#kt-n', s).addEventListener('click', pulang);
      const bt = $('#kt-bt', s); if (bt) bt.addEventListener('click', () => { const x = uraiKetentuan($('#kt-tx', s).value); if (!x.length) { toast('Jumlah soal pilihan ganda tidak ditemukan di teks ini'); return; } lanjut().then(() => ktForm(x, 'teks yang ditempel', balik)); });
      const hp = $('#kt-h', s); if (hp) hp.addEventListener('click', async () => { const id = data[0].id; pindah = true; if (!await tanya({ title: 'Hapus ketentuan ini?', text: 'Draf soal yang memakainya tetap ada, tetapi tidak lagi diperiksa dengan ketentuan ini.', ya: 'Hapus', bahaya: true })) { ketentuan(balik); return; } try { await ktSimpanSemua((S.set.ketentuan || []).filter((x) => x.id !== id)); } catch (e) { gagalBarang(e); return; } await lanjut(); ketentuan(balik); });
      $('#kt-s', s).addEventListener('click', async (e) => {
        for (let j = 0; j < data.length; j++) {
          const f = !data[j].nama ? 'nama' : (KT_ANGKA.find(([q]) => data[j][q] !== '' && !(/^\d{1,3}$/.test(data[j][q]) && +data[j][q] <= 100)) || (data[j].pg === '' && data[j].essay === '' ? ['pg'] : []))[0];
          if (f) { i = j; lukis(); const x = $('#kt-' + f, s); x.classList.add('bad'); x.focus(); toast(f === 'nama' ? 'Tulis nama ujiannya' : 'Isi dengan angka 0 sampai 100'); return; }
        }
        const b = e.currentTarget, baru = data.map((k, j) => Object.assign(k, { id: k.id || Core.uid(), t: k.t || Date.now() - j })), ids = baru.map((k) => k.id); b.disabled = true;
        try { await ktSimpanSemua((S.set.ketentuan || []).filter((x) => !ids.includes(x.id)).concat(baru)); } catch (x) { b.disabled = false; gagalBarang(x); return; }
        toast(ubah ? 'Ketentuan diperbarui' : baru.length > 1 ? baru.length + ' ketentuan tersimpan' : 'Ketentuan tersimpan'); await lanjut(); if (balik) balik(ids[0]); else ketentuan();
      });
    }
  });
}

/* ---------- dipakai Studio soal ---------- */
const EN = new Set('the a an is are of to in on for and or which what who when why how with by that this from be as his her he she it they if called following explain mention give one two between'.split(' '));
function bahasaSoal(t) {
  const hr = t.replace(/[^\p{L}]/gu, ''), ar = (t.match(/[\u0621-\u064a]/g) || []).length, lt = (hr.match(/[A-Za-z\u00c0-\u024f]/g) || []).length; if (ar > 5 && ar > lt) return 'Arab';
  const w = t.toLowerCase().match(/[a-z]+/g) || []; return w.length > 3 && w.filter((x) => EN.has(x)).length / w.length >= 0.25 ? 'Inggris' : '';
}
function periksaKetentuan(items, k) {
  const pg = items.filter((x) => x.opsi.length), es = items.filter((x) => !x.opsi.length), no = (l, f) => l.map((x, i) => (f(x) ? i + 1 : 0)).filter(Boolean), out = [], cek = (n, ada, minta, pas, d) => { if (minta === '' || minta == null || (+minta === 0 && (!pas || !ada))) return; out.push({ ok: pas ? ada === +minta : ada >= +minta, t: n + ' ' + ada + (pas ? ' dari ' : ', minimal ') + minta + (d && d.length ? ' (nomor ' + d.join(', ') + ')' : '') }); };
  const h = no(pg, (x) => x.hots), b = no(pg, (x) => x.bahasa), he = no(es, (x) => x.hots), be = no(es, (x) => x.bahasa);
  cek('Pilihan ganda', pg.length, k.pg, 1); cek('HOTS pilihan ganda', h.length, k.hots, 0, h); cek('Bahasa asing pilihan ganda', b.length, k.asing, 0, b); cek('Essay', es.length, k.essay, 1); cek('HOTS essay', he.length, k.hotsE, 0, he); cek('Bahasa asing essay', be.length, k.asingE, 0, be);
  if (k.op !== '' && pg.length) { const x = no(pg, (q) => q.opsi.length !== +k.op); out.push({ ok: !x.length, t: k.op + ' opsi tiap soal' + (x.length ? ', belum sesuai di nomor ' + x.join(', ') : '') }); }
  return out;
}
const ktInstruksi = (k) => '\nKetentuan: ' + [k.pg === '0' ? 'tanpa soal pilihan ganda' : ktAda(k.pg) ? k.pg + ' soal pilihan ganda' + (k.op !== '' ? ' dengan ' + k.op + ' opsi' : '') : '', ktAda(k.hots) ? 'minimal ' + k.hots + ' soal pilihan ganda HOTS' + (k.stim ? ' dengan stimulus ' + k.stim : '') : '', ktAda(k.asing) ? 'minimal ' + k.asing + ' soal pilihan ganda berbahasa Arab atau Inggris' : '', ktAda(k.essay) ? k.essay + ' soal essay' : '', ktAda(k.hotsE) ? 'minimal ' + k.hotsE + ' essay HOTS' : '', ktAda(k.asingE) ? 'minimal ' + k.asingE + ' essay berbahasa Arab atau Inggris' : ''].filter(Boolean).join('; ') + '. Awali indikator soal HOTS dengan [HOTS].';
Object.assign(AKSI, { ketentuan: () => ketentuan() });
