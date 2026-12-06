<?php
declare(strict_types=1);
namespace App\Controllers;

use App\{Auth, Db, Http};

final class AuthController
{
    /** Mag-login o gumawa ng bagong account ng mag-aaral (pangalan + PIN). */
    public static function student(): void
    {
        $b = Http::body();
        $name = trim((string)($b['name'] ?? ''));
        $sec = trim((string)($b['section'] ?? ''));
        $pin = (string)($b['pin'] ?? '');
        if ($name === '' || mb_strlen($name) > 80 || mb_strlen($sec) > 60) {
            Http::fail('Ilagay ang wastong pangalan at seksyon');
        }
        if (strlen($pin) < 4 || strlen($pin) > 64) {
            Http::fail('Min. 4 na karakter ang PIN');
        }
        $key = Auth::nameKey($name);
        $u = Db::one('SELECT id, pin_hash FROM users WHERE name_key = ?', 's', [$key]);
        if ($u) {
            if (!password_verify($pin, $u['pin_hash'])) {
                usleep(400000);
                Http::fail('Maling PIN', 401);
            }
            $id = (int)$u['id'];
        } else {
            Db::exec(
                'INSERT INTO users (name, name_key, section, pin_hash) VALUES (?,?,?,?)',
                'ssss',
                [$name, $key, $sec, password_hash($pin, PASSWORD_DEFAULT)]
            );
            $id = Db::id();
        }
        session_regenerate_id(true);
        $_SESSION['uid'] = $id;
        Http::json(['ok' => true]);
    }

    public static function studentLogout(): void
    {
        unset($_SESSION['uid'], $_SESSION['game']);
        Http::json(['ok' => true]);
    }

    public static function adminLogin(): void
    {
        $b = Http::body();
        $a = Db::one('SELECT id, password_hash FROM admins WHERE username = ?', 's', [trim((string)($b['username'] ?? ''))]);
        if (!$a || !password_verify((string)($b['password'] ?? ''), $a['password_hash'])) {
            usleep(500000);
            Http::fail('Maling username o password', 401);
        }
        session_regenerate_id(true);
        $_SESSION['admin'] = (int)$a['id'];
        Http::json(['ok' => true]);
    }

    public static function adminLogout(): void
    {
        unset($_SESSION['admin'], $_SESSION['game']);
        Http::json(['ok' => true]);
    }

    public static function adminPassword(): void
    {
        Auth::needAdmin();
        $b = Http::body();
        $a = Db::one('SELECT id, password_hash FROM admins WHERE id = ?', 'i', [(int)$_SESSION['admin']]);
        if (!$a || !password_verify((string)($b['old'] ?? ''), $a['password_hash'])) {
            Http::fail('Mali ang kasalukuyang password', 401);
        }
        $new = (string)($b['new'] ?? '');
        if (strlen($new) < 8) {
            Http::fail('Min. 8 karakter ang bagong password');
        }
        Db::exec('UPDATE admins SET password_hash = ? WHERE id = ?', 'si', [password_hash($new, PASSWORD_DEFAULT), $a['id']]);
        Http::json(['ok' => true]);
    }
}
