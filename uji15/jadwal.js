'use strict';
/* Hudur 15.3: mengganti seluruh jadwal mengajar sekaligus dari teks.
   Satu baris satu sesi: "Sabtu 10.2 Fikih 08.35-09.55". Baris berisi nama hari saja berlaku untuk baris di bawahnya.
   Tautan .../#jadwal=<teks> membuka lembar yang sama dengan isian siap diperiksa; tidak ada yang tersimpan sebelum disetujui. */
const HARI_TEKS = { ahad: 0, minggu: 0, senin: 1, selasa: 2, rabu: 3, kamis: 4, jumat: 5, sabtu: 6 };
const jamRapi = (j, m) => (+j < 24 && +m < 60 ? String(+j).padStart(2, '0') + ':' + m : '');
function uraiJadwal(teks) {
  const out = []; let hari = null;
  teks.replace(/\r/g, '').split(/\n|;/).forEach((asli) => {
    let t = asli.trim().replace(/jum['’`]at/i, 'jumat'); if (!t) return;
    const h = /^\W*(ahad|minggu|senin|selasa|rabu|kamis|jumat|sabtu)(?![a-z])[\s,:-]*/i.exec(t); if (h) { hari = HARI_TEKS[h[1].toLowerCase()]; t = t.slice(h[0].length).trim(); if (!t) return; }
    const j = /(\d{1,2})[.:](\d{2})\s*(?:-|–|—|s\.?\/?d\.?|sampai)\s*(\d{1,2})[.:](\d{2})/i.exec(t), o = { asli: asli.trim(), h: hari, mulai: '', selesai: '', nama: '' };
    if (j) { o.mulai = jamRapi(j[1], j[2]); o.selesai = jamRapi(j[3], j[4]); t = (t.slice(0, j.index) + ' ' + t.slice(j.index + j[0].length)).trim(); }
    o.sisa = ' ' + t.replace(/\bkelas\b/i, ' ').replace(/[,()|\t]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase() + ' ';
    o.galat = hari == null ? 'hari belum disebut' : !j ? 'jam belum lengkap' : !o.mulai || !o.selesai || o.selesai <= o.mulai ? 'jam tidak sah' : '';
    out.push(o);
  });
  return out;
}
function rencanaJadwal(teks) {
  const ks = kelasUrut(), br = uraiJadwal(teks), per = new Map(), salah = [];
  br.forEach((o) => {
    if (o.galat) { salah.push(o.asli + ' (' + o.galat + ')'); return; }
    const nm = ks.filter((k) => o.sisa.includes(' ' + k.nama.toLowerCase().replace(/\s+/g, ' ') + ' ')), ml = nm.filter((k) => o.sisa.includes(' ' + k.mapel.toLowerCase().split(/\s+/)[0] + ' ')), lain = nm.length && o.sisa.replace(' ' + nm[0].nama.toLowerCase().replace(/\s+/g, ' ') + ' ', ' ').trim(), k = ml.length === 1 ? ml[0] : nm.length === 1 && !lain ? nm[0] : null;
    if (!k) { salah.push(o.asli + (nm.length ? (lain && !ml.length ? ' (mapel ini belum ada di kelas ' + nm[0].nama + ', yang ada: ' + nm.map((x) => x.mapel).join(', ') + ')' : ' (sebutkan mapelnya)') : ' (kelasnya belum ada di Hudur)')); return; }
    const l = per.get(k.id) || []; if (!l.some((x) => x.h === o.h && x.mulai === o.mulai)) l.push({ h: o.h, mulai: o.mulai, selesai: o.selesai }); per.set(k.id, l);
  });
  const semua = []; per.forEach((l, id) => l.forEach((x) => semua.push({ k: kelasById(id), x }))); semua.sort((a, b) => urutH(a.x.h) - urutH(b.x.h) || a.x.mulai.localeCompare(b.x.mulai));
  const bentrok = semua.filter((a, i) => i && semua[i - 1].x.h === a.x.h && semua[i - 1].x.selesai > a.x.mulai).map((a) => Core.HARI_PANJANG[a.x.h] + ' ' + Core.fmtJam(a.x.mulai) + ' kelas ' + a.k.nama);
  return { per, semua, salah, bentrok, kosong: ks.filter((k) => !per.has(k.id) && slotsOf(k).length) };
}
const teksSlot = (k) => slotsUrut(k).map((x) => Core.HARI_PANJANG[x.h] + (x.mulai ? ' ' + Core.fmtJam(x.mulai) + (x.selesai ? '-' + Core.fmtJam(x.selesai) : '') : '')).join(', ') || 'belum ada';
const teksJadwal = () => { const l = []; kelasUrut().forEach((k) => slotsOf(k).forEach((x) => l.push({ k, x }))); return l.sort((a, b) => urutH(a.x.h) - urutH(b.x.h) || (a.x.mulai || '').localeCompare(b.x.mulai || '')).map((o) => Core.HARI_PANJANG[o.x.h] + ' ' + o.k.nama + ' ' + o.k.mapel + (o.x.mulai ? ' ' + Core.fmtJam(o.x.mulai) + (o.x.selesai ? '-' + Core.fmtJam(o.x.selesai) : '') : '')).join('\n'); };
async function tulisJadwal(l) { /* l: [[kelas, slot[]]] */
  const baru = l.map(([k, j]) => Object.assign({}, k, { jadwal: j, hari: [...new Set(j.map((x) => x.h))], jam: j.map((x) => x.mulai).filter(Boolean).sort()[0] || '' }));
  await DB.taruh('kelas', baru); baru.forEach((b) => Object.assign(kelasById(b.id), b));
}
/* tombol Tempel: seluruh isian diganti isi papan klip, tanpa perlu menghapus jadwal lama lebih dulu */
const tombolTempel = (id) => '<button type="button" class="btn ghost block jg-p" id="' + id + '">' + ico('note') + 'Tempel jadwal yang sudah disalin</button>';
function pasangTempel(b, t) {
  b.addEventListener('click', async () => {
    let x = ''; try { x = (await navigator.clipboard.readText()).trim(); } catch (e) { t.focus(); t.select(); toast('Isian sudah terpilih. Tekan lama di kolomnya, lalu pilih Tempel', 5000); return; }
    if (!x) { toast('Belum ada teks yang disalin'); return; }
    t.value = x.slice(0, 6000); t.dispatchEvent(new Event('input', { bubbles: true })); t.scrollTop = 0;
  });
}
function jadwalGanti(awal) {
  let R = null;
  Sheet.show({
    title: 'Ganti jadwal mengajar',
    body: tombolTempel('jg-p') + '<div class="field"><label for="jg-t">Jadwal baru, satu baris satu sesi</label><textarea id="jg-t" rows="7" spellcheck="false" placeholder="Sabtu 10.2 Fikih 08.35-09.55">' + esc(typeof awal === 'string' ? awal : teksJadwal()) + '</textarea></div><div id="jg-h" aria-live="polite"></div>',
    foot: '<button class="btn ghost" data-act="tutup">Batal</button><button class="btn primary" id="jg-ok" disabled>Ganti jadwal</button>',
    onMount: (s) => {
      const t = $('#jg-t', s), ok = $('#jg-ok', s);
      const lihat = () => {
        R = rencanaJadwal(t.value); const ubah = R.semua.length && (R.kosong.length || [...R.per].some(([id, l]) => teksSlot(kelasById(id)) !== teksSlot({ jadwal: l }))); ok.disabled = !ubah || R.salah.length > 0; let hr = null;
        $('#jg-h', s).innerHTML = (R.salah.length ? '<p class="tp-w"><b>Perlu diperbaiki dulu:</b> ' + esc(R.salah.join('; ')) + '</p>' : '') + (R.bentrok.length ? '<p class="tp-w"><b>Jam bertabrakan:</b> ' + esc(R.bentrok.join(', ')) + '</p>' : '') +
          (R.semua.length ? '<div class="lbl">' + R.semua.length + ' sesi per pekan</div><div class="jg-l">' + R.semua.map((o) => { const b = o.x.h !== hr; hr = o.x.h; return '<div' + (b ? ' class="b"' : '') + '><span>' + (b ? Core.HARI_PANJANG[o.x.h] : '') + '</span><span>' + Core.fmtJam(o.x.mulai) + '-' + Core.fmtJam(o.x.selesai) + '</span><b>' + esc(o.k.nama + ' ' + o.k.mapel) + '</b></div>'; }).join('') + '</div>' : '') +
          (R.kosong.length ? '<p class="tp-w"><b>Jadwalnya dikosongkan</b> karena tidak tercantum: ' + esc(R.kosong.map((k) => k.nama + ' ' + k.mapel + ' (' + teksSlot(k) + ')').join(', ')) + '. Siswa dan absennya tetap ada.</p>' : '') + (R.semua.length && !ubah && !R.salah.length ? '<p class="note">Ini jadwal yang sekarang terpasang. Tempel atau ubah isinya untuk menggantinya.</p>' : '');
      };
      pasangTempel($('#jg-p', s), t); t.addEventListener('input', lihat); lihat();
      ok.addEventListener('click', async () => {
        const l = [...R.per].map(([id, j]) => [kelasById(id), j]).concat(R.kosong.map((k) => [k, []])), lama = l.map(([k]) => [k, slotsOf(k).map((x) => Object.assign({}, x))]);
        ok.disabled = true; try { await tulisJadwal(l); } catch (e) { ok.disabled = false; gagalBarang(e); return; }
        U.jadwalLama = lama; Sheet.close().then(() => { U.jv = 'pekan'; U.jw = 0; go('jadwal'); toast('Jadwal diganti, ' + R.semua.length + ' sesi per pekan'); });
      });
    }
  });
}
async function jadwalUrung() { const l = U.jadwalLama; if (!l) return; try { await tulisJadwal(l); } catch (e) { gagalBarang(e); return; } U.jadwalLama = null; refresh(); toast('Jadwal sebelumnya dikembalikan'); }
const alatJadwal = () => '<div class="jg-a">' + (U.jadwalLama ? '<button class="btn ghost block" data-act="jadwalUrung">Kembalikan jadwal sebelumnya</button>' : '') + '<button class="btn ghost block" data-act="jadwalGanti">' + ico('cal') + 'Ganti seluruh jadwal</button></div>';
Object.assign(AKSI, { jadwalGanti: () => jadwalGanti(), jadwalUrung });
/* tautan berisi jadwal: tunggu aplikasi siap dan kunci PIN terbuka */
function jadwalTautan() {
  const m = /^#(jadwal|pelajaran)=(.+)$/.exec(location.hash); if (!m) return; let t = ''; try { t = decodeURIComponent(m[2]).slice(0, 6000); } catch (e) { /* tautan rusak */ }
  try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { /* abaikan */ }
  if (!t) return; let n = 0; const w = setInterval(() => { if (++n > 1200) { clearInterval(w); return; } if (!window.__hudurSiap || terkunci() || Sheet.open) return; clearInterval(w); if (kelasUrut().length) { if (m[1] === 'pelajaran') pelajaranTautan(t); else { go('jadwal'); jadwalGanti(t); } } else toast('Isi daftar kelas dulu, lalu buka lagi tautan jadwalnya', 5000); }, 250);
}
jadwalTautan(); window.addEventListener('hashchange', jadwalTautan);
