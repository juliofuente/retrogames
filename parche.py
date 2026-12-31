# Parte el index.php original en index.php (config + cache) y web.php (paginas). Falla si algo no cuadra.
import sys, hashlib
src, dst, frente = sys.argv[1:4]
s = open(src, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
def uno(t, a, b):
    if t.count(a) != 1: sys.exit(f'No cuadra ({t.count(a)}): {a[:50]!r}')
    return t.replace(a, b)
corte = '\nredirigirEspejo();\n'
if s.count(corte) != 1: sys.exit('No encuentro el corte')
i = s.index(corte) + len(corte)
a, b = s[:i], s[i:]
f = open(frente, encoding='utf-8').read()
b = uno(b, "$CIUDADES_CC = provinciasCC();", "$CIUDADES_CC = cupoMemo('provincias', 'provinciasCC');")
b = uno(b, "function hayCC() { return dbCC() &&", "function hayCC() { return (bool)cupoMemo('hayCC', 'hayCC_real'); }\nfunction hayCC_real() { return dbCC() &&")
b = uno(b, "    if ($h === null) $h = dbCC() &&", "    if ($h === null) $h = cupoMemo('hayLocales', 'hayLocales_real');\n    return $h;\n}\nfunction hayLocales_real() {\n    $h = dbCC() &&")
b = uno(b, "function ciudadesCerca($min = 3) {\n    static $c = null;\n    if ($c !== null) return $c;\n",
        "function ciudadesCerca($min = 3) {\n    static $c = null;\n    if ($c === null) $c = cupoMemo('ciudades' . $min, function () use ($min) { return ciudadesCerca_real($min); });\n    return $c;\n}\nfunction ciudadesCerca_real($min) {\n")
b = uno(b, "function pagina404($msg = 'No hemos encontrado esta página.') {\n",
        "function pagina404($msg = 'No hemos encontrado esta página.') {\n    if (cupoServible()) {   // la misma página de error sirve para todas las direcciones\n        $f = cupoFichero('404|' . $msg);\n        if (is_file($f) && time() - filemtime($f) < CUPO_TTL && cupoServir($f)) exit;\n        cupoCapturar($f, 404);\n    }\n")
# buscarCerca: antes, dos subconsultas con LIKE sobre todas las ofertas por cada tienda; ahora la marca se casa en PHP
ini = b.index("    $tc = qcc(\"SELECT * FROM (SELECT t.id, t.nombre, t.clave,")
fin = b.index("    $ya = [];\n    foreach ($locs as $l) if (!empty($l['centro_id']))", ini)
if fin - ini > 2200 or b.count("$tc = qcc(") != 1: sys.exit('No cuadra buscarCerca')
b = b[:ini] + """    // (se casa en PHP: la primera oferta cuya marca es igual o es el principio del nombre de la tienda)
    $exactas = $prefijos = [];
    foreach (qcc("SELECT o.marca_clave k, o.marca m FROM ofertas o WHERE o.status = 'activa' AND o.marca_clave IS NOT NULL AND " . condCerca() . " ORDER BY o.id") as $i => $o) {
        if (!isset($exactas[$o['k']])) $exactas[$o['k']] = [$i, (string)$o['k'], $o['m']];
        $kl = strtolower($o['k']);
        if (strlen($kl) >= 4 && !isset($prefijos[$kl])) $prefijos[$kl] = [$i, (string)$o['k'], $o['m']];
    }
    $tc = [];
    foreach (qcc("SELECT t.id, t.nombre, t.clave, c.id AS cid, c.nombre AS c_nombre, c.slug AS c_slug, c.ciudad AS c_ciudad, c.lat, c.lng, c.direccion, c.cp, c.localidad, c.provincia
                  FROM tiendas t JOIN centros c ON c.id = t.centro_id
                  WHERE t.activa = 1 AND " . CC_PUB . " AND c.lat BETWEEN :a1 AND :a2 AND c.lng BETWEEN :o1 AND :o2",
                 [':a1' => $lat - $dLat, ':a2' => $lat + $dLat, ':o1' => $lng - $dLng, ':o2' => $lng + $dLng]) as $t) {
        $k = (string)$t['clave'];
        $mejor = $exactas[$k] ?? null;
        for ($kl = strtolower($k), $n = strlen($kl); $n >= 4; $n--) {
            $x = $prefijos[substr($kl, 0, $n)] ?? null;
            if ($x && (!$mejor || $x[0] < $mejor[0])) $mejor = $x;
        }
        if (!$mejor) continue;
        $t['mk'] = $mejor[1]; $t['mnom'] = $mejor[2];
        $tc[] = $t;
        if (count($tc) >= 3000) break;
    }
""" + b[fin:]

# bases de datos bloqueadas: esperar menos y no repetir
for fn, cual, var in (('q', 'cupones', '$db'), ('qc', 'chollos', '$db'), ('qcc', 'centros', '$db')):
    cab = "function " + fn + "($sql, $params = []) {\n"
    if b.count(cab) != 1: sys.exit('No cuadra ' + fn)
    i = b.index(cab); j = b.index("\n}\n", i); t = b[i:j]
    t = uno(t, cab, cab + "    if (cupoBloqueada('" + cual + "')) return [];\n")
    t = uno(t, "    if (!$st) return [];\n", "    if (!$st) { cupoFallo($db, '" + cual + "'); return []; }\n")
    t = uno(t, "    $r = $st->execute();\n", "    $r = @$st->execute();\n    if (!$r) cupoFallo($db, '" + cual + "');\n")
    b = b[:i] + t + b[j:]
if b.count('busyTimeout(3000)') != 3: sys.exit('No cuadra busyTimeout')
b = b.replace('busyTimeout(3000)', 'busyTimeout(1000)')

b = "<?php\n// Páginas de la web. Se carga desde index.php (ahí están la configuración y la caché).\nif (!defined('CUPO_FRENTE')) { http_response_code(404); exit; }\n" + b
nl = '\r\n' if crlf else '\n'
for n, t in (('index.php', a + f), ('web.php', b)):
    open(f'{dst}/{n}', 'w', encoding='utf-8', newline='').write(t.replace('\n', nl))
print('parche aplicado')
