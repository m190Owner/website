<?php
// m190 Wrapped: sign in with your Jellyfin account, see your own year in review.
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/lib.php';

header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

if (!function_exists('e')) {
    function e(?string $s): string { return htmlspecialchars($s ?? '', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
}

wr_session_start();
$error = '';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $action = $_POST['action'] ?? '';
    if (!wr_csrf_ok()) {
        $error = 'Your session expired. Please try again.';
    } elseif ($action === 'logout') {
        $_SESSION = [];
        session_regenerate_id(true);
        header('Location: /wrapped/'); exit;
    } elseif ($action === 'login') {
        $username = is_string($_POST['username'] ?? null) ? $_POST['username'] : '';
        $password = is_string($_POST['password'] ?? null) ? $_POST['password'] : '';
        if (rateLimited('wrapped_login', 10, 120) || wr_login_locked($username)) {
            $error = 'Too many attempts. Please wait a few minutes and try again.';
        } elseif (!jf_configured()) {
            $error = 'Wrapped isn\'t set up yet.';
        } else {
            $r = wr_authenticate($username, $password);
            if (isset($r['id'])) {
                session_regenerate_id(true);
                $_SESSION['wr_uid'] = $r['id'];
                $_SESSION['wr_name'] = $r['name'];
                header('Location: /wrapped/'); exit;
            }
            if ($r['error'] === 'unreachable') {
                $error = 'The media server isn\'t answering right now. Please try again soon.';
            } else {
                wr_login_failed($username);
                $error = 'That username and password didn\'t work. Use the same ones you use for Jellyfin.';
            }
        }
    }
}

$user = wr_current_user();
$stats = $user ? wr_stats_for($user['id']) : null;
$csrf = wr_csrf_token();
$v = fn(string $f) => @filemtime(__DIR__ . '/assets/' . $f) ?: 1;
$month = fn(string $ym) => (new DateTimeImmutable($ym . '-01'))->format('F');
$niceDate = fn(string $d) => (new DateTimeImmutable($d))->format('j F');
$hourLabel = fn(int $h) => ($h % 12 ?: 12) . ($h < 12 ? 'am' : 'pm');
$num = fn($n) => rtrim(rtrim(number_format((float) $n, 1), '0'), '.');
?><!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>m190 Wrapped</title>
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#0b0614">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="stylesheet" href="/wrapped/assets/wrapped.css?v=<?= $v('wrapped.css') ?>">
</head>
<body class="<?= $user ? 'is-story' : 'is-login' ?>">

<?php if (!$user): ?>
<main class="login">
  <div class="login-card">
    <div class="brand"><span class="brand-m">m190</span> <span class="brand-w">Wrapped</span></div>
    <p class="login-lede">Your year on m190, all in one place. Sign in with your <strong>Jellyfin</strong> username and password.</p>
    <?php if ($error !== ''): ?><p class="login-error" role="alert"><?= e($error) ?></p><?php endif; ?>
    <form method="post" action="/wrapped/" autocomplete="on">
      <input type="hidden" name="csrf" value="<?= e($csrf) ?>">
      <input type="hidden" name="action" value="login">
      <label>Username<input name="username" autocomplete="username" required maxlength="128" autocapitalize="none" spellcheck="false"></label>
      <label>Password<input name="password" type="password" autocomplete="current-password" maxlength="1024"></label>
      <button type="submit">See my Wrapped</button>
    </form>
    <p class="login-note">Your password is checked by the m190 media server and never stored. Only you can see your Wrapped.</p>
  </div>
</main>

<?php else:
    $s = $stats;
    $slides = [];
    $first = e(explode(' ', $user['name'])[0] ?: $user['name']);
    if ($s['empty']) {
        $slides[] = ['g1', '<p class="kicker">m190 Wrapped ' . $s['year'] . '</p><h1>Hey ' . $first . '.</h1><p class="big-line">Nothing to wrap up yet.</p><p>Once you\'ve watched a few things on m190 this year, your Wrapped will fill itself in. Check back soon.</p><p><a class="cta" href="https://logansandivar.duckdns.org" rel="noopener">Open Jellyfin</a></p>'];
    } else {
        $slides[] = ['g1', '<p class="kicker">m190 Wrapped ' . $s['year'] . '</p><h1>Hey ' . $first . '.</h1><p class="big-line">Let\'s look back at your year on m190.</p>'
            . (!empty($s['theme']) ? '<p class="soundtrack">&#9835; Soundtrack: the <b>' . e($s['theme']['name']) . '</b> theme. Sound on.</p>' : '')
            . '<p class="hint">Tap to continue</p>'];
        $slides[] = ['g2', '<p class="kicker">You watched</p><p class="mega">' . $num($s['hours']) . '</p><p class="mega-unit">hours</p>'
            . '<p>That\'s <strong>' . $num($s['days']) . ' days</strong> of non-stop screen time.</p>'
            . '<ul class="chips"><li><b>' . $s['episodes'] . '</b> episodes</li><li><b>' . $s['shows'] . '</b> shows</li><li><b>' . $s['movies'] . '</b> movies</li></ul>'];
        $tile = fn(string $name, string $cls) => '<span class="' . $cls . ' blank" aria-hidden="true">'
            . e(strtoupper(wr_cut(preg_replace('/^(the|a|an)\s+/i', '', $name), 1))) . '</span>';
        if ($s['topShows']) {
            $t = $s['topShows'][0];
            $img = wr_poster($t['id'], $t['tag'], 720);
            $slides[] = ['g3', '<p class="kicker">Your #1 show</p>' . ($img ? '<img class="poster hero" src="' . e($img) . '" alt="">' : $tile($t['name'], 'poster hero'))
                . '<h2>' . e($t['name']) . '</h2><p><strong>' . $t['episodes'] . '</strong> episodes · <strong>' . $num($t['hours']) . '</strong> hours</p>'];
        }
        if (count($s['topShows']) > 1) {
            $rows = '';
            foreach ($s['topShows'] as $i => $t) {
                $img = wr_poster($t['id'], $t['tag'], 180);
                $rows .= '<li><span class="rank">' . ($i + 1) . '</span>' . ($img ? '<img class="thumb" src="' . e($img) . '" alt="">' : $tile($t['name'], 'thumb'))
                    . '<span class="row-text"><b>' . e($t['name']) . '</b><small>' . $t['episodes'] . ' episodes · ' . $num($t['hours']) . ' h</small></span></li>';
            }
            $slides[] = ['g4', '<p class="kicker">Your top shows</p><ol class="ranks">' . $rows . '</ol>'];
        }
        if ($s['topMovies']) {
            $rows = '';
            foreach ($s['topMovies'] as $i => $t) {
                $img = wr_poster($t['id'], $t['tag'], 180);
                $rows .= '<li><span class="rank">' . ($i + 1) . '</span>' . ($img ? '<img class="thumb" src="' . e($img) . '" alt="">' : $tile($t['name'], 'thumb'))
                    . '<span class="row-text"><b>' . e($t['name']) . '</b><small>' . ($t['year'] ? $t['year'] . ' · ' : '') . ($t['plays'] > 1 ? 'watched ' . $t['plays'] . ' times' : $num($t['hours']) . ' h') . '</small></span></li>';
            }
            $slides[] = ['g5', '<p class="kicker">' . ($s['movies'] === 1 ? 'Your movie' : 'Your top movies') . '</p><ol class="ranks">' . $rows . '</ol>'];
        }
        if ($s['topGenres']) {
            $max = max(array_column($s['topGenres'], 'hours')) ?: 1; $bars = '';
            foreach ($s['topGenres'] as $g) $bars .= '<li><span>' . e($g['name']) . '</span><i style="--w:' . round($g['hours'] / $max * 100) . '%"></i><small>' . $num($g['hours']) . ' h</small></li>';
            $slides[] = ['g6', '<p class="kicker">Your genres</p><h2>' . e($s['topGenres'][0]['name']) . ' was your thing.</h2><ul class="bars">' . $bars . '</ul>'];
        }
        if ($s['binge']) {
            $b = $s['binge'];
            $slides[] = ['g7', '<p class="kicker">Binge of the year</p><p class="mega">' . $b['episodes'] . '</p><p class="mega-unit">episodes of ' . e($b['show']) . '</p><p>…all on <strong>' . e($niceDate($b['date'])) . '</strong>. No judgement.</p>'];
        }
        $bd = $s['bestDay'];
        $slides[] = ['g8', '<p class="kicker">Your biggest day</p><h2>' . e($niceDate($bd['date'])) . '</h2><p><strong>' . $num($bd['hours']) . ' hours</strong> of ' . e(implode(', ', $bd['titles'])) . '.</p>'
            . '<p>Your busiest month was <strong>' . e($month($s['busiestMonth']['month'])) . '</strong>.</p>'];
        $p = $s['persona'];
        $slides[] = ['g9', '<p class="kicker">Your viewing personality</p><h1 class="persona">' . e($p['label']) . '</h1><p class="big-line">' . e($p['line']) . '</p>'
            . '<ul class="chips"><li>Peak time <b>' . $hourLabel((int) $p['peakHour']) . '</b></li><li>Favourite day <b>' . e($s['favDay']) . '</b></li>'
            . ($s['lateNight'] ? '<li><b>' . $s['lateNight'] . '</b> after-midnight ' . ($s['lateNight'] === 1 ? 'watch' : 'watches') . '</li>' : '') . '</ul>'];
        $slides[] = ['g10', '<p class="kicker">Where it started</p><p>Your first watch on m190 this year was</p><h2>' . e($s['first']['title']) . '</h2><p>on <strong>' . e($niceDate($s['first']['date'])) . '</strong>.</p>'];
        $top3 = ''; foreach (array_slice($s['topShows'], 0, 3) as $i => $t) $top3 .= '<li>' . ($i + 1) . '. ' . e($t['name']) . '</li>';
        $topM = ''; foreach (array_slice($s['topMovies'], 0, 3) as $i => $t) $topM .= '<li>' . ($i + 1) . '. ' . e($t['name']) . '</li>';
        $slides[] = ['g11 summary', '<div class="card-sum"><div class="brand small"><span class="brand-m">m190</span> <span class="brand-w">Wrapped ' . $s['year'] . '</span></div>'
            . '<p class="sum-name">' . e($user['name']) . '</p>'
            . '<div class="sum-grid"><div><small>Hours</small><b>' . $num($s['hours']) . '</b></div><div><small>Episodes</small><b>' . $s['episodes'] . '</b></div>'
            . '<div><small>Movies</small><b>' . $s['movies'] . '</b></div><div><small>Personality</small><b class="sm">' . e($p['label']) . '</b></div></div>'
            . ($top3 ? '<div class="sum-col"><small>Top shows</small><ol>' . $top3 . '</ol></div>' : '')
            . ($topM ? '<div class="sum-col"><small>Top movies</small><ol>' . $topM . '</ol></div>' : '')
            . ($s['topGenres'] ? '<p class="sum-genre">Top genre <b>' . e($s['topGenres'][0]['name']) . '</b></p>' : '')
            . '</div><p class="hint">Screenshot this to share it</p>'];
    }
?>
<main class="story" id="story" aria-live="polite">
  <div class="progress"><?php foreach ($slides as $i => $_) echo '<span><i></i></span>'; ?></div>
  <form method="post" action="/wrapped/" class="signout">
    <input type="hidden" name="csrf" value="<?= e($csrf) ?>"><input type="hidden" name="action" value="logout">
    <button type="submit" aria-label="Sign out">Sign out</button>
  </form>
  <?php if (!empty($s['theme'])): ?>
  <audio id="theme" src="/wrapped/theme.php?v=<?= (int) $s['theme']['tvdb'] ?>" preload="auto" loop></audio>
  <button class="sound" id="sound" type="button" aria-pressed="false" aria-label="Play music" title="<?= e($s['theme']['name']) ?> theme">&#9834; Play music</button>
  <?php endif; ?>
  <?php foreach ($slides as $i => [$cls, $html]): ?>
  <section class="slide <?= e($cls) ?><?= $i === 0 ? ' active' : '' ?>" aria-roledescription="slide" aria-label="<?= $i + 1 ?> of <?= count($slides) ?>">
    <div class="slide-inner"><?= $html ?></div>
  </section>
  <?php endforeach; ?>
  <button class="nav prev" type="button" aria-label="Previous"></button>
  <button class="nav next" type="button" aria-label="Next"></button>
</main>
<script src="/wrapped/assets/wrapped.js?v=<?= $v('wrapped.js') ?>" defer></script>
<?php endif; ?>
</body>
</html>
