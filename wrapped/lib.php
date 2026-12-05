<?php
// m190 Wrapped: a personal year-in-review for each Jellyfin user.
//
// Sign-in checks the visitor's Jellyfin username/password against Jellyfin
// itself (AuthenticateByName), then immediately ends the Jellyfin session it
// created. The password is never stored or logged; only the Jellyfin user id
// and name are kept in this site's session.
//
// Stats are computed server-side from Jellyfin's activity log (play start/stop
// events) using the owner API key from jellyfin/config.php, which never reaches
// the browser. Each person only ever sees their own numbers.

require_once __DIR__ . '/../jellyfin/lib.php';

const WR_TZ = 'Pacific/Auckland';
const WR_DATA_DIR = __DIR__ . '/data';
const WR_STATS_TTL = 3600;      // per-user stats cache (seconds)
const WR_LOG_TTL = 600;         // shared activity-log cache (seconds)
const WR_MIN_SECONDS = 120;     // ignore plays shorter than this (trailers, intros, misclicks)
const WR_MAX_SECONDS = 4 * 3600;

// ---------------------------------------------------------------- session

function wr_session_start(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    session_name('m190wrap');
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/wrapped/',
        'httponly' => true,
        'samesite' => 'Lax',
        'secure'   => !empty($_SERVER['HTTPS']),
    ]);
    session_start();
}

function wr_csrf_token(): string {
    wr_session_start();
    if (empty($_SESSION['wr_csrf'])) $_SESSION['wr_csrf'] = bin2hex(random_bytes(32));
    return $_SESSION['wr_csrf'];
}

function wr_csrf_ok(): bool {
    $sent = $_POST['csrf'] ?? '';
    return is_string($sent) && $sent !== '' && hash_equals(wr_csrf_token(), $sent);
}

/** The signed-in Jellyfin user (['id','name']) or null. */
function wr_current_user(): ?array {
    wr_session_start();
    $id = $_SESSION['wr_uid'] ?? '';
    if (!is_string($id) || !wr_valid_id($id)) return null;
    return ['id' => $id, 'name' => (string) ($_SESSION['wr_name'] ?? '')];
}

/** Trim to $max characters without splitting a UTF-8 character (works without mbstring). */
function wr_cut(string $s, int $max): string {
    if (function_exists('mb_substr')) return mb_substr($s, 0, $max);
    return preg_match('/^.{0,' . $max . '}/su', $s, $m) ? $m[0] : substr($s, 0, $max);
}

function wr_valid_id(string $id): bool {
    return (bool) preg_match('/^[a-f0-9]{32}$/', $id);
}

// ---------------------------------------------------------------- Jellyfin auth

/** Raw HTTP call to Jellyfin with caller-supplied headers (no API key). */
function wr_http(string $method, string $path, array $headers, ?array $body = null): array {
    $cfg = jf_config();
    if (!$cfg) return ['ok' => false, 'status' => 0, 'data' => null];
    $url = $cfg['url'] . $path;
    $headers[] = 'Accept: application/json';
    $payload = $body !== null ? json_encode($body) : null;
    if ($payload !== null) $headers[] = 'Content-Type: application/json';
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_CUSTOMREQUEST => $method, CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER => $headers, CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_TIMEOUT => 12,
            CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2,
        ]);
        if ($payload !== null) curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
        if (!empty($cfg['cainfo']) && is_file($cfg['cainfo'])) curl_setopt($ch, CURLOPT_CAINFO, $cfg['cainfo']);
        $out = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
    } else {
        $ctx = stream_context_create(['http' => [
            'method' => $method, 'header' => implode("\r\n", $headers),
            'content' => $payload, 'timeout' => 12, 'ignore_errors' => true,
        ]]);
        $out = @file_get_contents($url, false, $ctx);
        $status = 0;
        foreach ($http_response_header ?? [] as $h) if (preg_match('#^HTTP/\S+\s+(\d+)#', $h, $m)) $status = (int) $m[1];
    }
    return ['ok' => $out !== false && $status >= 200 && $status < 300, 'status' => $status,
            'data' => $out === false ? null : json_decode((string) $out, true)];
}

function wr_client_header(?string $token = null): string {
    $h = 'MediaBrowser Client="m190 Wrapped", Device="logansandivar.com", DeviceId="m190-wrapped", Version="1.0"';
    return 'Authorization: ' . $h . ($token !== null ? ', Token="' . preg_replace('/[^A-Za-z0-9]/', '', $token) . '"' : '');
}

/**
 * Check a Jellyfin username/password.
 * Returns ['id','name'] on success, or ['error' => 'invalid'|'unreachable'].
 * The Jellyfin session created by the check is logged out straight away.
 */
function wr_authenticate(string $username, string $password): array {
    $username = trim($username);
    if ($username === '' || strlen($username) > 512 || strlen($password) > 1024) return ['error' => 'invalid'];
    $r = wr_http('POST', '/Users/AuthenticateByName', [wr_client_header()], ['Username' => $username, 'Pw' => $password]);
    if ($r['status'] === 0 || $r['status'] >= 500) return ['error' => 'unreachable'];
    $user = $r['data']['User'] ?? null;
    $token = (string) ($r['data']['AccessToken'] ?? '');
    if (!$r['ok'] || !is_array($user) || !wr_valid_id((string) ($user['Id'] ?? ''))) return ['error' => 'invalid'];
    if ($token !== '') wr_http('POST', '/Sessions/Logout', [wr_client_header($token)]);
    return ['id' => (string) $user['Id'], 'name' => wr_cut((string) ($user['Name'] ?? ''), 64)];
}

// Per-username failure lockout (5 failures in 15 minutes), on top of the per-IP limit.
const WR_FAIL_MAX = 5;
const WR_FAIL_WINDOW = 900;

function wr_fail_key(string $username): string { return hash('sha256', function_exists('mb_strtolower') ? mb_strtolower(trim($username)) : strtolower(trim($username))); }

function wr_fail_load(): array {
    $raw = @file_get_contents(WR_DATA_DIR . '/fails.json');
    $d = $raw === false ? [] : (json_decode($raw, true) ?: []);
    $now = time(); $out = [];
    foreach ($d as $k => $times) {
        $t = array_values(array_filter((array) $times, fn($x) => is_int($x) && $now - $x < WR_FAIL_WINDOW));
        if ($t) $out[$k] = $t;
    }
    return $out;
}

function wr_login_locked(string $username): bool {
    return count(wr_fail_load()[wr_fail_key($username)] ?? []) >= WR_FAIL_MAX;
}

function wr_login_failed(string $username): void {
    $d = wr_fail_load();
    $d[wr_fail_key($username)][] = time();
    if (!is_dir(WR_DATA_DIR)) @mkdir(WR_DATA_DIR, 0755, true);
    @file_put_contents(WR_DATA_DIR . '/fails.json', json_encode($d), LOCK_EX);
}

function wr_poster(string $id, string $tag, int $height = 480): string {
    $cfg = jf_config();
    if (!$cfg || !wr_valid_id($id)) return '';
    $base = rtrim((string) ($cfg['public_url'] ?? $cfg['url']), '/');
    return $base . '/Items/' . $id . '/Images/Primary?' . http_build_query(array_filter(['maxHeight' => $height, 'quality' => 90, 'tag' => $tag]));
}

// ---------------------------------------------------------------- data access

function wr_cache_read(string $file, int $ttl): ?array {
    $raw = @file_get_contents(WR_DATA_DIR . '/' . $file);
    if ($raw === false) return null;
    $c = json_decode($raw, true);
    if (!is_array($c) || !isset($c['data']) || (time() - (int) ($c['at'] ?? 0)) >= $ttl) return null;
    return $c['data'];
}

function wr_cache_write(string $file, array $data): void {
    if (!is_dir(WR_DATA_DIR)) @mkdir(WR_DATA_DIR, 0755, true);
    @file_put_contents(WR_DATA_DIR . '/' . $file, json_encode(['at' => time(), 'data' => $data]), LOCK_EX);
}

/** All video playback events for the year (shared across users, cached briefly). */
function wr_fetch_events(int $year): array {
    $cached = wr_cache_read("log-$year.json", WR_LOG_TTL);
    if ($cached !== null) return $cached;
    $from = (new DateTimeImmutable("$year-01-01 00:00:00", new DateTimeZone(WR_TZ)))->setTimezone(new DateTimeZone('UTC'));
    $r = jf_get('/System/ActivityLog/Entries', ['minDate' => $from->format('Y-m-d\TH:i:s\Z'), 'limit' => 50000]);
    $events = [];
    foreach ($r['data']['Items'] ?? [] as $e) {
        $type = (string) ($e['Type'] ?? '');
        if ($type !== 'VideoPlayback' && $type !== 'VideoPlaybackStopped') continue;
        $events[] = ['type' => $type, 'user' => (string) ($e['UserId'] ?? ''), 'item' => (string) ($e['ItemId'] ?? ''),
                     'date' => (string) ($e['Date'] ?? ''), 'name' => (string) ($e['Name'] ?? '')];
    }
    if ($r['ok']) wr_cache_write("log-$year.json", $events);
    return $events;
}

/** Item details keyed by id (movies, episodes and their series). */
function wr_fetch_items(array $ids): array {
    $out = [];
    $ids = array_values(array_unique(array_filter($ids, 'wr_valid_id')));
    foreach (array_chunk($ids, 80) as $chunk) {
        $r = jf_get('/Items', ['Ids' => implode(',', $chunk),
            'Fields' => 'Genres,SeriesName,SeriesId,ProductionYear,RunTimeTicks,ParentIndexNumber,IndexNumber']);
        foreach ($r['data']['Items'] ?? [] as $it) {
            $out[(string) $it['Id']] = [
                'id' => (string) $it['Id'], 'type' => (string) ($it['Type'] ?? ''), 'name' => (string) ($it['Name'] ?? ''),
                'series' => (string) ($it['SeriesName'] ?? ''), 'seriesId' => (string) ($it['SeriesId'] ?? ''),
                'year' => (int) ($it['ProductionYear'] ?? 0), 'runtime' => (int) (($it['RunTimeTicks'] ?? 0) / 10000000),
                'genres' => array_slice(array_map('strval', $it['Genres'] ?? []), 0, 6),
                'tag' => (string) ($it['ImageTags']['Primary'] ?? ''),
            ];
        }
    }
    return $out;
}

/** Current library item with exactly this name (case-insensitive), or null. */
function wr_find_by_name(string $name, string $type): ?array {
    $r = jf_get('/Items', ['searchTerm' => wr_cut($name, 100), 'IncludeItemTypes' => $type, 'Recursive' => 'true', 'Limit' => 10]);
    foreach ($r['data']['Items'] ?? [] as $it) {
        if (strcasecmp((string) ($it['Name'] ?? ''), $name) === 0 && wr_valid_id((string) $it['Id'])) {
            return ['id' => (string) $it['Id'], 'tag' => (string) ($it['ImageTags']['Primary'] ?? '')];
        }
    }
    return null;
}

/** Stats for one user, cached for an hour. */
function wr_stats_for(string $uid, ?int $year = null): array {
    $year = $year ?? (int) (new DateTimeImmutable('now', new DateTimeZone(WR_TZ)))->format('Y');
    $file = "u2-$uid-$year.json";   // bump the prefix when the stats shape changes
    $cached = wr_cache_read($file, WR_STATS_TTL);
    if ($cached !== null) return $cached;
    $events = array_values(array_filter(wr_fetch_events($year), fn($e) => $e['user'] === $uid));
    $items = wr_fetch_items(array_column($events, 'item'));
    $seriesIds = array_filter(array_map(fn($i) => $i['seriesId'], $items));
    $items += wr_fetch_items(array_values(array_diff($seriesIds, array_keys($items))));
    $stats = wr_compute($events, $items, $year);
    // Watched files that were since replaced (re-imported, upgraded) have no item any more:
    // find the current series/movie by name so the poster still shows.
    foreach (['topShows' => 'Series', 'topMovies' => 'Movie'] as $list => $type) {
        foreach ($stats[$list] ?? [] as $n => $row) {
            if ($row['id'] !== '' || $row['name'] === '') continue;
            $hit = wr_find_by_name($row['name'], $type);
            if ($hit) { $stats[$list][$n]['id'] = $hit['id']; $stats[$list][$n]['tag'] = $hit['tag']; }
        }
    }
    if (empty($stats['empty'])) $stats['theme'] = wr_theme_for($stats['topShows'] ?? []);
    wr_cache_write($file, $stats);
    return $stats;
}

// ---------------------------------------------------------------- pure stats

/** "logan is playing Show - Episode on Firefox" -> ['Show - Episode', 'Firefox'] */
function wr_parse_name(string $name): array {
    $title = preg_replace('/^.*? (?:is playing|has finished playing) /u', '', $name) ?? $name;
    $device = '';
    if (preg_match('/^(.*) on ([^ ].*)$/u', $title, $m)) { $title = $m[1]; $device = $m[2]; }
    return [trim($title), trim($device)];
}

/**
 * Turn one user's start/stop events into watch sessions and headline stats.
 * $events: [['type','item','date','name'], ...] for a single user.
 * $items:  item details keyed by id (from wr_fetch_items), may be partial.
 */
function wr_compute(array $events, array $items, int $year): array {
    $tz = new DateTimeZone(WR_TZ);
    usort($events, fn($a, $b) => strcmp($a['date'], $b['date']));

    // Pair each stop with the latest start of the same item.
    $open = []; $plays = [];
    foreach ($events as $e) {
        try { $t = new DateTimeImmutable($e['date']); } catch (Exception) { continue; }
        $t = $t->setTimezone($tz);
        if ((int) $t->format('Y') !== $year) continue;
        if ($e['type'] === 'VideoPlayback') { $open[$e['item']] = [$t, $e['name']]; continue; }
        if (!isset($open[$e['item']])) continue;
        [$start, $name] = $open[$e['item']];
        unset($open[$e['item']]);
        $secs = $t->getTimestamp() - $start->getTimestamp();
        $it = $items[$e['item']] ?? null;
        if ($it && $it['runtime'] > 0) $secs = min($secs, (int) ($it['runtime'] * 1.15));
        $secs = min($secs, WR_MAX_SECONDS);
        if ($secs < WR_MIN_SECONDS) continue;
        if ($it && !in_array($it['type'], ['Movie', 'Episode'], true)) continue;   // intros, trailers, clips
        [$title, $device] = wr_parse_name($e['name'] !== '' ? $e['name'] : $name);
        $plays[] = ['item' => $e['item'], 'start' => $start, 'secs' => $secs, 'title' => $title, 'device' => $device, 'meta' => $it];
    }

    $base = ['year' => $year, 'empty' => true, 'hours' => 0];
    if (!$plays) return $base;

    $total = 0; $shows = []; $movies = []; $genres = []; $days = []; $hoursOfDay = array_fill(0, 24, 0);
    $weekdays = array_fill(0, 7, 0); $months = []; $devices = []; $episodes = []; $movieIds = [];
    $lateNight = 0; $first = null; $bingeRuns = [];

    foreach ($plays as $p) {
        $s = $p['secs']; $total += $s; $m = $p['meta']; $start = $p['start'];
        $isEpisode = $m ? $m['type'] === 'Episode' : str_contains($p['title'], ' - ');
        $day = $start->format('Y-m-d');
        $days[$day]['secs'] = ($days[$day]['secs'] ?? 0) + $s;
        $label = $isEpisode ? (($m['series'] ?? '') ?: explode(' - ', $p['title'])[0]) : ($m['name'] ?? $p['title']);
        $days[$day]['titles'][$label] = true;
        $hoursOfDay[(int) $start->format('G')] += $s;
        $weekdays[(int) $start->format('w')] += $s;
        $months[$start->format('Y-m')] = ($months[$start->format('Y-m')] ?? 0) + $s;
        if ($p['device'] !== '') $devices[$p['device']] = ($devices[$p['device']] ?? 0) + $s;
        $h = (int) $start->format('G'); if ($h < 4) $lateNight++;
        if ($first === null) $first = $p;

        $genreSource = $m;
        if ($isEpisode) {
            $sid = $m['seriesId'] ?? '';
            $sname = ($m['series'] ?? '') ?: explode(' - ', $p['title'])[0];
            $key = $sid !== '' ? $sid : 'n:' . $sname;
            $shows[$key] ??= ['name' => $sname, 'id' => $sid, 'tag' => $items[$sid]['tag'] ?? '', 'secs' => 0, 'episodes' => []];
            $shows[$key]['secs'] += $s;
            $shows[$key]['episodes'][$p['item']] = true;
            $episodes[$p['item']] = true;
            $bingeRuns[$day . '|' . $key][$p['item']] = true;
            if ($sid !== '' && isset($items[$sid])) $genreSource = $items[$sid];
        } else {
            $key = $p['item'];
            $movies[$key] ??= ['name' => $m['name'] ?? $p['title'], 'id' => $m ? $m['id'] : '', 'tag' => $m['tag'] ?? '',
                               'year' => $m['year'] ?? 0, 'secs' => 0, 'plays' => 0];
            $movies[$key]['secs'] += $s; $movies[$key]['plays']++;
            $movieIds[$key] = true;
        }
        foreach (($genreSource['genres'] ?? []) as $g) $genres[$g] = ($genres[$g] ?? 0) + $s;
    }

    $hrs = fn(int $secs) => round($secs / 3600, 1);
    uasort($shows, fn($a, $b) => $b['secs'] <=> $a['secs']);
    uasort($movies, fn($a, $b) => $b['secs'] <=> $a['secs']);
    arsort($genres); arsort($months); arsort($devices);
    uasort($days, fn($a, $b) => $b['secs'] <=> $a['secs']);

    $topShows = array_map(fn($x) => ['name' => $x['name'], 'id' => $x['id'], 'tag' => $x['tag'], 'hours' => $hrs($x['secs']),
                                     'episodes' => count($x['episodes'])], array_slice(array_values($shows), 0, 5));
    $topMovies = array_map(fn($x) => ['name' => $x['name'], 'id' => $x['id'], 'tag' => $x['tag'], 'hours' => $hrs($x['secs']),
                                      'year' => $x['year'], 'plays' => $x['plays']], array_slice(array_values($movies), 0, 5));
    $topGenres = [];
    foreach (array_slice($genres, 0, 3, true) as $g => $secs) $topGenres[] = ['name' => $g, 'hours' => $hrs($secs)];

    $bestDayKey = array_key_first($days);
    $binge = null;
    foreach ($bingeRuns as $k => $eps) {
        if ($binge === null || count($eps) > $binge['episodes']) {
            [$d, $sk] = explode('|', $k, 2);
            $binge = ['show' => $shows[$sk]['name'] ?? '', 'date' => $d, 'episodes' => count($eps)];
        }
    }
    if ($binge && $binge['episodes'] < 2) $binge = null;

    $peak = array_search(max($hoursOfDay), $hoursOfDay, true);
    $persona = match (true) {
        $peak >= 22 || $peak < 4 => ['label' => 'Night Owl', 'line' => 'Your screen glows brightest after dark.'],
        $peak < 11              => ['label' => 'Early Riser', 'line' => 'Morning episodes with your coffee.'],
        $peak < 17              => ['label' => 'Afternoon Lounger', 'line' => 'Daytime is screen time.'],
        default                 => ['label' => 'Prime-Time Regular', 'line' => 'Dinner, then the good stuff.'],
    };
    $dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    $busiestMonth = array_key_first($months);

    return [
        'year' => $year, 'empty' => false,
        'hours' => $hrs($total), 'days' => round($total / 86400, 1), 'sessions' => count($plays),
        'movies' => count($movieIds), 'episodes' => count($episodes), 'shows' => count($shows),
        'topShows' => $topShows, 'topMovies' => $topMovies, 'topGenres' => $topGenres,
        'bestDay' => ['date' => $bestDayKey, 'hours' => $hrs($days[$bestDayKey]['secs']),
                      'titles' => array_slice(array_keys($days[$bestDayKey]['titles']), 0, 4)],
        'binge' => $binge,
        'persona' => $persona + ['peakHour' => $peak],
        'favDay' => $dayNames[array_search(max($weekdays), $weekdays, true)],
        'busiestMonth' => ['month' => $busiestMonth, 'hours' => $hrs($months[$busiestMonth])],
        'device' => array_key_first($devices) ?? '',
        'lateNight' => $lateNight,
        'first' => ['title' => $first['title'], 'date' => $first['start']->format('Y-m-d')],
    ];
}

// ---------------------------------------------------------------- theme music
//
// The soundtrack is the TV theme of the person's most-watched show that has one,
// from Plex's public TV-theme library (keyed by TheTVDB id; the same source
// Jellyfin's theme-song plugins use). There is no equivalent source for movies.
// Files are downloaded server-side once and served from wrapped/data/themes, so
// visitors' browsers never contact a third party.

const WR_THEME_SRC = 'https://tvthemes.plexapp.com/%d.mp3';
const WR_THEME_MAX_BYTES = 8 * 1024 * 1024;
const WR_THEME_RETRY = 7 * 86400;   // re-check shows with no theme after a week

/** GET an external https URL; body (string) or null. */
function wr_fetch_url(string $url, int $maxBytes = 1048576): ?string {
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_TIMEOUT => 15, CURLOPT_MAXFILESIZE => $maxBytes,
            CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2, CURLOPT_USERAGENT => 'm190-wrapped/1.0']);
        $out = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
    } else {
        $ctx = stream_context_create(['http' => ['timeout' => 15, 'ignore_errors' => true, 'user_agent' => 'm190-wrapped/1.0']]);
        $out = @file_get_contents($url, false, $ctx, 0, $maxBytes + 1);
        $status = 0;
        foreach ($http_response_header ?? [] as $h) if (preg_match('#^HTTP/\S+\s+(\d+)#', $h, $m)) $status = (int) $m[1];
    }
    if (!is_string($out) || $status !== 200 || strlen($out) > $maxBytes) return null;
    return $out;
}

/** TheTVDB id for a show: from Jellyfin if it is still in the library, else TVmaze by name. */
function wr_show_tvdb(array $show): int {
    if (($show['id'] ?? '') !== '' && wr_valid_id($show['id'])) {
        $r = jf_get('/Items', ['Ids' => $show['id'], 'Fields' => 'ProviderIds']);
        $tvdb = (int) ($r['data']['Items'][0]['ProviderIds']['Tvdb'] ?? 0);
        if ($tvdb > 0) return $tvdb;
    }
    if (($show['name'] ?? '') === '') return 0;
    $raw = wr_fetch_url('https://api.tvmaze.com/singlesearch/shows?q=' . rawurlencode(wr_cut($show['name'], 100)));
    $d = $raw ? json_decode($raw, true) : null;
    if (!is_array($d) || strcasecmp((string) ($d['name'] ?? ''), $show['name']) !== 0) return 0;
    return max(0, (int) ($d['externals']['thetvdb'] ?? 0));
}

function wr_theme_path(int $tvdb): string {
    return WR_DATA_DIR . '/themes/' . $tvdb . '.mp3';
}

/** Make sure the theme for $tvdb is cached locally; true if it is available. */
function wr_theme_cache(int $tvdb): bool {
    if ($tvdb <= 0) return false;
    $path = wr_theme_path($tvdb); $none = WR_DATA_DIR . '/themes/' . $tvdb . '.none';
    if (is_file($path) && filesize($path) > 0) return true;
    if (is_file($none) && time() - filemtime($none) < WR_THEME_RETRY) return false;
    if (!is_dir(dirname($path))) @mkdir(dirname($path), 0755, true);
    $mp3 = wr_fetch_url(sprintf(WR_THEME_SRC, $tvdb), WR_THEME_MAX_BYTES);
    // Accept only real MP3 data (ID3 tag or MPEG frame sync).
    if ($mp3 === null || !(str_starts_with($mp3, 'ID3') || (strlen($mp3) > 1 && ord($mp3[0]) === 0xFF && (ord($mp3[1]) & 0xE0) === 0xE0))) {
        @touch($none);
        return false;
    }
    return @file_put_contents($path, $mp3, LOCK_EX) !== false;
}

/** ['tvdb','name'] of the most-watched show with a theme song, or null. */
function wr_theme_for(array $topShows): ?array {
    foreach (array_slice($topShows, 0, 5) as $show) {
        $tvdb = wr_show_tvdb($show);
        if (wr_theme_cache($tvdb)) return ['tvdb' => $tvdb, 'name' => (string) $show['name']];
    }
    return null;
}
