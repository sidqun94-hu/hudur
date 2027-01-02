'use strict';
/* Hudur 15.8, Studio soal ringkas: tiap bagian tertutup dan menampilkan ringkasannya. Jumlah soal diatur langsung, materi terisi dari saran ujian.
   Tambahan di draf: { jenis, jml: { pg, essay, ... }, mtAuto, gaya: [nama pilihan], sumber: 'catatan AI di luar baris soal' }. */
const KT_UMUM = { kelas: '', surat: '', op: '5', asing: '5', essay: '5', hotsE: '1', asingE: '1', stim: 'literasi, numerasi, sosial budaya', kertas: 'F4', kiri: '2', lain: '1', font: 'Times New Roman', ukuran: '12', spasi: '1.15', sumatif: '', batas: '', bawaan: true };
const KT_BAWAAN = [
  { id: 'b:asts30', nama: 'ASTS, 30 PG dan 5 essay', pg: '30', hots: '7', j: 'ASTS', acuan: 'ASTS Ganjil 2026/2027' },
  { id: 'b:asts35', nama: 'ASTS Genap X-XI, 35 PG dan 5 essay', pg: '35', hots: '5', stim: 'literasi, sosial budaya', j: 'ASTS', sem: 'Genap', acuan: 'ASTS Genap 2025/2026' },
  { id: 'b:asas40', nama: 'ASAS atau ASAT, 40 PG dan 5 essay', pg: '40', hots: '7', j: 'ASAS ASAT', acuan: 'ASAS 2026/2027 dan ASAT 2025/2026' },
  { id: 'b:asat12', nama: 'ASAT XII, 40 PG dan 5 essay', pg: '40', hots: '7', stim: 'literasi, sosial budaya', j: 'ASAT', tk: '12', acuan: 'ASAT XII 2025/2026' },
  { id: 'b:harian', nama: 'Ulangan harian, 10 PG dan 5 essay', pg: '10', hots: '0', asing: '0', hotsE: '0', asingE: '0', stim: '', j: '', acuan: '' },
  { id: 'b:lembar', nama: 'Lembar perhitungan', pg: '0', hots: '0', asing: '0', essay: '1', hotsE: '0', asingE: '0', stim: '', j: '', acuan: '' }
].map((x) => Object.assign({}, KT_UMUM, x));
const mpFalak = (k) => /\bfalak\b/.test(mtNorm(k.mapel));
/* ketentuan yang paling cocok: surat tersimpan lebih dulu, lalu bawaan */
function ktSaran(jenis, k) {
  if (!/^(ASTS|ASAS|ASAT)$/.test(jenis)) return mpFalak(k) ? 'b:lembar' : 'b:harian';
  if (mpFalak(k)) return 'b:lembar';
  const tk = mtKelas(k).tk, rom = { 10: 'X', 11: 'XI', 12: 'XII' }[tk], cocok = (x) => { if (!x.kelas || !rom) return true; const r = x.kelas.toUpperCase().match(/X{1,2}I{0,2}|1[0-2]/g) || []; return !r.length || r.includes(rom) || r.includes(tk) || (/-/.test(x.kelas) && r[0] === 'X' && (r[1] === 'XII' || (r[1] === 'XI' && rom !== 'XII'))); };
  const s = ktDaftar().find((x) => x.nama.toUpperCase().includes(jenis) && cocok(x)); if (s) return s.id;
  const b = KT_BAWAAN.filter((x) => x.j.split(' ').includes(jenis) && (!x.tk || x.tk === tk) && (!x.sem || x.sem === S.set.semester)); return ((b.find((x) => x.tk) || b.find((x) => x.sem) || b[0]) || {}).id || '';
}
const jenisDaftar = () => [S.set.semester === 'Genap' ? ['ASTS', 'ASAT'] : ['ASTS', 'ASAS'], ['Ulangan harian', 'Remedial', 'Tulis sendiri']].flat();
const jenisAwal = (k) => (S.set.semester === 'Genap' && mtKelas(k).tk === '12' ? 'ASAT' : 'ASTS');
const judulAuto = (j, k) => j + ' · ' + k.mapel + ' · ' + k.nama;
function jenisDraf(d, k) { if (!d.title) return d.jenis || jenisAwal(k); return jenisDaftar().find((j) => j !== 'Tulis sendiri' && judulAuto(j, k) === d.title) || 'Tulis sendiri'; }
/* ---------- jumlah soal ---------- */
const JML = [['pg', 'Pilihan ganda'], ['essay', 'Essay']], JML2 = [['hots', 'HOTS pilihan ganda', 'pg'], ['asing', 'Bahasa asing pilihan ganda', 'pg'], ['hotsE', 'HOTS essay', 'essay'], ['asingE', 'Bahasa asing essay', 'essay']], JMLS = JML.concat(JML2);
const jmlDari = (k) => Object.fromEntries(JMLS.map(([f]) => [f, String(k && k[f] != null ? k[f] : '')]));
const jmlPaket = (k, jenis) => { const tk = mtKelas(k).tk, xii = tk === '12' && S.set.semester === 'Genap'; return ktDaftar().map((x) => [x.id, x.nama + (x.kelas ? ', ' + x.kelas : '')]).concat(KT_BAWAAN.filter((x) => (!x.tk || (x.tk === tk && xii)) && !(xii && x.id === 'b:asas40') && (!x.sem || x.sem === S.set.semester) && (x.id !== 'b:harian' || !/^AS/.test(jenis)) && (x.id !== 'b:lembar' || mpFalak(k))).map((x) => [x.id, x.id === 'b:lembar' ? x.nama : x.pg + ' PG + ' + x.essay + ' essay'])); };
const langkah = (f, n) => '<div class="jm-s"><button type="button" data-jk="' + f + '" aria-label="Kurangi ' + n + '">−</button><input id="jm-' + f + '" inputmode="numeric" maxlength="2" autocomplete="off" aria-label="Jumlah ' + n + '"><button type="button" data-jt="' + f + '" aria-label="Tambah ' + n + '">+</button></div>';
const jmlHtml = () => '<div class="jm-u">' + JML.map(([f, n]) => '<div class="jm-k"><span>' + n + '</span>' + langkah(f, n) + '</div>').join('') + '</div><div class="lbl gy-l">Pilihan cepat</div><div class="mt-p" id="jm-p"></div><p class="note" id="vs-kr"></p><details class="kt-t"><summary>Syarat HOTS dan bahasa asing</summary>' + JML2.map(([f, n]) => '<div class="jm-b"><span>' + n + '</span>' + langkah(f, n) + '</div>').join('') + '</details><button type="button" class="btn ghost block" id="vs-ku">' + ico('note') + 'Baca dari surat panitia</button><input type="hidden" id="vs-kt">';
const jmlBaca = (s) => Object.fromEntries(JMLS.map(([f]) => [f, $('#jm-' + f, s).value]));
/* ketentuan yang berlaku: surat atau bawaan terpilih, dengan jumlah yang tertera di layar */
const ktPakai = (s) => Object.assign({}, KT_UMUM, { nama: 'Isian sendiri', stim: '' }, ktById($('#vs-kt', s).value), jmlBaca(s));
function jmlPasang(s, k, jenisKini, ubah) {
  const el = (f) => $('#jm-' + f, s), idK = $('#vs-kt', s), angka = (x) => (/^\d+$/.test(x) ? +x : 0);
  const lukis = () => {
    const j = jmlBaca(s), b = ktById(idK.value), sama = b && JMLS.every(([f]) => String(b[f] == null ? '' : b[f]) === j[f]), t = [angka(j.pg) ? j.pg + ' PG' : '', angka(j.essay) ? j.essay + ' essay' : ''].filter(Boolean).join(' + ') || 'Belum diisi', x = [angka(j.hots) ? 'HOTS ' + j.hots : '', angka(j.asing) ? 'bahasa asing ' + j.asing : ''].filter(Boolean).join(', ');
    $('#jm-n', s).textContent = t + (x ? ' · ' + x : ''); $('#jm-p', s).innerHTML = jmlPaket(k, jenisKini()).map(([id, n]) => '<button type="button" class="pick' + (sama && id === idK.value ? ' on' : '') + '" aria-pressed="' + !!(sama && id === idK.value) + '" data-jp="' + esc(id) + '">' + esc(n) + '</button>').join('');
    $('#vs-kr', s).textContent = !sama ? 'Jumlah diatur sendiri.' : b.acuan ? 'Mengikuti surat ' + b.acuan + '. Cocokkan dengan surat terbaru.' : b.bawaan ? '' : 'Sesuai surat yang Anda unggah.' + (b.batas ? ' Dikumpulkan paling lambat ' + b.batas + '.' : '');
  };
  const jepit = () => JML2.forEach(([f, , i]) => { if (el(f).value !== '' && angka(el(f).value) > angka(el(i).value)) el(f).value = String(angka(el(i).value)); });
  const setel = (id, j) => { idK.value = id || ''; const v = j || jmlDari(ktById(id)); JMLS.forEach(([f]) => { el(f).value = v[f] == null ? '' : v[f]; }); lukis(); };
  const geser = (f, d) => { const i = JML2.find((x) => x[0] === f), m = i ? angka(el(i[2]).value) : 99; el(f).value = String(Math.max(0, Math.min(m, angka(el(f).value) + d))); jepit(); lukis(); ubah(); };
  $$('[data-jk]', s).forEach((b) => b.addEventListener('click', () => geser(b.dataset.jk, -1))); $$('[data-jt]', s).forEach((b) => b.addEventListener('click', () => geser(b.dataset.jt, 1)));
  JMLS.forEach(([f]) => { el(f).addEventListener('input', () => { el(f).value = el(f).value.replace(/\D/g, ''); lukis(); ubah(); }); el(f).addEventListener('change', () => { jepit(); lukis(); }); el(f).addEventListener('focus', () => el(f).select()); });
  $('#jm-p', s).addEventListener('click', (e) => { const b = e.target.closest('[data-jp]'); if (b) { setel(b.dataset.jp); ubah(); } });
  return setel;
}
const pilHtml = (attr, l, on) => '<div class="mt-p">' + l.map((x) => '<button type="button" class="pick' + (on.includes(x) ? ' on' : '') + '" aria-pressed="' + on.includes(x) + '" ' + attr + '="' + esc(x) + '">' + esc(x) + '</button>').join('') + '</div>';
const pilSet = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
const pilSatu = (s, attr, f) => $$('[' + attr + ']', s).forEach((b) => b.addEventListener('click', () => { $$('[' + attr + ']', b.parentNode).forEach((x) => pilSet(x, x === b)); f(b.getAttribute(attr)); }));

/* ---------- gaya soal ---------- */
const GAYA = {
  tingkat: { 'Campuran': 'Tingkat kesulitan: sekitar 30% mudah, 50% sedang, dan 20% sulit.', 'Mudah': 'Tingkat kesulitan: sebagian besar mudah.', 'Sedang': 'Tingkat kesulitan: sebagian besar sedang.', 'Sulit': 'Tingkat kesulitan: sebagian besar sulit, tetapi tetap sesuai materi.' },
  tambah: { 'Lembar perhitungan': 'Buat soal uraian berupa perintah perhitungan yang dikerjakan pada lembar kerja, disertai daftar langkahnya.', 'Banyak cerita konteks': 'Perbanyak cerita singkat yang dekat dengan kehidupan siswa.', 'Dekat dengan pesantren': 'Kaitkan sebagian soal dengan kehidupan santri di pesantren.', 'Sertakan ayat atau hadis': 'Sertakan ayat atau hadis yang relevan pada beberapa soal.', 'Bahasa sederhana': 'Gunakan kalimat pendek dan mudah dipahami.', 'Boleh buka buku': 'Ujian ini boleh membuka buku, jadi utamakan penerapan, bukan hafalan.', 'Boleh memakai kalkulator': 'Siswa boleh memakai kalkulator.' }
};
const gayaAwal = (d, k) => d.gaya || (mpFalak(k) ? ['Campuran', 'Lembar perhitungan', 'Boleh buka buku', 'Boleh memakai kalkulator'] : ['Campuran']);
const gayaHtml = (d, k) => { const g = gayaAwal(d, k), b = (n, a, o) => '<div class="lbl gy-l">' + n + '</div>' + pilHtml(a, Object.keys(o), g); return b('Tingkat kesulitan', 'data-gt', GAYA.tingkat) + b('Tambahan, boleh lebih dari satu', 'data-gx', GAYA.tambah); };
const gayaBaca = (s) => ({ gaya: $$('[data-gt].on,[data-gx].on', s).map((b) => b.textContent) });
const gayaLukis = (s) => { const g = gayaBaca(s).gaya; $('#gy-n', s).textContent = g.slice(0, 3).join(', ') + (g.length > 3 ? ', dan ' + (g.length - 3) + ' lagi' : '') + (val('vs-rule').trim() ? ', catatan sendiri' : ''); };
/* baris yang membuka isinya saat diketuk; hanya satu yang terbuka */
const akHtml = (id, ikon, judul, n, isi) => '<section class="ak" id="ak-' + id + '"><button type="button" class="ak-h" aria-expanded="false" aria-controls="ab-' + id + '"><span class="ak-i">' + ico(ikon) + '</span><span class="ak-t"><b>' + judul + '</b><small id="' + n + '"></small></span>' + ico('chev') + '</button><div class="ak-b" id="ab-' + id + '" hidden>' + isi + '</div></section>';
const akPasang = (s) => $$('.ak-h', s).forEach((b) => b.addEventListener('click', () => { const buka = b.getAttribute('aria-expanded') !== 'true'; $$('.ak-h', s).forEach((x) => { const on = x === b && buka; x.setAttribute('aria-expanded', on); x.nextElementSibling.hidden = !on; }); if (buka) b.parentNode.scrollIntoView({ block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' }); }));
const gayaTeks = (d, k) => { const t = (d.gaya || []).map((x) => GAYA.tingkat[x] || GAYA.tambah[x]).filter(Boolean); return (t.length ? '\nGaya soal: ' + t.join(' ') : '') + (mpFalak(k) ? '\nKhusus falak: jangan mengarang data ephemeris, deklinasi, perata waktu, lintang, bujur, atau hasil hisab. Jika soal memerlukan data, sebutkan data apa yang harus saya lampirkan dari sumber resmi atau kitabnya. Jika datanya belum saya berikan, isi kolom jawaban dengan langkah dan rumusnya saja, tanpa angka akhir.' : ''); };

/* ---------- hasil AI ---------- */
function rapikanAI(teks) {
  const soal = [], lain = [];
  String(teks).replace(/\r/g, '').split('\n').forEach((b) => {
    let t = b.replace(/\*\*/g, '').trim(); if (!t || /^```/.test(t) || /^[\s|:\-]+$/.test(t)) return;
    if ((t.match(/\|/g) || []).length < 2) { lain.push(t); return; }
    t = t.replace(/^\|\s*/, '').replace(/\s*\|$/, '').replace(/^(?:[-*•]\s+|\d{1,3}[.)]\s+)/, '');
    let c = t.split('|').map((x) => x.trim()); if (/^(no|nomor)\.?$/i.test(c[0])) return; if (/^\d{1,3}\.?$/.test(c[0]) && c.length > 3) c = c.slice(1);
    if (/^indikator/i.test(c[0]) && /^(soal|pertanyaan)/i.test(c[1] || '')) return;
    if (c.length < 3) { lain.push(t); return; }
    if (c.length > 4) { c[2] = c[2].replace(/^\(?([A-Ea-e])[.)]?$/, '$1'); if (c.slice(3).every((x, i) => new RegExp('^\\(?' + HRF[i] + '[.)]\\s*', 'i').test(x))) c = c.slice(0, 3).concat(c.slice(3).map((x) => x.replace(/^\(?[A-E][.)]\s*/i, ''))); }
    soal.push(c.join(' | '));
  });
  const pg = (x) => x.split('|').length > 3; return { soal: soal.filter(pg).concat(soal.filter((x) => !pg(x))), lain };
}
const hitungSoal = (raw) => { const l = raw.split(/\r?\n/).filter((x) => x.trim()), p = l.filter((x) => x.split('|').length > 3).length; return l.length ? [p ? p + ' PG' : '', l.length - p ? l.length - p + ' essay' : ''].filter(Boolean).join(' dan ') : ''; };
const sisipSoal = (raw, baris) => { const l = raw.split(/\r?\n/).filter((x) => x.trim()), pg = (x) => x.split('|').length > 3; if (!pg(baris)) return l.concat(baris).join('\n'); const i = l.findIndex((x) => !pg(x)); l.splice(i < 0 ? l.length : i, 0, baris); return l.join('\n'); };

/* ---------- langkah 5: soal ---------- */
const tempelHtml = () => '<button type="button" class="btn primary block" id="so-t">' + ico('note') + '<span>Tempel hasil dari AI</span></button><button type="button" class="linkbtn" id="so-u" hidden>Kembalikan soal sebelumnya</button>';
const soalHtml = (d) =>
  '<details class="kt-t" id="so-f"><summary>Tulis soal sendiri</summary><div class="lbl gy-l">Jenis</div>' + pilHtml('data-fj', ['Pilihan ganda', 'Essay'], ['Pilihan ganda']) + '<div class="field"><label for="so-m">Materi</label><select id="so-m"></select></div><div class="mt-p"><button type="button" class="pick" id="so-h" aria-pressed="false">Soal HOTS</button></div><div class="field"><label for="so-q">Soal</label><textarea id="so-q" rows="3"></textarea></div><div id="so-o">' + [...HRF].map((h) => '<div class="so-o"><button type="button" class="pick" data-fk="' + h + '" aria-pressed="false" aria-label="Jadikan ' + h + ' kunci jawaban">' + h + '</button><input data-fo="' + h + '" autocomplete="off" aria-label="Pilihan ' + h + '"></div>').join('') + '<p class="note">Isi 4 atau 5 pilihan, lalu ketuk hurufnya untuk menandai kunci.</p></div><div class="field" id="so-j" hidden><label for="so-a">Jawaban dan rubrik skor</label><textarea id="so-a" rows="2"></textarea></div><div class="field"><label for="so-i">Indikator (boleh kosong)</label><input id="so-i" autocomplete="off"></div><button type="button" class="btn ghost block" id="so-k">Tambahkan soal</button></details>' +
  '<details class="kt-t" id="so-b"><summary>Lihat atau ubah teks soal</summary><p class="note">Satu soal per baris, kolom dipisah tanda | . Untuk essay cukup tiga kolom pertama. Tanda [HOTS] dan [Materi: nama] ditulis di awal indikator.</p><div class="field"><label for="vs-items">Indikator | soal | kunci | opsi A | B | C | D | E</label><textarea rows="8" id="vs-items">' + esc(d.raw || '') + '</textarea></div></details>' +
  '<details class="kt-t" id="so-c"' + (d.sumber ? '' : ' hidden') + '><summary>Catatan dan sumber dari AI</summary><p class="so-s">' + esc(d.sumber || '') + '</p></details>';
function soalPasang(s, ubah, periksa) {
  const t = $('#vs-items', s), r = $('#so-r', s), c = $('#so-c', s), u = $('#so-u', s); let lama = null;
  const tulis = () => { const n = hitungSoal(t.value); r.textContent = n ? n + ' di draf ini' : 'Belum ada soal'; }, isi = (v, sb) => { lama = [t.value, $('.so-s', c).textContent]; t.value = v; if (sb != null) { $('.so-s', c).textContent = sb; c.hidden = !sb; } u.hidden = !lama[0]; tulis(); ubah(); };
  u.addEventListener('click', () => { const l = lama; lama = null; t.value = l[0]; $('.so-s', c).textContent = l[1]; c.hidden = !l[1]; u.hidden = true; tulis(); ubah(); periksa(false); });
  t.addEventListener('input', tulis); tulis();
  $('#so-t', s).addEventListener('click', async () => {
    let x = ''; try { x = await navigator.clipboard.readText(); } catch (e) { if ($('#ab-soal', s).hidden) $('#ak-soal .ak-h', s).click(); $('#so-b', s).open = true; t.focus(); t.select(); toast('Tekan lama di kolom teks soal, lalu pilih Tempel', 5000); return; }
    if (!x.trim()) { toast('Belum ada teks yang disalin'); return; }
    const h = rapikanAI(x); if (!h.soal.length) { toast('Teks yang disalin bukan baris soal. Salin jawaban AI-nya dulu.', 5000); return; }
    isi(h.soal.join('\n'), h.lain.join('\n')); periksa(true);
  });
  t.addEventListener('paste', (e) => { const x = e.clipboardData && e.clipboardData.getData('text'), h = x ? rapikanAI(x) : null; if (!h || h.soal.length < 2 || (t.value.trim() && t.selectionEnd - t.selectionStart < t.value.length)) return; e.preventDefault(); isi(h.soal.join('\n'), h.lain.join('\n')); });
  /* formulir */
  const f = $('#so-f', s), pg = () => $('[data-fj].on', f).dataset.fj === 'Pilihan ganda', sel = $('#so-m', f), bersihkan = (x) => x.replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
  const isiMateri = () => { const v = sel.value, l = mtSemua(mtBaca(s)); sel.innerHTML = (l.length ? '' : '<option value="">Belum ada materi yang dipilih</option>') + l.map((x) => '<option>' + esc(x) + '</option>').join(''); if (l.includes(v)) sel.value = v; };
  f.addEventListener('toggle', isiMateri); sel.addEventListener('focus', isiMateri); s.addEventListener('mtubah', isiMateri); isiMateri(); f.addEventListener('input', (e) => e.stopPropagation());
  pilSatu(f, 'data-fj', () => { $('#so-o', f).hidden = !pg(); $('#so-j', f).hidden = pg(); }); $$('[data-fk]', f).forEach((b) => b.addEventListener('click', () => $$('[data-fk]', f).forEach((x) => pilSet(x, x === b)))); $('#so-h', f).addEventListener('click', (e) => pilSet(e.currentTarget, !e.currentTarget.classList.contains('on')));
  $('#so-k', f).addEventListener('click', () => {
    const q = bersihkan($('#so-q', f).value), m = sel.value, hots = $('#so-h', f).classList.contains('on'); let o = $$('[data-fo]', f).map((x) => bersihkan(x.value)), k = ($('[data-fk].on', f) || { dataset: {} }).dataset.fk || '', a = bersihkan($('#so-a', f).value);
    if (!q) { toast('Tulis soalnya dulu'); $('#so-q', f).focus(); return; }
    if (pg()) { while (o.length && !o[o.length - 1]) o.pop(); if (o.length < 4 || o.some((x) => !x)) { toast('Isi pilihan A sampai D atau E secara berurutan'); return; } if (new Set(o.map((x) => x.toLowerCase())).size !== o.length) { toast('Ada pilihan yang sama'); return; } if (!k || HRF.indexOf(k) >= o.length) { toast('Ketuk huruf jawaban yang benar'); return; } } else if (!a) { toast('Tulis jawaban atau rubriknya'); $('#so-a', f).focus(); return; }
    const ind = bersihkan($('#so-i', f).value) || 'Peserta didik dapat ' + (hots ? 'menganalisis' : 'menjelaskan') + ' ' + (m ? 'materi ' + m : 'materi yang diujikan') + '.';
    isi(sisipSoal(t.value, (hots ? '[HOTS] ' : '') + (m ? '[Materi: ' + m + '] ' : '') + [ind, q].concat(pg() ? [k].concat(o) : [a]).join(' | '))); u.hidden = true; periksa(false);
    $$('#so-q,#so-a,#so-i,[data-fo]', f).forEach((x) => { x.value = ''; }); $$('[data-fk]', f).forEach((x) => pilSet(x, false)); pilSet($('#so-h', f), false); toast('Soal ditambahkan'); $('#so-q', f).focus();
  });
}
