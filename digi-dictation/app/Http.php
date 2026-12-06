<?php
declare(strict_types=1);
namespace App;

/** Session, JSON response, CSRF at router. */
final class Http
{
    public static function start(): void
    {
        session_name('dd_sess');
        session_set_cookie_params([
            'httponly' => true,
            'samesite' => 'Lax',
            'secure'   => !empty($_SERVER['HTTPS']),
        ]);
        session_start();
        if (empty($_SESSION['csrf'])) {
            $_SESSION['csrf'] = bin2hex(random_bytes(16));
        }
    }

    public static function json($data, int $code = 200): never
    {
        http_response_code($code);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    public static function fail(string $msg, int $code = 400): never
    {
        self::json(['error' => $msg], $code);
    }

    public static function body(): array
    {
        static $b = null;
        if ($b === null) {
            $b = json_decode(file_get_contents('php://input') ?: '[]', true);
            if (!is_array($b)) {
                $b = [];
            }
        }
        return $b;
    }

    public static function csrf(): void
    {
        if (in_array($_SERVER['REQUEST_METHOD'], ['POST', 'PUT', 'DELETE'], true)) {
            $t = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
            if (!hash_equals($_SESSION['csrf'], (string)$t)) {
                self::fail('Nag-expire ang session. I-refresh ang pahina.', 419);
            }
        }
    }
}
