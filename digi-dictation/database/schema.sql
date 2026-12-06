-- Digi-Dictation database (MySQL 5.7+ / MariaDB 10.3+)
CREATE DATABASE IF NOT EXISTS digi_dictation CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE digi_dictation;

CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  name_key VARCHAR(80) NOT NULL,
  section VARCHAR(60) NOT NULL DEFAULT '',
  pin_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_name_key (name_key)
) ENGINE=InnoDB;

CREATE TABLE admins (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE settings (
  k VARCHAR(30) PRIMARY KEY,
  v VARCHAR(100) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE activities (
  id TINYINT UNSIGNED PRIMARY KEY,
  title VARCHAR(80) NOT NULL,
  instructions TEXT NOT NULL,
  description VARCHAR(255) NOT NULL DEFAULT ''
) ENGINE=InnoDB;

CREATE TABLE words (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  activity_id TINYINT UNSIGNED NOT NULL,
  sort_order SMALLINT NOT NULL DEFAULT 0,
  word VARCHAR(60) NOT NULL,
  wrong1 VARCHAR(60) NOT NULL DEFAULT '',
  wrong2 VARCHAR(60) NOT NULL DEFAULT '',
  wrong3 VARCHAR(60) NOT NULL DEFAULT '',
  emoji VARCHAR(16) NOT NULL DEFAULT '',
  hint VARCHAR(255) NOT NULL DEFAULT '',
  sentence VARCHAR(500) NOT NULL DEFAULT '',
  audio_path VARCHAR(255) NULL,
  image_path VARCHAR(255) NULL,
  KEY idx_words_activity (activity_id, sort_order),
  CONSTRAINT fk_words_activity FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE user_activity (
  user_id INT UNSIGNED NOT NULL,
  activity_id TINYINT UNSIGNED NOT NULL,
  attempts SMALLINT NOT NULL DEFAULT 0,
  done TINYINT(1) NOT NULL DEFAULT 0,
  best_score INT NOT NULL DEFAULT 0,
  best_time INT NOT NULL DEFAULT 0,
  best_at DATETIME NULL,
  last_score INT NOT NULL DEFAULT 0,
  total INT NOT NULL DEFAULT 0,
  time_total INT NOT NULL DEFAULT 0,
  finished_at DATETIME NULL,
  PRIMARY KEY (user_id, activity_id),
  KEY idx_ua_rank (activity_id, done, best_score),
  CONSTRAINT fk_ua_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_ua_activity FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE lessons_seen (
  user_id INT UNSIGNED NOT NULL,
  idx TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (user_id, idx),
  CONSTRAINT fk_ls_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT INTO settings (k, v) VALUES ('pts','10'),('att','3'),('n','10'),('t','0'),('tts','1');

INSERT INTO activities (id, title, instructions, description) VALUES
(1,'Dinig-Sulat','Pakinggang mabuti ang pagbigkas ng mga salita. Isulat sa patlang ang tamang baybay ng salitang iyong narinig. Siguraduhing tama ang pagkakasunod-sunod ng mga titik.','Pakikinggan ang pagbigkas ng salita at isusulat ang wastong baybay nito.'),
(2,'Sulyap-Salita','Tingnan nang mabuti ang larawang ipinapakita at pakinggan ang salitang binibigkas. Pagkatapos, piliin ang tamang baybay ng salitang tumutugma sa larawan at tunog ng iyong nakita at narinig.','Titingnan ang larawan, pakikinggan ang salita, at pipiliin ang wastong baybay.'),
(3,'Dinig-Baybay','Pakinggang mabuti ang salitang bibigkasin. Pagkatapos, isulat sa nakalaang patlang ang wastong baybay ng salitang iyong narinig. Tiyaking tama ang bawat titik bago ipasa ang iyong sagot.','Pakikinggan ng mga mag-aaral ang bawat salita at isusulat ang wastong baybay nito sa nakalaang patlang.'),
(4,'Hanap-Titik','Pakinggang mabuti ang salitang binibigkas. Punan ang mga nawawalang titik upang mabuo ang tamang baybay ng salita.','Pakikinggan ang salita at pupunan ang nawawalang mga titik upang mabuo ito.'),
(5,'Hanapin at Itama','Magpapakita ng mga pangungusap na naglalaman ng mga salitang hiram. Babasahin nang malakas ang bawat pangungusap gamit ang Voice-to-Text. Pagkatapos, suriin ang mga salitang lumabas sa teksto at tukuyin ang salitang hiram na may maling baybay. Isulat sa nakalaang patlang ang wastong baybay nito.','Susubukin ang kakayahan ng mga mag-aaral na matukoy at maitama ang maling baybay ng mga salitang hiram sa pamamagitan ng Voice-to-Text.');

INSERT INTO words (activity_id, sort_order, word, wrong1, wrong2, wrong3, emoji, hint) VALUES
(1,0,'modyul','','','','📘','Ang \'dy\' ay may tunog na /dyu/: mod-yul.'),
(1,1,'plastik','','','','🥤','Ang \'c\' ng \'plastic\' ay pinalitan ng \'k\'.'),
(1,2,'iskwater','','','','🏚️','Ang \'sq\' ay isinulat na \'skw\': is-kwa-ter.'),
(1,3,'tesis','','','','📑','Isang \'s\' sa gitna: te-sis.'),
(1,4,'kapsiyon','','','','🖼️','Ang \'tion\' ay isinulat na \'siyon\': kap-si-yon.'),
(1,5,'semestre','','','','🗓️','Nagtatapos sa -stre, hindi -ster.'),
(1,6,'radyo','','','','📻','Ang \'di\' ay isinulat na \'dy\': rad-yo.'),
(1,7,'keyk','','','','🍰','Ang \'cake\' ay isinulat ayon sa tunog: keyk.'),
(1,8,'milyon','','','','💰','Ang \'lli\' ay isinulat na \'ly\': mil-yon.'),
(1,9,'sintaks','','','','🔣','Ang \'x\' ay pinalitan ng \'ks\': sin-taks.'),
(2,0,'mikropono','mikropuno','mikruponu','mekropono','🎤','Ang hulihan ay -pono, hindi -puno.'),
(2,1,'taksi','taxy','takse','taksy','🚕','Ang \'x\' ay \'ks\' at nagtatapos sa -si.'),
(2,2,'kompyuter','kumpyuter','kompyutir','kumpyutir','💻','Nagtatapos sa -ter, at \'kom\' ang simula.'),
(2,3,'kendi','kendy','kinde','kindi','🍬','Nagtatapos sa -di: ken-di.'),
(2,4,'telebisyon','televisyon','telebisyun','telibesyon','📺','Ang \'v\' ay \'b\' at ang \'sion\' ay \'syon\'.'),
(2,5,'biskwit','biskwet','beskwit','biskuit','🍪','Ang \'cu\' ay \'kw\': bis-kwit.'),
(2,6,'gadyet','gadjet','gadyit','gadgit','⌚','Ang \'dg\' ay \'dy\': gad-yet.'),
(2,7,'trapiko','trapeko','trafiko','trapiku','🚦','Ang \'f\' ay \'p\': tra-pi-ko.'),
(2,8,'selpon','selpun','celpon','silpon','📱','Ang \'c\' ay \'s\': sel-pon.'),
(2,9,'radyo','radyu','radiu','radio','📻','Ang \'di\' ay isinulat na \'dy\': rad-yo.'),
(3,0,'kapsiyon','kaption','kapsiyun','kapsion','','Ang \'tion\' ay \'siyon\': kap-si-yon.'),
(3,1,'modyul','modyule','mudyol','mudyule','','Nagtatapos sa -yul: mod-yul.'),
(3,2,'sintaks','syntaks','sintak','sintax','','Ang \'x\' ay \'ks\': sin-taks.'),
(3,3,'radyo','radyu','radiu','radio','','Ang \'di\' ay \'dy\': rad-yo.'),
(3,4,'plastik','plastek','plastick','plastic','','Ang \'c\' ay \'k\': plas-tik.'),
(3,5,'milyon','melyon','milyun','melyun','','Ang \'lli\' ay \'ly\': mil-yon.'),
(3,6,'tesis','teysis','tisis','tises','','Isang \'s\' sa gitna: te-sis.'),
(3,7,'semestre','simestre','semestri','simistri','','Nagtatapos sa -stre: se-mes-tre.'),
(3,8,'iskwater','eskwater','iskwatir','eskwatir','','Ang \'sq\' ay \'skw\': is-kwa-ter.'),
(3,9,'keyk','kake','keik','kayk','','Isinulat ayon sa tunog: keyk.'),
(4,0,'message','mesage','messege','','💬','Dalawang \'s\': mes-sage, nagtatapos sa -age.'),
(4,1,'website','websayt','wepsite','','🕸️','Web + site: \'site\' ay s-i-t-e.'),
(4,2,'network','netwerk','netwok','','📡','Net + work: \'work\' ay w-o-r-k.'),
(4,3,'online','onlayn','onlin','','🟢','On + line: may \'e\' sa \'line\'.'),
(4,4,'account','acount','akkount','','👤','Ac-count: dalawang \'c\' sa simula.'),
(4,5,'username','usernam','yusername','','🙍','User + name: dalawang salitang pinag-isa.'),
(4,6,'profile','profil','prophile','','🪪','Nagtatapos sa -file, hindi -fil.'),
(4,7,'hashtag','hashtak','hastag','','#️⃣','Hash + tag: may \'h\' pagkatapos ng \'s\'.'),
(4,8,'notification','notifikation','notificasion','','🔔','Nagtatapos sa -tion: no-ti-fi-ca-tion.'),
(4,9,'screenshot','screenshoot','skrinshot','','📸','Screen + shot: \'shot\' ay isang \'o\' lamang.');

INSERT INTO words (activity_id, sort_order, word, wrong1, sentence, hint) VALUES
(5,0,'iskwater','eskwatir','Maraming pamilya ang naninirahan sa mga lugar na tinatawag na eskwatir.','Ang tamang baybay ng \'eskwatir\' ay \'iskwater\'.'),
(5,1,'tesis','tises','Mahalaga ang tises sa pag-aaral ng mga mag-aaral sa kolehiyo.','Ang tamang baybay ng \'tises\' ay \'tesis\'.'),
(5,2,'kapsiyon','kapsion','Gumawa kami ng kapsion para sa larawang ilalagay sa aming proyekto.','Ang tamang baybay ng \'kapsion\' ay \'kapsiyon\'.'),
(5,3,'semestre','semistri','Nagsisimula na ang bagong semistri sa aming paaralan.','Ang tamang baybay ng \'semistri\' ay \'semestre\'.'),
(5,4,'sintaks','syntaks','Tinalakay ng guro ang wastong paggamit ng syntaks sa pagbuo ng pangungusap.','Ang tamang baybay ng \'syntaks\' ay \'sintaks\'.'),
(5,5,'mikropono','mikropuno','Gumamit ang tagapagsalita ng mikropuno upang marinig siya ng lahat.','Ang tamang baybay ng \'mikropuno\' ay \'mikropono\'.'),
(5,6,'kompyuter','kumpyuter','Mahalaga ang kumpyuter sa pagsasagawa ng mga gawaing akademiko.','Ang tamang baybay ng \'kumpyuter\' ay \'kompyuter\'.'),
(5,7,'gadyet','gadjet','Maraming kabataan ang gumagamit ng gadjet sa kanilang pang-araw-araw na gawain.','Ang tamang baybay ng \'gadjet\' ay \'gadyet\'.'),
(5,8,'trapiko','trapeko','Mabigat ang trapeko sa pangunahing kalsada tuwing holidays.','Ang tamang baybay ng \'trapeko\' ay \'trapiko\'.'),
(5,9,'biskwit','beskwit','Dalawang beskwit ang binili ni Aling Myrna sa meryenda ng kanyang anak.','Ang tamang baybay ng \'beskwit\' ay \'biskwit\'.');
