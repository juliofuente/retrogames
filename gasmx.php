<?php
// Precios de gasolineras de México para /gasmx (gasmx.html).
// Descarga los XML públicos de la CNE (antes CRE), une estaciones y precios por place_id
// y devuelve un JSON compacto: {"fecha": "...", "g": [[lat, lng, nombre, regular, premium, diesel, cre_id], ...]}
// Guarda una copia en data/ y solo vuelve a descargar cada CACHE_HORAS (si la CNE falla, sirve la copia vieja).

const PLACES_URL  = 'https://publicacionexterna.azurewebsites.net/publicaciones/places';
const PRICES_URL  = 'https://publicacionexterna.azurewebsites.net/publicaciones/prices';
const CACHE_HORAS = 6;

$cache = __DIR__ . '/data/gasmx-cache.json';

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

if (is_file($cache) && time() - filemtime($cache) < CACHE_HORAS * 3600) {
    header('X-Gasmx-Cache: hit');
    readfile($cache);
    exit;
}

@set_time_limit(180);
@ini_set('memory_limit', '256M');

function bajar($url)
{
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_TIMEOUT        => 120,
            CURLOPT_USERAGENT      => 'Mozilla/5.0 gasmx',
            CURLOPT_ENCODING       => '',
        ]);
        $txt  = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        return ($txt !== false && $code == 200) ? $txt : false;
    }
    $ctx = stream_context_create(['http' => ['timeout' => 120, 'header' => "User-Agent: Mozilla/5.0 gasmx\r\n"]]);
    return @file_get_contents($url, false, $ctx);
}

function num($v)
{
    $n = (float) $v;
    return $n > 0 ? round($n, 2) : null;
}

function generar()
{
    $xmlPrecios = bajar(PRICES_URL);
    $xmlPlaces  = bajar(PLACES_URL);
    if (!$xmlPrecios || !$xmlPlaces) return null;

    libxml_use_internal_errors(true);
    $precios = simplexml_load_string($xmlPrecios);
    $places  = simplexml_load_string($xmlPlaces);
    if (!$precios || !$places) return null;

    $mapa = [];
    foreach ($precios->place as $p) {
        $d = [];
        foreach ($p->gas_price as $gp) $d[(string) $gp['type']] = num((string) $gp);
        $mapa[(string) $p['place_id']] = $d;
    }
    unset($precios, $xmlPrecios);

    $filas = [];
    foreach ($places->place as $pl) {
        $pid = (string) $pl['place_id'];
        if (!isset($mapa[$pid])) continue;
        $pr  = $mapa[$pid];
        $lng = (float) $pl->location->x;
        $lat = (float) $pl->location->y;
        if ($lat <= 14 || $lat >= 33.5 || $lng <= -118.5 || $lng >= -86) continue;
        $reg = $pr['regular'] ?? null;
        $pre = $pr['premium'] ?? null;
        $die = $pr['diesel'] ?? null;
        if ($reg === null && $pre === null && $die === null) continue;
        $nombre = trim((string) $pl->name);
        $filas[] = [round($lat, 6), round($lng, 6), $nombre !== '' ? $nombre : 'Gasolinera',
                    $reg, $pre, $die, trim((string) $pl->cre_id)];
    }
    if (count($filas) < 1000) return null;

    $fecha = (new DateTime('now', new DateTimeZone('America/Mexico_City')))->format('Y-m-d H:i');
    return json_encode(['fecha' => $fecha, 'g' => $filas], JSON_UNESCAPED_UNICODE);
}

$json = generar();
if ($json) {
    @file_put_contents($cache, $json, LOCK_EX);
    header('X-Gasmx-Cache: miss');
    echo $json;
} elseif (is_file($cache)) {
    header('X-Gasmx-Cache: stale');
    readfile($cache);
} else {
    http_response_code(502);
    echo '{"error":"No se pudieron descargar los datos de la CNE"}';
}
