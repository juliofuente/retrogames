<?php
// =====================================================================
//  Muestras gratis y sorteos -> promos.db (la leen /muestras-gratis y /sorteos de web.php)
//  Fuentes: páginas oficiales de las marcas (promos_fuentes.json) y las muestras gratis de Chollometro.
//  Lo llama daemon.php (tarea "promos"). A mano: promos.php  ·  promos.php?forzar=1 repasa todo sin esperar.
//  Se guardan datos (marca, premio, fechas, enlace oficial), no los textos ni las fotos de otras webs.
// =====================================================================
error_reporting(E_ERROR | E_PARSE);
date_default_timezone_set('Europe/Madrid');
mb_internal_encoding('UTF-8');
header('Content-Type: text/html; charset=UTF-8');
header('X-Robots-Tag: noindex, nofollow');

const PR_CADA_FICHA   = 20;      // horas entre revisiones de cada página oficial
const PR_CADA_LISTA   = 12;      // horas entre lecturas de cada listado
const PR_DETALLES     = 6;       // fichas nuevas de Chollometro por llamada
const PR_FALLOS_MAX   = 3;       // tras N revisiones seguidas con 404/410 se da por terminada
const PR_DIAS_SIN_FIN = 45;      // una muestra sin fecha de fin que solo viene de Chollometro se retira a los N días

$SEG = max(5, min(120, (int)($_GET['segundos'] ?? 25)));
$FIN = microtime(true) + $SEG;
$FORZAR = !empty($_GET['forzar']) && (int)@filemtime(__DIR__ . '/promos.forzado') < time() - 600;   // como mucho cada 10 min
if ($FORZAR) @touch(__DIR__ . '/promos.forzado');

function quedaTiempo() { return microtime(true) < $GLOBALS['FIN']; }
function out($t) { echo $t, "<br>\n"; @flush(); }
function limpio($t) { return trim(preg_replace('/\s+/u', ' ', html_entity_decode((string)$t, ENT_QUOTES, 'UTF-8'))); }
function slugify($t) {
    $t = strtr(mb_strtolower(trim((string)$t)), ['á'=>'a','à'=>'a','ä'=>'a','é'=>'e','è'=>'e','ë'=>'e','í'=>'i','ï'=>'i','ó'=>'o','ò'=>'o','ö'=>'o','ú'=>'u','ü'=>'u','ñ'=>'n','ç'=>'c',"'"=>'','’'=>'']);
    return trim(substr(trim(preg_replace('/[^a-z0-9]+/', '-', $t), '-'), 0, 80), '-');
}

function http($url) {
    if (function_exists('prueba_http')) return prueba_http($url);
    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 5, CURLOPT_TIMEOUT => 12, CURLOPT_CONNECTTIMEOUT => 6, CURLOPT_ENCODING => '',
        CURLOPT_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS, CURLOPT_REDIR_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS,
        CURLOPT_USERAGENT => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
        CURLOPT_HTTPHEADER => ['Accept-Language: es-ES,es;q=0.9']]);
    $h = curl_exec($ch);
    $r = ['html' => (string)$h, 'code' => (int)curl_getinfo($ch, CURLINFO_HTTP_CODE)];
    usleep(800000);
    return $r;
}
// ¿Deja el robots.txt de la web leer esta dirección? (reglas de "User-agent: *")
function permitido($url) {
    static $memo = [];
    $p = parse_url($url);
    if (empty($p['host'])) return false;
    $raiz = ($p['scheme'] ?? 'https') . '://' . $p['host'];
    if (!isset($memo[$raiz])) {
        $memo[$raiz] = [];
        $r = http($raiz . '/robots.txt');
        if ($r['code'] === 200 && stripos($r['html'], '<html') === false) {
            $para = false; $enReglas = true;
            foreach (preg_split('/\r?\n/', $r['html']) as $l) {
                $l = trim(preg_replace('/#.*/', '', $l));
                if (!preg_match('/^(user-agent|allow|disallow)\s*:\s*(.*)$/i', $l, $m)) continue;
                if (strtolower($m[1]) === 'user-agent') { if ($enReglas) $para = false; $enReglas = false; if (trim($m[2]) === '*') $para = true; continue; }
                $enReglas = true;
                if ($para && $m[2] !== '') $memo[$raiz][] = [strtolower($m[1]) === 'allow', $m[2]];
            }
        }
    }
    $ruta = ($p['path'] ?? '/') . (isset($p['query']) ? '?' . $p['query'] : '');
    $mejor = -1; $ok = true;
    foreach ($memo[$raiz] as [$allow, $regla]) {
        $re = '#^' . str_replace(['\*', '\$'], ['.*', '$'], preg_quote($regla, '#')) . '#';
        if (preg_match($re, $ruta) && (strlen($regla) > $mejor || (strlen($regla) === $mejor && $allow))) { $mejor = strlen($regla); $ok = $allow; }
    }
    return $ok;
}
function dom($html) {
    libxml_use_internal_errors(true);
    $d = new DOMDocument();
    $d->loadHTML('<?xml encoding="UTF-8">' . ($html !== '' ? $html : '<p></p>'));
    libxml_clear_errors();
    return $d;
}
function absUrl($href, $base) {
    $href = trim(html_entity_decode((string)$href));
    if ($href === '' || $href[0] === '#' || preg_match('#^(mailto|tel|javascript|data):#i', $href)) return '';
    if (preg_match('#^https?://#i', $href)) return strtok($href, '#');
    $p = parse_url($base); $raiz = $p['scheme'] . '://' . $p['host'];
    if (strpos($href, '//') === 0) return $p['scheme'] . ':' . strtok($href, '#');
    if ($href[0] === '/') return $raiz . strtok($href, '#');
    return $raiz . preg_replace('#/[^/]*$#', '/', $p['path'] ?? '/') . strtok($href, '#');
}

// Plazo de un texto -> [desde, hasta] (Ymd o null). Solo vale lo que dice claramente que es un plazo.
function plazo($txt) {
    $M = ['enero'=>1,'febrero'=>2,'marzo'=>3,'abril'=>4,'mayo'=>5,'junio'=>6,'julio'=>7,'agosto'=>8,'septiembre'=>9,'setiembre'=>9,'octubre'=>10,'noviembre'=>11,'diciembre'=>12];
    $mes = implode('|', array_keys($M));
    $dia = '(?:(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo),?\s+)?(?:d[ií]a\s+)?';
    $F = "$dia(?:\\d{1,2}[\\/.-]\\d{1,2}[\\/.-](?:20)?\\d{2}|\\d{1,2}\\s+de\\s+(?:$mes)(?:\\s+(?:de\\s+|del\\s+)?20\\d{2})?)";
    $lee = function ($s) use ($M, $mes) {   // -> [Ymd, ¿llevaba año?]
        if (preg_match('#(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})#', $s, $m)) { $a = (int)$m[3] + (strlen($m[3]) == 2 ? 2000 : 0); return checkdate((int)$m[2], (int)$m[1], $a) ? [$a * 10000 + $m[2] * 100 + $m[1], true] : null; }
        if (preg_match("/(\\d{1,2})\\s+de\\s+($mes)(?:\\s+(?:de\\s+|del\\s+)?(20\\d{2}))?/iu", $s, $m)) {
            $a = (int)($m[3] ?? 0) ?: (int)date('Y'); $me = $M[mb_strtolower($m[2])];
            return checkdate($me, (int)$m[1], $a) ? [$a * 10000 + $me * 100 + (int)$m[1], !empty($m[3])] : null;
        }
        return null;
    };
    $txt = limpio($txt);
    $hora = '(?:,?\s*(?:a\s+las\s+)?\d{1,2}[:.]\d{2}(?::\d{2})?\s*(?:h(?:oras)?\.?)?)?';
    $d = $h = null;
    if (preg_match("/\\b(?:del?|desde(?:\\s+el)?|entre\\s+el)\\s+($F)$hora\\s*,?\\s*(?:al|a|hasta(?:\\s+el)?|y(?:\\s+el)?)\\s+($F)/iu", $txt, $m)) { $d = $lee($m[1]); $h = $lee($m[2]); }
    elseif (preg_match("/\\bdel\\s+(\\d{1,2})\\s+al\\s+(\\d{1,2}\\s+de\\s+(?:$mes)(?:\\s+(?:de\\s+|del\\s+)?20\\d{2})?)/iu", $txt, $m)) { $h = $lee($m[2]); if ($h) $d = [intdiv($h[0], 100) * 100 + (int)$m[1], $h[1]]; }
    elseif (preg_match("/\\b(?:hasta|finaliza(?:r[aá])?|termina(?:r[aá])?|v[aá]lid[oa]\\s+hasta|fecha\\s+(?:l[ií]mite|fin)[^.]{0,20}?)\\s*:?\\s*(?:el\\s+)?($F)/iu", $txt, $m)) $h = $lee($m[1]);
    if (!$h) return [null, null];
    // sin año: "hasta el 5 de enero" leído en diciembre es del año que viene
    if (!$h[1] && $h[0] < (int)date('Ymd', strtotime('-150 days'))) $h[0] += 10000;
    if ($d && $d[0] > $h[0]) $d[0] -= 10000;
    return [$d ? $d[0] : null, $h[0]];
}

// ---------------------------------------------------------------------
// BASE DE DATOS
// ---------------------------------------------------------------------
$lock = fopen(__DIR__ . '/promos.lock', 'c');
if (!flock($lock, LOCK_EX | LOCK_NB)) { echo 'Ocupado: ya hay otra revisión en marcha'; exit; }
$db = new SQLite3(__DIR__ . '/promos.db');
$db->busyTimeout(5000);
$db->exec("CREATE TABLE IF NOT EXISTS promos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    clave TEXT UNIQUE,            -- identifica la promoción en su fuente
    tipo TEXT,                    -- 'muestra' o 'sorteo'
    slug TEXT, marca TEXT, titulo TEXT,
    premio TEXT, como TEXT,       -- qué se consigue y cómo se participa
    requisitos TEXT,              -- edad, límites…
    compra INTEGER,               -- 1 = exige comprar, 0 = no, NULL = no consta
    ambito TEXT,                  -- 'España', 'Tenerife'… NULL = no consta
    categoria TEXT, ganadores INTEGER,
    desde NUMERIC, hasta NUMERIC, -- Ymd o NULL
    url TEXT, url_bases TEXT,
    fuente TEXT,                  -- 'oficial', 'listado' o 'chollometro'
    status TEXT DEFAULT 'activa', -- 'activa', 'terminada' u 'oculta' (ponla a mano para que no salga nunca)
    fallos INTEGER DEFAULT 0, revisar TEXT,
    fecha_alta NUMERIC, fecha_visto NUMERIC, fecha_revision NUMERIC DEFAULT 0)");
$db->exec("CREATE INDEX IF NOT EXISTS idx_promos ON promos(tipo, status, hasta)");
$db->exec("CREATE TABLE IF NOT EXISTS vistos (url TEXT PRIMARY KEY, fecha NUMERIC)");
$db->exec("CREATE TABLE IF NOT EXISTS meta (clave TEXT PRIMARY KEY, valor TEXT)");

function ej($sql, $p = []) {
    global $db;
    $st = $db->prepare($sql);
    if (!$st) { out('⚠ ' . htmlspecialchars($db->lastErrorMsg())); return false; }
    foreach ($p as $k => $v) $st->bindValue($k, $v);
    return $st->execute();
}
function meta($k) { $r = ej('SELECT valor FROM meta WHERE clave = :k', [':k' => $k]); $x = $r ? $r->fetchArray(SQLITE3_NUM) : null; return $x ? $x[0] : null; }
function ponMeta($k, $v) { ej('INSERT OR REPLACE INTO meta VALUES (:k, :v)', [':k' => $k, ':v' => $v]); }

const PR_CAMPOS = ['tipo','slug','marca','titulo','premio','como','requisitos','compra','ambito','categoria','ganadores','desde','hasta','url','url_bases','fuente'];
function guardar($p) {
    $hoy = (int)date('Ymd');
    $p += array_fill_keys(PR_CAMPOS, null);
    $p['slug'] = slugify($p['titulo']);
    $par = [':clave' => $p['clave'], ':hoy' => $hoy, ':ahora' => time()];
    foreach (PR_CAMPOS as $c) $par[":$c"] = $p[$c];
    $set = implode(', ', array_map(function ($c) { return "$c = excluded.$c"; }, PR_CAMPOS));
    ej('INSERT INTO promos (clave, ' . implode(', ', PR_CAMPOS) . ', fecha_alta, fecha_visto) VALUES (:clave, :' . implode(', :', PR_CAMPOS) . ", :hoy, :ahora)
        ON CONFLICT(clave) DO UPDATE SET $set, fecha_visto = excluded.fecha_visto,
        status = CASE WHEN status = 'terminada' AND fallos < " . PR_FALLOS_MAX . " THEN 'activa' ELSE status END", $par);
}

$hoy = (int)date('Ymd');
$F = json_decode((string)@file_get_contents(__DIR__ . '/promos_fuentes.json'), true);
if (!is_array($F)) out('⚠ promos_fuentes.json no se puede leer: solo se revisa lo que ya hay');

// ---------------------------------------------------------------------
// 1. Promociones escritas en promos_fuentes.json (páginas oficiales)
// ---------------------------------------------------------------------
if (is_array($F)) {
    $claves = [];
    foreach ($F['promos'] ?? [] as $x) {
        if (empty($x['titulo']) || empty($x['url']) || !in_array($x['tipo'] ?? '', ['muestra', 'sorteo'], true) || !preg_match('#^https?://#i', $x['url'])) { out('⚠ Ficha incompleta en promos_fuentes.json: ' . htmlspecialchars($x['titulo'] ?? '(sin título)')); continue; }
        $x['clave'] = 'oficial|' . $x['url'] . '|' . slugify($x['titulo']);
        $x['fuente'] = 'oficial';
        $x['compra'] = isset($x['compra']) ? (int)(bool)$x['compra'] : null;
        guardar($x);
        $claves[] = "'" . SQLite3::escapeString($x['clave']) . "'";
    }
    // las que has quitado del fichero dejan de salir
    $db->exec("UPDATE promos SET status = 'terminada' WHERE fuente = 'oficial' AND status = 'activa'" . ($claves ? ' AND clave NOT IN (' . implode(',', $claves) . ')' : ''));
}

// ---------------------------------------------------------------------
// 2. Listados oficiales: enlaces cuyo texto dice el plazo ("SORTEO X (Del 01/02/2027 al 05/02/2027)")
// ---------------------------------------------------------------------
foreach (is_array($F) ? ($F['listados'] ?? []) : [] as $l) {
    if (empty($l['url']) || empty($l['marca'])) continue;
    $k = 'lista|' . $l['url'];
    if (!$FORZAR && (int)meta($k) > time() - PR_CADA_LISTA * 3600) continue;
    if (!quedaTiempo()) break;
    if (!permitido($l['url'])) { out('· ' . htmlspecialchars($l['marca']) . ': su robots.txt no permite leer el listado'); ponMeta($k, time()); continue; }
    $r = http($l['url']);
    ponMeta($k, time());
    if ($r['code'] !== 200) { out('· ' . htmlspecialchars($l['marca']) . ': HTTP ' . $r['code']); continue; }
    $n = 0;
    foreach ((new DOMXPath(dom($r['html'])))->query('//a[@href]') as $a) {
        $t = limpio($a->textContent);
        if (mb_strlen($t) < 12 || mb_strlen($t) > 300 || !preg_match('/sorteo|concurso|muestra/iu', $t)) continue;
        [$d, $h] = plazo($t);
        $u = absUrl($a->getAttribute('href'), $l['url']);
        if (!$h || !$u || $h < $hoy || $h > (int)date('Ymd', strtotime('+1 year')) || ($d && $d > (int)date('Ymd', strtotime('+7 days')))) continue;
        $nom = trim(preg_replace('/\s*\(?\s*\bdel?\s+\d.*$/iu', '', $t), " -–:");
        if ($nom === mb_strtoupper($nom)) $nom = mb_convert_case($nom, MB_CASE_TITLE);
        guardar(['clave' => 'listado|' . $u . '|' . $h, 'tipo' => preg_match('/muestra/iu', $t) ? 'muestra' : 'sorteo', 'marca' => $l['marca'],
                 'titulo' => mb_substr($nom, 0, 140), 'desde' => $d, 'hasta' => $h, 'url' => $l['participar'] ?? $l['url'], 'url_bases' => $u,
                 'ambito' => $l['ambito'] ?? null, 'categoria' => $l['categoria'] ?? null, 'fuente' => 'listado']);
        $n++;
    }
    out('✔ ' . htmlspecialchars($l['marca']) . ": $n en plazo");
}

// ---------------------------------------------------------------------
// 3. Chollometro: categoría de muestras gratis (solo muestras físicas; fuera juegos, apps, pruebas de suscripción…)
// ---------------------------------------------------------------------
function extraerBloque($t, $ini) {
    $nivel = 0; $cad = false; $esc = false; $len = strlen($t);
    for ($i = $ini; $i < $len; $i++) {
        $c = $t[$i];
        if ($cad) { if ($esc) $esc = false; elseif ($c === '\\') $esc = true; elseif ($c === '"') $cad = false; continue; }
        if ($c === '"') $cad = true;
        elseif ($c === '{') $nivel++;
        elseif ($c === '}' && --$nivel === 0) return substr($t, $ini, $i - $ini + 1);
    }
    return null;
}
// objeto JSON de la oferta principal: el más interno que contiene su threadId y trae "isLocal" y "merchant"
function hiloPrincipal($h, $id) {
    foreach (['"threadId":"' . $id . '"', '"threadId":' . $id . ','] as $marca) {
        $pos = 0;
        while (($i = strpos($h, $marca, $pos)) !== false) {
            $pos = $i + 1; $j = $i;
            for ($n = 0; $n < 300 && $j > 0; $n++) {
                $j = strrpos(substr($h, 0, $j), '{');
                if ($j === false) break;
                $b = extraerBloque($h, $j);
                if ($b === null || $j + strlen($b) <= $i) continue;
                $d = json_decode($b, true);
                if (is_array($d) && array_key_exists('isLocal', $d) && isset($d['merchant'])) return $d;
                if (strlen($b) > 400000) break;
            }
        }
    }
    return null;
}
function esMuestraFisica($titulo, $desc) {
    if (preg_match('/\b(juegos?|videojuegos?|app|apps|aplicaci[oó]n|vpn|e-?books?|audiolibros?|suscripci[oó]n|mes(?:es)?|streaming|software|licencia|e-?sim|cr[eé]ditos?|cursos?|steam|epic|gog|playstation|xbox|nintendo|switch|gemini|chatgpt|spotify|apple tv|prime|dlc|gb|tb|pdf|nube|cup[oó]n|descuento|entradas?|desayuno|env[ií]o gratis|reembolso|por la compra|al comprar)\b/iu', $titulo)) return false;
    if (preg_match('/\bmuestras?\b/iu', $titulo)) return true;
    return preg_match('/\bgratis\b/iu', $titulo) && preg_match('/muestras?\s+(?:gratuitas?|gratis)|recib\w+\s+(?:una\s+|tu\s+|la\s+)?muestra|(?:a|en)\s+(?:tu\s+)?(?:casa|domicilio)/iu', $desc);
}
if (!empty($F['chollometro']) && quedaTiempo()) {
    if ($FORZAR || (int)meta('chollometro') < time() - 3 * 3600) {
        $r = http('https://www.chollometro.com/categorias/muestras-gratis');
        ponMeta('chollometro', time());
        $n = 0;
        if ($r['code'] === 200) {
            foreach ((new DOMXPath(dom($r['html'])))->query("//a[contains(@class,'thread-title') or contains(@class,'thread-link')]") as $a) {
                $u = absUrl($a->getAttribute('href'), 'https://www.chollometro.com/');
                if (!preg_match('#^https://www\.chollometro\.com/ofertas/[a-z0-9-]+-\d+$#', $u)) continue;
                ej('INSERT OR IGNORE INTO vistos (url, fecha) VALUES (:u, 0)', [':u' => $u]);
                $n++;
            }
            // si no hay enlaces en el HTML, van dentro del JSON de la página
            if (!$n && preg_match_all('#https:\\\\?/\\\\?/www\.chollometro\.com\\\\?/ofertas\\\\?/([a-z0-9-]+-\d+)#', $r['html'], $m)) {
                foreach (array_unique($m[1]) as $sl) { ej('INSERT OR IGNORE INTO vistos (url, fecha) VALUES (:u, 0)', [':u' => 'https://www.chollometro.com/ofertas/' . $sl]); $n++; }
            }
            if (!$n && preg_match_all('#href="(?:https://www\.chollometro\.com)?/ofertas/([a-z0-9-]+-\d+)#', $r['html'], $m)) {
                foreach (array_unique($m[1]) as $sl) { ej('INSERT OR IGNORE INTO vistos (url, fecha) VALUES (:u, 0)', [':u' => 'https://www.chollometro.com/ofertas/' . $sl]); $n++; }
            }
            if (!$n) out('⚠ Chollometro: página de ' . strlen($r['html']) . ' bytes sin enlaces; título: ' . htmlspecialchars(mb_substr(limpio(preg_match('#<title>(.*?)</title>#s', $r['html'], $m) ? $m[1] : ''), 0, 80)));
        }
        out("✔ Chollometro: HTTP {$r['code']}, $n ofertas en la categoría de muestras");
    }
    for ($i = 0; $i < PR_DETALLES && quedaTiempo() && ($u = $db->querySingle('SELECT url FROM vistos WHERE fecha = 0 ORDER BY url DESC LIMIT 1')); $i++) {
        $r = http($u);
        ej('UPDATE vistos SET fecha = :t WHERE url = :u', [':t' => time(), ':u' => $u]);
        if ($r['code'] !== 200 || !preg_match('/-(\d+)$/', $u, $m) || !($x = hiloPrincipal($r['html'], $m[1]))) continue;
        $tit = limpio($x['title'] ?? '');
        $desc = preg_match('/"preparedHtmlDescription"\s*:\s*"((?:[^"\\\\]|\\\\.)*)"/s', $r['html'], $mm) ? limpio(strip_tags(str_replace('<', ' <', (string)json_decode('"' . $mm[1] . '"')))) : '';
        if ($tit === '' || !empty($x['isExpired']) || (($x['status'] ?? '') !== '' && $x['status'] !== 'Activated') || (float)($x['price'] ?? 0) > 0 || !esMuestraFisica($tit, $desc)) continue;
        $marca = limpio($x['merchant']['merchantName'] ?? '');
        $hasta = !empty($x['endDate']['timestamp']) ? (int)date('Ymd', (int)$x['endDate']['timestamp']) : plazo($desc)[1];
        if ($hasta && $hasta < $hoy) continue;
        $dest = (string)($x['link'] ?? '');
        $oficial = preg_match('#^https?://#i', $dest) && !preg_match('#//([a-z0-9-]+\.)*chollometro\.#i', $dest) ? $dest : $u;
        guardar(['clave' => 'chollometro|' . $m[1], 'tipo' => 'muestra', 'marca' => $marca ?: null, 'titulo' => mb_substr($tit, 0, 140), 'hasta' => $hasta,
                 'url' => $oficial, 'compra' => null, 'fuente' => 'chollometro']);
        out('· Muestra: ' . htmlspecialchars($tit));
    }
    $db->exec('DELETE FROM vistos WHERE fecha > 0 AND fecha < ' . (time() - 120 * 86400));
}

// ---------------------------------------------------------------------
// 4. Revisión: ¿sigue viva la página oficial?
// ---------------------------------------------------------------------
$rev = 0;
while (quedaTiempo()) {
    $p = $db->querySingle("SELECT * FROM promos WHERE status = 'activa' AND fuente IN ('oficial', 'chollometro') AND (hasta IS NULL OR hasta >= $hoy) AND fecha_revision < " . (time() - ($FORZAR ? 60 : PR_CADA_FICHA * 3600)) . ' ORDER BY fecha_revision LIMIT 1', true);
    if (!$p) break;
    $fallos = (int)$p['fallos']; $aviso = null;
    if (permitido($p['url'])) {
        $r = http($p['url']);
        if (in_array($r['code'], [404, 410], true)) $fallos++;
        elseif ($r['code'] === 200) {
            $fallos = 0;
            $t = limpio(strip_tags(preg_replace('#<(script|style)\b.*?</\1>#is', ' ', $r['html'])));
            if (preg_match('/(promoci[oó]n|sorteo|concurso|campa[ñn]a|oferta|muestras?)[^.]{0,40}\b(ha\s+finalizado|finalizad[oa]s?|ha\s+terminado|agotad[oa]s?|ya\s+no\s+est[aá]n?\s+disponible)/iu', $t, $m)) $aviso = 'La página dice: «' . mb_substr($m[0], 0, 90) . '»';
        }   // 403, 500 o sin respuesta: puede ser un bloqueo puntual, no cuenta
    }
    ej('UPDATE promos SET fecha_revision = :t, fallos = :f, revisar = :r, status = CASE WHEN :f2 >= ' . PR_FALLOS_MAX . " THEN 'terminada' ELSE status END WHERE id = :id",
       [':t' => time(), ':f' => $fallos, ':r' => $aviso, ':f2' => $fallos, ':id' => $p['id']]);
    $rev++;
}

// ---------------------------------------------------------------------
// 5. Caducidad y resumen
// ---------------------------------------------------------------------
$db->exec("UPDATE promos SET status = 'terminada' WHERE status = 'activa' AND hasta IS NOT NULL AND hasta < $hoy");
$db->exec("UPDATE promos SET status = 'terminada' WHERE status = 'activa' AND fuente = 'chollometro' AND hasta IS NULL AND fecha_alta < " . (int)date('Ymd', strtotime('-' . PR_DIAS_SIN_FIN . ' days')));
$n = $db->querySingle("SELECT SUM(tipo = 'muestra') m, SUM(tipo = 'sorteo') s FROM promos WHERE status = 'activa'", true);
$av = $db->query("SELECT titulo, revisar FROM promos WHERE status = 'activa' AND revisar IS NOT NULL");
while ($x = $av->fetchArray(SQLITE3_ASSOC)) out('⚠ Mira esta: ' . htmlspecialchars($x['titulo'] . ' — ' . $x['revisar']));
$pend = !empty($F['chollometro']) ? (int)$db->querySingle('SELECT COUNT(*) FROM vistos WHERE fecha = 0') : 0;
echo 'Estado: ' . (int)$n['m'] . ' muestras y ' . (int)$n['s'] . " sorteos activos, $rev páginas revisadas" . ($pend ? ". Continuando: $pend en cola" : '');
