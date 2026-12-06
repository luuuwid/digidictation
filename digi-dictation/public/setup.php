<?php
declare(strict_types=1);
// Isang beses na setup: gumawa ng unang admin. Awtomatikong nagsasara kapag may admin na.
// PAGKATAPOS GAMITIN, BURAHIN ANG FILE NA ITO.
require __DIR__ . '/../app/Db.php';
use App\Db;

header('Content-Type: text/html; charset=utf-8');
$msg = '';
try {
    $has = Db::one('SELECT id FROM admins LIMIT 1');
} catch (Throwable $e) {
    exit('<p>Hindi makakonekta sa database. Tingnan ang config.php at i-import ang database/schema.sql.</p><pre>' . htmlspecialchars($e->getMessage()) . '</pre>');
}
if ($has) {
    exit('<p>May admin na. Burahin ang <b>public/setup.php</b> para sa seguridad.</p>');
}
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $u = trim((string)($_POST['username'] ?? ''));
    $p = (string)($_POST['password'] ?? '');
    if ($u === '' || strlen($u) > 50 || strlen($p) < 8) {
        $msg = 'Ilagay ang username at password (min. 8 karakter).';
    } else {
        Db::exec('INSERT INTO admins (username, password_hash) VALUES (?, ?)', 'ss', [$u, password_hash($p, PASSWORD_DEFAULT)]);
        exit('<p>Nagawa na ang admin ✔. <b>Burahin na ang public/setup.php</b>, saka <a href="./">buksan ang app</a>.</p>');
    }
}
?>
<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Setup</title>
<form method="post" style="max-width:360px;margin:40px auto;font-family:sans-serif">
  <h2>Gumawa ng Admin</h2>
  <p style="color:#b4533c"><?= htmlspecialchars($msg) ?></p>
  <p><input name="username" placeholder="Username" style="width:100%;padding:8px" required></p>
  <p><input name="password" type="password" placeholder="Password (min. 8)" style="width:100%;padding:8px" required></p>
  <button style="padding:10px 18px">Gumawa</button>
</form>
