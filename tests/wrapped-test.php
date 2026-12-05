<?php
// CLI only; exercises the pure Wrapped stats code with synthetic events. No network, no real data.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require __DIR__ . '/../wrapped/lib.php';
function check(bool $ok, string $message): void { if (!$ok) throw new RuntimeException('FAIL: ' . $message); }

// Pacific/Auckland is UTC+13 in December, so 08:00Z = 21:00 local.
$ev = fn(string $type, string $item, string $date, string $name = 'x is playing T on Firefox') =>
    ['type' => $type === 'start' ? 'VideoPlayback' : 'VideoPlaybackStopped', 'item' => $item, 'date' => $date, 'name' => $name];
$S = str_repeat('a', 32); $E1 = str_repeat('1', 32); $E2 = str_repeat('2', 32); $E3 = str_repeat('3', 32);
$M = str_repeat('b', 32); $INTRO = str_repeat('c', 32); $GONE = str_repeat('d', 32); $OLD = str_repeat('e', 32);
$items = [
    $S  => ['id' => $S, 'type' => 'Series', 'name' => 'Monk', 'series' => '', 'seriesId' => '', 'year' => 2002, 'runtime' => 0, 'genres' => ['Mystery', 'Comedy'], 'tag' => 't1'],
    $E1 => ['id' => $E1, 'type' => 'Episode', 'name' => 'Pilot', 'series' => 'Monk', 'seriesId' => $S, 'year' => 2002, 'runtime' => 2700, 'genres' => [], 'tag' => ''],
    $E2 => ['id' => $E2, 'type' => 'Episode', 'name' => 'Two', 'series' => 'Monk', 'seriesId' => $S, 'year' => 2002, 'runtime' => 2700, 'genres' => [], 'tag' => ''],
    $E3 => ['id' => $E3, 'type' => 'Episode', 'name' => 'Three', 'series' => 'Monk', 'seriesId' => $S, 'year' => 2002, 'runtime' => 2700, 'genres' => [], 'tag' => ''],
    $M  => ['id' => $M, 'type' => 'Movie', 'name' => 'Interstellar', 'series' => '', 'seriesId' => '', 'year' => 2014, 'runtime' => 7200, 'genres' => ['Science Fiction'], 'tag' => 't2'],
    $INTRO => ['id' => $INTRO, 'type' => 'Video', 'name' => 'M190 Cinema', 'series' => '', 'seriesId' => '', 'year' => 0, 'runtime' => 900, 'genres' => [], 'tag' => ''],
];
$events = [
    // three Monk episodes back to back on 1 Dec evening (a binge); E1 has a duplicate start
    $ev('start', $E1, '2026-12-01T07:55:00Z'), $ev('start', $E1, '2026-12-01T08:00:00Z'), $ev('stop', $E1, '2026-12-01T08:45:00Z', 'x has finished playing Monk - Pilot on Firefox'),
    $ev('start', $E2, '2026-12-01T08:50:00Z'), $ev('stop', $E2, '2026-12-01T09:35:00Z'),
    $ev('start', $E3, '2026-12-01T09:40:00Z'), $ev('stop', $E3, '2026-12-01T10:25:00Z'),
    // movie after midnight local (11:30Z = 00:30 next day), runs long: capped at 1.15 x runtime
    $ev('start', $M, '2026-12-01T11:30:00Z'), $ev('stop', $M, '2026-12-01T15:00:00Z', 'x has finished playing Interstellar on Chrome'),
    // a 10-minute intro clip: excluded by type
    $ev('start', $INTRO, '2026-12-02T08:00:00Z'), $ev('stop', $INTRO, '2026-12-02T08:10:00Z'),
    // a deleted episode (no metadata): counted from the log text
    $ev('start', $GONE, '2026-12-03T08:00:00Z'), $ev('stop', $GONE, '2026-12-03T08:40:00Z', 'x has finished playing Lioness - Episode 4 on Chrome'),
    // start with no stop, stop with no start, a 30-second misclick: all ignored
    $ev('start', $E2, '2026-12-04T08:00:00Z'), $ev('stop', $E3, '2026-12-05T08:00:00Z'),
    $ev('start', $M, '2026-12-06T08:00:00Z'), $ev('stop', $M, '2026-12-06T08:00:30Z'),
    // last year: excluded
    $ev('start', $OLD, '2025-12-01T08:00:00Z'), $ev('stop', $OLD, '2025-12-01T09:00:00Z'),
];

$s = wr_compute($events, $items, 2026);
check($s['empty'] === false, 'has data');
check($s['episodes'] === 4 && $s['shows'] === 2 && $s['movies'] === 1, 'counts: 4 episodes, 2 shows, 1 movie (got ' . json_encode([$s['episodes'], $s['shows'], $s['movies']]) . ')');
// 45+45+45 min Monk + 138 min Interstellar (capped) + 40 min Lioness = 313 min
check(abs($s['hours'] - round(313 / 60, 1)) < 0.01, 'total hours with cap and duplicate start (got ' . $s['hours'] . ')');
check($s['topShows'][0]['name'] === 'Monk' && $s['topShows'][0]['episodes'] === 3 && $s['topShows'][0]['tag'] === 't1', 'top show is Monk with series poster');
check($s['topShows'][1]['name'] === 'Lioness', 'deleted show still counted from log text');
check($s['topMovies'][0]['name'] === 'Interstellar' && $s['topMovies'][0]['plays'] === 1, 'movie counted once');
check($s['binge'] === ['show' => 'Monk', 'date' => '2026-12-01', 'episodes' => 3], 'binge detected: ' . json_encode($s['binge']));
check($s['lateNight'] === 1, 'one after-midnight play');
check($s['topGenres'][0]['name'] === 'Science Fiction', 'genre hours use series genres for episodes: ' . json_encode($s['topGenres']));
check($s['first']['title'] === 'Monk - Pilot' && $s['first']['date'] === '2026-12-01', 'first watch');
check($s['device'] === 'Chrome' || $s['device'] === 'Firefox', 'device recorded');
check(wr_compute([], $items, 2026)['empty'] === true, 'no plays -> empty');
check(wr_parse_name('Monique is playing Dexter: Resurrection - Panic Attack on Firefox') === ['Dexter: Resurrection - Panic Attack', 'Firefox'], 'name parsing');
check(!wr_valid_id('../../etc') && wr_valid_id($S), 'id validation');
echo "PASS: pairing, caps, duplicates, exclusions, deleted items, binge, genres, year filter, parsing\n";
