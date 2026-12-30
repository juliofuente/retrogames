<?php
/* Arcade Perdido · webs por subdominio (tabla «sites» de data/arcade.sqlite, se edita en el CMS → 🌐 Webs)
   ─────────────────────────────────────────────────────────────────────────────
   Cada fila es una web: arcadeplus.juegosboom.com, educativos.juegosboom.com, tv.juegosboom.com…
     host         subdominio («arcadeplus»: vale para cualquier dominio) o el host entero («arcadeplus.juegosboom.com»).
                  «*» es la web por defecto: la que sale con cualquier otro host (el dominio sin subdominio, localhost…).
     collections  colecciones que enseña, separadas por comas («pro», «mesa,soli»), o «*» para todas.
     tags         etiquetas de juego (games.tags, separadas por comas): la web enseña también los juegos que las llevan, sean de
                  la colección que sean (p. ej. «hit» → Mobile Hits). Con colecciones vacías, solo esos juegos.
     tv           1 → web para la tele: solo los juegos que se juegan con mando, siempre en modo TV y con la portada de TV.
                  0 → nunca hay modo TV (ni detección automática, ni botón 📺, ni ?tv=1).
     name_*, emoji, tag_*, desc_*   nombre, emoji y textos de la portada.
     font, c_*    su aspecto: fuente de Google Fonts y colores (fondo, tarjetas, texto, texto suave, acento y texto sobre el acento).
   Desde una web no se puede pasar a otra: los juegos, colecciones, categorías y portadas de la PWA que no son suyos dan 404. */

const SITE_COLS = ['id', 'host', 'name_es', 'name_en', 'emoji', 'tag_es', 'tag_en', 'desc_es', 'desc_en', 'collections', 'tv', 'font', 'c_bg', 'c_surface', 'c_text', 'c_muted', 'c_accent', 'c_ink', 'sort', 'tags'];

function sites_ensure(PDO $db): void {
  if ($db->query("SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'sites'")->fetchColumn()) {
    if (!in_array('tags', array_column($db->query('PRAGMA table_info(sites)')->fetchAll(PDO::FETCH_ASSOC), 'name'), true)) $db->exec('ALTER TABLE sites ADD COLUMN tags TEXT');
    return;
  }
  $db->exec("CREATE TABLE sites (id TEXT PRIMARY KEY, host TEXT NOT NULL UNIQUE, name_es TEXT NOT NULL, name_en TEXT, emoji TEXT, tag_es TEXT, tag_en TEXT, desc_es TEXT, desc_en TEXT,
    collections TEXT NOT NULL DEFAULT '*', tv INTEGER NOT NULL DEFAULT 0, font TEXT, c_bg TEXT, c_surface TEXT, c_text TEXT, c_muted TEXT, c_accent TEXT, c_ink TEXT, sort INTEGER DEFAULT 0, tags TEXT)");
  $seed = [
    ['principal', '*', 'JuegosBoom', 'JuegosBoom', '🕹️', 'Todos los juegos en una sola web.', 'All the games in one place.', '', '', '*', 0, 'Nunito', '#f6f4fb', '#ffffff', '#1d1a2e', '#6c6884', '#ffce3a', '#2a2100', 0, ''],
    ['arcade', 'arcade', 'Arcade Perdido', 'Lost Arcade', '🕹️', 'Las recreativas que nadie volvió a hacer.', 'The arcade games nobody made again.', '', '', 'main', 0, 'Rubik', '#120c24', '#1d1638', '#f4effe', '#a89fc9', '#ff3d9a', '#ffffff', 1, ''],
    ['arcadeplus', 'arcadeplus', 'Arcade Pro', 'Arcade Pro', '✨', 'Los éxitos del móvil, hechos con emojis.', 'Mobile hits, made with emojis.', '', '', 'pro', 0, 'Baloo 2', '#0b1324', '#15213c', '#eef4ff', '#98a8c6', '#3de0ff', '#03252e', 2, ''],
    ['mesa', 'mesa', 'Juegos de mesa', 'Board games', '♟️', 'Los clásicos de tablero, contra la máquina.', 'Board classics, against the machine.', '', '', 'mesa', 0, 'Lora', '#f4ecdf', '#fffaf1', '#2b1d10', '#7a6450', '#b5762c', '#ffffff', 3, ''],
    ['solitarios', 'solitarios', 'Solitarios', 'Solitaire', '🃏', 'Cien solitarios con cartas grandes.', 'A hundred solitaires with big cards.', '', '', 'soli', 0, 'Playfair Display', '#0d3b26', '#145234', '#f3f7ef', '#a9c7b4', '#f2c14e', '#2b1d00', 4, ''],
    ['educativos', 'educativos', 'Juegos educativos', 'Educational games', '🎓', 'Aprender jugando, de 3 a 16 años.', 'Learning through play, ages 3 to 16.', '', '', 'edu', 0, 'Fredoka', '#eef7ff', '#ffffff', '#14324a', '#5b7890', '#ff8a3d', '#ffffff', 5, ''],
    ['tv', 'tv', 'Arcade TV', 'Arcade TV', '📺', 'Para jugar en la tele con el mando.', 'Play on your TV with the remote.', '', '', '*', 1, 'Nunito', '#0b0b14', '#17172a', '#f1f1fa', '#9a9ab8', '#7c5cff', '#ffffff', 6, ''],
    ['mobilehits', 'mobilehits', 'Mobile Hits', 'Mobile Hits', '📱', 'Los juegos de móvil que lo petaron.', 'The mobile games that changed everything.', 'Los juegos que rompieron en el móvil, rehechos con emojis: de Angry Birds, Flappy Bird y 2048 a Clash Royale, Hearthstone y Knife Hit. Gratis y sin descargar nada.', 'The games that broke through on mobile, remade with emojis: from Angry Birds, Flappy Bird and 2048 to Clash Royale, Hearthstone and Knife Hit. Free, nothing to download.', '', 0, 'Poppins', '#fff4ec', '#ffffff', '#24113a', '#7d6a8c', '#ff3d6e', '#ffffff', 7, 'hit'],
  ];
  $st = $db->prepare('INSERT INTO sites (' . implode(',', SITE_COLS) . ') VALUES (' . implode(',', array_fill(0, count(SITE_COLS), '?')) . ')');
  foreach ($seed as $r) $st->execute($r);
}

/* la web del host: primero el host exacto, luego el subdominio (primera parte del host) y si no, la de «*» */
function site_for_host(PDO $db, string $host): array {
  sites_ensure($db);
  $host = strtolower(preg_replace('/:\d+$/', '', $host));
  $rows = $db->query('SELECT * FROM sites ORDER BY sort')->fetchAll(PDO::FETCH_ASSOC);
  $label = explode('.', $host)[0];
  $hit = null;
  foreach ($rows as $r) if (strtolower($r['host']) === $host) $hit = $r;
  if (!$hit && strpos($host, '.') !== false) foreach ($rows as $r) if (strpos($r['host'], '.') === false && strtolower($r['host']) === $label) { $hit = $r; break; }
  if (!$hit) foreach ($rows as $r) if ($r['host'] === '*') { $hit = $r; break; }
  if (!$hit) $hit = ['id' => 'principal', 'host' => '*', 'name_es' => 'Arcade Perdido', 'name_en' => 'Arcade Perdido', 'emoji' => '🕹️', 'collections' => '*', 'tv' => 0];
  $hit['cols'] = trim((string)$hit['collections']) === '*' ? null : array_values(array_filter(array_map('trim', explode(',', (string)$hit['collections']))));
  $hit['tags'] = array_values(array_filter(array_map('trim', explode(',', (string)($hit['tags'] ?? '')))));   // además, los juegos con estas etiquetas (games.tags)
  $hit['tv'] = (int)$hit['tv'] === 1;
  return $hit;
}

/* colores: mezcla dos #rrggbb (t = 0 → a, 1 → b) */
function site_mix(string $a, string $b, float $t): string {
  $p = function ($h) { $h = ltrim($h, '#'); if (strlen($h) === 3) $h = $h[0] . $h[0] . $h[1] . $h[1] . $h[2] . $h[2]; return [hexdec(substr($h, 0, 2)), hexdec(substr($h, 2, 2)), hexdec(substr($h, 4, 2))]; };
  [$x, $y] = [$p($a), $p($b)]; $o = '#';
  for ($i = 0; $i < 3; $i++) $o .= str_pad(dechex((int)round($x[$i] + ($y[$i] - $x[$i]) * $t)), 2, '0', STR_PAD_LEFT);
  return $o;
}
function site_dark(string $hex): bool { $h = ltrim($hex, '#'); if (strlen($h) !== 6) return false; return (0.299 * hexdec(substr($h, 0, 2)) + 0.587 * hexdec(substr($h, 2, 2)) + 0.114 * hexdec(substr($h, 4, 2))) < 128; }
/* las variables CSS de la web a partir de sus seis colores */
function site_css(array $s): string {
  $ok = function ($v, $d) { return preg_match('/^#[0-9a-f]{6}$/i', (string)$v) ? strtolower($v) : $d; };
  $bg = $ok($s['c_bg'] ?? '', '#f6f4fb'); $sf = $ok($s['c_surface'] ?? '', '#ffffff'); $tx = $ok($s['c_text'] ?? '', '#1d1a2e');
  $mu = $ok($s['c_muted'] ?? '', '#6c6884'); $ac = $ok($s['c_accent'] ?? '', '#ffce3a'); $ink = $ok($s['c_ink'] ?? '', '#2a2100');
  $dark = site_dark($bg); [$r, $g, $b] = sscanf($sf, '#%02x%02x%02x');
  $v = ['--bg' => $bg, '--sf' => $sf, '--sf2' => site_mix($sf, $tx, $dark ? 0.08 : 0.05), '--line' => site_mix($sf, $tx, $dark ? 0.16 : 0.1), '--tx' => $tx, '--mu' => $mu,
    '--ac' => $ac, '--ac2' => site_mix($ac, $dark ? '#ffffff' : '#000000', 0.15), '--ink' => $ink, '--hd' => "rgba($r,$g,$b,.92)",
    '--chip' => site_mix($sf, $ac, $dark ? 0.22 : 0.2), '--chiptx' => $dark ? site_mix($tx, $ac, 0.25) : site_mix($tx, $ac, 0.15),
    '--feat' => $dark ? site_mix($sf, '#000000', 0.3) : $tx, '--feattx' => $dark ? $tx : $bg, '--featmu' => $dark ? $mu : site_mix($bg, $tx, 0.25),
    '--sh' => $dark ? '0 1px 2px rgba(0,0,0,.3),0 6px 20px rgba(0,0,0,.35)' : '0 1px 2px rgba(29,26,46,.06),0 6px 20px rgba(29,26,46,.07)',
    '--sh2' => $dark ? '0 4px 10px rgba(0,0,0,.35),0 18px 40px rgba(0,0,0,.45)' : '0 4px 10px rgba(29,26,46,.10),0 18px 40px rgba(29,26,46,.14)'];
  $o = ':root{'; foreach ($v as $k => $x) $o .= "$k:$x;"; return $o . 'color-scheme:' . ($dark ? 'dark' : 'light') . '}';
}
function site_font(array $s): string { $f = trim((string)($s['font'] ?? '')); return preg_match('/^[A-Za-z0-9 ]{2,40}$/', $f) ? $f : 'Nunito'; }

/* ───────────── configuración de cada dominio (tabla «domain_config» de data/arcade.sqlite) ─────────────
   La misma web (estos archivos y la misma base de datos) se sube a varios dominios o carpetas. Lo propio de cada uno va aquí,
   una fila por ajuste:  host | key | value | label | sort
     host  «*» = para cualquier dominio (lo normal si cada dominio tiene su copia de la base de datos)
           o el dominio («juegosboom.com», «solitarios.juegosboom.com») o solo el subdominio («solitarios»): pisa al de «*».
   Para quitar juegos de un dominio, borra sus categorías (o subcategorías) de la tabla categories: los juegos que se quedan
   sin ninguna categoría dejan de salir en ese dominio (al borrar una categoría principal se van también sus subcategorías). */
const DOMAIN_DEFAULTS = [   // key => [valor por defecto, descripción]
  'nombre_es' => ['JuegosBoom', 'Nombre de la web (español)'],
  'nombre_en' => ['JuegosBoom', 'Nombre de la web (inglés)'],
  'emoji' => ['🕹️', 'Emoji del logo (si no hay logo)'],
  'logo' => ['', 'Imagen del logo (ruta o URL, opcional; p. ej. /logo.png)'],
  'lema_es' => ['Juega un rato. Gratis.', 'Lema de la portada (español)'],
  'lema_en' => ['Play a little. For free.', 'Lema de la portada (inglés)'],
  'titulo_es' => ['', 'Título <title> de la portada (español; vacío = automático)'],
  'titulo_en' => ['', 'Título <title> de la portada (inglés; vacío = automático)'],
  'descripcion_es' => ['', 'Meta descripción de la portada (español; vacío = automática)'],
  'descripcion_en' => ['', 'Meta descripción de la portada (inglés; vacío = automática)'],
  'intro_es' => ['', 'Texto de presentación bajo el lema (español; vacío = automático)'],
  'intro_en' => ['', 'Texto de presentación bajo el lema (inglés; vacío = automático)'],
  'fuente' => ['Nunito', 'Fuente de Google Fonts (Nunito, Rubik, Poppins, Fredoka, Lora…)'],
  'color_fondo' => ['#f6f4fb', 'Color de fondo (#rrggbb)'],
  'color_tarjeta' => ['#ffffff', 'Color de tarjetas, menú y cajas'],
  'color_texto' => ['#1d1a2e', 'Color del texto'],
  'color_suave' => ['#6c6884', 'Color del texto secundario'],
  'color_acento' => ['#ffce3a', 'Color de acento (botones, resaltados)'],
  'color_sobre_acento' => ['#2a2100', 'Color del texto encima del acento'],
  'estilo' => ['redondo', 'Estilo de formas: redondo | suave | cuadrado'],
  'layout' => ['escaparate', 'Portada: escaparate (destacado + filas por categoría) | categorias (primero las categorías) | cuadricula (todos con filtro) | compacto (lista)'],
  'tarjetas' => ['normales', 'Tamaño de las tarjetas de juego: grandes | normales | pequenas'],
  'menu' => ['arriba', 'Menú de categorías: arriba (barra con desplegables) | lateral (columna a la izquierda en ordenador)'],
  'destacado' => ['', 'Juego destacado de la portada (id; vacío = el más jugado)'],
  'filas_portada' => ['10', 'Juegos por categoría en la portada (escaparate)'],
  'mostrar_ranking' => ['1', 'Ranking de los más jugados en portada y listados (1/0)'],
  'mostrar_novedades' => ['1', 'Bloque de novedades en la portada (1/0)'],
  'idiomas' => ['es,en', 'Idiomas: es,en | es | en (con uno solo no sale el botón de idioma)'],
  'adsense_cliente' => ['ca-pub-2798436891455671', 'AdSense: client (ca-pub-…; vacío = sin anuncios)'],
  'adsense_bloque_menu' => ['', 'AdSense: data-ad-slot del bloque en el menú de cada juego (vacío = no sale)'],
  'adsense_bloque_panel' => ['', 'AdSense: data-ad-slot del bloque al pasar de nivel / fin de partida'],
  'adsense_cada' => ['3', 'AdSense: el bloque de panel sale cada N pantallas'],
  'estadisticas_js' => ['https://bitelchux.github.io//beebomstats.js', 'Script de estadísticas al final de cada página (vacío = ninguno)'],
  'head_html' => ['', 'HTML extra en <head> (verificación de Search Console, analítica…)'],
  'pie_es' => ['', 'Texto del pie de página (español, HTML permitido)'],
  'pie_en' => ['', 'Texto del pie de página (inglés, HTML permitido)'],
  'enlace_webs' => ['0', 'Enlace «Ver todos los subsites» a las demás webs de la tabla sites (1/0)'],
  'colecciones' => ['*', 'Colecciones que salen (* = todas; p. ej. soli,mesa). Lo normal es filtrar borrando categorías'],
  'tv' => ['0', '1 = web para la tele (solo juegos con mando, portada de TV)'],
];
function domain_config_ensure(PDO $db): void {
  if (!$db->query("SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'domain_config'")->fetchColumn())
    $db->exec("CREATE TABLE domain_config (host TEXT NOT NULL DEFAULT '*', key TEXT NOT NULL, value TEXT, label TEXT, sort INTEGER DEFAULT 0, PRIMARY KEY (host, key))");
  $have = []; foreach ($db->query("SELECT key FROM domain_config WHERE host = '*'") as $r) $have[$r['key']] = 1;
  $miss = array_diff_key(DOMAIN_DEFAULTS, $have); if (!$miss) return;
  try {
    $st = $db->prepare("INSERT OR IGNORE INTO domain_config (host, key, value, label, sort) VALUES ('*', ?, ?, ?, ?)");
    $i = 0; foreach (DOMAIN_DEFAULTS as $k => [$v, $lb]) { $i++; if (isset($miss[$k])) $st->execute([$k, $v, $lb, $i * 10]); }
  } catch (Throwable $e) { /* base de datos de solo lectura: se usan los valores por defecto */ }
}
/* ajustes del dominio: los de «*» y encima los del host (dominio entero, sin www, o solo el subdominio) */
function domain_config(PDO $db, string $host): array {
  try { domain_config_ensure($db); } catch (Throwable $e) {}
  $c = array_map(function ($d) { return $d[0]; }, DOMAIN_DEFAULTS);
  $host = strtolower(preg_replace('/:\d+$/', '', $host)); $bare = preg_replace('/^www\./', '', $host); $label = explode('.', $bare)[0];
  try { $rows = $db->query('SELECT host, key, value FROM domain_config')->fetchAll(PDO::FETCH_ASSOC); } catch (Throwable $e) { $rows = []; }
  $rank = function ($h) use ($host, $bare, $label) { $h = strtolower(trim($h)); return $h === '*' ? 0 : ($h === $host || $h === $bare ? 3 : ($h === $label ? 2 : -1)); };
  usort($rows, function ($a, $b) use ($rank) { return $rank($a['host']) - $rank($b['host']); });
  $c['_propio'] = false;
  foreach ($rows as $r) { $k = $rank($r['host']); if ($k < 0) continue; $c[$r['key']] = (string)$r['value']; if ($k > 0) $c['_propio'] = true; }
  return $c;
}
/* la web del host = fila de «sites» (si la hay para ese subdominio) + domain_config. Devuelve los mismos campos que site_for_host. */
function web_for_host(PDO $db, string $host): array {
  $site = site_for_host($db, $host); $cfg = domain_config($db, $host);
  $map = ['name_es' => 'nombre_es', 'name_en' => 'nombre_en', 'emoji' => 'emoji', 'tag_es' => 'lema_es', 'tag_en' => 'lema_en', 'desc_es' => 'intro_es', 'desc_en' => 'intro_en',
    'font' => 'fuente', 'c_bg' => 'color_fondo', 'c_surface' => 'color_tarjeta', 'c_text' => 'color_texto', 'c_muted' => 'color_suave', 'c_accent' => 'color_acento', 'c_ink' => 'color_sobre_acento'];
  $w = $site;
  // la fila «*» de sites solo da los valores por defecto: manda domain_config. Una fila de subdominio manda, salvo lo que domain_config ponga para ese host.
  foreach ($map as $f => $k) {
    $fromCfg = (string)($cfg[$k] ?? '');
    if ($site['host'] === '*' || $cfg['_propio'] || trim((string)($site[$f] ?? '')) === '') { if ($fromCfg !== '' || in_array($k, ['intro_es', 'intro_en'], true)) $w[$f] = $fromCfg; }
  }
  if (trim((string)$cfg['colecciones']) !== '*' || $site['host'] === '*') $w['cols'] = trim((string)$cfg['colecciones']) === '*' ? $site['cols'] : array_values(array_filter(array_map('trim', explode(',', (string)$cfg['colecciones']))));
  if ((string)$cfg['tv'] === '1') $w['tv'] = true;
  $w['cfg'] = $cfg;
  return $w;
}
