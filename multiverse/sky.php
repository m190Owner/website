<?php
declare(strict_types=1);
namespace Multiverse;
use PDO;
use InvalidArgumentException as Invalid;

// No IP addresses, account data, referrers or arbitrary URLs are stored.
function db(string $path): PDO {
    $db = new PDO('sqlite:' . $path, null, null, [
        PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC
    ]);
    $db->exec("PRAGMA busy_timeout=4000;
    CREATE TABLE IF NOT EXISTS stars (
        id INTEGER PRIMARY KEY, token TEXT UNIQUE, born INTEGER, seen INTEGER, maps INTEGER DEFAULT 0,
        badges INTEGER DEFAULT 0, games INTEGER DEFAULT 0, charge INTEGER DEFAULT 0, built INTEGER DEFAULT 0,
        ghost INTEGER DEFAULT 0, post INTEGER DEFAULT 0, scene INTEGER DEFAULT 0, sync INTEGER DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS active ON stars(seen);
    CREATE TABLE IF NOT EXISTS stats (k TEXT PRIMARY KEY, v INTEGER);
    CREATE TABLE IF NOT EXISTS traces (id INTEGER PRIMARY KEY AUTOINCREMENT, day INTEGER, path TEXT);
    CREATE TABLE IF NOT EXISTS sites (id INTEGER PRIMARY KEY, owner INTEGER UNIQUE, body TEXT, updated INTEGER);
    CREATE TABLE IF NOT EXISTS bells (id INTEGER PRIMARY KEY, room INTEGER, moment INTEGER);
    ");
    return $db;
}
function query(PDO $db, string $sql, array $params=[]): \PDOStatement {
    $s = $db->prepare($sql);
    $s->execute($params);
    return $s;
}
function number($v, int $max): int {
    if (!is_int($v) || $v<0 || $v>$max) throw new Invalid('Invalid number.');
    return $v;
}
function bump(PDO $db,string $k,int $delta=1):void {
    query($db,'INSERT INTO stats(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=v+excluded.v',[$k,$delta]);
}
function plain($str,int $size):string {
    if (!is_string($str) || strlen($str)>$size || preg_match('/[<>\x00-\x1F\x7F]/u',$str)) throw new Invalid('Use short plain text without markup.');
    return trim($str);
}
function site($v):array {
    if (!is_array($v) || !is_array($v['pages']??null) || count($v['pages'])!==3) throw new Invalid('Three pages required.');
    $pages=[];
    foreach ($v['pages'] as $p) {
        $title=plain($p['title']??null,72);
        if ($title==='') throw new Invalid('Add a title to each page.');
        $pages[]=['title'=>$title,'copy'=>plain($p['copy']??null,440),'art'=>number($p['art']??null,12),
            'link'=>number($p['link']??null,2),'game'=>number($p['game']??null,2)];
    }
    return ['pages'=>$pages,'theme'=>number($v['theme']??null,4),'neighbor'=>number($v['neighbor']??0,1000000000)];
}
function trace($points):array {
    if (!is_array($points)||count($points)<3||count($points)>96) throw new Invalid('Draw a longer path.');
    $clean=[];
    foreach($points as $p) {
        if (!is_array($p)) throw new Invalid('Invalid path.');
        $clean[]=[number($p[0]??null,800),number($p[1]??null,450)];
    }
    return $clean;
}
function exchange(PDO $db,string $token,array $req,int $now):array {
    $db->exec('BEGIN IMMEDIATE');
    try {
        $op=$req['op']??'view';
        $s=query($db,'SELECT * FROM stars WHERE token=?',[$token])->fetch();
        if (!$s){
            query($db,'INSERT INTO stars(token,born,seen) VALUES(?,?,?)',[$token,$now,$now]);
            $s=query($db,'SELECT * FROM stars WHERE token=?',[$token])->fetch();
        }
        $id=(int)$s['id'];
        $room=number($req['room']??0,13);
        $visits=number($req['maps']??0,8191);
        $badges=number($req['badges']??0,10000);
        $games=number($req['games']??0,10000);
        $sync=number($req['sync']??0,63);
        $gain=max(0,$badges-$s['badges'])*3+max(0,$games-$s['games'])+
            substr_count(decbin($visits & ~$s['maps']),'1');
        if ($gain) bump($db,'power',$gain);
        if ($s['scene']!=$room || $s['seen']<$now-180) {
            bump($db,'room'.$room);
            query($db,'INSERT INTO bells(room,moment) VALUES(?,?)',[$room,$now]);
            $latest=(int)$db->lastInsertId();
            query($db,'DELETE FROM bells WHERE id<=?',[$latest-24]);
        }
        query($db,'UPDATE stars SET seen=?,scene=?,maps=maps|?,badges=max(badges,CAST(? AS INTEGER)),games=max(games,CAST(? AS INTEGER)),charge=charge+?,sync=sync|? WHERE id=?',
            [$now,$room,$visits,$badges,$games,$gain,$sync,$id]);
        if ($sync) query($db,"INSERT INTO stats(k,v) VALUES('sync',?) ON CONFLICT(k) DO UPDATE SET v=v|excluded.v",[$sync]);
        if ($op==='build') {
            $project=number($req['project']??null,2);
            if ($s['charge']+$gain<=0) throw new Invalid('Find a new stamp or play an arcade game to earn energy.');
            bump($db,'build'.$project);
            query($db,'UPDATE stars SET charge=charge-1,built=built+1 WHERE id=?',[$id]);
        } elseif ($op==='ghost') {
            if ($s['ghost']>$now-10) throw new Invalid('Wait ten seconds between trails.');
            $path=trace($req['path']??null);
            query($db,'INSERT INTO traces(day,path) VALUES(?,?)',[intdiv($now,86400),json_encode($path)]);
            $latest=(int)$db->lastInsertId();
            query($db,'DELETE FROM traces WHERE id<=?',[$latest-256]);
            query($db,'UPDATE stars SET ghost=? WHERE id=?',[$now,$id]);
        } elseif ($op==='publish') {
            if ($s['post']>$now-10) throw new Invalid('Please wait ten seconds between updates.');
            $body=site($req['site']??null);
            query($db,'INSERT INTO sites(id,owner,body,updated) VALUES(?,?,?,?) ON CONFLICT(owner) DO UPDATE SET body=excluded.body,updated=excluded.updated',[$id,$id,json_encode($body),$now]);
            query($db,'UPDATE stars SET post=? WHERE id=?',[$now,$id]);
        } elseif ($op==='unpublish') {
            query($db,'DELETE FROM sites WHERE owner=?',[$id]);
        } elseif ($op!=='view') throw new Invalid('Unknown action.');
        $me=query($db,'SELECT id,born,charge,built FROM stars WHERE id=?',[$id])->fetch();
        $total=(int)$db->query('SELECT max(id) FROM stars')->fetchColumn();
        $page=min(intdiv($total-1,96),number($req['page']??intdiv($id-1,96),10000000));
        $stars=query($db,'SELECT id,maps,badges,games,born FROM stars WHERE id>? ORDER BY id LIMIT 96',[$page*96])->fetchAll();
        $stats=$db->query('SELECT k,v FROM stats')->fetchAll(PDO::FETCH_KEY_PAIR);
        $active=query($db,'SELECT count(*) FROM stars WHERE seen>?',[$now-75])->fetchColumn();
        $events=$db->query('SELECT room,moment FROM bells ORDER BY id DESC LIMIT 12')->fetchAll();
        $result=compact('me','total','page','stars','stats','active','events','now');
        if ($room===10) {
            $trails=$db->query('SELECT id,day,path FROM traces ORDER BY id DESC LIMIT 256')->fetchAll();
            foreach($trails as &$tr) $tr['path']=json_decode($tr['path'],true);
            $result['trails']=$trails;
        }
        if ($room===13) {
            $siteId=number($req['siteId']??0,1000000000);
            $sites=query($db,'SELECT id,body FROM sites WHERE id=? OR id=? OR id IN (SELECT id FROM sites ORDER BY updated DESC LIMIT 48) ORDER BY updated DESC',[$siteId,$id])->fetchAll();
            foreach($sites as &$row) $row['body']=json_decode($row['body'],true);
            $result['sites']=$sites;
        }
        $db->exec('COMMIT');
        return $result;
    } catch (\Throwable $e) {
        $db->exec('ROLLBACK');
        throw $e;
    }
}
function serve():void {
    ini_set('display_errors','0');
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    try {
        $db=db(__DIR__.'/data/sky.sqlite');
        if ($_SERVER['REQUEST_METHOD']==='GET') {
            echo json_encode(['online'=>true,'stars'=>(int)$db->query('SELECT max(id) FROM stars')->fetchColumn()]);
            return;
        }
        if ($_SERVER['REQUEST_METHOD']!=='POST'||($_SERVER['HTTP_X_M190']??'')!=='sky'||
            ($_SERVER['HTTP_SEC_FETCH_SITE']??'same-origin')!=='same-origin'||explode(';',$_SERVER['CONTENT_TYPE']??'')[0]!=='application/json') throw new Invalid('Open the Multiverse to join.');
        $raw=file_get_contents('php://input',false,null,0,8193);
        $req=json_decode($raw?:'',true,8);
        if (strlen($raw)>8192||!is_array($req)) throw new Invalid('Invalid request.');
        $token=$_COOKIE['m190sky']??'';
        if (!is_string($token)||!preg_match('/^[a-f0-9]{48}$/D',$token)){
            if (($req['op']??'view')!=='view') throw new Invalid('Allow cookies and reload before sharing.');
            $token=bin2hex(random_bytes(24));
        }
        setcookie('m190sky',$token,['expires'=>time()+31536000,'path'=>'/multiverse/','httponly'=>true,'samesite'=>'Strict','secure'=>!empty($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off']);
        echo json_encode(exchange($db,hash('sha256',$token),$req,time()),JSON_THROW_ON_ERROR);
    } catch (Invalid $e) {
        http_response_code(400);
        echo json_encode(['error'=>$e->getMessage()]);
    } catch (\Throwable $e) {
        http_response_code(503);
        echo json_encode(['error'=>'Shared sky is offline. Your local journey still works.']);
    }
}
if (PHP_SAPI!=='cli') serve();
