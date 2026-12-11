# RESUME_HERE — Kohalolek

Loe see enne tööle asumist. Kasutaja vaade on [README.md](README.md), muudatuste ajalugu [CHANGELOG.md](CHANGELOG.md).
Repo on avalik: nimesid, kooli siseasju ega saladusi siia ei kirjutata (need on töökeskkonna mälus).

## Mis ja kus

| Asi | Kus |
| :--- | :--- |
| Õpilase leht | https://mitokafander.github.io/kohalolek/ |
| Õpetaja leht | https://mitokafander.github.io/kohalolek/opetaja/ |
| Õppevideo leht | https://mitokafander.github.io/kohalolek/video (`site/video/index.html`; YouTube'i link reale `const VIDEO`, siis push) |
| Tahvli skript (praegu **0.3.0**) | https://mitokafander.github.io/kohalolek/kohalolek-tahvel.user.js |
| Kood | see kaust, oma git-repo → `MitoKafander/kohalolek` |
| Server | Supabase projekt `sxjbrlppcvlmbojxulhh` (eu-west-1, tasuta plaan, organisatsioon „Kohalolek“) |

## Ligipääs ja töövoog

- **Avaldamine:** `git push origin main` → GitHub Actions avaldab kausta `site/` ja skripti umbes minutiga.
  Commit'i autoriks `MitoKafander <MitoKafander@users.noreply.github.com>`.
- **Lehe vahemälu:** GitHub Pages võib vana lehte anda kuni 10 min. Kontrollides lisa aadressile `?v=<aeg>`,
  kasutajale ütle ⌘⇧R.
- **Andmebaas:** võti on failis `~/.config/kohalolek/token.txt` (ainult see projekt). `supabase` CLI on sisse
  logitud teise kontoga, seda siin ei kasuta. SQL käib halduse API kaudu:

  ```bash
  T=$(tr -d '[:space:]' < ~/.config/kohalolek/token.txt)
  curl -s -X POST -H "Authorization: Bearer $T" -H "Content-Type: application/json" \
    https://api.supabase.com/v1/projects/sxjbrlppcvlmbojxulhh/database/query \
    -d '{"query":"select count(*) from kohalolek.session"}'      # 201 = õnnestus
  ```

  Uus migratsioon: fail kausta `supabase/migrations/`, sisu samale aadressile (`{"query": <faili sisu>}`), siis
  kontrolli avalikust API-st, et uus funktsioon vastab (vale parooliga peab tulema 200 ja `err: auth`, mitte 404).
- **Näidistööruum** `proov` (rühm NÄIDIS, väljamõeldud nimed) on päris lehe proovimiseks. Parool:
  `~/.config/kohalolek/proov_parool.txt`. Korista enda järelt: kustuta proovitund, eemalda sidumised.
- **Kutsekoodid:** üks kood = üks tööruum; kõik seni tehtud on kasutatud. Parooli unustajale uut koodi ei ole vaja,
  kui tal on kuskil sisselogitud seade (rühmade leht → „Sisselogimine ja parool“). Uus:
  `insert into kohalolek.invite (code_hash, note) values (encode(sha256(convert_to('KOOD','utf8')),'hex'), 'märkus');`
- **Testid:** `npm test` = andmebaasi loogika (PGlite, 107), läbiv test Chrome'is (127), skript jäljendatud Tahvli
  vormil (12). Ekraanipildid `test/shots/`.
- **Päris Tahvli vormi kontroll** vajab kasutaja sisselogimist. Töövõte: eraldi Chrome
  `--remote-debugging-port=9377 --user-data-dir=<ajutine>` ja `playwright-core` `connectOverCDP`. Reeglid: vormi
  ainult täida, sulge nupuga „Sulge“ (mitte „Salvesta“) ja kontrolli kannete arvu; õpilaste teksti ära tagasta
  (ka skripti aruannet mitte); lõpus logi välja, sulge aken, kustuta profiil.

## Kontrollitud seis (26.11.2026)

- Päris lehel ja serveris näidistööruumis: tööruumi loomine ja sisselogimine teises seadmes, rühm, tund, skannimine,
  telefoni vahetus õpetaja loaga, aegunud kood, käsitsi parandus, uus kontroll, eksport, kaks õpetaja seadet samas
  tunnis, märkused ja kiitused (telefon märgib, arvuti näeb).
- Päris Tahvli vormil (salvestamata): P/H linnukesed, selgitus + „Märkus“, kande päis (liik, maht, kuupäev,
  algustund, tundide arv), tunnikaupa P/H veeru „123?“ kaudu, korduv kleepimine, nimekirja kopeerimise nupp.
- Tunniplaanist eeltäitmine päris tunniplaani andmetega (õiged algustunnid ja tundide arvud mitmel päeval).
- Säilitustähtaeg: kõigil tööruumidel 7 päeva, `cron.job` „kohalolek-cleanup“ iga öö 01:23 UTC (aktiivne),
  käsitsi käivitus töötab. Esimest päris kustutamist pole veel näinud (ühtegi nii vana tundi ei ole).
- Kasutaja on päris telefoniga skanninud ning loonud oma tööruumi ja rühma; serveris on 3 tööruumi.
- 27.11.2026: tunnikaupa käsitsi parandus päris lehel näidistööruumis (3 tundi, parandus püsib serveri värske seisu
  järel, teine seade näeb sama, eemaldamine taastab automaatse tulemuse).
- 27.11.2026: nime lukustamine päris lehel näidistööruumis (lukk püsib, õpilane näeb teadet, „Valisin vale
  nime“, õpetaja keelab ja lubab, seotud telefon skannib edasi ilma küsimata; lõpus lukk ja sidumine eemaldatud).

- 30.11.2026, esimene päris tund (18 telefoni, 4 tundi, uus kontroll): skannimine, uus kontroll ja loa andmine
  töötasid. Kolmel nimel oli uue kontrolli ajaks teine seadmekood (põhjus teadmata: privaatne aken, skanneri
  sisebrauser?), ühel neist vahetus kood iga skannimisega. Selle peale tehtud: seotud nimed samas nimekirjas
  märkega „juba valitud“, teade „Skanni kood uuesti“, varasema skaneeringu kellaaeg loa ribal (CHANGELOG 30.11).

- 03.12.2026: parooli vahetamine päris lehel näidistööruumis (vahetus, uuesti laadimine, uus parool teises brauseris,
  vana parool ei kehti, teine seade logitakse välja; lõpus algne parool tagasi pandud).

- 04.12.2026: loa küsimus päris lehel näidistööruumis (peidetud nimed: küsija nimi loetav; keritud leht: küsimus ekraanil;
  täisekraan: QR-i kõrval, „Keela“ töötab täisekraanilt lahkumata; lõpus sidumine ja proovitund eemaldatud). 4:3 ja püstine
  täisekraan ning kitsas aken ainult läbivas testis.

- 10.12.2026: nime valimise aken viimasest skaneeringust päris serveris näidistööruumis API kaudu (skaneering, sidumine,
  korduv skaneering → sama kellaaeg; lõpus tund ja sidumine eemaldatud). Pika ootamise juhtum ainult PGlite testis.
- 10.12.2026: teavitus loa küsimisest ja automaatne luba päris lehel ja serveris näidistööruumis (päris Notification API
  loaga: teade nime ja kellaajaga, helin, sakk „(1) Ootab luba“, vastamisel teade kinni; automaatne luba uues kontrollis:
  uus telefon sai nime kohe, märge „uus sidumine“, teadet ei tulnud; vana telefon samas kontrollis → luba küsiti; lõpus
  lüliti maha, sidumine ja proovitund eemaldatud, seotud telefonide arv sama mis enne). Päris Maci teavituskeskust
  (bänner ekraanil) ei nähtud: proov käis peidetud brauseris.
- 11.12.2026: õppevideo leht päris aadressil (`/video` suunab `/video/`-le, 200): tühi olek telefoni ja arvuti laiusel,
  hele ja tume. Mängija (`youtube-nocookie.com`) ainult kohalikus proovis avaliku proovivideoga: mängis, kõik lingi
  kujud tunti ära. Päris videoga proovimata (linki pole veel).

## Proovimata

- Päris tund: terve klass korraga, kooli Wi-Fi, iPhone'id, mitmetunnine päev algusest lõpuni.
- „Kiitus“ linnuke ja kinnitatud tõendiga õpilane (P → V) päris Tahvlis: ainult jäljendatud vormil.
- Õpilane, kes on Tahvli kandes, aga mitte andmetes (rida jääb muutmata, aruanne nimetab ta): ainult
  jäljendatud vormil.
- Vivaldi brauser (teisel õpetajal ei ilmunud nimekirjanupp; pärast 0.1.1 parandust tagasisidet pole).
- Õpetaja loa ribal lause „Sama nimi skaneeris selles tunnis juba kell …“ (30.11): ainult läbivas testis, päris
  lehel mitte (näidistööruumi proovis polnud varasemat skaneeringut).

- Teavitus loa küsimisest päris Macis: teavituskeskuse bänner ja kuuldav helin (proovis ainult peidetud brauser, kus teade
  loodi ja suleti). Automaatne luba päris tunnis.

## Järgmised sammud

> 🔖 **Järgmine sessioon (11.12.2026):** õppevideo lehe YouTube'i link tuleb kasutajalt. Kleebi see
> `site/video/index.html` reale `const VIDEO = '';` (iga lingi kuju sobib), commit + push, kontrolli päris lehel
> `?v=<aeg>`-ga, et mängija mängib (vt komistuskivi „YouTube'i manus“).

> **Otsus 03.12.2026:** seda rakendust arendatakse koos teise, privaatses repos oleva versiooniga, kuni see on kättesaadav
> kõigile praegustele kasutajatele. Uus asi või parandus, mis mõlemas mõtet omab, tehakse mõlemas. Võrdlustabel ja
> teise versiooni seis: `../intra/RESUME_HERE.md` (ainult töökeskkonnas, avalikku reposse seda ei kopeeri).

0. **Enne päris õpilastega kasutamist peab kool rakenduse heaks kiitma** (vt README „Enne kasutuselevõttu koolis“;
   kontrolli tulemus ja allikad on töökeskkonna mälus). Tehniliselt lahendamata sellest: õpilastele mõeldud
   teavitustekst õpilase lehel (praegu üks lause jaluses).
1. Päris tunni tagasiside jätkub. 30.11 järel lahtine: miks kolmel õpilasel seadmekood kadus (privaatne aken,
   QR-skanneri sisebrauser?) — kasutaja võiks neilt küsida; kui põhjus on sisebrauser, lisada õpilase lehele juhis.
2. NB 10.12: kasutaja tahtis vähem loa klõpse (tegi „Luba uus telefon automaatselt“), nii et rangem „iga sidumine loaga“
   läheb tema soovile vastu; „Lukusta kõik vabad nimed“ jääb ideeks. Varem pakutud, vastuseta: iga uus sidumine õpetaja
   loaga või nupp „Lukusta kõik vabad nimed“; nupp „Märgi mind kohal“ õpilase lehel (iPhone'i 7 päeva reegel).
   Taust: komistuskivid „Nime valimine on nõrk koht“ ja „iPhone'i Safari“.
3. Kasutajalt vastuseta: kas pakkuda varasema päeva lõpetamata tunni puhul „Jätka tundi“ kõrval ka „Alusta uut tundi“
   (pakutud 03.12); kas tuua siia perioodi kokkuvõte rühmajuhendajale (Tunnimärkmetes oli) ja kas teha
   tunniplaanist eeltäitmine ka teise õpetaja tundidele (praegu ainult ühe õpetaja tunniplaan).
4. Andmebaasi võti aegub kunagi: siis palu uus samade õigustega ja lase kleepida tühja faili (`open -e`).
5. Ideed, mida pole küsitud: asenduste arvestamine
   tunniplaanis, lisaandmete aatomne salvestus serveris, kooli Microsofti konto õpilase tuvastamiseks.

## Komistuskivid

- **`koh_session_state`, `koh_ws_login`, `koh_bind` ja `koh_checkin`** on mitmes migratsioonis uuesti
  defineeritud. Kehtib kõige uuema migratsiooni variant (praegu: `koh_ws_login` `…_autoclaim.sql`, teised kolm
  `…_rescan.sql`); muutes kopeeri sealt.
- **Skaneeringu kaks aega:** `arrival.at` = kontrolli esimene skaneering (kohaloleku ja hilinemise aeg), `arrival.last_at` =
  viimane (uuendab iga skaneering). Nime valimise 10 min aken (`koh_bind`) ja „valib nime“ loendur loevad
  `coalesce(last_at, at)` järgi.
- **Automaatne luba** (`workspace.auto_claim`, lüliti õpetaja lehel): `koh_bind` kustutab seotud nime vana sidumise ja
  jätkab vaba nime teed (sidumine + `fresh` skaneering). Erandid, kus luba küsitakse ikka: nimi lukus; nimel on
  käimasolevas kontrollis (`s.round`) juba skaneering. Juba ootel küsimusi lüliti sisse panek ei lahenda.
- **Teavitus loa küsimisest** (`alertClaims` õpetaja lehel): lüliti on seadme `localStorage`-is (`koh-notify`), mitte
  serveris. Uus küsimus = uus `device|slot|at` võti; tunni avamisel (`clearAlerts`, `seenClaims = null`) loetakse ootel
  küsimused nähtuks. Helin on Web Audio: brauser lubab seda alles pärast klõpsu lehel (`audio()` igal klõpsul).
  Androidi Chrome'is `new Notification` ei tööta (vajab service workerit) → seal ainult helin. macOS peidab teated
  peegeldatud ekraani ajal (seade „Allow notifications when mirroring…“; selles Macis 10.12 väljas).
- **Nime lukk** on rühma veerus `grp.locked` (kohakoodide loend), mitte tunni küljes. Lukus vaba nimi läheb
  samale ooteteele mis telefoni vahetus (`claim` → `koh_claim_resolve`). Õpilasele lukke ei saadeta: ta näeb
  lukku alles pärast nime valimist. Nimekirjast eemaldatud koha lukk kaob järgmisel `koh_lock` kutsel.
- **Tunnikaupa käsitsi parandus** hoitakse märkmete hoidlas (`kohalolek.note`) eraldi tüübina `~per`: krüpteeritud
  kirje `{s: koht, t: '~per', v: {tunni number: K|H|P}, at}`. Nii ei olnud vaja serverit muuta. Kehtib õpilase
  hiliseim kirje; lehel annab `events()` kõik kirjed ja `notes()` jätab need välja. Võti on tunni number (mitte
  järjekord plokis), et algustunni või tundide arvu muutmine parandust valesse tundi ei nihutaks.
- **Uus õpilane, keda rühma nimekirjas ei ole:** Tahvli skript viib read kokku nime järgi (mitte järjekorra
  järgi), nii et teised ei nihku; uue õpilase rida jääb puutumata ja aruanne nimetab ta real „Tahvli kandes on,
  andmetes ei ole“. Skannides ta oma nime ei leia. Rühma võib muuta ka tunni ajal („← Rühmad“ → „Muuda“ →
  „Jätka tundi“): olemasolevad sidumised ja lukud jäävad, sest koht leitakse nime järgi. Rühma lehel peab
  nimi klappima täht-tähelt (`s.name === name`), muidu on see uus koht; skript on leebem (`norm`, `tokens`:
  tähesuurus ja nimeosade järjekord ei loe). Kasutajale: README „Kui rühma tuleb uus õpilane“.
- **Loa küsimuste asukoht** (`updateClaims`): `#claims` (nimekirja või märkmete kaardis, `position:sticky`) või `#qclaims`
  (QR-paanis), olenevalt sellest, kas QR on täisekraanil või aken on kitsas (`NARROW`, sama 860 px piir mis `.split`).
  Korraga on sisu ainult ühes, nii et testide `#claims …` valijad ei leia peidetud koopiat. Täisekraanil arvutab
  `#qclaims` laiuse QR-i laiusest (`min(92vw,78vh)`): kui seda muudad, muuda mõlemat.
- **Vahetuv kood:** 10 s aken ja sama arvutus peab klappima SQL-is (`kohalolek.token`) ja JS-is (`KOH.token`).
- **Tööruumi nime teisendus** (`normCode`) peab olema loomisel ja sisselogimisel sama, sest nimi on võtme sool.
  Parool ei ole taastatav, küll aga vahetatav sisselogitud seadmes (`changePassword` → `koh_ws_rekey`).
- **Uus õpetaja võtmega (`A.enc`) krüpteeritud väli** tuleb lisada ka `koh_ws_blobs` ja `koh_ws_rekey` funktsiooni
  ning `changePassword`-i, muidu jääb see parooli vahetamisel vana võtme alla ja on kadunud. Praegu: `grp.roster_enc`,
  `workspace.settings_enc`, `note.blob`. (`list_enc` on rühma võtmega ja ei muutu.)
- **Tahvli skript:** iga muudatusega tõsta `@version`, muidu Tampermonkey ei uuenda. Liigi ja mahu valikud
  leitakse eestikeelse teksti järgi („Tund“, „Auditoorne õpe“); muu keelega Tahvlis jäävad need täitmata ja
  aruanne ütleb seda. Kuupäev: `input` + `InputEvent` + Enter (lihtsalt väärtuse seadmine ei jää külge).
- **Lisaandmete salvestus** (`saveMeta`) loeb enne värske seisu ja kirjutab siis terve objekti: kaks seadet samal
  sekundimurdosal võivad teineteist üle kirjutada.
- **Tunniplaanist eeltäitmine** sõltub naaberlehe failist `/tunniplaan/data/snap.json`; rühma nimi peab klappima
  EduPage'i rühma koodiga. Testides annab selle võltsandmetega `test/shim.mjs`.
- **YouTube'i manus** (`site/video/`): video peab olema „Avalik“ või „Listimata“ ja manustamine lubatud, privaatne ei
  mängi. YouTube nõuab manuselt Referer päist (muidu viga 153): iframe'il on `referrerPolicy` seatud, `file://`-ilt
  proovides see ei tööta → proovi kohaliku serveri või päris lehega.
- **Pages'i töövoog:** üleslaadimine ja avaldamine peavad olema eraldi töödes (samas töös „0 artifacts“).
- **Tasuta Supabase** uinub 7 päeva jõudeoleku järel; `.github/workflows/keepalive.yml` teeb päringu E ja N
  ning käivitab varuks `koh_cleanup`. Uinunud projektis `pg_cron` ei jookse.
- **Kustutamine** eemaldab ainult tunnid (kaskaadiga skaneeringud, parandused, märkmed). Nimekirjad,
  sidumised ja lukud jäävad; kui neile on vaja tähtaega, tuleb see eraldi teha.
- **„Uus kontroll“ nime valimise ajal:** `koh_bind` nõuab saabumist käimasolevas kontrollis, nii et pooleli olnud
  valik saab vastuse `expired` ja õpilane peab uuesti skannima (leht ütleb seda). Sama juhtub 10 min möödudes.
- **Lõpetamata tund** jääb rühma juurde nupuna „Jätka tundi“ ka järgmisel päeval; uut tundi enne ei pakuta.
  Kustutamise tähtaeg loeb sel juhul tunni algusest.
- **Nime valimine on nõrk koht** (päris telefoniga järele proovitud 27.11.2026): tundmatu brauser (andmed
  kustutatud, privaatne aken, teine brauser) saab valida iga vaba nime, nii et üks telefon võib märkida mitu
  inimest. Õpetaja luba küsitakse ainult juba seotud või lukustatud nime puhul. Lahendus otsustamata: iga uus
  sidumine õpetaja loaga (lukustamise tee on selleks olemas: sama, mis kõigi vabade nimede lukustamine); tugevam tuvastus (eeID/Smart-ID või HarID) on kallim ja toob isikukoodi töötlemise.
- **iPhone'i Safari** kustutab saidi andmed, kui 7 Safari kasutuspäeva jooksul pole lehel ühtki puudutust
  (WebKiti jälgimistõkke reegel: loeb klõps, puudutus või klahvivajutus; lehe avamine ja kerimine ei loe).
  Õpilase leht märgib korduval skannimisel kohaloleku ilma puudutuseta, seega võib sidumine iPhone'is kaduda
  umbes nädalaga ka siis, kui õpilane skannib iga päev. Päris telefonis kontrollimata. Siis küsib leht nime
  uuesti ja õpetaja vajutab „Luba“. Võimalikud lahendused: puudutus iga skannimise juures (nupp enne
  märkimist); seadmekoodi hoidmine pääsuvõtmena (passkey).
