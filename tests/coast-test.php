<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
require dirname(__DIR__) . '/arcade/coast.php';
use function MicroCoast\{initial, update, transact};

function ensure(bool $condition, string $label): void
{
    if (!$condition) throw new RuntimeException($label);
}
function refuses(callable $fn): void
{
    try { $fn(); }
    catch (InvalidArgumentException | DomainException $e) { return; }
    throw new RuntimeException('Unexpected move accepted');
}
function store(string $game): array
{
    return ['world' => initial($game), 'timers' => []];
}

$island = store('island');
$first = ['tile' => 49, 'previous' => 1, 'value' => 4];
$next = ['tile' => 50, 'previous' => 1, 'value' => 5];
$state = update($island, 'island', 'one', 86398, $first);
ensure($state['wait'] === 2, 'Countdown to UTC midnight');
ensure(!isset($state['timers']), 'No timer keys should be published');
refuses(fn() => update($island, 'island', 'one', 86399, $next));
refuses(fn() => update($island, 'island', 'two', 86399, ['tile' => 49, 'previous' => 1, 'value' => 3]));
refuses(fn() => update($island, 'island', 'two', 86399, ['tile' => 60, 'previous' => 6, 'value' => 2]));
refuses(fn() => update($island, 'island', 'two', 86399, ['tile' => 0, 'previous' => 0, 'value' => 1]));
ensure(update($island, 'island', 'one', 86400, $next)['world']['moves'] === 2, 'Next day');
ensure(update($island, 'island', 'two', 86400, null)['world']['tiles'][49] === 4, 'Shared tile');
echo "PASS one daily island edit, protected beacon and concurrent edits\n";

$bottles = store('bottles');
refuses(fn() => update($bottles, 'bottles', 'one', 1, ['value' => 'hello', 'seal' => 0]));
refuses(fn() => update($bottles, 'bottles', 'one', 1, ['value' => 24, 'seal' => 0]));
for ($i = 0; $i < 80; $i++) {
    $state = update($bottles, 'bottles', 'one', $i * 120, ['value' => $i % 24, 'seal' => $i % 6]);
}
ensure(count($state['world']['messages']) === 64 && $state['world']['messages'][0][0] === 80, 'Bounded inbox');
refuses(fn() => update($bottles, 'bottles', 'one', 79 * 120 + 119, ['value' => 0, 'seal' => 0]));
echo "PASS preset messages only, mailbox order, rate and size limits\n";

$dir = sys_get_temp_dir() . '/coast-' . bin2hex(random_bytes(8));
mkdir($dir, 0700);
try {
    foreach ([0, 2, 1] as $i) {
        $state = transact($dir, 'tree', 'player' . $i, ['value' => $i]);
        ensure($state['wait'] === 15, 'Gift rest');
    }
    $w = transact($dir, 'tree', 'four', null)['world'];
    ensure($w['rings'] === 1 && $w['visits'] === 3, 'Balanced growth');
    refuses(fn() => transact($dir, 'tree', 'player1', ['value' => 0]));
    refuses(fn() => transact($dir, 'tree', 'four', ['value' => 3]));
    file_put_contents($dir . '/tree.php', 'incomplete');
    try { transact($dir, 'tree', 'four', ['value' => 0]); }
    catch (RuntimeException $e) {}
    ensure(file_get_contents($dir . '/tree.php') === 'incomplete', 'Preserve damaged snapshot');
    echo "PASS shared tree growth, cooldown and fail-closed storage\n";
} finally {
    foreach (['tree.php', 'tree.php.lock', 'tree.php.next.php'] as $name) {
        if (file_exists($dir . '/' . $name)) unlink($dir . '/' . $name);
    }
    rmdir($dir);
}
