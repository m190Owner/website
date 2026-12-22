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

function edit(array &$w, string $game, array $body, int $now): void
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
    }
}

function update(array &$store, string $game, string $visitor, int $now, ?array $body): array
{
    $next = $store['timers'][$visitor] ?? 0;
    if ($body !== null) {
        if ($next > $now) throw new \DomainException('This contribution is still on cooldown.');
        foreach ($store['timers'] as $key => $expiry) {
            if ($expiry <= $now) unset($store['timers'][$key]);
        }
        if (count($store['timers']) >= 20000) throw new \RuntimeException('Busy');
        edit($store['world'], $game, $body, $now);
        $next = $game === 'island' ? (intdiv($now, 86400) + 1) * 86400 :
            $now + ($game === 'tree' ? 15 : 120);
        $store['timers'][$visitor] = $next;
    }
    return ['game' => $game, 'world' => $store['world'], 'wait' => max(0, $next - $now)];
}

// Separate lock file keeps the lock stable across atomic renames. An interrupted
// write leaves the previous snapshot intact. Never replace unreadable data.
function transact(string $dir, string $game, string $visitor, ?array $body): array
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
        $snapshot = update($store, $game, $visitor, time(), $body);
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
        echo json_encode(transact(__DIR__ . '/data', $game, hash('sha256', $game . $id), $body), JSON_THROW_ON_ERROR);
    } catch (\InvalidArgumentException | \DomainException $e) {
        http_response_code($e instanceof \DomainException ? 409 : 400);
        echo json_encode(['error' => $e->getMessage()]);
    } catch (\Throwable $e) {
        http_response_code(503);
        echo json_encode(['error' => 'The shared world is unavailable. Try refreshing shortly.']);
    }
}

if (PHP_SAPI !== 'cli') serve();
