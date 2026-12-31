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
H='2409eaec85ad60b68392cdcc58fb9f59020ba9aadd8083d0d8d7af661302a3c1'
V='.htcopia-index-20261231'; N='copias_seguridad/index-20261231.php.txt'
def borra(n): curl(D,'-o','/dev/null','-Q','-DELE cuponesdescuento/'+n)
x=bajar(V)
if x is None or hashlib.sha256(x).hexdigest()!=H: sys.exit('No encuentro la copia; no se cambia nada')
REGLA=b'<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n'
def pon(d,n):
    pathlib.Path('/tmp/x').write_bytes(d); return curl(D+n,'--ftp-create-dirs','-T','/tmp/x').returncode==0 and bajar(n)==d
if not pon(REGLA,'copias_seguridad/.htaccess') or not pon(x,N): sys.exit('No se pudo mover; la copia sigue donde estaba')
print('copia identica en la carpeta cerrada; desde la web da:',web('/'+N)[0])
if web('/'+N)[0]=='403':
    for n in (V,'index-anterior.bak'):
        if bajar(n)==x: borra(n)
        print('retirada',n,bajar(n) is None,web('/'+n)[0])
for u in ('/','/ofertas-cerca-de-mi/madrid','/codigos-descuento/shein'): r=web(u); print(u,r[0],round(r[1]*1000),'ms','CACHE' if r[4] else '')
print({n:hashlib.sha256(bajar(n)).hexdigest()[:16] for n in('index.php','web.php')})
