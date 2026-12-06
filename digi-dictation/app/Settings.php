<?php
declare(strict_types=1);
namespace App;

final class Settings
{
    public static function all(): array
    {
        $o = ['pts' => 10, 'att' => 3, 'n' => 10, 't' => 0, 'tts' => true];
        foreach (Db::all('SELECT k, v FROM settings') as $r) {
            $o[$r['k']] = $r['k'] === 'tts' ? $r['v'] === '1' : (int)$r['v'];
        }
        return $o;
    }
}
