<?php
declare(strict_types=1);
namespace App\Controllers;

use App\{Auth, Db, Http, Settings};

final class GameController
{
    public static function bootstrap(): void
    {
        $out = [
            'csrf'       => $_SESSION['csrf'],
            'admin'      => Auth::isAdmin(),
            'user'       => null,
            'progress'   => new \stdClass(),
            'seen'       => [],
            'settings'   => Settings::all(),
            'activities' => Db::all('SELECT id, title, instructions, description FROM activities ORDER BY id'),
        ];
        if ($uid = Auth::uid()) {
            $u = Db::one('SELECT id, name, section FROM users WHERE id = ?', 'i', [$uid]);
            if ($u) {
                $out['user'] = $u;
                $prog = [];
                foreach (Db::all('SELECT activity_id, attempts, done, best_score, total, time_total, last_score, UNIX_TIMESTAMP(finished_at) * 1000 AS finished FROM user_activity WHERE user_id = ?', 'i', [$uid]) as $r) {
                    $prog[$r['activity_id']] = [
                        'attempts' => (int)$r['attempts'], 'done' => (bool)$r['done'], 'best' => (int)$r['best_score'],
                        'total' => (int)$r['total'], 'time' => (int)$r['time_total'], 'last' => (int)$r['last_score'],
                        'finished' => $r['finished'] === null ? null : (int)$r['finished'],
                    ];
                }
                if ($prog) {
                    $out['progress'] = $prog;
                }
                $out['seen'] = array_map('intval', array_column(Db::all('SELECT idx FROM lessons_seen WHERE user_id = ?', 'i', [$uid]), 'idx'));
            } else {
                unset($_SESSION['uid']);
            }
        }
        Http::json($out);
    }

    public static function seen(): void
    {
        $uid = Auth::uid() ?? Http::fail('Mag-login muna', 401);
        $i = (int)(Http::body()['idx'] ?? -1);
        if ($i < 0 || $i > 9) {
            Http::fail('Di-wastong bahagi');
        }
        Db::exec('INSERT IGNORE INTO lessons_seen (user_id, idx) VALUES (?, ?)', 'ii', [$uid, $i]);
        Http::json(['ok' => true]);
    }

    /** Simulan ang laro: kinukuha ng server ang mga tanong at binibilang ang pagtatangka. */
    public static function start(array $a): void
    {
        $n = (int)$a['n'];
        if ($n < 1 || $n > 5) {
            Http::fail('Hindi nahanap', 404);
        }
        $uid = Auth::uid();
        $preview = $uid === null || (Auth::isAdmin() && !empty(Http::body()['preview']));
        if ($preview && !Auth::isAdmin()) {
            Http::fail('Mag-login muna', 401);
        }
        $S = Settings::all();
        if (!$preview) {
            $seen = Db::one('SELECT COUNT(*) AS c FROM lessons_seen WHERE user_id = ?', 'i', [$uid]);
            if ((int)$seen['c'] < 4) {
                Http::fail('Basahin muna ang lahat ng bahagi ng "Alamin"', 403);
            }
            if ($n > 1) {
                $p = Db::one('SELECT done FROM user_activity WHERE user_id = ? AND activity_id = ?', 'ii', [$uid, $n - 1]);
                if (!$p || !$p['done']) {
                    Http::fail('Tapusin muna ang naunang gawain', 403);
                }
            }
            Db::exec(
                'INSERT INTO user_activity (user_id, activity_id, attempts) VALUES (?, ?, 1) ON DUPLICATE KEY UPDATE attempts = attempts + 1',
                'ii',
                [$uid, $n]
            );
        }
        $need = $n === 2 ? " AND wrong1 <> '' AND wrong2 <> ''" : ($n === 5 ? " AND sentence <> ''" : '');
        $words = Db::all(
            "SELECT id, word, wrong1, wrong2, wrong3, emoji, hint, sentence, audio_path, image_path FROM words WHERE activity_id = ? AND word <> ''$need ORDER BY RAND() LIMIT ?",
            'ii',
            [$n, max(1, $S['n'])]
        );
        $_SESSION['game'] = ['n' => $n, 'ids' => array_map('intval', array_column($words, 'id')), 't0' => time(), 'preview' => $preview];
        Http::json(['preview' => $preview, 'words' => array_map(fn($w) => [
            'id' => (int)$w['id'], 'word' => $w['word'], 'hint' => $w['hint'], 'emoji' => $w['emoji'], 'sentence' => $w['sentence'],
            'wrong' => array_values(array_filter([$w['wrong1'], $w['wrong2'], $w['wrong3']], fn($x) => $x !== '')),
            'audio' => $w['audio_path'], 'image' => $w['image_path'],
        ], $words)]);
    }

    /** Tinatapos ang laro: ang SERVER ang nagtutuos ng score (hindi mapeke ng browser). */
    public static function finish(array $a): void
    {
        $n = (int)$a['n'];
        $g = $_SESSION['game'] ?? null;
        if (!$g || $g['n'] !== $n) {
            Http::fail('Walang aktibong laro', 409);
        }
        unset($_SESSION['game']);
        $S = Settings::all();
        $given = [];
        foreach ((array)(Http::body()['answers'] ?? []) as $x) {
            if (is_array($x) && isset($x['id'])) {
                $given[(int)$x['id']] = (string)($x['answer'] ?? '');
            }
        }
        $ids = $g['ids'];
        $rows = [];
        if ($ids) {
            $in = implode(',', array_fill(0, count($ids), '?'));
            foreach (Db::all("SELECT id, word, hint FROM words WHERE id IN ($in)", str_repeat('i', count($ids)), $ids) as $r) {
                $rows[(int)$r['id']] = $r;
            }
        }
        $correct = 0;
        $review = [];
        foreach ($ids as $id) {
            if (!isset($rows[$id])) {
                continue;
            }
            $ans = $given[$id] ?? '';
            if (mb_strtolower(trim($ans)) === mb_strtolower($rows[$id]['word'])) {
                $correct++;
            } else {
                $review[] = ['word' => $rows[$id]['word'], 'answer' => $ans, 'hint' => $rows[$id]['hint']];
            }
        }
        $score = $correct * $S['pts'];
        $total = count($ids) * $S['pts'];
        $sec = max(0, time() - (int)$g['t0']);
        if (!$g['preview']) {
            $uid = Auth::uid();
            $row = Db::one('SELECT done, best_score, best_time FROM user_activity WHERE user_id = ? AND activity_id = ?', 'ii', [$uid, $n]);
            $better = (!$row || !$row['done'] || $score > (int)$row['best_score'] || ($score === (int)$row['best_score'] && $sec < (int)$row['best_time'])) ? 1 : 0;
            Db::exec(
                'UPDATE user_activity SET done = 1, last_score = ?, total = ?, time_total = time_total + ?, finished_at = NOW(),
                 best_score = IF(?, ?, best_score), best_time = IF(?, ?, best_time), best_at = IF(?, NOW(), best_at)
                 WHERE user_id = ? AND activity_id = ?',
                'iiiiiiiiii',
                [$score, $total, $sec, $better, $score, $better, $sec, $better, $uid, $n]
            );
        }
        Http::json(['score' => $score, 'total' => $total, 'correct' => $correct, 'count' => count($ids), 'review' => $review, 'preview' => $g['preview']]);
    }

    public static function leaderboard(): void
    {
        $tab = (int)($_GET['tab'] ?? 0);
        $where = $tab >= 1 && $tab <= 5 ? 'AND ua.activity_id = ' . $tab : '';
        $rows = Db::all(
            "SELECT u.id, u.name, u.section, SUM(ua.best_score) AS score, SUM(ua.best_time) AS t_sec, UNIX_TIMESTAMP(MAX(ua.best_at)) * 1000 AS t_at
             FROM user_activity ua JOIN users u ON u.id = ua.user_id
             WHERE ua.done = 1 $where
             GROUP BY u.id, u.name, u.section
             ORDER BY score DESC, t_sec ASC, t_at ASC LIMIT 200"
        );
        $me = Auth::uid();
        Http::json(['rows' => array_map(fn($r) => [
            'name' => $r['name'], 'section' => $r['section'], 'score' => (int)$r['score'],
            'time' => (int)$r['t_sec'], 'at' => (int)$r['t_at'], 'me' => (int)$r['id'] === $me,
        ], $rows)]);
    }
}
