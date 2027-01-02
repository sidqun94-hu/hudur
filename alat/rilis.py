#!/usr/bin/env python3
"""Membuat versi utama (index.html, sw.js) dari versi uji di uji15/.
   Semua CSS dan JS tambahan ditanam ke index.html, supaya pembaruan di HP selalu utuh: semuanya baru atau semuanya lama.
   Jalankan dari akar repo: python3 alat/rilis.py"""
import re, pathlib
A = pathlib.Path(__file__).resolve().parent.parent; U = A / 'uji15'
baca = lambda p: p.read_text(encoding='utf-8').replace('\r\n', '\n')
s = baca(U / 'hudur.html')
def g(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a)
    s = s.replace(a, b)
g("'UJI 15 · ' + ", ''); g('Cadangan Hudur Uji 15 ', 'Cadangan Absen Siswa '); g('hudur-uji15-', 'hudur-', 3); g('uji15-ajar-', 'ajar-')
s = s.replace('uji15-kb-log', 'kb-log').replace('Hudur 15 Uji', 'Absen Siswa')
for f in re.findall(r'<link rel="stylesheet" href="(fitur[\w.]+\.css)">', s): g(f'<link rel="stylesheet" href="{f}">', '<style>\n' + baca(U / f) + '</style>')
for f in re.findall(r'<script src="((?!xlsx)[\w.]+\.js)"></script>', s):
    isi = baca(U / f); assert '</script' not in isi.lower() and '<!--' not in isi, f
    g(f'<script src="{f}"></script>', '<script>\n' + isi + '</script>')
assert not re.search(r'uji ?15', s, re.I), 'masih ada penanda uji'
ver = re.search(r"ver: '([\d.]+)'", s).group(1)
(A / 'index.html').write_text(s, encoding='utf-8', newline='\n')
sw = baca(A / 'sw.js'); sw, n = re.subn(r"const V = '[^']+';", f"const V = 'absen-v{ver.replace('.', '-')}';", sw); assert n == 1
(A / 'sw.js').write_text(sw, encoding='utf-8', newline='\n')
print('Versi utama', ver, 'siap,', (A / 'index.html').stat().st_size, 'bait')
