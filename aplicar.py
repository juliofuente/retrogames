import sys
def uno(t,a,b):
    if t.count(a)!=1: sys.exit(f'No cuadra ({t.count(a)}): {a[:70]!r}')
    return t.replace(a,b)
w,d,sw,sd=sys.argv[1:5]
t=open(w,encoding='utf-8',newline='').read(); cw='\r\n' in t; t=t.replace('\r\n','\n'); s=open('seccion.php.txt',encoding='utf-8').read()
m="// ---------------------------------------------------------------------\n// ROUTER\n"
t=uno(t,m,s.lstrip('\n')+"\n"+m)
t=uno(t,"\ncase 'api':\n","\n// ======================= MUESTRAS GRATIS Y SORTEOS =======================\ncase 'muestras-gratis':\ncase 'sorteos':\n    if (count($seg) != 1 || $pag > 1 || !hayPromos()) pagina404();\n    paginaPromos($seg[0] === 'sorteos' ? 'sorteo' : 'muestra');\n\ncase 'api':\n")
t=uno(t,"    $slug = mb_strtolower($seg[1]);\n    if (esAmazon($slug)) {\n        $t = tiendaAmazon();","    $slug = mb_strtolower($seg[1]);\n    if (hayPromos() && $slug === 'sorteos') rssPromos('sorteo');\n    if (hayPromos() && $slug === 'muestras-gratis') rssPromos('muestra');\n    if (esAmazon($slug)) {\n        $t = tiendaAmazon();")
t=uno(t,'    <a href="/mejores-descuentos">Mejores descuentos</a>\n    <?php if ($GLOBALS[\'HAY_BERUBY\'])','    <a href="/mejores-descuentos">Mejores descuentos</a>\n    <?php if (hayPromos()): ?><a href="/sorteos">Sorteos</a>\n    <a href="/muestras-gratis">Muestras gratis</a><?php endif; ?>\n    <?php if ($GLOBALS[\'HAY_BERUBY\'])')
t=uno(t,'    <a href="/ofertas-amazon">Ofertas Amazon</a><?php if','    <a href="/ofertas-amazon">Ofertas Amazon</a><?php if (hayPromos()): ?><a href="/sorteos">Sorteos gratis</a><a href="/muestras-gratis">Muestras gratis</a><?php endif; ?><?php if')
t=uno(t,"is_file(__DIR__ . '/nassica.json') ? ['/directorio-tiendas-nassica'] : [])","is_file(__DIR__ . '/nassica.json') ? ['/directorio-tiendas-nassica'] : [],\n                         promosActivas('muestra') ? ['/muestras-gratis'] : [], promosActivas('sorteo') ? ['/sorteos'] : [])")
open(sw,'w',encoding='utf-8',newline='').write(t.replace('\n','\r\n') if cw else t)
x=open(d,encoding='utf-8',newline='').read(); cd='\r\n' in x; x=x.replace('\r\n','\n')
a="'desc' => 'Centros comerciales, ofertas físicas y direcciones', 'pendiente' => '/Continuando/i'],\n"
x=uno(x,a,a+"    'promos'      => ['url' => \"promos.php?segundos=$SEG\",          'cada' => 180, 'desc' => 'Muestras gratis y sorteos', 'pendiente' => '/Continuando/i'],\n")
open(sd,'w',encoding='utf-8',newline='').write(x.replace('\n','\r\n') if cd else x)
