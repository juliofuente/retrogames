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
w=bajar('web.php')
if w is not None and hashlib.sha256(w).hexdigest()[:16]!='61fa047f4b5dfe82': sys.exit('Hay un web.php que no es el de la primera subida; no se cambia nada')
COPIA='.htcopia-index-20261231'
if not subir(viejo,COPIA): sys.exit('No se pudo guardar la copia; no se cambia nada')
print('copia de seguridad guardada e identica:',COPIA)
if bajar('index-anterior.bak')==viejo: curl(D,'-o','/dev/null','-Q','-DELE cuponesdescuento/index-anterior.bak'); print('copia anterior (duplicada) retirada:',bajar('index-anterior.bak') is None)
os.makedirs('n'); pathlib.Path('o.php').write_bytes(viejo)
subprocess.run([sys.executable,'parche.py','o.php','n','frente.php.txt'],check=True)
for f in('index.php','web.php'): subprocess.run(['php','-l','n/'+f],check=True,stdout=subprocess.DEVNULL)
nuevo={f:pathlib.Path('n/'+f).read_bytes() for f in('index.php','web.php')}
print('huellas',{f:hashlib.sha256(x).hexdigest()[:16] for f,x in nuevo.items()})
antes={u:web(u) for u in URLS}
if not subir(nuevo['web.php'],'web.php'): sys.exit('No se pudo subir web.php; index.php sigue igual')
ok=subir(nuevo['index.php'],'index.php'); print('index.php subido',ok); time.sleep(5)
mal=[] if ok else ['subida']
if ok:
    ESP={'/ir/shein':'302','/no-existe-prueba':'404'}
    def vale(u,x): return x[0]==ESP.get(u,'200') and (x[0]=='302' or (x[3]==FIN.get(u,antes['/'][3]) and x[2]>(300 if '/api/' in u else 20000)))
    FIN={u:antes[u][3] for u in('/sitemap.xml','/rss')}
    for u in URLS:
        x=web(u)
        for _ in range(6):          # 503 = base de datos bloqueada en este momento por el scraper: se espera
            if x[0]!='503': break
            print('bloqueada, espero',u); time.sleep(30); x=web(u)
        y=web(u)
        if '/api/' in u: bien=x[0]=='200' and x[3].endswith(b'}')
        else: bien=vale(u,x) and y[0]==x[0]
        if not bien: mal.append(u)
        a=antes[u]
        print(f'{"ok " if bien else "MAL"} {a[0]}->{x[0]} antes {a[1]*1000:.0f} ms | 1a {x[1]*1000:.0f} | 2a {y[1]*1000:.0f} {"CACHE" if y[4] else ""} bytes {a[2]}->{x[2]} {u}')
    for u in('/web.php','/'+COPIA,'/cache_html/.htaccess'): print('cerrado',u,web(u)[0])
if mal:
    print('FALLO',mal,'-> restaurando; restaurado:',subir(viejo,'index.php')); sys.exit(1)
print('HECHO')
