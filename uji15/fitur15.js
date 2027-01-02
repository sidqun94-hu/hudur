'use strict';
// Kontrol bersama untuk absensi pelajaran dan wali kelas.
function duaStatus(m,s,wali){
  const a=wali?'waliSt':'st', off=s && s!=='H';
  return '<div class="wr-st dua '+(wali?'':'as-st')+'" role="group" aria-label="'+esc(m.nama)+'">'+
    '<button data-act="'+a+'" data-m="'+esc(m.id)+'" data-s="H" aria-pressed="'+(s==='H')+'" class="'+(s==='H'?'on st-H':'')+'">Hadir</button>'+
    '<button data-act="alasanAbsen" data-m="'+esc(m.id)+'" data-w="'+Number(wali)+'" aria-haspopup="dialog" class="'+(off?'on st-'+s:'')+'">'+(off?Core.STATUS_NAMA[s]:'Tidak hadir')+' ▾</button></div>';
}
function alasanAbsen(d){
  const m=siswaById(d.m), wali=d.w==='1';
  Sheet.show({title:m.nama,body:'<p class="note">Pilih alasan tidak hadir</p>'+['I','S','A'].map(q=>'<button class="v-choice st-'+q+'" data-pilih="'+q+'">'+Core.STATUS_NAMA[q]+'</button>').join(''),
    foot:'<button class="btn ghost" data-act="tutup">Batal</button>',onMount:s=>{
      $$('[data-pilih]',s).forEach(b=>b.onclick=()=>{
        if(wali) waliSt(d.m,b.dataset.pilih); else setStatus(d.m,b.dataset.pilih);
        Sheet.close();
      });
    }});
}
function ringkasSimpan(c){
  return '<span class="v-count"><b>'+c.H+' hadir</b><small>'+(c.S+c.I+c.A)+' tidak hadir</small></span>';
}
function urutAbsen(A,rows){
  const v=A.urut, st=$('#abs-status').value;
  const ids=A.siswa.map((m,i)=>i);
  if(v) ids.sort((i,j)=>{
    const a=A.siswa[i],b=A.siswa[j],x=A.rec[a.id],y=A.rec[b.id];
    if(v==='absen')return Number(x.status==='H')-Number(y.status==='H');
    if(v==='nilai')return (y.aktif||0)-(x.aktif||0);
    return cmpNat(a.nama,b.nama)*(v==='za'?-1:1);
  });
  ids.forEach((i,j)=>rows[i].style.order=j);
  const count=[v,st,A.nilaiFilter].filter(Boolean).length;
  $('#v-filter').textContent=count?'Filter · '+count:'Filter & urut';
  $('#v-filter').classList.toggle('on',!!count);
  const c=$('#abs-save .v-count'); if(c)c.outerHTML=ringkasSimpan(absCounts());
}
function panelFilter(){
  const A=U.absen;
  const group=(key,label,data,value)=>'<fieldset class="v-group"><legend>'+label+'</legend>'+Object.entries(data).map(([v,t])=>'<label><input type="radio" name="'+key+'" value="'+v+'" '+((value||'')===v?'checked':'')+'><span>'+t+'</span></label>').join('')+'</fieldset>';
  Sheet.show({title:'Filter & urutkan',body:group('vs','Kehadiran',{'':'Semua',absen:'Tidak hadir',...Core.STATUS_NAMA},$('#abs-status').value)+
    group('vn','Keaktifan',{'':'Semua',0:'Belum dinilai',1:'1 titik',2:'2 titik',3:'3 titik'},A.nilaiFilter)+
    group('vu','Urutan',{'':'No. absen',az:'A–Z',za:'Z–A',absen:'Tidak hadir dulu',nilai:'Paling aktif'},A.urut),
    foot:'<button class="btn ghost" id="vr">Atur ulang</button><button class="btn primary" id="va">Terapkan</button>',
    onMount:s=>{
      $('#vr',s).onclick=()=>{$('#abs-reset').click();Sheet.close();};
      $('#va',s).onclick=()=>{
        const get=k=>$('[name="'+k+'"]:checked',s).value;
        A.nilaiFilter=get('vn'); A.urut=get('vu'); $('#abs-status').value=get('vs');
        filterAbsen();Sheet.close();
      };
    }});
}
function cariWali(){
  return '<div class="v-tools"><input type="search" id="vw-q" placeholder="Nama, NIS, nomor" aria-label="Cari siswa">'+
    (W.tab==='harian'?'<button class="pick on" data-act="buku">Buku kelas</button>':'<button class="pick" id="vw-hp" aria-pressed="false">Tanpa kontak</button>')+
    '</div><p id="vw-n" role="status"></p>';
}
function filterWali(){
  const input=$('#vw-q'); if(!input)return;
  const q=input.value.trim().toLowerCase(), hp=$('#vw-hp')?.classList.contains('on'),ids=new Set();
  $$('#wali .wr-r, #wali button.row[data-act="waliProfil"]').forEach(r=>{
    const m=siswaById(r.dataset.m); if(!m)return;
    r.hidden=!!(hp&&m.hp)||!(String(m.no)===q||[m.nama,m.nis].some(x=>String(x||'').toLowerCase().includes(q)));
    if(!r.hidden) ids.add(m.id);
  });
  $('#vw-n').textContent=q||hp?ids.size+' siswa cocok':'';
}
document.addEventListener('input',e=>{if(e.target.id==='vw-q')filterWali();});
document.addEventListener('click',e=>{if(e.target.id==='vw-hp'){e.target.setAttribute('aria-pressed',e.target.classList.toggle('on'));filterWali();}});
function agendaDepan(){
  const t=WIB().ymd, list=liburan().filter(a=>a.sampai>=t).sort((a,b)=>a.dari.localeCompare(b.dari));
  if(!list.length)return '';
  const a=list[0],days=Math.round((Core.parseYmd(a.dari)-Core.parseYmd(t))/86400000);
  return '<button class="v-card" data-act="kalender"><small>Kaldik · '+(days<0?'Sedang berlangsung':days===0?'Hari ini':days===1?'Besok':days+' hari lagi')+(list.length>1?' · +'+(list.length-1)+' lainnya':'')+'</small><b>'+esc(a.nama)+'</b>'+esc(rentangTeks(a))+' ›</button>';
}
function bulanKaldik(ym){
  const start=Core.parseYmd(ym+'-01'), next=delta=>Core.ymd(new Date(start.getFullYear(),start.getMonth()+delta,1)).slice(0,7);
  let h='<section id="v-month" data-ym="'+ym+'"><div class="v-tools"><button class="pick" data-act="bulanV" data-v="'+next(-1)+'" aria-label="Bulan lalu">‹</button><b>'+namaBulan(ym)+'</b><button class="pick" data-act="bulanV" data-v="'+next(1)+'" aria-label="Bulan depan">›</button></div><div class="v-days">'+Core.HARI.map(x=>'<small>'+x+'</small>').join('')+'<i></i>'.repeat(start.getDay());
  for(let d=start;Core.ymd(d).startsWith(ym);d=Core.addDays(d,1)){
    const t=Core.ymd(d),event=liburan().some(a=>a.dari<=t&&a.sampai>=t);
    h+='<button data-act="tanggalV" data-v="'+t+'" class="'+(liburInfo(t)?'off ':'')+(event?'event ':'')+(t===today()?'now':'')+'">'+d.getDate()+'</button>';
  }
  return h+'</div><p id="v-day" class="note">Merah untuk libur. Ketuk tanggal untuk melihat atau menambah agenda.</p></section>';
}
function tambahanJadwal(per,tgl){
  const all=URUT_HARI.flatMap(h=>liburInfo(tgl(h))?[]:per[h].map(o=>({...o,t:tgl(h)})));
  const done=all.filter(o=>sesiOn(o.k.id,o.t)?.saved).length;
  const pending=all.filter(o=>o.t<=today()&&!sesiOn(o.k.id,o.t)?.saved);
  const jb=jadwalBerikut();
  return (jb?'<button class="v-card" data-act="mulaiTgl" data-k="'+jb.k.id+'" data-t="'+jb.tgl+'"><small>'+esc(jb.kicker||'Jadwal berikutnya')+'</small><b>'+esc(jb.k.nama+' · '+jb.k.mapel)+'</b>'+Core.fmtPendek(jb.tgl)+' · '+esc(jb.x.mulai||'Jam belum diisi')+' ›</button>':'')+
    '<div class="v-card"><b>Absensi pekan terpilih</b>'+done+' dari '+all.length+' sesi tersimpan<progress max="'+(all.length||1)+'" value="'+done+'"></progress>'+
    pending.map(o=>'<button class="v-line" data-act="mulaiTgl" data-k="'+o.k.id+'" data-t="'+o.t+'">'+Core.fmtPendek(o.t)+' · '+esc(o.k.nama+' '+o.k.mapel)+' · Belum disimpan ›</button>').join('')+'</div>'+agendaDepan();
}
Object.assign(AKSI,{alasanAbsen,panelFilter,bulanV:d=>$('#v-month').outerHTML=bulanKaldik(d.v),
  tanggalV:d=>{
    $('#kal-a').value=$('#kal-b').value=d.v;
    $('#v-day').textContent=Core.fmtPanjang(d.v)+' · '+(liburan().filter(a=>a.dari<=d.v&&a.sampai>=d.v).map(a=>a.nama).join(', ')||liburInfo(d.v)||'Tidak ada kegiatan');
  }});

function hariRentang(a,b){
  const days=[];
  if(!a||!b||a>b||b>today())return days;
  for(let d=Core.parseYmd(a);Core.ymd(d)<=b;d=Core.addDays(d,1)){
    if(days.length>=366)return [];
    days.push(Core.ymd(d));
  }
  return days;
}
const mundur=(t,n)=>Core.ymd(Core.addDays(Core.parseYmd(t),-n));
function buku(){
  const kid=waliKid(),ms=siswaKelas(kid,true),sem=Core.semKey(S.set);
  if(!ms.length)return toast('Tambahkan siswa aktif dahulu');
  const end=W.tgl>today()?today():W.tgl;
  Sheet.show({title:'Salin buku kelas · '+kelasById(kid).nama,
    body:'<div class="field"><label for="v-end">7 hari hingga tanggal ini · '+esc(namaSem(sem))+'</label><input type="date" id="v-end" max="'+today()+'" value="'+end+'"></div>'+
    '<p class="note">Tandai I, S atau A. Centang tanggal setelah memeriksa buku. Siswa lainnya dianggap hadir hanya untuk tanggal yang dicentang. Libur dan tanggal yang sudah berisi data dikunci.</p>'+
    '<input class="v-text" type="search" id="v-find" placeholder="Cari nama atau NIS"><div class="v-grid" id="v-book"></div><p class="note" id="v-info" role="status"></p>',
    foot:'<button class="btn ghost" data-act="tutup">Batal</button><button class="btn primary" id="v-save">Simpan</button>',
    onMount:s=>{
      const area=$('#v-book',s),until=$('#v-end',s),find=$('#v-find',s),save=$('#v-save',s);
      let days=[],dirty=false,last=end;
      const update=()=>{
        const n=$$('input:checked',area).length;
        $('#v-info',s).textContent=n+' tanggal dikonfirmasi · '+ms.length+' siswa per tanggal';
        save.disabled=!n;
      };
      const draw=()=>{
        if(!until.value||until.value>today()||(dirty&&!confirm('Buang isian yang belum disimpan?'))){until.value=last;return;}
        last=until.value;dirty=false;find.value='';
        days=hariRentang(mundur(last,6),last);
        const locks=days.map(t=>{const d=hariDoc(kid,t);return d?(d.saved?'Ada':'Draf'):liburInfo(t)?'Libur':'';});
        area.innerHTML='<table><thead><tr><th>Siswa</th>'+days.map((t,i)=>'<th>'+t.slice(8)+'/'+t.slice(5,7)+'<br>'+(locks[i]||'<input type="checkbox" aria-label="Periksa '+t+'" value="'+i+'">')+'</th>').join('')+
        '</tr></thead><tbody>'+ms.map((m,j)=>'<tr><td>'+esc(m.nama)+'</td>'+days.map((t,i)=>'<td>'+(locks[i]?esc(hariDoc(kid,t)?.st[m.id]||'—'):'<select aria-label="'+esc(m.nama+' '+t)+'" data-day="'+i+'" data-index="'+j+'">'+['H','I','S','A'].map(x=>'<option value="'+x+'"'+(x===stPulang(m.id,t)?' selected':'')+'>'+x+'</option>').join('')+'</select>')+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
        update();
      };
      draw();until.onchange=draw;
      find.oninput=()=>$$('tbody tr',area).forEach((r,i)=>r.hidden=!(ms[i].nama+' '+(ms[i].nis||'')).toLowerCase().includes(find.value.toLowerCase()));
      area.onchange=e=>{
        dirty=true;
        if(e.target.tagName==='SELECT'){
          $('input[value="'+e.target.dataset.day+'"]',area).checked=false;
          e.target.style.fontWeight=e.target.value==='H'?'400':'800';
        }
        update();
      };
      save.onclick=async()=>{
        if(DB.memori)return toast('Penyimpanan tidak tersedia. Buku belum disimpan.');
        const picked=$$('input:checked',area).map(x=>+x.value);
        if(!picked.length||picked.some(i=>hariDoc(kid,days[i])||liburInfo(days[i])))return toast('Periksa kembali tanggal');
        const list=picked.map(i=>{
          const tgl=days[i],st={};
          $$('select[data-day="'+i+'"]',area).forEach(sel=>st[ms[+sel.dataset.index].id]=sel.value);
          return {k:WP.hari+kid+'|'+tgl,v:{kid,tgl,sem,st,ket:{},saved:true,updatedAt:new Date().toISOString()}};
        });
        if(!confirm('Simpan seluruh kelas untuk '+list.map(x=>x.v.tgl).join(', ')+'? Tanggal lain tidak disimpan.'))return;
        save.disabled=true;
        try{await DB.tambahHari(list);}catch(e){save.disabled=false;return toast('Gagal menyimpan. Cek apakah tanggal sudah diisi di tab lain.');}
        list.forEach(x=>S.wali.hari[kid+'|'+x.v.tgl]=x.v);
        W.tgl=list.at(-1).v.tgl; if(s.contains(save))Sheet.close();if(W.on)renderWali();toast(list.length+' hari tersimpan');
      };
    }});
}
function laporanBK(kid,a,b,limit,min){
  const sem=semWali(),days=hariRentang(a,b).filter(t=>!liburInfo(t));
  const docs=days.map(t=>hariDoc(kid,t)).filter(d=>d?.saved&&d.sem===sem);
  const rows=siswaKelas(kid,false).filter(m=>m.aktif!==false||docs.some(d=>d.st[m.id])).map(m=>{
    const c=hitungHarian(m.id,docs),notes=[];
    if(c.A>=limit)notes.push('Klarifikasi alpa');
    if(c.n&&c.hadir<min)notes.push('Tinjau kehadiran');
    if(c.n<docs.length)notes.push('Data belum lengkap');
    const detail=docs.filter(d=>d.st[m.id]&&d.st[m.id]!=='H').map(d=>d.tgl+' '+d.st[m.id]).join(', ');
    return {m,c,detail,notes};
  });
  return {days,docs,rows};
}
function tabelV(head,rows){
  return '<table class="lp-t"><thead><tr>'+head.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
async function excelV(title,sub,head,rows,widths){
  try{
    await muatXlsx();
    const wb=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet([[title],[sub],head,...rows]);
    const n=head.length-1;
    ws['!cols']=widths.map(wch=>({wch}));
    ws['!merges']=[0,1].map(r=>({s:{r,c:0},e:{r,c:n}}));
    ws['!views']=[{state:'frozen',xSplit:1,ySplit:3}];
    ws['!autofilter']={ref:XLSX.utils.encode_range({s:{r:2,c:0},e:{r:2+rows.length,c:n}})};
    ws['!rows']=[{hpt:28},{hpt:32},{hpt:24}];
    for(const r of [0,1,2]) gayaRentang(ws,r,0,r,n,{font:{bold:true,sz:r===0?15:11,color:{rgb:r===1?TEAL_D:'FFFFFF'}},fill:{fgColor:{rgb:r===1?MINT:TEAL}},alignment:{vertical:'center',wrapText:true}});
    rows.forEach((row,i)=>{
      ws['!rows'].push({hpt:Math.max(25,16*Math.max(...row.map((x,j)=>Math.ceil(String(x).length/(widths[j]*.8)))))});
      gayaRentang(ws,i+3,0,i+3,n,{alignment:{vertical:'center',wrapText:true},fill:{fgColor:{rgb:i%2?'EEF7F5':'FFFFFF'}}});
    });
    XLSX.utils.book_append_sheet(wb,ws,'Laporan');
    await keluarkan(xlsxBlob(wb),bersih(title)+'.xlsx');
  }catch(e){console.error(e);toast('Ekspor Excel gagal. Periksa ruang penyimpanan.');}
}
function bk(){
  const kid=waliKid(),k=kelasById(kid),base=dataWali(kid).docs;
  const b=base.at(-1)?.tgl||today(),a=base[0]?.tgl||b;
  Sheet.show({title:'Kesiswaan & BK',body:'<p class="note">'+esc(k.nama+' · '+namaSem(semWali()))+' · Maksimal 366 hari. Libur sesuai Kaldik saat ini. Hanya absensi harian yang disimpan.</p>'+
    '<div class="two"><div class="field"><label>Dari<input id="bk-a" type="date" value="'+a+'"></label></div><div class="field"><label>Sampai<input id="bk-b" type="date" value="'+b+'" max="'+today()+'"></label></div></div>'+
    '<div class="two"><div class="field"><label>Alpa minimal<input id="bk-limit" type="number" min="1" value="'+Number(batasWali().alpa)+'"></label></div><div class="field"><label>Hadir di bawah (%)<input id="bk-min" type="number" min="0" max="100" value="'+Number(batasWali().hadir)+'"></label></div></div>'+
    '<label><input type="checkbox" id="bk-only" checked> Hanya yang perlu ditinjau</label><div id="bk-preview"></div>',
    foot:'<button class="btn ghost" id="bk-x">Excel</button><button class="btn primary" id="bk-p">Cetak / PDF</button>',
    onMount:s=>{
      const x=$('#bk-x',s),p=$('#bk-p',s),out=$('#bk-preview',s);
      const show=()=>{
        const from=val('bk-a'),to=val('bk-b'),lim=+val('bk-limit'),min=+val('bk-min');
        x.disabled=p.disabled=true;
        if(!hariRentang(from,to).length||!Number.isInteger(lim)||lim<1||!val('bk-min')||min<0||min>100){out.textContent='Periksa periode dan ambang.';return;}
        const d=laporanBK(kid,from,to,lim,min),rows=d.rows.filter(o=>!$('#bk-only',s).checked||o.notes.length);
        const sub=from+' – '+to+' · '+d.docs.length+'/'+d.days.length+' hari efektif tercatat · Alpa ≥ '+lim+' atau hadir < '+min+'%';
        out.innerHTML='<p class="note">'+sub+'</p>'+(!d.docs.length?'Belum ada hari terkonfirmasi.':!rows.length?'Tidak ada siswa sesuai filter.':rows.map(o=>'<div class="v-line"><b>'+esc(o.m.nama)+'</b> · '+o.c.A+' alpa · '+(o.c.n?r1x(o.c.hadir)+'%':'—')+'<br>'+o.notes.join(' · ')+'</div>').join(''));
        if(!rows.length||!d.docs.length)return;
        x.disabled=p.disabled=false;
        const title='Tinjauan kehadiran kelas '+k.nama,head=['Nama','H','I','S','A','Hadir %','Tanggal I/S/A','Tinjauan'];
        const values=rows.map(o=>[o.m.nama,o.c.H,o.c.I,o.c.S,o.c.A,r1x(o.c.hadir),o.detail,o.notes.join(', ')]);
        x.onclick=()=>excelV(title,sub,head,values,[30,6,6,6,6,10,42,28]);
        p.onclick=()=>jalankanCetak('<section class="lp padat">'+kopLp('Kesiswaan dan BK · Internal')+'<h1 class="lp-h">'+esc(title)+'</h1>'+metaLp([['Semester',namaSem(semWali())],['Periode',sub],['Cakupan',$('#bk-only').checked?'Siswa untuk ditinjau':'Semua siswa']])+tabelV(head,values)+'<p>Persentase berdasarkan hari dengan status siswa tercatat. Tinjau data sebelum menentukan tindak lanjut.</p>'+ttdLp('Kesiswaan / BK',k)+'</section>',title);
      };
      $('.sheet-b',s).oninput=show;show();
    }});
}
Object.assign(AKSI,{buku,bk});

function bacaStudio(raw){
  const seen=new Set();
  return raw.trim().split(/\r?\n/).filter(x=>x.trim()).map((line,i)=>{
    const [indikator,tanya,kunci,...opsi]=line.split('|').map(v=>v.trim());
    const no='Baris '+(i+1)+': ';
    if(!indikator||!tanya||!kunci)throw Error(no+'lengkapi indikator, soal dan kunci.');
    const key=tanya.toLowerCase().replace(/\s+/g,' ');
    if(seen.has(key))throw Error(no+'soal sama dengan baris sebelumnya.');
    seen.add(key);
    if(opsi.length&&(![4,5].includes(opsi.length)||opsi.some(x=>!x)||new Set(opsi.map(x=>x.toLowerCase())).size!==opsi.length||kunci.length!==1||!HRF.slice(0,opsi.length).includes(kunci.toUpperCase())))throw Error(no+'periksa kunci dan 4 atau 5 pilihan berbeda.');
    let sisa=indikator,hots=null,materi='';
    for(let m;(m=/^\[\s*materi\s*:\s*([^\]]+)\]\s*:?\s*/i.exec(sisa)||(!hots&&/^\[?\(?hots\b[^\])]*[\])]?\s*:?\s*/i.exec(sisa)));){if(m[1])materi=m[1].trim();else hots=m;sisa=sisa.slice(m[0].length);}
    return {indikator:sisa||indikator,materi,tanya,kunci:opsi.length?kunci.toUpperCase():kunci,opsi,hots:!!hots,bahasa:bahasaSoal(tanya)};
  });
}
async function wordV(title,paragraphs,k={}){
  const cm=(v,d)=>{const n=parseFloat(String(v||'').replace(',','.'));return Math.round((n>0&&n<8?n:d)*567);},UK={F4:[12247,18709],FOLIO:[12247,18709],A4:[11906,16838],LEGAL:[12240,20160],LETTER:[12240,15840]},[pw,ph]=UK[k.kertas]||UK.A4,sisi=cm(k.lain,2),hp=Math.round((+k.ukuran>=8&&+k.ukuran<=20?+k.ukuran:12)*2),sp=parseFloat(String(k.spasi||'').replace(',','.')),fn=esc(k.font||'Times New Roman');
  await muatXlsx();
  const c=XLSX.CFB,z=c.utils.cfb_new();
  const put=(name,xml)=>c.utils.cfb_add(z,name,new TextEncoder().encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+xml));
  put('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  put('_rels/.rels','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  put('word/document.xml','<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+paragraphs.map(([v,center,keep])=>'<w:p><w:pPr>'+(keep?'<w:keepNext/>':'')+'<w:spacing w:after="80"'+(sp>=1&&sp<=3?' w:line="'+Math.round(sp*240)+'" w:lineRule="auto"':'')+'/>'+(center?'<w:jc w:val="center"/>':'')+'</w:pPr><w:r><w:rPr><w:rFonts w:ascii="'+fn+'" w:hAnsi="'+fn+'" w:cs="'+fn+'"/>'+(center?'<w:b/>':'')+'<w:sz w:val="'+hp+'"/><w:szCs w:val="'+hp+'"/></w:rPr><w:t xml:space="preserve">'+esc(v)+'</w:t></w:r></w:p>').join('')+'<w:sectPr><w:pgSz w:w="'+pw+'" w:h="'+ph+'"/><w:pgMar w:top="'+sisi+'" w:bottom="'+sisi+'" w:left="'+cm(k.kiri,2.5)+'" w:right="'+sisi+'"/></w:sectPr></w:body></w:document>');
  await keluarkan(new Blob([c.write(z,{type:'array',fileType:'zip'})],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}),bersih(title)+'.docx');
}
function studio(pilih){
  const k=kelasById(U.rekap.kelasId),key=k.id+'|'+Core.semKey(S.set);
  const saved=S.set.studio?.[key]||{};
  const jenis=jenisDraf(saved,k),jd=jenisDaftar(),utama=jd.slice(0,2);
  Sheet.show({title:'Studio soal · '+k.nama,body:
    '<div class="mt-p js-p">'+jd.map(j=>'<button type="button" class="pick'+(j===jenis?' on':'')+'" aria-pressed="'+(j===jenis)+'" data-js="'+esc(j)+'"'+(utama.includes(j)||!utama.includes(jenis)?'':' hidden')+'>'+esc(j)+'</button>').join('')+(utama.includes(jenis)?'<button type="button" class="pick" id="js-l" aria-label="Jenis ujian lainnya">Lainnya</button>':'')+'</div>'+
    '<div class="field" id="vs-tw"'+(jenis==='Tulis sendiri'?'':' hidden')+'><label for="vs-title">Judul naskah</label><textarea rows="1" id="vs-title">'+esc(saved.title||judulAuto(jenis,k))+'</textarea></div>'+
    '<div class="ak-g">'+akHtml('jml','absen','Jumlah soal','jm-n',jmlHtml())+akHtml('mt','school','Materi','mt-n',mtHtml(k,saved))+
    akHtml('gaya','edit','Gaya soal','gy-n',gayaHtml(saved,k)+'<div class="field"><label for="vs-rule">Catatan sendiri (boleh kosong)</label><textarea rows="2" id="vs-rule">'+esc(saved.rule||'')+'</textarea></div>')+
    akHtml('ai','chat','AI','ai-n',aiHtml(saved))+'</div>'+
    '<div class="two ai-t"><button type="button" class="btn primary" id="vs-prompt">Salin instruksi</button><a class="btn ghost" id="ai-b" target="_blank" rel="noopener noreferrer"></a></div><p class="note st-c">Tempel di AI, salin jawabannya, lalu kembali ke sini.</p>'+
    tempelHtml()+'<div class="ak-g">'+akHtml('soal','note','Tulis atau ubah soal','so-r',soalHtml(saved))+'</div>'+
    '<p id="vs-info" role="status"></p><div id="vs-out"></div>',
    foot:'<button class="btn ghost" id="vs-save">Simpan draf</button><button class="btn primary" id="vs-check">Periksa</button>',
    onMount:s=>{
      const info=$('#vs-info',s),out=$('#vs-out',s);
      const read=()=>({title:val('vs-title'),rule:val('vs-rule'),raw:val('vs-items'),kt:val('vs-kt'),jml:jmlBaca(s),mtAuto,ktAuto:!ktTangan,jenis:($('[data-js].on',s)||{dataset:{}}).dataset.js||'',sumber:$('.so-s',s).textContent,...mtBaca(s),...gayaBaca(s),...aiBaca(s)}),kt=()=>ktPakai(s);let mtAuto=!mtSemua(saved).length||!!saved.mtAuto;const jk=()=>($('[data-js].on',s)||{dataset:{js:jenis}}).dataset.js;
      let ktTangan=typeof pilih==='string'||!!saved.jml&&!saved.ktAuto;
      const isiMateri=()=>{const x=mtSaran(k,jk());mtSetel(s,x,x.asal);};
      const simpan=async()=>{const d=read(),studio={...S.set.studio,[key]:d},mtIngat={...S.set.mtIngat};if(!mtAuto&&/^AS(TS|AS|AT)$/.test(d.jenis)){if(mtSemua(d).length)mtIngat[mtKunci(k,d.jenis)]={materi:d.materi,lain:d.lain};else delete mtIngat[mtKunci(k,d.jenis)];}const aiSoal={ai:d.ai,akun:d.akun,daftar:akunDaftar().concat(d.akun?[d.akun]:[]).filter((x,i,a)=>!AI_AKUN.includes(x)&&a.indexOf(x)===i).slice(-8)};await DB.taruh('meta',{k:'settings',v:{...S.set,studio,aiSoal,mtIngat}});S.set.studio=studio;S.set.aiSoal=aiSoal;S.set.mtIngat=mtIngat;};
      $('#vs-ku',s).onclick=async()=>{try{await simpan();}catch(e){galat(e);return;}await Sheet.close();ketentuan(id=>studio(id));};
      const berubah=()=>{out.innerHTML='';info.textContent='Draf berubah, belum disimpan';};akPasang(s);
      const setelJml=jmlPasang(s,k,jk,()=>{ktTangan=true;berubah();});
      if(typeof pilih==='string')setelJml(pilih);else if(ktTangan)setelJml(ktById(saved.kt)?saved.kt:'',saved.jml);else setelJml(ktById(saved.kt)&&!saved.jml?saved.kt:ktSaran(jenis,k));
      mtPasang(s,()=>{mtAuto=false;berubah();});if(mtAuto)isiMateri();else mtSetel(s,saved,'');aiPasang(s);
      {const l=$('#js-l',s);if(l)l.onclick=()=>{$$('[data-js]',s).forEach(b=>{b.hidden=false;});l.remove();};}
      pilSatu(s,'data-js',j=>{const w=$('#vs-tw',s);w.hidden=j!=='Tulis sendiri';if(w.hidden)$('#vs-title',s).value=judulAuto(j,k);else $('#vs-title',s).focus();if(!ktTangan)setelJml(ktSaran(j,k));else setelJml(val('vs-kt'),jmlBaca(s));if(mtAuto)isiMateri();berubah();});
      /* hasil tempel, soal baru, dan instruksi langsung disimpan supaya tidak hilang saat berpindah ke aplikasi AI */
      const simpanDiam=()=>DB.memori?Promise.resolve():simpan().then(()=>{if(/belum disimpan/.test(info.textContent))info.textContent='Draf tersimpan';}).catch(galat);
      soalPasang(s,berubah,cek=>{simpanDiam();if(cek)$('#vs-check',s).click();});
      const gl=()=>{gayaLukis(s);berubah();};pilSatu(s,'data-gt',gl);$('#vs-rule',s).addEventListener('input',()=>gayaLukis(s));gayaLukis(s);$$('[data-gx]',s).forEach(b=>b.addEventListener('click',()=>{pilSet(b,!b.classList.contains('on'));gl();}));
      if(typeof pilih==='string')simpanDiam();
      $('.sheet-b',s).oninput=berubah;
      $('#vs-save',s).onclick=async()=>{
        if(DB.memori)return toast('Penyimpanan tidak tersedia');
        try {await simpan();toast('Draf disimpan');}catch(e){galat(e);}
      };
      $('#vs-prompt',s).onclick=async()=>{
        simpanDiam();
        const d=read(),prompt='Susun '+d.title+' sesuai ketentuan berikut. Jika ada ketentuan kurang jelas, tanyakan dulu.'+(d.rule?' '+d.rule:'')+(ktRingkas(kt())?ktInstruksi(kt()):'')+gayaTeks(d,k)+mutuInstruksi(d)+
          '\nKeluarkan teks polos tanpa nomor, satu soal per baris. Dahulukan PG. Format PG: indikator | soal | huruf kunci | opsi A | opsi B | opsi C | opsi D | opsi E (hilangkan opsi terakhir jika hanya empat). Format isian atau uraian: indikator | soal | jawaban dan rubrik skor. Jangan gunakan tanda pemisah dalam isi kolom.';
        try{await navigator.clipboard.writeText(prompt);toast(mtSemua(d).length?'Instruksi disalin. Tempel di '+AI_SOAL[d.ai][0]+'.':'Instruksi disalin, tetapi materi belum dipilih',mtSemua(d).length?undefined:5000);}catch{info.textContent=prompt;}
      };
      $('#vs-check',s).onclick=()=>{
        const {title,raw}=read();let items;
        try{items=bacaStudio(raw);}catch(e){info.textContent=e.message;return;}
        if(!items.length||!title){info.textContent=title?'Belum ada soal. Tempel hasil dari AI atau tulis sendiri.':'Isi judul naskahnya.';return;}
        const pg=items.filter(x=>x.opsi.length);
        if(pg.some((x,i)=>items[i]!==x)){info.textContent='Letakkan semua pilihan ganda sebelum uraian.';return;}
        const ket=x=>[x.hots?'HOTS':'',x.bahasa?'B. '+x.bahasa:''].filter(Boolean).join(', ')||'-',head=['No','Jenis','Materi','Indikator','Keterangan','Kunci / rubrik'],rows=items.map((x,i)=>[i+1,x.opsi.length?'PG':'Tertulis',x.materi||'-',x.indikator,ket(x),x.kunci]),K=kt(),hasil=periksaKetentuan(items,K),D=read(),mutu=periksaMateri(items,D).concat(periksaMutu(items)),dgn=aiNama(D);
        const lines=[[S.set.sekolah||'',true,true],[title,true,true],['Nama: ____________________     Kelas: __________']];
        items.forEach((x,i)=>{lines.push([(i+1)+'. '+x.tanya,false,!!x.opsi.length]);x.opsi.forEach((t,j)=>lines.push(['    '+HRF[j]+'. '+t]));});
        info.textContent=pg.length+' PG · '+(items.length-pg.length)+' tertulis. '+(hasil.length?(hasil.every(x=>x.ok)?'Jumlahnya sesuai. Periksa isinya sekali lagi.':'Jumlahnya belum sesuai.'):'');
        out.innerHTML=(hasil.length?periksaHtml('Jumlah dan syarat',hasil.map(x=>({s:x.ok?'ok':'no',t:x.t}))):'')+periksaHtml('Materi dan mutu',mutu)+'<p class="note">Hudur memeriksa tanda dan kata, bukan kebenaran isi. Kebenaran data, dalil, dan kepantasan soal tetap perlu Anda baca.</p>'+'<div class="v-grid">'+tabelV(head,rows)+'</div>'+['Naskah · PDF','Naskah · Word','Kisi-kisi dan kunci · Excel','Kisi-kisi dan kunci · PDF','Salin kunci PG untuk koreksi','Kisi-kisi tanpa kunci untuk panitia · PDF'].map((label,i)=>'<button class="v-line" data-out="'+i+'">'+label+' ›</button>').join('');
        out.onclick=async e=>{
          const act=e.target.dataset.out;
          const print=html=>jalankanCetak('<section class="lp">'+kopLp('Asesmen')+'<h1 class="lp-h">'+esc(title)+'</h1>'+html+'</section>',title);
          if(act==='0')print('<p>'+esc(lines[2][0])+'</p>'+items.map((x,i)=>'<div style="break-inside:avoid;margin-top:12pt"><b>'+(i+1)+'. '+esc(x.tanya)+'</b>'+x.opsi.map((v,j)=>'<p style="margin:3pt 0 0 15pt">'+HRF[j]+'. '+esc(v)+'</p>').join('')+'</div>').join(''));
          if(act==='1')try{await wordV(title,lines,K||{});}catch(err){console.error(err);toast('Word gagal dibuat');}
          if(act==='2')excelV('Kisi-kisi '+title,'Internal · '+namaSem(Core.semKey(S.set))+(dgn?' · Dibantu '+dgn:''),head,rows,[6,12,24,50,18,50]);
          if(act==='3')print('<h2>Kisi-kisi dan kunci · internal</h2>'+(dgn?'<p>Dibantu '+esc(dgn)+'</p>':'')+tabelV(head,rows));
          if(act==='5')print('<h2>Kisi-kisi</h2>'+tabelV(head.slice(0,5),rows.map(r=>r.slice(0,5))));
          if(act==='4'){
            const text=pg.map(x=>x.kunci).join('');
            if(pg.length<5||pg.length>50||pg.some(q=>q.opsi.length!==pg[0].opsi.length))return toast('Gunakan 5–50 PG dengan jumlah opsi seragam.');
            try{await navigator.clipboard.writeText(text);toast('Tempel di Kunci jawaban pada ujian yang sesuai');}catch{info.textContent=text;}
          }
        };
        info.scrollIntoView({block:'nearest'});
      };
    }});
}
Object.assign(AKSI,{studio});

function analisisButir(){
  const u=ujianKini();
  if(!u||kunciIsi(u)!==u.n)return toast('Lengkapi kunci terlebih dahulu');
  const papers=siswaUjian(u).map(o=>u.kertas[o.m.id]).filter(k=>k&&k.ck!==false&&!k.r?.length);
  if(!papers.length)return toast('Tinjau nama dan jawaban sebelum analisis');
  const title='Analisis PG · '+u.nama,sub=papers.length+' lembar terverifikasi · Soal dianulir ditandai *';
  const head=['No','Kunci','Benar','Salah tunggal','Kosong','Ganda','Benar %',...HRF.slice(0,u.op)];
  const rows=u.kunci.slice(0,u.n).map((key,i)=>{
    const freq=Array(u.op).fill(0);let kosong=0,ganda=0;
    papers.forEach(k=>{const a=k.j[i]||[];if(!a.length)kosong++;else if(a.length>1)ganda++;else freq[a[0]]++;});
    const n=freq[HRF.indexOf(key)]||0;
    return [i+1,key,key==='*'?'—':n,key==='*'?'—':papers.length-n-kosong-ganda,kosong,ganda,key==='*'?'—':r1x(n*100/papers.length),...freq];
  });
  Sheet.show({title:'Analisis pilihan ganda',body:'<p class="note">'+sub+'</p><div class="v-grid">'+tabelV(head,rows)+'</div>',
    foot:'<button class="btn ghost" id="vi-x">Excel</button><button class="btn primary" id="vi-p">Cetak / PDF</button>',
    onMount:s=>{
      $('#vi-x',s).onclick=()=>excelV(title,sub,head,rows,[6,9,9,16,10,9,12,...Array(u.op).fill(7)]);
      $('#vi-p',s).onclick=()=>jalankanCetak('<section class="lp padat">'+kopLp('Evaluasi butir')+'<h1 class="lp-h">'+esc(title)+'</h1><p>'+esc(sub)+'</p>'+tabelV(head,rows)+'</section>',title);
    }});
}
function skorButir(){
  const u=ujianKini(),people=siswaUjian(u).filter(o=>u.kertas[o.m.id]);
  if(!people.length)return;
  Sheet.show({title:'Skor tertulis',body:'<div class="field"><label>Siswa<select id="vu-person">'+people.map(({m},i)=>'<option value="'+i+'">'+esc(m.nama)+'</option>').join('')+
    '</select></label></div><div class="field"><label>Poin maksimal per nomor, pisahkan dengan spasi<input id="vu-max" value="'+esc((u.maksimal||[4,4,4,4,4]).join(' '))+'"></label></div><div id="vu-list"></div><p class="note" id="vu-total"></p>',
    foot:'<button class="btn primary" id="vu-save">Simpan & lanjut</button>',onMount:s=>{
      const who=$('#vu-person',s),max=$('#vu-max',s),list=$('#vu-list',s),total=$('#vu-total',s),save=$('#vu-save',s);
      let limits=[],kt,score;
      function update(){
        const fields=$$('input',list),nums=fields.map(i=>+i.value);
        save.disabled=!fields.length||fields.some(i=>!i.value||!i.validity.valid);
        const sum=a=>a.reduce((x,y)=>x+y,0);
        score=Math.round(sum(nums)*10000/sum(limits))/100;
        total.textContent=save.disabled?'Lengkapi skor sesuai batas tiap nomor.':'Nilai tertulis '+score+' / 100 · Bobot '+u.bobotU+'%';
      }
      function draw(){
        kt=u.kertas[people[+who.value].m.id];
        limits=max.value.trim().split(/\s+/).map(Number);
        const valid=limits.length<=50&&limits.every(x=>Number.isInteger(x)&&x>0&&x<=100);
        list.innerHTML=valid?limits.map((x,i)=>'<label class="v-tools">No. '+(i+1)+'<input style="width:45%" type="number" inputmode="decimal" min="0" step="any" max="'+x+'" value="'+esc(kt.butir?.nilai[i]??'')+'"> / '+x+'</label>').join(''):'Masukkan 1–50 batas angka bulat (1–100).';
        update();
      }
      function load(){max.value=(u.kertas[people[+who.value].m.id].butir?.maks||u.maksimal||[4,4,4,4,4]).join(' ');draw();}
      who.onchange=load;max.onchange=draw;list.oninput=update;load();
      save.onclick=async()=>{
        update();if(save.disabled)return;
        if(kt.u!=null&&kt.u!==score&&!confirm('Ganti nilai tertulis '+kt.u+' menjadi '+score+'?'))return;
        const id=people[+who.value].m.id;
        const butir={maks:limits,nilai:$$('input',list).map(i=>+i.value)};
        const hasil={...u,maksimal:limits,kertas:{...u.kertas,[id]:{...kt,butir,u:score}}};
        if(DB.memori)return toast('Penyimpanan tidak tersedia');
        save.disabled=true;
        try{await DB.taruh('meta',{k:'uj:'+u.id,v:hasil});}catch(e){save.disabled=false;galat(e);return;}
        Object.assign(u,hasil);renderKoreksi();
        if(who.selectedIndex+1===people.length)Sheet.close();else{who.selectedIndex++;load();}
        toast('Skor tertulis disimpan');
      };
    }});
}
Object.assign(AKSI,{analisisButir,skorButir});

function editAgenda({id}){
  const r=liburan().find(x=>x.id===id);
  if(!r)return;
  const input=$('#kal-n');
  input.dataset.edit=id;input.value=r.nama;
  $('#kal-a').value=r.dari;$('#kal-b').value=r.sampai;
  $('#kal-jenis').value=r.libur===false?'agenda':'libur';
  $('[data-act=liburTambah]').textContent='Simpan perubahan';
  input.scrollIntoView({block:'center'});input.focus();
}
function agendaFile(d){
  const rows=liburan().slice().sort((a,b)=>a.dari.localeCompare(b.dari)).map(a=>[a.dari,a.sampai,a.nama,a.libur===false?'Agenda':'Libur']);
  if(!rows.length)return toast('Belum ada kegiatan untuk diekspor');
  const title='Kalender pendidikan',head=['Dari','Sampai','Kegiatan','Jenis'];
  const sub='Libur mingguan • '+(liburHari().map(h=>Core.HARI_PANJANG[h]).join(', ')||'Tidak ada');
  if(d.pdf)jalankanCetak('<section class="lp">'+kopLp(title)+'<h1 class="lp-h">'+title+'</h1><p>'+esc(sub)+'</p>'+tabelV(head,rows)+'</section>',title);
  else excelV(title,sub,head,rows,[18,18,52,16]);
}
Object.assign(AKSI,{editAgenda,agendaFile});
