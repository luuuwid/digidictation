<?php $base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/') . '/'; ?>
<!DOCTYPE html>
<html lang="fil">
<head>
<meta charset="utf-8">
<base href="<?= htmlspecialchars($base, ENT_QUOTES) ?>">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Digi-Dictation</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@600;800;900&display=swap">
<link rel="stylesheet" href="assets/css/app.css?v=<?= @filemtime(__DIR__ . '/../../public/assets/css/app.css') ?>">
</head>
<body>
<main id="app"><p style="text-align:center;margin-top:40px">Sandali…</p></main>
<script src="assets/js/app.js?v=<?= @filemtime(__DIR__ . '/../../public/assets/js/app.js') ?>"></script>
</body>
</html>
