<?php
declare(strict_types=1);
namespace App;

final class Auth
{
    public static function uid(): ?int
    {
        return isset($_SESSION['uid']) ? (int)$_SESSION['uid'] : null;
    }

    public static function isAdmin(): bool
    {
        return !empty($_SESSION['admin']);
    }

    public static function needAdmin(): void
    {
        if (!self::isAdmin()) {
            Http::fail('Para sa admin lamang', 403);
        }
    }

    public static function nameKey(string $name): string
    {
        return mb_strtolower(preg_replace('/\s+/u', ' ', trim($name)));
    }
}
