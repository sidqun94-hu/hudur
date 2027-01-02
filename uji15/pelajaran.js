'use strict';
/* Hudur 15.4, ruang wali kelas: jadwal pelajaran kelas (semua mapel dan gurunya), terpisah dari jadwal mengajar.
   Store meta 'wj:<kelas>|<semester>': { l: [{ h, mulai, selesai, mapel, guru }] }
   Ditulis sebagai teks: nama hari, lalu "07.15-08.35 Mapel | Guru" per baris. Tautan .../#pelajaran=<teks> mengisi lembarnya. */
const urutPel = (a, b) => urutH(a.h) - urutH(b.h) || a.mulai.localeCompare(b.mulai);
const pelKelas = (kid, sem) => ((S.wali.jadwal[kid + '|' + (sem || Core.semKey(S.set))] || {}).l || []).slice().sort(urutPel);
const jamPel = (x) => Core.fmtJam(x.mulai) + '-' + Core.fmtJam(x.selesai);
function uraiPelajaran(teks) {
  const l = [], salah = []; let hari = null, kelas = '';
  teks.replace(/\r/g, '').split('\n').forEach((asli) => {
    let t = asli.trim().replace(/jum['’`]at/i, 'jumat'); if (!t) return;
    const kl = /^kelas\s+(.+)$/i.exec(t); if (kl && !l.length) { kelas = kl[1].trim(); return; }
    const h = /^\W*(ahad|minggu|senin|selasa|rabu|kamis|jumat|sabtu)(?![a-z])[\s,:-]*/i.exec(t); if (h) { hari = HARI_TEKS[h[1].toLowerCase()]; t = t.slice(h[0].length).trim(); if (!t) return; }
    const j = /^\W*(\d{1,2})[.:](\d{2})\s*(?:-|–|—|s\.?\/?d\.?|sampai)\s*(\d{1,2})[.:](\d{2})[\s,:]*/i.exec(t), a = j && jamRapi(j[1], j[2]), b = j && jamRapi(j[3], j[4]), s = j ? t.slice(j[0].length).split('|') : [], mapel = (s[0] || '').trim().slice(0, 60);
    const g = hari == null ? 'hari belum disebut' : !j ? 'jam belum lengkap' : !a || !b || b <= a ? 'jam tidak sah' : !mapel ? 'mapel belum ditulis' : '';
    if (g) salah.push(asli.trim() + ' (' + g + ')'); else l.push({ h: hari, mulai: a, selesai: b, mapel, guru: s.slice(1).join('|').trim().slice(0, 80) });
  });
  l.sort(urutPel);
  return { l, salah, kelas, bentrok: l.filter((x, i) => i && l[i - 1].h === x.h && l[i - 1].selesai > x.mulai).map((x) => Core.HARI_PANJANG[x.h] + ' ' + Core.fmtJam(x.mulai) + ' ' + x.mapel) };
}
const teksPel = (l, tebal) => URUT_HARI.filter((h) => l.some((x) => x.h === h)).map((h) => (tebal ? '*' + Core.HARI_PANJANG[h] + '*' : Core.HARI_PANJANG[h]) + '\n' + l.filter((x) => x.h === h).map((x) => jamPel(x) + ' ' + x.mapel + (x.guru ? (tebal ? ', ' : ' | ') + x.guru : '')).join('\n')).join('\n\n');
function waliJadwal(kid, k) {
  const l = pelKelas(kid), alat = (t) => '<div class="tools-row"><button class="btn ' + (l.length ? 'ghost' : 'primary') + '" data-act="pelUbah">' + t + '</button>' + (l.length ? '<button class="btn ghost" data-act="pelKirim">Kirim jadwal</button>' : '') + '</div>';
  if (!l.length) return { h: '<div class="empty"><h3>Jadwal kelas belum diisi</h3><p>Masukkan jadwal pelajaran kelas ' + esc(k.nama) + ' untuk ' + esc(Core.semNama(S.set)) + ', lengkap dengan gurunya.</p></div>' + alat('Isi jadwal kelas') };
  const n = new Date(), jam = Core.pad ? Core.pad(n.getHours()) + ':' + Core.pad(n.getMinutes()) : '', hr = URUT_HARI.filter((h) => l.some((x) => x.h === h)), kini = n.getDay(), libur = liburInfo(today());
  if (!hr.includes(W.pjH)) W.pjH = hr.includes(kini) ? kini : hr[0];
  const hi = libur ? [] : l.filter((x) => x.h === kini), sk = hi.find((x) => x.mulai <= jam && jam < x.selesai), bk = hi.find((x) => x.mulai > jam), di = l.filter((x) => x.h === W.pjH);
  const kartu = (j, x) => '<div><small>' + j + '</small><b>' + esc(x.mapel) + '</b><span>' + jamPel(x) + (x.guru ? ', ' + esc(x.guru) : '') + '</span></div>';
  return { h: (sk || bk ? '<section class="card pj-k">' + (sk ? kartu('Sedang berlangsung', sk) : '') + (bk ? kartu('Berikutnya', bk) : '') + '</section>' : '') +
    '<div class="wr-pil" role="group" aria-label="Hari">' + hr.map((h) => '<button class="pick' + (h === W.pjH ? ' on' : '') + '" aria-pressed="' + (h === W.pjH) + '" data-act="pelHari" data-v="' + h + '">' + Core.HARI_PANJANG[h] + '</button>').join('') + '</div>' +
    '<section class="pj-l" aria-label="' + Core.HARI_PANJANG[W.pjH] + '">' + di.map((x) => '<div' + (x === sk ? ' class="on" aria-current="time"' : '') + '><span>' + Core.fmtJam(x.mulai) + '<small>' + Core.fmtJam(x.selesai) + '</small></span><p><b>' + esc(x.mapel) + '</b>' + (x.guru ? '<small>' + esc(x.guru) + '</small>' : '') + '</p></div>').join('') + '</section>' + alat('Ubah jadwal') };
}
function pelajaranUbah(awal) {
  const kid = waliKid(), k = kelasById(kid), sem = Core.semKey(S.set), q = kid + '|' + sem, lama = pelKelas(kid); let R = null;
  Sheet.show({
    title: 'Jadwal pelajaran kelas ' + k.nama,
    body: '<p class="note" style="margin-top:0">' + esc(Core.semNama(S.set)) + '. Tulis nama hari, lalu satu pelajaran per baris: jam, mapel, tanda |, dan gurunya.</p>' + tombolTempel('pj-p') + '<div class="field"><label for="pj-t">Jadwal kelas</label><textarea id="pj-t" rows="10" spellcheck="false" maxlength="6000" placeholder="Sabtu&#10;07.15-08.35 Tafsir | Ust. Ahmad">' + esc(typeof awal === 'string' ? awal : teksPel(lama)) + '</textarea></div><div id="pj-h" aria-live="polite"></div>',
    foot: '<button class="btn ghost" data-act="tutup">Batal</button><button class="btn primary" id="pj-ok" disabled>Simpan jadwal</button>',
    onMount: (s) => {
      const t = $('#pj-t', s), ok = $('#pj-ok', s), lihat = () => {
        R = uraiPelajaran(t.value); const beda = R.kelas && R.kelas.toLowerCase() !== k.nama.toLowerCase(), kosong = !t.value.trim() && lama.length; ok.disabled = !!(R.salah.length || beda || (!R.l.length && !kosong)); ok.textContent = kosong ? 'Kosongkan jadwal' : 'Simpan jadwal';
        $('#pj-h', s).innerHTML = (beda ? '<p class="tp-w"><b>Kelasnya berbeda:</b> jadwal ini untuk kelas ' + esc(R.kelas) + ', sedangkan Anda wali kelas ' + esc(k.nama) + '.</p>' : '') + (R.salah.length ? '<p class="tp-w"><b>Perlu diperbaiki dulu:</b> ' + esc(R.salah.slice(0, 5).join('; ')) + (R.salah.length > 5 ? '; dan ' + (R.salah.length - 5) + ' baris lain' : '') + '</p>' : '') + (R.bentrok.length ? '<p class="tp-w"><b>Jam bertabrakan:</b> ' + esc(R.bentrok.join(', ')) + '</p>' : '') +
          (R.l.length ? '<p class="note"><b>' + R.l.length + ' pelajaran:</b> ' + URUT_HARI.map((h) => [h, R.l.filter((x) => x.h === h).length]).filter((x) => x[1]).map((x) => Core.HARI_PANJANG[x[0]] + ' ' + x[1]).join(', ') + '.' + (lama.length && typeof awal === 'string' ? ' Jadwal kelas yang lama akan diganti.' : '') + '</p>' : '');
      };
      pasangTempel($('#pj-p', s), t); t.addEventListener('input', lihat); lihat();
      ok.addEventListener('click', async () => {
        const v = { l: R.l }; ok.disabled = true;
        try { await (v.l.length ? DB.taruh('meta', { k: WP.jadwal + q, v }) : DB.hapus('meta', [WP.jadwal + q])); } catch (e) { ok.disabled = false; gagalBarang(e); return; }
        if (v.l.length) S.wali.jadwal[q] = v; else delete S.wali.jadwal[q];
        Sheet.close().then(() => { waliBuka('jadwal'); toast(v.l.length ? 'Jadwal kelas tersimpan, ' + v.l.length + ' pelajaran' : 'Jadwal kelas dikosongkan'); });
      });
    }
  });
}
function pelajaranTautan(t) { if (!waliKid()) { toast('Pilih dulu kelas wali Anda, lalu buka lagi tautannya', 5000); return; } waliBuka('jadwal'); pelajaranUbah(t); }
Object.assign(AKSI, {
  pelUbah: () => pelajaranUbah(), pelHari: (d) => { W.pjH = +d.v; renderWali(); },
  pelKirim: () => { const k = kelasById(waliKid()); lembarKirim({ title: 'Kirim jadwal kelas', note: 'Periksa dulu. Teks masih bisa diubah sebelum dikirim.', teks: '*Jadwal pelajaran kelas ' + k.nama + '*\n' + Core.semNama(S.set) + '\n\n' + teksPel(pelKelas(k.id), true) + (S.set.nama ? '\n\nWali kelas: ' + S.set.nama : '') }); }
});
