"""Publica una versión nueva: python publicar.py "qué cambió"
Revisa los archivos, sube el número de versión y lo manda a GitHub. Los celulares se actualizan solos."""
import os, re, subprocess, sys, tempfile, shutil
os.chdir(os.path.dirname(os.path.abspath(__file__)))
def rd(p): return open(p, encoding='utf-8').read()
def wr(p, s): open(p, 'w', encoding='utf-8', newline='\n').write(s)
def git(*a): subprocess.run(['git', *a], check=True)
msg = ' '.join(sys.argv[1:]) or 'Mejoras'
js = [os.path.join(d, x).replace('\\', '/') for d, _, xs in os.walk('js') for x in xs if x.endswith('.js')]
sw = rd('sw.js')
falta = [f for f in js if f"'{f}'" not in sw]
if falta: sys.exit(f'Faltan en la lista FILES de sw.js: {falta}')
for f in js:
    with tempfile.TemporaryDirectory() as t:
        shutil.copy(f, t + '/x.mjs')
        r = subprocess.run(['node', '--check', t + '/x.mjs'], capture_output=True, text=True)
        if r.returncode: sys.exit(f'Error en {f}:\n{r.stderr}')
a, b = re.search(r"VERSION = '(\d+)\.(\d+)'", rd('js/config.js')).groups()
v = f'{a}.{int(b) + 1}'
wr('js/config.js', re.sub(r"VERSION = '[\d.]+'", f"VERSION = '{v}'", rd('js/config.js')))
wr('sw.js', re.sub(r"CACHE = 'paila-[\d.]+'", f"CACHE = 'paila-{v}'", sw))
git('add', '-A'); git('commit', '-m', f'v{v}: {msg}'); git('push')
print(f'Publicada la v{v}. En un par de minutos los celulares la reciben solos.')
