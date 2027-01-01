<?php
/* Arcade Perdido · web SEO (PHP + SQLite, sin dependencias externas)
   ─────────────────────────────────────────────────────────────────────────────
   Rutas (español sin prefijo · inglés bajo /en/):
     /                         /en/                        portada
     /juegos                   /en/games                   todos los juegos (A–Z)
     /juego/{id}               /en/game/{slug}             ficha de un juego
     /{id}                                                 el juego en sí (pwa/{id}.html servido con <base>); idioma automático
     /{id}/es  /{id}/en                                    el juego con el idioma forzado
     /jugar/{id} /en/play/{slug} /pwa/{id}.html            URLs antiguas → 301 a /{id}
     /api/play  (POST)                                     guarda tiempo de juego en data/stats.sqlite (rankings)
     /api/fav   (POST)                                     marca/desmarca un favorito (cuenta personas por juego)
     /coleccion/{slug}         /en/collection/{slug}       colección (Arcade Perdido / Arcade Pro)
     /categoria/{slug}         /en/category/{slug}         categoría
     /control/{slug}           /en/control/{slug}          juegos por tipo de control
     /asignatura/{slug}        /en/subject/{slug}          juegos educativos por asignatura (mates, lengua…)
     /edad/{slug}              /en/age/{slug}              juegos educativos por edad (3-a-6-anos…)
     /tv                       /en/tv                      juegos para jugar con mando en la tele
     /buscar?q=                /en/search?q=               búsqueda (noindex)
     /icono/{id}.svg                                       icono del juego (emoji)
     /sitemap.xml  /robots.txt
     /cms                                                  panel de gestión (cms.php; cambios en data/cms.sqlite)
   Datos y configuración: data/arcade.sqlite (se edita con el CMS en /cms; herramientas/arcade.php genera los archivos).
   Varios dominios con los mismos archivos: ver LEEME_DOMINIOS.txt. Lo propio de cada dominio (nombre, textos, colores, portada,
   menú, idiomas, AdSense…) está en la tabla domain_config; para quitar juegos de un dominio se borran sus categorías.        */

declare(strict_types=1);
error_reporting(E_ALL);
ini_set('display_errors', '0');

/* PORTADA (ajuste «portada» de la base de datos, en el CMS → Ajustes) = 0 → web solo de juegos: la portada («/»,
   «/en/») y todas las páginas de listado (categorías, /juegos, colecciones, asignaturas, edades, controles, TV,
   búsqueda y los índices /pwa/, /pwa/indexpro, /pwa/indextv) responden un 404 sencillo. Solo se entra directamente
   a cada juego (/<id>, /<id>/es, /<id>/en). Con 1, portada y listados normales. Se define al leer los ajustes. */

/* ---------- base URL ---------- */
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https') || (($_SERVER['SERVER_PORT'] ?? '') === '443');
$host = $_SERVER['HTTP_HOST'] ?? 'localhost';
$BASE = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/index.php')), '/');   // '' o '/subcarpeta'
$ORIGIN = ($https ? 'https' : 'http') . '://' . $host;
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = rawurldecode($path);
if ($BASE !== '' && strpos($path, $BASE) === 0) $path = substr($path, strlen($BASE));
if ($path === '' || $path === false) $path = '/';

function starts(string $h, string $n): bool { return strncmp($h, $n, strlen($n)) === 0; }
function h($s): string { return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function url(string $p = '/'): string { global $BASE; return $BASE . $p; }
function abs_url(string $p = '/'): string { global $ORIGIN, $BASE; return $ORIGIN . $BASE . $p; }
function redirect(string $to, int $code = 301): void { header('Location: ' . $to, true, $code); exit; }

/* normalización de URLs */
if ($path === '/index.php' || $path === '/index.html') redirect(url('/'));
if ($path === '/en') redirect(url('/en/'));
if ($path !== '/' && $path !== '/en/' && $path !== '/pwa/' && $path !== '/educativos/' && substr($path, -1) === '/') redirect(url(rtrim($path, '/')) . (isset($_SERVER['QUERY_STRING']) && $_SERVER['QUERY_STRING'] !== '' ? '?' . $_SERVER['QUERY_STRING'] : ''));

/* ---------- CMS (/cms): panel para editar el catálogo y los ajustes (todo en data/arcade.sqlite) ---------- */
if ($path === '/cms') { $CMS_URL = url('/cms'); $SITE_URL = url('/'); require __DIR__ . '/cms.php'; exit; }

/* ---------- anuncios de Google (AdSense automático) y estadísticas en todas las páginas HTML que salen de aquí ----------
   Se añaden al final, sobre la respuesta ya hecha: el script de AdSense antes de </head> y el de estadísticas antes de </body>.
   No se repiten si la página ya los trae (los educativos que se sirven tal cual también los llevan en su HTML). */
// Todo sale de la configuración del dominio (tabla domain_config): adsense_cliente, adsense_bloque_menu / adsense_bloque_panel
// (bloques fijos dentro de los juegos: debajo de los botones del menú y al pasar de nivel, cada adsense_cada veces),
// estadisticas_js y head_html. No salen nunca en los vídeos (grabador), en las capturas, en el intersticial jugable ni en las apps.
function ads_html(string $html): string {
  global $CFG; $c = $CFG ?? []; $client = trim((string)($c['adsense_cliente'] ?? ''));
  $slots = array_filter(['menu' => trim((string)($c['adsense_bloque_menu'] ?? '')), 'panel' => trim((string)($c['adsense_bloque_panel'] ?? ''))]);
  foreach (headers_list() as $hd) if (stripos($hd, 'content-type:') === 0 && stripos($hd, 'text/html') === false) return $html;
  if (stripos($html, '<html') === false && stripos($html, '<!doctype') === false) return $html;
  if (preg_match('/(^|&)(rec|shot|playable)=1/', (string)($_SERVER['QUERY_STRING'] ?? '')) || stripos((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 'ArcadeRecorder') !== false) return $html;   // grabador de vídeos, capturas y juego dentro del intersticial de bannergames (en webs de otros): sin anuncios encima
  if ($client !== '' && stripos($html, 'adsbygoogle.js') === false) {
    $ad = '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' . htmlspecialchars($client, ENT_QUOTES) . '" crossorigin="anonymous"></script>';
    $p = stripos($html, '</head>'); if ($p === false) $p = stripos($html, '<body'); if ($p !== false) $html = substr_replace($html, $ad . "\n", $p, 0);
  }
  if ($client !== '' && $slots && stripos($html, 'ARCADE_ADS') === false) {   // huecos para bloques de anuncio fijos (pwa/common.js los coloca)
    $cfg = '<script>window.ARCADE_ADS=' . json_encode(['client' => $client, 'slots' => $slots, 'every' => max(1, (int)($c['adsense_cada'] ?? 3))]) . ';</script>';
    $p = stripos($html, '</head>'); if ($p !== false) $html = substr_replace($html, $cfg . "\n", $p, 0);
  }
  $js = trim((string)($c['estadisticas_js'] ?? ''));
  if ($js !== '' && stripos($html, $js) === false) {
    $st = '<script src="' . htmlspecialchars($js, ENT_QUOTES) . '"></script>';
    $p = strripos($html, '</body>'); $html = $p !== false ? substr_replace($html, $st . "\n", $p, 0) : $html . "\n" . $st;
  }
  return $html;
}
ob_start('ads_html');

/* ---------- datos ---------- */
$dbFile = __DIR__ . '/data/arcade.sqlite';
if (!is_file($dbFile) || !class_exists('PDO')) { http_response_code(503); header('Content-Type: text/plain; charset=utf-8'); echo "Falta data/arcade.sqlite o la extensión pdo_sqlite.\n"; exit; }
try {
  $db = new PDO('sqlite:' . $dbFile, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
} catch (Throwable $e) { http_response_code(503); echo 'DB error'; exit; }
$META = [];   // ajustes: version, portada, modo, idioma… (CMS → Ajustes)
foreach ($db->query('SELECT key, value FROM settings') as $r) $META[$r['key']] = $r['value'];
define('PORTADA', ($META['portada'] ?? '1') !== '0');
$COLS = []; foreach ($db->query('SELECT * FROM collections ORDER BY sort') as $r) $COLS[$r['id']] = $r;
$CATS = []; foreach ($db->query('SELECT * FROM categories WHERE deleted_at IS NULL ORDER BY sort') as $r) $CATS[$r['id']] = $r;
$CTRLS = []; foreach ($db->query('SELECT * FROM controls') as $r) $CTRLS[$r['id']] = $r;
$SUBJS = []; foreach ($db->query('SELECT * FROM subjects ORDER BY sort') as $r) $SUBJS[$r['id']] = $r;
$AGES = []; foreach ($db->query('SELECT * FROM age_groups ORDER BY sort') as $r) $AGES[$r['id']] = $r;
$GAMES = []; foreach ($db->query('SELECT * FROM games WHERE deleted_at IS NULL ORDER BY sort') as $r) { $r['based'] = []; $r['ages'] = []; $GAMES[$r['id']] = $r; }
foreach ($db->query('SELECT * FROM game_age_groups') as $r) if (isset($GAMES[$r['game_id']])) $GAMES[$r['game_id']]['ages'][] = $r['age_group_id'];
foreach ($db->query('SELECT * FROM based_on ORDER BY game_id, sort') as $r) if (isset($GAMES[$r['game_id']])) $GAMES[$r['game_id']]['based'][] = $r;
$ORIG = []; try { foreach ($db->query('SELECT * FROM originals') as $r) $ORIG[$r['name']] = $r; } catch (Throwable $e) {}   // descripción de los juegos originales en los que se basan
foreach ($GAMES as &$gg) foreach ($gg['based'] as &$bb) { $bb['desc_es'] = $ORIG[$bb['name']]['desc_es'] ?? ''; $bb['desc_en'] = $ORIG[$bb['name']]['desc_en'] ?? ''; } unset($gg, $bb);
/* categorías y subcategorías (categories.parent). Una subcategoría cuya principal no existe (borrada) tampoco existe. */
$hasParent = isset(reset($CATS)['parent']) || array_key_exists('parent', (array)reset($CATS));
foreach ($CATS as $id => &$c) { $c['parent'] = $hasParent ? (string)($c['parent'] ?? '') : ''; } unset($c);
$CATS = array_filter($CATS, function ($c) use ($CATS) { $seen = 0; while ($c['parent'] !== '' && $seen++ < 5) { if (!isset($CATS[$c['parent']])) return false; $c = $CATS[$c['parent']]; } return true; });
/* categorías de cada juego: la principal (category_id), las extra (games.cats) y «Éxitos de móvil» para los que llevan la etiqueta «hit».
   Un juego sin ninguna categoría que exista no sale en esta web (así se quitan juegos de un dominio: borrando sus categorías). */
foreach ($GAMES as $gid => &$g) {
  $cs = array_merge([(string)$g['category_id']], array_map('trim', explode(',', (string)($g['cats'] ?? ''))));
  $cs = array_values(array_unique(array_filter($cs, function ($c) use ($CATS) { return $c !== '' && isset($CATS[$c]); })));
  if (!array_diff($cs, ['exitos'])) { unset($GAMES[$gid]); continue; }
  if (in_array('hit', array_map('trim', explode(',', (string)($g['tags'] ?? ''))), true) && isset($CATS['exitos'])) $cs[] = 'exitos';
  $g['main'] = isset($CATS[$g['category_id']]) ? $g['category_id'] : $cs[0];   // categoría con la que se enseña (la suya o la primera que quede)
  foreach ($cs as $c0) if ($CATS[$c0]['parent'] !== '') $cs[] = $CATS[$c0]['parent'];   // y cuenta también en la principal de cada una
  $g['cats'] = array_values(array_unique($cs));
}
unset($g);
function cat_kids(string $id): array { global $CATS; return array_values(array_filter($CATS, function ($c) use ($id) { return $c['parent'] === $id; })); }
function cat_tops(): array { global $CATS; return array_values(array_filter($CATS, function ($c) { return $c['parent'] === ''; })); }
function in_cat(array $g, string $c): bool { return in_array($c, $g['cats'], true); }
/* sin repetidos: los educativos que abren un juego del arcade (Apagón, Nim…) cuentan como ese juego; si están los dos, se queda el del arcade */
function uniq_games(array $games): array {
  $o = [];
  foreach ($games as $g) { $k = edu_ref($g) ?? $g['id']; $k = preg_replace('/\.html$|\?.*$/', '', $k); if (!isset($o[$k]) || (is_edu($o[$k]) && !is_edu($g))) $o[$k] = $g; }
  return array_values($o);
}
$VERSION = $META['version'] ?? '';
$LASTMOD = $META['actualizado'] ?? date('Y-m-d');

/* ---------- la web del subdominio (tabla «sites», ver sites.php) ----------
   Cada subdominio enseña solo sus colecciones; en la de la tele, solo los juegos con mando. Lo demás da 404. */
require_once __DIR__ . '/sites.php';
$WEB = web_for_host($db, $host); $CFG = $WEB['cfg'];
function cfg(string $k, string $d = ''): string { global $CFG; return (string)($CFG[$k] ?? $d); }
function cfgf(string $k): string { global $L; $v = cfg($k . '_' . $L); return $v !== '' ? $v : cfg($k . '_es'); }
define('LANGS', array_values(array_intersect(['es', 'en'], array_map('trim', explode(',', cfg('idiomas', 'es,en')))) ?: ['es', 'en']));
$WEBS = $db->query('SELECT * FROM sites ORDER BY sort, id')->fetchAll();
/* dirección de otra web: el subdominio sobre el dominio base de esta (con el mismo puerto y protocolo) */
function site_url(array $w): string {
  global $WEB, $host, $https;
  $h = strtolower($host); $port = ''; if (preg_match('/(:\d+)$/', $h, $m)) { $port = $m[1]; $h = substr($h, 0, -strlen($port)); }
  $base = $WEB['host'] === '*' || strpos($WEB['host'], '.') !== false ? preg_replace('/^www\./', '', $h) : (string)substr($h, strpos($h, '.') + 1);
  if ($WEB['host'] !== '*' && strpos($WEB['host'], '.') !== false) $base = (string)substr($h, strpos($h, '.') + 1);
  $to = $w['host'] === '*' ? $base : (strpos($w['host'], '.') !== false ? $w['host'] : $w['host'] . '.' . $base);
  return ($https ? 'https' : 'http') . '://' . $to . $port . '/';
}
/* árbol de categorías de la web: las principales con juegos y, dentro, sus subcategorías con juegos.
   Cada nodo: [e emoji, n nombre, p ruta, g juegos (sin repetidos), c fila de la categoría, kids subcategorías] */
function cat_node(array $c): array {
  global $GAMES;
  return ['e' => $c['emoji'], 'n' => f($c, 'name'), 'p' => cat_path($c), 'c' => $c, 'kids' => [],
    'g' => uniq_games(array_values(array_filter($GAMES, function ($g) use ($c) { return in_cat($g, $c['id']); })))];
}
function cat_tree(): array {
  static $o = null; if ($o !== null) return $o;
  $o = [];
  foreach (cat_tops() as $c) {
    $n = cat_node($c); if (!$n['g']) continue;
    foreach (cat_kids($c['id']) as $k) { $kn = cat_node($k); if ($kn['g']) $n['kids'][] = $kn; }
    $o[] = $n;
  }
  return $o;
}
function subcats(): array { return cat_tree(); }
function cat_find(string $id): ?array { foreach (cat_tree() as $t) { if ($t['c']['id'] === $id) return $t; foreach ($t['kids'] as $k) if ($k['c']['id'] === $id) return $k + ['top' => $t]; } return null; }
function sites_path(?string $lang = null): string { global $L; return ($lang ?? $L) === 'en' ? '/en/sites' : '/webs'; }
function sites_label(): string { return T('Ver todos los subsites', 'See all our sites'); }
define('TVSITE', $WEB['tv']);
$ALL_GAMES = $GAMES;
/* juegos de la web: los de sus colecciones y los que llevan alguna de sus etiquetas (games.tags) */
$tagged = function ($g) use ($WEB) { return $WEB['tags'] && array_intersect($WEB['tags'], array_map('trim', explode(',', (string)($g['tags'] ?? '')))); };
define('FLAT', (bool)$WEB['tags']);   // web por etiqueta (Mobile Hits): se enseña como una sola colección
$inCol = function ($g) use ($WEB) { return $WEB['cols'] === null || in_array($g['collection_id'], $WEB['cols'], true); };
$GAMES = array_filter($GAMES, function ($g) use ($inCol, $tagged) { return ($inCol($g) || $tagged($g)) && (!TVSITE || $g['tv']); });
$COLS = array_filter($COLS, function ($c) use ($GAMES) { foreach ($GAMES as $g) if ($g['collection_id'] === $c['id']) return true; return false; });
$used = function (string $f) use ($GAMES) { $o = []; foreach ($GAMES as $g) $o[(string)$g[$f]] = 1; return $o; };
$CATS = array_intersect_key($CATS, (function () use ($GAMES) { $o = []; foreach ($GAMES as $g) foreach ($g['cats'] as $c) $o[$c] = 1; return $o; })());
$CTRLS = array_intersect_key($CTRLS, $used('control_id'));
if (!isset($COLS['edu'])) { $SUBJS = []; $AGES = []; }
$SITE = $WEB['name_es'];

/* ---------- idioma ---------- */
$L = 'es';
if ($path === '/en/' || starts($path, '/en/')) { $L = 'en'; }
if ($L === 'en' && !empty($WEB['name_en'])) $SITE = $WEB['name_en'];
function T(string $es, string $en): string { global $L; return $L === 'en' ? $en : $es; }
function f(array $row, string $field): string { global $L; return (string)($row[$field . '_' . $L] ?? $row[$field . '_es'] ?? ''); }
function home_url(?string $lang = null): string { global $L; return url(($lang ?? $L) === 'en' ? '/en/' : '/'); }
function game_path(array $g, ?string $lang = null): string { global $L; return ($lang ?? $L) === 'en' ? '/en/game/' . $g['slug_en'] : '/juego/' . $g['id']; }
// educativos que en realidad son juegos arcade (url pwa/<id>, app «Arcade Perdido»): se juegan en el juego de siempre
function edu_ref(array $g): ?string { return $g['collection_id'] === 'edu' && strpos((string)$g['url'], 'pwa/') === 0 ? substr($g['url'], 4) : null; }
function play_path(array $g, ?string $lang = null): string { global $L; return '/' . (edu_ref($g) ?? $g['id']) . (($lang ?? $L) === 'en' ? '/en' : ''); }
function cat_path(array $c, ?string $lang = null): string { global $L; return ($lang ?? $L) === 'en' ? '/en/category/' . $c['slug_en'] : '/categoria/' . $c['slug_es']; }
function col_path(array $c, ?string $lang = null): string { global $L; return ($lang ?? $L) === 'en' ? '/en/collection/' . $c['slug_en'] : '/coleccion/' . $c['slug_es']; }
function ctrl_path(array $c, ?string $lang = null): string { global $L; return ($lang ?? $L) === 'en' ? '/en/control/' . $c['slug_en'] : '/control/' . $c['slug_es']; }
function subj_path(array $c, ?string $lang = null): string { global $L; return ($lang ?? $L) === 'en' ? '/en/subject/' . $c['slug_en'] : '/asignatura/' . $c['slug_es']; }
function age_path(array $c, ?string $lang = null): string { global $L; return ($lang ?? $L) === 'en' ? '/en/age/' . $c['slug_en'] : '/edad/' . $c['slug_es']; }
function is_edu(array $g): bool { return $g['collection_id'] === 'edu'; }
function edu_games(): array { global $GAMES; return array_values(array_filter($GAMES, 'is_edu')); }
function arcade_count(): int { global $GAMES; return count($GAMES) - count(edu_games()); }
function ages_label(array $g): string { return $g['age_min'] . '–' . $g['age_max'] . ' ' . T('años', 'years'); }
function langs_label(array $g): string {
  $n = ['es' => T('Español', 'Spanish'), 'en' => T('inglés', 'English'), 'fr' => T('francés', 'French')];
  $o = array_map(function ($x) use ($n) { return $n[$x] ?? $x; }, explode(',', (string)$g['langs']));
  return ucfirst(implode(', ', $o));
}
function list_path(string $k, ?string $lang = null): string {
  global $L; $en = ($lang ?? $L) === 'en';
  $m = ['games' => ['/juegos', '/en/games'], 'tv' => ['/tv', '/en/tv'], 'search' => ['/buscar', '/en/search']];
  return $m[$k][$en ? 1 : 0];
}
function game_file_url(array $g, bool $tv = false): string { return url(play_path($g)) . ($tv ? '?tv=1' : ''); }
/* un educativo en /{id}: su HTML servido con <base href> a su carpeta (sin .html ni index.html en la URL) */
function serve_edu(array $g, ?string $force): void {
  global $SITE;
  $u = parse_url('/' . $g['url']);
  $path = ltrim((string)$u['path'], '/');
  if ($path === '' || substr($path, -1) === '/') $path .= 'index.html'; elseif (!preg_match('/\.html$/', $path)) $path .= '.html';
  $html = @file_get_contents(__DIR__ . '/' . $path);
  if ($html === false || strpos(realpath(__DIR__ . '/' . $path) ?: '', realpath(__DIR__ . '/educativos')) !== 0) { page_404(); return; }
  parse_str((string)($u['query'] ?? ''), $q);
  $lang = $force ?: guess_lang();
  if ($q) $q['lang'] = $lang;   // Brain Academy: minijuego, edad e idioma
  $p = '/' . $g['id'] . ($force ? '/' . $force : '');
  $title = ($lang === 'en' ? $g['title_en'] : $g['title_es']) . ' · ' . $SITE;
  $desc = cut($lang === 'en' ? $g['desc_en'] : $g['desc_es'], 160);
  $head = '<base href="' . h(url('/' . dirname($path) . '/')) . '">'
    . '<link rel="canonical" href="' . h(abs_url($p)) . '"><meta name="description" content="' . h($desc) . '">'
    . '<meta property="og:title" content="' . h($title) . '"><meta property="og:url" content="' . h(abs_url($p)) . '">'
    . '<script>window.ARCADE_EDU=' . json_encode(['id' => $g['id'], 'q' => http_build_query($q), 'home' => url('/')], JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) . ';</script>';
  $html = fresh_assets($html, dirname(__DIR__ . '/' . $path));
  $html = preg_replace('/<head[^>]*>/i', '$0' . "\n" . $head, $html, 1);
  $html = preg_replace('/<title>.*?<\/title>/s', '<title>' . h($title) . '</title>', $html, 1);
  header('Content-Type: text/html; charset=utf-8');
  header('Cache-Control: no-cache');
  echo $html;
  exit;
}
/* Pone en cada .js/.css local la huella del archivo que hay de verdad en el servidor (?v=fecha+tamaño), aunque no
   se haya ejecutado «arcade.php huellas» o se haya subido solo una parte: así el navegador nunca mezcla un HTML nuevo con un
   common.js viejo de la caché. */
function fresh_assets(string $html, string $dir): string {
  return preg_replace_callback('/((?:src|href)=")([^"?#:]+\.(?:js|css))(?:\?v=[0-9a-z]*)?(")/', function ($m) use ($dir) {
    $f = $dir . '/' . $m[2];
    $t = @filemtime($f);
    if ($t === false) return $m[0];
    return $m[1] . $m[2] . '?v=' . base_convert((string)$t, 10, 36) . base_convert((string)filesize($f), 10, 36) . $m[3];
  }, $html);
}
function guess_lang(): string {
  $c = $_COOKIE['arc_lang'] ?? '';
  if ($c === 'es' || $c === 'en') return $c;
  return preg_match('/^\s*(es|ca|gl|eu)\b/i', (string)($_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? 'es')) ? 'es' : 'en';
}
function icon_url(array $g): string { return url('/icono/' . $g['id'] . '.svg'); }
function safe_help(?string $html): string { return strip_tags((string)$html, '<b><strong><i><em><br>'); }
function plain(?string $html): string { return trim(preg_replace('/\s+/u', ' ', html_entity_decode(strip_tags((string)$html), ENT_QUOTES, 'UTF-8'))); }
function cut(string $s, int $n): string { if (mb_strlen($s) <= $n) return $s; $s = mb_substr($s, 0, $n - 1); $p = mb_strrpos($s, ' '); return ($p > $n * 0.6 ? mb_substr($s, 0, $p) : $s) . '…'; }
function find_by(array $arr, string $field, string $val): ?array { foreach ($arr as $r) if ((string)$r[$field] === $val) return $r; return null; }
function tv_label(?string $tv): string { return $tv === 'cursor' ? T('Sí, con cursor (cruceta + OK)', 'Yes, with a cursor (D-pad + OK)') : ($tv === 'cruceta' ? T('Sí, con la cruceta', 'Yes, with the D-pad') : T('No (necesita pantalla táctil)', 'No (needs a touch screen)')); }
function levels_label(array $g): string {
  if ($g['levels'] === 'infinite') return T('Infinitos, con dificultad creciente', 'Endless, with rising difficulty');
  if ($g['levels'] === 'endless') return T('Partida sin fin (récord)', 'Endless run (high score)');
  return $g['levels'] . T(' niveles, con la dificultad repartida de menos a más · modos fácil, normal y difícil', ' levels, difficulty spread from easy to hard · easy, normal and hard modes');
}
function based_text(array $g): string {
  $o = [];
  foreach ($g['based'] as $b) $o[] = $b['name'] . ($b['publisher'] || $b['year'] ? ' (' . trim(($b['publisher'] ?? '') . ($b['publisher'] && $b['year'] ? ', ' : '') . ($b['year'] ?? '')) . ')' : '');
  return implode(' · ', $o);
}

/* ---------- tiempo de juego (data/stats.sqlite, aparte de arcade.sqlite para que regenerar el catálogo no lo borre) ---------- */
function stats_db(bool $create = false): ?PDO {
  static $db = false;
  if ($db !== false && ($db || !$create)) return $db ?: null;
  $f = __DIR__ . '/data/stats.sqlite';
  if (!$create && !is_file($f)) return $db = null;
  try {
    $db = new PDO('sqlite:' . $f, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    $db->exec('PRAGMA busy_timeout = 3000');
    $db->exec('CREATE TABLE IF NOT EXISTS play (uid TEXT NOT NULL, game_id TEXT NOT NULL, seconds INTEGER NOT NULL DEFAULT 0, plays INTEGER NOT NULL DEFAULT 0, first_at TEXT, last_at TEXT, PRIMARY KEY (uid, game_id))');
    $db->exec('CREATE INDEX IF NOT EXISTS play_game ON play(game_id)');
    $db->exec('CREATE TABLE IF NOT EXISTS fav (uid TEXT NOT NULL, game_id TEXT NOT NULL, at TEXT, PRIMARY KEY (uid, game_id))');
    $db->exec('CREATE INDEX IF NOT EXISTS fav_game ON fav(game_id)');
  } catch (Throwable $e) { $db = null; }
  return $db;
}
function my_uid(): ?string { $u = (string)($_COOKIE['arc_uid'] ?? ''); return preg_match('/^[a-f0-9]{24}$/', $u) ? $u : null; }
/* ['all' => [id => [s, p, u]], 'me' => [id => [s, p]]] */
function stats(): array {
  static $S = null;
  if ($S !== null) return $S;
  $S = ['all' => [], 'me' => [], 'favs' => [], 'myfav' => []];
  $db = stats_db();
  if (!$db) return $S;
  try {
    foreach ($db->query('SELECT game_id, SUM(seconds) s, SUM(plays) p, COUNT(*) u FROM play GROUP BY game_id') as $r) $S['all'][$r['game_id']] = ['s' => (int)$r['s'], 'p' => (int)$r['p'], 'u' => (int)$r['u']];
    if ($u = my_uid()) { $st = $db->prepare('SELECT game_id, seconds s, plays p FROM play WHERE uid = ?'); $st->execute([$u]); foreach ($st as $r) $S['me'][$r['game_id']] = ['s' => (int)$r['s'], 'p' => (int)$r['p']]; }
    foreach ($db->query('SELECT game_id, COUNT(*) n FROM fav GROUP BY game_id') as $r) $S['favs'][$r['game_id']] = (int)$r['n'];
    if ($u) { $st = $db->prepare('SELECT game_id, at FROM fav WHERE uid = ? ORDER BY at DESC'); $st->execute([$u]); foreach ($st as $r) $S['myfav'][$r['game_id']] = $r['at']; }
  } catch (Throwable $e) {}
  return $S;
}
function fmt_time(int $s): string {
  if ($s < 60) return T('menos de 1 min', 'under 1 min');
  $m = intdiv($s, 60); if ($m < 60) return $m . ' min';
  $h = intdiv($m, 60); $m %= 60; return $h . ' h' . ($m ? ' ' . $m . ' min' : '');
}
/* los juegos de $games ordenados por tiempo jugado ('all' o 'me'), solo los que tienen tiempo */
function top_games(array $games, string $who, int $n): array {
  $st = stats()[$who];
  $games = array_values(array_filter($games, function ($g) use ($st) { return ($st[$g['id']]['s'] ?? 0) >= 30; }));
  usort($games, function ($a, $b) use ($st) { return $st[$b['id']]['s'] <=> $st[$a['id']]['s']; });
  return array_slice($games, 0, $n);
}
function played_rows(array $g): string {
  $st = stats(); $a = $st['all'][$g['id']] ?? null; $m = $st['me'][$g['id']] ?? null; $o = '';
  if ($a) $o .= '<dt>' . h(T('Jugado (todos)', 'Played (everyone)')) . '</dt><dd>' . h(fmt_time($a['s']) . ' · ' . $a['p'] . T(' partidas', ' games') . ' · ' . $a['u'] . T(' jugadores', ' players')) . '</dd>';
  if ($m) $o .= '<dt>' . h(T('Jugado (tú)', 'Played (you)')) . '</dt><dd>' . h(fmt_time($m['s']) . ' · ' . $m['p'] . T(' partidas', ' games')) . '</dd>';
  if ($f = $st['favs'][$g['id']] ?? 0) $o .= '<dt>' . h(T('Favorito', 'Favourite')) . '</dt><dd>❤️ ' . h($f . T($f === 1 ? ' persona' : ' personas', $f === 1 ? ' person' : ' people') . (isset($st['myfav'][$g['id']]) ? T(' (tú también)', ' (you too)') : '')) . '</dd>';
  return $o;
}
function rank_html(array $games, int $n = 6, string $what = ''): string {
  $o = ''; $st = stats(); $games = uniq_games($games);
  $ids = array_column($games, null, 'id');
  $mine = array_values(array_filter(array_map(function ($id) use ($ids) { return $ids[$id] ?? null; }, array_keys($st['myfav']))));
  if ($mine) { $o .= '<h2>' . h(T('❤️ Tus favoritos', '❤️ Your favourites')) . '</h2><ul class="grid">'; foreach (array_slice($mine, 0, 12) as $g) $o .= card($g, '', url(play_path($g))); $o .= '</ul>'; }
  foreach ([['me', T('🕹️ Tus más jugados', '🕹️ Your most played')], ['all', T('🔥 Los más jugados', '🔥 Most played')]] as [$who, $title]) {
    $top = top_games($games, $who, $who === 'me' ? min($n, 6) : $n);
    if (!$top) continue;
    $o .= '<h2>' . h($title . ($what !== '' ? ' · ' . $what : '')) . '</h2><ol class="grid rank">';
    foreach ($top as $i => $g) {
      $x = $st[$who][$g['id']];
      $chip = '<span>⏱ ' . h(fmt_time($x['s'])) . '</span>' . ($who === 'all' && $x['u'] > 1 ? '<span>👥 ' . $x['u'] . '</span>' : '');
      $o .= card($g, $chip, $who === 'me' ? url(play_path($g)) : null, $i + 1);
    }
    $o .= '</ol>';
  }
  $fv = array_values(array_filter($games, function ($g) use ($st) { return ($st['favs'][$g['id']] ?? 0) > 0; }));
  usort($fv, function ($a, $b) use ($st) { return $st['favs'][$b['id']] <=> $st['favs'][$a['id']]; });
  if ($fv) {
    $o .= '<h2>' . h(T('💖 Los favoritos de la gente', '💖 Everyone\'s favourites')) . '</h2><ol class="grid rank">';
    foreach (array_slice($fv, 0, $n) as $i => $g) $o .= card($g, '<span>❤️ ' . $st['favs'][$g['id']] . '</span>', null, $i + 1);
    $o .= '</ol>';
  }
  return $o;
}

/* ---------- JSON-LD ---------- */
function org_ld(): array {
  global $SITE;
  return ['@type' => 'Organization', '@id' => abs_url('/#org'), 'name' => $SITE, 'url' => abs_url('/'), 'logo' => ['@type' => 'ImageObject', 'url' => abs_url('/pwa/icons/icon-512.png'), 'width' => 512, 'height' => 512]];
}
function website_ld(): array {
  global $SITE, $L;
  return ['@type' => 'WebSite', '@id' => abs_url('/#website'), 'name' => $SITE, 'url' => abs_url('/'), 'inLanguage' => ['es', 'en'], 'publisher' => ['@id' => abs_url('/#org')],
    'description' => T('Juegos HTML5 gratis para móvil y TV: mecánicas de arcade clásicas y éxitos de móvil rehechos con emojis, y juegos educativos para niños.', 'Free HTML5 games for phone and TV: classic arcade mechanics and mobile hits remade with emojis, plus educational games for kids.'),
    'potentialAction' => ['@type' => 'SearchAction', 'target' => ['@type' => 'EntryPoint', 'urlTemplate' => abs_url(list_path('search')) . '?q={search_term_string}'], 'query-input' => 'required name=search_term_string']];
}
function app_ld(): array {
  global $SITE, $VERSION, $GAMES;
  return ['@type' => ['MobileApplication', 'WebApplication'], '@id' => abs_url('/#app'), 'name' => $SITE, 'url' => abs_url('/pwa/index.html'), 'installUrl' => abs_url('/pwa/index.html'),
    'applicationCategory' => 'GameApplication', 'applicationSubCategory' => T('Recopilatorio de juegos arcade', 'Arcade game collection'),
    'operatingSystem' => 'Android, iOS, Windows, macOS, Linux, Android TV, Fire TV', 'browserRequirements' => T('Requiere un navegador moderno con JavaScript', 'Requires a modern browser with JavaScript'),
    'softwareVersion' => $VERSION, 'inLanguage' => ['es', 'en'], 'isAccessibleForFree' => true, 'image' => abs_url('/pwa/icons/icon-512.png'),
    'description' => T('PWA instalable y sin conexión con ' . arcade_count() . ' juegos táctiles y para mando de TV.', 'Installable offline PWA with ' . arcade_count() . ' touch and TV-remote games.'),
    'offers' => ['@type' => 'Offer', 'price' => '0', 'priceCurrency' => 'EUR', 'availability' => 'https://schema.org/InStock'],
    'publisher' => ['@id' => abs_url('/#org')]];
}
function crumbs_ld(array $items): array {
  $l = []; $i = 1;
  foreach ($items as [$name, $p]) $l[] = ['@type' => 'ListItem', 'position' => $i++, 'name' => $name, 'item' => abs_url($p)];
  return ['@type' => 'BreadcrumbList', '@id' => abs_url($items[count($items) - 1][1]) . '#breadcrumb', 'itemListElement' => $l];
}
function itemlist_ld(string $p, string $name, array $games): array {
  $l = []; $i = 1; $games = uniq_games($games);
  foreach ($games as $g) $l[] = ['@type' => 'ListItem', 'position' => $i++, 'url' => abs_url(game_path($g)), 'name' => f($g, 'title')];
  return ['@type' => 'ItemList', '@id' => abs_url($p) . '#list', 'name' => $name, 'numberOfItems' => count($games), 'itemListOrder' => 'https://schema.org/ItemListUnordered', 'itemListElement' => $l];
}
function page_ld(string $type, string $p, string $title, string $desc, array $extra = []): array {
  global $L;
  return array_merge(['@type' => $type, '@id' => abs_url($p) . '#webpage', 'url' => abs_url($p), 'name' => $title, 'description' => $desc, 'inLanguage' => $L, 'isPartOf' => ['@id' => abs_url('/#website')]], $extra);
}
function game_ld(array $g): array {
  global $COLS, $CATS, $CTRLS, $VERSION;
  $c = $CATS[$g['category_id']]; $p = game_path($g);
  $based = [];
  foreach ($g['based'] as $b) { $x = ['@type' => 'VideoGame', 'name' => $b['name']]; if ($b['publisher']) $x['publisher'] = ['@type' => 'Organization', 'name' => $b['publisher']]; if ($b['year']) $x['datePublished'] = (string)$b['year']; $based[] = $x; }
  $ld = ['@type' => ['VideoGame', 'MobileApplication'], '@id' => abs_url($p) . '#game', 'name' => f($g, 'title'), 'alternateName' => T($g['title_en'], $g['title_es']),
    'url' => abs_url($p), 'description' => f($g, 'desc'), 'disambiguatingDescription' => f($g, 'tag'),
    'image' => array_merge(shot_url($g, false) ? [abs_url('/pwa/capturas/' . $g['id'] . '.webp')] : [], [abs_url('/pwa/icons/icon-512.png'), abs_url('/icono/' . $g['id'] . '.svg')]),
    'screenshot' => shot_url($g, false) ? abs_url('/pwa/capturas/' . $g['id'] . '.webp') : null,
    'genre' => [f($c, 'name'), $c['genre'], 'Arcade'], 'gamePlatform' => array_values(array_filter(['Web browser', 'Android', 'iOS', $g['tv'] ? 'Android TV' : null, $g['tv'] ? 'Fire TV' : null])),
    'applicationCategory' => 'GameApplication', 'operatingSystem' => 'Android, iOS, Windows, macOS, Linux' . ($g['tv'] ? ', Android TV, Fire TV' : ''),
    'playMode' => $g['tv'] ? ['SinglePlayer', 'MultiPlayer'] : 'SinglePlayer',
    'numberOfPlayers' => ['@type' => 'QuantitativeValue', 'minValue' => 1, 'maxValue' => $g['tv'] ? 4 : 1],
    'inLanguage' => ['es', 'en'], 'isAccessibleForFree' => true, 'softwareVersion' => $VERSION,
    'offers' => ['@type' => 'Offer', 'price' => '0', 'priceCurrency' => 'EUR', 'availability' => 'https://schema.org/InStock', 'url' => abs_url(play_path($g))],
    'gameTip' => ['@type' => 'CreativeWork', 'name' => T('Cómo se juega', 'How to play'), 'text' => plain(f($g, 'help'))],
    'keywords' => implode(', ', array_filter([f($g, 'title'), f($c, 'name'), f($CTRLS[$g['control_id']], 'name'), $g['origin'], T('juego gratis', 'free game'), T('sin conexión', 'offline'), 'HTML5'])),
    'isPartOf' => ['@type' => 'CreativeWorkSeries', 'name' => f($COLS[$g['collection_id']], 'name'), 'url' => abs_url(col_path($COLS[$g['collection_id']]))],
    'publisher' => ['@id' => abs_url('/#org')],
    'potentialAction' => ['@type' => 'PlayAction', 'target' => ['@type' => 'EntryPoint', 'urlTemplate' => abs_url(play_path($g)), 'actionPlatform' => ['https://schema.org/DesktopWebPlatform', 'https://schema.org/MobileWebPlatform']]],
    'mainEntityOfPage' => ['@id' => abs_url($p) . '#webpage']];
  if (!$ld['screenshot']) unset($ld['screenshot']);
  if ($based) $ld['isBasedOn'] = count($based) === 1 ? $based[0] : $based;
  if ($g['added_version']) $ld['version'] = $g['added_version'];
  return $ld;
}
function edu_ld(array $g): array {
  global $SUBJS, $COLS;
  $s = $SUBJS[$g['subject_id']]; $p = game_path($g);
  $langs = explode(',', (string)$g['langs']);
  return ['@type' => ['VideoGame', 'MobileApplication', 'LearningResource'], '@id' => abs_url($p) . '#game', 'name' => f($g, 'title'), 'alternateName' => T($g['title_en'], $g['title_es']),
    'url' => abs_url($p), 'description' => f($g, 'desc'), 'image' => shot_url($g, false) ? abs_url('/pwa/capturas/' . $g['id'] . '.webp') : abs_url('/icono/' . $g['id'] . '.svg'),
    'genre' => [T('Educativo', 'Educational'), f($s, 'name')], 'gamePlatform' => ['Web browser', 'Android', 'iOS'],
    'applicationCategory' => 'EducationalApplication', 'applicationSubCategory' => f($s, 'name'), 'operatingSystem' => 'Android, iOS, Windows, macOS, Linux',
    'playMode' => 'SinglePlayer', 'numberOfPlayers' => ['@type' => 'QuantitativeValue', 'minValue' => 1, 'maxValue' => 1],
    'learningResourceType' => T('Juego educativo', 'Educational game'), 'educationalUse' => T('Práctica', 'Practice'), 'interactivityType' => 'active',
    'teaches' => f($s, 'name'), 'about' => ['@type' => 'Thing', 'name' => f($s, 'name')],
    'typicalAgeRange' => $g['age_min'] . '-' . $g['age_max'],
    'audience' => ['@type' => 'PeopleAudience', 'audienceType' => T('Niños', 'Children'), 'suggestedMinAge' => (int)$g['age_min'], 'suggestedMaxAge' => (int)$g['age_max']],
    'inLanguage' => count($langs) === 1 ? $langs[0] : $langs, 'isAccessibleForFree' => true, 'isFamilyFriendly' => true,
    'offers' => ['@type' => 'Offer', 'price' => '0', 'priceCurrency' => 'EUR', 'availability' => 'https://schema.org/InStock', 'url' => abs_url(play_path($g))],
    'keywords' => implode(', ', [f($g, 'title'), f($s, 'name'), T('juego educativo', 'educational game'), ages_label($g), $g['app'], T('gratis', 'free')]),
    'isPartOf' => ['@type' => 'CreativeWorkSeries', 'name' => $g['app'], 'url' => abs_url(col_path($COLS['edu']))],
    'publisher' => ['@id' => abs_url('/#org')],
    'potentialAction' => ['@type' => 'PlayAction', 'target' => ['@type' => 'EntryPoint', 'urlTemplate' => abs_url(play_path($g)), 'actionPlatform' => ['https://schema.org/DesktopWebPlatform', 'https://schema.org/MobileWebPlatform']]],
    'mainEntityOfPage' => ['@id' => abs_url($p) . '#webpage']];
}
function faq_ld(array $qa, string $p): array {
  return ['@type' => 'FAQPage', '@id' => abs_url($p) . '#faq', 'mainEntity' => array_map(function ($x) { return ['@type' => 'Question', 'name' => $x[0], 'acceptedAnswer' => ['@type' => 'Answer', 'text' => $x[1]]]; }, $qa)];
}

/* ---------- plantilla ---------- */
function shot_url(array $g, bool $sm = true): ?string {
  $f = 'pwa/capturas/' . $g['id'] . ($sm ? '-sm' : '') . '.webp'; $full = __DIR__ . '/' . $f;
  return is_file($full) ? url('/' . $f) . '?v=' . filemtime($full) : null;
}
function cover(array $g, bool $sm = true, string $alt = ''): string {
  $s = shot_url($g, $sm);
  if ($s) return '<img src="' . h($s) . '" alt="' . h($alt) . '" width="' . ($sm ? 400 : 960) . '" height="' . ($sm ? 250 : 600) . '"' . ($sm ? ' loading="lazy" decoding="async"' : '') . '>';
  return '<span class="ph" aria-hidden="true" style="background:linear-gradient(135deg,' . h($g['bg1'] ?: $g['color']) . ',' . h($g['bg2'] ?: '#111') . ')">' . h($g['emoji']) . '</span>';
}
function card(array $g, string $extra = '', ?string $href = null, int $pos = 0): string {
  global $CTRLS, $SUBJS, $CATS;
  $mc = $CATS[$g['main'] ?? ''] ?? null;
  if (is_edu($g) && isset($SUBJS[$g['subject_id']])) $chips = '<span class="cat">' . h($SUBJS[$g['subject_id']]['emoji'] . ' ' . f($SUBJS[$g['subject_id']], 'name')) . '</span><span>' . h(ages_label($g)) . '</span>';
  else $chips = ($mc ? '<span class="cat">' . h(f($mc, 'name')) . '</span>' : '') . (isset($CTRLS[$g['control_id']]) ? '<span>' . h(f($CTRLS[$g['control_id']], 'name')) . '</span>' : '');
  $img = shot_url($g) !== null;
  return '<li data-cats="' . h(implode(' ', $g['cats'])) . '"><a class="card" href="' . h($href ?? url(game_path($g))) . '">' . ($pos ? '<span class="pos">' . $pos . '</span>' : '')
    . '<span class="cv">' . cover($g, true, f($g, 'title')) . ($img ? '<span class="em" aria-hidden="true">' . h($g['emoji']) . '</span>' : '')
    . '</span>'
    . '<span class="tx"><b>' . h(f($g, 'title')) . '</b><span class="tg">' . h(f($g, 'tag') ?: cut(f($g, 'desc'), 70)) . '</span>'
    . '<span class="ch">' . $chips . $extra . '</span></span></a></li>';
}
function grid(array $games): string { return '<ul class="grid">' . implode('', array_map('card', uniq_games($games))) . '</ul>'; }
function crumbs_html(array $items): string {
  $o = []; $n = count($items);
  foreach ($items as $i => [$name, $p]) $o[] = $i < $n - 1 ? '<a href="' . h(url($p)) . '">' . h($name) . '</a>' : '<span aria-current="page">' . h($name) . '</span>';
  return '<nav class="crumbs" aria-label="' . h(T('Migas de pan', 'Breadcrumb')) . '">' . implode(' <span aria-hidden="true">›</span> ', $o) . '</nav>';
}

/* enlaces de idioma: solo si la web tiene los dos (ajuste «idiomas») */
function two_langs(): bool { return count(LANGS) > 1; }
function brand_html(): string {
  global $WEB, $SITE; $lg = trim(cfg('logo'));
  $mark = $lg !== '' ? '<img src="' . h(preg_match('#^(https?:)?//#', $lg) ? $lg : url('/' . ltrim($lg, '/'))) . '" alt="" width="38" height="38">' : '<span aria-hidden="true">' . h($WEB['emoji'] ?: '🕹️') . '</span>';
  return '<a class="brand" href="' . h(home_url()) . '">' . $mark . '<b>' . h($SITE) . '</b></a>';
}
/* menú de categorías: principales con su desplegable de subcategorías (envuelve en varias líneas: nunca scroll horizontal) */
function nav_html(string $p): string {
  $o = '';
  foreach (cat_tree() as $t) {
    $cur = $p === $t['p'] || array_filter($t['kids'], function ($k) use ($p) { return $k['p'] === $p; });
    if (!$t['kids']) { $o .= '<li><a class="nt" href="' . h(url($t['p'])) . '"' . ($cur ? ' aria-current="page"' : '') . '><span aria-hidden="true">' . h($t['e']) . '</span> ' . h($t['n']) . '</a></li>'; continue; }
    $o .= '<li class="dd"><a class="nt" href="' . h(url($t['p'])) . '" aria-haspopup="true"' . ($cur ? ' aria-current="page"' : '') . '><span aria-hidden="true">' . h($t['e']) . '</span> ' . h($t['n']) . ' <i aria-hidden="true">▾</i></a>'
      . '<div class="ddp"><a class="ddall" href="' . h(url($t['p'])) . '"><b>' . h($t['e'] . ' ' . $t['n']) . '</b><small>' . h(T('Ver los ' . count($t['g']) . ' juegos', 'See all ' . count($t['g']) . ' games')) . ' →</small></a><ul>';
    foreach ($t['kids'] as $k) $o .= '<li><a href="' . h(url($k['p'])) . '"' . ($p === $k['p'] ? ' aria-current="page"' : '') . '><span aria-hidden="true">' . h($k['e']) . '</span>' . h($k['n']) . '<small>' . count($k['g']) . '</small></a></li>';
    $o .= '</ul></div></li>';
  }
  return $o;
}
/* árbol completo (cajón del móvil y menú lateral): cada principal se abre para ver sus subcategorías */
function tree_html(string $p, bool $open = false): string {
  $o = '<ul class="tree">';
  foreach (cat_tree() as $t) {
    $cur = $p === $t['p'] || array_filter($t['kids'], function ($k) use ($p) { return $k['p'] === $p; });
    if (!$t['kids']) { $o .= '<li><a class="tt" href="' . h(url($t['p'])) . '"' . ($p === $t['p'] ? ' aria-current="page"' : '') . '><span aria-hidden="true">' . h($t['e']) . '</span>' . h($t['n']) . '<small>' . count($t['g']) . '</small></a></li>'; continue; }
    $o .= '<li><details' . ($open || $cur ? ' open' : '') . '><summary><span aria-hidden="true">' . h($t['e']) . '</span>' . h($t['n']) . '<small>' . count($t['g']) . '</small></summary><ul>'
      . '<li><a href="' . h(url($t['p'])) . '"' . ($p === $t['p'] ? ' aria-current="page"' : '') . '>' . h(T('Todo: ', 'All: ') . $t['n']) . '</a></li>';
    foreach ($t['kids'] as $k) $o .= '<li><a href="' . h(url($k['p'])) . '"' . ($p === $k['p'] ? ' aria-current="page"' : '') . '><span aria-hidden="true">' . h($k['e']) . '</span>' . h($k['n']) . '<small>' . count($k['g']) . '</small></a></li>';
    $o .= '</ul></details></li>';
  }
  return $o . '</ul>';
}
/* chips que envuelven (subcategorías, filtros): nunca scroll horizontal */
function chips_html(array $nodes, string $cur = '', ?array $all = null): string {
  $o = '<nav class="chips" aria-label="' . h(T('Subcategorías', 'Subcategories')) . '">';
  if ($all) $o .= '<a href="' . h(url($all['p'])) . '"' . ($cur === $all['p'] ? ' aria-current="page"' : '') . '>' . h(T('Todos', 'All')) . '<b>' . count($all['g']) . '</b></a>';
  foreach ($nodes as $n) $o .= '<a href="' . h(url($n['p'])) . '"' . ($cur === $n['p'] ? ' aria-current="page"' : '') . '>' . h($n['e'] . ' ' . $n['n']) . '<b>' . count($n['g']) . '</b></a>';
  return $o . '</nav>';
}

function render(array $o): void {
  global $L, $SITE, $CATS, $COLS, $CTRLS, $GAMES, $VERSION, $SUBJS, $AGES, $WEB;
  $font = site_font($WEB); $multi = count($COLS) > 1 && !FLAT;
  $status = $o['status'] ?? 200;
  http_response_code($status);
  header('Content-Type: text/html; charset=utf-8');
  header('X-Content-Type-Options: nosniff');
  $title = $o['title']; $desc = cut($o['desc'], 160); $p = $o['path'];
  $alt = two_langs() ? ($o['alt'] ?? null) : null; // [es_path, en_path]
  $ld = ['@context' => 'https://schema.org', '@graph' => array_merge([org_ld(), website_ld()], $o['ld'] ?? [])];
  $other = $alt ? ($L === 'en' ? $alt[0] : $alt[1]) : ($L === 'en' ? '/' : '/en/');
  $side = cfg('menu') === 'lateral';
  $rad = ['redondo' => 18, 'suave' => 10, 'cuadrado' => 3][cfg('estilo', 'redondo')] ?? 18;
  $cardW = ['grandes' => 280, 'normales' => 200, 'pequenas' => 150][cfg('tarjetas', 'normales')] ?? 200;
  $tree = cat_tree();
  ?><!doctype html>
<html lang="<?= $L ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title><?= h($title) ?></title>
<script>try{localStorage.setItem('arc_lang','<?= $L ?>');document.cookie='arc_lang=<?= $L ?>;path=/;max-age=63072000;SameSite=Lax';<?php if (!empty($o['back'])): ?>sessionStorage.setItem('arc_back',location.pathname+location.search);<?php endif; ?>}catch(e){}</script>
<meta name="description" content="<?= h($desc) ?>">
<?php if (!empty($o['noindex'])): ?><meta name="robots" content="noindex,follow">
<?php else: ?><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="<?= h(abs_url($p)) ?>">
<?php endif; ?>
<?php if ($alt): ?><link rel="alternate" hreflang="es" href="<?= h(abs_url($alt[0])) ?>">
<link rel="alternate" hreflang="en" href="<?= h(abs_url($alt[1])) ?>">
<link rel="alternate" hreflang="x-default" href="<?= h(abs_url($alt[0])) ?>">
<?php endif; ?>
<meta name="theme-color" content="<?= h($o['theme'] ?? ($WEB['c_bg'] ?? '#ffce3a')) ?>">
<meta name="application-name" content="<?= h($SITE) ?>">
<meta name="apple-mobile-web-app-title" content="<?= h($SITE) ?>">
<meta property="og:type" content="<?= h($o['ogtype'] ?? 'website') ?>">
<meta property="og:site_name" content="<?= h($SITE) ?>">
<meta property="og:title" content="<?= h($o['ogtitle'] ?? $title) ?>">
<meta property="og:description" content="<?= h($desc) ?>">
<meta property="og:url" content="<?= h(abs_url($p)) ?>">
<?php if (!empty($o['image'])): ?><meta property="og:image" content="<?= h(abs_url($o['image'])) ?>">
<meta property="og:image:width" content="960"><meta property="og:image:height" content="600">
<?php else: ?><meta property="og:image" content="<?= h(abs_url('/pwa/icons/icon-512.png')) ?>">
<meta property="og:image:width" content="512"><meta property="og:image:height" content="512">
<?php endif; ?>
<meta property="og:locale" content="<?= $L === 'en' ? 'en_GB' : 'es_ES' ?>">
<?php if ($alt): ?><meta property="og:locale:alternate" content="<?= $L === 'en' ? 'es_ES' : 'en_GB' ?>"><?php endif; ?>
<meta name="twitter:card" content="<?= empty($o['image']) ? 'summary' : 'summary_large_image' ?>">
<meta name="twitter:title" content="<?= h($o['ogtitle'] ?? $title) ?>">
<meta name="twitter:description" content="<?= h($desc) ?>">
<link rel="icon" href="<?= h($o['icon'] ?? url('/pwa/icons/icon-192.png')) ?>">
<link rel="apple-touch-icon" href="<?= h(url('/pwa/icons/icon-192.png')) ?>">
<link rel="manifest" href="<?= h(url('/manifest.webmanifest')) ?>">
<link rel="sitemap" type="application/xml" href="<?= h(url('/sitemap.xml')) ?>">
<script type="application/ld+json"><?= json_encode($ld, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP) ?></script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=<?= h(str_replace(' ', '+', $font)) ?>:wght@500;600;700;800;900&display=swap">
<?= cfg('head_html') ?>

<style>
:root{--r:<?= $rad ?>px;--r2:<?= max(3, (int)round($rad * 1.4)) ?>px;--pill:<?= $rad >= 10 ? '999px' : $rad . 'px' ?>;--cw:<?= $cardW ?>px}
<?= site_css($WEB) ?>
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--tx);font:16px/1.5 "<?= h($font) ?>",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;overflow-x:hidden}
a{color:inherit}img{max-width:100%;display:block}
.wrap{max-width:1240px;margin:0 auto;padding:0 16px}
/* cabecera */
header.top{position:sticky;top:0;z-index:40;background:var(--hd);backdrop-filter:saturate(1.4) blur(10px);-webkit-backdrop-filter:saturate(1.4) blur(10px);border-bottom:1px solid var(--line)}
.bar{display:flex;align-items:center;gap:12px;min-height:62px}
.brand{display:flex;align-items:center;gap:9px;text-decoration:none;font-weight:900;font-size:20px;letter-spacing:-.01em;min-width:0}
.brand b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.brand>span,.brand>img{flex:none;display:grid;place-items:center;width:38px;height:38px;border-radius:calc(var(--r) * .7);background:var(--ac);font-size:22px;box-shadow:inset 0 -3px 0 rgba(0,0,0,.12);object-fit:cover}
form.search{flex:1;display:flex;align-items:center;margin:0 0 0 auto;max-width:420px;min-width:0;background:var(--sf2);border-radius:var(--pill);padding:0 6px 0 14px;border:2px solid transparent}
form.search:focus-within{border-color:var(--ac);background:var(--sf)}
form.search input{flex:1;min-width:0;background:none;border:0;outline:0;color:var(--tx);padding:9px 0;font:inherit;font-size:15px}
form.search button{background:none;border:0;cursor:pointer;font-size:16px;padding:6px;color:inherit}
.lang,.burger{flex:none;text-decoration:none;font:inherit;font-size:14px;font-weight:800;padding:8px 12px;border-radius:var(--pill);background:var(--sf2);color:var(--tx);border:0;cursor:pointer;white-space:nowrap}
.burger{display:none;font-size:15px}
nav.cats{border-top:1px solid var(--line)}
nav.cats>ul{list-style:none;margin:0 auto;padding:6px 16px;max-width:1240px;display:flex;flex-wrap:wrap;gap:2px 4px}
nav.cats .nt{display:inline-flex;align-items:center;gap:5px;text-decoration:none;padding:7px 12px;border-radius:var(--pill);font-size:15px;font-weight:800;color:var(--mu);white-space:nowrap}
nav.cats .nt i{font-style:normal;font-size:11px;opacity:.7}
nav.cats .nt:hover,nav.cats .dd:hover>.nt,nav.cats .dd:focus-within>.nt{background:var(--sf2);color:var(--tx)}
nav.cats .nt[aria-current]{background:var(--tx);color:var(--bg)}
.dd{position:relative}
.ddp{position:absolute;left:0;top:100%;z-index:50;min-width:280px;max-width:min(560px,92vw);background:var(--sf);border:1px solid var(--line);border-radius:var(--r);box-shadow:var(--sh2);padding:10px;visibility:hidden;opacity:0;transform:translateY(4px);transition:opacity .14s,transform .14s,visibility 0s .14s}
.dd:hover>.ddp,.dd:focus-within>.ddp,.dd.open>.ddp{visibility:visible;opacity:1;transform:none;transition:opacity .14s,transform .14s}
.dd:nth-last-child(-n+2)>.ddp{left:auto;right:0}
.ddp .ddall{display:flex;justify-content:space-between;align-items:baseline;gap:10px;text-decoration:none;padding:8px 10px 10px;border-bottom:1px solid var(--line);margin-bottom:6px}
.ddp .ddall small{color:var(--mu);font-weight:800}
.ddp ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:2px}
.ddp ul a,.tree a,.tree summary{display:flex;align-items:center;gap:8px;text-decoration:none;padding:7px 10px;border-radius:calc(var(--r) * .6);font-weight:700;font-size:15px}
.ddp ul a:hover,.tree a:hover,.tree summary:hover{background:var(--sf2)}
.ddp ul a[aria-current],.tree a[aria-current]{background:var(--chip);color:var(--chiptx)}
.ddp small,.tree small{margin-left:auto;color:var(--mu);font-weight:800;font-size:12.5px}
/* árbol (cajón y menú lateral) */
.tree{list-style:none;margin:0;padding:0}.tree ul{list-style:none;margin:0 0 6px;padding:0 0 0 14px;border-left:2px solid var(--line);margin-left:18px}
.tree summary{cursor:pointer;list-style:none;font-weight:900}.tree summary::-webkit-details-marker{display:none}
.tree summary:after{content:"▸";margin-left:6px;color:var(--mu);transition:transform .15s}.tree details[open]>summary:after{transform:rotate(90deg)}
.tree .tt{font-weight:900}
.drawer{position:fixed;inset:0;z-index:60;display:none}
.drawer.on{display:block}
.drawer .shade{position:absolute;inset:0;background:rgba(0,0,0,.45)}
.drawer .pane{position:absolute;top:0;bottom:0;left:0;width:min(340px,88vw);background:var(--sf);overflow-y:auto;padding:14px 12px calc(20px + env(safe-area-inset-bottom));box-shadow:var(--sh2)}
.drawer .ph{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 4px 10px}
.drawer .brand b{display:inline}.drawer .x{border:0;background:var(--sf2);color:var(--tx);border-radius:var(--pill);width:38px;height:38px;font-size:18px;cursor:pointer}
.drawer .links{display:grid;gap:2px;margin-top:12px;border-top:1px solid var(--line);padding-top:10px}
.drawer .links a{text-decoration:none;font-weight:800;padding:8px 10px;border-radius:calc(var(--r) * .6)}.drawer .links a:hover{background:var(--sf2)}
/* columnas: menú lateral */
.cols2{display:block}
<?php if ($side): ?>@media (min-width:1000px){.cols2{display:grid;grid-template-columns:250px minmax(0,1fr);gap:28px;align-items:start}aside.side{position:sticky;top:76px;max-height:calc(100vh - 90px);overflow-y:auto;padding:18px 0 30px}nav.cats{display:none}}
@media (max-width:999px){aside.side{display:none}}<?php else: ?>aside.side{display:none}<?php endif; ?>

main{padding:22px 0 48px;min-width:0}
h1{font-size:clamp(28px,5vw,44px);line-height:1.08;margin:.15em 0 .3em;font-weight:900;letter-spacing:-.02em}
h2{font-size:clamp(21px,3vw,27px);margin:1.6em 0 .6em;font-weight:900;letter-spacing:-.01em;display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 10px}
h2 a{text-decoration:none}h2 small,.cnt{color:var(--mu);font-size:.6em;font-weight:800}
h2 .see{margin-left:auto;font-size:14px;font-weight:800;color:var(--mu);text-decoration:none}h2 .see:hover{color:var(--tx)}
.lead{color:var(--mu);font-size:18px;max-width:800px;margin:0 0 12px}
.crumbs{font-size:14px;color:var(--mu);margin-bottom:10px;font-weight:700}.crumbs a{color:var(--mu);text-decoration:none}.crumbs a:hover{color:var(--tx)}
.more{font-weight:800;text-decoration:none;color:var(--tx);background:var(--sf);border:1px solid var(--line);border-radius:var(--pill);padding:8px 16px;display:inline-block;margin-top:14px}.more:hover{border-color:var(--ac2)}
/* chips: envuelven en varias líneas */
.chips{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 4px}
.chips a,.chips button{text-decoration:none;font:inherit;font-weight:800;font-size:14.5px;background:var(--sf);color:var(--tx);border:1px solid var(--line);border-radius:var(--pill);padding:7px 14px;cursor:pointer}
.chips a:not([aria-current]):hover,.chips button:not([aria-pressed=true]):hover{border-color:var(--ac2);background:var(--sf2)}.chips b{color:var(--mu);font-weight:800;margin-left:6px;font-size:12.5px}
.chips [aria-current],.chips [aria-pressed=true]{background:var(--tx);color:var(--bg);border-color:var(--tx)}.chips [aria-current] b,.chips [aria-pressed=true] b{color:inherit;opacity:.7}
/* tarjetas */
.grid{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(var(--cw),100%),1fr));gap:18px 16px}
.grid li[hidden]{display:none}
.card{position:relative;display:flex;flex-direction:column;text-decoration:none;height:100%;border-radius:var(--r);outline:none}
.cv{position:relative;display:block;aspect-ratio:16/10;border-radius:var(--r);overflow:hidden;background:var(--sf2);box-shadow:var(--sh);transition:transform .18s,box-shadow .18s}
.cv img{width:100%;height:100%;object-fit:cover;transition:transform .35s}
.cv .ph{position:absolute;inset:0;display:grid;place-items:center;font-size:64px}
.cv .em{position:absolute;left:8px;bottom:8px;width:36px;height:36px;border-radius:calc(var(--r) * .6);display:grid;place-items:center;font-size:21px;background:rgba(255,255,255,.92);box-shadow:0 2px 8px rgba(0,0,0,.18)}
.card:hover .cv,.card:focus-visible .cv{transform:translateY(-3px);box-shadow:var(--sh2)}.card:hover .cv img{transform:scale(1.05)}
.card:focus-visible .cv{outline:3px solid var(--ac2);outline-offset:2px}
.tx{display:flex;flex-direction:column;min-width:0;padding:10px 4px 0}.tx b{font-size:16.5px;line-height:1.25;font-weight:900}
.tg{color:var(--mu);font-size:13.5px;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ch{display:flex;flex-wrap:wrap;gap:4px 6px;margin-top:6px;font-size:12px;font-weight:800}.ch span{background:var(--sf2);color:var(--mu);border-radius:var(--pill);padding:2px 9px;white-space:nowrap}
.ch .cat{background:var(--chip);color:var(--chiptx)}
.pos{position:absolute;z-index:2;top:-8px;left:-8px;min-width:32px;height:32px;border-radius:999px;background:var(--ac);color:var(--ink);font-weight:900;display:grid;place-items:center;font-size:15px;box-shadow:0 3px 10px rgba(0,0,0,.2);border:3px solid var(--bg)}
/* lista compacta */
.az{columns:3 230px;padding:0;list-style:none;margin:0}.az li{break-inside:avoid;padding:4px 0}.az a{text-decoration:none;font-weight:800}.az a:hover{text-decoration:underline;text-decoration-color:var(--ac2)}
/* portada */
.feat{position:relative;display:grid;grid-template-columns:1.35fr 1fr;align-items:stretch;background:var(--feat);color:var(--feattx);border-radius:var(--r2);overflow:hidden;box-shadow:var(--sh2);margin:18px 0 8px;text-decoration:none}
.feat .img{position:relative;min-height:260px}.feat .img img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.feat .img:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent 60%,var(--feat))}
.feat .info{padding:30px 30px 30px 10px;display:flex;flex-direction:column;justify-content:center;gap:6px}
.badge{align-self:flex-start;background:var(--ac);color:var(--ink);font-weight:900;font-size:13px;border-radius:var(--pill);padding:3px 12px;text-transform:uppercase;letter-spacing:.04em}
.feat h2{margin:.1em 0 0;font-size:clamp(26px,3.6vw,38px);color:var(--feattx)}.feat p{margin:0;color:var(--featmu);font-size:17px}
.hello h1{font-size:clamp(28px,4.4vw,42px);margin-bottom:.15em}
.tiles{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}
.tile{display:flex;gap:12px;align-items:center;text-decoration:none;background:var(--sf);border:1px solid var(--line);border-radius:var(--r);padding:14px 16px;box-shadow:var(--sh);transition:transform .15s;height:100%}
.tile:hover{transform:translateY(-2px);border-color:var(--ac2)}.tile .e{font-size:30px;flex:none}.tile b{font-weight:900}.tile small{display:block;color:var(--mu);font-weight:700}
.bigcats{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(330px,100%),1fr));gap:16px}
.bc{display:flex;flex-direction:column;border-radius:var(--r2);background:var(--sf);border:1px solid var(--line);box-shadow:var(--sh);overflow:hidden}
.bc>a{text-decoration:none}.bc .mos{display:grid;grid-template-columns:2fr 1fr;grid-template-rows:1fr 1fr;gap:3px;aspect-ratio:16/8;background:var(--sf2)}
.bc .mos img{width:100%;height:100%;object-fit:cover}.bc .mos img:first-child{grid-row:span 2}
.bc .mos .ph{display:grid;place-items:center;font-size:64px;grid-column:span 2;grid-row:span 2}
.bc .bd{padding:14px 18px 18px}.bc h3{margin:0;font-size:21px;font-weight:900}.bc p{color:var(--mu);margin:4px 0 10px;font-size:15px}
.bc .kids{display:flex;flex-wrap:wrap;gap:6px}.bc .kids a{text-decoration:none;font-size:13.5px;font-weight:800;background:var(--sf2);border-radius:var(--pill);padding:4px 10px}.bc .kids a:hover{background:var(--chip)}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px}
.col{display:flex;flex-direction:column;text-decoration:none;border-radius:var(--r2);background:var(--sf);border:1px solid var(--line);box-shadow:var(--sh);overflow:hidden;transition:transform .15s,box-shadow .15s}
.col:hover{transform:translateY(-3px);box-shadow:var(--sh2)}
.col .mos{display:grid;grid-template-columns:2fr 1fr;grid-template-rows:1fr 1fr;gap:3px;aspect-ratio:16/8;background:var(--sf2)}
.col .mos img{width:100%;height:100%;object-fit:cover}.col .mos img:first-child{grid-row:span 2}
.col .mos .ph{display:grid;place-items:center;font-size:64px;grid-column:span 2;grid-row:span 2}
.col .bd{padding:14px 18px 18px}.col h3{margin:0;font-size:21px;font-weight:900}.col p{color:var(--mu);margin:4px 0 10px;font-size:15px}
.col b{display:inline-block;background:var(--ac);color:var(--ink);border-radius:var(--pill);padding:4px 12px;font-size:14px}
/* ficha */
.hero{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:28px;align-items:center}
.shot{position:relative;display:block;aspect-ratio:16/10;border-radius:var(--r2);overflow:hidden;box-shadow:var(--sh2);background:var(--sf2)}
.shot img{width:100%;height:100%;object-fit:cover;transition:transform .4s}.shot:hover img{transform:scale(1.03)}
.shot .ph{position:absolute;inset:0;display:grid;place-items:center;font-size:120px}
.shot .go{position:absolute;inset:0;display:grid;place-items:center;background:linear-gradient(transparent 55%,rgba(0,0,0,.35))}
.shot .go span{width:86px;height:86px;border-radius:50%;background:var(--ac);color:var(--ink);display:grid;place-items:center;font-size:34px;padding-left:6px;box-shadow:0 10px 30px rgba(0,0,0,.35);transition:transform .15s}
.shot:hover .go span{transform:scale(1.08)}
.big{width:64px;height:64px;border-radius:var(--r);display:grid;place-items:center;font-size:38px;box-shadow:var(--sh);flex:none}
.ttl{display:flex;align-items:center;gap:14px}.ttl h1{margin:0}
.tagl{font-weight:900;font-size:18px;margin:12px 0 4px}
.btns{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
.btn{display:inline-flex;align-items:center;gap:8px;text-decoration:none;font-weight:900;border-radius:var(--pill);padding:12px 20px;border:1px solid var(--line);background:var(--sf);box-shadow:var(--sh)}
.btn.pri{background:var(--ac);color:var(--ink);border-color:transparent;font-size:18px;padding:14px 30px;box-shadow:inset 0 -4px 0 rgba(0,0,0,.12),0 6px 18px rgba(0,0,0,.18)}
.btn:hover{filter:brightness(1.04);transform:translateY(-1px)}
.facts-mini{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px}.facts-mini span,.facts-mini a{text-decoration:none;background:var(--sf);border:1px solid var(--line);border-radius:var(--pill);padding:4px 11px;font-size:13.5px;font-weight:800;color:var(--mu)}
.box{background:var(--sf);border:1px solid var(--line);border-radius:var(--r2);padding:20px 22px;box-shadow:var(--sh)}
.how{font-size:17px}
dl.facts{display:grid;grid-template-columns:max-content 1fr;gap:9px 18px;margin:0}
dl.facts dt{color:var(--mu);font-weight:700}dl.facts dd{margin:0;font-weight:700;min-width:0}dl.facts a{text-decoration-color:var(--ac2);text-decoration-thickness:2px;text-underline-offset:3px}
.two{display:grid;grid-template-columns:1.4fr 1fr;gap:18px;align-items:start}
details.faq{background:var(--sf);border:1px solid var(--line);border-radius:var(--r);padding:14px 18px;margin-bottom:10px}details.faq summary{cursor:pointer;font-weight:900}details.faq p{color:var(--mu);margin:.5em 0 0}
.pager{display:flex;justify-content:space-between;gap:10px;margin-top:28px;flex-wrap:wrap}
/* pie */
footer{background:var(--sf);border-top:1px solid var(--line);color:var(--mu);font-size:14px;padding:30px 0 40px}
footer .fb{display:flex;align-items:center;gap:9px;font-weight:900;color:var(--tx);font-size:18px;margin-bottom:14px}
footer .ftree{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:18px;margin-bottom:18px}
footer .ftree b a{color:var(--tx);font-weight:900}footer .ftree ul{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:3px}
footer .links{display:flex;flex-wrap:wrap;gap:6px 16px;margin-bottom:12px}footer a{color:var(--mu);text-decoration:none}footer a:hover{color:var(--tx)}
.tabbar{display:none}
@media (max-width:999px){nav.cats{display:none}.burger{display:inline-block}}
@media (max-width:720px){
 .bar{gap:8px;min-height:56px}.brand b{display:none}.lang,.burger{padding:8px 10px}form.search{max-width:none}
 .feat{grid-template-columns:1fr}.feat .img{min-height:0;aspect-ratio:16/10}.feat .img:after{background:linear-gradient(transparent 55%,var(--feat))}.feat .info{padding:4px 20px 22px}
 .hero{grid-template-columns:1fr;gap:18px}.two{grid-template-columns:1fr}main{padding-top:14px}
 .grid{grid-template-columns:repeat(<?= $cardW >= 280 ? 1 : 2 ?>,minmax(0,1fr));gap:16px 12px}.tx b{font-size:15px}.tg{font-size:12.5px}.cv .em{width:30px;height:30px;font-size:18px}
 .lead{font-size:16.5px}.chips{gap:6px}.chips a,.chips button{font-size:13.5px;padding:6px 11px}
 body{padding-bottom:calc(66px + env(safe-area-inset-bottom))}
 .tabbar{display:flex;position:fixed;z-index:30;left:0;right:0;bottom:0;background:var(--hd);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-top:1px solid var(--line);padding:6px 6px calc(6px + env(safe-area-inset-bottom))}
 .tabbar a,.tabbar button{flex:1;display:flex;flex-direction:column;align-items:center;gap:1px;text-decoration:none;font:inherit;font-size:11.5px;font-weight:800;color:var(--mu);padding:4px 0;border-radius:12px;background:none;border:0;cursor:pointer}
 .tabbar span{font-size:21px;line-height:1.1}.tabbar [aria-current]{color:var(--tx);background:var(--chip)}
}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
</style>
</head>
<body>
<header class="top">
  <div class="wrap bar">
    <button class="burger" type="button" aria-controls="drawer" aria-expanded="false" data-drawer>☰ <?= h(T('Categorías', 'Categories')) ?></button>
    <?= brand_html() ?>
    <form class="search" action="<?= h(url(list_path('search'))) ?>" method="get" role="search">
      <input type="search" name="q" value="<?= h($o['q'] ?? '') ?>" placeholder="<?= h(T('Buscar juego…', 'Search games…')) ?>" aria-label="<?= h(T('Buscar', 'Search')) ?>">
      <button type="submit" aria-label="<?= h(T('Buscar', 'Search')) ?>">🔎</button>
    </form>
    <?php if (two_langs()): ?><a class="lang" href="<?= h(url($other)) ?>" hreflang="<?= $L === 'en' ? 'es' : 'en' ?>" lang="<?= $L === 'en' ? 'es' : 'en' ?>" title="<?= $L === 'en' ? 'Español' : 'English' ?>"><?= $L === 'en' ? 'ES' : 'EN' ?></a><?php endif; ?>
  </div>
  <nav class="cats" aria-label="<?= h(T('Categorías', 'Categories')) ?>"><ul>
    <li><a class="nt" href="<?= h(home_url()) ?>"<?= $p === home_path() ? ' aria-current="page"' : '' ?>><span aria-hidden="true">🏠</span> <?= h(T('Inicio', 'Home')) ?></a></li>
    <?= nav_html($p) ?>
    <li><a class="nt" href="<?= h(url(list_path('games'))) ?>"<?= $p === list_path('games') ? ' aria-current="page"' : '' ?>><?= h(T('Todos A–Z', 'All A–Z')) ?></a></li>
    <?php if (TVSITE): ?><li><a class="nt" href="<?= h(url(list_path('tv'))) ?>"<?= $p === list_path('tv') ? ' aria-current="page"' : '' ?>>📺 TV</a></li><?php endif; ?>
  </ul></nav>
</header>
<div class="drawer" id="drawer" aria-hidden="true">
  <div class="shade" data-drawer></div>
  <div class="pane" role="dialog" aria-label="<?= h(T('Categorías', 'Categories')) ?>">
    <div class="ph"><?= brand_html() ?><button class="x" type="button" data-drawer aria-label="<?= h(T('Cerrar', 'Close')) ?>">✕</button></div>
    <?= tree_html($p) ?>
    <div class="links">
      <a href="<?= h(home_url()) ?>">🏠 <?= h(T('Inicio', 'Home')) ?></a>
      <a href="<?= h(url(list_path('games'))) ?>">🔤 <?= h(T('Todos los juegos (A–Z)', 'All games (A–Z)')) ?></a>
      <?php if (TVSITE): ?><a href="<?= h(url(list_path('tv'))) ?>">📺 TV</a><?php endif; ?>
      <?php if (cfg('enlace_webs') === '1'): ?><a href="<?= h(url(sites_path())) ?>">🌐 <?= h(sites_label()) ?></a><?php endif; ?>
      <?php if (two_langs()): ?><a href="<?= h(url($other)) ?>"><?= $L === 'en' ? '🇪🇸 Español' : '🇬🇧 English' ?></a><?php endif; ?>
    </div>
  </div>
</div>
<div class="wrap cols2">
<aside class="side" aria-label="<?= h(T('Categorías', 'Categories')) ?>"><?= $side ? tree_html($p, true) : '' ?></aside>
<main>
<?= $o['body'] ?>
</main>
</div>
<nav class="tabbar" aria-label="<?= h(T('Accesos rápidos', 'Quick links')) ?>">
  <a href="<?= h(home_url()) ?>"<?= $p === home_path() ? ' aria-current="page"' : '' ?>><span aria-hidden="true">🏠</span><?= h(T('Inicio', 'Home')) ?></a>
  <button type="button" data-drawer aria-controls="drawer"><span aria-hidden="true">☰</span><?= h(T('Categorías', 'Categories')) ?></button>
  <?php foreach (array_slice($tree, 0, 2) as $t): ?><a href="<?= h(url($t['p'])) ?>"<?= $p === $t['p'] ? ' aria-current="page"' : '' ?>><span aria-hidden="true"><?= h($t['e']) ?></span><?= h(cut($t['n'], 12)) ?></a><?php endforeach; ?>
  <a href="<?= h(url(list_path('games'))) ?>"<?= $p === list_path('games') ? ' aria-current="page"' : '' ?>><span aria-hidden="true">🔤</span><?= h(T('Todos', 'All')) ?></a>
</nav>
<footer><div class="wrap">
  <div class="fb"><span aria-hidden="true"><?= h($WEB['emoji'] ?: '🕹️') ?></span><?= h($SITE) ?></div>
  <div class="ftree">
    <?php foreach ($tree as $t): ?><div><b><a href="<?= h(url($t['p'])) ?>"><?= h($t['e'] . ' ' . $t['n']) ?></a></b><?php if ($t['kids']): ?><ul><?php foreach ($t['kids'] as $k): ?><li><a href="<?= h(url($k['p'])) ?>"><?= h($k['n']) ?></a></li><?php endforeach; ?></ul><?php endif; ?></div><?php endforeach; ?>
  </div>
  <?php if ($multi): ?><div class="links"><?php foreach ($COLS as $c): ?><a href="<?= h(url(col_path($c))) ?>"><?= h($c['emoji'] . ' ' . f($c, 'name')) ?></a><?php endforeach; ?></div><?php endif; ?>
  <div class="links">
    <?php foreach ($SUBJS as $c): ?><a href="<?= h(url(subj_path($c))) ?>"><?= h($c['emoji'] . ' ' . T('Educativos de ', 'Educational ') . f($c, 'name')) ?></a><?php endforeach; ?>
    <?php foreach ($AGES as $c): ?><a href="<?= h(url(age_path($c))) ?>"><?= h(f($c, 'name')) ?></a><?php endforeach; ?>
  </div>
  <div class="links">
    <?php foreach ($CTRLS as $c): ?><a href="<?= h(url(ctrl_path($c))) ?>"><?= h(T('Control: ', 'Control: ') . f($c, 'name')) ?></a><?php endforeach; ?>
  </div>
  <?php if (cfg('enlace_webs') === '1'): ?><p><a href="<?= h(url(sites_path())) ?>">🌐 <?= h(sites_label()) ?> →</a></p><?php endif; ?>
  <?php if (cfgf('pie') !== ''): ?><p><?= cfgf('pie') ?></p><?php endif; ?>
  <p><?= h($SITE) ?> · <?= count($GAMES) ?> <?= h(T('juegos gratis', 'free games')) ?><?= $VERSION !== '' ? ' · v' . h($VERSION) : '' ?> · <a href="<?= h(url('/sitemap.xml')) ?>">Sitemap</a></p>
</div></footer>
<script>
(function(){var d=document.getElementById('drawer'),bs=document.querySelectorAll('[data-drawer]');
function t(on){d.classList.toggle('on',on);d.setAttribute('aria-hidden',on?'false':'true');document.documentElement.style.overflow=on?'hidden':'';bs.forEach(function(b){if(b.hasAttribute('aria-expanded'))b.setAttribute('aria-expanded',on?'true':'false')});}
bs.forEach(function(b){b.addEventListener('click',function(){t(!d.classList.contains('on'))})});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&d.classList.contains('on'))t(false)});
/* desplegables del menú: en pantallas táctiles el primer toque abre, el segundo entra */
document.querySelectorAll('nav.cats .dd>.nt').forEach(function(a){a.addEventListener('click',function(e){if(matchMedia('(hover:none)').matches&&!a.parentNode.classList.contains('open')){e.preventDefault();document.querySelectorAll('nav.cats .dd.open').forEach(function(x){x.classList.remove('open')});a.parentNode.classList.add('open');a.focus()}})});
/* filtro de la portada en cuadrícula */
document.querySelectorAll('[data-filter]').forEach(function(nav){var bt=nav.querySelectorAll('button'),grid=document.getElementById(nav.getAttribute('data-filter'));
bt.forEach(function(b){b.addEventListener('click',function(){var c=b.getAttribute('data-cat');bt.forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});
grid.querySelectorAll('li[data-cats]').forEach(function(li){li.hidden=!!c&&(' '+li.getAttribute('data-cats')+' ').indexOf(' '+c+' ')<0})})})});
})();
</script>
</body>
</html>
<?php
}

/* ---------- páginas ---------- */
function page_home(): void {
  global $COLS, $GAMES, $L, $SITE, $WEB, $SUBJS;
  if (TVSITE) serve_index('tv');   // la web de la tele: su portada es la de la PWA para el mando
  $p = $L === 'en' ? '/en/' : '/';
  $tree = cat_tree(); $layout = cfg('layout', 'escaparate'); $rows = max(4, (int)cfg('filas_portada', '10'));
  $all = uniq_games(array_values($GAMES)); $n = count($all);
  $new = array_values(array_filter($all, function ($g) { return $g['added_version'] !== null && !is_edu($g); }));
  $pick = trim(cfg('destacado'));
  $withShot = array_values(array_filter($all, function ($g) { return shot_url($g, false) !== null; }));
  $ft = ($pick !== '' && isset($GAMES[$pick])) ? $GAMES[$pick] : (top_games(array_values(array_filter($withShot, function ($g) { return !is_edu($g); })), 'all', 1)[0] ?? ($new[0] ?? null) ?? ($withShot[0] ?? null));
  $intro = cfgf('intro');
  if ($intro === '') {
    $names = array_map(function ($t) { return mb_strtolower($t['n'], 'UTF-8'); }, $tree);
    $list = count($names) > 1 ? implode(', ', array_slice($names, 0, -1)) . T(' y ', ' and ') . end($names) : ($names[0] ?? '');
    $intro = T($n . ' juegos gratis para el navegador' . ($list ? ': ' . $list : '') . '. Sin descargas ni registros, en el móvil, el ordenador o la tele.',
      $n . ' free browser games' . ($list ? ': ' . $list : '') . '. No downloads, no sign-up, on your phone, computer or TV.');
  }
  ob_start(); ?>
  <div class="hello"><h1><?= h(cfgf('lema') ?: $SITE) ?></h1><p class="lead"><?= h($intro) ?></p></div>
  <?php if ($layout === 'cuadricula'): ?>
    <nav class="chips" data-filter="todos" aria-label="<?= h(T('Filtrar por categoría', 'Filter by category')) ?>">
      <button type="button" data-cat="" aria-pressed="true"><?= h(T('Todos', 'All')) ?><b><?= $n ?></b></button>
      <?php foreach ($tree as $t): ?><button type="button" data-cat="<?= h($t['c']['id']) ?>" aria-pressed="false"><?= h($t['e'] . ' ' . $t['n']) ?><b><?= count($t['g']) ?></b></button><?php endforeach; ?>
    </nav>
    <?= cfg('mostrar_ranking', '1') === '1' ? rank_html($all, 6) : '' ?>
    <h2><?= h(T('Todos los juegos', 'All games')) ?> <span class="cnt"><?= $n ?></span></h2>
    <ul class="grid" id="todos"><?= implode('', array_map('card', $all)) ?></ul>
  <?php elseif ($layout === 'compacto'): ?>
    <?= chips_html($tree) ?>
    <?php foreach ($tree as $t): ?>
      <h2><a href="<?= h(url($t['p'])) ?>"><?= h($t['e'] . ' ' . $t['n']) ?></a> <span class="cnt"><?= count($t['g']) ?></span><a class="see" href="<?= h(url($t['p'])) ?>"><?= h(T('Ver todo', 'See all')) ?> →</a></h2>
      <?php if ($t['kids']): ?><?= chips_html($t['kids']) ?><?php endif; ?>
      <ul class="az"><?php foreach ($t['g'] as $g): ?><li><a href="<?= h(url(game_path($g))) ?>"><?= h($g['emoji'] . ' ' . f($g, 'title')) ?></a></li><?php endforeach; ?></ul>
    <?php endforeach; ?>
  <?php else: ?>
    <?php if ($layout !== 'categorias'): ?><?= chips_html($tree) ?><?php endif; ?>
    <?php if ($ft && $layout !== 'categorias'): ?>
    <a class="feat" href="<?= h(url(game_path($ft))) ?>">
      <span class="img"><?= cover($ft, false, f($ft, 'title')) ?></span>
      <span class="info"><span class="badge"><?= h($pick === '' && top_games([$ft], 'all', 1) ? T('🔥 El más jugado', '🔥 Most played') : T('⭐ Destacado', '⭐ Featured')) ?></span>
        <h2><?= h($ft['emoji'] . ' ' . f($ft, 'title')) ?></h2><p><?= h(f($ft, 'tag') ?: cut(f($ft, 'desc'), 90)) ?></p>
        <span class="btns"><span class="btn pri">▶ <?= h(T('Jugar ahora', 'Play now')) ?></span></span></span>
    </a>
    <?php endif; ?>
    <?php if ($layout === 'categorias' || count($tree) > 1): ?>
    <h2><?= h(T('Categorías', 'Categories')) ?></h2>
    <div class="bigcats">
      <?php foreach ($tree as $t): ?>
      <div class="bc"><a href="<?= h(url($t['p'])) ?>"><?= mosaic($t['g'], $t['e']) ?></a><div class="bd">
        <h3><a href="<?= h(url($t['p'])) ?>" style="text-decoration:none"><?= h($t['e'] . ' ' . $t['n']) ?></a> <span class="cnt"><?= count($t['g']) ?></span></h3>
        <?php if (f($t['c'], 'desc') !== ''): ?><p><?= h(cut(f($t['c'], 'desc'), 120)) ?></p><?php endif; ?>
        <?php if ($t['kids']): ?><div class="kids"><?php foreach ($t['kids'] as $k): ?><a href="<?= h(url($k['p'])) ?>"><?= h($k['e'] . ' ' . $k['n']) ?></a><?php endforeach; ?></div><?php endif; ?>
      </div></div>
      <?php endforeach; ?>
    </div>
    <?php endif; ?>
    <?php if ($new && cfg('mostrar_novedades', '1') === '1'): ?><h2><?= h(T('✨ Novedades', '✨ New games')) ?> <span class="cnt"><?= count($new) ?></span></h2><?= grid(array_slice($new, 0, $rows)) ?><?php endif; ?>
    <?= cfg('mostrar_ranking', '1') === '1' ? rank_html($all, $rows) : '' ?>
    <?php if ($layout !== 'categorias') foreach ($tree as $t): ?>
      <h2><a href="<?= h(url($t['p'])) ?>"><?= h($t['e'] . ' ' . $t['n']) ?></a> <span class="cnt"><?= count($t['g']) ?></span><a class="see" href="<?= h(url($t['p'])) ?>"><?= h(T('Ver todo', 'See all')) ?> →</a></h2>
      <?php if ($t['kids']): ?><?= chips_html($t['kids']) ?><?php endif; ?>
      <?= grid(array_slice($t['g'], 0, $rows)) ?>
    <?php endforeach; ?>
  <?php endif; ?>
  <?php $body = ob_get_clean();
  $title = cfgf('titulo') ?: $SITE . ' · ' . $n . T(' juegos gratis online', ' free online games');
  $desc = cfgf('descripcion') ?: $intro;
  render(['path' => $p, 'title' => $title, 'desc' => $desc, 'alt' => ['/', '/en/'], 'body' => $body, 'back' => true,
    'ld' => [app_ld(), page_ld('CollectionPage', $p, $title, $desc, ['about' => ['@id' => abs_url('/#app')], 'mainEntity' => ['@id' => abs_url($p) . '#list']]), itemlist_ld($p, T('Todos los juegos', 'All games'), $all)]]);
}

function mosaic(array $games, string $emoji): string {
  static $used = [];   // sin repetir capturas entre las tarjetas de una misma página
  $im = []; $pick = function ($skip) use ($games, &$im, &$used) { foreach ($games as $g) { if (count($im) === 3) break; if ($skip && isset($used[$g['id']])) continue; if (in_array($g['id'], array_keys($im), true)) continue; if ($s = shot_url($g, count($im) > 0)) { $im[$g['id']] = '<img src="' . h($s) . '" alt="" loading="lazy" decoding="async">'; } } };
  $pick(true); if (count($im) < 3) $pick(false);
  foreach ($im as $id => $x) $used[$id] = 1;
  return '<span class="mos" aria-hidden="true">' . (count($im) === 3 ? implode('', $im) : '<span class="ph">' . h($emoji) . '</span>') . '</span>';
}

function edu_tiles(?string $skip = null): string {
  global $SUBJS, $AGES;
  $edu = edu_games(); $o = '<ul class="tiles">';
  if ($skip !== 'subj') foreach ($SUBJS as $c) { $n = count(array_filter($edu, function ($g) use ($c) { return $g['subject_id'] === $c['id']; }));
    $o .= '<li><a class="tile" href="' . h(url(subj_path($c))) . '"><span class="e" aria-hidden="true">' . h($c['emoji']) . '</span><span><b>' . h(f($c, 'name')) . '</b><small>' . $n . ' ' . h(T('juegos', 'games')) . '</small></span></a></li>'; }
  if ($skip !== 'age') foreach ($AGES as $c) { $n = count(array_filter($edu, function ($g) use ($c) { return in_array($c['id'], $g['ages'], true); }));
    if ($n) $o .= '<li><a class="tile" href="' . h(url(age_path($c))) . '"><span class="e" aria-hidden="true">' . h($c['emoji']) . '</span><span><b>' . h(f($c, 'name')) . '</b><small>' . $n . ' ' . h(T('juegos', 'games')) . '</small></span></a></li>'; }
  return $o . '</ul>';
}

function page_list(string $p, array $alt, string $h1, string $lead, array $games, array $crumbs, string $title, string $desc, array $extraBody = []): void {
  $games = uniq_games($games);
  ob_start(); ?>
  <?= crumbs_html($crumbs) ?>
  <h1><?= h($h1) ?></h1>
  <p class="lead"><?= h($lead) ?></p>
  <?php $rk = empty($extraBody['norank']) && cfg('mostrar_ranking', '1') === '1' ? rank_html($games, 6) : ''; echo $rk; ?>
  <?= $extraBody['before'] ?? '' ?>
  <?php if ($rk && empty($extraBody['before'])): ?><h2><?= h(T('Todos los juegos', 'All games')) ?> <small style="color:var(--mu);font-size:.6em"><?= count($games) ?></small></h2><?php endif; ?>
  <?= grid($games) ?>
  <?= $extraBody['after'] ?? '' ?>
  <?php $body = ob_get_clean();
  render(['path' => $p, 'title' => $title, 'desc' => $desc, 'alt' => $alt, 'body' => $body, 'back' => true,
    'ld' => [page_ld('CollectionPage', $p, $title, $desc, ['breadcrumb' => ['@id' => abs_url($p) . '#breadcrumb'], 'mainEntity' => ['@id' => abs_url($p) . '#list']]), crumbs_ld($crumbs), itemlist_ld($p, $h1, $games)]]);
}

function page_collection(array $c): void {
  global $GAMES, $SITE;
  $games = array_values(array_filter($GAMES, function ($g) use ($c) { return $g['collection_id'] === $c['id']; }));
  $p = col_path($c); $n = f($c, 'name');
  $open = TVSITE ? url('/') . '?sec=' . $c['id'] : url('/' . $c['index_file']);
  $play = '<div class="btns" style="margin-bottom:18px"><a class="btn pri" href="' . h($open) . '">▶ ' . h(T('Abrir ' . $n, 'Open ' . $n)) . '</a></div>';
  global $CATS; $tl = '';
  foreach ($CATS as $k) { $cn = count(uniq_games(array_filter($games, function ($g) use ($k) { return in_cat($g, $k['id']); }))); if ($cn && $cn < count($games)) $tl .= '<li><a class="tile" href="' . h(url(cat_path($k))) . '"><span class="e" aria-hidden="true">' . h($k['emoji']) . '</span><span><b>' . h(f($k, 'name')) . '</b><small>' . $cn . ' ' . h(T('juegos', 'games')) . '</small></span></a></li>'; }
  if ($tl) $play .= '<ul class="tiles" style="margin-bottom:8px">' . $tl . '</ul>';
  if ($c['id'] === 'edu') $play = edu_tiles() . '<h2>' . h(T('Todos los juegos educativos', 'All educational games')) . '</h2>';   // sin portada aparte: esta es su portada
  page_list($p, [col_path($c, 'es'), col_path($c, 'en')], $c['id'] === 'edu' ? T('🎓 Juegos educativos', '🎓 Educational games') : $n, f($c, 'desc'), $games, [[T('Inicio', 'Home'), home_path()], [$n, $p]],
    ($c['id'] === 'edu' ? T('Juegos educativos para niños: ' . count($games) . ' juegos gratis de mates, lengua, lógica e inglés', 'Educational games for kids: ' . count($games) . ' free maths, language, logic and English games')
      : T($n . ': ' . count($games) . ' juegos gratis para móvil y TV', $n . ': ' . count($games) . ' free games for phone and TV')) . ' · ' . $SITE, f($c, 'desc'), ['before' => $play]);
}
function home_path(): string { return T('/', '/en/'); }

function page_category(array $c): void {
  global $SITE;
  $node = cat_find($c['id']);
  if (!$node) { page_404(); exit; }
  $p = cat_path($c); $n = f($c, 'name'); $games = $node['g'];
  $top = $node['top'] ?? null;
  $low = mb_strtolower($n, 'UTF-8'); $own = preg_match('/^juegos\b|\bgames\b|^solitari|^educativ/u', $low);   // «Juegos de mesa…», «Solitarios» ya lo dicen
  $hd = $own ? $n : T('Juegos de ' . $low, $n . ' games');
  if ($top && $top['c']['id'] === 'educativos') $hd = T('Juegos educativos de ' . $low, 'Educational ' . $n . ' games');
  $crumbs = [[T('Inicio', 'Home'), home_path()]];
  if ($top) $crumbs[] = [$top['n'], $top['p']];
  $crumbs[] = [$n, $p];
  $before = '';
  if ($node['kids']) {   // categoría principal: sus subcategorías y una fila de cada una
    $before .= chips_html($node['kids'], '', $node);
    foreach ($node['kids'] as $k) {
      $before .= '<h2><a href="' . h(url($k['p'])) . '">' . h($k['e'] . ' ' . $k['n']) . '</a> <span class="cnt">' . count($k['g']) . '</span><a class="see" href="' . h(url($k['p'])) . '">' . h(T('Ver los ' . count($k['g']), 'See all ' . count($k['g']))) . ' →</a></h2>'
        . grid(array_slice($k['g'], 0, 8));
    }
    if ($c['id'] === 'educativos') $before .= '<h2>' . h(T('Por edad', 'By age')) . '</h2>' . edu_tiles('subj');
    $before .= '<h2>' . h(T('Todos', 'All')) . ' <span class="cnt">' . count($games) . '</span></h2>';
  } elseif ($top) {      // subcategoría: las demás de su categoría, para saltar de una a otra
    $before .= chips_html($top['kids'], $p, $top);
    if (count($games) > 6) $before .= '<h2>' . h(T('Todos', 'All')) . ' <span class="cnt">' . count($games) . '</span></h2>';
  }
  $title = ($own ? $n . T(' gratis online', ', free online') . ' (' . count($games) . ')' : T('Juegos de ' . $low . ' gratis online (' . count($games) . ')', 'Free online ' . $low . ' games (' . count($games) . ')')) . ' · ' . $SITE;
  page_list($p, [cat_path($c, 'es'), cat_path($c, 'en')], $c['emoji'] . ' ' . $hd, f($c, 'desc'), $games, $crumbs, $title, f($c, 'desc'), ['before' => $before, 'norank' => (bool)$node['kids']]);
}

function page_subject(array $c): void {
  global $GAMES, $SITE, $COLS;
  $games = array_values(array_filter($GAMES, function ($g) use ($c) { return $g['subject_id'] === $c['id']; }));
  $p = subj_path($c); $n = f($c, 'name'); $edu = f($COLS['edu'], 'name');
  page_list($p, [subj_path($c, 'es'), subj_path($c, 'en')], $c['emoji'] . ' ' . T('Juegos educativos de ' . mb_strtolower($n, 'UTF-8'), 'Educational ' . $n . ' games'), f($c, 'desc'), $games,
    [[T('Inicio', 'Home'), home_path()], [$edu, col_path($COLS['edu'])], [$n, $p]],
    T('Juegos de ' . mb_strtolower($n, 'UTF-8') . ' para niños gratis (' . count($games) . ')', 'Free ' . $n . ' games for kids (' . count($games) . ')') . ' · ' . $SITE, f($c, 'desc'),
    ['before' => '<h2 style="margin-top:.4em">' . h(T('Por edad', 'By age')) . '</h2>' . edu_tiles('subj') . '<h2>' . h(T('Juegos', 'Games')) . '</h2>']);
}

function page_age(array $c): void {
  global $GAMES, $SITE, $COLS;
  $games = array_values(array_filter($GAMES, function ($g) use ($c) { return in_array($c['id'], $g['ages'], true); }));
  usort($games, function ($a, $b) { return strcmp($a['subject_id'], $b['subject_id']) ?: $a['sort'] - $b['sort']; });
  $p = age_path($c); $n = f($c, 'name'); $edu = f($COLS['edu'], 'name');
  $lead = T('Juegos educativos gratis para niños ' . mb_strtolower($n, 'UTF-8') . ': mates, lengua, lógica e inglés con la dificultad pensada para su edad.', 'Free educational games for kids aged ' . $n . ': maths, language, logic and English with difficulty made for their age.');
  page_list($p, [age_path($c, 'es'), age_path($c, 'en')], $c['emoji'] . ' ' . T('Juegos educativos ' . mb_strtolower($n, 'UTF-8'), 'Educational games for ' . $n), $lead, $games,
    [[T('Inicio', 'Home'), home_path()], [$edu, col_path($COLS['edu'])], [$n, $p]],
    T('Juegos educativos ' . mb_strtolower($n, 'UTF-8') . ' (' . count($games) . ')', 'Educational games for ' . $n . ' (' . count($games) . ')') . ' · ' . $SITE, $lead,
    ['before' => '<h2 style="margin-top:.4em">' . h(T('Por asignatura', 'By subject')) . '</h2>' . edu_tiles('age') . '<h2>' . h(T('Juegos', 'Games')) . '</h2>']);
}

function page_control(array $c): void {
  global $GAMES, $SITE;
  $games = array_values(array_filter($GAMES, function ($g) use ($c) { return $g['control_id'] === $c['id']; }));
  $p = ctrl_path($c); $n = f($c, 'name');
  $lead = T('Juegos táctiles que se controlan con un solo gesto: ' . mb_strtolower($n, 'UTF-8') . '. Ideales para jugar con una mano en el móvil.', 'Touch games played with a single gesture: ' . mb_strtolower($n, 'UTF-8') . '. Perfect for playing one-handed on your phone.');
  page_list($p, [ctrl_path($c, 'es'), ctrl_path($c, 'en')], T('Juegos para ' . mb_strtolower($n, 'UTF-8'), mb_convert_case($n, MB_CASE_TITLE, 'UTF-8') . ' games'), $lead, $games,
    [[T('Inicio', 'Home'), home_path()], [T('Control: ', 'Control: ') . $n, $p]], T('Juegos de ' . mb_strtolower($n, 'UTF-8') . ' para móvil', mb_convert_case($n, MB_CASE_TITLE, 'UTF-8') . ' games for mobile') . ' · ' . $SITE, $lead);
}

function page_sites(): void {
  global $WEBS, $WEB, $SITE, $COLS;
  $p = sites_path();
  ob_start(); ?>
  <?= crumbs_html([[T('Inicio', 'Home'), home_path()], [sites_label(), $p]]) ?>
  <h1>🌐 <?= h(sites_label()) ?></h1>
  <p class="lead"><?= h(T('Cada colección tiene su propia web. Elige a cuál quieres ir.', 'Each collection has its own site. Pick where you want to go.')) ?></p>
  <ul class="tiles" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">
  <?php foreach ($WEBS as $w): $me = $w['id'] === $WEB['id']; $cl = trim((string)$w['collections']); ?>
    <li><a class="tile" href="<?= h(site_url($w)) ?>" style="background:<?= h($w['c_bg']) ?>;color:<?= h($w['c_text']) ?>;border:2px solid <?= h($me ? $w['c_accent'] : $w['c_bg']) ?>;align-items:flex-start">
      <span class="e" aria-hidden="true" style="display:grid;place-items:center;width:48px;height:48px;border-radius:14px;background:<?= h($w['c_accent']) ?>;flex:none"><?= h($w['emoji']) ?></span>
      <span><b><?= h(T($w['name_es'], $w['name_en'] ?: $w['name_es'])) ?><?= $me ? ' · ' . h(T('estás aquí', 'you are here')) : '' ?></b>
        <small style="color:<?= h($w['c_muted']) ?>"><?= h(T((string)$w['tag_es'], (string)($w['tag_en'] ?: $w['tag_es']))) ?></small>
        <small style="color:<?= h($w['c_accent']) ?>;margin-top:4px"><?= h(preg_replace('#^https?://|/$#', '', site_url($w))) ?><?= $w['tv'] ? ' · 📺 ' . h(T('para la tele', 'for TV')) : '' ?></small></span></a></li>
  <?php endforeach; ?>
  </ul>
  <?php $body = ob_get_clean();
  $title = sites_label() . ' · ' . $SITE;
  render(['path' => $p, 'title' => $title, 'desc' => T('Todas las webs de juegos: arcade, Arcade Pro, juegos de mesa, solitarios, educativos y para la tele.', 'All our game sites: arcade, Arcade Pro, board games, solitaire, educational and TV.'), 'alt' => [sites_path('es'), sites_path('en')], 'body' => $body,
    'ld' => [page_ld('CollectionPage', $p, $title, '')]]);
}

function page_tv(): void {
  global $GAMES, $SITE;
  $games = array_values(array_filter($GAMES, function ($g) { return (bool)$g['tv']; }));
  $p = list_path('tv');
  $lead = T('Juegos que se juegan con el mando de Android TV, Google TV o Fire TV (cruceta + OK). Abre la web en el navegador de la tele y juega solo o hasta con 4 jugadores por turnos.', 'Games you can play with an Android TV, Google TV or Fire TV remote (D-pad + OK). Open the site in your TV browser and play alone or with up to 4 players taking turns.');
  global $COLS; $mesa = $COLS['mesa'] ?? null;
  $btn = '<div class="btns" style="margin-bottom:18px"><a class="btn pri" href="' . h(url('/')) . '">📺 ' . h(T('Abrir la portada para TV', 'Open the TV home screen')) . '</a>'
    . ($mesa ? ' <a class="btn" href="' . h(url(col_path($mesa))) . '">♟️ ' . h(f($mesa, 'name')) . '</a>' : '') . '</div>';
  page_list($p, [list_path('tv', 'es'), list_path('tv', 'en')], T('Juegos para la tele con mando', 'TV games you play with the remote'), $lead, $games,
    [[T('Inicio', 'Home'), home_path()], ['TV', $p]], T(count($games) . ' juegos para Android TV y Fire TV gratis', count($games) . ' free games for Android TV and Fire TV') . ' · ' . $SITE, $lead, ['before' => $btn]);
}

function page_all(): void {
  global $GAMES, $SITE, $L, $SUBJS;
  $games = array_values($GAMES);
  usort($games, function ($a, $b) { return strcoll(f($a, 'title'), f($b, 'title')); });
  $p = list_path('games');
  ob_start(); ?>
  <?= crumbs_html([[T('Inicio', 'Home'), home_path()], [T('Todos los juegos', 'All games'), $p]]) ?>
  <h1><?= h(T('Todos los juegos de la A a la Z', 'All games from A to Z')) ?></h1>
  <p class="lead"><?= h(T('La lista completa de los ' . count($games) . ' juegos, con el clásico en el que se inspira cada uno (o la asignatura y la edad, en los educativos).', 'The full list of all ' . count($games) . ' games, with the classic each one is inspired by (or the subject and age, for educational ones).')) ?></p>
  <ul class="az">
  <?php foreach ($games as $g): ?><li><a href="<?= h(url(game_path($g))) ?>"><?= h($g['emoji'] . ' ' . f($g, 'title')) ?></a> <small style="color:var(--mu)">— <?= h(is_edu($g) ? '🎓 ' . f($SUBJS[$g['subject_id']], 'name') . ', ' . ages_label($g) : cut($g['origin'], 40)) ?></small></li><?php endforeach; ?>
  </ul>
  <?php $body = ob_get_clean();
  $title = T('Todos los juegos (' . count($games) . ') de la A a la Z', 'All ' . count($games) . ' games from A to Z') . ' · ' . $SITE;
  $desc = T('Índice alfabético de los ' . count($games) . ' juegos gratis de Arcade Perdido, Arcade Pro y los juegos educativos.', 'Alphabetical index of all ' . count($games) . ' free Arcade Perdido, Arcade Pro and educational games.');
  $crumbs = [[T('Inicio', 'Home'), home_path()], [T('Todos los juegos', 'All games'), $p]];
  render(['path' => $p, 'title' => $title, 'desc' => $desc, 'alt' => [list_path('games', 'es'), list_path('games', 'en')], 'body' => $body, 'back' => true,
    'ld' => [page_ld('CollectionPage', $p, $title, $desc, ['breadcrumb' => ['@id' => abs_url($p) . '#breadcrumb'], 'mainEntity' => ['@id' => abs_url($p) . '#list']]), crumbs_ld($crumbs), itemlist_ld($p, T('Todos los juegos', 'All games'), $games)]]);
}

function page_search(): void {
  global $GAMES, $SITE, $SUBJS;
  $q = trim((string)($_GET['q'] ?? ''));
  $q = mb_substr($q, 0, 60);
  $norm = function (string $s): string { $s = mb_strtolower($s, 'UTF-8'); return strtr($s, ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u', 'ñ' => 'n']); };
  $res = [];
  if ($q !== '') {
    $nq = $norm($q);
    foreach ($GAMES as $g) {
      $hay = $norm(implode(' ', [$g['title_es'], $g['title_en'], $g['tag_es'], $g['tag_en'], $g['desc_es'], $g['desc_en'], $g['origin'],
        is_edu($g) ? 'educativo educational ' . $g['app'] . ' ' . $SUBJS[$g['subject_id']]['name_es'] . ' ' . $SUBJS[$g['subject_id']]['name_en'] : '']));
      if (strpos($hay, $nq) !== false) $res[] = $g;
    }
  }
  $p = list_path('search');
  ob_start(); ?>
  <h1><?= h($q === '' ? T('Buscar juegos', 'Search games') : T('Resultados para «' . $q . '»', 'Results for “' . $q . '”')) ?></h1>
  <p class="lead"><?= h($q === '' ? T('Escribe el nombre de un juego, una mecánica o un clásico (por ejemplo: Tetris, Zuma, 2048).', 'Type a game name, a mechanic or a classic (for example: Tetris, Zuma, 2048).') : count($res) . ' ' . T('juegos encontrados', 'games found')) ?></p>
  <?= $res ? grid($res) : ($q !== '' ? '<p>' . h(T('No hay resultados. Prueba con otra palabra o mira todas las ', 'No results. Try another word or browse all ')) . '<a href="' . h(url(list_path('games'))) . '">' . h(T('categorías y juegos', 'categories and games')) . '</a>.</p>' : '') ?>
  <?php $body = ob_get_clean();
  render(['path' => $p, 'title' => T('Buscar', 'Search') . ($q !== '' ? ': ' . $q : '') . ' · ' . $SITE, 'desc' => T('Busca entre todos los juegos de Arcade Perdido.', 'Search all Arcade Perdido games.'), 'noindex' => true, 'q' => $q, 'back' => true,
    'alt' => [list_path('search', 'es'), list_path('search', 'en')], 'body' => $body, 'ld' => [page_ld('SearchResultsPage', $p, T('Buscar', 'Search'), '')]]);
}

function page_game_edu(array $g): void {
  global $COLS, $SUBJS, $AGES, $GAMES, $SITE;
  $s = $SUBJS[$g['subject_id']]; $col = $COLS['edu'];
  $p = game_path($g); $t = f($g, 'title');
  $crumbs = [[T('Inicio', 'Home'), home_path()], [f($col, 'name'), col_path($col)], [f($s, 'name'), subj_path($s)], [$t, $p]];
  $related = array_values(array_filter($GAMES, function ($x) use ($g) { return is_edu($x) && $x['subject_id'] === $g['subject_id'] && $x['id'] !== $g['id'] && array_intersect($x['ages'], $g['ages']); }));
  $related = array_slice($related, 0, 6);
  $bands = array_map(function ($a) use ($AGES) { return '<a href="' . h(url(age_path($AGES[$a]))) . '">' . h(f($AGES[$a], 'name')) . '</a>'; }, $g['ages']);
  $faq = [
    [T('¿Para qué edad es ' . $t . '?', 'What age is ' . $t . ' for?'), T('Está pensado para niños de ' . $g['age_min'] . ' a ' . $g['age_max'] . ' años', 'It is designed for kids aged ' . $g['age_min'] . ' to ' . $g['age_max']) . ($g['levels'] === 'infinite' ? T(': la dificultad sube poco a poco con cada nivel y se adapta a la edad del perfil.', ': difficulty rises little by little with each level and adapts to the profile age.') : '.')],
    [T('¿Qué se aprende con ' . $t . '?', 'What do kids learn with ' . $t . '?'), f($s, 'name') . ': ' . f($g, 'desc')],
    [T('¿Es gratis?', 'Is it free?'), T('Sí. Es gratis, sin compras, y no hace falta registrarse: se juega en el navegador del móvil, la tablet o el ordenador.', 'Yes. It is free, with no purchases and no sign-up: play in the browser on a phone, tablet or computer.')],
    [T('¿En qué idiomas está?', 'Which languages is it in?'), langs_label($g) . '.'],
  ];
  ob_start(); ?>
  <?= crumbs_html($crumbs) ?>
  <article>
  <div class="hero">
    <a class="shot" href="<?= h(url(play_path($g))) ?>" aria-label="<?= h(T('Jugar a ', 'Play ') . $t) ?>"><?= cover($g, false, T('Captura de ', 'Screenshot of ') . $t) ?><span class="go"><span aria-hidden="true">▶</span></span></a>
    <div>
      <div class="ttl"><div class="big" aria-hidden="true" style="background:linear-gradient(135deg,<?= h($g['bg1']) ?>,<?= h($g['bg2']) ?>)"><?= h($g['emoji']) ?></div><h1><?= h($t) ?></h1></div>
      <p class="lead" style="margin-top:12px"><?= h(f($g, 'desc')) ?></p>
      <div class="facts-mini"><span><?= h($s['emoji'] . ' ' . f($s, 'name')) ?></span><span><?= h(ages_label($g)) ?></span><span><?= h(T('Gratis · sin descargas', 'Free · no download')) ?></span></div>
      <div class="btns"><a class="btn pri" href="<?= h(url(play_path($g))) ?>">▶ <?= h(T('Jugar gratis', 'Play for free')) ?></a></div>
    </div>
  </div>
  <section class="box" style="margin-top:22px">
    <h2 style="margin-top:0"><?= h(T('Ficha del juego', 'Game details')) ?></h2>
    <dl class="facts">
      <dt><?= h(T('Asignatura', 'Subject')) ?></dt><dd><a href="<?= h(url(subj_path($s))) ?>"><?= h($s['emoji'] . ' ' . f($s, 'name')) ?></a></dd>
      <dt><?= h(T('Edad', 'Age')) ?></dt><dd><?= h(ages_label($g)) ?> · <?= implode(' · ', $bands) ?></dd>
      <dt><?= h(T('Forma parte de', 'Part of')) ?></dt><dd><?= h($g['app']) ?></dd>
      <dt><?= h(T('Niveles', 'Levels')) ?></dt><dd><?= h($g['levels'] === 'infinite' ? T('Infinitos, la dificultad sube poco a poco', 'Endless, difficulty rises gradually') : T('Por niveles', 'Level-based')) ?></dd>
      <dt><?= h(T('Idiomas', 'Languages')) ?></dt><dd><?= h(langs_label($g)) ?></dd>
      <dt><?= h(T('Plataformas', 'Platforms')) ?></dt><dd><?= h(T('Navegador (móvil, tablet, PC)', 'Browser (phone, tablet, PC)')) ?></dd>
      <dt><?= h(T('Precio', 'Price')) ?></dt><dd><?= h(T('Gratis', 'Free')) ?></dd>
      <?= played_rows($g) ?>
    </dl>
  </section>
  </article>
  <h2><?= h(T('Preguntas frecuentes', 'FAQ')) ?></h2>
  <?php foreach ($faq as $qa): ?><details class="faq"><summary><?= h($qa[0]) ?></summary><p><?= h($qa[1]) ?></p></details><?php endforeach; ?>
  <?php if ($related): ?><h2><?= h(T('Más juegos de ', 'More ') . mb_strtolower(f($s, 'name'), 'UTF-8') . T('', ' games')) ?></h2><?= grid($related) ?><?php endif; ?>
  <?php $body = ob_get_clean();
  $title = T($t . ': juego educativo de ' . mb_strtolower(f($s, 'name'), 'UTF-8') . ' (' . ages_label($g) . ')', $t . ': educational ' . f($s, 'name') . ' game (' . ages_label($g) . ')') . ' · ' . $SITE;
  $desc = f($g, 'desc') . ' ' . T('Juego educativo gratis para niños de ' . $g['age_min'] . ' a ' . $g['age_max'] . ' años.', 'Free educational game for kids aged ' . $g['age_min'] . ' to ' . $g['age_max'] . '.');
  render(['path' => $p, 'title' => $title, 'ogtitle' => $t . ' · ' . $SITE, 'desc' => $desc, 'alt' => [game_path($g, 'es'), game_path($g, 'en')], 'body' => $body, 'theme' => $g['color'], 'image' => shot_url($g, false) ? '/pwa/capturas/' . $g['id'] . '.webp' : null,
    'icon' => icon_url($g), 'ld' => [page_ld('ItemPage', $p, $title, $desc, ['breadcrumb' => ['@id' => abs_url($p) . '#breadcrumb'], 'mainEntity' => ['@id' => abs_url($p) . '#game'], 'primaryImageOfPage' => shot_url($g, false) ? abs_url('/pwa/capturas/' . $g['id'] . '.webp') : abs_url('/icono/' . $g['id'] . '.svg')]),
      crumbs_ld($crumbs), edu_ld($g), faq_ld($faq, $p)]]);
}

function page_game(array $g): void {
  global $COLS, $CATS, $CTRLS, $GAMES, $SITE, $L;
  if (is_edu($g)) { page_game_edu($g); return; }
  $c = $CATS[$g['main']]; $col = $COLS[$g['collection_id']] ?? reset($COLS); $ct = $CTRLS[$g['control_id']] ?? ['name_es' => '', 'name_en' => '', 'slug_es' => '', 'slug_en' => ''];
  $p = game_path($g); $t = f($g, 'title');
  $crumbs = [[T('Inicio', 'Home'), home_path()]];
  if ($c['parent'] !== '' && isset($CATS[$c['parent']])) $crumbs[] = [f($CATS[$c['parent']], 'name'), cat_path($CATS[$c['parent']])];
  $crumbs[] = [f($c, 'name'), cat_path($c)]; $crumbs[] = [$t, $p];
  $related = uniq_games(array_filter($GAMES, function ($x) use ($g) { return in_cat($x, $g['main']) && $x['id'] !== $g['id'] && !is_edu($x) && (edu_ref($g) ?? '') !== $x['id']; }));
  usort($related, function ($a, $b) use ($g) { return ($a['collection_id'] === $g['collection_id'] ? 0 : 1) - ($b['collection_id'] === $g['collection_id'] ? 0 : 1) ?: $a['sort'] - $b['sort']; });
  $related = array_slice($related, 0, 6);
  $ids = array_keys(array_filter($GAMES, function ($x) { return !is_edu($x); })); $i = array_search($g['id'], $ids, true);
  $prev = $i > 0 ? $GAMES[$ids[$i - 1]] : null; $next = $i < count($ids) - 1 ? $GAMES[$ids[$i + 1]] : null;
  $based = based_text($g);
  $lives = (int)$g['lives'] === 0 ? T('Sin vidas: puedes reintentar siempre', 'No lives: retry as often as you like') : $g['lives'];
  $faq = [
    [T('¿Cómo se juega a ' . $t . '?', 'How do you play ' . $t . '?'), plain(f($g, 'help'))],
    [T('¿' . $t . ' es gratis?', 'Is ' . $t . ' free?'), T('Sí. Es gratis, no tiene compras y no hace falta registrarse ni descargar nada: se juega en el navegador.', 'Yes. It is free, with no purchases, and you do not need to sign up or download anything: it runs in your browser.')],
    [T('¿Se puede jugar sin conexión?', 'Can I play offline?'), T('Necesita conexión para cargarse; una vez abierto, la partida sigue aunque se corte internet.', 'It needs a connection to load; once open, the game keeps running even if the connection drops.')],
    [T('¿Se puede jugar en la tele con el mando?', 'Can I play it on a TV with the remote?'), $g['tv'] ? T('Sí, en Android TV, Google TV o Fire TV. ', 'Yes, on Android TV, Google TV or Fire TV. ') . plain(f($g, 'tvhelp')) . T(' Pueden jugar hasta 4 personas por turnos.', ' Up to 4 people can play taking turns.') : T('No: este juego necesita pantalla táctil.', 'No: this game needs a touch screen.')],
  ];
  if ($based) $faq[] = [T('¿En qué juego se inspira ' . $t . '?', 'What game is ' . $t . ' inspired by?'), T('Recrea la mecánica de ', 'It recreates the mechanics of ') . $based . T(', con gráficos de emojis, hasta 120 niveles con modos fácil, normal y difícil y controles táctiles.', ', with emoji graphics, up to 120 levels with easy, normal and hard modes and touch controls.') . (f($g['based'][0], 'desc') !== '' ? ' ' . $g['based'][0]['name'] . ': ' . f($g['based'][0], 'desc') : '')];
  ob_start(); ?>
  <?= crumbs_html($crumbs) ?>
  <article>
  <div class="hero">
    <a class="shot" href="<?= h(url(play_path($g))) ?>" aria-label="<?= h(T('Jugar a ', 'Play ') . $t) ?>"><?= cover($g, false, T('Captura de ', 'Screenshot of ') . $t) ?><span class="go"><span aria-hidden="true">▶</span></span></a>
    <div>
      <div class="ttl"><div class="big" aria-hidden="true" style="background:linear-gradient(135deg,<?= h($g['bg1'] ?: $g['color']) ?>,<?= h($g['bg2'] ?: '#111') ?>)"><?= h($g['emoji']) ?></div><h1><?= h($t) ?></h1></div>
      <p class="tagl"><?= h(f($g, 'tag')) ?></p>
      <p class="lead"><?= h(f($g, 'desc')) ?></p>
      <div class="facts-mini"><span><?= h($c['emoji'] . ' ' . f($c, 'name')) ?></span><span>👆 <?= h(f($ct, 'name')) ?></span><?php if ($g['tv']): ?><span>📺 TV</span><?php endif; ?><span><?= h(T('Gratis · sin descargas', 'Free · no download')) ?></span></div>
      <div class="btns">
        <a class="btn pri" href="<?= h(url(play_path($g))) ?>">▶ <?= h(T('Jugar gratis', 'Play for free')) ?></a>
        
      </div>
    </div>
  </div>
  <div class="two" style="margin-top:22px">
    <section class="box how">
      <h2 style="margin-top:0"><?= h(T('Cómo se juega', 'How to play')) ?></h2>
      <p><?= safe_help(f($g, 'help')) ?></p>
      <?php if ($g['tv'] && f($g, 'tvhelp')): ?><h3><?= h(T('Con el mando de la tele', 'With the TV remote')) ?></h3><p>🎮 <?= h(plain(f($g, 'tvhelp'))) ?></p><?php endif; ?>
    </section>
    <section class="box">
      <h2 style="margin-top:0"><?= h(T('Ficha del juego', 'Game details')) ?></h2>
      <dl class="facts">
        <dt><?= h(T('Colección', 'Collection')) ?></dt><dd><a href="<?= h(url(col_path($col))) ?>"><?= h(f($col, 'name')) ?></a></dd>
        <dt><?= h(count($g['cats']) > 1 ? T('Categorías', 'Categories') : T('Categoría', 'Category')) ?></dt><dd><?= implode(' · ', array_map(function ($k) use ($CATS) { return '<a href="' . h(url(cat_path($CATS[$k]))) . '">' . h($CATS[$k]['emoji'] . ' ' . f($CATS[$k], 'name')) . '</a>'; }, array_values(array_filter($g['cats'], function ($k) use ($CATS, $g) { if (!isset($CATS[$k])) return false; foreach ($g['cats'] as $o) if (($CATS[$o]['parent'] ?? '') === $k) return false; return true; })))) ?></dd>
        <dt><?= h(T('Control', 'Controls')) ?></dt><dd><a href="<?= h(url(ctrl_path($ct))) ?>"><?= h(f($ct, 'name')) ?></a></dd>
        <dt><?= h(T('Niveles', 'Levels')) ?></dt><dd><?= h(levels_label($g)) ?></dd>
        <dt><?= h(T('Vidas', 'Lives')) ?></dt><dd><?= h((string)$lives) ?></dd>
        <dt><?= h(T('Mando de TV', 'TV remote')) ?></dt><dd><?= h(tv_label($g['tv'])) ?></dd>
        <dt><?= h(T('Jugadores', 'Players')) ?></dt><dd><?= h($g['tv'] ? T('1 (táctil) · 1–4 por turnos (TV)', '1 (touch) · 1–4 taking turns (TV)') : '1') ?></dd>
        <dt><?= h(T('Idiomas', 'Languages')) ?></dt><dd><?= h(T('Español, inglés', 'Spanish, English')) ?></dd>
        <dt><?= h(T('Plataformas', 'Platforms')) ?></dt><dd><?= h(T('Navegador (móvil, tablet, PC)', 'Browser (phone, tablet, PC)') . ($g['tv'] ? ', Android TV, Fire TV' : '')) ?></dd>
        <dt><?= h(T('Precio', 'Price')) ?></dt><dd><?= h(T('Gratis', 'Free')) ?></dd>
        <?= played_rows($g) ?>
        <?php if ($based): ?><dt><?= h(T('Inspirado en', 'Inspired by')) ?></dt><dd><?= h($based) ?></dd><?php endif; ?>
      </dl>
    </section>
  </div>
  <?php $orig = array_values(array_filter($g['based'], function ($b) { return f($b, 'desc') !== ''; })); if ($orig): ?>
  <section class="box orig" style="margin-top:22px">
    <h2 style="margin-top:0"><?= h(count($orig) > 1 ? T('Los juegos originales', 'The original games') : T('El juego original', 'The original game')) ?></h2>
    <?php foreach ($orig as $b): ?><h3 style="margin:.6em 0 .2em"><?= h($b['name']) ?><?php if ($b['publisher'] || $b['year']): ?> <small style="opacity:.7;font-weight:400">(<?= h(trim(($b['publisher'] ?? '') . ($b['publisher'] && $b['year'] ? ', ' : '') . ($b['year'] ?? ''))) ?>)</small><?php endif; ?></h3><p style="margin:0 0 .4em"><?= h(f($b, 'desc')) ?></p><?php endforeach; ?>
  </section>
  <?php endif; ?>
  </article>
  <h2><?= h(T('Preguntas frecuentes', 'FAQ')) ?></h2>
  <?php foreach ($faq as $qa): ?><details class="faq"><summary><?= h($qa[0]) ?></summary><p><?= h($qa[1]) ?></p></details><?php endforeach; ?>
  <?php if ($related): ?><h2><?= h(T('Más juegos de ', 'More ') . mb_strtolower(f($c, 'name'), 'UTF-8') . T('', ' games')) ?></h2><?= grid($related) ?><?php endif; ?>
  <nav class="pager" aria-label="<?= h(T('Otros juegos', 'Other games')) ?>">
    <?php if ($prev): ?><a class="btn" rel="prev" href="<?= h(url(game_path($prev))) ?>">← <?= h($prev['emoji'] . ' ' . f($prev, 'title')) ?></a><?php else: ?><span></span><?php endif; ?>
    <?php if ($next): ?><a class="btn" rel="next" href="<?= h(url(game_path($next))) ?>"><?= h($next['emoji'] . ' ' . f($next, 'title')) ?> →</a><?php endif; ?>
  </nav>
  <?php $body = ob_get_clean();
  $title = T($t . ': juego gratis online', $t . ': free online game') . ' (' . ($based ? cut($g['based'][0]['name'], 30) . ', ' : '') . T('móvil y TV', 'phone & TV') . ') · ' . $SITE;
  $desc = f($g, 'desc') . ' ' . T('Gratis y funciona sin conexión.', 'Free and works offline.') . ($based ? ' ' . T('Inspirado en ', 'Inspired by ') . $g['based'][0]['name'] . '.' : '');
  render(['path' => $p, 'title' => $title, 'ogtitle' => $t . ' · ' . $SITE, 'desc' => $desc, 'alt' => [game_path($g, 'es'), game_path($g, 'en')], 'body' => $body, 'theme' => $g['theme_color'] ?: $g['color'], 'image' => shot_url($g, false) ? '/pwa/capturas/' . $g['id'] . '.webp' : null,
    'icon' => icon_url($g), 'ogtype' => 'website',
    'ld' => [page_ld('ItemPage', $p, $title, $desc, ['breadcrumb' => ['@id' => abs_url($p) . '#breadcrumb'], 'mainEntity' => ['@id' => abs_url($p) . '#game'], 'primaryImageOfPage' => shot_url($g, false) ? abs_url('/pwa/capturas/' . $g['id'] . '.webp') : abs_url('/icono/' . $g['id'] . '.svg')]),
      crumbs_ld($crumbs), game_ld($g), faq_ld($faq, $p)]]);
}

/* modo de pantalla que impone la web: la de la tele siempre en modo TV y las demás nunca */
function force_mode(string $html): string {
  $js = '<script>ARCADE_CONFIG.modo=' . json_encode(TVSITE ? 'modotv' : 'modonormal') . ';</script>';
  return preg_replace('#<script src="config\.js(\?v=[0-9a-z]*)?"></script>#', '$0' . $js, $html, 1);
}
/* portadas de la PWA (pwa/index, indexpro, indexmesa, indexsolitarios, indextv): solo las de la web, con sus juegos */
function serve_index(string $k): void {
  global $COLS, $GAMES, $WEB, $SITE;
  $col = ['' => 'main', 'pro' => 'pro', 'mesa' => 'mesa', 'solitarios' => 'soli'][$k] ?? null;
  if ($k === 'tv' ? !TVSITE : (TVSITE || !isset($COLS[$col]))) { page_404(); exit; }
  $html = (string)@file_get_contents(__DIR__ . '/pwa/index' . $k . '.html');
  if ($html === '') { page_404(); exit; }
  $html = force_mode(fresh_assets($html, __DIR__ . '/pwa'));
  $allow = '<script>(function(A){var f=function(l){if(!l)return;for(var i=l.length-1;i>=0;i--)if(A.indexOf(typeof l[i]==="string"?l[i]:l[i].id)<0)l.splice(i,1)};'
    . 'f(window.GAMES);f(window.GAMES_PRO);f(window.GAMES_MESA);f(window.GAMES_SOLI)})(' . json_encode(array_keys($GAMES)) . ');</script>';
  $html = preg_replace('#<script src="games\.js(\?v=[0-9a-z]*)?"></script>#', '$0' . $allow, $html, 1);
  $head = '<base href="' . h(url('/pwa/')) . '">' . ($WEB['cols'] !== null ? '<style>a.chip.link{display:none!important}</style>' : '');
  $html = preg_replace('/<head>/i', '<head>' . "\n" . $head, $html, 1);
  $html = preg_replace('/<title>.*?<\/title>/s', '<title>' . h($SITE) . '</title>', $html, 1);
  $lnk = '<a href="' . h(url(sites_path(guess_lang()))) . '" style="position:fixed;right:12px;bottom:12px;z-index:50;background:rgba(0,0,0,.55);color:#fff;font:700 14px system-ui,sans-serif;text-decoration:none;padding:8px 14px;border-radius:999px;backdrop-filter:blur(6px)">🌐 ' . h(guess_lang() === 'en' ? 'See all our sites' : 'Ver todos los subsites') . '</a>';
  $html = preg_replace('#</body>#i', $lnk . '</body>', $html, 1);
  header('Content-Type: text/html; charset=utf-8'); header('Cache-Control: no-cache');
  echo $html; exit;
}
function out_manifest(): void {
  global $SITE, $WEB;
  header('Content-Type: application/manifest+json; charset=utf-8');
  echo json_encode(['name' => $SITE, 'short_name' => $SITE, 'start_url' => url('/'), 'scope' => url('/'), 'display' => 'standalone', 'background_color' => $WEB['c_bg'] ?? '#f6f4fb', 'theme_color' => $WEB['c_bg'] ?? '#ffce3a',
    'icons' => [['src' => url('/pwa/icons/icon-192.png'), 'sizes' => '192x192', 'type' => 'image/png'], ['src' => url('/pwa/icons/icon-512.png'), 'sizes' => '512x512', 'type' => 'image/png']]], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
  exit;
}

/* el juego en /{id}: el HTML de pwa/ con <base href="/pwa/"> y window.ARCADE_SITE (portada, idioma, API de tiempo) */
function serve_game(array $g, ?string $force): void {
  global $SITE;
  $html = @file_get_contents(__DIR__ . '/pwa/' . $g['file']);
  if ($html === false) { page_404(); return; }
  $p = '/' . $g['id'] . ($force ? '/' . $force : '');
  $lang = $force ?: 'es';
  $site = ['id' => $g['id'], 'lang' => $force, 'play' => url('/' . $g['id']), 'api' => url('/api/play'), 'fav' => url('/api/fav'),
    'home' => ['es' => url('/'), 'en' => url(TVSITE ? '/' : '/en/')], 'tv' => ['es' => url('/'), 'en' => url(TVSITE ? '/' : '/en/')]];
  $title = ($lang === 'en' ? $g['title_en'] : $g['title_es']) . ' · ' . $SITE;
  $desc = cut(($lang === 'en' ? $g['desc_en'] : $g['desc_es']), 160);
  $head = '<base href="' . h(url('/pwa/')) . '">'
    . '<link rel="canonical" href="' . h(abs_url($p)) . '">'
    . '<link rel="alternate" hreflang="es" href="' . h(abs_url('/' . $g['id'] . '/es')) . '">'
    . '<link rel="alternate" hreflang="en" href="' . h(abs_url('/' . $g['id'] . '/en')) . '">'
    . '<link rel="alternate" hreflang="x-default" href="' . h(abs_url('/' . $g['id'])) . '">'
    . '<meta name="description" content="' . h($desc) . '">'
    . '<meta property="og:title" content="' . h($title) . '"><meta property="og:description" content="' . h($desc) . '">'
    . '<meta property="og:url" content="' . h(abs_url($p)) . '"><meta property="og:image" content="' . h(abs_url('/pwa/icons/icon-512.png')) . '">'
    . '<script>window.ARCADE_SITE=' . json_encode($site, JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) . ';</script>';
  $html = force_mode(fresh_assets($html, __DIR__ . '/pwa'));
  $html = preg_replace('/<head>/i', '<head>' . "\n" . $head, $html, 1);
  $html = preg_replace('/<title>.*?<\/title>/s', '<title>' . h($title) . '</title>', $html, 1);
  if ($force) $html = preg_replace('/<html lang="[a-z]+"/i', '<html lang="' . $force . '"', $html, 1);
  header('Content-Type: text/html; charset=utf-8');
  header('Cache-Control: no-cache');
  if (($_GET['playable'] ?? '') === '1') header('Content-Security-Policy: frame-ancestors *');   // bannergames: se puede meter en un iframe en cualquier web
  echo $html;
  exit;
}

/* juego de una petición de la API: id propio o 'brain:<minijuego>' de Emoji Brain Academy */
function api_game(string $gid): ?array {
  global $ALL_GAMES; $GAMES = $ALL_GAMES;
  if (strncmp($gid, 'brain:', 6) === 0) {
    $b = substr($gid, 6);
    if (preg_match('/^[a-z0-9]+$/', $b)) foreach ($GAMES as $x) if (is_edu($x) && strpos((string)$x['url'], 'juego=' . $b . '&') !== false) return $x;
    return null;
  }
  return $GAMES[$gid] ?? null;
}
function api_fav(): void {
  header('Content-Type: application/json; charset=utf-8');
  header('Cache-Control: no-store');
  $fail = function (int $c) { http_response_code($c); echo '{"ok":false}'; exit; };
  if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') $fail(405);
  $d = json_decode((string)file_get_contents('php://input', false, null, 0, 1000), true);
  if (!is_array($d)) $d = $_POST;
  $u = (string)($d['u'] ?? ''); $g = api_game((string)($d['g'] ?? ''));
  if (!preg_match('/^[a-f0-9]{24}$/', $u)) $fail(400);
  if (!$g) $fail(404);
  $db = stats_db(true);
  if (!$db) $fail(503);
  try {
    if (!empty($d['on'])) $db->prepare('INSERT OR IGNORE INTO fav (uid, game_id, at) VALUES (?, ?, ?)')->execute([$u, $g['id'], gmdate('Y-m-d H:i:s')]);
    else $db->prepare('DELETE FROM fav WHERE uid = ? AND game_id = ?')->execute([$u, $g['id']]);
  } catch (Throwable $e) { $fail(503); }
  echo '{"ok":true}';
  exit;
}

function api_play(): void {
  global $GAMES;
  header('Content-Type: application/json; charset=utf-8');
  header('Cache-Control: no-store');
  $fail = function (int $c) { http_response_code($c); echo '{"ok":false}'; exit; };
  if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') $fail(405);
  $d = json_decode((string)file_get_contents('php://input', false, null, 0, 2000), true);
  if (!is_array($d)) $d = $_POST;
  $gid = (string)($d['g'] ?? ''); $s = (int)($d['s'] ?? 0); $p = (int)($d['p'] ?? 0); $u = (string)($d['u'] ?? '');
  if (!preg_match('/^[a-f0-9]{24}$/', $u) || $s < 0 || $s > 900 || $p < 0 || $p > 50 || ($s === 0 && $p === 0)) $fail(400);
  $g = api_game($gid);
  if (!$g) $fail(404);
  $db = stats_db(true);
  if (!$db) $fail(503);
  try {
    $now = gmdate('Y-m-d H:i:s');
    $db->prepare('INSERT INTO play (uid, game_id, seconds, plays, first_at, last_at) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(uid, game_id) DO UPDATE SET seconds = seconds + excluded.seconds, plays = plays + excluded.plays, last_at = excluded.last_at')
      ->execute([$u, $g['id'], $s, $p, $now, $now]);
  } catch (Throwable $e) { $fail(503); }
  echo '{"ok":true}';
  exit;
}

function page_404(): void {
  global $SITE;
  if (!PORTADA) {   // sin portada: 404 sencillo, sin enlaces a páginas que no existen
    http_response_code(404); header('Content-Type: text/plain; charset=utf-8'); header('Cache-Control: no-cache');
    echo "404 Not Found\n"; exit;
  }
  ob_start(); ?>
  <h1>👾 <?= h(T('Página no encontrada', 'Page not found')) ?></h1>
  <p class="lead"><?= h(T('Este nivel no existe. Vuelve a la portada o busca un juego.', 'This level does not exist. Go back home or search for a game.')) ?></p>
  <div class="btns"><a class="btn pri" href="<?= h(home_url()) ?>">🏠 <?= h(T('Portada', 'Home')) ?></a><a class="btn" href="<?= h(url(list_path('games'))) ?>"><?= h(T('Todos los juegos', 'All games')) ?></a></div>
  <?php $body = ob_get_clean();
  render(['status' => 404, 'path' => home_path(), 'title' => T('No encontrado', 'Not found') . ' · ' . $SITE, 'desc' => T('Página no encontrada.', 'Page not found.'), 'noindex' => true, 'body' => $body]);
}

function out_svg(array $g): void {
  header('Content-Type: image/svg+xml; charset=utf-8');
  header('Cache-Control: public, max-age=604800');
  $a = h($g['bg1'] ?: $g['color']); $b = h($g['bg2'] ?: '#111111');
  echo '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' . $a . '"/><stop offset="1" stop-color="' . $b . '"/></linearGradient></defs>'
    . '<rect width="512" height="512" rx="112" fill="url(#g)"/><text x="256" y="300" font-size="300" text-anchor="middle" dominant-baseline="middle" font-family="Apple Color Emoji,Segoe UI Emoji,Noto Color Emoji,sans-serif">' . h($g['emoji']) . '</text>'
    . '<title>' . h($g['title_es']) . '</title></svg>';
  exit;
}

function out_sitemap(): void {
  global $GAMES, $CATS, $COLS, $CTRLS, $LASTMOD, $SUBJS, $AGES;
  header('Content-Type: application/xml; charset=utf-8');
  $pairs = [['/', '/en/', '1.0'], [list_path('games', 'es'), list_path('games', 'en'), '0.7']];
  if (TVSITE) $pairs[] = [list_path('tv', 'es'), list_path('tv', 'en'), '0.7'];
  foreach ($COLS as $c) $pairs[] = [col_path($c, 'es'), col_path($c, 'en'), '0.9'];
  foreach ($CATS as $c) $pairs[] = [cat_path($c, 'es'), cat_path($c, 'en'), '0.8'];
  foreach ($CTRLS as $c) $pairs[] = [ctrl_path($c, 'es'), ctrl_path($c, 'en'), '0.5'];
  foreach ($SUBJS as $c) $pairs[] = [subj_path($c, 'es'), subj_path($c, 'en'), '0.8'];
  foreach ($AGES as $c) $pairs[] = [age_path($c, 'es'), age_path($c, 'en'), '0.7'];
  foreach ($GAMES as $g) $pairs[] = [game_path($g, 'es'), game_path($g, 'en'), '0.8'];
  foreach ($GAMES as $g) if (!is_edu($g)) $pairs[] = ['/' . $g['id'] . '/es', '/' . $g['id'] . '/en', '0.7'];
  if (!PORTADA) {   // sin portada ni listados: solo los juegos
    $pairs = [];
    foreach ($GAMES as $g) $pairs[] = ['/' . $g['id'] . '/es', '/' . $g['id'] . '/en', '0.8'];
  }
  echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">' . "\n";
  foreach ($pairs as [$es, $en, $pr]) foreach ([$es, $en] as $u) {
    echo '<url><loc>' . h(abs_url($u)) . '</loc><lastmod>' . h($LASTMOD) . '</lastmod><priority>' . $pr . '</priority>'
      . '<xhtml:link rel="alternate" hreflang="es" href="' . h(abs_url($es)) . '"/><xhtml:link rel="alternate" hreflang="en" href="' . h(abs_url($en)) . '"/><xhtml:link rel="alternate" hreflang="x-default" href="' . h(abs_url($es)) . '"/></url>' . "\n";
  }
  echo '</urlset>';
  exit;
}

function out_robots(): void {
  header('Content-Type: text/plain; charset=utf-8');
  echo "User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /buscar\nDisallow: /en/search\nDisallow: /data/\nDisallow: /herramientas/\n\nSitemap: " . abs_url('/sitemap.xml') . "\n";
  exit;
}

/* ---------- router ---------- */
$r = $L === 'en' ? substr($path, 3) : $path;   // ruta sin el prefijo /en
if ($r === '') $r = '/';
$seg = array_values(array_filter(explode('/', $r), 'strlen'));
$k = $seg[0] ?? '';
$arg = $seg[1] ?? null;
$EN = $L === 'en';

if ($path === '/api/play') api_play();
if ($path === '/api/fav') api_fav();
if ($L === 'es' && $path === '/sitemap.xml') out_sitemap();
if ($L === 'es' && $path === '/robots.txt') out_robots();
if ($L === 'es' && $k === 'icono' && $arg && count($seg) === 2 && preg_match('/^([a-z0-9-]+)\.svg$/', $arg, $m) && isset($GAMES[$m[1]])) out_svg($GAMES[$m[1]]);

// índices estáticos de la PWA (/pwa/, /pwa/indexpro, /pwa/indextv): .htaccess los pasa por aquí para poder cerrarlos
if (preg_match('#^/pwa/(index(pro|tv|mesa|solitarios)?(\.html)?)?$#', $path, $m)) {
  if (!PORTADA) { page_404(); exit; }
  if (!empty($m[3]) || ($m[1] ?? '') === 'index') redirect(url('/pwa/' . (($m[2] ?? '') !== '' ? 'index' . $m[2] : '')));
  if (($m[2] ?? '') === 'tv' && TVSITE) redirect(url('/') . (isset($_SERVER['QUERY_STRING']) && $_SERVER['QUERY_STRING'] !== '' ? '?' . $_SERVER['QUERY_STRING'] : ''), 302);
  serve_index($m[2] ?? '');
}
if ($path === '/manifest.webmanifest') out_manifest();
if (preg_match('#^/educativos(/|/index(\.html)?)?$#', $path)) { $ce = $CATS['educativos'] ?? null; redirect($ce ? url(cat_path($ce)) : (isset($COLS['edu']) ? url(col_path($COLS['edu'])) : home_url())); }
// páginas de listado: solo con PORTADA (las URLs antiguas /jugar/{id} siguen redirigiendo al juego)
if (!PORTADA && count($seg) === 2 && $k === ($EN ? 'game' : 'juego')) {   // sin fichas: /juego/{id} → al juego
  $g = $EN ? find_by($GAMES, 'slug_en', $arg) : ($GAMES[$arg] ?? null);
  if ($g) redirect(url('/' . $g['id'] . ($EN ? '/en' : '')), 302);
}
if (!PORTADA && !(count($seg) === 2 && $k === ($EN ? 'play' : 'jugar'))) goto juego;
if ($r === '/' && count($seg) === 0) { page_home(); exit; }
if (count($seg) === 1 && $k === 'lista' && !$EN) redirect(url(list_path('games')));   // la antigua copia estática lista.html
if (count($seg) === 1 && $k === ($EN ? 'games' : 'juegos')) { page_all(); exit; }
if (count($seg) === 1 && $k === 'tv' && TVSITE) { page_tv(); exit; }
if (count($seg) === 1 && $k === ($EN ? 'sites' : 'webs')) { page_sites(); exit; }
if (count($seg) === 1 && $k === ($EN ? 'search' : 'buscar')) { page_search(); exit; }
if (count($seg) === 2) {
  if ($k === ($EN ? 'game' : 'juego')) { $g = $EN ? find_by($GAMES, 'slug_en', $arg) : ($GAMES[$arg] ?? null); if ($g) { page_game($g); exit; } }
  if ($k === ($EN ? 'play' : 'jugar')) { $g = $EN ? find_by($GAMES, 'slug_en', $arg) : ($GAMES[$arg] ?? null); if ($g) redirect(url(play_path($g)) . (isset($_SERVER['QUERY_STRING']) && $_SERVER['QUERY_STRING'] !== '' ? '?' . $_SERVER['QUERY_STRING'] : '')); }
  if ($k === ($EN ? 'category' : 'categoria')) { $c = find_by($CATS, $EN ? 'slug_en' : 'slug_es', $arg); if ($c) { page_category($c); exit; } }
  if ($k === ($EN ? 'category' : 'categoria') && ($to = ['cartas-y-palabras' => 'juegos-de-tablero', 'cards-and-words' => 'tabletop-games', 'tablero-cartas-y-palabras' => 'juegos-de-tablero', 'board-cards-and-words' => 'tabletop-games'][$arg] ?? null) && ($c = find_by($CATS, $EN ? 'slug_en' : 'slug_es', $to))) redirect(url(cat_path($c)));   // nombres que tuvo la categoría unas horas
  if ($k === ($EN ? 'category' : 'categoria') && $arg === ($EN ? 'board-games' : 'juegos-de-mesa') && isset($COLS['mesa'])) redirect(url(col_path($COLS['mesa'])));   // antes fue categoría; ahora es colección
  if ($k === ($EN ? 'collection' : 'coleccion')) { $c = find_by($COLS, $EN ? 'slug_en' : 'slug_es', $arg); if ($c) { page_collection($c); exit; } }
  if ($k === ($EN ? 'subject' : 'asignatura')) { $c = find_by($SUBJS, $EN ? 'slug_en' : 'slug_es', $arg); if ($c) { page_subject($c); exit; } }
  if ($k === ($EN ? 'age' : 'edad')) { $c = find_by($AGES, $EN ? 'slug_en' : 'slug_es', $arg); if ($c) { page_age($c); exit; } }
  if ($k === 'control') { $c = find_by($CTRLS, $EN ? 'slug_en' : 'slug_es', $arg); if ($c) { page_control($c); exit; } }
  // URL del otro idioma con el prefijo equivocado → redirige a la buena
  if (!$EN && $k === 'game' && ($g = find_by($GAMES, 'slug_en', $arg))) redirect(url(game_path($g, 'en')));
  if ($EN && $k === 'juego' && isset($GAMES[$arg])) redirect(url(game_path($GAMES[$arg], 'en')));
}
// el juego: /{id} (idioma automático) o /{id}/es|en (forzado). Los educativos se sirven desde su carpeta.
juego:
// los arcade que la colección de educativos usa como suyos (edu_ref) también se juegan en su web
foreach ($GAMES as $x) if (is_edu($x) && ($rf = edu_ref($x)) !== null && isset($ALL_GAMES[$rf]) && !isset($GAMES[$rf])) $REFOK[$rf] = $ALL_GAMES[$rf];
if (!$EN && (count($seg) === 1 || (count($seg) === 2 && ($arg === 'es' || $arg === 'en'))) && (isset($GAMES[$k]) || isset($REFOK[$k]))) {
  $g = $GAMES[$k] ?? $REFOK[$k];
  if (is_edu($g) && ($r = edu_ref($g)) !== null) redirect(url('/' . $r . ($arg ? '/' . $arg : '')));
  if (preg_match('#^https?://#', (string)$g['url'])) redirect($g['url'], 302);   // juego externo (añadido desde el CMS)
  if (is_edu($g)) serve_edu($g, $arg);
  serve_game($g, $arg);
}
// URLs antiguas: /pwa/lazo.html?lang=en&tv=1 → /lazo/en?tv=1 · /lazo.html → /lazo
$old = null;
if (count($seg) === 2 && $k === 'pwa' && preg_match('/^([a-z0-9]+)(\.html)?$/', $arg, $m)) $old = $m[1];
if (count($seg) === 1 && preg_match('/^([a-z0-9]+)\.html$/', $k, $m)) $old = $m[1];
if ($old !== null && isset($GAMES[$old]) && !is_edu($GAMES[$old])) {
  parse_str((string)($_SERVER['QUERY_STRING'] ?? ''), $q);
  $lg = in_array($q['lang'] ?? '', ['es', 'en'], true) ? $q['lang'] : null; unset($q['lang']);
  redirect(url('/' . $old . ($lg ? '/' . $lg : '')) . ($q ? '?' . http_build_query($q) : ''));
}
page_404();
