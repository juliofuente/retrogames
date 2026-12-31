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
viejo=bajar('index.php')
if viejo is None: sys.exit('No se puede leer index.php; no se cambia nada')
if hashlib.sha256(viejo).hexdigest()!='2409eaec85ad60b68392cdcc58fb9f59020ba9aadd8083d0d8d7af661302a3c1': sys.exit('index.php no es el esperado; no se cambia nada')
if bajar('web.php') is not None: sys.exit('Ya existe un web.php; no se cambia nada')
os.makedirs('n'); pathlib.Path('o.php').write_bytes(viejo)
subprocess.run([sys.executable,'parche.py','o.php','n','frente.php.txt'],check=True)
for f in('index.php','web.php'): subprocess.run(['php','-l','n/'+f],check=True,stdout=subprocess.DEVNULL)
nuevo={f:pathlib.Path('n/'+f).read_bytes() for f in('index.php','web.php')}
print('huellas',{f:hashlib.sha256(x).hexdigest()[:16] for f,x in nuevo.items()})
antes={u:web(u) for u in URLS}
if not subir(viejo,'index-anterior.bak'): sys.exit('No se pudo guardar la copia; no se cambia nada')
print('copia de seguridad guardada e identica: index-anterior.bak')
if not subir(nuevo['web.php'],'web.php'): sys.exit('No se pudo subir web.php; index.php sigue igual')
ok=subir(nuevo['index.php'],'index.php'); print('index.php subido',ok); time.sleep(5)
mal=[] if ok else ['subida']
if ok:
    for u in URLS:
        a=antes[u]; x=web(u); y=web(u)
        bien=x[0]==a[0]==y[0] and x[3]==a[3] and (a[2]==0 or abs(x[2]-a[2])<=max(3000,a[2]*.1))
        if not bien: mal.append(u)
        print(f'{"ok " if bien else "MAL"} {a[0]}->{x[0]} antes {a[1]*1000:.0f} ms | 1a {x[1]*1000:.0f} | 2a {y[1]*1000:.0f} {"CACHE" if y[4] else ""} bytes {a[2]}->{x[2]} {u}')
    for u in('/web.php','/index-anterior.bak','/cache_html/.htaccess','/wp-login.php'): print('cerrado',u,web(u)[0])
if mal:
    print('FALLO',mal,'-> restaurando; restaurado:',subir(viejo,'index.php')); sys.exit(1)
print('HECHO')
