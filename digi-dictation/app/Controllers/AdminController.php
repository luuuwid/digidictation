<?php
declare(strict_types=1);
namespace App\Controllers;

use App\{Auth, Db, Http};

final class AdminController
{
    private const AUDIO = ['audio/mpeg' => 'mp3', 'audio/mp4' => 'm4a', 'audio/x-m4a' => 'm4a', 'audio/wav' => 'wav', 'audio/x-wav' => 'wav', 'audio/ogg' => 'ogg', 'audio/webm' => 'webm', 'video/webm' => 'webm', 'video/mp4' => 'm4a'];
    private const IMAGE = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'];

    private static function root(): string
    {
        return realpath(__DIR__ . '/../../public') ?: (__DIR__ . '/../../public');
    }

    private static function wordsOf(int $n): array
    {
        return array_map(fn($w) => [
            'id' => (int)$w['id'], 'word' => $w['word'], 'wrong1' => $w['wrong1'], 'wrong2' => $w['wrong2'], 'wrong3' => $w['wrong3'],
            'emoji' => $w['emoji'], 'hint' => $w['hint'], 'sentence' => $w['sentence'], 'audio' => $w['audio_path'], 'image' => $w['image_path'],
        ], Db::all('SELECT * FROM words WHERE activity_id = ? ORDER BY sort_order, id', 'i', [$n]));
    }

    public static function settings(): void
    {
        Auth::needAdmin();
        $b = Http::body();
        $vals = [
            'pts' => max(0, min(1000, (int)($b['pts'] ?? 10))),
            'n'   => max(1, min(50, (int)($b['n'] ?? 10))),
            'tts' => !empty($b['tts']) ? 1 : 0,
        ];
        foreach ($vals as $k => $v) {
            Db::exec('INSERT INTO settings (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)', 'ss', [$k, (string)$v]);
        }
        Http::json(['ok' => true]);
    }

    public static function getActivity(array $a): void
    {
        Auth::needAdmin();
        $n = (int)$a['n'];
        $act = Db::one('SELECT id, title, instructions, description FROM activities WHERE id = ?', 'i', [$n]) ?? Http::fail('Hindi nahanap', 404);
        Http::json(['activity' => $act, 'words' => self::wordsOf($n)]);
    }

    /** I-save ang pamagat, panuto at buong listahan ng salita ng isang gawain. */
    public static function saveActivity(array $a): void
    {
        Auth::needAdmin();
        $n = (int)$a['n'];
        $b = Http::body();
        $title = trim((string)($b['title'] ?? ''));
        $ins = trim((string)($b['instructions'] ?? ''));
        if ($title === '' || mb_strlen($title) > 80) {
            Http::fail('Ilagay ang pamagat (max 80 karakter)');
        }
        $words = array_slice((array)($b['words'] ?? []), 0, 200);
        $trash = [];
        Db::tx(function () use ($n, $title, $ins, $words, &$trash) {
            Db::exec('UPDATE activities SET title = ?, instructions = ? WHERE id = ?', 'ssi', [$title, $ins, $n]);
            $keep = [];
            foreach ($words as $i => $w) {
                $f = fn($k) => mb_substr(trim((string)($w[$k] ?? '')), 0, 60);
                $word = $f('word');
                if ($word === '') {
                    continue;
                }
                $vals = [$word, $f('wrong1'), $f('wrong2'), $f('wrong3'), mb_substr(trim((string)($w['emoji'] ?? '')), 0, 16), mb_substr(trim((string)($w['hint'] ?? '')), 0, 255), mb_substr(trim((string)($w['sentence'] ?? '')), 0, 500), $i];
                $id = (int)($w['id'] ?? 0);
                if ($id && Db::one('SELECT id FROM words WHERE id = ? AND activity_id = ?', 'ii', [$id, $n])) {
                    Db::exec('UPDATE words SET word=?, wrong1=?, wrong2=?, wrong3=?, emoji=?, hint=?, sentence=?, sort_order=? WHERE id=?', 'sssssssii', [...$vals, $id]);
                } else {
                    Db::exec('INSERT INTO words (word, wrong1, wrong2, wrong3, emoji, hint, sentence, sort_order, activity_id) VALUES (?,?,?,?,?,?,?,?,?)', 'sssssssii', [...$vals, $n]);
                    $id = Db::id();
                }
                $keep[] = $id;
            }
            foreach (Db::all('SELECT id, audio_path, image_path FROM words WHERE activity_id = ?', 'i', [$n]) as $r) {
                if (!in_array((int)$r['id'], $keep, true)) {
                    $trash[] = $r['audio_path'];
                    $trash[] = $r['image_path'];
                    Db::exec('DELETE FROM words WHERE id = ?', 'i', [$r['id']]);
                }
            }
        });
        foreach ($trash as $p) {
            if ($p) {
                @unlink(self::root() . '/' . $p);
            }
        }
        Http::json(['activity' => Db::one('SELECT id, title, instructions, description FROM activities WHERE id = ?', 'i', [$n]), 'words' => self::wordsOf($n)]);
    }

    public static function upload(array $a): void
    {
        Auth::needAdmin();
        $id = (int)$a['id'];
        $w = Db::one('SELECT audio_path, image_path FROM words WHERE id = ?', 'i', [$id]) ?? Http::fail('Hindi nahanap ang salita', 404);
        $kind = (string)($_POST['kind'] ?? '');
        if (!in_array($kind, ['audio', 'image'], true)) {
            Http::fail('Di-wastong uri');
        }
        $f = $_FILES['file'] ?? null;
        if (!$f || $f['error'] !== UPLOAD_ERR_OK) {
            Http::fail('Nabigo ang upload (baka masyadong malaki ang file)');
        }
        if ($f['size'] > ($kind === 'audio' ? 8 : 3) * 1048576) {
            Http::fail('Masyadong malaki ang file');
        }
        $mime = (new \finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);
        $ext = ($kind === 'audio' ? self::AUDIO : self::IMAGE)[$mime] ?? null;
        if (!$ext) {
            Http::fail('Hindi suportadong uri ng file (' . $mime . ')');
        }
        $dir = $kind === 'audio' ? 'uploads/audio' : 'uploads/images';
        if (!is_dir(self::root() . '/' . $dir)) {
            mkdir(self::root() . '/' . $dir, 0755, true);
        }
        $rel = $dir . '/' . $id . '-' . bin2hex(random_bytes(4)) . '.' . $ext;
        if (!move_uploaded_file($f['tmp_name'], self::root() . '/' . $rel)) {
            Http::fail('Hindi ma-save ang file. Tingnan ang permissions ng uploads/', 500);
        }
        $col = $kind === 'audio' ? 'audio_path' : 'image_path';
        $old = $w[$col];
        Db::exec("UPDATE words SET $col = ? WHERE id = ?", 'si', [$rel, $id]);
        if ($old) {
            @unlink(self::root() . '/' . $old);
        }
        Http::json(['url' => $rel]);
    }

    public static function deleteMedia(array $a): void
    {
        Auth::needAdmin();
        $id = (int)$a['id'];
        $kind = $a['kind'] === 'audio' ? 'audio_path' : 'image_path';
        $w = Db::one("SELECT $kind AS p FROM words WHERE id = ?", 'i', [$id]) ?? Http::fail('Hindi nahanap', 404);
        Db::exec("UPDATE words SET $kind = NULL WHERE id = ?", 'i', [$id]);
        if ($w['p']) {
            @unlink(self::root() . '/' . $w['p']);
        }
        Http::json(['ok' => true]);
    }

    public static function resetScores(): void
    {
        Auth::needAdmin();
        Db::exec('DELETE FROM user_activity');
        Http::json(['ok' => true]);
    }
}
