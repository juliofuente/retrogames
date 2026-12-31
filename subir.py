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
viejo=bajar('.htaccess')
if not viejo: sys.exit('No se puede leer .htaccess; no se cambia nada')
t=viejo.decode('utf-8')
def bloque(patron): return '<FilesMatch "'+patron+'">\n  <IfModule mod_authz_core.c>\n    Require all denied\n  </IfModule>\n  <IfModule !mod_authz_core.c>\n    Order allow,deny\n    Deny from all\n  </IfModule>\n</FilesMatch>'
MALO=r'\s*<IfModule mod_authz_core\.c>Require all denied</IfModule>\s*<IfModule !mod_authz_core\.c>Order allow,deny\s*Deny from all</IfModule>\s*</FilesMatch>'
n=0
for cab,pat in ((r'\.(db|sqlite|sqlite3|log|bak|sql)$', r'\.(db|sqlite|sqlite3|log|bak|sql)(-journal|-wal|-shm|\.[0-9]+)?$'),(r'^(cupones_debug\.html|cache_ofertas\.json)$',)*2):
    t,k=re.subn(re.escape('<FilesMatch "'+cab+'">')+MALO,lambda m:bloque(pat),t); n+=k
if n!=2: sys.exit(f'Las reglas no son las esperadas ({n}); no se cambia nada')
nuevo=t.encode('utf-8')
def pon(d,f):
    pathlib.Path('/tmp/x').write_bytes(d); return curl(D+f,'-T','/tmp/x').returncode==0 and bajar(f)==d
def cambia(d):
    if not pon(d,C+'htaccess-nuevo.txt'): return False
    curl(D,'-o','/dev/null','-Q','-RNFR '+C+'htaccess-nuevo.txt','-Q','-RNTO .htaccess')
    return bajar('.htaccess')==d or pon(d,'.htaccess')
if not pon(viejo,C+'htaccess-20261231.txt'): sys.exit('No se pudo guardar la copia; no se cambia nada')
print('copia de .htaccess guardada e identica')
SI=['/','/codigos-descuento/shein','/ofertas-amazon','/ofertas-cerca-de-mi/madrid','/robots.txt','/ads.txt','/icon-192.png','/sw.js','/sitemap.xml']
antes={u:web(u)[0] for u in SI}
ok=cambia(nuevo); time.sleep(4)
def cod(u): return web(u+'?v='+str(int(time.time())))[0]
mal=[] if ok else ['subida']
for u in SI:
    c=web(u)[0]; print(antes[u],'->',c,u)
    if c!=antes[u]: mal.append(u)
if mal: print('FALLO',mal,'restaurado:',cambia(viejo)); sys.exit(1)
cer={u:(web(u)[0],cod(u)) for u in ('/cupones.db','/centros.db','/chollos.db','/daemon.log','/daemon.log.1','/chollometro.log','/cache_ofertas.json','/cupones_debug.html')}
print('cerrados:',cer)
print('HECHO')
