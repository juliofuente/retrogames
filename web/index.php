<?php
/**
 * Web de ofertas de Nintendo Switch / Switch 2 (eShop) y PS5 / PS4 (PlayStation Store), España. PHP 8 + SQLite.
 *
 *   /                      listado con filtros
 *   /juego/titulo-ID       ficha
 *   /genero/x  /edad/7  /jugadores/4  /precio/10  /switch  /switch-2
 *   /rss  /rss/ofertas  /rss/demos   novedades en RSS (admite los mismos filtros y ?n=200)
 *   /ps5  /ps4  /ps5/genero/x ...  /ps5/rss   lo mismo para PlayStation
 *   /json                  listado en JSON (admite los mismos filtros)
 *   /sitemap.xml  /robots.txt
 *   /cron?clave=XXXX       actualizar (llamar cada 3 minutos)
 *   /cron?clave=XXXX&mode=startup   carga inicial: se recarga sola hasta terminar
 *
 * Las claves van en config.local.php, no aquí.
 */

foreach (['pdo_sqlite', 'curl', 'mbstring'] as $ext) {
    if (!extension_loaded($ext)) {
        http_response_code(500);
        exit("Falta la extensión de PHP: $ext");
    }
}

$CFG = [
    'nombre'          => 'Ofertas Switch',
    'dominio'         => '',        // https://midominio.es (vacío = el que se use al entrar)
    'clave_cron'      => '',        // obligatoria para poder lanzar el cron
    'igdb_id'         => '',        // Client ID de dev.twitch.tv
    'igdb_secret'     => '',        // Client Secret
    'youtube_key'     => '',        // opcional: tráilers que falten en IGDB
    'youtube_por_dia' => 90,        // cada búsqueda gasta mucha cuota
    'rank_max'        => 5000,      // solo juegos en el top N de descargas; 0 = todos
    'horas_sync'      => 3,         // cada cuánto se relee el listado de ofertas
    'segundos'        => 40,        // tiempo máximo de trabajo por llamada
    'excluir'         => ['hentai', 'waifu', 'ecchi', 'sexy'],
    'por_pagina'      => 48,
    'dir_datos'       => __DIR__ . '/datos-switch',
    'ps'              => true,      // ofertas de PS5 y PS4; false para quitarlas
    'ps_max'          => 4000,      // hasta qué puesto de la lista de ofertas se lee
    'ps_horas_sync'   => 6,
    // Direcciones (no hace falta tocarlas)
    'ps_categoria'    => '3f772501-f6f8-49b7-abac-874a88ca4897', // "Todas las ofertas"
    'ps_hash'         => '9845afc0dbaab4965f6563fffc703f588c8e76792000e8610843b8d3ee9c4c09',
    'url_ps_api'      => 'https://web.np.playstation.com/api/graphql/v1/op',
    'url_ps_web'      => 'https://store.playstation.com/es-es',
    'url_buscador'    => 'https://searching.nintendo-europe.com/es/select',
    'url_precios'     => 'https://api.ec.nintendo.com/v1/price',
    'url_token'       => 'https://id.twitch.tv/oauth2/token',
    'url_igdb'        => 'https://api.igdb.com/v4/games',
    'url_youtube'     => 'https://www.googleapis.com/youtube/v3/search',
];
if (is_file(__DIR__ . '/config.local.php')) {
    $CFG = array_merge($CFG, (array) require __DIR__ . '/config.local.php');
}

/* ---------------------------------------------------------------- base */

function db(): PDO
{
    global $CFG;
    static $db = null;
    if ($db) return $db;
    $dir = $CFG['dir_datos'];
    if (!is_dir($dir)) mkdir($dir, 0755, true);
    // Que nadie pueda descargarse la base de datos
    if (!is_file("$dir/.htaccess")) file_put_contents("$dir/.htaccess", "Require all denied\n");
    $db = new PDO("sqlite:$dir/switch.sqlite", null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $db->exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;');
    $db->exec("
    CREATE TABLE IF NOT EXISTS juegos (
        id TEXT PRIMARY KEY, titulo TEXT, url TEXT, consola INTEGER, editor TEXT,
        resumen TEXT, imagen TEXT, imagen_cuadrada TEXT, generos TEXT, idiomas TEXT,
        jugadores_min INTEGER, jugadores_max INTEGER, edad INTEGER, lanzamiento TEXT,
        ranking INTEGER, nsuids TEXT,
        precio REAL, precio_oferta REAL, descuento INTEGER, oferta_fin TEXT,
        precio_ts INTEGER DEFAULT 0, visto_ts INTEGER DEFAULT 0, activa INTEGER DEFAULT 1,
        nota REAL, nota_votos INTEGER, nota_critica REAL, igdb_id INTEGER, igdb_nombre TEXT,
        trailer TEXT, trailer_origen TEXT, ficha_ts INTEGER DEFAULT 0, youtube_ts INTEGER DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS i_activa ON juegos(activa, ranking);
    CREATE TABLE IF NOT EXISTS historial (id TEXT, dia TEXT, precio REAL, PRIMARY KEY (id, dia));
    CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);");
    actualizarBd($db);
    return $db;
}

/** Géneros que la PlayStation Store e IGDB llaman de distinta forma */
const IGUALES = ['Deporte' => 'Deportes', 'Puzzle' => 'Puzle', 'Puzles' => 'Puzle', 'Shooter' => 'Juegos de disparos', 'Simulador' => 'Simulación'];

/** Añade a una BD anterior lo que le falte, sin perder datos */
function actualizarBd(PDO $db): void
{
    $v = (int) $db->query('PRAGMA user_version')->fetchColumn();
    if ($v >= 5) return;
    $col = function (string $c) use ($db) {
        try {
            $db->exec("ALTER TABLE juegos ADD COLUMN $c");
        } catch (PDOException $e) {
            // Ya existe, o la acaba de añadir otra visita
        }
    };
    if ($v < 1) {
        $col('demo INTEGER DEFAULT 0');
        $db->exec("DELETE FROM meta WHERE k='sync'"); // el próximo cron trae ya las demos
    }
    if ($v < 2) {
        // Fechas de inicio. precio_ts=0 para que el próximo cron lea el inicio de cada oferta
        $col('oferta_inicio TEXT');
        $col('demo_desde TEXT');
        $db->exec("UPDATE juegos SET precio_ts=0;
            INSERT OR IGNORE INTO meta SELECT 'demos_base', 1 WHERE EXISTS (SELECT 1 FROM juegos WHERE demo=1)");
    }
    if ($v < 3) {
        // Último cambio de la ficha en Nintendo; se relee el listado en el próximo cron
        $col('cambio TEXT');
        $db->exec("DELETE FROM meta WHERE k='sync'");
    }
    // Versión 4: PlayStation. ref = identificador del producto en su tienda
    $col('ref TEXT');
    $col('detalle_ts INTEGER DEFAULT 0');
    $db->exec('CREATE UNIQUE INDEX IF NOT EXISTS i_ref ON juegos(ref); CREATE INDEX IF NOT EXISTS i_igdb ON juegos(igdb_id); PRAGMA user_version=5;');
    if ($v === 4) {
        // Versión 5: géneros sin repetir y fichas de PlayStation que se quedaron sin edad
        $db->exec("UPDATE juegos SET detalle_ts=0 WHERE ref IS NOT NULL AND edad IS NULL");
        foreach (IGUALES as $de => $a) $db->exec("UPDATE juegos SET generos=trim(replace('|'||generos||'|', '|$de|', '|$a|'), '|') WHERE ref IS NOT NULL AND instr('|'||generos||'|', '|$de|')");
    }
}

function meta(string $k, $v = null)
{
    if ($v === null) {
        $s = db()->prepare('SELECT v FROM meta WHERE k=?');
        $s->execute([$k]);
        $r = $s->fetchColumn();
        return $r === false ? null : $r;
    }
    db()->prepare('INSERT OR REPLACE INTO meta VALUES (?,?)')->execute([$k, (string) $v]);
    return $v;
}

/** Devuelve [código HTTP, JSON decodificado o null, texto] */
function pedir(string $url, ?string $post = null, array $cabeceras = []): array
{
    $c = curl_init($url);
    curl_setopt_array($c, [
        CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 25, CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_ENCODING => '', CURLOPT_HTTPHEADER => $cabeceras,
        CURLOPT_USERAGENT => 'Mozilla/5.0 (compatible; OfertasSwitch/1.0)',
    ]);
    if ($post !== null) curl_setopt($c, CURLOPT_POSTFIELDS, $post);
    $r = curl_exec($c);
    $cod = (int) curl_getinfo($c, CURLINFO_HTTP_CODE);
    if ($r === false) registro('Error de red: ' . curl_error($c));
    return [$cod, is_string($r) ? json_decode($r, true) : null, $r];
}

function registro(string $t): void
{
    echo date('H:i:s') . " $t\n";
}

/* ------------------------------------------------- 1. listado de ofertas */

function sincronizar(): void
{
    global $CFG;
    $ahora = time();
    // Ofertas del top de descargas y, además, todos los juegos con demo
    $of = 'price_has_discount_b:true' . ($CFG['rank_max'] > 0 ? " AND downloads_rank_i:[1 TO {$CFG['rank_max']}]" : '');
    $fq = "type:GAME AND system_type:nintendoswitch* AND (($of) OR demo_availability:true)";
    $campos = 'fs_id,title,url,nsuid_txt,players_from,players_to,age_rating_value,'
        . 'pretty_game_categories_txt,downloads_rank_i,system_names_txt,publisher,excerpt,'
        . 'image_url_h16x9_s,image_url_sq_s,dates_released_dts,language_availability,demo_availability,change_date';

    $ins = db()->prepare('INSERT INTO juegos
        (id,titulo,url,consola,editor,resumen,imagen,imagen_cuadrada,generos,idiomas,
         jugadores_min,jugadores_max,edad,lanzamiento,ranking,nsuids,visto_ts,demo,demo_desde,cambio,activa)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)
        ON CONFLICT(id) DO UPDATE SET titulo=excluded.titulo, url=excluded.url,
         consola=excluded.consola, editor=excluded.editor, resumen=excluded.resumen,
         imagen=excluded.imagen, imagen_cuadrada=excluded.imagen_cuadrada,
         generos=excluded.generos, idiomas=excluded.idiomas,
         jugadores_min=excluded.jugadores_min, jugadores_max=excluded.jugadores_max,
         edad=excluded.edad, lanzamiento=excluded.lanzamiento, ranking=excluded.ranking,
         nsuids=excluded.nsuids, visto_ts=excluded.visto_ts, demo=excluded.demo, cambio=excluded.cambio, activa=1,
         demo_desde=CASE WHEN excluded.demo=0 THEN NULL WHEN juegos.demo=1 THEN juegos.demo_desde ELSE excluded.demo_desde END');

    // Nintendo no dice desde cuándo hay demo: se apunta el día en que aparece. En la primera carga
    // estaban ya todas, así que esas se quedan sin fecha
    $base = (bool) meta('demos_base');
    $filas = 500;
    $inicio = $guardados = 0;
    do {
        [$cod, $j] = pedir($CFG['url_buscador'] . '?' . http_build_query([
            'q' => '*', 'fq' => $fq, 'sort' => 'downloads_rank_i asc, fs_id asc',
            'start' => $inicio, 'rows' => $filas, 'wt' => 'json', 'fl' => $campos,
        ]));
        if ($cod !== 200 || !isset($j['response']['docs'])) {
            registro("Nintendo ha respondido $cod; se reintentará en la próxima llamada");
            return; // sin tocar "activa": un fallo no debe vaciar el listado
        }
        $total = (int) $j['response']['numFound'];
        $docs = $j['response']['docs'];
        db()->beginTransaction();
        foreach ($docs as $d) {
            $demo = !empty($d['demo_availability']);
            if ((empty($d['nsuid_txt']) && !$demo) || excluido($d['title'] ?? '')) continue;
            $fechas = $d['dates_released_dts'] ?? [];
            sort($fechas);
            $ins->execute([
                $d['fs_id'], trim($d['title']), 'https://www.nintendo.com' . $d['url'],
                in_array('Nintendo Switch 2', $d['system_names_txt'] ?? [], true) ? 2 : 1,
                $d['publisher'] ?? '', trim($d['excerpt'] ?? ''),
                $d['image_url_h16x9_s'] ?? $d['image_url_sq_s'] ?? '', $d['image_url_sq_s'] ?? '',
                implode('|', $d['pretty_game_categories_txt'] ?? []),
                implode(', ', $d['language_availability'] ?? []),
                $d['players_from'] ?? 1, $d['players_to'] ?? null,
                isset($d['age_rating_value']) ? (int) $d['age_rating_value'] : null,
                $fechas ? substr($fechas[0], 0, 10) : null,
                $d['downloads_rank_i'] ?? 999999, implode(',', $d['nsuid_txt'] ?? []), $ahora, $demo ? 1 : 0,
                $demo && $base ? gmdate('Y-m-d\TH:i:s\Z', $ahora) : null, $d['change_date'] ?? null,
            ]);
            $guardados++;
        }
        db()->commit();
        $inicio += $filas;
    } while ($docs && $inicio < $total);

    db()->prepare('UPDATE juegos SET activa=0 WHERE ref IS NULL AND visto_ts<?')->execute([$ahora]);
    meta('sync', $ahora);
    meta('demos_base', 1);
    registro("Listado leído: $guardados juegos entre ofertas y demos");
}

function excluido(string $titulo): bool
{
    global $CFG;
    foreach ($CFG['excluir'] as $p) if (mb_stripos($titulo, $p) !== false) return true;
    return false;
}

/* ------------------------------------------- 2. precio real y fin de oferta */

/** El listado mezcla ediciones (precio de una, descuento de otra): aquí se usa el precio por edición. */
function precios(int $limite): bool
{
    global $CFG;
    $s = db()->prepare('SELECT id,nsuids FROM juegos WHERE activa=1 AND ref IS NULL AND precio_ts<? ORDER BY ranking LIMIT 25');
    $act = db()->prepare('UPDATE juegos SET precio=?,precio_oferta=?,descuento=?,oferta_fin=?,oferta_inicio=?,precio_ts=? WHERE id=?');
    // Solo se apunta el precio cuando cambia
    $his = db()->prepare('INSERT OR REPLACE INTO historial SELECT ?,?,CAST(? AS REAL) WHERE NOT EXISTS (
        SELECT 1 FROM (SELECT precio FROM historial WHERE id=? ORDER BY dia DESC LIMIT 1) WHERE precio=CAST(? AS REAL))');
    $n = 0;
    while (time() < $limite) {
        $s->execute([(int) meta('sync')]);
        $juegos = $s->fetchAll();
        if (!$juegos) {
            if ($n) registro("Precios comprobados: $n");
            return true;
        }
        $ids = [];
        foreach ($juegos as $g) foreach (explode(',', $g['nsuids']) as $x) if ($x !== '') $ids[$x] = 1;
        $precio = [];
        foreach (array_chunk(array_keys($ids), 50) as $lote) {
            [$cod, $j] = pedir($CFG['url_precios'] . '?country=ES&lang=es&ids=' . implode(',', $lote));
            if ($cod !== 200 || !isset($j['prices'])) {
                registro("Precios: respuesta $cod; se reintentará");
                return false;
            }
            foreach ($j['prices'] as $p) $precio[(string) $p['title_id']] = $p;
        }
        db()->beginTransaction();
        foreach ($juegos as $g) {
            $mejor = $normal = null;
            foreach (explode(',', $g['nsuids']) as $x) {
                $p = $precio[$x] ?? null;
                if (isset($p['regular_price'])) $normal = min($normal ?? INF, (float) $p['regular_price']['raw_value']);
                if (!isset($p['discount_price'], $p['regular_price'])) continue;
                $of = (float) $p['discount_price']['raw_value'];
                if ($mejor === null || $of < $mejor[1]) {
                    $re = (float) $p['regular_price']['raw_value'];
                    $mejor = [$re, $of, $re > 0 ? (int) round(100 - $of * 100 / $re) : 0,
                        $p['discount_price']['end_datetime'] ?? null, $p['discount_price']['start_datetime'] ?? null];
                }
            }
            $act->execute([...($mejor ?? [$normal, null, null, null, null]), time(), $g['id']]);
            if ($mejor) $his->execute([$g['id'], date('Y-m-d'), $mejor[1], $g['id'], $mejor[1]]);
            $n++;
        }
        db()->commit();
        usleep(200000);
    }
    registro("Precios comprobados: $n (sigue en la próxima llamada)");
    return false;
}

/* ------------------------------------------------- 3. nota y tráiler (IGDB) */

function tokenIgdb(): ?string
{
    global $CFG;
    if ((int) meta('igdb_caduca') > time() + 3600) return meta('igdb_token');
    [$cod, $j] = pedir($CFG['url_token'], http_build_query([
        'client_id' => $CFG['igdb_id'], 'client_secret' => $CFG['igdb_secret'],
        'grant_type' => 'client_credentials',
    ]));
    if ($cod !== 200 || empty($j['access_token'])) {
        registro("IGDB no acepta las claves (respuesta $cod)");
        return null;
    }
    meta('igdb_token', $j['access_token']);
    meta('igdb_caduca', time() + (int) $j['expires_in']);
    return $j['access_token'];
}

function limpiar(string $t): string
{
    $t = str_replace(['™', '®', '©', '’'], ['', '', '', "'"], $t);
    // Coletillas de la eShop que IGDB no lleva en el título
    $t = preg_replace('/\s*[-–:]?\s*(for\s+)?nintendo switch(\s*2)?(\s+edition)?\s*$/iu', '', $t);
    return trim(preg_replace('/\s+/u', ' ', $t));
}

function normal(string $t): string
{
    $t = mb_strtolower(limpiar($t));
    $t = strtr($t, ['á'=>'a','à'=>'a','ä'=>'a','â'=>'a','é'=>'e','è'=>'e','ë'=>'e','ê'=>'e','í'=>'i','ï'=>'i',
        'ó'=>'o','ö'=>'o','ô'=>'o','ú'=>'u','ü'=>'u','ñ'=>'n','ç'=>'c','&'=>' and ']);
    return trim(preg_replace('/[^\p{L}\p{N}]+/u', ' ', $t));
}

/** 0..100. Los números deben coincidir, para no confundir una entrega con otra. */
function parecido(string $a, string $b): float
{
    $a = normal($a);
    $b = normal($b);
    if ($a === '' || $b === '') return 0;
    if ($a === $b) return 100;
    $num = function ($t) {
        preg_match_all('/\b(\d+|ii|iii|iv|v|vi|vii|viii|ix|x)\b/', $t, $m);
        $rom = ['ii'=>'2','iii'=>'3','iv'=>'4','v'=>'5','vi'=>'6','vii'=>'7','viii'=>'8','ix'=>'9','x'=>'10'];
        return array_map(fn($x) => $rom[$x] ?? $x, $m[1]);
    };
    if ($num($a) != $num($b)) return 0;
    similar_text($a, $b, $p);
    return min($p, 99);
}

function elegirTrailer(array $videos): ?string
{
    $mejor = null;
    $max = -1;
    foreach ($videos as $v) {
        if (empty($v['video_id'])) continue;
        $n = mb_strtolower($v['name'] ?? '');
        $p = str_contains($n, 'trailer') ? 10 : 0;
        if (str_contains($n, 'launch')) $p += 3;
        if (str_contains($n, 'teaser')) $p -= 4;
        if ($p > $max) {
            $max = $p;
            $mejor = $v['video_id'];
        }
    }
    return $mejor;
}

/** Géneros de IGDB en español, para los juegos cuya tienda no los diga */
function generosIgdb(array $l): string
{
    $t = ['Adventure' => 'Aventura', 'Role-playing (RPG)' => 'Juegos de rol', 'Shooter' => 'Juegos de disparos', 'Fighting' => 'Lucha', 'Racing' => 'Conducción/Carreras', 'Sport' => 'Deportes',
        'Puzzle' => 'Puzle', 'Strategy' => 'Estrategia', 'Simulator' => 'Simulación', 'Platform' => 'Acción', "Hack and slash/Beat 'em up" => 'Acción', 'Arcade' => 'Arcade', 'Music' => 'Música/ritmo'];
    return implode('|', array_unique(array_filter(array_map(fn($g) => $t[$g['name'] ?? ''] ?? '', $l))));
}

function fichas(int $limite): void
{
    global $CFG;
    if (!$CFG['igdb_id'] || !$CFG['igdb_secret']) {
        registro('Sin claves de IGDB: no se buscan notas ni tráilers');
        return;
    }
    if (!$token = tokenIgdb()) return;
    // Se repasa cada 30 días; si no se encontró, cada 14
    $s = db()->prepare('SELECT id,titulo,consola,generos FROM juegos WHERE activa=1 AND (precio_oferta IS NOT NULL OR demo=1) AND
        ficha_ts < CASE WHEN igdb_id IS NULL THEN ? ELSE ? END ORDER BY ficha_ts>0, ranking LIMIT 200');
    $s->execute([time() - 14 * 86400, time() - 30 * 86400]);
    $act = db()->prepare("UPDATE juegos SET nota=?,nota_votos=?,nota_critica=?,igdb_id=?,igdb_nombre=?,
        generos=CASE WHEN generos='' THEN ? ELSE generos END, trailer=COALESCE(?,trailer), trailer_origen=CASE WHEN ? IS NULL THEN trailer_origen ELSE 'igdb' END,
        ficha_ts=? WHERE id=?");
    $n = $ok = 0;
    foreach ($s->fetchAll() as $g) {
        if (time() >= $limite) break;
        $ps = $g['consola'] >= 4;
        if ($ps) $g['titulo'] = sinEdicion($g['titulo']);
        $q = str_replace(['\\', '"'], ['', ''], limpiar($g['titulo']));
        [$cod, $j] = pedir($CFG['url_igdb'],
            "search \"$q\"; fields name,alternative_names.name,total_rating,total_rating_count,"
            . "aggregated_rating,videos.video_id,videos.name,genres.name; where platforms = (" . ($ps ? '167,48' : '130,508') . '); limit 15;',
            ["Client-ID: {$CFG['igdb_id']}", "Authorization: Bearer $token", 'Content-Type: text/plain']);
        usleep(280000); // límite de IGDB: 4 peticiones por segundo
        if ($cod === 401) meta('igdb_caduca', 0);
        if ($cod !== 200 || !is_array($j)) {
            registro("IGDB ha respondido $cod; se reintentará");
            break;
        }
        $mejor = null;
        $max = 87;
        foreach ($j as $c) {
            $p = parecido($g['titulo'], $c['name'] ?? '');
            foreach ($c['alternative_names'] ?? [] as $a) $p = max($p, parecido($g['titulo'], $a['name'] ?? '') - 1);
            // A igual parecido, el que tenga más votos
            $p += min($c['total_rating_count'] ?? 0, 999) / 10000;
            if ($p > $max) {
                $max = $p;
                $mejor = $c;
            }
        }
        $t = $mejor ? elegirTrailer($mejor['videos'] ?? []) : null;
        $act->execute([$mejor['total_rating'] ?? null, $mejor['total_rating_count'] ?? null,
            $mejor['aggregated_rating'] ?? null, $mejor['id'] ?? null, $mejor['name'] ?? null, $ps ? generosIgdb($mejor['genres'] ?? []) : '',
            $t, $t, time(), $g['id']]);
        $n++;
        if ($mejor) $ok++;
    }
    if ($n) registro("IGDB: $ok fichas encontradas de $n buscadas");
}

/** Opcional: tráilers que no estén en IGDB, con la API oficial de YouTube. */
function youtube(int $limite): void
{
    global $CFG;
    if (!$CFG['youtube_key']) return;
    $dia = 'yt_' . gmdate('Ymd');
    $usadas = (int) meta($dia);
    // Con IGDB configurado se espera a que haya buscado él primero
    $tras = $CFG['igdb_id'] ? 'AND ficha_ts>0' : '';
    $s = db()->prepare("SELECT id,titulo,consola FROM juegos WHERE activa=1 AND (precio_oferta IS NOT NULL OR demo=1) AND trailer IS NULL
        $tras AND youtube_ts<? ORDER BY ranking LIMIT 20");
    $s->execute([time() - 60 * 86400]);
    foreach ($s->fetchAll() as $g) {
        if ($usadas >= $CFG['youtube_por_dia'] || time() >= $limite) break;
        [$cod, $j] = pedir($CFG['url_youtube'] . '?' . http_build_query([
            'part' => 'snippet', 'type' => 'video', 'videoEmbeddable' => 'true', 'maxResults' => 5,
            'q' => limpiar($g['titulo']) . ($g['consola'] >= 4 ? ' PS5 trailer' : ' Nintendo Switch trailer'), 'key' => $CFG['youtube_key'],
        ]));
        meta($dia, ++$usadas);
        if ($cod !== 200) {
            registro("YouTube ha respondido $cod; se deja por hoy");
            meta($dia, $CFG['youtube_por_dia']);
            break;
        }
        $id = null;
        $busco = normal($g['titulo']);
        foreach ($j['items'] ?? [] as $v) {
            $t = normal(html_entity_decode($v['snippet']['title'] ?? '', ENT_QUOTES));
            if (str_contains(" $t ", " $busco ") && preg_match('/trailer|tr iler/', $t)) {
                $id = $v['id']['videoId'] ?? null;
                break;
            }
        }
        db()->prepare("UPDATE juegos SET youtube_ts=?, trailer=?, trailer_origen=? WHERE id=?")
            ->execute([time(), $id, $id ? 'youtube' : null, $g['id']]);
    }
}

/* ------------------------------------------------- 4. PlayStation Store */

/** Todos los nodos de un JSON que tengan identificador, nombre y precio, estén donde estén */
function nodosPs($x, array &$l): void
{
    if (!is_array($x)) return;
    if (isset($x['id'], $x['name'], $x['price']) && is_string($x['name']) && is_array($x['price'])) {
        $l[] = $x;
        return;
    }
    foreach ($x as $y) nodosPs($y, $l);
}

/** Primer valor con esa clave en un JSON */
function buscarClave($x, string $k)
{
    if (!is_array($x)) return null;
    if (isset($x[$k])) return $x[$k];
    foreach ($x as $y) if (($r = buscarClave($y, $k)) !== null) return $r;
    return null;
}

/** "1.044,99 €" => 1044.99 */
function precioPs($t): ?float
{
    if (!is_string($t) || !preg_match('/\d[\d.]*(?:,\d+)?/', $t, $m)) return null;
    return (float) str_replace(['.', ','], ['', '.'], $m[0]);
}

function tituloPs(string $t): string
{
    $t = trim(preg_replace('/\s+/u', ' ', $t));
    $c = preg_replace('/^Versión de (.+) para PS[45]$/iu', '$1', $t);
    $ps = '(?:PS[45]|PlayStation\s*[®™]?\s*[45])[®™]?';
    $c = preg_replace("/\s*[-–:|]?\s*(?:\(\s*)?(?:para |for )?$ps(?:\s*(?:&|y|and|\/|\+|,)\s*$ps)?(?:\s*\))?\s*$/iu", '', $c);
    return mb_strlen($c) > 1 ? $c : $t;
}

/** Título sin la edición, para encontrar el juego en IGDB */
function sinEdicion(string $t): string
{
    $e = '(?:standard|estándar|digital|deluxe|premium|ultimate|gold|complete|completa|definitive|launch|super|cross-gen|legendary|enhanced|goty|especial|special|oro)';
    $c = preg_replace("/\s*[-–:(]?\s*(?:(?:$e\s+)+edition|edici[oó]n(?:\s+$e)+|(?:$e\s+)+edici[oó]n|(?:cross-gen )?bundle|game of the year edition|edici[oó]n juego del año)\)?\s*$/iu", '', $t);
    return mb_strlen($c) > 1 ? $c : $t;
}

/** Una página del listado: [productos, total] o null si la tienda no responde bien */
function listaPs(int $desde, int $n): ?array
{
    global $CFG;
    $q = http_build_query([
        'operationName' => 'categoryGridRetrieve',
        'variables' => json_encode(['id' => $CFG['ps_categoria'], 'pageArgs' => ['size' => $n, 'offset' => $desde],
            'sortBy' => null, 'filterBy' => [], 'facetOptions' => []]),
        'extensions' => json_encode(['persistedQuery' => ['version' => 1, 'sha256Hash' => $CFG['ps_hash']]]),
    ]);
    [$cod, $j] = pedir($CFG['url_ps_api'] . '?' . $q, null, ['Content-Type: application/json', 'x-psn-store-locale-override: es-ES']);
    $l = [];
    nodosPs($j['data'] ?? null, $l);
    if ($cod === 200 && $l) return [$l, (int) (buscarClave($j, 'totalCount') ?? 0)];
    if ($cod === 200 && isset($j['data']) && empty($j['errors']) && $desde > 0) return [[], $desde];
    $e = ("la lista ha respondido $cod" . (isset($j['errors'][0]['message']) ? ' (' . mb_substr((string) $j['errors'][0]['message'], 0, 160) . ')' : '')
        . (isset($j['data']) ? ', sin productos reconocibles; claves: ' . mb_substr(json_encode(array_keys((array) $j['data'])), 0, 160) : ''));
    meta('ps_error', $e);
    registro("PlayStation: $e");
    return null;
}

/** Recorre las ofertas por tandas; si no da tiempo, sigue en la próxima llamada */
function sincronizarPs(int $limite): void
{
    global $CFG;
    if (!$CFG['ps']) return;
    $sigue = meta('ps_desde');
    $sigue = $sigue === null || $sigue === '' ? null : (int) $sigue;
    if ($sigue === null && time() - (int) meta('ps_sync') < $CFG['ps_horas_sync'] * 3600) return;
    if (time() - (int) meta('ps_fallo') < 1800) { // tras un fallo, no insistir
        registro('PlayStation: en pausa hasta las ' . date('H:i', (int) meta('ps_fallo') + 1800) . '. Último error: ' . meta('ps_error'));
        return;
    }
    if ($sigue === null) {
        meta('ps_antes', (int) meta('ps_ciclo'));
        meta('ps_ciclo', time());
        $sigue = 0;
    }
    $base = (bool) meta('ps_base'); // en la primera carga no se sabe cuándo empezó cada oferta
    $ya = db()->prepare('SELECT id,precio_oferta,visto_ts,oferta_inicio FROM juegos WHERE ref=?');
    $ins = db()->prepare("INSERT INTO juegos (id,ref,titulo,url,consola,editor,resumen,imagen,imagen_cuadrada,generos,idiomas,ranking,nsuids,demo,activa,
        precio,precio_oferta,descuento,oferta_inicio,precio_ts,visto_ts) VALUES (?,?,?,?,?,'','',?,?,'','',?,'',0,1,?,?,?,?,?,?)");
    // Si cambia el precio, se vuelve a leer la ficha para saber hasta cuándo dura
    $act = db()->prepare('UPDATE juegos SET titulo=?,consola=?,imagen=?,imagen_cuadrada=?,ranking=?,activa=1,precio=?,precio_oferta=?,descuento=?,
        oferta_inicio=?,oferta_fin=CASE WHEN CAST(? AS INTEGER)=1 THEN NULL ELSE oferta_fin END,
        detalle_ts=CASE WHEN CAST(? AS INTEGER)=1 THEN 0 ELSE detalle_ts END,precio_ts=?,visto_ts=? WHERE id=?');
    $his = db()->prepare('INSERT OR REPLACE INTO historial VALUES (?,?,CAST(? AS REAL))');
    $n = 0;
    do {
        $tanda = (int) (meta('ps_tanda') ?: 100);
        $r = listaPs($sigue, $tanda);
        if (!$r && $tanda > 24) {
            meta('ps_tanda', 24); // la web de la tienda pide de 24 en 24
            $r = listaPs($sigue, $tanda = 24);
        }
        if (!$r) {
            meta('ps_fallo', time());
            return; // no se desactiva nada: un fallo no debe vaciar el listado
        }
        [$l, $total] = $r;
        db()->beginTransaction();
        $id = max(90000000, (int) db()->query('SELECT MAX(CAST(id AS INTEGER)) FROM juegos WHERE ref IS NOT NULL')->fetchColumn());
        foreach ($l as $k => $p) {
            $ref = (string) $p['id'];
            if (!str_contains($ref, '-')) $ref = (string) ($p['products'][0]['id'] ?? '');
            $pr = $p['price'];
            $re = precioPs($pr['basePrice'] ?? null);
            $of = precioPs($pr['discountedPrice'] ?? null);
            // Solo juegos: fuera complementos, monedas y temas
            $clase = $p['storeDisplayClassification'] ?? '';
            if (!preg_match('/^[A-Z]{2}\d{4}-[A-Z]{4}\d{5}_\d\d-\w+$/', $ref) || excluido($p['name'])
                || ($clase !== '' && !in_array($clase, ['FULL_GAME', 'GAME_BUNDLE', 'PREMIUM_EDITION'], true))
                || !empty($pr['isTiedToSubscription']) || $re === null || $of === null || $of <= 0 || $of >= $re) continue;
            $cons = in_array('PS5', $p['platforms'] ?? [], true) ? 5 : 4;
            $img = [];
            foreach ($p['media'] ?? [] as $m) if (($m['type'] ?? '') === 'IMAGE' && !empty($m['url'])) $img[$m['role'] ?? ''] ??= $m['url'];
            $ancha = $img['GAMEHUB_COVER_ART'] ?? $img['EDITION_KEY_ART'] ?? $img['MASTER'] ?? reset($img) ?: '';
            $cuad = $img['MASTER'] ?? $ancha;
            [$ancha, $cuad] = array_map(fn($u) => $u === '' ? '' : strtok($u, '?') . '?w=620', [$ancha, $cuad]);
            $dto = (int) round(100 - $of * 100 / $re);
            $ahora = time();
            $ya->execute([$ref]);
            $v = $ya->fetch();
            $ya->closeCursor();
            // Es la misma promoción si no ha cambiado el precio y se ha visto hace poco
            $misma = $v && abs((float) $v['precio_oferta'] - $of) < .005 && $v['visto_ts'] > $ahora - 7 * 86400;
            $ini = $misma ? $v['oferta_inicio'] : ($base ? gmdate('Y-m-d\TH:i:s\Z', $ahora) : null);
            if ($v) $act->execute([tituloPs($p['name']), $cons, $ancha, $cuad, $sigue + $k + 1, $re, $of, $dto, $ini, $misma ? 0 : 1, $misma ? 0 : 1, $ahora, $ahora, $v['id']]);
            else $ins->execute([$nuevo = (string) ++$id, $ref, tituloPs($p['name']), $CFG['url_ps_web'] . "/product/$ref", $cons, $ancha, $cuad, $sigue + $k + 1, $re, $of, $dto, $ini, $ahora, $ahora]);
            if (!$misma) $his->execute([$v['id'] ?? $nuevo, date('Y-m-d'), $of]);
            $n++;
        }
        $sigue += $tanda;
        $fin = !$l || $sigue >= $total || $sigue >= $CFG['ps_max'];
        meta('ps_desde', $fin ? '' : $sigue);
        db()->commit();
        if ($fin) {
            // Lo que falte en dos recorridos seguidos ya no está en oferta (en uno solo puede ser que cambiara de página)
            db()->prepare('UPDATE juegos SET activa=0 WHERE ref IS NOT NULL AND visto_ts < CAST(? AS INTEGER)')->execute([(int) meta('ps_antes')]);
            meta('ps_sync', time());
            meta('ps_base', 1);
        }
        usleep(400000);
    } while (!$fin && time() < $limite);
    registro("PlayStation: $n ofertas leídas" . ($fin ? '' : " (va por la $sigue de " . min($total, $CFG['ps_max']) . ', sigue en la próxima llamada)'));
}

/** Datos de la página de un juego, a partir de su texto */
function leerFichaPs(string $html): array
{
    $t = preg_replace('~<(script|style)\b.*?</\1>~is', ' ', $html);
    $t = html_entity_decode(preg_replace('~<[^>]+>~', "\n", $t), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $t = preg_replace(['/[ \t\x{A0}]+/u', '/\s*\n\s*/u'], [' ', "\n"], $t);
    $tras = fn(string $e) => preg_match("/\\n(?:$e)(?: en PS[45])?:\\n?([^\\n]+)/u", $t, $m) ? trim($m[1]) : '';
    $f = ['editor' => $tras('Editor'), 'generos' => '', 'idiomas' => '', 'lanzamiento' => null, 'edad' => null, 'jugadores' => null, 'fin' => null, 'resumen' => ''];
    $f['generos'] = implode('|', array_filter(array_map('trim', explode(',', $tras('Géneros'))), fn($g) => $g !== '' && !in_array($g, ['Únicos', 'Único'], true)));
    if (preg_match('~^(\d{1,2})/(\d{1,2})/(\d{4})~', $tras('Lanzamiento'), $m)) $f['lanzamiento'] = sprintf('%04d-%02d-%02d', $m[3], $m[2], $m[1]);
    $f['generos'] = implode('|', array_unique(array_map(fn($g) => IGUALES[$g] ?? $g, explode('|', $f['generos']))));
    // La edad va en una imagen: se busca en el texto, luego en los atributos y al final en los datos de la página
    $sin = preg_replace('~<(script|style)\b.*?</\1>~is', ' ', $html);
    foreach ([$t, $sin, $html] as $x) if (preg_match('/PEGI(?:\s|&nbsp;|&#160;|\x{A0}|[_\/-])*(18|16|12|7|3)(?!\d)/iu', $x, $m)) {
        $f['edad'] = (int) $m[1];
        break;
    }
    if (preg_match('~oferta finaliza el (\d{1,2})/(\d{1,2})/(\d{4}),? (\d{1,2}):(\d\d) ?([AP]M)? ?UTC~iu', $t, $m)) {
        $h = (int) $m[4] % ($m[6] ? 12 : 24) + (strtoupper($m[6]) === 'PM' ? 12 : 0);
        $f['fin'] = sprintf('%04d-%02d-%02dT%02d:%02d:59Z', $m[3], $m[2], $m[1], $h, $m[5]);
    }
    if (preg_match_all('~\n(?:Admite hasta )?(?:\d+\s*[-/]\s*)?(\d{1,3}) jugador(?:es)?\b~u', $t, $m)) $f['jugadores'] = max(array_map('intval', $m[1]));
    $lg = ['Español' => 'spanish', 'Inglés' => 'english', 'Francés' => 'french', 'Alemán' => 'german', 'Italiano' => 'italian', 'Portugués' => 'portuguese',
        'Neerlandés' => 'dutch', 'Ruso' => 'russian', 'Japonés' => 'japanese', 'Chino' => 'chinese', 'Coreano' => 'korean', 'Polaco' => 'polish'];
    $p = $tras('Idiomas de pantalla') . ',' . $tras('Voz');
    $f['idiomas'] = implode(', ', array_filter($lg, fn($k) => str_contains($p, $k), ARRAY_FILTER_USE_KEY));
    if (($i = mb_strpos($t, 'Información legal y del juego')) !== false
        && preg_match('/\n([^\n]{60,})/u', mb_substr($t, $i, 6000), $m)) $f['resumen'] = acortar($m[1], 260);
    return $f;
}

/** Corta por el final de una frase */
function acortar(string $t, int $n): string
{
    if (mb_strlen($t) <= $n) return trim($t);
    $c = mb_substr($t, 0, $n);
    return preg_match('/^.{60,}[.!?](?=\s|$)/us', $c, $m) ? trim($m[0]) : rtrim(preg_replace('/\s+\S*$/u', '', $c), ' ,;:') . '…';
}

function detallesPs(int $limite): void
{
    global $CFG;
    if (!$CFG['ps'] || time() - (int) meta('ps_fallo_ficha') < 1800) return;
    $s = db()->prepare('SELECT id,ref FROM juegos WHERE ref IS NOT NULL AND activa=1 AND detalle_ts<CAST(? AS INTEGER) ORDER BY detalle_ts>0, ranking LIMIT 120');
    $s->execute([time() - 45 * 86400]);
    $act = db()->prepare("UPDATE juegos SET editor=COALESCE(NULLIF(?,''),editor), generos=COALESCE(NULLIF(?,''),generos), idiomas=COALESCE(NULLIF(?,''),idiomas),
        lanzamiento=COALESCE(?,lanzamiento), edad=COALESCE(?,edad), jugadores_max=COALESCE(?,jugadores_max), jugadores_min=1,
        oferta_fin=COALESCE(?,oferta_fin), resumen=COALESCE(NULLIF(?,''),resumen), detalle_ts=? WHERE id=?");
    $n = $malas = $vacias = 0;
    foreach ($s->fetchAll() as $g) {
        if (time() >= $limite) break;
        [$cod, , $html] = pedir($CFG['url_ps_web'] . '/product/' . $g['ref'], null, ['Accept-Language: es-ES,es;q=0.9']);
        usleep(400000);
        if ($cod !== 200 && $cod !== 404) {
            if (++$malas < 3) continue;
            registro("PlayStation: las fichas responden $cod; se reintentará en media hora");
            meta('ps_fallo_ficha', time());
            break;
        }
        $f = $cod === 200 ? leerFichaPs((string) $html) : null;
        if ($f && $f['editor'] === '' && $f['fin'] === null && $f['edad'] === null) $vacias++;
        $act->execute([$f['editor'] ?? '', $f['generos'] ?? '', $f['idiomas'] ?? '', $f['lanzamiento'] ?? null, $f['edad'] ?? null,
            $f['jugadores'] ?? null, $f['fin'] ?? null, $f['resumen'] ?? '', time(), $g['id']]);
        $n++;
    }
    if ($n) registro("PlayStation: $n fichas leídas" . ($vacias ? ", $vacias sin datos en la página" : ''));
}

/* ---------------------------------------------------------------- cron */

/** Carga inicial (/cron?clave=X&mode=startup): enseña la tanda y se recarga sola hasta terminar. */
function paginaInicio(): void
{
    global $CFG;
    $texto = (string) ob_get_clean();
    $sync = (int) meta('sync');
    $p = db()->query("SELECT COUNT(*) t, COALESCE(SUM(ref IS NULL AND precio_ts<$sync),0) precios, COALESCE(SUM(ref IS NOT NULL),0) ps,
        COALESCE(SUM(ref IS NOT NULL AND detalle_ts=0),0) detalles,
        COALESCE(SUM((precio_oferta IS NOT NULL OR demo=1) AND ficha_ts=0),0) fichas FROM juegos WHERE activa=1")->fetch();
    $igdb = $CFG['igdb_id'] && $CFG['igdb_secret'];
    $fallo = max((int) meta('ps_fallo'), (int) meta('ps_fallo_ficha')) > time() - 1800;
    $lista = $CFG['ps'] && !$fallo && (!meta('ps_sync') || (string) meta('ps_desde') !== '');
    $quedan = $p['precios'] + ($igdb ? $p['fichas'] : 0) + ($CFG['ps'] && !$fallo ? $p['detalles'] : 0) + ($lista ? 1 : 0);
    $fin = $sync && $p['t'] && !$quedan;
    // Si varias tandas seguidas no avanzan, hay un error que mirar: no insistir sin fin
    $estado = "{$p['t']}-$quedan-" . meta('ps_desde');
    $parado = ($_GET['e'] ?? '') === $estado ? (int) ($_GET['n'] ?? 0) + 1 : 0;
    $sigue = !$fin && $parado < 6;
    header('Content-Type: text/html; charset=utf-8');
    header('Referrer-Policy: no-referrer');
    header('Cache-Control: no-store');
    $url = '?' . http_build_query(['clave' => $_GET['clave'], 'mode' => 'startup', 'e' => $estado, 'n' => $parado]);
    echo '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        . '<meta name="robots" content="noindex,nofollow"><title>Carga inicial</title>'
        . ($sigue ? '<meta http-equiv="refresh" content="' . ($parado ? 10 : 1) . ';url=' . htmlspecialchars($url) . '">' : '')
        . '<style>body{font:16px/1.5 system-ui,sans-serif;max-width:700px;margin:auto;padding:20px}pre{white-space:pre-wrap;background:#f1f2f4;padding:12px;border-radius:8px}</style></head><body><h1>'
        . ($fin ? 'Carga terminada' : ($sigue ? 'Cargando, no cierres esta página' : 'Parado: no avanza')) . '</h1><p>'
        . "{$p['t']} juegos. Faltan {$p['precios']} precios" . ($igdb ? " y {$p['fichas']} notas y tráilers." : '. Sin claves de IGDB no se buscan notas ni tráilers.')
        . ($CFG['ps'] ? " De PlayStation hay {$p['ps']} juegos" . ($lista ? ' y sigue leyendo la lista' : '') . ($p['detalles'] ? "; faltan {$p['detalles']} fichas" : '') . '.' . ($fallo ? ' La tienda de PlayStation ha fallado: se reintentará con el cron normal.' : '') : '')
        . '</p>' . ($sigue || $fin ? '' : '<p>Mira el mensaje de error de abajo y recarga cuando esté resuelto.</p>')
        . '<pre>' . htmlspecialchars($texto) . '</pre></body></html>';
}

function cron(): void
{
    global $CFG;
    header('Content-Type: text/plain; charset=utf-8');
    if ($CFG['clave_cron'] === '' || !hash_equals($CFG['clave_cron'], (string) ($_GET['clave'] ?? ''))) {
        http_response_code(403);
        exit("Clave incorrecta o sin configurar en config.local.php\n");
    }
    $inicio = ($_GET['mode'] ?? '') === 'startup';
    if ($inicio) {
        $CFG['segundos'] = 15; // tandas cortas para ir viendo el avance
        ob_start();
        register_shutdown_function('paginaInicio');
    }
    set_time_limit($CFG['segundos'] + 60);
    ignore_user_abort(true);
    db();
    $f = fopen($CFG['dir_datos'] . '/cron.lock', 'c');
    if (!flock($f, LOCK_EX | LOCK_NB)) exit("Ya hay otra actualización en marcha\n");
    if ($inicio && !isset($_GET['e'])) { // al lanzarla a mano se reintenta PlayStation aunque acabe de fallar
        meta('ps_fallo', 0);
        meta('ps_fallo_ficha', 0);
    }
    $limite = time() + $CFG['segundos'];
    if (time() - (int) meta('sync') > $CFG['horas_sync'] * 3600) sincronizar();
    $ps = function (string $f, int $hasta) {
        // Un problema con PlayStation no debe parar el resto
        try {
            $f($hasta);
        } catch (Throwable $e) {
            if (db()->inTransaction()) db()->rollBack();
            meta('ps_fallo', time());
            meta('ps_error', $e->getMessage());
            registro('PlayStation: ' . $e->getMessage());
        }
    };
    if (precios($limite)) {
        $ps('sincronizarPs', $limite);
        $ps('detallesPs', time() + (int) ceil(max(0, $limite - time()) * .55));
        fichas($limite);
        youtube($limite);
    }
    $r = db()->query('SELECT COUNT(*) t, SUM(precio_oferta IS NOT NULL) p, SUM(demo=1) d, SUM(nota IS NOT NULL) n,
        SUM(trailer IS NOT NULL) v, SUM(ref IS NOT NULL) ps, SUM((precio_oferta IS NOT NULL OR demo=1) AND ficha_ts=0) f FROM juegos WHERE activa=1')->fetch();
    registro(sprintf('Total: %d juegos (%d de PlayStation), %d ofertas, %d con demo, %d con nota, %d con tráiler, %d sin buscar aún',
        $r['t'], $r['ps'], $r['p'], $r['d'], $r['n'], $r['v'], $r['f']));
}

/* -------------------------------------------------------------- consulta */

/** Fecha de la última novedad de un juego: inicio de su oferta en curso o aparición de su demo */
const NOVEDAD = "MAX(CASE WHEN precio_oferta IS NOT NULL AND (oferta_fin IS NULL OR oferta_fin > strftime('%Y-%m-%dT%H:%M:%SZ','now'))
    THEN COALESCE(oferta_inicio,'') ELSE '' END, CASE WHEN demo=1 THEN COALESCE(demo_desde,'') ELSE '' END)";

/**
 * Día en que salió la demo. Si no se vio aparecer, se estima con lo que ocurriera antes: el lanzamiento
 * del juego o el último cambio de su ficha (los juegos sin salir llevan fechas como 2050-12-31)
 */
const DIA_DEMO = "COALESCE(date(demo_desde, '+2 hours'), MIN(lanzamiento, COALESCE(substr(cambio,1,10),
    CASE WHEN lanzamiento > date('now') THEN '2000-01-01' ELSE lanzamiento END)))";

/** Consolas de cada parte de la web. La de Nintendo no lleva prefijo en las direcciones */
const PLAT = [
    'switch' => ['pre' => '', 'cons' => '1,2', 'corto' => 'Switch', 'largo' => 'Nintendo Switch', 'ambas' => 'Nintendo Switch y Switch 2', 'tienda' => 'eShop', 'marca' => 'Nintendo'],
    'ps5' => ['pre' => '/ps5', 'cons' => '4,5', 'corto' => 'PS5', 'largo' => 'PS5', 'ambas' => 'PS5 y PS4', 'tienda' => 'PlayStation Store', 'marca' => 'PlayStation'],
];
const CONSOLA = [1 => 'Nintendo Switch', 2 => 'Nintendo Switch 2', 4 => 'PS4', 5 => 'PS5'];
const CORTA = [1 => 'Switch', 2 => 'Switch 2', 4 => 'PS4', 5 => 'PS5'];

/** Parte de la web en la que se está: 'switch' o 'ps5' */
function plat(?string $nueva = null): string
{
    static $p = 'switch';
    return $p = $nueva ?? $p;
}

/** ¿Hay ya ofertas de PlayStation cargadas? */
function hayPs(): bool
{
    static $h = null;
    return $h ??= (int) db()->query('SELECT COUNT(*) FROM (SELECT 1 FROM juegos WHERE activa=1 AND consola IN (4,5) AND precio_oferta IS NOT NULL LIMIT 24)')->fetchColumn() >= 24;
}

/** Condición SQL y parámetros a partir de los filtros */
function donde(array $g): array
{
    // demo=1: todos los que tienen demo; demo=2: solo ofertas con demo. Al buscar salen también los de demo
    $of = '(precio_oferta IS NOT NULL AND (oferta_fin IS NULL OR oferta_fin > ?))';
    $demo = $g['demo'] ?? '';
    $nov = is_numeric($g['novedades'] ?? null);
    $w = ['activa=1', $demo === '1' ? 'demo=1' : ((trim($g['q'] ?? '') !== '' || $nov) && $demo === '' ? "($of OR demo=1)" : $of)];
    $a = $demo === '1' ? [] : [gmdate('Y-m-d\TH:i:s\Z')];
    if ($demo === '2') $w[] = 'demo=1';
    // Al buscar por nombre salen todas las consolas; si no, las de esta parte de la web
    if (!is_numeric($g['consola'] ?? null) && trim($g['q'] ?? '') === '') $w[] = 'consola IN (' . PLAT[plat()]['cons'] . ')';
    // CAST: PDO envía los parámetros como texto y SQLite compararía mal los números
    $num = ['consola' => 'consola = CAST(? AS INTEGER)', 'jugadores' => 'jugadores_max >= CAST(? AS INTEGER)',
        'edad' => 'edad <= CAST(? AS INTEGER)', 'nota' => 'nota_votos >= 5 AND nota >= CAST(? AS REAL)',
        'max' => 'COALESCE(precio_oferta, precio) <= CAST(? AS REAL)', 'dto' => 'descuento >= CAST(? AS INTEGER)'];
    foreach ($num as $k => $sql) {
        if (is_numeric($g[$k] ?? null)) {
            $w[] = $sql;
            $a[] = $g[$k];
        }
    }
    if ($nov) {
        $w[] = NOVEDAD . ' > ?';
        $a[] = gmdate('Y-m-d\TH:i:s\Z', time() - 86400 * max(1, min(60, (int) $g['novedades'])));
    }
    // Ofertas que han empezado en los últimos N días, y demos salidas en los últimos N días
    if (is_numeric($g['desde'] ?? null)) {
        $w[] = 'oferta_inicio > ?';
        $a[] = gmdate('Y-m-d\TH:i:s\Z', time() - 86400 * max(1, min(60, (int) $g['desde'])));
    }
    if (is_numeric($g['estreno'] ?? null)) {
        $w[] = DIA_DEMO . ' >= ?';
        $a[] = date('Y-m-d', time() - 86400 * max(1, min(365, (int) $g['estreno'])));
    }
    if (is_numeric($g['dias'] ?? null)) {
        $w[] = 'oferta_fin < ?';
        $a[] = gmdate('Y-m-d\TH:i:s\Z', time() + 86400 * max(1, min(60, (int) $g['dias'])));
    }
    if (($g['genero'] ?? '') !== '') {
        $w[] = "instr('|'||generos||'|', ?) > 0";
        $a[] = "|{$g['genero']}|";
    }
    if (($g['editor'] ?? '') !== '') {
        $w[] = 'editor = ? COLLATE NOCASE';
        $a[] = $g['editor'];
    }
    // Busca también en el título inglés de IGDB
    foreach (array_slice(preg_split('/\s+/u', mb_substr(trim($g['q'] ?? ''), 0, 80), -1, PREG_SPLIT_NO_EMPTY), 0, 8) as $p) {
        $p = '%' . addcslashes($p, '%_\\') . '%';
        $w[] = "(titulo LIKE ? ESCAPE '\\' OR igdb_nombre LIKE ? ESCAPE '\\' OR editor LIKE ? ESCAPE '\\')";
        array_push($a, $p, $p, $p);
    }
    return [implode(' AND ', $w), $a];
}

function consultar(?array $g = null, ?int $limite = null): array
{
    global $CFG;
    $g ??= array_filter($_GET, 'is_string');
    [$w, $a] = donde($g);
    // Con menos de 5 votos la nota no cuenta para ordenar
    $orden = ['popular' => 'ranking', 'nota' => 'COALESCE(nota_votos,0) < 5, nota DESC, nota_votos DESC',
        'descuento' => 'descuento DESC, ranking', 'precio' => 'COALESCE(precio_oferta, precio) IS NULL, COALESCE(precio_oferta, precio), ranking',
        // Por día (hora de España) y, dentro del día, los más descargados primero
        'nuevo' => 'date(' . NOVEDAD . ", '+2 hours') DESC, ranking",
        'inicio' => "date(oferta_inicio, '+2 hours') DESC, ranking",
        'demo' => 'demo DESC, ' . DIA_DEMO . ' DESC, ranking',
        'fin' => 'oferta_fin IS NULL, oferta_fin, ranking'][$g['orden'] ?? 'popular'] ?? 'ranking';
    $s = db()->prepare("SELECT COUNT(*) FROM juegos WHERE $w");
    $s->execute($a);
    $total = (int) $s->fetchColumn();
    $pag = max(1, min(9999, (int) ($g['pag'] ?? 1)));
    $n = $limite ?? $CFG['por_pagina'];
    $s = db()->prepare("SELECT * FROM juegos WHERE $w ORDER BY $orden LIMIT $n OFFSET " . ($pag - 1) * $n);
    $s->execute($a);
    return [$total, $pag, $s->fetchAll()];
}

function enOferta(array $j): bool
{
    return $j['activa'] && $j['precio_oferta'] !== null && (!$j['oferta_fin'] || $j['oferta_fin'] > gmdate('Y-m-d\TH:i:s\Z'));
}

function salidaJson(): void
{
    [$total, $pag, $filas] = consultar();
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['total' => $total, 'pagina' => $pag, 'juegos' => array_map(fn($j) => [
        'id' => $j['id'], 'titulo' => $j['titulo'], 'consola' => CORTA[$j['consola']] ?? '',
        'precio' => $j['precio'] === null ? null : (float) $j['precio'], 'precio_oferta' => enOferta($j) ? (float) $j['precio_oferta'] : null,
        'descuento' => enOferta($j) ? (int) $j['descuento'] : null, 'oferta_fin' => enOferta($j) ? $j['oferta_fin'] : null, 'oferta_inicio' => enOferta($j) ? $j['oferta_inicio'] : null, 'demo' => (bool) $j['demo'], 'demo_desde' => $j['demo_desde'],
        'nota' => $j['nota'] === null ? null : (int) round($j['nota']), 'nota_votos' => $j['nota_votos'],
        'trailer' => $j['trailer'] ? "https://www.youtube.com/watch?v={$j['trailer']}" : null,
        'generos' => $j['generos'] === '' ? [] : explode('|', $j['generos']),
        'jugadores_min' => $j['jugadores_min'], 'jugadores_max' => $j['jugadores_max'],
        'edad_pegi' => $j['edad'], 'editor' => $j['editor'], 'resumen' => $j['resumen'],
        'imagen' => $j['imagen'], 'url' => $j['url'],
    ], $filas)], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

/* ---------------------------------------------------------------- página */

function h($t): string
{
    return htmlspecialchars((string) $t, ENT_QUOTES, 'UTF-8');
}

function euros($n): string
{
    return number_format((float) $n, 2, ',', '.') . ' €';
}

/** Carpeta en la que está la web: '' si está en la raíz del dominio */
function base(): string
{
    $s = $_SERVER['SCRIPT_NAME'] ?? '';
    return basename($s) === 'index.php' ? rtrim(str_replace('\\', '/', dirname($s)), '/') : '';
}

function absoluta(string $ruta): string
{
    global $CFG;
    $d = rtrim(trim($CFG['dominio']), '/');
    if ($d !== '' && !preg_match('~^https?://~i', $d)) $d = "https://$d"; // por si se pone solo midominio.es
    if ($d === '') {
        $https = ($_SERVER['HTTPS'] ?? 'off') !== 'off' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
        $host = preg_replace('/[^a-z0-9.:-]/i', '', $_SERVER['HTTP_HOST'] ?? 'localhost');
        $d = ($https ? 'https://' : 'http://') . $host;
    }
    return $d . base() . $ruta;
}

function slug(string $t): string
{
    return str_replace(' ', '-', preg_replace('/[^a-z0-9 ]+/', '', normal(str_replace('&', ' y ', $t)))) ?: 'juego';
}

function rutaJuego(array $j): string
{
    return '/juego/' . slug($j['titulo']) . '-' . $j['id'];
}

/** Dato de la parte de la web en la que se está: consola, tienda... */
function pl(string $k): string
{
    return PLAT[plat()][$k];
}

/** Portada de esta parte: / o /ps5 */
function raiz(): string
{
    return pl('pre') ?: '/';
}

function nombre(): string
{
    global $CFG;
    // Con varias consolas, el nombre original se queda corto
    return $CFG['nombre'] === 'Ofertas Switch' && hayPs() ? 'Ofertas de juegos' : $CFG['nombre'];
}

/** slug => nombre de los géneros con ofertas activas */
function generos(): array
{
    static $todos = [];
    $g = &$todos[plat()];
    if ($g !== null) return $g;
    $g = [];
    foreach (db()->query('SELECT DISTINCT generos FROM juegos WHERE activa=1 AND precio_oferta IS NOT NULL AND consola IN (' . pl('cons') . ')') as $f)
        foreach (explode('|', (string) $f['generos']) as $x)
            if ($x !== '' && !in_array($x, ['Study', 'Tienda Tienda', 'Otros'], true)) $g[slug($x)] = $x;
    ksort($g);
    return $g;
}

/** slug => editora, solo las que tienen al menos 6 juegos en oferta */
function editores(): array
{
    static $todos = [];
    $e = &$todos[plat()];
    if ($e !== null) return $e;
    $e = [];
    foreach (db()->query("SELECT MIN(editor) e FROM juegos WHERE activa=1 AND precio_oferta IS NOT NULL AND editor<>'' AND consola IN (" . pl('cons') . ")
        GROUP BY editor COLLATE NOCASE HAVING COUNT(*)>=6 ORDER BY COUNT(*) DESC, MIN(ranking) LIMIT 40") as $f) $e[slug($f['e'])] = $f['e'];
    return $e;
}

/** "diciembre de 2026" */
function mes(): string
{
    $m = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    return $m[date('n') - 1] . ' de ' . date('Y');
}

/** Páginas de aterrizaje: ruta => [filtros, título, descripción, nombre corto] */
function secciones(): array
{
    static $todas = [];
    $s = &$todas[plat()];
    if ($s !== null) return $s;
    $c = pl('corto');
    $am = pl('ambas');
    $ti = pl('tienda');
    $ps = plat() === 'ps5';
    $s = $ps ? [
        '/ps5/version-ps5' => [['consola' => '5'], 'Ofertas de juegos con versión para PS5', 'Juegos con versión propia para PS5 rebajados en la PlayStation Store de España.', 'Versión PS5'],
        '/ps4' => [['consola' => '4'], 'Ofertas de juegos de PS4', 'Juegos de PS4 rebajados en la PlayStation Store de España. Casi todos funcionan también en PS5.', 'PS4'],
    ] : [
        '/switch' => [['consola' => '1'], 'Ofertas de juegos de Nintendo Switch', 'Juegos de la primera Nintendo Switch rebajados en la eShop de España.', 'Switch'],
        '/switch-2' => [['consola' => '2'], 'Ofertas de juegos de Nintendo Switch 2', 'Juegos y ediciones para Nintendo Switch 2 rebajados en la eShop de España.', 'Switch 2'],
        '/novedades' => [['novedades' => '15', 'orden' => 'nuevo'], 'Nuevas ofertas y demos de Switch', 'Juegos que han empezado a estar rebajados o han estrenado demo en los últimos 15 días, con los más recientes primero.', 'Novedades'],
        '/demos-recientes' => [['demo' => '1', 'estreno' => '120', 'orden' => 'demo'], 'Últimas demos de Switch', 'Juegos con demo gratis, con las demos más recientes primero. Nintendo no publica el día en que sale cada demo: las anteriores al 29/12/2026 se ordenan por la salida del juego y los cambios en su ficha.', 'Últimas demos'],
        '/demos' => [['demo' => '1'], 'Juegos de Switch con demo gratis', 'Juegos de Nintendo Switch y Switch 2 que puedes probar gratis antes de comprar, estén o no rebajados.', 'Con demo'],
    ];
    $x = [
        '/ofertas-recientes' => [['desde' => '15', 'orden' => 'inicio'], "Últimas promociones de $c", $ps ? 'Ofertas de la PlayStation Store vistas por primera vez en los últimos 15 días, con las más recientes primero.' : 'Ofertas de la eShop que han empezado en los últimos 15 días, con las más recientes primero.', 'Últimas promos'],
        '/mejor-valorados' => [['nota' => '80', 'orden' => 'nota'], "Los mejores juegos de $c en oferta", 'Juegos rebajados con una nota de 80 sobre 100 o más, ordenados de mejor a peor.', 'Mejor valorados'],
        '/acaban-pronto' => [['dias' => '3', 'orden' => 'fin'], "Ofertas de $c que acaban pronto", "Descuentos de la $ti a los que les quedan menos de tres días.", 'Acaban pronto'],
        '/mayor-descuento' => [['dto' => '80', 'orden' => 'popular'], "Juegos de $c con un 80% de descuento o más", "Las rebajas más grandes de la $ti, con los juegos más " . ($ps ? 'populares' : 'descargados') . ' primero.', 'Al 80% o más'],
    ];
    foreach ([5, 10, 20] as $n)
        $x["/precio/$n"] = [['max' => "$n"], "Juegos de $c por menos de $n €", "Juegos de $am que se quedan en $n € o menos con el descuento.", "Hasta $n €"];
    foreach ([3 => 'niños pequeños', 7 => 'niños a partir de 7 años', 12 => 'mayores de 12 años', 16 => 'mayores de 16 años'] as $n => $t)
        $x["/edad/$n"] = [['edad' => "$n"], "Juegos de $c en oferta para $t", "Juegos rebajados con clasificación PEGI $n o inferior. PEGI valora si el contenido es apto, no la dificultad.", "PEGI $n"];
    foreach ([2, 4, 8] as $n)
        $x["/jugadores/$n"] = [['jugadores' => "$n"], "Juegos de $c en oferta para $n jugadores", "Juegos rebajados que admiten $n jugadores o más. El máximo puede incluir partidas en línea.", "$n o más"];
    foreach (generos() as $k => $g)
        $x["/genero/$k"] = [['genero' => $g], "Juegos de $c en oferta: $g", "Juegos de $am del género $g rebajados en la $ti.", $g];
    foreach (editores() as $k => $e)
        $x["/editora/$k"] = [['editor' => $e], "Ofertas de $e en " . pl('largo'), "Juegos de $e para " . ($ps ? $am : 'Switch y Switch 2') . " rebajados en la $ti de España.", $e];
    foreach ($x as $k => $v) $s[pl('pre') . $k] = $v;
    return $s;
}

function cabecera(string $titulo, string $desc, string $canonica, array $ld = [], bool $indexar = true, string $img = '', string $tipo = 'website'): void
{
    header('Content-Type: text/html; charset=utf-8');
    $inicio = absoluta('/');
    $grafo = [
        ['@type' => 'Organization', '@id' => "$inicio#web", 'name' => nombre(), 'url' => $inicio],
        ['@type' => 'WebSite', '@id' => "$inicio#sitio", 'name' => nombre(), 'url' => $inicio, 'inLanguage' => 'es-ES',
            'publisher' => ['@id' => "$inicio#web"], 'potentialAction' => ['@type' => 'SearchAction',
            'target' => ['@type' => 'EntryPoint', 'urlTemplate' => "$inicio?q={search_term_string}"], 'query-input' => 'required name=search_term_string']],
        ...$ld,
    ];
    ?>
<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title><?= h($titulo) ?></title>
<meta name="description" content="<?= h($desc) ?>">
<link rel="canonical" href="<?= h($canonica) ?>">
<meta name="robots" content="<?= $indexar ? 'index,follow,max-image-preview:large,max-video-preview:-1' : 'noindex,follow' ?>">
<meta property="og:site_name" content="<?= h(nombre()) ?>"><meta property="og:locale" content="es_ES">
<meta property="og:title" content="<?= h($titulo) ?>"><meta property="og:description" content="<?= h($desc) ?>">
<meta property="og:url" content="<?= h($canonica) ?>"><meta property="og:type" content="<?= $tipo ?>">
<?php if ($img): ?><meta property="og:image" content="<?= h($img) ?>">
<?php endif ?>
<meta name="twitter:card" content="<?= $img ? 'summary_large_image' : 'summary' ?>">
<meta name="theme-color" content="#20124d">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='5' fill='%2320124d'/%3E%3Cpath d='M11 7h17v18H11L4 16z' fill='%23ffd400'/%3E%3Ccircle cx='12' cy='16' r='2.4' fill='%2320124d'/%3E%3C/svg%3E">
<link rel="alternate" type="application/rss+xml" title="<?= h(nombre()) ?>: <?= plat() === 'ps5' ? 'nuevas ofertas de PS5' : 'nuevas ofertas y demos' ?>" href="<?= h(absoluta(pl('pre') . '/rss')) ?>">
<link rel="preload" href="<?= base() ?>/fuente.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preconnect" href="<?= plat() === 'ps5' ? 'https://image.api.playstation.com' : 'https://www.nintendo.com' ?>">
<script type="application/ld+json"><?= json_encode(['@context' => 'https://schema.org', '@graph' => $grafo], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) ?></script>
<style>
<?= str_replace('FUENTE', base() . '/fuente.woff2', <<<'CSS'
@font-face{font-family:Bricolage;src:url(FUENTE) format("woff2");font-weight:200 800;font-stretch:75% 100%;font-display:swap}
:root{--tinta:#20124d;--tinta2:#5a4f80;--etiqueta:#ffd400;--fondo:#fff;--suave:#efecfa;--linea:#d3ccec;--urgente:#b80c4d;--enlace:#4a22b8}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;font:400 1rem/1.5 Bricolage,system-ui,sans-serif;letter-spacing:.012em;background:var(--fondo);color:var(--tinta)}
a{color:var(--enlace)}img{max-width:100%}
:focus-visible{outline:3px solid var(--enlace);outline-offset:2px}
.an{max-width:1240px;margin:0 auto;padding:0 20px}
h1,h2,h3{line-height:1.1;margin:0;text-wrap:balance}
h1{font-size:clamp(2rem,5.2vw,3.4rem);font-weight:800;font-stretch:78%;letter-spacing:-.01em}
h2{font-size:clamp(1.5rem,3vw,2rem);font-weight:800;font-stretch:80%}
p{margin:.7em 0;max-width:68ch}
.oculto{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}

.cab{background:var(--tinta);color:#fff}
.cab .an{display:flex;flex-wrap:wrap;align-items:center;gap:10px 24px;padding-top:12px;padding-bottom:12px}
.cab .co{display:block;background:#150a38}.cab .co .an{padding-top:0;padding-bottom:0;gap:0}.cab .co a{padding:10px 16px;min-height:44px;font-weight:700}
.cab .co a[aria-current]{background:var(--tinta)}.cab .co a:first-child{margin-left:-16px}
.marca{display:flex;align-items:center;gap:10px;color:#fff;text-decoration:none;font-weight:800;font-stretch:80%;font-size:1.35rem;min-height:44px}
.marca svg{width:30px;height:20px}
.cab nav{display:flex;flex-wrap:wrap;gap:0 18px}.cab nav a{color:#fff;text-decoration:none;padding:10px 0}
.cab nav a:hover{text-decoration:underline;text-underline-offset:5px}
.cab :focus-visible,.hero :focus-visible{outline-color:var(--etiqueta)}
.busca{display:flex;flex:1 1 190px;max-width:420px;margin-left:auto}
.busca input{flex:1;min-width:0;font:inherit;height:44px;padding:0 14px;border:0;border-radius:6px 0 0 6px;background:#fff;color:var(--tinta)}
.busca button{font:inherit;font-weight:700;height:44px;padding:0 16px;border:0;border-radius:0 6px 6px 0;background:var(--etiqueta);color:var(--tinta);cursor:pointer}

@media(max-width:700px){.cab .an{gap:4px 24px}.cab nav{order:3;flex:1 0 100%}.busca{order:2;flex-basis:100%;max-width:none}}

.hero{background:var(--tinta);color:#fff;padding:28px 0 44px}
.hero .an{display:grid;gap:28px;align-items:center}
.hero p{font-size:1.125rem;color:#ddd5f7}.hero a{color:#fff}
@media(min-width:900px){.hero{padding:40px 0 60px}.hero .an{grid-template-columns:5fr 7fr;gap:52px}}
.hero .t{font-size:1.6rem;font-weight:800;font-stretch:80%;line-height:1.15;margin:14px 0 2px}
.hero .t a{text-decoration:none}.hero .t a:hover{text-decoration:underline}
.hero .m{color:#ddd5f7}

/* La etiqueta de precio */
.et{display:inline-flex;align-items:center;background:var(--etiqueta);color:var(--tinta);font-weight:800;font-stretch:75%;line-height:1;white-space:nowrap;
font-size:1.7rem;padding:.24em .42em .28em .95em;clip-path:polygon(.55em 0,100% 0,100% 100%,.55em 100%,0 50%);position:relative}
.et::before{content:"";position:absolute;left:.42em;top:50%;width:.24em;height:.24em;margin-top:-.12em;border-radius:50%;background:var(--tinta)}
.et.n{background:var(--linea)}
.pr{display:flex;align-items:flex-end;flex-wrap:wrap;gap:4px 10px;position:relative;z-index:3;margin-top:-14px;pointer-events:none}
.pr s{color:var(--tinta2)}.pr b{font-weight:800}.pr s,.pr b{line-height:1.2}
.hero .pr{margin-top:-34px}.hero h1{text-wrap:pretty}.hero .et{font-size:clamp(3rem,8vw,4.6rem)}.hero .pr s{color:#ddd5f7}.hero .pr s,.hero .pr b{font-size:1.25rem;padding-bottom:4px}

.v{position:relative;aspect-ratio:16/9;background:var(--linea);border-radius:6px;overflow:hidden}
.v img,.v iframe{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border:0;display:block}
.v a{position:absolute;inset:0}.v .previa{pointer-events:none}.v.sonando button{display:none}
.v button{position:absolute;right:8px;bottom:8px;z-index:2;font:inherit;font-weight:700;min-height:44px;padding:8px 14px;border:0;border-radius:6px;background:var(--tinta);color:#fff;cursor:pointer}
.v .de{position:absolute;left:8px;top:8px;z-index:2;pointer-events:none;padding:3px 9px;border-radius:4px;background:#fff;color:var(--tinta);font-weight:700;font-size:.95rem}.v.sonando .de{display:none}
.v button:hover{background:#3a2585}

.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:34px 22px}
.j h3{font-size:1.15rem;font-weight:700;font-stretch:90%;margin:9px 0 3px}.j h3 a{color:inherit;text-decoration:none}.j h3 a:hover{text-decoration:underline}
.m{font-size:.95rem;color:var(--tinta2);margin:0}.m strong{color:var(--tinta)}.u{color:var(--urgente);font-weight:700}

.es{padding:44px 0 0}.es .ti{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:4px 20px;margin-bottom:16px}.es .ti a{padding:8px 0}
.fila{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:30px 22px}.j{min-width:0;overflow-wrap:break-word}
@media(max-width:999px){.fila{grid-template-columns:repeat(3,minmax(0,1fr))}.fila>:nth-child(4):last-child,.fila>:nth-child(n+7){display:none}}
@media(max-width:699px){.fila{grid-template-columns:repeat(2,minmax(0,1fr));gap:26px 14px}.fila>:nth-child(4):last-child{display:block}
.fila .et{font-size:1.4rem}.fila .pr{gap:2px 8px}.fila .v button{right:6px;bottom:auto;top:6px;padding:0;width:44px;font-size:0}.fila .v button::before{content:"▶";font-size:1rem}
.fila .v .de{left:0;top:0;padding:2px 6px;font-size:.8rem;border-radius:0 0 4px}.fila h3{font-size:1.02rem}.fila .m{font-size:.88rem}}

.mi{font-size:.95rem;padding:16px 0 0;color:var(--tinta2)}.mi a{color:inherit;display:inline-block;padding:4px 0}
.in{padding:10px 0 0}.in p{font-size:1.08rem}
.ch{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0;padding:0;list-style:none}
.ch a{display:block;padding:9px 14px;border-radius:6px;background:var(--suave);color:var(--tinta);text-decoration:none;font-weight:600}
.ch a:hover{background:var(--linea)}.ch a[aria-current]{background:var(--tinta);color:#fff}
details.fi{border:solid var(--linea);border-width:1px 0;margin:0 0 30px}
summary{cursor:pointer;font-weight:700;padding:12px 0}
.fi form{display:flex;flex-wrap:wrap;gap:12px;padding:4px 0 18px}.fi label span{display:block;font-size:.9rem;color:var(--tinta2)}
.fi select{font:inherit;min-height:44px;max-width:100%;padding:8px 12px;border:1px solid var(--tinta2);border-radius:6px;background:#fff;color:inherit}
.bo{font:inherit;font-weight:700;display:inline-block;align-self:end;min-height:44px;padding:10px 20px;border:0;border-radius:6px;background:var(--tinta);color:#fff;text-decoration:none;cursor:pointer}.bo:hover{background:#3a2585}
.pg{display:flex;flex-wrap:wrap;gap:8px;margin:40px 0 0}.pg a,.pg span{min-width:44px;padding:10px 12px;text-align:center;border-radius:6px;background:var(--suave);color:var(--tinta);text-decoration:none}
.pg .ya{background:var(--tinta);color:#fff}.pg .hu{background:none}

.fc{display:grid;gap:22px;padding-top:14px}@media(min-width:900px){.fc{grid-template-columns:8fr 5fr;grid-template-rows:auto 1fr;gap:10px 44px}.fc .pa{grid-area:1/2/3/3}}
.fc h1{font-size:clamp(1.8rem,3.6vw,2.7rem)}.fc .pr{margin:18px 0 6px}.fc .et{font-size:3.4rem}.fc .pr s,.fc .pr b{font-size:1.2rem;padding-bottom:4px}
.no{display:flex;align-items:center;gap:12px;margin:18px 0}.no b{font-size:1.9rem;font-weight:800;font-stretch:75%;line-height:1;padding:.3em .4em;border-radius:6px;background:var(--suave)}
dl{display:grid;grid-template-columns:auto 1fr;margin:20px 0}dt,dd{margin:0;padding:8px 0;border-top:1px solid var(--linea)}dt{color:var(--tinta2);padding-right:20px}
h2.ot{font-size:1.15rem;margin:22px 0 4px}ul.ot{margin:0;padding:0;list-style:none}ul.ot a{display:inline-block;padding:6px 0}
.pf{border-top:1px solid var(--linea);max-width:76ch}.pf summary{padding:14px 0}.pf p{margin:0 0 16px}
footer{background:var(--suave);margin-top:64px;padding:36px 0;font-size:.95rem}
.ma{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:28px}.ma h2{font-size:1.15rem}.ma ul{list-style:none;padding:0;margin:8px 0 0}.ma a{display:inline-block;padding:5px 0;color:var(--tinta)}
.ma .an2{grid-column:1/-1}.ma .an2 ul{columns:190px;column-gap:28px}
CSS) ?>

</style></head><body>
<header class="cab"><?php if (hayPs()) {
        echo '<nav class="co" aria-label="Consolas"><div class="an">';
        foreach (['switch' => 'Nintendo Switch', 'ps5' => 'PS5 y PS4'] as $k => $t)
            echo '<a href="' . base() . (PLAT[$k]['pre'] ?: '/') . '"' . ($k === plat() ? ' aria-current="true"' : '') . ">$t</a>";
        echo '</div></nav>';
    } ?><div class="an"><a class="marca" href="<?= base() . raiz() ?>"><svg viewBox="0 0 30 20" aria-hidden="true"><path d="M8 0h22v20H8L0 10z" fill="#ffd400"/><circle cx="9" cy="10" r="2.4" fill="#20124d"/></svg><?= h(nombre()) ?></a>
<nav aria-label="Principal"><?php foreach (plat() === 'ps5' ? ['/ps5/ofertas-recientes', '/ps5/version-ps5', '/ps4', '/ps5/mejor-valorados', '/ps5/acaban-pronto', '/ps5/mayor-descuento']
    : ['/novedades', '/switch', '/switch-2', '/demos', '/mejor-valorados', '/acaban-pronto'] as $r) echo '<a href="' . base() . $r . '">' . h(secciones()[$r][3]) . '</a>'; ?></nav>
<form class="busca" action="<?= base() ?>/" role="search"><label class="oculto" for="q">Buscar un juego</label>
<input id="q" name="q" type="search" placeholder="Buscar un juego" value="<?= h($_GET['q'] ?? '') ?>"><button>Buscar</button></form></div></header>
<main>
<?php
}

function pie(): void
{
    $grupos = ['Precio' => [], 'Edad' => [], 'Jugadores' => [], 'Listas' => [], 'Géneros' => [], 'Editoras' => []];
    foreach (secciones() as $r => $x) {
        $tr = substr($r, strlen(str_starts_with($r, pl('pre') . '/') ? pl('pre') : ''));
        $t = ['precio' => 'Precio', 'edad' => 'Edad', 'jugadores' => 'Jugadores', 'genero' => 'Géneros', 'editora' => 'Editoras'][explode('/', $tr)[1]] ?? 'Listas';
        $grupos[$t][$r] = $x[3] . ($t === 'Jugadores' ? ' jugadores' : '');
    }
    echo '</main><footer><div class="an"><div class="ma">';
    foreach ($grupos as $t => $l) {
        if (!$l) continue;
        echo '<div' . (count($l) > 8 ? ' class="an2"' : '') . "><h2>$t</h2><ul>";
        foreach ($l as $r => $x) echo '<li><a href="' . base() . h($r) . '">' . h($x) . '</a></li>';
        echo '</ul></div>';
    }
    ?>
</div><p>Suscríbete por RSS: <?php if (plat() === 'ps5'): ?><a href="<?= base() ?>/ps5/rss">nuevas ofertas de PS5 y PS4</a><?php else: ?><a href="<?= base() ?>/rss">todas las novedades</a>, <a href="<?= base() ?>/rss/ofertas">solo ofertas</a> o <a href="<?= base() ?>/rss/demos">solo demos</a><?php endif ?>.</p><p>Web no oficial, sin relación con Nintendo ni con Sony. Los precios son los de la <?= pl('tienda') ?> de España y pueden cambiar: comprueba el precio final en la tienda. Notas y tráilers de IGDB y YouTube.</p>
</div></footer><script>
// Tráilers del listado: al pasar el ratón, vista previa sin sonido; con el botón, vídeo con sonido y controles
(()=>{
let actual=null,espera=0;
const quitar=()=>{clearTimeout(espera);if(actual){actual.querySelector('iframe')?.remove();actual.classList.remove('sonando');actual=null}};
const poner=(v,previa)=>{
  quitar();
  const f=document.createElement('iframe');
  f.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';f.allowFullscreen=true;
  f.referrerPolicy='strict-origin-when-cross-origin';f.title='Tráiler';
  if(previa){f.className='previa';f.tabIndex=-1}
  f.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(v.dataset.trailer)+'?autoplay=1&playsinline=1&rel=0'+(previa?'&mute=1&controls=0':'');
  v.append(f);v.classList.toggle('sonando',!previa);actual=v;
};
document.querySelectorAll('[data-trailer]').forEach(v=>{
  v.querySelector('button').addEventListener('click',e=>{e.preventDefault();poner(v,false)});
  v.addEventListener('pointerenter',e=>{
    if(e.pointerType!=='mouse'||matchMedia('(prefers-reduced-motion: reduce)').matches||v.classList.contains('sonando'))return;
    clearTimeout(espera);espera=setTimeout(()=>poner(v,true),350);
  });
  v.addEventListener('pointerleave',e=>{
    if(e.pointerType!=='mouse')return;
    clearTimeout(espera);if(actual===v&&!v.classList.contains('sonando'))quitar();
  });
});
})();
</script></body></html>
<?php
}

/** Listado: imagen enlazada a la ficha, con el tráiler al pasar el ratón o con el botón */
function video(array $j, bool $primera = false): void
{
    echo '<div class="v"' . ($j['trailer'] ? ' data-trailer="' . h($j['trailer']) . '"' : '') . '>'
        . '<a href="' . base() . h(rutaJuego($j)) . '" tabindex="-1" aria-hidden="true"><img src="' . h($j['imagen']) . '" alt="' . h($j['titulo']) . '"' . ($primera ? ' fetchpriority="high"' : ' loading="lazy"') . '></a>';
    if ($j['demo']) echo '<span class="de">Demo gratis</span>';
    if ($j['trailer']) echo '<button type="button" aria-label="Ver tráiler de ' . h($j['titulo']) . '">▶ Tráiler</button>';
    echo '</div>';
}

/** Ficha: el tráiler empieza solo (sin sonido, porque los navegadores no dejan arrancar con él) */
function videoFicha(array $j): void
{
    echo '<div class="v"><img src="' . h($j['imagen']) . '" alt="' . h($j['titulo']) . '">';
    if ($j['trailer']) echo '<iframe src="https://www.youtube-nocookie.com/embed/' . h(rawurlencode($j['trailer']))
        . '?autoplay=1&amp;mute=1&amp;playsinline=1&amp;rel=0" title="Tráiler de ' . h($j['titulo'])
        . '" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>';
    echo '</div>';
}


/** Etiqueta con el precio, precio anterior y descuento */
function precioHtml(array $j): string
{
    if (!enOferta($j)) return $j['precio'] === null ? '' : '<div class="pr"><span class="et n">' . ($j['precio'] > 0 ? euros($j['precio']) : 'Gratis') . '</span><span>Sin rebaja</span></div>';
    return '<div class="pr"><span class="et">' . euros($j['precio_oferta']) . '</span><span><b>-' . (int) $j['descuento'] . '%</b> <s><span class="oculto">Antes </span>' . euros($j['precio']) . '</s></span></div>';
}

function consola(array $j): string
{
    return CONSOLA[$j['consola']] ?? '';
}

function jugadores(array $j): string
{
    if (!$j['jugadores_max']) return '';
    return $j['jugadores_max'] > 1 ? 'hasta ' . (int) $j['jugadores_max'] . ' jugadores' : '1 jugador';
}

function votos(array $j): string
{
    return number_format((int) $j['nota_votos'], 0, ',', '.') . ((int) $j['nota_votos'] === 1 ? ' voto' : ' votos');
}

/** Fecha de Nintendo (UTC) en hora de España */
function dia(?string $f, string $formato = 'd/m/Y'): string
{
    return $f ? (new DateTime($f))->setTimezone(new DateTimeZone('Europe/Madrid'))->format($formato) : '';
}

function fin(array $j): string
{
    // Si acaba de madrugada, el último día completo es el anterior
    return $j['oferta_fin'] ? dia(gmdate('Y-m-d\TH:i:s\Z', strtotime($j['oferta_fin']) - 7200)) : '';
}

/** "hoy", "ayer" o "el 17/12/2026" */
function cuando(string $f): string
{
    $z = new DateTimeZone('Europe/Madrid');
    $d = dia($f);
    if ($d === (new DateTime('now', $z))->format('d/m/Y')) return '<strong>hoy</strong>';
    if ($d === (new DateTime('yesterday', $z))->format('d/m/Y')) return '<strong>ayer</strong>';
    return "el $d";
}

/** Desde cuándo está en oferta y desde cuándo tiene demo */
function desde(array $j): array
{
    $l = [];
    if (enOferta($j) && $j['oferta_inicio']) $l[] = 'En oferta desde ' . cuando($j['oferta_inicio']);
    if ($j['activa'] && $j['demo'] && $j['demo_desde']) $l[] = 'Con demo desde ' . cuando($j['demo_desde']);
    return $l;
}

/** "Acaba hoy", "Acaba mañana" o "Hasta el 31/12/2026" */
function plazo(array $j): string
{
    if (!enOferta($j) || !$f = fin($j)) return '';
    $z = new DateTimeZone('Europe/Madrid');
    if ($f === (new DateTime('now', $z))->format('d/m/Y')) return '<span class="u">Acaba hoy</span>';
    if ($f === (new DateTime('tomorrow', $z))->format('d/m/Y')) return '<span class="u">Acaba mañana</span>';
    return "Hasta el $f";
}

/** Cuándo sale el juego; sirve de referencia en las demos sin fecha conocida */
function salida(array $j): string
{
    if (!$j['lanzamiento']) return '';
    if ($j['lanzamiento'] >= '2040') return 'Juego sin fecha de salida';
    return ($j['lanzamiento'] > date('Y-m-d') ? 'El juego sale el ' : 'Juego del ') . date('d/m/Y', strtotime($j['lanzamiento']));
}

function tarjeta(array $j, bool $demos = false): void
{
    echo '<article class="j">';
    video($j);
    echo precioHtml($j) . '<h3><a href="' . base() . h(rutaJuego($j)) . '">' . h($j['titulo']) . '</a></h3>';
    $d = array_filter([CORTA[$j['consola']], jugadores($j), $j['edad'] !== null ? 'PEGI ' . (int) $j['edad'] : '']);
    echo '<p class="m">' . ($j['nota'] !== null && $j['nota_votos'] >= 5 ? '<strong>Nota ' . round($j['nota']) . '</strong> de 100, ' . votos($j) : 'Sin nota') . '</p>';
    echo '<p class="m">' . implode(', ', $d) . '</p>';
    foreach (array_filter([...desde($j), $demos && !$j['demo_desde'] ? salida($j) : '', plazo($j)]) as $p) echo "<p class=\"m\">$p</p>";
    echo '</article>';
}

function selector(string $n, string $titulo, array $op): string
{
    $x = "<label><span>$titulo</span><select name=\"$n\"><option value=\"\">Da igual</option>";
    foreach ($op as $v => $t)
        $x .= '<option value="' . h($v) . '"' . ((string) ($_GET[$n] ?? '') === (string) $v ? ' selected' : '') . '>' . h($t) . '</option>';
    return "$x</select></label>";
}

function filtros(bool $abierto): void
{
    ?>
<details class="fi"<?= $abierto ? ' open' : '' ?>><summary>Filtrar y ordenar</summary><form action="<?= base() . raiz() ?>">
<?php foreach (['novedades', 'desde', 'estreno', 'dias', 'dto'] as $k) if (is_numeric($_GET[$k] ?? null)) echo '<input type="hidden" name="' . $k . '" value="' . h($_GET[$k]) . '">';
if (($_GET['q'] ?? '') !== '') echo '<input type="hidden" name="q" value="' . h($_GET['q']) . '">'; ?>
<?= selector('consola', 'Consola', plat() === 'ps5' ? [5 => 'Versión PS5', 4 => 'PS4'] : [1 => 'Switch', 2 => 'Switch 2']) ?>
<?= selector('genero', 'Género', array_combine(generos(), generos())) ?>
<?= selector('jugadores', 'Jugadores', [2 => '2 o más', 4 => '4 o más', 8 => '8 o más']) ?>
<?= selector('edad', 'Edad', [3 => 'Hasta PEGI 3', 7 => 'Hasta PEGI 7', 12 => 'Hasta PEGI 12', 16 => 'Hasta PEGI 16']) ?>
<?= selector('nota', 'Nota', [60 => '60 o más', 70 => '70 o más', 80 => '80 o más', 90 => '90 o más']) ?>
<?php if (plat() !== 'ps5') echo selector('demo', 'Demo', [2 => 'Ofertas con demo', 1 => 'Todos los que tienen demo']); ?>
<?= selector('max', 'Precio', [5 => 'Hasta 5 €', 10 => 'Hasta 10 €', 20 => 'Hasta 20 €']) ?>
<label><span>Ordenar por</span><select name="orden"><?php foreach (['popular' => plat() === 'ps5' ? 'Más populares' : 'Más descargados', 'nota' => 'Mejor nota',
    'descuento' => 'Mayor descuento', 'precio' => 'Más baratos', 'fin' => 'Acaban antes', 'nuevo' => 'Más recientes', 'inicio' => 'Promos más recientes'] + (plat() === 'ps5' ? [] : ['demo' => 'Demos más recientes']) as $v => $t)
    echo "<option value=\"$v\"" . (($_GET['orden'] ?? '') === $v ? ' selected' : '') . ">$t</option>"; ?></select></label>
<button class="bo">Aplicar</button></form></details>
<?php
}

function paginas(string $ruta, int $pag, int $total, array $propios): void
{
    global $CFG;
    $n = (int) ceil($total / $CFG['por_pagina']);
    if ($n < 2) return;
    unset($propios['pag']);
    echo '<nav class="pg" aria-label="Páginas">';
    $ant = 0;
    foreach (range(1, $n) as $p) {
        if ($p > 1 && $p < $n && abs($p - $pag) > 2) continue;
        if ($p - $ant > 1) echo '<span class="hu">…</span>';
        $q = ($p > 1 ? ['pag' => $p] : []) + $propios;
        echo $p === $pag ? "<span class=\"ya\" aria-current=\"page\">$p</span>"
            : '<a href="' . base() . h($ruta . ($q ? '?' . http_build_query($q) : '')) . "\">$p</a>";
        $ant = $p;
    }
    echo '</nav>';
}

function migas(array $m): array
{
    $n = 0;
    return ['@type' => 'BreadcrumbList', 'itemListElement' => array_map(function ($t, $r) use (&$n) {
        return ['@type' => 'ListItem', 'position' => ++$n, 'name' => $t, 'item' => absoluta($r)];
    }, array_keys($m), $m)];
}

function migasHtml(array $m): void
{
    $ult = array_key_last($m);
    echo '<nav class="mi" aria-label="Estás en">';
    foreach ($m as $t => $r) echo $t === $ult ? '<span>' . h($t) . '</span>' : '<a href="' . base() . h($r) . '">' . h($t) . '</a> / ';
    echo '</nav>';
}

function listaLd(string $nombre, array $filas, int $total, int $n = 0): array
{
    return ['@type' => 'ItemList', 'name' => $nombre, 'numberOfItems' => $total, 'itemListElement' => array_map(function ($j) use (&$n) {
        return ['@type' => 'ListItem', 'position' => ++$n, 'name' => $j['titulo'], 'url' => absoluta(rutaJuego($j))];
    }, $filas)];
}

/** Frase con datos reales de la selección, distinta en cada página */
function resumen(array $filtros, int $total): string
{
    if (!$total) return '';
    $num = number_format($total, 0, ',', '.');
    if (($filtros['demo'] ?? '') === '1' || ($filtros['q'] ?? '') !== '') {
        $of = consultar(['demo' => '2', 'pag' => '1'] + $filtros, 1)[0];
        $t = $total === 1 ? 'Hay 1 juego.' : "Hay $num juegos.";
        return ($filtros['demo'] ?? '') === '1' && $of ? rtrim($t, '.') . ' y ' . ($of === 1 ? '1 está rebajado' : number_format($of, 0, ',', '.') . ' están rebajados') . ' ahora.' : $t;
    }
    [$w, $a] = donde($filtros);
    $s = db()->prepare("SELECT MIN(precio_oferta) p, MAX(descuento) d FROM juegos WHERE $w");
    $s->execute($a);
    $x = $s->fetch();
    if ($x['p'] === null) return $total === 1 ? 'Hay 1 juego.' : "Hay $num juegos.";
    $t = ($total === 1 ? 'Ahora hay 1 juego' : 'Ahora hay ' . $num . ' juegos') . ', desde ' . euros($x['p']) . " y con descuentos de hasta el {$x['d']}%.";
    $m = consultar(['orden' => 'nota', 'pag' => '1'] + $filtros, 1)[2][0] ?? null;
    if ($m && enOferta($m) && $m['nota_votos'] >= 5) $t .= " El mejor valorado es {$m['titulo']}, con un " . round($m['nota']) . ' sobre 100, por ' . euros($m['precio_oferta']) . '.';
    return $t;
}

function preguntas(): array
{
    if (plat() === 'ps5') return [
        '¿De dónde salen los precios?' => 'De la PlayStation Store de España. Se revisan varias veces al día. El precio que vale es siempre el que veas en la tienda al comprar.',
        '¿Hace falta PlayStation Plus?' => 'No para estos precios: aquí no salen los descuentos exclusivos de suscriptores. Algunos juegos sí piden PlayStation Plus para jugar en línea; lo indica su página en la tienda.',
        '¿Aquí se compran los juegos?' => 'No. Desde cada ficha puedes ir a la página del juego en la PlayStation Store, y la compra se hace allí.',
        '¿Qué significa la nota?' => 'Es una media sobre 100 de usuarios y crítica recogida por IGDB, una base de datos de videojuegos. Si un juego tiene menos de cinco votos no se muestra en los listados, porque diría poco.',
        '¿Puedo jugar en PS5 a un juego de PS4?' => 'En casi todos los casos sí, aunque hay unas pocas excepciones. Antes de comprar, mira la compatibilidad en la página del juego en la tienda.',
        '¿Qué indica el número PEGI?' => 'La edad mínima recomendada según el contenido: violencia, lenguaje, miedo y otros. No mide la dificultad, así que un PEGI 3 puede ser complicado para un niño de tres años.',
    ];
    return [
        '¿De dónde salen los precios?' => 'De la eShop de Nintendo en España. Se revisan varias veces al día y cada ficha indica hasta qué fecha dura la oferta. El precio que vale es siempre el que veas en la tienda al comprar.',
        '¿Aquí se compran los juegos?' => 'No. Desde cada ficha puedes ir a la página del juego en la tienda de Nintendo, y la compra se hace allí.',
        '¿Qué significa la nota?' => 'Es una media sobre 100 de usuarios y crítica recogida por IGDB, una base de datos de videojuegos. Si un juego tiene menos de cinco votos no se muestra en los listados, porque diría poco.',
        '¿Qué indica el número PEGI?' => 'La edad mínima recomendada según el contenido: violencia, lenguaje, miedo y otros. No mide la dificultad, así que un PEGI 3 puede ser complicado para un niño de tres años.',
        '¿Cómo se prueba un juego con demo?' => 'Los juegos con demo llevan el aviso «Demo gratis». La demo se descarga sin pagar desde la página del juego en la eShop, en la consola o en la web de Nintendo con tu cuenta. En «Con demo» están todos, también los que no tienen rebaja.',
        '¿Puedo jugar en Switch 2 a un juego de Switch?' => 'En la mayoría de los casos sí, pero hay excepciones. Antes de comprar, mira la compatibilidad en la página del juego en la tienda de Nintendo.',
    ];
}

/** Juego destacado: uno distinto cada día entre los populares con buena nota y buen descuento */
function destacado(): ?array
{
    $f = consultar(['nota' => '80', 'dto' => '50', 'edad' => '16'], 60)[2];
    $f = array_values(array_filter($f, fn($j) => $j['nota_votos'] >= 50 && $j['trailer'])) ?: $f;
    $f = array_slice($f, 0, 12);
    return $f ? $f[(int) date('z') % count($f)] : null;
}

function portada(): void
{
    global $CFG;
    [$total, , $filas] = consultar([]);
    $d = destacado();
    $faq = preguntas();
    $la = pl('largo');
    $desc = 'Juegos de ' . pl('ambas') . ' rebajados en la ' . pl('tienda') . ' de España, con nota, tráiler, jugadores y edad recomendada.';
    $ld = [['@type' => 'CollectionPage', 'name' => "Ofertas de $la", 'description' => $desc, 'url' => absoluta(raiz()), 'inLanguage' => 'es-ES',
            'mainEntity' => listaLd("Ofertas de $la", $filas, $total)],
        ['@type' => 'FAQPage', 'mainEntity' => array_map(fn($p, $r) => ['@type' => 'Question', 'name' => $p,
            'acceptedAnswer' => ['@type' => 'Answer', 'text' => $r]], array_keys($faq), $faq)]];
    cabecera('Ofertas de ' . pl('ambas') . ' (' . mes() . ')', $desc, absoluta(raiz()), $ld, (bool) $filas, $d['imagen'] ?? '');
    ?>
<div class="hero"><div class="an"><div><h1>Ofertas de <?= $la ?> que merecen la pena</h1>
<p><?= plat() === 'ps5' ? 'Lo más popular de lo rebajado en la PlayStation Store' : 'Todo lo rebajado en la eShop' ?> de España, con su nota y su tráiler para decidir antes de comprar.</p>
<p><?= h(resumen([], $total)) ?></p></div>
<?php if ($d) {
        echo '<div>';
        video($d, true);
        echo precioHtml($d) . '<p class="t"><a href="' . base() . h(rutaJuego($d)) . '">' . h($d['titulo']) . '</a></p><p class="m">Nota ' . round($d['nota']) . ' de 100. ' . strip_tags(plazo($d)) . '.</p></div>';
    } ?>
</div></div><div class="an">
<?php
    $estantes = [
        ['Promociones más recientes', '/ofertas-recientes', ['desde' => '15', 'orden' => 'inicio']],
        ['Demos más recientes', '/demos-recientes', ['demo' => '1', 'estreno' => '120', 'orden' => 'demo']],
        ['Acaban pronto', '/acaban-pronto', ['dias' => '3']],
        ['Los mejor valorados por menos de 10 €', '/mejor-valorados', ['nota' => '80', 'max' => '10']],
        ['Para jugar con niños', '/edad/7', ['edad' => '7', 'jugadores' => '2', 'nota' => '70']],
        ['Para cuatro o más', '/jugadores/4', ['jugadores' => '4', 'nota' => '70', 'orden' => 'descuento']],
        ['Pruébalos gratis con su demo', '/demos', ['demo' => '1', 'nota' => '70']],
        ['Switch 2', '/switch-2', ['consola' => '2']],
    ];
    if (plat() === 'ps5') $estantes = [
        ['Promociones más recientes', '/ps5/ofertas-recientes', ['desde' => '15', 'orden' => 'inicio']],
        ['Los más populares', '/ps5/version-ps5', ['consola' => '5']],
        ['Acaban pronto', '/ps5/acaban-pronto', ['dias' => '3']],
        ['Los mejor valorados por menos de 10 €', '/ps5/mejor-valorados', ['nota' => '80', 'max' => '10']],
        ['Para jugar con niños', '/ps5/edad/7', ['edad' => '7', 'jugadores' => '2', 'nota' => '60']],
        ['Para dos o más', '/ps5/jugadores/2', ['jugadores' => '2', 'nota' => '70', 'orden' => 'descuento']],
        ['PS4', '/ps4', ['consola' => '4']],
    ];
    $vistos = $d ? [$d['titulo'] => 1] : [];
    foreach ($estantes as [$t, $r, $f]) {
        $e = $aqui = [];
        $rec = str_ends_with($r, '-recientes');
        foreach (consultar($f, 40)[2] as $j) {
            // Sin repetir las dos versiones de un juego ni, salvo en lo más reciente, juegos de otro estante
            if (isset($aqui[$j['titulo']]) || (!$rec && isset($vistos[$j['titulo']])) || count($e) >= ($rec ? 8 : 4)) continue;
            $aqui[$j['titulo']] = 1;
            $vistos[$j['titulo']] = 1;
            $e[] = $j;
        }
        if (count($e) < 4) continue;
        echo "<section class=\"es\"><div class=\"ti\"><h2>$t</h2><a href=\"" . base() . "$r\">Ver todos</a></div><div class=\"fila\">";
        foreach ($e as $j) tarjeta($j, $r === '/demos-recientes');
        echo '</div></section>';
    }
    if (plat() === 'switch' && hayPs()) {
        plat('ps5');
        $e = $aqui = [];
        foreach (consultar(['nota' => '75', 'dto' => '30', 'consola' => '5'], 30)[2] ?: consultar([], 30)[2] as $j) if (!isset($aqui[$j['titulo']]) && count($e) < 4) {
            $aqui[$j['titulo']] = 1;
            $e[] = $j;
        }
        echo '<section class="es"><div class="ti"><h2>También en PS5</h2><a href="' . base() . '/ps5">Ver las ofertas de PS5</a></div><div class="fila">';
        foreach ($e as $j) tarjeta($j);
        echo '</div></section>';
        plat('switch');
    }
    echo '<section class="es" id="todas"><div class="ti"><h2>Todas las ofertas</h2></div>';
    filtros(false);
    if (!$filas) echo '<p>Todavía no hay ofertas cargadas. Vuelve en unos minutos.</p>';
    echo '<div class="g">';
    foreach ($filas as $j) tarjeta($j);
    echo '</div>';
    paginas(raiz(), 1, $total, []);
    echo '</section><section class="es"><div class="ti"><h2>Preguntas frecuentes</h2></div>';
    foreach ($faq as $p => $r) echo '<details class="pf"><summary>' . h($p) . '</summary><p>' . h($r) . '</p></details>';
    echo '</section></div>';
    pie();
}

function listado(string $ruta, string $titulo, string $desc, string $corto, array $filtros, bool $indexar): void
{
    global $CFG;
    $propios = $_GET;
    $_GET = $filtros + $_GET;
    [$total, $pag, $filas] = consultar();
    $q = trim($_GET['q'] ?? '');
    if ($q !== '') [$titulo, $desc, $corto] = ["Resultados de “{$q}”", 'Juegos en oferta o con demo cuyo título o editora coincide con la búsqueda.', 'Búsqueda'];
    elseif ($ruta === raiz()) {
        $como = isset($_GET['desde']) ? '/ofertas-recientes' : (isset($_GET['estreno']) ? '/demos-recientes' : (($_GET['novedades'] ?? '') === '15' ? '/novedades' : (($_GET['demo'] ?? '') === '1' ? '/demos' : '')));
        if ($x = secciones()[pl('pre') . $como] ?? null) [, $titulo, $desc, $corto] = $x;
    }
    $canonica = absoluta($ruta) . ($indexar && $pag > 1 ? "?pag=$pag" : '');
    $migas = ['Ofertas' . (plat() === 'ps5' ? ' de PS5' : '') => raiz(), $corto => $ruta];
    $res = $q === '' || $total ? resumen($_GET, $total) : '';
    $ld = [['@type' => 'CollectionPage', 'name' => $titulo, 'description' => $desc, 'url' => $canonica, 'inLanguage' => 'es-ES',
        'mainEntity' => listaLd($titulo, $filas, $total, ($pag - 1) * $CFG['por_pagina'])], migas($migas)];
    cabecera($titulo . ' (' . mes() . ')' . ($pag > 1 ? ", página $pag" : ''), trim("$desc $res"), $canonica, $ld, $indexar && $filas, $filas[0]['imagen'] ?? '');
    echo '<div class="an">';
    migasHtml($migas);
    echo '<div class="in"><h1>' . h($titulo) . '</h1><p>' . h(trim("$desc $res")) . '</p></div>';
    // Accesos a páginas del mismo tipo
    $sin = fn($r) => substr($r, strlen(str_starts_with($r, pl('pre') . '/') ? pl('pre') : ''));
    $tipo = explode('/', $sin($ruta))[1] ?? '';
    $her = array_filter(secciones(), fn($r) => in_array($tipo, ['precio', 'edad', 'jugadores', 'genero', 'editora'], true) ? str_starts_with($sin($r), "/$tipo/") : substr_count($sin($r), '/') === 1, ARRAY_FILTER_USE_KEY);
    echo '<ul class="ch">';
    $feed = ['/novedades' => '/rss', '/ofertas-recientes' => '/rss/ofertas', '/demos-recientes' => '/rss/demos', '/ps5/ofertas-recientes' => '/ps5/rss'][$ruta] ?? '';
    if ($feed) echo '<li><a href="' . base() . $feed . '">RSS</a></li>';
    foreach ($her as $r => $x) echo '<li><a href="' . base() . h($r) . '"' . ($r === $ruta ? ' aria-current="page"' : '') . '>' . h($x[3]) . '</a></li>';
    echo '</ul>';
    filtros($ruta === raiz() && $q === '');
    if (!$filas) echo '<p>Ningún juego coincide. Quita algún filtro o <a href="' . base() . raiz() . '">mira todas las ofertas</a>.</p>';
    echo '<h2 class="oculto">Juegos</h2><div class="g">';
    foreach ($filas as $j) tarjeta($j, ($_GET['orden'] ?? '') === 'demo');
    echo '</div>';
    paginas($ruta, $pag, $total, $propios);
    echo '</div>';
    pie();
}

function idiomas(array $j): string
{
    $t = ['spanish' => 'español', 'english' => 'inglés', 'french' => 'francés', 'german' => 'alemán', 'italian' => 'italiano', 'portuguese' => 'portugués',
        'dutch' => 'neerlandés', 'russian' => 'ruso', 'japanese' => 'japonés', 'chinese' => 'chino', 'korean' => 'coreano', 'polish' => 'polaco'];
    $l = array_unique(array_map('trim', explode(',', mb_strtolower($j['idiomas']))));
    return implode(', ', array_intersect_key($t, array_flip($l))); // español primero
}

/** El mismo juego en otras consolas, con aviso de dónde sale más barato */
function otrasConsolas(array $j): void
{
    if (!$j['igdb_id']) return;
    $s = db()->prepare('SELECT * FROM juegos WHERE igdb_id=CAST(? AS INTEGER) AND id<>? AND activa=1 AND COALESCE(precio_oferta,precio) > 0 ORDER BY COALESCE(precio_oferta,precio), ranking LIMIT 12');
    $s->execute([$j['igdb_id'], $j['id']]);
    $pvp = fn($x) => (float) (enOferta($x) ? $x['precio_oferta'] : $x['precio']);
    $mejor = [];
    foreach ($s->fetchAll() as $o) if ($o['consola'] != $j['consola'] && (!isset($mejor[$o['consola']]) || $pvp($o) < $pvp($mejor[$o['consola']]))) $mejor[$o['consola']] = $o;
    if (!$mejor) return;
    ksort($mejor);
    $aqui = $j['activa'] ? $pvp($j) : 0;
    $min = min(array_map($pvp, $mejor));
    echo '<h2 class="ot">En otras consolas</h2><ul class="ot">';
    foreach ($mejor as $c => $o) {
        // Otra edición no es comparable: se enseña su nombre y no se dice que sea más barata
        $igual = normal($o['titulo']) === normal($j['titulo']);
        echo '<li><a href="' . base() . h(rutaJuego($o)) . '">' . CONSOLA[$c] . '</a>, ' . euros($pvp($o)) . (enOferta($o) ? '' : ', sin rebaja')
            . ($igual ? ($aqui > 0 && $pvp($o) < $aqui && $pvp($o) === $min ? '. <strong>Más barato aquí</strong>' : '') : ' (' . h($o['titulo']) . ')') . '</li>';
    }
    echo '</ul>';
}

function ficha(string $id, string $ruta): void
{
    global $CFG;
    $s = db()->prepare('SELECT * FROM juegos WHERE id=?');
    $s->execute([$id]);
    if (!$j = $s->fetch()) {
        noEncontrada();
        return;
    }
    if (rutaJuego($j) !== $ruta) {
        header('Location: ' . absoluta(rutaJuego($j)), true, 301);
        return;
    }
    plat($j['consola'] >= 4 ? 'ps5' : 'switch');
    $ti = pl('tienda');
    $viva = enOferta($j);
    $demo = $j['activa'] && $j['demo'];
    $cons = consola($j);
    $url = absoluta($ruta);
    $gen = array_values(array_intersect($j['generos'] === '' ? [] : explode('|', $j['generos']), generos()));
    $edi = array_search(mb_strtolower($j['editor']), array_map('mb_strtolower', editores()), true);
    $idi = idiomas($j);
    $esp = str_starts_with($idi, 'español');

    // Texto con los datos del juego
    $txt = $viva ? "{$j['titulo']} para $cons cuesta ahora " . euros($j['precio_oferta']) . " en la $ti de España, un {$j['descuento']}% menos que los " . euros($j['precio'])
            . ' habituales' . ($j['oferta_inicio'] ? ($j['consola'] >= 4 ? '. La vimos por primera vez el ' : '. La oferta empezó el ') . dia($j['oferta_inicio']) . (fin($j) ? ' y dura hasta el ' . fin($j) : '') : (fin($j) ? '. La oferta dura hasta el ' . fin($j) : '')) . '.'
        : "{$j['titulo']} para $cons no está rebajado ahora mismo en la $ti de España" . ($j['activa'] && $j['precio'] > 0 ? ' y cuesta ' . euros($j['precio']) : '') . '.';
    if ($demo) $txt .= ' Tiene una demo gratis para probarlo antes de comprar.';
    if ($j['jugadores_max']) $txt .= $j['jugadores_max'] > 1 ? " Admite hasta {$j['jugadores_max']} jugadores" : ' Es para un jugador';
    if ($j['edad'] !== null) $txt .= ($j['jugadores_max'] ? ' y tiene' : ' Tiene') . " clasificación PEGI {$j['edad']}";
    if ($j['jugadores_max'] || $j['edad'] !== null) $txt .= '.';
    if ($idi !== '') $txt .= $esp ? ' Está disponible en español.' : ' La tienda no indica que esté en español.';
    $s = db()->prepare('SELECT MIN(precio) p, MIN(dia) d, COUNT(*) n FROM historial WHERE id=?');
    $s->execute([$id]);
    $his = $s->fetch();
    if ($his['n'] > 1) $txt .= ' El precio más bajo que hemos visto desde el ' . date('d/m/Y', strtotime($his['d'])) . ' es de ' . euros($his['p']) . '.';

    $venta = $viva || ($j['activa'] && $j['precio'] > 0);
    // Sin aggregateRating: la nota es de IGDB, no de usuarios de esta web. Product solo si hay oferta que enseñar
    $juego = ['@type' => $venta ? ['VideoGame', 'Product'] : 'VideoGame', '@id' => "$url#juego", 'name' => $j['titulo'], 'url' => $url, 'image' => array_values(array_unique(array_filter([$j['imagen'], $j['imagen_cuadrada']]))),
        'description' => $j['resumen'] ?: $txt, 'gamePlatform' => $cons, 'applicationCategory' => 'Game', 'operatingSystem' => $cons, 'sku' => $j['id']];
    if ($gen) $juego['genre'] = $gen;
    if ($j['editor']) $juego += ['publisher' => ['@type' => 'Organization', 'name' => $j['editor']], 'brand' => ['@type' => 'Brand', 'name' => $j['editor']]];
    if (!$venta) unset($juego['brand'], $juego['sku']);
    if ($j['edad'] !== null) $juego['contentRating'] = "PEGI {$j['edad']}";
    if ($j['lanzamiento'] && $j['lanzamiento'] < '2040') $juego['datePublished'] = $j['lanzamiento'];
    if ($esp) $juego['inLanguage'] = 'es';
    if ($j['jugadores_max']) {
        $juego['numberOfPlayers'] = ['@type' => 'QuantitativeValue', 'minValue' => (int) ($j['jugadores_min'] ?: 1), 'maxValue' => (int) $j['jugadores_max']];
        $juego['playMode'] = $j['jugadores_max'] > 1 ? 'https://schema.org/MultiPlayer' : 'https://schema.org/SinglePlayer';
    }
    if ($venta) $juego['offers'] = array_filter(['@type' => 'Offer', 'price' => number_format($viva ? $j['precio_oferta'] : $j['precio'], 2, '.', ''),
        'priceCurrency' => 'EUR', 'validFrom' => $viva ? $j['oferta_inicio'] : null, 'priceValidUntil' => $viva && $j['oferta_fin'] ? substr($j['oferta_fin'], 0, 10) : null,
        'availability' => 'https://schema.org/InStock', 'itemCondition' => 'https://schema.org/NewCondition', 'url' => $j['url'],
        'seller' => ['@type' => 'Organization', 'name' => $j['consola'] >= 4 ? 'PlayStation Store' : 'Nintendo eShop'],
        'priceSpecification' => !$viva ? null : ['@type' => 'UnitPriceSpecification', 'priceType' => 'https://schema.org/StrikethroughPrice',
            'price' => number_format($j['precio'], 2, '.', ''), 'priceCurrency' => 'EUR']]);
    $corto = CORTA[$j['consola']];
    $migas = ['Ofertas' => raiz(), $corto => [1 => '/switch', 2 => '/switch-2', 4 => '/ps4', 5 => '/ps5/version-ps5'][$j['consola']], $j['titulo'] => $ruta];
    cabecera($viva ? "{$j['titulo']} en oferta para $corto: " . euros($j['precio_oferta']) . " (-{$j['descuento']}%)" : "{$j['titulo']} para $corto: " . ($demo ? 'demo gratis, ' : '') . 'precio, nota y tráiler',
        mb_strimwidth($txt, 0, 300, '…'), $url, [$juego, migas($migas)], true, $j['imagen']);

    echo '<div class="an">';
    migasHtml($migas);
    echo '<div class="fc">';
    videoFicha($j);
    echo '<div class="pa"><h1>' . h($j['titulo']) . '</h1>';
    echo $viva ? precioHtml($j) . '<p>' . plazo($j) . '</p>' : (($j['activa'] ? precioHtml($j) : '') ?: '<p>Ahora mismo no está en oferta.</p>');
    if ($demo) echo '<p><strong>Tiene demo gratis.</strong> Se descarga desde su página en la eShop.</p>';
    echo '<a class="bo" href="' . h($j['url']) . '" rel="nofollow noopener" target="_blank">Ver en la ' . $ti . '</a>';
    if ($j['nota'] !== null) echo '<div class="no"><b>' . round($j['nota']) . '</b><span>sobre 100, con ' . votos($j) . ' en IGDB' . ($j['nota_votos'] < 5 ? '. Son pocos votos para fiarse' : '') . '</span></div>';
    echo '<dl>';
    $lg = implode(', ', array_map(fn($x) => '<a href="' . base() . pl('pre') . '/genero/' . slug($x) . '">' . h($x) . '</a>', $gen));
    foreach ([($j['consola'] >= 4 ? 'Oferta vista desde' : 'Oferta desde') => $viva ? dia($j['oferta_inicio']) : '', 'Demo desde' => $demo ? dia($j['demo_desde']) : '', 'Consola' => $cons, 'Género' => $lg, 'Jugadores' => ucfirst(jugadores($j)), 'Edad' => $j['edad'] !== null ? 'PEGI ' . (int) $j['edad'] : '',
        'Idiomas' => ucfirst($idi), 'Editora' => $edi ? '<a href="' . base() . pl('pre') . '/editora/' . h($edi) . '">' . h($j['editor']) . '</a>' : h($j['editor']),
        'Lanzamiento' => !$j['lanzamiento'] ? '' : ($j['lanzamiento'] >= '2040' ? 'Sin fecha' : date('d/m/Y', strtotime($j['lanzamiento'])))] as $k => $v)
        if ($v !== '') echo "<dt>$k</dt><dd>$v</dd>";
    echo '</dl>';
    otrasConsolas($j);
    echo '</div><div>' . ($j['resumen'] ? '<p>' . h($j['resumen']) . '</p>' : '') . '<p>' . h($txt) . '</p></div></div>';
    $vistos = [$j['titulo'] => 1];
    $grupos = [];
    if ($gen) $grupos[] = ["Más ofertas de $gen[0]", pl('pre') . '/genero/' . slug($gen[0]), ['genero' => $gen[0], 'edad' => (string) ($j['edad'] ?? 18)]];
    if ($edi) $grupos[] = ["Más ofertas de {$j['editor']}", pl('pre') . "/editora/$edi", ['editor' => $j['editor']]];
    foreach ($grupos as [$t, $r, $f]) {
        $e = [];
        foreach (consultar($f, 30)[2] as $o) {
            if (isset($vistos[$o['titulo']]) || count($e) >= 4) continue;
            $vistos[$o['titulo']] = 1;
            $e[] = $o;
        }
        if (!$e) continue;
        echo '<section class="es"><div class="ti"><h2>' . h($t) . '</h2><a href="' . base() . h($r) . '">Ver todos</a></div><div class="fila">';
        foreach ($e as $o) tarjeta($o);
        echo '</div></section>';
    }
    echo '</div>';
    pie();
}

function noEncontrada(): void
{
    http_response_code(404);
    cabecera('Página no encontrada', 'Esta página no existe.', absoluta('/'), [], false);
    echo '<div class="an in"><h1>Esta página no existe</h1><p>Busca el juego arriba o <a href="' . base() . raiz() . '">mira todas las ofertas</a>.</p></div>';
    pie();
}

/**
 * RSS de novedades. Cada promoción es un elemento con su propio guid, así que un juego que vuelve a
 * rebajarse sale otra vez. Admite los filtros del listado (?consola=2&nota=80&max=10) y ?n=200
 */
function rss(string $tipo): void
{
    global $CFG;
    $f = array_diff_key($_GET, array_flip(['q', 'demo', 'novedades', 'orden', 'pag', 'n']));
    $sql = $par = [];
    if ($tipo !== 'demos') {
        [$w, $a] = donde($f);
        $sql[] = "SELECT *, 'oferta' tipo, oferta_inicio fecha FROM juegos WHERE oferta_inicio IS NOT NULL AND $w";
        $par = $a;
    }
    if ($tipo !== 'ofertas') {
        [$w, $a] = donde(['demo' => '1'] + $f);
        $sql[] = "SELECT *, 'demo' tipo, demo_desde fecha FROM juegos WHERE demo_desde IS NOT NULL AND $w";
        $par = array_merge($par, $a);
    }
    $n = max(1, min(500, (int) ($_GET['n'] ?? 100)));
    $s = db()->prepare('SELECT * FROM (' . implode(' UNION ALL ', $sql) . ") ORDER BY fecha DESC, ranking LIMIT $n");
    $s->execute($par);
    $filas = $s->fetchAll();
    $que = ['ofertas' => 'nuevas ofertas', 'demos' => 'nuevas demos'][$tipo] ?? 'nuevas ofertas y demos';
    $x = fn($t) => htmlspecialchars(preg_replace('/[^\x{9}\x{A}\x{D}\x{20}-\x{D7FF}\x{E000}-\x{FFFD}\x{10000}-\x{10FFFF}]/u', '', (string) $t), ENT_QUOTES | ENT_XML1, 'UTF-8');
    header('Content-Type: application/rss+xml; charset=utf-8');
    echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n"
        . '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/"><channel>'
        . '<title>' . $x("Ofertas de " . pl('corto') . ": $que") . '</title><link>' . $x(absoluta(plat() === 'ps5' ? '/ps5/ofertas-recientes' : '/novedades')) . '</link>'
        . '<description>' . $x("Juegos de " . pl('ambas') . ": $que en la " . pl('tienda') . ' de España') . '</description><language>es-es</language><ttl>60</ttl>'
        . ($filas ? '<lastBuildDate>' . gmdate(DATE_RSS, strtotime($filas[0]['fecha'])) . '</lastBuildDate>' : '')
        . '<atom:link rel="self" type="application/rss+xml" href="' . $x(absoluta(plat() === 'ps5' ? '/ps5/rss' : '/rss' . ($tipo ? "/$tipo" : '')) . ($_GET ? '?' . http_build_query($_GET) : '')) . "\"/>\n";
    foreach ($filas as $j) {
        $c = CORTA[$j['consola']];
        $url = absoluta(rutaJuego($j));
        if ($j['tipo'] === 'oferta') {
            $tit = "{$j['titulo']} ($c): " . euros($j['precio_oferta']) . " (-{$j['descuento']}%)";
            $txt = 'Antes ' . euros($j['precio']) . '. En oferta desde el ' . dia($j['fecha']) . (fin($j) ? ' hasta el ' . fin($j) : '') . '.';
        } else {
            $tit = "{$j['titulo']} ($c): demo gratis";
            $txt = 'Ya tiene demo gratis en la eShop.' . (enOferta($j) ? ' Además está rebajado a ' . euros($j['precio_oferta']) . '.' : ($j['precio'] > 0 ? ' El juego cuesta ' . euros($j['precio']) . '.' : ''));
        }
        if ($j['nota'] !== null && $j['nota_votos'] >= 5) $txt .= ' Nota ' . round($j['nota']) . ' de 100.';
        if ($j['resumen'] !== '') $txt .= ' ' . $j['resumen'];
        $img = $j['imagen'];
        $mime = preg_match('/\.png($|\?)/i', $img) ? 'image/png' : 'image/jpeg';
        echo '<item><title>' . $x($tit) . '</title><link>' . $x($url) . '</link>'
            . "<guid isPermaLink=\"false\">{$j['tipo']}-{$j['id']}-" . $x($j['fecha']) . '</guid><pubDate>' . gmdate(DATE_RSS, strtotime($j['fecha'])) . '</pubDate>'
            . '<category>' . ($j['tipo'] === 'oferta' ? 'Oferta' : 'Demo') . "</category><category>$c</category>"
            . '<description>' . $x(($img ? '<p><img src="' . h($img) . '" alt=""></p>' : '') . '<p>' . h($txt) . '</p>') . '</description>'
            . ($img ? '<enclosure url="' . $x($img) . "\" length=\"0\" type=\"$mime\"/><media:content medium=\"image\" type=\"$mime\" url=\"" . $x($img) . '"/>' : '')
            . "</item>\n";
    }
    echo '</channel></rss>';
}

function sitemap(): void
{
    header('Content-Type: application/xml; charset=utf-8');
    echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\" xmlns:image=\"http://www.google.com/schemas/sitemap-image/1.1\">\n";
    $rutas = array_merge(['/'], array_keys(secciones()));
    if (hayPs()) {
        plat('ps5');
        $rutas = array_merge($rutas, ['/ps5'], array_keys(secciones()));
    }
    foreach ($rutas as $r) echo '<url><loc>' . h(absoluta($r)) . "</loc></url>\n";
    // lastmod = último cambio de precio
    foreach (db()->query('SELECT j.id,titulo,imagen,(SELECT MAX(dia) FROM historial h WHERE h.id=j.id) dia FROM juegos j
        WHERE activa=1 AND (precio_oferta IS NOT NULL OR demo=1) ORDER BY ranking LIMIT 45000') as $j)
        echo '<url><loc>' . h(absoluta(rutaJuego($j))) . '</loc>' . ($j['dia'] ? "<lastmod>{$j['dia']}</lastmod>" : '')
            . ($j['imagen'] ? '<image:image><image:loc>' . h($j['imagen']) . '</image:loc></image:image>' : '') . "</url>\n";
    echo '</urlset>';
}

/* ---------------------------------------------------------------- rutas */

$_GET = array_filter($_GET, 'is_string');
$ruta = rawurldecode((string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH));
if (base() !== '' && str_starts_with($ruta, base())) $ruta = substr($ruta, strlen(base()));
$ruta = '/' . trim($ruta, '/');
if ($ruta === '/index.php') $ruta = '/';
$limpia = !array_diff(array_keys($_GET), ['pag']); // con filtros en la URL no se indexa

if (preg_match('~^/ps[45](/|$)~', $ruta)) plat('ps5');
if ($ruta === raiz()) {
    if (!array_filter($_GET, fn($v) => $v !== '')) portada();
    else listado(raiz(), 'Todas las ofertas de ' . pl('largo'), 'Juegos de ' . pl('ambas') . ' rebajados en la ' . pl('tienda') . ' de España.', 'Todas', [], $limpia);
} elseif ($ruta === '/cron') {
    cron();
} elseif ($ruta === '/json') {
    salidaJson();
} elseif (in_array($ruta, ['/rss', '/rss.xml', '/rss/ofertas', '/rss/demos'], true)) {
    rss(['/rss/ofertas' => 'ofertas', '/rss/demos' => 'demos'][$ruta] ?? '');
} elseif ($ruta === '/ps5/rss') {
    rss('ofertas');
} elseif ($ruta === '/sitemap.xml') {
    sitemap();
} elseif ($ruta === '/robots.txt') {
    header('Content-Type: text/plain; charset=utf-8');
    echo "User-agent: *\nDisallow: " . base() . "/cron\nDisallow: " . base() . "/json\n\nSitemap: " . absoluta('/sitemap.xml') . "\n";
} elseif (preg_match('~^/juego/(?:.*-)?(\d+)$~', $ruta, $m)) {
    ficha($m[1], $ruta);
} elseif ($x = secciones()[$ruta] ?? null) {
    listado($ruta, $x[1], $x[2], $x[3], $x[0], $limpia);
} else {
    noEncontrada();
}
