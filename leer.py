# Solo lectura: lista la carpeta y baja el codigo. No escribe nada en el servidor.
import os, subprocess, sys, json, urllib.parse, pathlib
esc=lambda s:s.replace('\\','\\\\').replace('"','\\"')
clave=f'user = "{esc(os.environ["U"])}:{esc(os.environ["P"])}"\n'
base='ftp://ftp.juegosboom.com/cuponesdescuento/'
def curl(url,*a):
    return subprocess.run(['curl','-sS','-k','--ssl-reqd','--connect-timeout','40','--retry','3','-K','-',*a,base+urllib.parse.quote(url)],input=clave.encode(),capture_output=True)
out=pathlib.Path('out'); (out/'files').mkdir(parents=True)
lst=[]; nd=0
def walk(d,depth):
    global nd
    nd+=1
    if nd>60: return
    r=curl(d,'-X','LIST -a')
    if r.returncode:
        lst.append(f'ERROR {d} {r.returncode}')
        if not d: sys.exit(f'No se puede leer la carpeta (curl {r.returncode})')
        return
    n=0
    for l in r.stdout.decode('utf8','replace').splitlines():
        p=l.split(None,8)
        if len(p)<9 or p[8] in('.','..'): continue
        n+=1
        if n<=400: lst.append(f'{l[0]} {p[4]:>12} {" ".join(p[5:8])}  {d}{p[8]}')
        if l[0]=='d' and depth<2: walk(d+p[8]+'/',depth+1)
        elif l[0]=='-' and int(p[4])<3_000_000 and depth==0 and (p[8].endswith(('.php','.htaccess','.ini')) or p[8]=='robots.txt' or 'error_log' in p[8]):
            g=curl(d+p[8])
            if g.returncode==0: (out/'files'/p[8]).write_bytes(g.stdout)
    lst.append(f'# {d or "/"}: {n} entradas')
walk('',0)
(out/'listado.txt').write_text('\n'.join(lst))
print('leido')
