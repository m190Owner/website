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

$tank = store('aquarium');
refuses(fn() => update($tank, 'aquarium', 'a', 0, ['value' => 65536]));
update($tank, 'aquarium', 'a', 1, ['value' => 109]);
refuses(fn() => update($tank, 'aquarium', 'a', 120, ['value' => 220]));
$school = update($tank, 'aquarium', 'a', 121, ['value' => 0])['world']['school'];
ensure($school === [0], 'One fish per browser including a zero genome');
for ($i = 1; $i <= 32; $i++) {
    $school = update($tank, 'aquarium', 'v' . $i, 122, ['value' => $i])['world']['school'];
}
ensure($school === range(32, 9), 'Latest 24 fish, no visitor keys');
$feed = fn(int $i) => ['feed' => true, 'value' => $i];
refuses(fn() => update($tank, 'aquarium', 'new', 125, $feed(3)));
$firstMeal = update($tank, 'aquarium', 'new', 125, $feed(2))['world'];
ensure($firstMeal['meal'] === 600 && $firstMeal['food'] === 4, 'Feeding window starts on first contribution');
refuses(fn() => update($tank, 'aquarium', 'new', 130, $feed(1)));
ensure(update($tank, 'aquarium', 'guest', 725, null)['world']['food'] === 0, 'Old food expires');
foreach ([0, 1, 2] as $i => $slot) {
    $result = update($tank, 'aquarium', 'helper' . $i, 800 + $i, $feed($slot))['world'];
    ensure($result['school'] === $school, 'Feeding never evicts fish');
    if (!$i) refuses(fn() => update($tank, 'aquarium', 'helper1', 800, $feed(0)));
    ensure($result['bloom'] === ($i === 2 ? 300 : 0), 'All three feeders required');
}
refuses(fn() => update($tank, 'aquarium', 'guest', 803, $feed(2)));
ensure(update($tank, 'aquarium', 'guest', 1103, null)['world']['bloom'] === 0, 'Bonus fish leaves after five minutes');
echo "PASS shared aquarium capacity, privacy and twin replacement\n";

$tower = store('tower');
refuses(fn() => update($tower, 'tower', 'a', 1, ['value' => 0]));
refuses(fn() => update($tower, 'tower', 'a', 1, ['value' => 1 << 24]));
$floors = [];
for ($i = 0; $i < 71; $i++) {
    $code = ($i % 8) << 21;
    for ($b = 0; $b < 7; $b++) $code |= (($b + intdiv($i, 8)) % 8) << (3 * $b);
    $floors[] = $code;
    $roof = update($tower, 'tower', 'a', 120 * $i, ['value' => $code, 'decor' => ($i * 113) % 256])['world'];
    if ($i < 12) unset($tower['world']['decor']); // Existing tower without interior data.
    ensure(end($roof['floors']) === $code && $roof['height'] === $i + 1, 'Latest floor visible');
}
foreach (range(1, 71) as $floor) {
    $view = update($tower, 'tower', 'b', 9999, null, $floor)['world'];
    ensure(count($view['floors']) === 24 && $view['floors'][$floor - $view['first']] === $floors[$floor - 1], 'Floor lookup');
    ensure($view['decor'][$floor - $view['first']] === ($floor <= 12 ? 0 : (($floor - 1) * 113) % 256), 'Interiors match floor offsets and backfill legacy designs');
}
refuses(fn() => update($tower, 'tower', 'guest', 9999, ['value' => $floors[0], 'decor' => 256]));
refuses(fn() => update($tower, 'tower', 'guest', 9999, ['value' => $floors[0], 'decor' => '4']));
echo "PASS public floor validation, elevator windows and ordering\n";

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
