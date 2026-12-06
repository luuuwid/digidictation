<?php
declare(strict_types=1);

// PHP built-in server: ihain ang mga static file nang direkta
if (PHP_SAPI === 'cli-server') {
    $f = __DIR__ . parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    if (is_file($f)) {
        return false;
    }
}

spl_autoload_register(function (string $class): void {
    $file = __DIR__ . '/../app/' . str_replace('\\', '/', preg_replace('/^App\\\\/', '', $class)) . '.php';
    if (is_file($file)) {
        require $file;
    }
});

use App\{Http, Router};
use App\Controllers\{AuthController as Au, GameController as Ga, AdminController as Ad};

$cfg = require __DIR__ . '/../config.php';
set_exception_handler(function (Throwable $e) use ($cfg): void {
    error_log((string)$e);
    Http::json(['error' => $cfg['debug'] ? $e->getMessage() : 'May error sa server. Subukan muli.'], 500);
});

Http::start();

$base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/');
$path = '/' . trim(substr((string)parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), strlen($base)), '/');

// Hindi-API: ibigay ang pahina ng app
if (strncmp($path, '/api/', 5) !== 0) {
    header('Content-Type: text/html; charset=utf-8');
    require __DIR__ . '/../app/views/app.php';
    exit;
}

Http::csrf();
$r = new Router();
$r->add('GET',    '/bootstrap',                 fn() => Ga::bootstrap());
$r->add('POST',   '/login',                     fn() => Au::student());
$r->add('POST',   '/logout',                    fn() => Au::studentLogout());
$r->add('POST',   '/seen',                      fn() => Ga::seen());
$r->add('POST',   '/activities/{n}/start',      fn($a) => Ga::start($a));
$r->add('POST',   '/activities/{n}/finish',     fn($a) => Ga::finish($a));
$r->add('GET',    '/leaderboard',               fn() => Ga::leaderboard());
$r->add('POST',   '/admin/login',               fn() => Au::adminLogin());
$r->add('POST',   '/admin/logout',              fn() => Au::adminLogout());
$r->add('POST',   '/admin/password',            fn() => Au::adminPassword());
$r->add('PUT',    '/admin/settings',            fn() => Ad::settings());
$r->add('GET',    '/admin/activities/{n}',      fn($a) => Ad::getActivity($a));
$r->add('PUT',    '/admin/activities/{n}',      fn($a) => Ad::saveActivity($a));
$r->add('POST',   '/admin/words/{id}/media',    fn($a) => Ad::upload($a));
$r->add('DELETE', '/admin/words/{id}/media/{kind}', fn($a) => Ad::deleteMedia($a));
$r->add('DELETE', '/admin/scores',              fn() => Ad::resetScores());
$r->dispatch($_SERVER['REQUEST_METHOD'], substr($path, 4));
