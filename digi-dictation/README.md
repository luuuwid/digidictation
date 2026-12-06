# Digi-Dictation (PHP + MySQL)

Audio-visual na pagbabaybay ng mga salitang hiram. Ang lahat ng datos (account, score, leaderboard, settings, salita,
audio, larawan, password ng admin) ay nasa **MySQL database** kaya pareho sa lahat ng device.

## Teknolohiya
| Layer | Gamit |
|---|---|
| Backend | PHP 8.1+ (walang framework; maliit na MVC: `Router`, `Controllers`, `Db`), **mysqli** prepared statements |
| Database | MySQL 5.7+ / MariaDB 10.3+ (InnoDB, may foreign keys at indexes) |
| Frontend | HTML/CSS + vanilla JavaScript SPA na kumakausap sa JSON API (`/api/...`) |
| Seguridad | `password_hash` para sa PIN at admin password, CSRF token, session cookies (HttpOnly, SameSite), validation ng uploads (finfo), score na kinukuwenta ng **server** |

Mga kailangang PHP extension: `mysqli`, `mbstring`, `fileinfo` (karaniwang naka-on na).

## Pag-install (XAMPP / hosting)
1. Gumawa ng folder at ilagay ang buong proyekto. Sa hosting, ang **document root** ay dapat `public/`.
2. I-import ang `database/schema.sql` (phpMyAdmin → Import). Gagawa ito ng database `digi_dictation`, mga table, at ang 40 salita/4 gawain.
3. Ayusin ang `config.php` (host, user, password ng database).
4. Siguraduhing masusulatan ng PHP ang `public/uploads/` (hal. `chmod -R 775 public/uploads`).
5. Buksan ang `/setup.php` sa browser, gumawa ng admin, saka **burahin ang `public/setup.php`**.
6. Subukan ang lokal: `php -S localhost:8000 -t public public/index.php` → http://localhost:8000

Para sa mga upload na audio na malaki, itaas ang `upload_max_filesize` at `post_max_size` (hal. 10M) sa `php.ini`.

## Istruktura
```
config.php               kredensyal ng database
database/schema.sql      schema + seed data
app/Db.php Http.php Router.php Auth.php Settings.php
app/Controllers/         AuthController, GameController, AdminController
app/views/app.php        HTML shell
public/index.php         front controller + mga ruta ng API
public/setup.php         unang admin (burahin pagkatapos)
public/assets/           css, js, logo
public/uploads/          audio at larawan na ina-upload ng admin
```

## Mga API route (JSON)
Estudyante: `GET /api/bootstrap`, `POST /api/login`, `POST /api/logout`, `POST /api/seen`,
`POST /api/activities/{1-4}/start`, `POST /api/activities/{1-4}/finish`, `GET /api/leaderboard?tab=0-4`.
Admin: `POST /api/admin/login|logout|password`, `PUT /api/admin/settings`,
`GET|PUT /api/admin/activities/{n}`, `POST /api/admin/words/{id}/media`,
`DELETE /api/admin/words/{id}/media/{audio|image}`, `DELETE /api/admin/scores`.

## Para sa 50+ sabay-sabay na gumagamit
- Walang file-locking o lokal na storage: lahat ay InnoDB row-level transactions. Isang query lang ang leaderboard (may index).
- Ang bawat laro ay 2 request lang (start at finish); ang leaderboard ay nagre-refresh bawat 10 segundo habang bukas.
- Gumamit ng PHP-FPM/Apache na may OPcache. Sa shared hosting, tiyaking sapat ang `max_user_connections` ng MySQL (≥ 30).

## Paalala
- Binabasa ng server ang tamang sagot para tuusin ang score, kaya hindi mapepeke ang score gamit ang browser tools.
- Walang limit sa maling PIN/password maliban sa maikling pagkaantala; maglagay ng rate limiting sa web server kung public ang site.
- Ang account ng mag-aaral ay pangalan + PIN (walang email). Para i-reset ang PIN ng isang estudyante, burahin ang row niya sa table `users`.

## Pag-update mula sa naunang bersyon (v2)
1. Huwag palitan ang iyong `config.php`. Palitan lamang ang mga folder na `app` at `public` (huwag burahin ang `public/uploads`).
2. Sa phpMyAdmin → piliin ang `digi_dictation` → **SQL** → i-paste ang laman ng `database/update_v2.sql` → **Go**. (Isang beses lang.)
3. Bagong install? I-import lamang ang `database/schema.sql`.

## Gawain 5 (Voice-to-Text)
Gumagamit ito ng Web Speech API ng browser (Chrome o Edge). Kailangan ng **HTTPS** o `localhost` para payagan ang mikropono;
hindi gagana ang mikropono sa `http://192.168...` sa ibang device. Kung hindi suportado, maaari pa ring sagutin ang tanong.
