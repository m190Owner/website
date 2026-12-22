<?php
declare(strict_types=1);

namespace MicroCoast;

// Only integers from the games' fixed palettes are public. The visitor digest
// and contribution clock stay in the private store.
function initial(string $game): array
{
    switch ($game) {
        case 'island':
            $grid = array_fill(0, 121, 0);
            foreach ([38, 48, 49, 50, 58, 59, 61, 62, 70, 71, 72, 82] as $i) {
                $grid[$i] = 1;
            }
            $grid[60] = 6;
            $grid[48] = 2;
            $grid[72] = 3;
            return ['tiles' => $grid, 'moves' => 0, 'recent' => []];
        case 'tree':
            return ['roots' => [0, 0, 0], 'visits' => 0, 'rings' => 0, 'recent' => []];
        case 'bottles':
            return ['messages' => [], 'sent' => 0];
        case 'aquarium':
            return ['school' => [], 'released' => 0];
        case 'tower':
            return ['floors' => '', 'height' => 0];
    }
    throw new \InvalidArgumentException('Unknown world.');
}

function allowedTile(array $grid, int $index, int $kind): bool
{
    if ($index < 0 || $index >= 121 || $kind < 1 || $kind > 5) return false;
    $old = $grid[$index];
    if ($old === 6 || $old === $kind) return false;
    if ($old !== 0) return true;
    if ($kind !== 1) return false;
    foreach ([-11, -1, 1, 11] as $step) {
        $j = $index + $step;
        if (abs($j % 11 - $index % 11) <= 1 && !empty($grid[$j])) return true;
    }
    return false;
}

function edit(array &$w, string $game, array $body, int $now, string $visitor): void
{
    $v = $body['value'] ?? null;
    if (!is_int($v)) throw new \InvalidArgumentException('Choose a valid item.');
    switch ($game) {
        case 'island':
            $i = $body['tile'] ?? null;
            if (!is_int($i) || !allowedTile($w['tiles'], $i, $v)) {
                throw new \InvalidArgumentException('Choose a different tile or material.');
            }
            if (($body['previous'] ?? null) !== $w['tiles'][$i]) {
                throw new \DomainException('Another visitor changed that tile. Refresh to see it.');
            }
            $w['tiles'][$i] = $v;
            $w['moves']++;
            $w['recent'] = array_slice(array_merge([[$i, $v]], $w['recent']), 0, 6);
            break;
        case 'tree':
            if ($v < 0 || $v > 2) throw new \InvalidArgumentException('Unknown resource.');
            $w['roots'][$v]++;
            $w['visits']++;
            $w['rings'] = min($w['roots']);
            $w['recent'] = array_slice(array_merge([$v], $w['recent']), 0, 12);
            break;
        case 'bottles':
            $seal = $body['seal'] ?? null;
            if ($v < 0 || $v >= 24 || !is_int($seal) || $seal < 0 || $seal > 5) {
                throw new \InvalidArgumentException('Choose a message and a seal.');
            }
            $w['sent']++;
            array_unshift($w['messages'], [$w['sent'], $v, $seal, intdiv($now, 86400)]);
            $w['messages'] = array_slice($w['messages'], 0, 64);
            break;
        case 'aquarium':
            // A feeding uses the same cooldown as sharing a fish. Preserve the
            // existing school and accept worlds written before feeding existed.
            if (($body['feed'] ?? false) === true) {
                if ($v < 0 || $v > 2) throw new \InvalidArgumentException('Unknown feeder.');
                if (($w['bloomEnd'] ?? 0) > $now) throw new \DomainException('The Sun Lantern is already visiting. Refresh the reef.');
                if (($w['mealEnd'] ?? 0) <= $now) {
                    $w['mealEnd'] = $now + 600;
                    $w['food'] = 0;
                }
                if ($w['food'] & (1 << $v)) throw new \DomainException('That feeder is full. Refresh the reef and try again.');
                $w['food'] |= 1 << $v;
                if ($w['food'] === 7) {
                    $w['bloomEnd'] = $now + 300;
                    $w['mealEnd'] = 0;
                    $w['food'] = 0;
                }
                break;
            }
            if ($v < 0 || $v > 65535) throw new \InvalidArgumentException('Unknown fish.');
            unset($w['school'][$visitor]);
            $w['school'] = [$visitor => $v] + array_slice($w['school'], 0, 23, true);
            $w['released']++;
            break;
        case 'tower':
            if ($v < 0 || $v > 0xffffff) throw new \InvalidArgumentException('Unknown design.');
            $decor = $body['decor'] ?? 0;
            if (!is_int($decor) || $decor < 0 || $decor > 255) throw new \InvalidArgumentException('Unknown interior.');
            $used = [];
            for ($i = 0; $i < 7; $i++) $used[($v >> (3 * $i)) & 7] = true;
            if (count($used) !== 7) throw new \InvalidArgumentException('Each room must be unique.');
            // Retain the old building and offset. A parallel byte per floor
            // stores lighting, furnishing, decoration and a resident.
            $w['decor'] ??= str_repeat('00', $w['height']);
            if (strlen($w['decor']) !== 2 * $w['height']) throw new \RuntimeException('Incomplete interior');
            $w['decor'] .= sprintf('%02x', $decor);
            $w['floors'] .= sprintf('%06x', $v);
            $w['height']++;
            break;
    }
}

function update(array &$store, string $game, string $visitor, int $now, ?array $body, int $floor = 0): array
{
    $next = $store['timers'][$visitor] ?? 0;
    if ($body !== null) {
        if ($next > $now) throw new \DomainException('This contribution is still on cooldown.');
        foreach ($store['timers'] as $key => $expiry) {
            if ($expiry <= $now) unset($store['timers'][$key]);
        }
        if (count($store['timers']) >= 20000) throw new \RuntimeException('Busy');
        edit($store['world'], $game, $body, $now, $visitor);
        $next = $game === 'island' ? (intdiv($now, 86400) + 1) * 86400 :
            $now + ($game === 'tree' ? 15 : 120);
        $store['timers'][$visitor] = $next;
    }
    $world = $store['world'];
    if ($game === 'aquarium') {
        $world['school'] = array_values($world['school']);
        $world['meal'] = max(0, ($world['mealEnd'] ?? 0) - $now);
        $world['food'] = $world['meal'] ? $world['food'] : 0;
        $world['bloom'] = max(0, ($world['bloomEnd'] ?? 0) - $now);
        unset($world['mealEnd'], $world['bloomEnd']);
    }
    if ($game === 'tower') {
        $height = $world['height'];
        if (strlen($world['floors']) !== 6 * $height) throw new \RuntimeException('Incomplete tower');
        $start = $floor && !$body ? max(0, min($height - 24, $floor - 12)) : max(0, $height - 24);
        $world['first'] = $start + 1;
        $world['floors'] = array_map('hexdec', str_split(substr($world['floors'], $start * 6, 144), 6));
        if (!$height) $world['floors'] = [];
        $world['decor'] = !isset($world['decor']) || !$height ? array_fill(0, count($world['floors']), 0) :
            array_map('hexdec', str_split(substr($world['decor'], $start * 2, 48), 2));
    }
    return ['game' => $game, 'world' => $world, 'wait' => max(0, $next - $now)];
}

// Separate lock file keeps the lock stable across atomic renames. An interrupted
// write leaves the previous snapshot intact. Never replace unreadable data.
function transact(string $dir, string $game, string $visitor, ?array $body, int $floor = 0): array
{
    $empty = initial($game);
    $path = $dir . '/' . $game . '.php';
    $prefix = "<?php exit; ?>\n";
    $lock = fopen($path . '.lock', 'c');
    if (!$lock || !flock($lock, $body === null ? LOCK_SH : LOCK_EX)) {
        throw new \RuntimeException('Busy');
    }
    try {
        $store = ['world' => $empty, 'timers' => []];
        if (is_file($path)) {
            $raw = file_get_contents($path);
            if ($raw === false || strpos($raw, $prefix) !== 0) throw new \RuntimeException('Read failed');
            $store = json_decode(substr($raw, strlen($prefix)), true, 16, JSON_THROW_ON_ERROR);
            if (!is_array($store['world'] ?? null) || !is_array($store['timers'] ?? null)) {
                throw new \RuntimeException('Invalid snapshot');
            }
        }
        $snapshot = update($store, $game, $visitor, time(), $body, $floor);
        if ($body !== null) {
            $data = $prefix . json_encode($store, JSON_THROW_ON_ERROR);
            $temp = $path . '.next.php';
            if (file_put_contents($temp, $data) !== strlen($data) || !rename($temp, $path)) {
                throw new \RuntimeException('Write failed');
            }
        }
        return $snapshot;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function serve(): void
{
    ini_set('display_errors', '0');
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: private, no-store');
    header('X-Content-Type-Options: nosniff');
    try {
        $game = $_GET['game'] ?? '';
        if (!is_string($game)) throw new \InvalidArgumentException('Unknown world.');
        $body = null;
        $post = $_SERVER['REQUEST_METHOD'] === 'POST';
        if ($post) {
            if (($_SERVER['HTTP_X_ARCADE'] ?? '') !== 'coast' ||
                ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'same-origin') !== 'same-origin' ||
                explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0] !== 'application/json') {
                throw new \InvalidArgumentException('Open this world in Micro Arcade.');
            }
            $raw = file_get_contents('php://input', false, null, 0, 513);
            $body = json_decode($raw ?: '', true, 4);
            if (!is_array($body) || strlen($raw) > 512) throw new \InvalidArgumentException('Invalid move.');
        } elseif ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            http_response_code(405);
            return;
        }
        if (!$post && $game === 'tower' && isset($_GET['height'])) {
            $view = transact(__DIR__ . '/data', 'tower', '', null);
            echo json_encode(['height' => $view['world']['height']]);
            return;
        }
        $id = $_COOKIE['m190coast'] ?? '';
        if (!is_string($id) || !preg_match('/^[a-f0-9]{32}$/D', $id)) {
            if ($post) throw new \InvalidArgumentException('Allow cookies and refresh to join the shared world.');
            $id = bin2hex(random_bytes(16));
            setcookie('m190coast', $id, [
                'expires' => time() + 86400 * 7, 'path' => '/arcade/',
                'httponly' => true, 'samesite' => 'Strict',
                'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
            ]);
        }
        $floor = filter_var($_GET['floor'] ?? 0, FILTER_VALIDATE_INT);
        echo json_encode(transact(__DIR__ . '/data', $game, hash('sha256', $game . $id), $body, max(0, (int)$floor)), JSON_THROW_ON_ERROR);
    } catch (\InvalidArgumentException | \DomainException $e) {
        http_response_code($e instanceof \DomainException ? 409 : 400);
        echo json_encode(['error' => $e->getMessage()]);
    } catch (\Throwable $e) {
        http_response_code(503);
        echo json_encode(['error' => 'The shared world is unavailable. Try refreshing shortly.']);
    }
}

if (PHP_SAPI !== 'cli') serve();
