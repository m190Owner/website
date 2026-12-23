<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
require dirname(__DIR__) . '/multiverse/sky.php';
use function Multiverse\{db, exchange};

function check(bool $pass, string $message): void {
    if (!$pass) throw new RuntimeException($message);
}
function reject(callable $request): void {
    try { $request(); } catch (InvalidArgumentException $e) { return; }
    throw new RuntimeException('Accepted invalid request');
}

$db = db(':memory:');
$call = fn(string $id, array $body, int $offset=0) => exchange($db,$id,$body,1700000000+$offset);
$score = ['room'=>1,'maps'=>5,'games'=>3,'badges'=>1,'sync'=>9];
$first = $call('one',$score);
check($first['me']['charge']===8 && $first['total']===1,'energy from stamps, games and badges');
$second = $call('one',$score+['op'=>'build','project'=>2]);
check($second['me']['charge']===7 && $second['stats']['build2']===1,'charge once, spend once');
$other = $call('two',['room'=>2,'sync'=>5]);
check($other['stats']['sync']===13 && $other['stats']['power']===8,'shared discoveries');
check($other['active']===2 && $other['stars'][0]['maps']===5 && !isset($other['stars'][0]['token']),'privacy');
reject(fn()=>$call('two',['op'=>'build','project'=>1]));
reject(fn()=>$call('one',['op'=>'build','project'=>3,'maps'=>8191]));
check($call('one',[])['me']['charge']===7,'rollback after invalid upgrade');

$trail = ['op'=>'ghost','path'=>[[0,0],[42,79],[800,450]],'room'=>10];
$call('one',$trail);
reject(fn()=>$call('one',$trail,2));
reject(fn()=>$call('one',array_replace($trail,['path'=>[[42,1],[43,1],[801,0]]]),20));
$echoes = $call('two',['room'=>10]);
check(count($echoes['trails'])===1 && !isset($echoes['trails'][0]['owner']),'anonymous traces');
check(!isset($call('one',[])['trails']),'no traces outside room');

$page = ['title'=>'Moon island','copy'=>'Ten lights','game'=>1,'link'=>2,'art'=>5];
$post = ['room'=>13,'op'=>'publish','site'=>['theme'=>3,'pages'=>[$page,$page,$page]]];
$bad = $post;
$bad['site']['pages'][1]['copy']='<b>HTML</b>';
reject(fn()=>$call('one',$bad));
$bad['site']['pages'][1]['copy']=str_repeat('a',441);
reject(fn()=>$call('one',$bad));
$call('one',$post);
reject(fn()=>$call('one',$post,1));
check(count($call('two',['room'=>13,'op'=>'unpublish'])['sites'])===1,'separate ownership');
check(count($call('one',['room'=>13,'op'=>'unpublish'])['sites'])===0,'withdraw publication');
for($i=0;$i<96;$i++) $call('guest'.$i,[],95);
$sector = $call('one',['page'=>1],95);
check(count($sector['stars'])===2 && $sector['stars'][0]['id']===97 && $sector['active']===97,'paged sky and active window');
echo "PASS shared sky, builds, privacy, ghost paths, pocket sites and rollback\n";
