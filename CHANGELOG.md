# Muudatuste ajalugu

## 2026-12-11

### Õppevideo leht
- Uus leht `/video` (`site/video/index.html`): lühikirjeldus, YouTube'i video (privaatsusrežiimi manus
  `youtube-nocookie.com`) ja lingid õpetaja lehele ning juhendile. Video link käib lehe skriptis reale `const VIDEO`
  (sobib iga YouTube'i lingi kuju või ainult ID); kuni see on tühi, näitab leht „Video tuleb peagi“.
- Teise versiooni seda ei tehtud: tutvustusleht on ainult selle avaliku lehe jaoks.
- Lahtine: YouTube'i link (video on veel töös).

## 2026-12-10

### Nime valimine pärast pikka ootamist; täis kontroll
Teise versiooni koodiülevaatuse kaks leidu kehtisid ka siin.
- Nime valimise 10 min aken loeb nüüd kontrolli viimasest skaneeringust, mitte esimesest. Varem ei saanud õpilane,
  kelle loa küsimusele vastati üle 10 min hiljem (või kes vajutas pärast pikka ootamist „Valisin vale nime“), selles
  kontrollis enam nime valida, ka uuesti skaneerides. Kohaloleku kellaaeg on endiselt esimene skaneering.
- 400 telefoni piir kehtib ainult uuele telefonile; juba skaneerinud telefon pääseb alati edasi. Uus telefon näeb
  täis kontrollis teadet „Liiga palju telefone“ (varem „Ühendus ei õnnestunud“).
- Rühmade lehel on nupud alati rühma nime all (varem olenes rea pikkusest).
- Server (`…_rescan.sql`): veerg `arrival.last_at`; `koh_checkin`, `koh_bind`, `koh_session_state` uuesti defineeritud.

### Teavitus loa küsimisest ja uue telefoni automaatne luba
Tagasiside: QR on projektoril õpetaja selja taga, nii et „Luba“ jääb märkamata; iga nädal on mitu õpilast, kelle
telefoni ei tunta ära, ja „Luba“ tuleb vajutada palju.
- Uus lüliti „Teavita loa küsimisest“ (seade jääb selle arvuti meelde): uue loa küsimuse korral helin ja arvuti
  teade (brauseri Notification API, esimesel korral küsib brauser luba). Teade kaob, kui küsimusele on vastatud,
  ka teisest seadmest. Sakil on ootel küsimuste arv („(1) Ootab luba“). Tunni avamisel juba ootel küsimuste kohta
  teadet ei tule.
- Uus lüliti „Luba uus telefon automaatselt“ (tööruumi seade, vaikimisi väljas): telefon, mida ei tunta, saab juba
  seotud nime kohe, vana sidumine kustub, nimekirjas märge „uus sidumine“. Luba küsitakse ikka lukus nime puhul ja
  siis, kui nimi on käimasolevas kontrollis juba kohal.
- Õpilase leht: „juba valitud“ nime juures ei lubata enam alati õpetaja luba, vaid öeldakse, et õpetaja näeb seda.
- Server (`…_autoclaim.sql`): veerg `workspace.auto_claim`, uus `koh_ws_autoclaim`; `koh_bind`, `koh_ws_login` ja
  `koh_session_state` uuesti defineeritud (lisandub `auto_claim`).

## 2026-12-04

### Loa küsimus on alati ekraanil
Tagasiside: kui nimed olid peidetud ja keegi küsis uue telefoni sidumiseks luba, ei tulnud see kohe nähtavale;
täisekraanil QR-i juures ei olnud seda üldse.
- Laial ekraanil on loa küsimused endiselt nimekirja kohal, aga kerides jäävad ekraani ülaserva.
- Täisekraanil on need QR-i kõrval (püstisel ekraanil QR-i all, QR jääb veidi väiksemaks); „Luba“ ja „Keela“
  töötavad täisekraanilt lahkumata. Kitsas aknas (nimekiri on QR-i all) on need QR-i all.
- Ka vahekaardil „Märkmed“ on loa küsimused nüüd näha (varem ei olnud).
- Peidetud nimede korral on küsija nimi nimekirjas loetav ja märkega „ootab luba“; teised nimed jäävad uduseks.
- Serverit ei muudetud.

## 2026-12-03

### ÕKE punkt märkuse lauses on vaikimisi väljas
- Uues tööruumis ja pärast nuppu „Taasta vaikimisi“ on linnuke „Lisa märkuse lausesse ÕKE punkt“ tühi. Tööruum, kus
  tüübid on juba salvestatud, jääb oma salvestatud valiku juurde; seal saab linnukese käsitsi ära võtta.
- Serverit ei muudetud.

### Parooli vahetamine sisselogitud seadmes
Tagasiside: õpetaja ei mäletanud parooli ja kartis akent sulgeda; sama kutsekoodiga uue tööruumi loomine ei töötanud.
- Rühmade lehel uus kaart „Sisselogimine ja parool“: tööruumi nimi, kas see seade on meelde jäetud, ja uue parooli
  panemine. Vana parooli ei küsita. Rühmad, sidumised, lukud, tunnid ja märkmed jäävad alles; teised seadmed
  logitakse välja (koos selgitusega, varem ilma).
- Server: kaks uut funktsiooni (`…_rekey.sql`): `koh_ws_blobs` ja `koh_ws_rekey`. Olemasolevaid ei muudetud.
- Kasutatud kutsekoodi teade ütleb nüüd, et üks kood teeb ühe tööruumi ja olemasolevasse tuleb sisse logida.
- Sama brauseri teine aken võtab vahetatud parooli järel uue võtme ise.

## 2026-11-30

### Nime uuesti valimine on selgem
Esimese päris tunni tagasiside: uue kontrolli ajal pidi osa õpilasi nime uuesti valima (telefon ei olnud
seadmekoodi alles hoidnud) ja oma nime oli raske leida.
- Õpilase leht: kõik nimed on ühes nimekirjas. Juba seotud nimel on märge „juba valitud“ ja see jääb
  valitavaks (varem olid need peidus lingi „Minu nime ei ole nimekirjas“ taga). Valik läheb nagu ennegi
  õpetaja loa ootele; kinnituse ja ootamise tekst selgitab, miks.
- Õpilase leht: kui nimi valitakse pärast seda, kui õpetaja on alustanud uut kontrolli (või üle 10 minuti
  pärast skannimist), ütleb leht „Skanni kood uuesti“ koos põhjusega. Varem oli seal eksitav „Kood aegus“.
- Õpetaja leht: loa küsimise riba ütleb, kui sama nimi on selles tunnis juba skaneerinud („Sama nimi skaneeris
  selles tunnis juba kell 10:11“). Siis on enamasti tegu sama õpilasega, kelle telefon valiku unustas.
- Serverit ei muudetud.

## 2026-11-28

### Dokumentatsioon
- README: uus jaotis „Kui rühma tuleb uus õpilane“ (mis juhtub, kuni teda rühma nimekirjas ei ole, ja kuidas
  ta lisada, ka tunni ajal); seisu lause ajakohastatud.
- RESUME_HERE: kasutaja otsust ootavad parandused on nüüd „Järgmistes sammudes“, mitte ainult komistuskivides.

## 2026-11-27

### Tunnikaupa käsitsi parandus
- Õpetaja lehel saab mitmetunnise ploki puhul iga tunni staatust (K/H/P) eraldi muuta: puuduta nime, rida
  „Tunni kaupa“. Värviline nupp on kehtiv staatus, alumine triip näitab käsitsi pandut; sama nupu teistkordne
  vajutus võtab paranduse maha. Kogu ploki nupud („Kohal“, „Hilines“, „Puudub“, „Automaatne“) tühistavad
  tunnikaupa parandused.
- Parandus jõuab nimekirja, tekstieksporti ja Tahvli eksporti (`per`). Töötab ka lõpetatud tunnis.
- Serverit ei muudetud: parandus salvestatakse krüpteeritult samasse hoidlasse kus märkmed (tüüp `~per`).

### Parandus
- Silt „uus sidumine“ kaob, kui telefoni sidumine eemaldatakse (varem jäi tunni lõpuni alles). Skaneering ise
  jääb tunni andmetesse.

### Nime lukustamine (hiljem samal päeval)
- Õpetaja lehel nimel puudutades nupp „Lukusta nimi“ / „Ava nime lukk“; lukus nime kõrval silt „lukus“, rühma
  kaardil „N nime lukus“. Lukk kuulub rühmale ja kehtib ka järgmistes tundides.
- Lukus nime saab õpilane valida, aga sidumine jääb ootele: õpilane näeb „Selle nimega saab telefoni siduda
  ainult õpetaja loal. Pöördu õpetaja poole.“, õpetaja lehele ilmub „nimi on lukus, telefon tahab selle nimega
  siduda“ nuppudega „Luba“ ja „Keela“. Juba seotud telefoni lukk ei puuduta.
- Õpilase ootelehel nupp „Valisin vale nime“, mis viib tagasi nimede juurde (ka telefoni vahetuse ootel).
- Server: uus migratsioon `…_lock.sql` (`grp.locked`, `koh_lock`; `koh_bind` vastuses `why: locked | taken`).

### Parandused (hiljem samal päeval)
- Õpetaja lehe allservas oli kogu aeg näha tühi teateriba nupuga „Võta tagasi“ (`.toast` stiil tühistas
  atribuudi `hidden`).
- Kui telefon küsis esmalt hõivatud nime ja sidus end siis teise, vaba nimega, jäi esimene soov õpetaja
  lehele rippuma; nüüd kustub see sidumisel.
- Testi võltstunniplaan läks pärast kella 22.20 üle südaöö ja üks test kukkus; plokk lõpeb nüüd hiljemalt 23.59.

**Otsused**
- Lukus nimi jääb õpilase nimekirja nähtavale (ei peideta), nagu tellija soovis: valida saab, aga tuleb teade.
- Õpetaja luba ei ava lukku: lukku muudab ainult õpetaja nupust.

### Testid (hiljem samal päeval)
Koodi ei muudetud: need käitumised olid olemas, nüüd on need testiga kaetud.
- Lõpetatud tunni vaatest pandud lukk kehtib rühma järgmises tunnis (läbiv test).
- Õpilane, kes on Tahvli kandes, aga mitte andmetes: teiste read ei nihku, tema rida jääb muutmata ja aruanne
  nimetab ta (skripti test jäljendatud vormil; päris Tahvlis proovimata).
- Rühma muutmine tunni ajal: uus nimi ilmub käimasolevasse tundi, sidumised ja lukud jäävad, uus õpilane saab
  samas tunnis skannida (läbiv test).

### Leitud nõrkused (lahendamata)
- Tundmatu brauser saab valida iga vaba nime, nii et üks telefon võib märkida mitu inimest. Lukustamine
  kitsendab seda ainult lukku pandud nimede osas.
- iPhone'i Safari võib telefoni sidumise umbes nädalaga kustutada, sest korduv skannimine ei sisalda puudutust.
- Mõlema kirjeldus ja võimalikud lahendused: RESUME_HERE, „Komistuskivid“.

## 2026-11-26 — esimene versioon

### Põhisüsteem
- Õpilase leht: QR-koodist avanev kinnitus, esimesel korral nime valik, telefon jääb nimega seotuks.
- Õpetaja leht: tööruum (nimi + parool + kutsekood), rühmad, vahetuv QR, elav nimekiri, käsitsi parandus,
  uus kontroll, ajalugu, eksport Tahvli jaoks ja tekstina.
- Server (Supabase): tabelid privaatses skeemis, kogu ligipääs `koh_*` funktsioonide kaudu; nimed ja rühmade
  nimekirjad krüpteeritakse brauseris.
- Tahvli skript: nupp „Kopeeri nimekiri kohaloleku lehele“ ja kande aknas „Kleebi kohalolek või märkused“.
- GitHub Pages'i avaldamine ja Supabase'i ärkvelhoidja.

### Mitmetunnine plokk ja kande päis
- Rühmal tunniajad (Kesklinn / Mustamäe), tunnil algustund ja tundide arv; staatus arvutatakse iga tunni kohta.
- Kontrollis skannimata jäänu on sellest tunnist alates puuduja, kuni skannib uuesti.
- Algustund ja tundide arv eeltäidetakse tunniplaani andmetest, kui rühma tund parajasti käib.
- Skript täidab kande päise (liik, maht, kuupäev, algustund, tundide arv) ja puudumised tunni kaupa („123?“).
- Skript arvestab, et Tahvel muudab kinnitatud tõendiga õpilase P ise V-ks.

### Märkused ja kiitused
- Vahekaart „Märkmed“: õpilane × tüüp, märge kellaajaga, tagasivõtmine; laused lähevad eksporti.
- Tüübid ja laused tööruumi seadetes; märkmed ja seaded krüpteeritud.
- Skript paneb linnukese „Märkus“ või „Kiitus“.

### Parandused samal päeval
- Sisselogimise vorm ei tühjenda vea korral välju; tööruumi nimi tühiku ja täpitähtedega teisendatakse.
- „Lõpeta tund“ ei jää enam vana vaate peale (seisupäringud käivad järjekorras).
- Teises seadmes tehtud muudatused jõuavad päise väljadele ka siis, kui seal on väli valitud.
- Nimekirjanupp ei sõltu Tahvli nuppude tekstist.

### Otsused
- Õpilase tuvastus ei sõltu koolist: nimi valitakse esimesel korral, telefon jääb seotuks.
- Skript ainult täidab Tahvli vormi; salvestab õpetaja ise. Päises täidetakse ainult tühjad väljad.
- Hilinemine alla 15 min = H, muidu P (ÕKE p 9.8); „õigeaegne kuni“ vaikimisi 5 min.
- Kui samas tunnis on nii märkus kui kiitus, lähevad mõlemad laused teksti ja linnuke on „Märkus“.
- Server ei hoia nimesid ega märkmeid loetaval kujul.

### Lahtised asjad
- Päris tunnis proovimata; „Kiitus“ linnuke ja V-juhtum päris Tahvlis proovimata.
- Perioodi kokkuvõte rühmajuhendajale ja teise õpetaja tunniplaani eeltäitmine: otsustamata.

### Säilitustähtaeg (hiljem samal päeval)
- Tunnid koos skaneeringute, käsitsi paranduste ja märkmetega kustutatakse serverist 7 päeva pärast tundi
  (tööruumi seade, muudetav rühmade lehel). Kustutamine käib andmebaasis igal ööl; GitHubi töövoog käivitab
  sama koristuse varuks kaks korda nädalas.
- Õpilase leht ütleb tähtaja välja; ajalugu näitab iga tunni kustumise kuupäeva.
- Rühmade nimekirjad ja telefonide sidumised jäävad alles, kuni õpetaja rühma kustutab.

### Vastavuse kontroll (hiljem samal päeval)
- Kontrollitud kooli kordade, ÕKE ja Andmekaitse Inspektsiooni juhiste vastu. Sisuliselt on lahendus kooskõlas
  (päevik jääb Tahvlisse, õpetaja salvestab ise, andmed krüpteeritud ja EL-is), kuid kasutuselevõtt vajab kooli
  heakskiitu. README-sse lisatud jaotis „Enne kasutuselevõttu koolis“.
- Lahendatud: säilitustähtaeg (vt eelmine jaotis).
- Lahti: kooli heakskiit, leping teenusepakkujaga, õpilaste teavitustekst.
