-- Update para sa mga nakapag-install na (patakbuhin sa phpMyAdmin > SQL, sa database na digi_dictation)
USE digi_dictation;
ALTER TABLE words ADD COLUMN sentence VARCHAR(500) NOT NULL DEFAULT '' AFTER hint;
UPDATE activities SET title='Dinig-Baybay', instructions='Pakinggang mabuti ang salitang bibigkasin. Pagkatapos, isulat sa nakalaang patlang ang wastong baybay ng salitang iyong narinig. Tiyaking tama ang bawat titik bago ipasa ang iyong sagot.', description='Pakikinggan ng mga mag-aaral ang bawat salita at isusulat ang wastong baybay nito sa nakalaang patlang.' WHERE id=3;
INSERT INTO activities (id, title, instructions, description) VALUES (5,'Hanapin at Itama','Magpapakita ng mga pangungusap na naglalaman ng mga salitang hiram. Babasahin nang malakas ang bawat pangungusap gamit ang Voice-to-Text. Pagkatapos, suriin ang mga salitang lumabas sa teksto at tukuyin ang salitang hiram na may maling baybay. Isulat sa nakalaang patlang ang wastong baybay nito.','Susubukin ang kakayahan ng mga mag-aaral na matukoy at maitama ang maling baybay ng mga salitang hiram sa pamamagitan ng Voice-to-Text.');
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
