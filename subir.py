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
import re
C='copias_seguridad/'
ESP={'web.php':'5ba52e106fc9501e','daemon.php':'dfb43a9ec7f24720'}; NUE={'web.php':'0cfe11ba8d74dc9a','daemon.php':'3375c81c9fa1b21d'}
def h(b): return hashlib.sha256(b).hexdigest()[:16]
def pon(d,f):
    pathlib.Path('/tmp/x').write_bytes(d); return curl(D+f,'-T','/tmp/x').returncode==0 and bajar(f)==d
def cambia(f,d):
    if not pon(d,C+'nuevo-'+f+'.txt'): return False
    curl(D,'-o','/dev/null','-Q','-RNFR '+C+'nuevo-'+f+'.txt','-Q','-RNTO '+f)
    return bajar(f)==d or pon(d,f)
viejo={f:bajar(f) for f in ESP}
for f in ESP:
    if viejo[f] is None or h(viejo[f])!=ESP[f]: sys.exit(f+' no es el esperado; no se cambia nada')
for f in ('promos.php','promos_fuentes.json'):
    x=bajar(f)
    if x is not None and x!=open(f,'rb').read() and h(x) not in ('518c29a51abc558c','9276c3dcd7137734'): sys.exit('Ya existe otro '+f+'; no se cambia nada')
os.makedirs('v'); os.makedirs('n')
for f in ESP: pathlib.Path('v/'+f).write_bytes(viejo[f])
subprocess.run([sys.executable,'aplicar.py','v/web.php','v/daemon.php','n/web.php','n/daemon.php'],check=True)
nuevo={f:pathlib.Path('n/'+f).read_bytes() for f in ESP}
for f in ESP:
    if h(nuevo[f])!=NUE[f]: sys.exit('El resultado de '+f+' no es el probado; no se cambia nada')
    if not pon(viejo[f],C+f[:-4]+'-20261231.php.txt'): sys.exit('No se pudo guardar la copia; no se cambia nada')
print('copias de web.php y daemon.php guardadas e identicas')
for f in ('promos.php','promos_fuentes.json'):
    if not pon(open(f,'rb').read(),f): sys.exit('No se pudo subir '+f)
hecho=False
for i in range(8):
    r=subprocess.run(['curl','-s','-m','100','-A','Mozilla/5.0 Chrome/140','-w','\n%{http_code}',W+'/promos.php?segundos=25&forzar=1&t='+str(int(time.time()))],capture_output=True).stdout.decode('utf8','replace')
    print('--- scraper',i+1); print(re.sub('<.*?>','',r)[-1800:])
    if 'Estado:' in r: hecho=True
    if hecho and 'Continuando' not in r: break
    time.sleep(3)
if not hecho: sys.exit('El scraper no ha terminado bien; la web sigue como estaba')
SI=['/','/codigos-descuento','/codigos-descuento/shein','/codigos-descuento/amazon','/ofertas-amazon','/ofertas-centros-comerciales','/ofertas-cerca-de-mi/madrid','/sitemap.xml','/rss','/no-existe-prueba']
antes={u:web(u)[0] for u in SI}
mal=[]
for f in ('web.php','daemon.php'):
    if not cambia(f,nuevo[f]): mal.append('subida '+f); break
time.sleep(4)
if not mal:
    for u,c in list(antes.items())+[('/sorteos','200'),('/muestras-gratis','200'),('/rss/sorteos','200'),('/rss/muestras-gratis','200')]:
        x=web(u)
        for _ in range(5):
            if x[0]!='503': break
            time.sleep(25); x=web(u)
        print(c,'->',x[0],round(x[1]*1000),'ms',u)
        if x[0]!=c and not (c=='503' and x[0]=='200'): mal.append(u)
    p=subprocess.run(['curl','-s','-m','60','-A','Mozilla/5.0',W+'/daemon.php?ver=1'],capture_output=True).stdout.decode('utf8','replace')
    ok='Daemon de scrapers' in p and 'Muestras gratis y sorteos' in p; print('panel del daemon con la tarea nueva:',ok)
    if not ok: mal.append('daemon')
if mal:
    print('FALLO',mal,'restaurado:',[cambia(f,viejo[f]) for f in ESP]); sys.exit(1)
for u in('/sorteos','/muestras-gratis'):
    t=subprocess.run(['curl','-s','--compressed','-A','Mozilla/5.0',W+u],capture_output=True).stdout.decode()
    print(u); [print('  ',re.sub('<.*?>','',x)) for x in re.findall(r'<article class="cupon".*?<h3>(.*?)</h3>',t,re.S)]
print('promos.db cerrada:',web('/promos.db')[0])
print('HECHO')
