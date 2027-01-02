'use strict';
/* Hudur 15.1, ruang wali kelas: pendataan barang siswa yang hilang, rusak, atau belum punya.
   Satu catatan = satu barang milik satu siswa, di store meta 'wg:<id>':
   { id, kid, mid, barang, kondisi, tgl, ket, status: 'belum' | 'ketemu' | 'ganti', tglBeres } */
const BARANG_BAKU = ['Seragam', 'Peci', 'Buku', 'Kitab', 'Sepatu', 'Sandal', 'Sabuk', 'Sarung'];
const KONDISI = { hilang: 'Hilang', rusak: 'Rusak', belum: 'Belum punya' };
const BERES = { ketemu: 'Ditemukan', ganti: 'Sudah diganti' };
const kunciBr = (t) => String(t).trim().replace(/\s+/g, ' ').toLowerCase();
const barangKelas = (kid) => Object.keys(S.wali.barang).map((q) => S.wali.barang[q]).filter((b) => b.kid === kid && siswaById(b.mid));
const beres = (b) => b.status !== 'belum';
/* pilihan barang: bawaan ditambah yang pernah dicatat di kelas ini */
function daftarBarang(kid) { const out = BARANG_BAKU.slice(), ada = new Set(out.map(kunciBr)); barangKelas(kid).forEach((b) => { if (!ada.has(kunciBr(b.barang))) { ada.add(kunciBr(b.barang)); out.push(b.barang); } }); return out; }
const lamaHari = (t) => { const n = Math.round((Core.parseYmd(today()) - Core.parseYmd(t)) / 86400000); return n <= 0 ? 'hari ini' : n === 1 ? 'kemarin' : n + ' hari lalu'; };
const ketBarang = (b) => KONDISI[b.kondisi] + ', ' + (beres(b) ? BERES[b.status].toLowerCase() + ' ' + Core.fmtPendek(b.tglBeres || b.tgl) : Core.fmtPendek(b.tgl) + ' (' + lamaHari(b.tgl) + ')') + (b.ket ? '. ' + b.ket : '');
async function simpanBarang(l) {
  await DB.taruh('meta', l.map((b) => ({ k: WP.barang + b.id, v: b }))); l.forEach((b) => { S.wali.barang[b.id] = b; });
}
const gagalBarang = (e) => { console.error(e); toast('Gagal disimpan. Coba lagi sebelum menutup.', 5000); };

/* yang sedang tampil, sesudah saringan status dan barang */
function saringBarang(kid) {
  const st = W.brSt || 'belum', semua = barangKelas(kid), perSt = semua.filter((b) => st === 'semua' || (st === 'belum') === !beres(b)), jns = new Map();
  perSt.forEach((b) => { const q = kunciBr(b.barang); if (!jns.has(q)) jns.set(q, { nama: b.barang, n: 0 }); jns.get(q).n++; });
  if (W.brJ && !jns.has(W.brJ)) W.brJ = '';
  const l = perSt.filter((b) => !W.brJ || kunciBr(b.barang) === W.brJ).sort((a, b) => cmpNat(a.barang, b.barang) || urutSiswa(a.mid, b.mid) || b.tgl.localeCompare(a.tgl));
  return { st, semua, jns: [...jns].sort((a, b) => b[1].n - a[1].n || cmpNat(a[1].nama, b[1].nama)), l, n: perSt.length };
}
const urutSiswa = (a, b) => { const x = siswaById(a), y = siswaById(b); return (x.no || 999) - (y.no || 999) || cmpNat(x.nama, y.nama); };
/* kelompok per barang atau per siswa: [[judul, [catatan]]] */
function kelompokBarang(l, per) {
  const m = new Map(); l.forEach((b) => { const q = per === 'siswa' ? b.mid : kunciBr(b.barang); if (!m.has(q)) m.set(q, [per === 'siswa' ? siswaById(b.mid).nama : b.barang, []]); m.get(q)[1].push(b); });
  const g = [...m]; return (per === 'siswa' ? g.sort((a, b) => urutSiswa(a[0], b[0])) : g).map((x) => x[1]);
}
function barisBarang(b, per) {
  return '<div class="br-r"><button class="br-i" data-act="barangUbah" data-id="' + esc(b.id) + '"><b>' + esc(per === 'siswa' ? b.barang : siswaById(b.mid).nama) + '</b><span>' + esc(ketBarang(b)) + '</span></button>' +
    (beres(b) ? '<span class="chip c-aktif">Beres</span>' : '<button class="btn ghost sm" data-act="barangBeres" data-id="' + esc(b.id) + '">Beres</button>') + '</div>';
}
function waliBarang(kid) {
  const d = saringBarang(kid), per = W.brPer || 'barang', belum = d.semua.filter((b) => !beres(b)), pick = (a, v, on, t) => '<button class="pick' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-act="' + a + '" data-v="' + esc(v) + '">' + t + '</button>';
  if (!siswaKelas(kid, true).length) return { h: '<div class="empty"><h3>Belum ada siswa</h3><p>Isi daftar siswa kelas ini dulu.</p></div>' };
  if (!d.semua.length) return { h: '<div class="empty"><h3>Belum ada barang yang didata</h3><p>Catat seragam, peci, buku, atau barang lain yang hilang, rusak, atau belum dimiliki siswa. Saat diminta, rekapnya tinggal dikirim.</p><button class="btn primary" data-act="barangBaru">Data barang</button></div>' };
  let h = '<div class="card nl-sum">' + selNl('Belum beres', belum.length, 'catatan') + selNl('Siswa', new Set(belum.map((b) => b.mid)).size, 'perlu ditindak') + selNl('Sudah beres', d.semua.length - belum.length, 'catatan') + '</div>' +
    '<div class="tools-row"><button class="btn primary" data-act="barangBaru">' + ico('plus') + 'Data barang</button><button class="btn ghost" data-act="barangKirim"' + (d.l.length ? '' : ' disabled') + '>Kirim rekap</button></div>' +
    '<div class="wr-pil" role="group" aria-label="Status">' + [['belum', 'Belum beres'], ['beres', 'Sudah beres'], ['semua', 'Semua']].map((x) => pick('barangSt', x[0], d.st === x[0], x[1])).join('') + '</div>' +
    (d.jns.length > 1 ? '<div class="wr-pil" role="group" aria-label="Jenis barang">' + pick('barangJ', '', !W.brJ, 'Semua barang') + d.jns.map((x) => pick('barangJ', x[0], W.brJ === x[0], esc(x[1].nama) + ' ' + x[1].n)).join('') + '</div>' : '');
  if (!d.l.length) return { h: h + '<div class="empty"><h3>' + (d.st === 'belum' ? 'Semua sudah beres' : 'Belum ada yang beres') + '</h3><p>' + (d.st === 'belum' ? 'Tidak ada barang siswa yang masih dicari.' : 'Tekan Beres pada catatan saat barangnya ditemukan atau diganti.') + '</p></div>' };
  h += '<div class="nl-info"><span>' + d.l.length + ' catatan</span><button class="linkbtn" data-act="barangPer">Kelompokkan per ' + (per === 'siswa' ? 'barang' : 'siswa') + '</button></div>' +
    kelompokBarang(d.l, per).map((g) => '<section class="br-g"><h3>' + esc(g[0]) + '<small>' + g[1].length + (per === 'siswa' ? ' barang' : ' siswa') + '</small></h3>' + g[1].map((b) => barisBarang(b, per)).join('') + '</section>').join('');
  return { h };
}

/* ---------- mendata: satu barang untuk banyak siswa sekaligus ---------- */
function barangBaru(d) {
  const kid = waliKid(), ms = siswaKelas(kid, true), isi = {}; if (d && d.m) isi[d.m] = '';
  Sheet.show({
    title: 'Data barang siswa',
    body: '<div class="lbl">Barang</div><div class="picks" id="br-b">' + daftarBarang(kid).map((b) => '<button type="button" class="pick" data-bb="' + esc(b) + '">' + esc(b) + '</button>').join('') + '<button type="button" class="pick" data-bb="">Lainnya</button></div><div class="field" id="br-lf" hidden style="margin-top:10px"><label for="br-l">Nama barang</label><input id="br-l" type="text" maxlength="40" placeholder="Contoh: Seragam pramuka"></div>' +
      '<div class="lbl" style="margin-top:14px">Keadaan</div><div class="picks" id="br-k">' + Object.keys(KONDISI).map((q, i) => '<button type="button" class="pick' + (i ? '' : ' on') + '" data-bk="' + q + '">' + KONDISI[q] + '</button>').join('') + '</div>' +
      '<div class="field" style="margin-top:14px"><label for="br-t">Tanggal</label><input id="br-t" type="date" max="' + today() + '" value="' + today() + '"></div>' +
      '<div class="lbl">Siswa <span id="br-n"></span></div><div class="v-tools"><input type="search" id="br-q" placeholder="Cari nama" aria-label="Cari nama siswa" autocomplete="off"></div><div id="br-s">' +
      ms.map((m) => '<div class="br-p" data-m="' + esc(m.id) + '"><label><input type="checkbox"' + (isi[m.id] != null ? ' checked' : '') + '><span>' + esc((m.no ? m.no + '. ' : '') + m.nama) + '<small></small></span></label><input type="text" maxlength="120" placeholder="Ukuran, ciri, atau keterangan" aria-label="Keterangan ' + esc(m.nama) + '" hidden></div>').join('') + '</div>',
    foot: '<button class="btn ghost" data-act="tutup">Batal</button><button class="btn primary" id="br-ok" disabled>Simpan</button>',
    onMount: (s) => {
      const brg = () => { const p = $('#br-b .pick.on', s); return p ? p.dataset.bb || $('#br-l', s).value.trim().replace(/\s+/g, ' ') : ''; }, kon = () => $('#br-k .pick.on', s).dataset.bk, baris = $$('.br-p', s);
      const lukis = () => {
        const b = kunciBr(brg()), ada = new Set(barangKelas(kid).filter((x) => !beres(x) && b && kunciBr(x.barang) === b).map((x) => x.mid)), q = $('#br-q', s).value.trim().toLowerCase(); let n = 0;
        baris.forEach((r) => {
          const c = $('[type=checkbox]', r), sudah = ada.has(r.dataset.m); c.disabled = sudah; $('small', r).textContent = sudah ? 'Sudah tercatat, belum beres' : '';
          const pilih = c.checked && !sudah; if (pilih) n++; $('[type=text]', r).hidden = !pilih; r.hidden = !!q && !pilih && !siswaById(r.dataset.m).nama.toLowerCase().includes(q);
        });
        $('#br-n', s).textContent = n ? '· ' + n + ' dipilih' : ''; const ok = $('#br-ok', s); ok.disabled = !n || !b; ok.textContent = n && b ? 'Simpan ' + n + ' siswa' : 'Simpan'; $('#br-lf', s).hidden = !$('#br-b .pick.on[data-bb=""]', s);
      };
      s.onclick = (e) => { const p = e.target.closest('#br-b .pick, #br-k .pick'); if (!p) return; toggleOne(p); lukis(); if (p.dataset.bb === '') $('#br-l', s).focus(); };
      s.oninput = lukis; s.onchange = lukis; lukis();
      $('#br-ok', s).addEventListener('click', async (e) => {
        const btn = e.currentTarget, tgl = $('#br-t', s).value || today(); if (tgl > today()) { toast('Tanggal tidak boleh melewati hari ini'); return; }
        const sama = daftarBarang(kid).find((x) => kunciBr(x) === kunciBr(brg())) || brg().replace(/^./u, (c) => c.toUpperCase());
        const l = baris.filter((r) => { const c = $('[type=checkbox]', r); return c.checked && !c.disabled; }).map((r) => ({ id: 'g' + Core.uid(), kid, mid: r.dataset.m, barang: sama, kondisi: kon(), tgl, ket: $('[type=text]', r).value.trim(), status: 'belum', tglBeres: '' }));
        btn.disabled = true; try { await simpanBarang(l); } catch (x) { btn.disabled = false; gagalBarang(x); return; }
        W.brSt = 'belum'; W.brJ = ''; s.onclick = s.oninput = s.onchange = null; Sheet.close().then(() => { W.tab = 'barang'; renderWali(); toast(sama + ': ' + l.length + ' siswa tercatat'); });
      });
    },
    onClose: () => { const s = $('#sheet'); s.onclick = s.oninput = s.onchange = null; }
  });
}
function barangBeres(d) {
  const b = S.wali.barang[d.id]; if (!b) return;
  Sheet.show({
    title: b.barang + ' ' + siswaById(b.mid).nama, body: '<p class="note" style="margin-top:0">' + esc(ketBarang(b)) + '</p>' + Object.keys(BERES).map((q) => '<button class="v-choice" data-bs="' + q + '">' + BERES[q] + '</button>').join(''),
    foot: '<button class="btn ghost" data-act="tutup">Batal</button>',
    onMount: (s) => $$('[data-bs]', s).forEach((x) => x.addEventListener('click', async () => { try { await simpanBarang([Object.assign({}, b, { status: x.dataset.bs, tglBeres: today() })]); } catch (e) { gagalBarang(e); return; } Sheet.close().then(() => { renderWali(); toast(BERES[x.dataset.bs]); }); }))
  });
}
function barangUbah(d) {
  const b = S.wali.barang[d.id]; if (!b) return; const pil = (o, v, a) => Object.keys(o).map((q) => '<button type="button" class="pick' + (q === v ? ' on' : '') + '" data-' + a + '="' + q + '">' + o[q] + '</button>').join('');
  Sheet.show({
    title: siswaById(b.mid).nama,
    body: '<div class="field"><label for="bu-b">Barang</label><input id="bu-b" type="text" maxlength="40" value="' + esc(b.barang) + '"></div><div class="lbl">Keadaan</div><div class="picks" id="bu-k">' + pil(KONDISI, b.kondisi, 'bk') + '</div><div class="field" style="margin-top:14px"><label for="bu-t">Tanggal</label><input id="bu-t" type="date" max="' + today() + '" value="' + esc(b.tgl) + '"></div><div class="field"><label for="bu-i">Keterangan</label><input id="bu-i" type="text" maxlength="120" value="' + esc(b.ket) + '" placeholder="Ukuran, ciri, atau keterangan"></div><div class="lbl">Status</div><div class="picks" id="bu-s">' + pil(Object.assign({ belum: 'Belum beres' }, BERES), b.status, 'bs') + '</div>',
    foot: '<button class="btn danger" id="bu-h">Hapus</button><button class="btn primary" id="bu-ok">Simpan</button>',
    onMount: (s) => {
      $$('.picks .pick', s).forEach((p) => p.addEventListener('click', () => toggleOne(p)));
      $('#bu-ok', s).addEventListener('click', async () => {
        const nm = $('#bu-b', s).value.trim().replace(/\s+/g, ' '), st = $('#bu-s .pick.on', s).dataset.bs, tgl = $('#bu-t', s).value || b.tgl; if (!nm) { toast('Isi nama barangnya dulu'); return; }
        if (tgl > today()) { toast('Tanggal tidak boleh melewati hari ini'); return; }
        try { await simpanBarang([Object.assign({}, b, { barang: nm, kondisi: $('#bu-k .pick.on', s).dataset.bk, tgl, ket: $('#bu-i', s).value.trim(), status: st, tglBeres: st === 'belum' ? '' : b.tglBeres || today() })]); } catch (e) { gagalBarang(e); return; }
        Sheet.close().then(() => { renderWali(); toast('Catatan diperbarui'); });
      });
      $('#bu-h', s).addEventListener('click', async () => { const ya = await tanya({ title: 'Hapus catatan ini?', text: 'Untuk barang yang sudah ditemukan atau diganti, cukup ubah statusnya supaya riwayatnya tetap ada.', ya: 'Hapus', bahaya: true }); if (!ya) return; buangWali('barang', [b.id]); await Sheet.close(); await Sheet.close(); renderWali(); toast('Catatan dihapus'); });
    }
  });
}

/* ---------- rekap untuk yang meminta data: teks WhatsApp, PDF, Excel ---------- */
function bahanBarang() {
  const kid = waliKid(), k = kelasById(kid), d = saringBarang(kid), jd = W.brJ ? d.l[0].barang : 'Barang siswa', st = { belum: 'belum beres', beres: 'sudah beres', semua: 'semua status' }[d.st];
  return { k, d, judul: 'Data ' + (W.brJ ? jd.toLowerCase() : 'barang siswa') + ' kelas ' + k.nama, st };
}
function teksBarang(o) {
  const g = kelompokBarang(o.d.l, 'barang');
  return '*' + o.judul + '*\nPer ' + Core.fmtPanjang(today()) + ', ' + o.st + '\n\n' + g.map((x) => x[0] + ' (' + x[1].length + ')\n' + x[1].map((b, i) => (i + 1) + '. ' + siswaById(b.mid).nama + ', ' + (beres(b) ? BERES[b.status] : KONDISI[b.kondisi]).toLowerCase() + (b.ket ? ', ' + b.ket : '')).join('\n')).join('\n\n') + (S.set.nama ? '\n\nWali kelas: ' + S.set.nama : '');
}
/* lembar kirim, dipakai juga oleh laporan siswa pulang */
function lembarKirim(o) {
  Sheet.show({
    title: o.title,
    body: '<p class="note" style="margin-top:0">' + esc(o.note) + '</p><div class="field"><label for="bk-t">Teks rekap</label><textarea id="bk-t" rows="9" maxlength="8000">' + esc(o.teks) + '</textarea></div><div class="menu-ex"><button class="mx" id="bk-wa"><span class="mx-i">' + ico('chat') + '</span><span><b>Kirim lewat WhatsApp</b><small>Anda memilih penerimanya di WhatsApp</small></span></button><button class="mx" id="bk-c"><span class="mx-i">' + ico('note') + '</span><span><b>Salin teks</b><small>Tempel di aplikasi mana pun</small></span></button><button class="mx" data-act="' + o.pdf + '"><span class="mx-i">' + ico('up') + '</span><span><b>Cetak / PDF</b><small>Tabel dengan kop dan tanda tangan</small></span></button><button class="mx" data-act="' + o.excel + '"><span class="mx-i">' + ico('down') + '</span><span><b>Excel</b><small>Satu baris per catatan</small></span></button></div>',
    foot: '<button class="btn primary" data-act="tutup">Selesai</button>',
    onMount: (s) => {
      $('#bk-wa', s).addEventListener('click', () => window.open('https://wa.me/?text=' + encodeURIComponent($('#bk-t', s).value), '_blank', 'noopener'));
      $('#bk-c', s).addEventListener('click', async () => { try { await navigator.clipboard.writeText($('#bk-t', s).value); toast('Rekap disalin'); } catch (e) { $('#bk-t', s).select(); toast('Teks sudah terpilih. Tekan Salin.'); } });
    }
  });
}
function barangKirim() {
  const o = bahanBarang(); if (!o.d.l.length) return toast('Belum ada catatan untuk dikirim');
  lembarKirim({ title: 'Kirim rekap', note: 'Isinya mengikuti saringan yang sedang tampil: ' + o.d.l.length + ' catatan, ' + o.st + '. Periksa dulu, lalu pilih cara mengirimnya.', teks: teksBarang(o), pdf: 'barangPdf', excel: 'barangExcel' });
}
const barisRekapBr = (o) => o.d.l.map((b, i) => { const m = siswaById(b.mid); return [i + 1, m.nis || '', m.nama, b.barang, KONDISI[b.kondisi], Core.fmtPendek(b.tgl) + ' ' + b.tgl.slice(0, 4), b.ket, beres(b) ? BERES[b.status] + ' ' + Core.fmtPendek(b.tglBeres || b.tgl) : 'Belum beres']; });
const KEPALA_BR = ['No', 'NIS', 'Nama siswa', 'Barang', 'Keadaan', 'Tanggal', 'Keterangan', 'Status'];
function cetakRekapWali(o, meta, kepala, baris) {
  Sheet.close().then(() => jalankanCetak('<section class="lp">' + kopLp('Rekap wali kelas') + '<h1 class="lp-h">' + hx(o.judul.toUpperCase()) + '</h1>' + metaLp(meta) + tabelV(kepala, baris) +
    '<div class="lp-ttd"><div><span>Mengetahui,</span><span>Kepala Madrasah</span><i></i><span class="gr">(................................)</span></div><div><span>' + hx(Core.fmtPanjang(today())) + '</span><span>Wali kelas ' + hx(o.k.nama) + '</span><i></i><span class="gr"><b>' + hx(S.set.nama || '................................') + '</b></span></div></div></section>', bersih(o.judul)));
}
function barangPdf() { const o = bahanBarang(); cetakRekapWali(o, [['Kelas', o.k.nama], ['Per tanggal', Core.fmtPanjang(today())], ['Status', o.st], ['Jumlah', o.d.l.length + ' catatan, ' + new Set(o.d.l.map((b) => b.mid)).size + ' siswa']], KEPALA_BR, barisRekapBr(o)); }
function barangExcel() { const o = bahanBarang(); return excelV(bersih(o.judul), 'Per ' + Core.fmtPanjang(today()) + ' · ' + o.st, KEPALA_BR, barisRekapBr(o), [6, 14, 32, 18, 14, 18, 34, 24]); }
/* di profil siswa milik wali */
function barangProfil(mid) {
  const l = barangKelas(waliKid()).filter((b) => b.mid === mid).sort((a, b) => Number(beres(a)) - Number(beres(b)) || b.tgl.localeCompare(a.tgl));
  return '<div class="br-h"><span class="lbl">Barang</span><button class="linkbtn" data-act="barangBaru" data-m="' + esc(mid) + '">Tambah</button></div>' + (l.length ? l.map((b) => barisBarang(b, 'siswa')).join('') : '<p class="note">Tidak ada catatan barang.</p>');
}
Object.assign(AKSI, {
  barangBaru, barangBeres, barangUbah, barangKirim, barangPdf, barangExcel,
  barangSt: (d) => { W.brSt = d.v; W.brJ = ''; renderWali(); }, barangJ: (d) => { W.brJ = d.v; renderWali(); }, barangPer: () => { W.brPer = W.brPer === 'siswa' ? 'barang' : 'siswa'; renderWali(); }
});
