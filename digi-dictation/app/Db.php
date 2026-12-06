<?php
declare(strict_types=1);
namespace App;

use mysqli;

/** Manipis na mysqli wrapper: lahat ng query ay prepared statement. */
final class Db
{
    private static ?mysqli $c = null;

    public static function conn(): mysqli
    {
        if (self::$c === null) {
            mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
            $d = (require __DIR__ . '/../config.php')['db'];
            self::$c = new mysqli($d['host'], $d['user'], $d['pass'], $d['name'], (int)($d['port'] ?? 3306));
            self::$c->set_charset('utf8mb4');
        }
        return self::$c;
    }

    private static function run(string $sql, string $types, array $p): \mysqli_stmt
    {
        $st = self::conn()->prepare($sql);
        if ($types !== '') {
            $st->bind_param($types, ...$p);
        }
        $st->execute();
        return $st;
    }

    public static function all(string $sql, string $types = '', array $p = []): array
    {
        $st = self::run($sql, $types, $p);
        $r = $st->get_result();
        $rows = $r ? $r->fetch_all(MYSQLI_ASSOC) : [];
        $st->close();
        return $rows;
    }

    public static function one(string $sql, string $types = '', array $p = []): ?array
    {
        return self::all($sql, $types, $p)[0] ?? null;
    }

    public static function exec(string $sql, string $types = '', array $p = []): int
    {
        $st = self::run($sql, $types, $p);
        $n = $st->affected_rows;
        $st->close();
        return $n;
    }

    public static function id(): int
    {
        return (int)self::conn()->insert_id;
    }

    public static function tx(callable $fn)
    {
        $c = self::conn();
        $c->begin_transaction();
        try {
            $r = $fn();
            $c->commit();
            return $r;
        } catch (\Throwable $e) {
            $c->rollback();
            throw $e;
        }
    }
}
