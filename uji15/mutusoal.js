'use strict';
/* Hudur 15.6, Studio soal: materi yang diujikan, AI dan akun yang dipakai, serta pemeriksaan mutu.
   Pilihan disimpan di draf: S.set.studio[kelas|semester] = { ..., materi: [nama], lain: 'satu baris satu materi', ai, akun }; pilihan AI terakhir di S.set.aiSoal. */
const MT_BAWAAN = {
  'fikih|10|ganjil': [['Ibadah', ['Taharah', 'Salat dalam berbagai situasi', 'Zakat dan zakat profesi', 'Wakaf', 'Haji dan umrah']], ['Jenazah dan kehalalan', ['Pemulasaraan jenazah', 'Takziah dan ziarah kubur', 'Sertifikasi halal', 'Penyembelihan hewan']]],
  'fikih|11|ganjil': [['Jinayat dan hudud', ['Pembunuhan dan penganiayaan', 'Kisas', 'Diat', 'Kafarat', 'Hudud']], ['Hukum dan peradilan', ['Bugat', 'Riddah', 'Peradilan Islam', 'Peradilan agama di Indonesia']]],
  'falak|10|': [['Pengantar', ['Pengantar ilmu falak', 'Gerak tata surya']], ['Penanggalan', ['Sistem penanggalan', 'Awal tahun Miladi', 'Awal tahun Hijriah', 'Konversi Miladi dan Hijriah', 'Tahun Jawa Islam', 'Hijri syamsi, buruj, dan pranata mangsa']], ['Awal bulan dan waktu salat', ['Kriteria awal bulan Hijriah', 'Hisab awal bulan Syamsul Hilal', 'Hisab awal bulan Ephemeris', 'Rukyatulhilal', 'Waktu salat']]],
  'falak|11|': [['Arah kiblat', ['Dasar hukum arah kiblat', 'Perhitungan arah kiblat', 'Azimut kiblat', 'Rashdul kiblat']], ['Instrumen', ['Mizwala', 'Istiwaaini', 'Teodolit', 'Menentukan utara sejati']]],
  'falak|12|': [['Gerhana', ['Pengertian dan jenis gerhana', 'Gerhana pada masa Nabi saw.', 'Salat gerhana', 'Geometri gerhana', 'Siklus Saros']], ['Hisab gerhana bulan', ['Hisab gerhana bulan Syamsul Hilal', 'Hisab gerhana bulan Ephemeris', 'Hisab gerhana bulan elemen Bessel']]],
  'fikih|10|genap': [['Kepemilikan dan jual beli', ['Kepemilikan', 'Akad', 'Ihyaul mawat', 'Jual beli', 'Riba', 'Khiyar', 'Salam', 'Hajr']], ['Kerja sama dan jual beli khusus', ['Mudarabah', 'Murabahah', 'Syirkah', 'Syufah']], ['Pelepasan dan perubahan harta', ['Wakalah', 'Sulh', 'Daman', 'Kafalah', 'Wadiah', 'Rahn']], ['Muamalah masa kini', ['Perbankan syariah', 'Pinjaman dan transaksi daring', 'Judi daring']]],
  'fikih|11|genap': [['Perkawinan', ['Hukum dan tujuan nikah', 'Khitbah', 'Mahram', 'Rukun dan syarat nikah', 'Wali dan saksi', 'Mahar', 'Walimah', 'Nikah terlarang', 'Hak dan kewajiban suami istri', 'Perkawinan dalam hukum Indonesia']], ['Perceraian', ['Talak', 'Rujuk', 'Khuluk', 'Fasakh', 'Idah', 'Hadanah']], ['Waris dan wasiat', ['Waris', 'Wasiat']]]
};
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
  const g = mtGrup(k), pil = new Set((d.materi || []).map(mtNorm)), ada = new Set(g.flatMap((x) => x[1]).map(mtNorm)), sisa = (d.materi || []).filter((x) => !ada.has(mtNorm(x)));
  const blok = ([n, l]) => '<div class="mt-g"><div><b>' + esc(n) + '</b><button type="button" class="linkbtn" data-mtg aria-label="Pilih atau lepas semua materi ' + esc(n) + '">Semua</button></div><div class="mt-p">' + l.map((x) => { const on = pil.has(mtNorm(x)); return '<button type="button" class="pick' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-mt="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div></div>', ut = g.filter((x) => !x[2]).concat(sisa.length ? [['Dipilih sebelumnya', sisa]] : []), ln = g.filter((x) => x[2]), lnOn = ln.some((x) => x[1].some((y) => pil.has(mtNorm(y))));
  return '<p class="so-r" id="mt-n" role="status"></p>' + ut.map(blok).join('') + (ln.length ? '<details class="kt-t"' + (lnOn ? ' open' : '') + '><summary>Materi kelas atau semester lain</summary>' + ln.map(blok).join('') + '</details>' : '') + '<details class="kt-t"' + (d.lain || !ut.length ? ' open' : '') + '><summary>Tulis materi sendiri</summary><div class="field"><label for="mt-l">Satu baris satu materi</label><textarea id="mt-l" rows="3">' + esc(d.lain || '') + '</textarea></div></details>';
}
const mtBaca = (s) => ({ materi: $$('[data-mt].on', s).map((b) => b.dataset.mt), lain: $('#mt-l', s).value });
function mtPasang(s, ubah) {
  const hit = () => { const n = mtSemua(mtBaca(s)).length; $('#mt-n', s).textContent = n ? n + ' materi dipilih' : 'Ketuk materi yang diujikan.'; s.dispatchEvent(new Event('mtubah')); }, set = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
  $$('[data-mt]', s).forEach((b) => b.addEventListener('click', () => { set(b, !b.classList.contains('on')); hit(); ubah(); }));
  $$('[data-mtg]', s).forEach((t) => t.addEventListener('click', () => { const l = $$('[data-mt]', t.closest('.mt-g')), on = l.some((b) => !b.classList.contains('on')); l.forEach((b) => set(b, on)); hit(); ubah(); }));
  $('#mt-l', s).addEventListener('input', hit); hit();
}
const aiAwal = (d) => (AI_SOAL[d.ai] ? d : S.set.aiSoal && AI_SOAL[S.set.aiSoal.ai] ? S.set.aiSoal : { ai: 'claude', akun: '' });
const aiNama = (d) => (AI_SOAL[d.ai] ? AI_SOAL[d.ai][0] + (d.akun ? ' (' + d.akun + ')' : '') : '');
const AI_AKUN = ['Akun pribadi', 'Akun sekolah'], akunDaftar = () => mtUnik(AI_AKUN.concat((S.set.aiSoal && S.set.aiSoal.daftar) || []));
function aiHtml(d) {
  const a = aiAwal(d), l = mtUnik(akunDaftar().concat(a.akun || [])), o = (v, t) => '<option value="' + esc(v) + '"' + (v === (a.akun || '') ? ' selected' : '') + '>' + esc(t) + '</option>';
  return '<div class="two"><div class="field"><label for="ai-p">AI</label><select id="ai-p">' + Object.keys(AI_SOAL).map((x) => '<option value="' + x + '"' + (x === a.ai ? ' selected' : '') + '>' + AI_SOAL[x][0] + '</option>').join('') + '</select></div><div class="field"><label for="ai-s">Akun</label><select id="ai-s">' + o('', 'Yang sedang masuk') + l.map((x) => o(x, x)).join('') + '<option value="+">Tulis sendiri...</option></select></div></div><div class="field" id="ai-w" hidden><label for="ai-a">Nama akun, tanpa kata sandi</label><input id="ai-a" maxlength="60" autocomplete="off"></div><div class="two ai-t"><button type="button" class="btn primary" id="vs-prompt">Salin instruksi</button><a class="btn ghost" id="ai-b" target="_blank" rel="noopener noreferrer"></a></div><p class="note" id="ai-c"></p>';
}
const aiBaca = (s) => { const v = $('#ai-s', s).value; return { ai: $('#ai-p', s).value, akun: v === '+' ? $('#ai-a', s).value.trim() : v }; };
function aiPasang(s) {
  const f = () => { const [n, u] = AI_SOAL[$('#ai-p', s).value], b = $('#ai-b', s); b.hidden = !u; if (u) { b.href = u; b.textContent = 'Buka ' + n; } $('#ai-c', s).textContent = 'Salin instruksi, tempel di ' + (u ? n : 'AI Anda') + ', lalu salin jawabannya dan kembali ke sini. ' + (u ? n + ' terbuka dengan akun yang sedang masuk di HP ini; pilihan akun hanya catatan.' : ''); };
  $('#ai-p', s).addEventListener('change', f); $('#ai-s', s).addEventListener('change', (e) => { const w = $('#ai-w', s); w.hidden = e.target.value !== '+'; if (!w.hidden) $('#ai-a', s).focus(); }); f();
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
