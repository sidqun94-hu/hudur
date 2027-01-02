'use strict';
/* Hudur 15.6, Studio soal: materi yang diujikan, AI dan akun yang dipakai, serta pemeriksaan mutu.
   Pilihan disimpan di draf: S.set.studio[kelas|semester] = { ..., materi: [nama], lain: 'satu baris satu materi', ai, akun }; pilihan AI terakhir di S.set.aiSoal. */
const MT_BAWAAN = {
  'fikih|10|ganjil': [['Taharah', ['Hadas dan najis', 'Macam-macam air', 'Istinja', 'Wudu', 'Tayamum', 'Mandi wajib']], ['Salat dalam berbagai situasi', ['Salat jamak dan qasar', 'Salat saat sakit', 'Salat di kendaraan', 'Salat khauf']], ['Zakat dan wakaf', ['Zakat', 'Zakat profesi', 'Wakaf']], ['Haji dan umrah', ['Haji', 'Umrah']], ['Pemulasaraan jenazah', ['Mengurus jenazah', 'Harta peninggalan', 'Takziah dan ziarah kubur']], ['Halal dan penyembelihan', ['Sertifikasi halal', 'Penyembelihan hewan']]],
  'fikih|10|genap': [['Kepemilikan dan jual beli', ['Kepemilikan', 'Akad', 'Ihyaul mawat', 'Jual beli', 'Riba', 'Khiyar', 'Salam', 'Hajr']], ['Kerja sama dan jual beli khusus', ['Mudarabah', 'Murabahah', 'Syirkah', 'Syufah']], ['Pelepasan dan perubahan harta', ['Wakalah', 'Sulh', 'Daman', 'Kafalah', 'Wadiah', 'Rahn']], ['Muamalah masa kini', ['Perbankan syariah', 'Pinjaman dan transaksi daring', 'Judi daring']]],
  'fikih|11|ganjil': [['Jinayat', ['Pembunuhan', 'Penganiayaan', 'Kisas', 'Diat', 'Kafarat']], ['Hudud', ['Zina', 'Qazaf', 'Khamar', 'Pencurian', 'Hirabah']], ['Bugat', ['Bugat']], ['Riddah', ['Riddah']], ['Peradilan Islam', ['Peradilan Islam', 'Hakim dan saksi', 'Peradilan agama di Indonesia']]],
  'fikih|11|genap': [['Perkawinan', ['Hukum dan tujuan nikah', 'Khitbah', 'Mahram', 'Rukun dan syarat nikah', 'Wali dan saksi', 'Mahar', 'Walimah', 'Nikah terlarang', 'Hak dan kewajiban suami istri', 'Perkawinan dalam hukum Indonesia']], ['Talak dan rujuk', ['Talak', 'Rujuk', 'Khuluk', 'Fasakh', 'Idah', 'Hadanah']], ['Waris dan wasiat', ['Waris', 'Wasiat']]],
  'falak|10|ganjil': [['Pengantar ilmu falak', ['Pengertian dan ruang lingkup falak', 'Sejarah ilmu falak', 'Gerak tata surya']], ['Sistem penanggalan', ['Kalender Julian dan Gregorian', 'Kalender Hijriah', 'Kalender Jawa', 'Kalender Cina']], ['Awal tahun dan konversi', ['Awal tahun Miladi', 'Awal tahun Hijriah', 'Konversi Miladi dan Hijriah']]],
  'falak|10|genap': [['Fikih awal bulan', ['Dasar hukum awal bulan', 'Kriteria awal bulan Hijriah']], ['Hisab awal bulan', ['Hisab urfi', 'Hisab awal bulan Syamsul Hilal', 'Hisab awal bulan Ephemeris']], ['Rukyatulhilal', ['Dalil dan teknik rukyat', 'Instrumen rukyat']]],
  'falak|11|': [['Dasar arah kiblat', ['Pengertian dan dalil arah kiblat', 'Perhitungan arah kiblat', 'Deklinasi dan perata waktu']], ['Pengukuran arah kiblat', ['Kompas', 'Mizwala', 'Istiwaaini', 'Teodolit']], ['Rashdul kiblat', ['Rashdul kiblat global', 'Rashdul kiblat harian']], ['Waktu salat', ['Dalil dan kedudukan Matahari', 'Perhitungan awal waktu salat', 'Waktu salat di daerah ekstrem']]],
  'falak|12|': [['Pengantar gerhana', ['Pengertian dan jenis gerhana', 'Gerhana pada masa Nabi saw.', 'Salat gerhana', 'Siklus Saros']], ['Hisab gerhana bulan', ['Hisab gerhana bulan Ephemeris', 'Hisab gerhana bulan Syamsul Hilal', 'Hisab gerhana bulan elemen Bessel']]]
};
/* urutan bab yang disarankan: [ASTS, ASAS atau ASAT]; dari kisi-kisi dan soal lama, daftar isi buku, dan KI-KD */
const MT_SARAN = { 'fikih|10|ganjil': [[0, 1], [0, 1, 2, 3, 4, 5]], 'fikih|10|genap': [[0, 1], [0, 1, 2, 3]], 'fikih|11|ganjil': [[0, 1], [0, 1, 2, 3, 4]], 'fikih|11|genap': [[0], [0, 1, 2]], 'falak|10|ganjil': [[0, 1], [0, 1, 2]], 'falak|10|genap': [[0, 1], [0, 1, 2]], 'falak|11|ganjil': [[0], [1, 2]], 'falak|11|genap': [[3], [1, 2]], 'falak|12|ganjil': [[0], [1]], 'falak|12|genap': [[1], [1]] };
const mtKunci = (k, jenis) => { const { tk, mp } = mtKelas(k); return [mp, tk, String(S.set.semester).toLowerCase(), jenis].join('|'); };
/* pilihan guru pada ujian yang sama (kelas paralel) didahulukan, lalu saran bawaan */
function mtSaran(k, jenis) {
  if (!/^(ASTS|ASAS|ASAT)$/.test(jenis)) return { materi: [], lain: '', asal: '' };
  const i = (S.set.mtIngat || {})[mtKunci(k, jenis)]; if (i) return { materi: i.materi || [], lain: i.lain || '', asal: 'pilihan Anda sebelumnya' };
  const { tk, mp } = mtKelas(k), sm = String(S.set.semester).toLowerCase(), b = MT_BAWAAN[[mp, tk, sm].join('|')] || MT_BAWAAN[[mp, tk, ''].join('|')] || [], r = (MT_SARAN[[mp, tk, sm].join('|')] || [])[jenis === 'ASTS' ? 0 : 1] || [];
  return { materi: r.flatMap((x) => (b[x] ? b[x][1] : [])), lain: '', asal: r.length ? 'saran untuk ' + jenis : '' };
}
const AI_SOAL = { claude: ['Claude', 'https://claude.ai/new'], chatgpt: ['ChatGPT', 'https://chatgpt.com/'], gemini: ['Gemini', 'https://gemini.google.com/app'], lain: ['AI lain', ''] };
const mtNorm = (t) => String(t).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
function mtKelas(k) { const t = /^\s*(10|11|12|xii|xi|x)(?![a-z0-9])/i.exec(k.nama), m = mtNorm(k.mapel); return { tk: t ? { x: '10', xi: '11', xii: '12' }[t[1].toLowerCase()] || t[1] : '', mp: /\bfalak\b/.test(m) ? 'falak' : /\bfi[kq]i?h\b/.test(m) ? 'fikih' : m }; }
/* [judul, daftar, lain]: lain = materi kelas atau semester lain pada mapel yang sama */
function mtGrup(k) {
  const { tk, mp } = mtKelas(k), sem = Core.semKey(S.set), sm = String(S.set.semester).toLowerCase(), ini = (x) => x[0] === mp && x[1] === tk && (!x[2] || x[2] === sm), semua = Object.keys(MT_BAWAAN).map((x) => x.split('|')).filter((x) => x[0] === mp), ada = new Set(), baru = (l) => l.filter((x) => { const n = mtNorm(x); return n && !ada.has(n) && ada.add(n); });
  const ambil = (f, lain) => semua.filter(f).flatMap((x) => MT_BAWAAN[x.join('|')].map(([n, l]) => [lain ? 'Kelas ' + x[1] + (x[2] ? ' ' + x[2] : '') + ': ' + n : n, baru(l), lain]));
  const g = ambil(ini, false), jr = baru(S.sesi.filter((s) => s.kelasId === k.id && s.sem === sem).map((s) => (s.materi || '').replace(/[|[\]]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90)));
  return g.concat(jr.length ? [['Tercatat di jurnal', jr, false]] : [], ambil((x) => !ini(x), true)).filter((x) => x[1].length);
}
const mtUnik = (l) => { const a = new Set(); return l.filter((x) => { const n = mtNorm(x); return n && !a.has(n) && a.add(n); }); };
const mtBaris = (t) => mtUnik(String(t || '').split(/\r?\n/).map((x) => x.replace(/[|[\]]/g, ' ').replace(/\s+/g, ' ').trim()));
const mtSemua = (d) => mtUnik((d.materi || []).concat(mtBaris(d.lain)));
function mtHtml(k, d) {
  const g = mtGrup(k), ada = new Set(g.flatMap((x) => x[1]).map(mtNorm)), sisa = (d.materi || []).filter((x) => !ada.has(mtNorm(x)));
  const baris = ([n, l]) => '<div class="bb"><div class="bb-h"><button type="button" class="bb-c" data-mtg aria-pressed="false" aria-label="Pilih semua materi ' + esc(n) + '">' + ico('check') + '</button><button type="button" class="bb-n" data-mtb aria-expanded="false"><span><b>' + esc(n) + '</b><small></small></span>' + ico('chev') + '</button></div><div class="mt-p" hidden>' + l.map((x) => '<button type="button" class="pick" aria-pressed="false" data-mt="' + esc(x) + '">' + esc(x) + '</button>').join('') + '</div></div>';
  const ut = g.filter((x) => !x[2]).concat(sisa.length ? [['Dipilih sebelumnya', sisa]] : []), ln = g.filter((x) => x[2]);
  return '<p class="note" id="mt-a"></p>' + ut.map(baris).join('') + '<details class="kt-t" id="mt-d"' + (ut.length ? '' : ' open') + '><summary>' + (ln.length ? 'Dari kelas lain atau tulis sendiri' : 'Tulis materi sendiri') + '</summary>' + ln.map(baris).join('') + '<div class="field"><label for="mt-l">Materi lain, satu baris satu materi</label><textarea id="mt-l" rows="3"></textarea></div></details>';
}
const mtBaca = (s) => ({ materi: $$('[data-mt].on', s).map((b) => b.dataset.mt), lain: $('#mt-l', s).value });
function mtLukis(s) {
  const nama = []; $$('.bb', s).forEach((b) => { const l = $$('[data-mt]', b), n = l.filter((x) => x.classList.contains('on')).length, c = $('.bb-c', b); c.classList.toggle('on', n === l.length); c.classList.toggle('sb', n > 0 && n < l.length); c.setAttribute('aria-pressed', n === l.length ? 'true' : n ? 'mixed' : 'false'); $('.bb-n small', b).textContent = n ? (n === l.length ? 'Semua, ' + n + ' materi' : n + ' dari ' + l.length + ' materi') : l.length + ' materi'; if (n) nama.push($('.bb-n b', b).textContent); });
  const n = mtSemua(mtBaca(s)).length, t = mtBaris($('#mt-l', s).value); $('#mt-n', s).textContent = n ? n + ' materi: ' + nama.concat(t.length ? ['tulisan sendiri'] : []).join(', ') : 'Belum dipilih'; s.dispatchEvent(new Event('mtubah'));
}
function mtSetel(s, d, asal) { const p = new Set((d.materi || []).map(mtNorm)); $$('[data-mt]', s).forEach((b) => pilSet(b, p.has(mtNorm(b.dataset.mt)))); $('#mt-l', s).value = d.lain || ''; if (d.lain) $('#mt-d', s).open = true; $('#mt-a', s).textContent = asal ? 'Terisi dari ' + asal + '. Ubah kalau berbeda.' : 'Centang bab yang diujikan. Ketuk namanya untuk memilih sebagian.'; mtLukis(s); }
function mtPasang(s, ubah) {
  const sel = () => { $('#mt-a', s).textContent = 'Pilihan ini dipakai juga untuk kelas paralel pada ujian yang sama.'; mtLukis(s); ubah(); };
  $$('[data-mt]', s).forEach((b) => b.addEventListener('click', () => { pilSet(b, !b.classList.contains('on')); sel(); }));
  $$('[data-mtg]', s).forEach((t) => t.addEventListener('click', () => { const l = $$('[data-mt]', t.closest('.bb')), on = l.some((b) => !b.classList.contains('on')); l.forEach((b) => pilSet(b, on)); sel(); }));
  $$('[data-mtb]', s).forEach((t) => t.addEventListener('click', () => { const p = $('.mt-p', t.closest('.bb')); p.hidden = !p.hidden; t.setAttribute('aria-expanded', !p.hidden); }));
  $('#mt-l', s).addEventListener('input', sel);
}
const aiAwal = (d) => (AI_SOAL[d.ai] ? d : S.set.aiSoal && AI_SOAL[S.set.aiSoal.ai] ? S.set.aiSoal : { ai: 'claude', akun: '' });
const aiNama = (d) => (AI_SOAL[d.ai] ? AI_SOAL[d.ai][0] + (d.akun ? ' (' + d.akun + ')' : '') : '');
const AI_AKUN = ['Akun pribadi', 'Akun sekolah'], akunDaftar = () => mtUnik(AI_AKUN.concat((S.set.aiSoal && S.set.aiSoal.daftar) || []));
function aiHtml(d) {
  const a = aiAwal(d), l = mtUnik(akunDaftar().concat(a.akun || [])), o = (v, t) => '<option value="' + esc(v) + '"' + (v === (a.akun || '') ? ' selected' : '') + '>' + esc(t) + '</option>';
  return '<div class="two"><div class="field"><label for="ai-p">AI</label><select id="ai-p">' + Object.keys(AI_SOAL).map((x) => '<option value="' + x + '"' + (x === a.ai ? ' selected' : '') + '>' + AI_SOAL[x][0] + '</option>').join('') + '</select></div><div class="field"><label for="ai-s">Akun</label><select id="ai-s">' + o('', 'Yang sedang masuk') + l.map((x) => o(x, x)).join('') + '<option value="+">Tulis sendiri...</option></select></div></div><div class="field" id="ai-w" hidden><label for="ai-a">Nama akun, tanpa kata sandi</label><input id="ai-a" maxlength="60" autocomplete="off"></div><p class="note" id="ai-c"></p>';
}
const aiBaca = (s) => { const v = $('#ai-s', s).value; return { ai: $('#ai-p', s).value, akun: v === '+' ? $('#ai-a', s).value.trim() : v }; };
const aiRingkas = (s) => { const d = aiBaca(s); $('#ai-n', s).textContent = AI_SOAL[d.ai][0] + ', ' + (d.akun || 'akun yang sedang masuk').replace(/^Akun/, 'akun'); };
function aiPasang(s) {
  const f = () => { const [n, u] = AI_SOAL[$('#ai-p', s).value], b = $('#ai-b', s); b.hidden = !u; if (u) { b.href = u; b.textContent = 'Buka ' + n; } $('#ai-c', s).textContent = u ? n + ' terbuka dengan akun yang sedang masuk di HP ini. Pilihan akun hanya catatan untuk Anda.' : 'Buka sendiri AI-nya, lalu tempel instruksinya.'; aiRingkas(s); };
  $('#ai-p', s).addEventListener('change', f); $('#ai-s', s).addEventListener('change', (e) => { const w = $('#ai-w', s); w.hidden = e.target.value !== '+'; if (!w.hidden) $('#ai-a', s).focus(); aiRingkas(s); }); $('#ai-a', s).addEventListener('input', () => aiRingkas(s)); f();
}
const mutuInstruksi = (d) => { const m = mtSemua(d); return (m.length ? '\nMateri yang diujikan: ' + m.join('; ') + '. Buat soal hanya dari materi ini dan setiap materi harus terwakili. Awali setiap indikator dengan [Materi: nama materi] persis seperti di daftar; untuk soal HOTS tulis [HOTS] sebelum tanda materi.' : '') +
  '\nMutu soal: (1) Gunakan bahasa Indonesia baku sesuai KBBI dan EYD. (2) Cerita ilustrasi yang berhubungan dengan materi boleh dibuat, termasuk tokoh dan angka untuk latihan hitungan, asalkan wajar dan tidak disajikan sebagai kejadian nyata. Namun, jika soal menyebut kejadian, fenomena, berita, data statistik, lembaga, atau peraturan, isinya harus sesuai fakta dan dapat diperiksa; tulis sumbernya dengan bentuk (Sumber: nama, tanggal atau tahun). Jika tidak dapat memastikan, gunakan cerita ilustrasi saja dan jangan mengarang fakta. (3) Jangan memuat unsur SARA, pelecehan, stereotip, kekerasan, politik praktis, atau isi yang merendahkan pihak mana pun. (4) Satu soal hanya memiliki satu jawaban benar, pengecoh masuk akal, panjang opsi seimbang, dan letak kunci merata. (5) Kutip ayat dan hadis dengan tepat beserta sumbernya; jika tidak yakin, jangan dikutip. Di akhir, di luar baris soal, daftar semua sumber yang perlu saya periksa.'; };

/* ---------- pemeriksaan ---------- */
const nomorSoal = (items, f) => { let p = 0, e = 0; return items.map((x) => { const n = x.opsi.length ? 'PG ' + ++p : 'tertulis ' + ++e; return f(x) ? n : ''; }).filter(Boolean); };
function periksaMateri(items, d) {
  const m = mtSemua(d); if (!m.length) return [{ s: 'cek', t: 'Materi yang diujikan belum dipilih, jadi kesesuaiannya belum diperiksa' }];
  const k = new Set(m.map(mtNorm)), hit = (n) => items.filter((x) => mtNorm(x.materi || '') === mtNorm(n)).length, kosong = m.filter((n) => !hit(n)), tanpa = nomorSoal(items, (x) => !x.materi), luar = nomorSoal(items, (x) => x.materi && !k.has(mtNorm(x.materi))), out = [];
  if (tanpa.length) out.push({ s: 'cek', t: 'Belum bertanda materi: ' + tanpa.join(', ') });
  if (luar.length) out.push({ s: 'no', t: 'Di luar materi yang dipilih: ' + luar.join(', ') });
  if (kosong.length) out.push({ s: tanpa.length ? 'cek' : 'no', t: 'Belum ada soal bertanda: ' + kosong.join(', ') });
  return out.length ? out : [{ s: 'ok', t: 'Semua materi terwakili: ' + m.map((n) => n + ' ' + hit(n)).join(', ') }];
}
const BAKU = Object.fromEntries('adzan:azan aktifitas:aktivitas analisa:analisis antri:antre apotik:apotek aqidah:akidah atlit:atlet fiqih:fikih hadist:hadis hakekat:hakikat himbau:imbau himbauan:imbauan hutang:utang ijin:izin jadual:jadwal jaman:zaman jum\'at:jumat karir:karier kwalitas:kualitas kwitansi:kuitansi ma\'af:maaf mengkonsumsi:mengonsumsi merubah:mengubah milyar:miliar nafas:napas nampak:tampak nasehat:nasihat nopember:november online:daring photo:foto praktek:praktik ramadhan:ramadan resiko:risiko sekedar:sekadar shalat:salat sholat:salat silahkan:silakan standarisasi:standardisasi sunnah:sunah supir:sopir tauladan:teladan tehnik:teknik terlantar:telantar trampil:terampil ustadz:ustaz varitas:varietas'.split(' ').map((x) => x.split(':')));
const PEKA = /\b(bodoh|tolol|idiot|goblok|dungu|cabul|porno|bugil|mesum|banci|bencong|pribumi|aseng|kafir|sesat|teroris|perkosa\w*|pemerkosa\w*|pelacur|bunuh diri)\b/gi;
/* penanda soal menyebut kejadian, fenomena, berita, atau data; cerita ilustrasi biasa tidak ditandai */
const KLAIM = /\b(menurut (data|survei|laporan|berita|penelitian)|berdasarkan (data|survei|laporan|berita|penelitian)|data (dari|resmi)|survei|statistik|diberitakan|dilaporkan|berita|fenomena|marak|viral|mencatat|tercatat|kementerian|badan pusat|bps|ojk|ppatk|baznas|kpai|mahkamah|tahun (19|20)\d\d)\b/i;
const SUMBER = /sumber\s*:|q\.?\s?s\.|h\.?\s?r\.|riwayat|hadis|pasal\s+\d|nomor\s+\d|fatwa|[\u0621-\u064a]{3}/i;
function periksaMutu(items) {
  const isi = (x) => [x.tanya, ...x.opsi].join(' '), out = [], pg = items.filter((x) => x.opsi.length), kata = (f) => { let p = 0, e = 0; const r = []; items.forEach((x) => { const n = x.opsi.length ? 'PG ' + ++p : 'tertulis ' + ++e, l = x.bahasa === 'Inggris' ? [] : [...new Set(f(isi(x)))]; if (l.length) r.push(n + ' (' + l.join(', ') + ')'); }); return r; };
  const b = kata((t) => (t.toLowerCase().replace(/[’‘`]/g, "'").match(/[a-z']+/g) || []).filter((w) => Object.hasOwn(BAKU, w)).map((w) => w + ' → ' + BAKU[w])), q = kata((t) => (t.match(PEKA) || []).map((w) => w.toLowerCase())), r = nomorSoal(items, (x) => KLAIM.test(x.tanya) && !SUMBER.test(x.tanya));
  out.push(b.length ? { s: 'no', t: 'Kata tidak baku: ' + b.join('; ') } : { s: 'ok', t: 'Tidak ada kata tidak baku dari daftar Hudur' });
  out.push(r.length ? { s: 'cek', t: 'Menyebut kejadian, berita, atau data tanpa sumber: ' + r.join(', ') + '. Pastikan sesuai fakta' } : { s: 'ok', t: 'Tidak ada kejadian, berita, atau data yang disebut tanpa sumber' });
  out.push(q.length ? { s: 'cek', t: 'Kata peka, pastikan konteksnya pantas: ' + q.join('; ') } : { s: 'ok', t: 'Tidak ada kata peka dari daftar Hudur' });
  if (pg.length >= 10) { const op = Math.max(...pg.map((x) => x.opsi.length)), n = Array.from({ length: op }, (_, i) => pg.filter((x) => x.kunci === HRF[i]).length), rt = pg.length / op, t = 'Letak kunci: ' + n.map((v, i) => HRF[i] + ' ' + v).join(', '); out.push(n.some((v) => v < rt / 2 || v > rt * 1.6) ? { s: 'cek', t: t + '. Belum merata' } : { s: 'ok', t }); }
  return out;
}
const periksaHtml = (judul, l) => '<h3 class="mt-h">' + judul + '</h3><ul class="kt-k">' + l.map((x) => '<li class="' + x.s + '"><b>' + { ok: 'Sesuai', no: 'Belum', cek: 'Tinjau' }[x.s] + '</b><span>' + esc(x.t) + '</span></li>').join('') + '</ul>';
