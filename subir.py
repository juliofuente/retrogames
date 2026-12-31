import os, subprocess, sys, hashlib, urllib.parse, pathlib, time
esc=lambda s:s.replace('\\','\\\\').replace('"','\\"')
clave=f'user = "{esc(os.environ["U"])}:{esc(os.environ["P"])}"\n'
D='ftp://ftp.juegosboom.com/cuponesdescuento/'
def curl(url,*a):
    # -k: el certificado del hosting es de otro nombre, igual que en la subida de juegosboom
    return subprocess.run(['curl','-sS','-k','--ssl-reqd','--connect-timeout','40','--retry','3','-K','-',*a,url],input=clave.encode(),capture_output=True)
def bajar(n):
    r=curl(D+n); return r.stdout if r.returncode==0 else None
def subir(datos,n):
    # sube con nombre temporal, comprueba y renombra: nunca queda un archivo a medias
    t=n+'.subida.bak'; pathlib.Path('/tmp/x').write_bytes(datos)
    if curl(D+t,'-T','/tmp/x').returncode or bajar(t)!=datos: return False
    r=curl(D,'-o','/dev/null','-Q',f'-RNFR cuponesdescuento/{t}','-Q',f'-RNTO cuponesdescuento/{n}')
    if bajar(n)==datos: return True
    return curl(D+n,'-T','/tmp/x').returncode==0 and bajar(n)==datos
W='https://promocionesycolecciones.com'
URLS=['/','/codigos-descuento','/codigos-descuento/shein','/codigos-descuento/amazon','/ofertas-amazon','/ofertas-centros-comerciales','/ofertas-cerca-de-mi','/ofertas-cerca-de-mi/madrid','/api/cerca?lat=40.4168&lng=-3.7038&km=5','/sitemap.xml','/rss','/ir/shein','/no-existe-prueba']
def web(u):
    r=subprocess.run(['curl','-s','--compressed','-m','90','-A','Mozilla/5.0 Chrome/140','-D','/tmp/h','-o','/tmp/b','-w','%{http_code} %{time_starttransfer}',W+u],capture_output=True,text=True)
    c,t=r.stdout.split(); b=pathlib.Path('/tmp/b').read_bytes() if c!='000' else b''
    h=pathlib.Path('/tmp/h').read_text(errors='replace').lower()
    fin=b.rstrip()[-12:]
    return c,float(t),len(b),fin,'x-cache-web: hit' in h
def h(b): return hashlib.sha256(b).hexdigest()[:16]
MIAS={'2409eaec85ad60b6','3334e88c50786f8f','61fa047f4b5dfe82','1d7afa88815188ac','5ba52e106fc9501e'}
N='copias_seguridad/index-20261231.php.txt'
if h(bajar(N) or b'')!='2409eaec85ad60b6': sys.exit('La copia no esta bien; no se borra nada')
C='.htcopia-index-20261231'
for n in (C,C+'.subida.bak','index-anterior.bak','index-anterior.bak.subida.bak','index.php.subida.bak','web.php.subida.bak'):
    x=bajar(n)
    if x is None: print('no existe',n); continue
    if h(x) not in MIAS: print('NO es mio, no se toca',n); continue
    curl(D,'-o','/dev/null','-Q','-DELE '+n)      # el guion: tras entrar en la carpeta
    print('retirado',n,bajar(n) is None,'web:',web('/'+n)[0])
print('copia:',h(bajar(N))=='2409eaec85ad60b6','web:',web('/'+N)[0])
print({n:h(bajar(n)) for n in('index.php','web.php')})
for u in ('/','/ofertas-cerca-de-mi/madrid','/codigos-descuento/shein','/ofertas-amazon'): r=web(u); print(u,r[0],round(r[1]*1000),'ms','CACHE' if r[4] else '')
