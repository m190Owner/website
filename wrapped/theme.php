<?php
// Streams the signed-in person's Wrapped theme song (see wr_theme_for in lib.php).
// Supports single byte ranges, which iOS Safari requires for <audio>.
require __DIR__ . '/lib.php';

header('X-Content-Type-Options: nosniff');
$user = wr_current_user();
if (!$user) { http_response_code(403); exit; }
session_write_close();

$theme = wr_stats_for($user['id'])['theme'] ?? null;
$tvdb = (int) ($theme['tvdb'] ?? 0);
$path = $tvdb > 0 ? wr_theme_path($tvdb) : '';
if ($path === '' || !is_file($path)) { http_response_code(404); exit; }

$size = filesize($path);
$start = 0; $end = $size - 1;
if (isset($_SERVER['HTTP_RANGE']) && preg_match('/^bytes=(\d*)-(\d*)$/', (string) $_SERVER['HTTP_RANGE'], $m) && ($m[1] !== '' || $m[2] !== '')) {
    if ($m[1] === '') { $start = max(0, $size - (int) $m[2]); }
    else { $start = (int) $m[1]; if ($m[2] !== '') $end = min($end, (int) $m[2]); }
    if ($start > $end || $start >= $size) {
        http_response_code(416); header("Content-Range: bytes */$size"); exit;
    }
    http_response_code(206);
    header("Content-Range: bytes $start-$end/$size");
}
header('Content-Type: audio/mpeg');
header('Accept-Ranges: bytes');
header('Content-Length: ' . ($end - $start + 1));
header('Cache-Control: private, max-age=86400');

$fh = fopen($path, 'rb');
fseek($fh, $start);
$left = $end - $start + 1;
while ($left > 0 && !feof($fh)) {
    $chunk = fread($fh, min(65536, $left));
    if ($chunk === false) break;
    echo $chunk; $left -= strlen($chunk);
}
fclose($fh);
