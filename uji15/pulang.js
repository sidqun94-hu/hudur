'use strict';
/* Hudur 15.2, ruang wali kelas: siswa yang sedang pulang (tidak di pondok).
   Store meta 'wp:<id>': { id, kid, mid, alasan, mulai, sampai, kembali, ket }
   sampai = hari terakhir izin ('' bila belum ditentukan); kembali = tanggal tiba lagi di pondok ('' selama masih di rumah). */
const ALASAN_PULANG = ['Sakit', 'Berobat', 'Acara keluarga', 'Keluarga sakit', 'Keluarga wafat', 'Keperluan penting'];
const ALASAN_SAKIT = ['sakit', 'berobat'];
const pulangKelas = (kid) => Object.keys(S.wali.pulang).map((q) => S.wali.pulang[q]).filter((p) => p.kid === kid && siswaById(p.mid));
const tgP = (t, th) => +t.slice(8) + ' ' + (th ? BLN[+t.slice(5, 7) - 1] : BLN[+t.slice(5, 7) - 1].slice(0, 3)) + (th ? ' ' + t.slice(0, 4) : '');
const bedaHari = (a, b) => Math.round((Core.parseYmd(b) - Core.parseYmd(a)) / 86400000);
const stPl = (p) => (p.kembali ? 'kembali' : p.mulai > today() ? 'akan' : 'rumah');
const lewatPl = (p) => (stPl(p) === 'rumah' && p.sampai && p.sampai < today() ? bedaHari(p.sampai, today()) : 0);
const pulangLewat = (kid) => pulangKelas(kid).filter(lewatPl);
const rentangPl = (p, th) => (p.sampai ? (p.sampai === p.mulai ? tgP(p.mulai, th) : tgP(p.mulai, th) + ' s.d. ' + tgP(p.sampai, th)) + ' (' + (bedaHari(p.mulai, p.sampai) + 1) + ' hari)' : 'mulai ' + tgP(p.mulai, th) + ', batas belum ditentukan');
const ketPl = (p) => p.alasan + (p.ket ? ', ' + p.ket : '');
async function simpanPulang(l) { await DB.taruh('meta', l.map((p) => ({ k: WP.pulang + p.id, v: p }))); l.forEach((p) => { S.wali.pulang[p.id] = p; }); }

/* ---------- sambungan ke absen harian: saran untuk hari yang belum disimpan ---------- */
const pulangPada = (mid, t) => Object.keys(S.wali.pulang).map((q) => S.wali.pulang[q]).find((p) => p.mid === mid && p.mulai <= t && (p.kembali ? t < p.kembali : t <= today())) || null;
const hurufPl = (p) => (ALASAN_SAKIT.includes(p.alasan.toLowerCase()) ? 'S' : 'I');
const stPulang = (mid, t) => { const p = pulangPada(mid, t); return p ? hurufPl(p) : 'H'; };
const ketPulang = (mid, t) => { const p = pulangPada(mid, t); return p ? ('Pulang: ' + ketPl(p) + (p.sampai ? (t > p.sampai ? ', lewat batas izin ' : ', sampai ') + tgP(p.sampai) : '')).slice(0, 120) : ''; };
function hintPulang(kid) {
  const l = siswaKelas(kid, true).map((m) => pulangPada(m.id, W.tgl)).filter(Boolean), lw = l.filter((p) => p.sampai && W.tgl > p.sampai).length;
  return l.length ? l.length + ' siswa sedang pulang sudah ditandai izin atau sakit.' + (lw ? ' ' + lw + ' di antaranya lewat batas izin, periksa statusnya.' : '') + ' ' : '';
}
/* hari yang absennya terlanjur tersimpan hadir padahal siswanya pulang */
async function cocokkanHarian(l) {
  const hr = []; l.forEach((p) => hariSemua(p.kid).forEach((d) => { if (d.st[p.mid] === 'H' && pulangPada(p.mid, d.tgl) === p) hr.push([d, p]); })); if (!hr.length) return;
  const ya = await tanya({ title: 'Sesuaikan absen harian?', text: hr.length + ' catatan absen pada rentang ini terlanjur tersimpan hadir. Ubah menjadi izin atau sakit?', ya: 'Sesuaikan', batal: 'Biarkan' }); await Sheet.close(); if (!ya) return;
  const doc = new Set(); hr.forEach((x) => { x[0].st[x[1].mid] = hurufPl(x[1]); x[0].ket[x[1].mid] = ketPulang(x[1].mid, x[0].tgl); doc.add(x[0]); });
  let ok = true; for (const d of doc) ok = await tulisHarian(d, true) && ok; if (ok) toast('Absen harian disesuaikan');
}

/* ---------- layar ---------- */
function saringPulang(kid) {
  const st = W.plSt || 'rumah', semua = pulangKelas(kid), perSt = semua.filter((p) => st === 'semua' || stPl(p) === st), bln = [...new Set(perSt.flatMap((p) => [p.mulai.slice(0, 7), (p.kembali || p.mulai).slice(0, 7)]))].sort().reverse(), pakaiBln = st === 'kembali' || st === 'semua';
  if (!pakaiBln || !bln.includes(W.plB)) W.plB = '';
  const l = perSt.filter((p) => !W.plB || (p.mulai.slice(0, 7) <= W.plB && (p.kembali || today()).slice(0, 7) >= W.plB)).sort((a, b) => (st === 'rumah' ? lewatPl(b) - lewatPl(a) || (a.sampai || '9').localeCompare(b.sampai || '9') : b.mulai.localeCompare(a.mulai)) || urutSiswa(a.mid, b.mid));
  return { st, semua, bln: pakaiBln ? bln : [], l };
}
function barisPulang(p, profil) {
  const s = stPl(p), lw = lewatPl(p), sisa = p.sampai ? bedaHari(today(), p.sampai) : null;
  const ket = s === 'kembali' ? 'Kembali ' + tgP(p.kembali) + (p.sampai && p.kembali > geserTgl(p.sampai, 1) ? ', terlambat ' + (bedaHari(p.sampai, p.kembali) - 1) + ' hari' : '') : s === 'akan' ? 'Pulang ' + bedaHari(today(), p.mulai) + ' hari lagi' : lw ? 'Lewat batas ' + lw + ' hari' : sisa == null ? 'Di rumah ' + (bedaHari(p.mulai, today()) + 1) + ' hari' : sisa === 0 ? 'Hari terakhir izin' : 'Sisa ' + sisa + ' hari';
  return '<div class="br-r"><button class="br-i" data-act="pulangUbah" data-id="' + esc(p.id) + '"><b>' + esc(profil ? ketPl(p) : siswaById(p.mid).nama) + '</b>' + (profil ? '' : '<span>' + esc(ketPl(p)) + '</span>') + '<span>' + rentangPl(p) + '</span><span class="' + (lw ? 'pl-l' : 'pl-s') + '">' + ket + '</span></button>' + (s === 'rumah' ? '<button class="btn ghost sm" data-act="pulangKembali" data-id="' + esc(p.id) + '">Kembali</button>' : '') + '</div>';
}
const geserTgl = (t, n) => Core.ymd(Core.addDays(Core.parseYmd(t), n));
function waliPulang(kid) {
  const jml = siswaKelas(kid, true).length, d = saringPulang(kid), rumah = d.semua.filter((p) => stPl(p) === 'rumah'), pick = (a, v, on, t) => '<button class="pick' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-act="' + a + '" data-v="' + v + '">' + t + '</button>';
  if (!jml) return { h: '<div class="empty"><h3>Belum ada siswa</h3><p>Isi daftar siswa kelas ini dulu.</p></div>' };
  let h = '<div class="card nl-sum">' + selNl('Di rumah', rumah.length, 'dari ' + jml + ' siswa') + selNl('Lewat batas', rumah.filter(lewatPl).length, 'belum kembali') + selNl('Di pondok', jml - new Set(rumah.map((p) => p.mid)).size, 'siswa') + '</div>' +
    '<div class="tools-row"><button class="btn primary" data-act="pulangBaru">' + ico('plus') + 'Catat pulang</button><button class="btn ghost" data-act="pulangKirim">Kirim laporan</button></div>';
  if (!d.semua.length) return { h: h + '<div class="empty"><h3>Belum ada catatan pulang</h3><p>Catat siswa yang pulang, alasannya, dan tanggal izinnya. Selama ia di rumah, absen harian otomatis disarankan izin atau sakit.</p></div>' };
  h += '<div class="wr-pil" role="group" aria-label="Status">' + [['rumah', 'Di rumah'], ['akan', 'Akan pulang'], ['kembali', 'Sudah kembali'], ['semua', 'Semua']].map((x) => pick('pulangSt', x[0], d.st === x[0], x[1])).join('') + '</div>' +
    (d.bln.length ? '<div class="wr-pil" role="group" aria-label="Bulan">' + pick('pulangB', '', !W.plB, 'Semua bulan') + d.bln.map((b) => pick('pulangB', b, W.plB === b, BLN[+b.slice(5) - 1] + ' ' + b.slice(0, 4))).join('') + '</div>' : '');
  return { h: h + (d.l.length ? '<section class="br-g">' + d.l.map((p) => barisPulang(p)).join('') + '</section>' : '<div class="empty"><h3>' + (d.st === 'rumah' ? 'Semua siswa di pondok' : 'Tidak ada catatan') + '</h3><p>' + (d.st === 'rumah' ? 'Tidak ada siswa yang tercatat sedang di rumah.' : 'Tidak ada catatan dengan saringan ini.') + '</p></div>') };
}

/* ---------- isian ---------- */
function bagianPulang(p) {
  const baku = !p.alasan || ALASAN_PULANG.includes(p.alasan);
  return '<div class="lbl">Alasan pulang</div><div class="picks" id="pl-a">' + ALASAN_PULANG.map((a) => '<button type="button" class="pick' + (a === p.alasan ? ' on' : '') + '" data-pa="' + a + '">' + a + '</button>').join('') + '<button type="button" class="pick' + (baku ? '' : ' on') + '" data-pa="">Lainnya</button></div><div class="field" id="pl-lf"' + (baku ? ' hidden' : '') + ' style="margin-top:10px"><label for="pl-l">Alasan</label><input id="pl-l" type="text" maxlength="60" value="' + (baku ? '' : esc(p.alasan)) + '" placeholder="Contoh: Lomba tingkat kabupaten"></div>' +
    '<div class="pl-t"><div class="field"><label for="pl-m">Mulai tanggal</label><input id="pl-m" type="date" value="' + p.mulai + '"></div><div class="field"><label for="pl-s">Sampai tanggal</label><input id="pl-s" type="date" value="' + p.sampai + '"></div></div><p class="note" id="pl-n" aria-live="polite"></p>';
}
const alasanIsi = (s) => { const p = $('#pl-a .pick.on', s); return p ? p.dataset.pa || $('#pl-l', s).value.trim().replace(/\s+/g, ' ') : ''; };
function periksaPulang(s, kembali) {
  const m = $('#pl-m', s).value, t = $('#pl-s', s).value, a = alasanIsi(s), n = $('#pl-n', s); let e = '';
  if (!m) e = 'Isi tanggal mulai.'; else if (t && t < m) e = 'Tanggal sampai mendahului tanggal mulai.'; else if (kembali && kembali < m) e = 'Tanggal kembali mendahului tanggal mulai.';
  n.className = e ? 'tp-w' : 'note'; n.textContent = e || (t ? 'Izin ' + (bedaHari(m, t) + 1) + ' hari, termasuk hari pertama dan terakhir.' : 'Tanggal sampai boleh dikosongkan bila belum pasti.'); $('#pl-lf', s).hidden = !$('#pl-a .pick.on[data-pa=""]', s);
  return !e && !!a;
}
function pulangBaru(d) {
  const kid = waliKid(), ms = siswaKelas(kid, true), aktif = new Set(pulangKelas(kid).filter((p) => !p.kembali).map((p) => p.mid));
  Sheet.show({
    title: 'Catat siswa pulang',
    body: '<div class="lbl">Siswa <span id="br-n"></span></div><div class="v-tools"><input type="search" id="br-q" placeholder="Cari nama" aria-label="Cari nama siswa" autocomplete="off"></div><div id="br-s" class="pl-d">' + ms.map((m) => { const x = aktif.has(m.id); return '<div class="br-p" data-m="' + esc(m.id) + '"><label><input type="checkbox"' + (x ? ' disabled' : d && d.m === m.id ? ' checked' : '') + '><span>' + esc((m.no ? m.no + '. ' : '') + m.nama) + (x ? '<small>Sudah tercatat, belum kembali</small>' : '') + '</span></label><input type="text" maxlength="120" placeholder="Keterangan, misalnya dijemput ayah" aria-label="Keterangan ' + esc(m.nama) + '" hidden></div>'; }).join('') + '</div><div style="height:16px"></div>' + bagianPulang({ alasan: '', mulai: today(), sampai: '' }),
    foot: '<button class="btn ghost" data-act="tutup">Batal</button><button class="btn primary" id="pl-ok" disabled>Simpan</button>',
    onMount: (s) => {
      const baris = $$('.br-p', s), ok = $('#pl-ok', s), pilih = () => baris.filter((r) => $('[type=checkbox]', r).checked);
      const lukis = () => { const q = $('#br-q', s).value.trim().toLowerCase(), n = pilih().length; baris.forEach((r) => { const c = $('[type=checkbox]', r).checked; $('[type=text]', r).hidden = !c; r.hidden = !!q && !c && !siswaById(r.dataset.m).nama.toLowerCase().includes(q); }); $('#br-n', s).textContent = n ? '· ' + n + ' dipilih' : ''; const sah = periksaPulang(s); ok.disabled = !n || !sah; ok.textContent = n > 1 ? 'Simpan ' + n + ' siswa' : 'Simpan'; };
      s.onclick = (e) => { const p = e.target.closest('#pl-a .pick'); if (!p) return; toggleOne(p); lukis(); if (!p.dataset.pa) $('#pl-l', s).focus(); }; s.oninput = s.onchange = lukis; lukis();
      ok.addEventListener('click', async () => {
        const l = pilih().map((r) => ({ id: 'p' + Core.uid(), kid, mid: r.dataset.m, alasan: alasanIsi(s), mulai: $('#pl-m', s).value, sampai: $('#pl-s', s).value, kembali: '', ket: $('[type=text]', r).value.trim() }));
        ok.disabled = true; try { await simpanPulang(l); } catch (e) { ok.disabled = false; gagalBarang(e); return; }
        W.plSt = stPl(l[0]); await Sheet.close(); W.tab = 'pulang'; renderWali(); toast(l.length + ' siswa tercatat pulang'); await cocokkanHarian(l); renderWali();
      });
    },
    onClose: () => { const s = $('#sheet'); s.onclick = s.oninput = s.onchange = null; }
  });
}
function pulangKembali(d) {
  const p = S.wali.pulang[d.id]; if (!p) return;
  Sheet.show({
    title: siswaById(p.mid).nama,
    body: '<p class="note" style="margin-top:0">' + esc(ketPl(p)) + '. Izin ' + rentangPl(p) + '.</p><div class="field"><label for="pk-t">Tiba di pondok tanggal</label><input id="pk-t" type="date" min="' + p.mulai + '" max="' + today() + '" value="' + today() + '"></div><button class="btn primary block" id="pk-ok">Sudah kembali</button><div class="lbl" style="margin-top:22px">Belum kembali, izinnya diperpanjang</div><div class="field"><label for="pk-s">Sampai tanggal</label><input id="pk-s" type="date" min="' + p.mulai + '" value="' + p.sampai + '"></div><button class="btn ghost block" id="pk-p">Perpanjang izin</button>',
    foot: '<button class="btn ghost" data-act="tutup">Batal</button>',
    onMount: (s) => {
      const simpan = async (ubah, pesan) => { try { await simpanPulang([Object.assign({}, p, ubah)]); } catch (e) { gagalBarang(e); return; } Sheet.close().then(() => { renderWali(); toast(pesan); }); };
      $('#pk-ok', s).addEventListener('click', () => { const t = $('#pk-t', s).value; if (!t || t < p.mulai || t > today()) { toast('Tanggal kembali harus antara ' + tgP(p.mulai) + ' dan hari ini'); return; } simpan({ kembali: t }, 'Tercatat kembali ke pondok'); });
      $('#pk-p', s).addEventListener('click', () => { const t = $('#pk-s', s).value; if (!t || t < today() || t === p.sampai) { toast('Pilih batas izin yang baru, paling awal hari ini'); return; } simpan({ sampai: t }, 'Izin diperpanjang sampai ' + tgP(t)); });
    }
  });
}
function pulangUbah(d) {
  const p = S.wali.pulang[d.id]; if (!p) return;
  Sheet.show({
    title: siswaById(p.mid).nama,
    body: bagianPulang(p) + '<div class="field"><label for="pu-k">Tiba di pondok tanggal</label><input id="pu-k" type="date" max="' + today() + '" value="' + p.kembali + '"></div><p class="note">Kosongkan bila masih di rumah.</p><div class="field"><label for="pu-i">Keterangan</label><input id="pu-i" type="text" maxlength="120" value="' + esc(p.ket) + '"></div>',
    foot: '<button class="btn danger" id="pu-h">Hapus</button><button class="btn primary" id="pu-ok">Simpan</button>',
    onMount: (s) => {
      const k = $('#pu-k', s), lukis = () => { $('#pu-ok', s).disabled = !periksaPulang(s, k.value) || k.value > today(); }; s.onclick = (e) => { const x = e.target.closest('#pl-a .pick'); if (x) { toggleOne(x); lukis(); } }; s.oninput = s.onchange = lukis; lukis();
      $('#pu-ok', s).addEventListener('click', async () => { const q = Object.assign({}, p, { alasan: alasanIsi(s), mulai: $('#pl-m', s).value, sampai: $('#pl-s', s).value, kembali: k.value, ket: $('#pu-i', s).value.trim() }); try { await simpanPulang([q]); } catch (e) { gagalBarang(e); return; } await Sheet.close(); renderWali(); toast('Catatan diperbarui'); await cocokkanHarian([q]); renderWali(); });
      $('#pu-h', s).addEventListener('click', async () => { s.onclick = s.oninput = s.onchange = null; const ya = await tanya({ title: 'Hapus catatan pulang ini?', text: 'Kalau siswanya sudah kembali, cukup isi tanggal tibanya supaya riwayatnya tetap ada. Absen harian yang sudah tersimpan tidak berubah.', ya: 'Hapus', bahaya: true }); if (!ya) return; buangWali('pulang', [p.id]); await Sheet.close(); await Sheet.close(); renderWali(); toast('Catatan dihapus'); });
    },
    onClose: () => { const s = $('#sheet'); s.onclick = s.oninput = s.onchange = null; }
  });
}

/* ---------- laporan ---------- */
function bahanPulang() {
  const kid = waliKid(), k = kelasById(kid), d = saringPulang(kid), jml = siswaKelas(kid, true).length, j = { rumah: 'Sedang di rumah', akan: 'Akan pulang', kembali: 'Sudah kembali', semua: 'Semua catatan pulang' }[d.st], b = W.plB ? BLN[+W.plB.slice(5) - 1] + ' ' + W.plB.slice(0, 4) : '';
  return { k, d, jml, j, b, judul: (d.st === 'rumah' ? 'Laporan siswa tidak di pondok' : 'Rekap siswa pulang') + ' kelas ' + k.nama + (b ? ' ' + b : '') };
}
const statusPl = (p) => (p.kembali ? 'Kembali ' + tgP(p.kembali, true) : stPl(p) === 'akan' ? 'Belum berangkat' : lewatPl(p) ? 'Lewat batas ' + lewatPl(p) + ' hari, belum kembali' : 'Di rumah');
function teksPulang(o) {
  return '*' + o.judul + '*\nPer ' + Core.fmtPanjang(today()) + '\n\n' + (o.d.l.length ? o.j + ': ' + o.d.l.length + (o.d.st === 'rumah' ? ' dari ' + o.jml + ' siswa' : ' catatan') + '\n\n' + o.d.l.map((p, i) => (i + 1) + '. ' + siswaById(p.mid).nama + '\n   Alasan: ' + ketPl(p) + '\n   Izin: ' + rentangPl(p, true) + (o.d.st !== 'rumah' || lewatPl(p) ? '\n   Status: ' + statusPl(p) : '')).join('\n') : o.d.st === 'rumah' ? 'Nihil. Tidak ada siswa yang tercatat sedang di rumah (jumlah siswa ' + o.jml + ').' : 'Nihil.') + (S.set.nama ? '\n\nWali kelas: ' + S.set.nama : '');
}
function pulangKirim() {
  const o = bahanPulang();
  lembarKirim({ title: 'Kirim laporan', note: 'Isinya mengikuti saringan yang sedang tampil: ' + o.j.toLowerCase() + (o.b ? ', ' + o.b : '') + ', ' + o.d.l.length + ' catatan. Periksa dulu, lalu pilih cara mengirimnya.', teks: teksPulang(o), pdf: 'pulangPdf', excel: 'pulangExcel' });
}
const KEPALA_PL = ['No', 'NIS', 'Nama siswa', 'Alasan', 'Keterangan', 'Mulai', 'Sampai', 'Status'];
const barisRekapPl = (o) => (o.d.l.length ? o.d.l.map((p, i) => { const m = siswaById(p.mid); return [i + 1, m.nis || '', m.nama, p.alasan, p.ket, tgP(p.mulai, true), p.sampai ? tgP(p.sampai, true) : 'Belum ditentukan', statusPl(p)]; }) : [['', '', 'Nihil', '', '', '', '', '']]);
function pulangPdf() { const o = bahanPulang(); cetakRekapWali(o, [['Kelas', o.k.nama], ['Per tanggal', Core.fmtPanjang(today())], ['Status', o.j], ['Jumlah', o.d.l.length + ' catatan, dari ' + o.jml + ' siswa']], KEPALA_PL, barisRekapPl(o)); }
function pulangExcel() { const o = bahanPulang(); return excelV(bersih(o.judul), 'Per ' + Core.fmtPanjang(today()) + ' · ' + o.j, KEPALA_PL, barisRekapPl(o), [6, 14, 32, 20, 30, 16, 18, 30]); }
function pulangProfil(mid) {
  const l = pulangKelas(waliKid()).filter((p) => p.mid === mid).sort((a, b) => b.mulai.localeCompare(a.mulai));
  return '<div class="br-h"><span class="lbl">Pulang</span>' + (l.some((p) => !p.kembali) ? '' : '<button class="linkbtn" data-act="pulangBaru" data-m="' + esc(mid) + '">Catat</button>') + '</div>' + (l.length ? l.map((p) => barisPulang(p, true)).join('') : '<p class="note">Belum ada catatan pulang.</p>');
}
Object.assign(AKSI, { pulangBaru, pulangKembali, pulangUbah, pulangKirim, pulangPdf, pulangExcel, pulangSt: (d) => { W.plSt = d.v; W.plB = ''; renderWali(); }, pulangB: (d) => { W.plB = d.v; renderWali(); } });
