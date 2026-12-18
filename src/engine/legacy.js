// The map engine as it was in the single-file version, running unchanged inside one function.
// It is being split into modules step by step; see src/engine/README.md.
import * as T from 'three';
import { MapControls } from 'three/examples/jsm/controls/OrbitControls.js';

const THREE = Object.assign({}, T, { MapControls });

export async function startEngine() {
const $ = (id) => document.getElementById(id);
let OSM = null;
let DEM = null, PHOTOS = {}, SIGHTS = [], PAMP = null, CHIR = null, PROV = null, EAST = null, CHEP = null, BGC = null, MORE = null, TOWN_MAN = [], RES_MAN = [];
const EXTRA_TOWNS = [];
/* the country base layer is big: it is fetched in parallel but built only after the first frames */
const BGP = fetch('bulgaria.json').then(r => r.ok ? r.json() : null).catch(() => null);
await Promise.all([
 fetch('poi.json').then(r => r.ok ? r.json() : []).then(j => { SIGHTS = (j || []).concat(SIGHTS); }).catch(() => {}),
 fetch('more.json').then(r => r.ok ? r.json() : null).then(j => { if (!j) return; MORE = j; SIGHTS = SIGHTS.concat(j.pois.filter(q => q[3]).map(q => [q[0], q[1], q[2], q[3], q[4] || '', 0, ''])); }).catch(() => {}),
 fetch('schools.json').then(r => r.ok ? r.json() : []).then(j => { SIGHTS = SIGHTS.concat((j || []).map(([x, z, a, n, ne]) => [x, z, a === 'kindergarten' ? 'kg' : a === 'school' ? 'sc' : 'un', n, ne, 0, ''])); }).catch(() => {}),
 fetch('photos/credits.json').then(r => r.ok ? r.json() : {}).then(j => { PHOTOS = j || {}; }).catch(() => {}),
 fetch('osm-rodopi.json').then(r => r.ok ? r.json() : null).then(j => { OSM = j; }).catch(() => {}),
 fetch('dem.json').then(r => r.ok ? r.json() : null).then(j => { DEM = j; }).catch(() => {}),
 fetch('resorts/chepelare.json').then(r => r.ok ? r.json() : null).then(j => { CHEP = j; }).catch(() => {}),
 fetch('resorts.json').then(r => r.ok ? r.json() : []).then(j => { RES_MAN = j || []; }).catch(() => {}),
 fetch('pamporovo.json').then(r => r.ok ? r.json() : null).then(j => { PAMP = j; }).catch(() => {}),
 fetch('province-sz.json').then(r => r.ok ? r.json() : null).then(j => { PROV = j; }).catch(() => {}),
 fetch('province-plovdiv.json').then(r => r.ok ? r.json() : null).catch(() => null).then(j => j || fetch('east-plovdiv.json').then(r => r.ok ? r.json() : null)).then(j => { EAST = j; }).catch(() => {}),
 fetch('towns.json').then(r => r.ok ? r.json() : []).then(j => { TOWN_MAN = j || []; }).catch(() => {})
]);


/* ---------- data ---------- */
const riverZ = (x) => -105 + 12 * Math.sin(x / 90) + 6 * Math.sin(x / 37);
const LANGS = ['en','bg','cs','sk','de'];
const TXT = {
 en: { layers:'Points of interest', col:'Collapse diary', hide:'Hide diary', clean:'Hide panels for free flight', photo:'Photo', title:'Bulgaria 3D', tag:'Fly over Bulgaria – from Plovdiv and the Rhodopes to the Black Sea – and collect {n} places in your diary.', hint:'Drag = pan · right button / two fingers = rotate · wheel = zoom. Villages from real data © OpenStreetMap contributors (ODbL), terrain from Terrain Tiles (Mapzen); Plovdiv simplified.', diary:'Travel diary', rank:'Rank', reset:'Clear diary', fly:'Fly here', close:'Close', time:'Time', season:'Season', weather:'Weather', seasons:['Spring','Summer','Autumn','Winter'], wx:['Clear','Cloudy','Fog','Rain','Snow'], found:'Discovered', load:'Loading landscape…', dbtn:'Diary', ranks:['Tourist','Day-tripper','Explorer','Rhodope expert','Guardian of Trimontium','Rhodope legend'], fail:'The 3D library could not be loaded. Try reloading the page.' },
 bg: { layers:'Интересни места', col:'Свий дневника', hide:'Скрий дневника', clean:'Скрий панелите за свободен полет', photo:'Снимка', title:'България 3D', tag:'Прелети над България – от Пловдив и Родопите до Черно море – и събери {n} места в дневника си.', hint:'Влачене = преместване · десен бутон / два пръста = завъртане · колелце = мащаб. Селата по реални данни © сътрудници на OpenStreetMap (ODbL), релеф Terrain Tiles (Mapzen); Пловдив е опростен.', diary:'Дневник на пътуванията', rank:'Ранг', reset:'Изчисти дневника', fly:'Лети дотук', close:'Затвори', time:'Час', season:'Сезон', weather:'Време', seasons:['Пролет','Лято','Есен','Зима'], wx:['Ясно','Облачно','Мъгла','Дъжд','Сняг'], found:'Открито', load:'Зареждане на терена…', dbtn:'Дневник', ranks:['Турист','Излетник','Изследовател','Познавач на Родопите','Пазител на Тримонциум','Легенда на Родопите'], fail:'3D библиотеката не се зареди. Опитай да презаредиш страницата.' },
 cs: { layers:'Zajímavá místa', col:'Sbalit deník', hide:'Skrýt deník', clean:'Skrýt panely pro volný let', photo:'Foto', title:'Bulharsko 3D', tag:'Leť nad Bulharskem – od Plovdivu a Rodop až k Černému moři – a sbírej {n} míst do deníku.', hint:'Táhni = posun · pravé tlačítko / dva prsty = otáčení · kolečko = přiblížení. Vesnice podle skutečných dat © přispěvatelé OpenStreetMap (ODbL), terén Terrain Tiles (Mapzen); Plovdiv zjednodušený.', diary:'Deník výletů', rank:'Hodnost', reset:'Vymazat deník', fly:'Přeletět sem', close:'Zavřít', time:'Čas', season:'Období', weather:'Počasí', seasons:['Jaro','Léto','Podzim','Zima'], wx:['Jasno','Oblačno','Mlha','Déšť','Sníh'], found:'Objeveno', load:'Načítám krajinu…', dbtn:'Deník', ranks:['Turista','Výletník','Průzkumník','Znalec Rodop','Strážce Trimontia','Legenda Rodop'], fail:'Knihovnu 3D se nepodařilo načíst. Zkus stránku obnovit.' },
 sk: { layers:'Zaujímavé miesta', col:'Zbaliť denník', hide:'Skryť denník', clean:'Skryť panely pre voľný let', photo:'Foto', title:'Bulharsko 3D', tag:'Leť nad Bulharskom – od Plovdivu a Rodopov až k Čiernemu moru – a zbieraj {n} miest do denníka.', hint:'Ťahaj = posun · pravé tlačidlo / dva prsty = otáčanie · koliesko = priblíženie. Dediny podľa skutočných dát © prispievatelia OpenStreetMap (ODbL), terén Terrain Tiles (Mapzen); Plovdiv zjednodušený.', diary:'Denník výletov', rank:'Hodnosť', reset:'Vymazať denník', fly:'Preletieť sem', close:'Zavrieť', time:'Čas', season:'Obdobie', weather:'Počasie', seasons:['Jar','Leto','Jeseň','Zima'], wx:['Jasno','Oblačno','Hmla','Dážď','Sneh'], found:'Objavené', load:'Načítavam krajinu…', dbtn:'Denník', ranks:['Turista','Výletník','Prieskumník','Znalec Rodopov','Strážca Trimontia','Legenda Rodopov'], fail:'Knižnicu 3D sa nepodarilo načítať. Skús stránku obnoviť.' },
 de: { layers:'Sehenswertes', col:'Tagebuch einklappen', hide:'Tagebuch ausblenden', clean:'Panels für freien Flug ausblenden', photo:'Foto', title:'Bulgarien 3D', tag:'Flieg über Bulgarien – von Plowdiw und den Rhodopen bis zum Schwarzen Meer – und sammle {n} Orte in deinem Tagebuch.', hint:'Ziehen = verschieben · rechte Taste / zwei Finger = drehen · Mausrad = zoomen. Dörfer nach echten Daten © OpenStreetMap-Mitwirkende (ODbL), Gelände Terrain Tiles (Mapzen); Plowdiw vereinfacht.', diary:'Reisetagebuch', rank:'Rang', reset:'Tagebuch löschen', fly:'Hierher fliegen', close:'Schließen', time:'Zeit', season:'Jahreszeit', weather:'Wetter', seasons:['Frühling','Sommer','Herbst','Winter'], wx:['Klar','Bewölkt','Nebel','Regen','Schnee'], found:'Entdeckt', load:'Landschaft wird geladen…', dbtn:'Tagebuch', ranks:['Tourist','Ausflügler','Entdecker','Rhodopen-Kenner','Hüter von Trimontium','Legende der Rhodopen'], fail:'Die 3D-Bibliothek konnte nicht geladen werden. Lade die Seite neu.' }
};
/* id, x, z, names [en,bg,cs,sk,de], descriptions [en,bg,cs,sk,de] */
const POI = [
 [1,35,-80,['Nebet Tepe','Небет тепе','Nebet tepe','Nebet tepe','Nebet Tepe'],['The oldest part of the city: ruins of the Thracian fortress Eumolpias and a view over the Maritsa.','Най-старата част на града: руините на тракийската крепост Евмолпия и гледка към Марица.','Nejstarší místo města – zbytky thrácké pevnosti Eumolpias a vyhlídka na řeku Maricu.','Najstaršie miesto mesta – zvyšky tráckej pevnosti Eumolpias a výhľad na rieku Maricu.','Der älteste Teil der Stadt: Reste der thrakischen Festung Eumolpias und Blick auf die Maritsa.']],
 [2,33,-37,['Ancient Theatre','Античен театър','Antické divadlo','Antické divadlo','Antikes Theater'],['Roman theatre from the 1st century AD set into the hillside; concerts and operas are still held here.','Римски театър от I век, вграден в склона; и днес тук има концерти и опери.','Římské divadlo z 1. století n. l. ve svahu mezi kopci. Dodnes se tu hrají koncerty a opery.','Rímske divadlo z 1. storočia n. l. vo svahu medzi kopcami. Dodnes sa tu hrajú koncerty a opery.','Römisches Theater aus dem 1. Jh. n. Chr. am Hang; bis heute finden hier Konzerte und Opern statt.']],
 [3,52,-56,['Old Town','Старият град','Staré Město','Staré Mesto','Altstadt'],['Colourful 19th-century Revival houses and cobbled lanes on Dzhambaz Tepe.','Цветни възрожденски къщи от XIX век и калдъръмени улички на Джамбаз тепе.','Barevné obrozenecké domy z 19. století a dlážděné uličky na kopci Džambaz tepe.','Farebné obrodenecké domy z 19. storočia a dláždené uličky na kopci Džambaz tepe.','Bunte Häuser der Wiedergeburtszeit aus dem 19. Jh. und Kopfsteingassen auf dem Dschambas Tepe.']],
 [4,-10,-38,['Kapana','Капана','Kapana','Kapana','Kapana'],["The former craftsmen's quarter – now bars, galleries, cafés and street art.",'Бившият занаятчийски квартал – днес барове, галерии, кафенета и стрийт арт.','Bývalá řemeslnická čtvrť – dnes bary, galerie, kavárny a street art.','Bývalá remeselnícka štvrť – dnes bary, galérie, kaviarne a street art.','Das ehemalige Handwerkerviertel – heute Bars, Galerien, Cafés und Street-Art.']],
 [5,5,-20,['Roman Stadium & Dzhumaya','Античен стадион и Джумая','Římský stadion a Džumaja','Rímsky štadión a Džumaja','Römisches Stadion & Dschumaja'],['Part of the Roman stadium under Dzhumaya Square, right next to the Ottoman mosque.','Част от римския стадион под площад Джумая, до османската джамия.','Část římského stadionu pod náměstím Džumaja, hned vedle osmanské mešity.','Časť rímskeho štadióna pod námestím Džumaja, hneď vedľa osmanskej mešity.','Teil des römischen Stadions unter dem Dschumaja-Platz, direkt neben der osmanischen Moschee.']],
 [6,2,12,['Main Street','Главната','Hlavní ulice','Hlavná ulica','Hauptstraße'],['Long pedestrian street from Dzhumaya to the central square.','Дълга пешеходна улица от Джумая до централния площад.','Dlouhá pěší zóna od Džumaje k centrálnímu náměstí.','Dlhá pešia zóna od Džumaje po centrálne námestie.','Lange Fußgängerzone von der Dschumaja bis zum Zentralplatz.']],
 [7,-30,-5,['Sahat Tepe','Сахат тепе','Sahat tepe','Sahat tepe','Sahat Tepe'],['Hill with a clock tower, one of the oldest in the Balkans.','Хълм с часовникова кула, една от най-старите на Балканите.','Kopec s hodinovou věží, jednou z nejstarších na Balkáně.','Kopec s hodinovou vežou, jednou z najstarších na Balkáne.','Hügel mit einem Uhrturm, einem der ältesten auf dem Balkan.']],
 [8,10,48,['Roman Forum','Античен форум','Římské fórum','Rímske fórum','Römisches Forum'],['Remains of the forum of ancient Philippopolis by the central square.','Останки от форума на античния Филипопол до централния площад.','Pozůstatky fóra antického Philippopolisu u centrálního náměstí.','Pozostatky fóra antického Philippopolisu pri centrálnom námestí.','Reste des Forums des antiken Philippopolis am Zentralplatz.']],
 [9,-25,58,['Tsar Simeon Garden','Цар-Симеонова градина','Carská zahrada','Cárska záhrada','Zar-Simeon-Garten'],['Central park with singing fountains.','Парк в центъра с пеещи фонтани.','Park v centru se zpívajícími fontánami.','Park v centre so spievajúcimi fontánami.','Park im Zentrum mit singenden Fontänen.']],
 [10,-110,-40,['Alyosha on Bunardzhik','Альоша на Бунарджика','Aljoša na Bunardžiku','Aľoša na Bunardžiku','Aljoscha auf dem Bunardschik'],["Liberators' Hill with the Alyosha monument and a panorama of the whole city.",'Хълмът на освободителите с паметника Альоша и панорама към целия град.','Kopec osvoboditelů s pomníkem Aljoša a panoramatem celého města.','Kopec osloboditeľov s pomníkom Aľoša a panorámou celého mesta.','Hügel der Befreier mit dem Aljoscha-Denkmal und Panorama über die ganze Stadt.']],
 [11,-120,60,['Youth Hill','Младежки хълм','Mladežki halm','Mladežki halm','Hügel der Jugend'],['Wooded hill with a park, trails and a TV tower.','Залесен хълм с парк, пътеки и телевизионна кула.','Zalesněný kopec mládeže s parkem, stezkami a televizní věží.','Zalesnený kopec mládeže s parkom, chodníkmi a televíznou vežou.','Bewaldeter Hügel mit Park, Wegen und Fernsehturm.']],
 [12,-15,null,['Gerdzhika Bridge','Мостът Герджика','Most Gerdžika','Most Gerdžika','Gerdschika-Brücke'],['Covered footbridge over the Maritsa linking the centre with the north.','Покрит пешеходен мост над Марица, свързващ центъра със север.','Krytý pěší most přes Maricu, spojuje centrum se severem.','Krytý peší most cez Maricu, spája centrum so severom.','Überdachte Fußgängerbrücke über die Maritsa zwischen Zentrum und Norden.']],
 [13,0,-180,['Plovdiv Fair','Международен панаир','Veletrh Plovdiv','Veľtrh Plovdiv','Messe Plowdiw'],['International fair grounds on the north bank of the river.','Терените на международния панаир на северния бряг на реката.','Areál mezinárodního veletrhu na severním břehu řeky.','Areál medzinárodného veľtrhu na severnom brehu rieky.','Gelände der internationalen Messe am Nordufer des Flusses.']],
 [14,-250,-156,['Rowing Canal','Гребна база','Veslařský kanál','Veslársky kanál','Ruderkanal'],['Long rowing canal with running and cycling paths around it.','Дълъг гребен канал с алеи за бягане и колоездене.','Dlouhý veslařský kanál, kolem běžecké a cyklistické trasy.','Dlhý veslársky kanál, okolo bežecké a cyklistické trasy.','Langer Ruderkanal mit Lauf- und Radwegen.']],
 [15,230,60,['Trakia','Тракия','Trakija','Trakija','Trakija'],["Plovdiv's largest housing estate, in the east of the city.",'Най-големият жилищен комплекс на Пловдив, в източната част на града.','Největší sídliště Plovdivu, na východě města.','Najväčšie sídlisko Plovdivu, na východe mesta.','Plowdiws größte Wohnsiedlung im Osten der Stadt.']],
 [16,-10,140,['Central Station','Централна гара','Hlavní nádraží','Hlavná stanica','Hauptbahnhof'],['Starting point of the trip – trains across Bulgaria.','Начална точка на пътуването – влакове из цяла България.','Výchozí bod výpravy – vlaky po Bulharsku.','Východiskový bod výpravy – vlaky po Bulharsku.','Startpunkt der Reise – Züge durch ganz Bulgarien.']],
 [17,40,-63,['Hisar Kapia','Хисар капия','Hisar Kapia','Hisar Kapia','Hisar Kapia'],['Medieval gate to the Old Town, next to the church of Sts Constantine and Helena.','Средновековна порта към Стария град, до църквата „Св. св. Константин и Елена“.','Středověká brána do Starého Města, kolem ní kostel sv. Konstantina a Eleny.','Stredoveká brána do Starého mesta, pri nej kostol sv. Konštantína a Heleny.','Mittelalterliches Tor zur Altstadt neben der Kirche der Hll. Konstantin und Helena.']],
 [18,-265,-230,['Roman Aqueduct','Римски акведукт','Římský akvadukt','Rímsky akvadukt','Römisches Aquädukt'],['Arches of the ancient aqueduct that brought water to Philippopolis.','Арки на античния акведукт, който е доставял вода за Филипопол.','Oblouky antického vodovodu, který přiváděl vodu do Philippopolisu.','Oblúky antického vodovodu, ktorý privádzal vodu do Philippopolisu.','Bögen des antiken Aquädukts, das Philippopolis mit Wasser versorgte.']],
 [19,-110,-188,['Plovdiv Stadium','Стадион „Пловдив“','Stadion Plovdiv','Štadión Plovdiv','Stadion Plowdiw'],["The city's largest stadium, near the rowing canal.",'Най-големият стадион в града, до гребния канал.','Největší stadion města, kousek od veslařského kanálu.','Najväčší štadión mesta, neďaleko veslárskeho kanála.','Größtes Stadion der Stadt, nahe dem Ruderkanal.']],
 [20,240,172,['Lauta Park','Парк „Лаута“','Park Lauta','Park Lauta','Lauta-Park'],['Large forest park in the south-east, popular for walks and picnics.','Голям лесопарк в югоизточната част, любим за разходки и пикници.','Velký lesopark na jihovýchodě, oblíbený na procházky a piknik.','Veľký lesopark na juhovýchode, obľúbený na prechádzky a piknik.','Großer Waldpark im Südosten, beliebt für Spaziergänge und Picknicks.']],
 [21,-712,748,['Parvenets','Първенец','Parvenec','Parvenec','Parwenez'],['Village about 10 km south of Plovdiv on the Parvenetska river at the foot of the Rhodopes. In the centre: the churches of Sts Constantine and Helena and St. Fotinia.','Село на около 10 км южно от Пловдив на Първенецка река, в подножието на Родопите. В центъра са църквите „Св. св. Константин и Елена“ и „Св. Фотиния“.','Obec asi 10 km jižně od Plovdivu na Parvenecké řece, na úpatí Rodop. V centru stojí kostely sv. Konstantina a Eleny a sv. Fotinie.','Obec asi 10 km južne od Plovdivu na Parveneckej rieke, na úpätí Rodopov. V centre stoja kostoly sv. Konštantína a Heleny a sv. Fotinie.','Dorf etwa 10 km südlich von Plowdiw am Fluss Parwenezka am Fuß der Rhodopen. Im Zentrum die Kirchen der Hll. Konstantin und Helena und der Hl. Fotinia.']],
 [22,-398,821,['Markovo','Марково','Markovo','Markovo','Markowo'],['Neighbouring village of Parvenets at the foot of the Rhodopes, overlooking the Upper Thracian Plain.','Съседно на Първенец село в подножието на Родопите, с гледка към Горнотракийската низина.','Sousední obec Parvence na úpatí Rodop, s výhledem na celou Hornothráckou nížinu.','Susedná obec Parvenca na úpätí Rodopov, s výhľadom na celú Hornotrácku nížinu.','Nachbardorf von Parwenez am Fuß der Rhodopen mit Blick über die Oberthrakische Ebene.']],
 [23,-378,455,['Komatevo','Коматево','Komatevo','Komatevo','Komatewo'],['Plovdiv district on the southern edge of the city; the Komatevo road leads through it to Parvenets.','Квартал на южния край на Пловдив; през него минава Коматевско шосе към Първенец.','Plovdivská čtvrť na jižním okraji města, přes kterou vede Komatevská silnice do Parvence.','Plovdivská štvrť na južnom okraji mesta, cez ktorú vedie Komatevská cesta do Parvenca.','Plowdiwer Stadtteil am Südrand; durch ihn führt die Komatewo-Straße nach Parwenez.']],
 [24,-946,901,['St. Spas Chapel','Параклис „Св. Спас“','Kaple sv. Spasa','Kaplnka sv. Spasa','Kapelle Hl. Spas'],['Chapel south-west of Parvenets at the foot of the Rhodopes.','Параклис югозападно от Първенец, в подножието на Родопите.','Kaple jihozápadně od Parvence, na úpatí Rodop.','Kaplnka juhozápadne od Parvenca, na úpätí Rodopov.','Kapelle südwestlich von Parwenez am Fuß der Rhodopen.']],
 [25,-800,862,['Chapel of the Holy Virgin','Параклис „Св. Богородица“','Kaple sv. Bohorodičky','Kaplnka sv. Bohorodičky','Kapelle der Gottesmutter'],['Chapel on the southern edge of Parvenets, reached by a path lined with benches.','Параклис в южния край на Първенец, до който води пътека с пейки.','Kaple na jižním okraji Parvence, vede k ní cesta s lavičkami.','Kaplnka na južnom okraji Parvenca, vedie k nej cesta s lavičkami.','Kapelle am Südrand von Parwenez, zu der ein Weg mit Bänken führt.']],
 [26,-838,1071,['Hrabrino','Храбрино','Hrabrino','Hrabrino','Hrabrino'],['Village on the slopes of the Rhodopes above Parvenets; the St. Archangel chapel is nearby.','Село по склоновете на Родопите над Първенец; наблизо е параклисът „Св. Архангел“.','Vesnice na svazích Rodop nad Parvencem; nedaleko stojí kaple sv. Archanděla.','Dedina na svahoch Rodopov nad Parvencom; neďaleko stojí kaplnka sv. Archanjela.','Dorf an den Hängen der Rhodopen oberhalb von Parwenez; in der Nähe die Kapelle Hl. Erzengel.']],
 [27,-760,1634,['Dedovo','Дедово','Dedovo','Dedovo','Dedowo'],['Mountain village high in the Rhodopes, with the hamlet of Ravnishta close by.','Планинско село високо в Родопите, до махала Равнища.','Horská vesnice vysoko v Rodopech, nedaleko osady Ravništa.','Horská dedina vysoko v Rodopoch, neďaleko osady Ravništa.','Bergdorf hoch in den Rhodopen, nahe dem Weiler Rawnischta.']],
 [28,-1262,729,['Brestovitsa','Брестовица','Brestovica','Brestovica','Brestowiza'],['Large village west of Parvenets surrounded by vineyards; the St. Mina chapel is just outside.','Голямо село западно от Първенец сред лозя; край него е параклисът „Св. Мина“.','Velká vesnice západně od Parvence obklopená vinicemi; za ní stojí kaple sv. Miny.','Veľká dedina západne od Parvenca obklopená vinicami; za ňou stojí kaplnka sv. Miny.','Großes Dorf westlich von Parwenez inmitten von Weinbergen; am Rand die Kapelle Hl. Mina.']],
 [29,-28,848,['Belashtitsa','Белащица','Belaštica','Belaštica','Belaschtiza'],['Village at the foot of the Rhodopes south of Plovdiv, with the church of St. George the Victorious.','Село в подножието на Родопите южно от Пловдив, с църквата „Св. Георги Победоносец“.','Vesnice na úpatí Rodop jižně od Plovdivu s kostelem sv. Jiří Vítězného.','Dedina na úpätí Rodopov južne od Plovdivu s kostolom sv. Juraja Víťazného.','Dorf am Fuß der Rhodopen südlich von Plowdiw mit der Kirche des Hl. Georg des Siegreichen.']],
 [30,144,976,['Brestnik','Брестник','Brestnik','Brestnik','Brestnik'],['Village south-east of Belashtitsa, where the plain meets the mountains.','Село югоизточно от Белащица, където низината среща планината.','Vesnice jihovýchodně od Belaštice, kde se nížina potkává s horami.','Dedina juhovýchodne od Belaštice, kde sa nížina stretáva s horami.','Dorf südöstlich von Belaschtiza, wo die Ebene auf die Berge trifft.']],
 [31,-1061,1551,['Boykovo','Бойково','Bojkovo','Bojkovo','Boikowo'],['Mountain village with the churches of St. Archangel Michael and St. Athanasius and several chapels.','Планинско село с църквите „Св. Архангел Михаил“ и „Св. Атанас“ и няколко параклиса.','Horská vesnice s kostely sv. Archanděla Michaela a sv. Atanáše a několika kaplemi.','Horská dedina s kostolmi sv. Archanjela Michala a sv. Atanáza a niekoľkými kaplnkami.','Bergdorf mit den Kirchen Hl. Erzengel Michael und Hl. Athanasius sowie mehreren Kapellen.']],
 [32,50,712,['Branipole','Браниполе','Branipole','Branipole','Branipole'],['Village south of Plovdiv between Belashtitsa and Krumovo, at the edge of the plain.','Село южно от Пловдив между Белащица и Крумово, на края на низината.','Vesnice jižně od Plovdivu mezi Belašticí a Krumovem, na okraji nížiny.','Dedina južne od Plovdivu medzi Belašticou a Krumovom, na okraji nížiny.','Dorf südlich von Plowdiw zwischen Belaschtiza und Krumowo am Rand der Ebene.']],
 [33,-604,1191,['Izvor','Извор','Izvor','Izvor','Iswor'],['Small village in the Rhodope foothills south of Parvenets.','Малко село в подножието на Родопите южно от Първенец.','Malá vesnice v podhůří Rodop jižně od Parvence.','Malá dedina v podhorí Rodopov južne od Parvenca.','Kleines Dorf in den Ausläufern der Rhodopen südlich von Parwenez.']],
 [34,-1215,107,['Kadievo','Кадиево','Kadijevo','Kadijevo','Kadiewo'],['Village in the plain west of Plovdiv, surrounded by fields.','Село в низината западно от Пловдив, сред полета.','Vesnice v nížině západně od Plovdivu, obklopená poli.','Dedina v nížine západne od Plovdivu, obklopená poliami.','Dorf in der Ebene westlich von Plowdiw, umgeben von Feldern.']],
 [35,586,611,['Krumovo','Крумово','Krumovo','Krumovo','Krumowo'],['Village south-east of Plovdiv, next to Plovdiv Airport.','Село югоизточно от Пловдив, до летище Пловдив.','Vesnice jihovýchodně od Plovdivu, vedle letiště Plovdiv.','Dedina juhovýchodne od Plovdivu, vedľa letiska Plovdiv.','Dorf südöstlich von Plowdiw neben dem Flughafen Plowdiw.']],
 [36,-1346,2597,['Lilkovo','Лилково','Lilkovo','Lilkovo','Lilkowo'],['The southernmost village of the municipality, high in the Rhodopes.','Най-южното село на общината, високо в Родопите.','Nejjižnější vesnice obce, vysoko v Rodopech.','Najjužnejšia dedina obce, vysoko v Rodopoch.','Das südlichste Dorf der Gemeinde, hoch in den Rhodopen.']],
 [37,-919,-69,['Orizari','Оризари','Orizari','Orizari','Orisari'],['Village west of Plovdiv; its name recalls the rice fields once grown here.','Село западно от Пловдив; името му напомня за оризищата, отглеждани тук.','Vesnice západně od Plovdivu; její jméno připomíná zdejší rýžová pole.','Dedina západne od Plovdivu; jej meno pripomína tunajšie ryžové polia.','Dorf westlich von Plowdiw; der Name erinnert an die früheren Reisfelder.']],
 [38,-1094,2408,['Sitovo','Ситово','Sitovo','Sitovo','Sitowo'],['Rhodope village known for the Sitovo inscription and a nearby waterfall.','Родопско село, известно със Ситовския надпис и водопад наблизо.','Rodopská vesnice známá Sitovským nápisem a blízkým vodopádem.','Rodopská dedina známa Sitovským nápisom a blízkym vodopádom.','Rhodopendorf, bekannt für die Inschrift von Sitowo und einen Wasserfall in der Nähe.']],
 [39,-1744,1592,['Skobelevo','Скобелево','Skobelevo','Skobelevo','Skobelewo'],['Mountain village in the western part of the municipality.','Планинско село в западната част на общината.','Horská vesnice v západní části obce.','Horská dedina v západnej časti obce.','Bergdorf im Westen der Gemeinde.']],
 [40,-1474,-454,['Tsalapitsa','Цалапица','Calapica','Calapica','Zalapiza'],['One of the largest villages of the municipality, west of Plovdiv near the Maritsa.','Едно от най-големите села в общината, западно от Пловдив край Марица.','Jedna z největších vesnic obce, západně od Plovdivu u Marice.','Jedna z najväčších dedín obce, západne od Plovdivu pri Marici.','Eines der größten Dörfer der Gemeinde, westlich von Plowdiw an der Maritsa.']],
 [41,-1813,2104,['Churen','Чурен','Čuren','Čuren','Tschuren'],['Mountain village in the western Rhodopes, below the Varhovrah hut.','Планинско село в западните Родопи, под хижа „Върховръх“.','Horská vesnice v západních Rodopech, pod chatou Varhovrah.','Horská dedina v západných Rodopoch, pod chatou Varhovrah.','Bergdorf in den westlichen Rhodopen unterhalb der Hütte Warhowrah.']],
 [42,820,358,['Yagodovo','Ягодово','Jagodovo','Jagodovo','Jagodowo'],['Village east of Plovdiv, on the plain towards Asenovgrad.','Село източно от Пловдив, в низината към Асеновград.','Vesnice východně od Plovdivu, v nížině směrem k Asenovgradu.','Dedina východne od Plovdivu, v nížine smerom k Asenovgradu.','Dorf östlich von Plowdiw in der Ebene Richtung Assenowgrad.']],
 [43,-912,294,['Zlatitrap','Златитрап','Zlatitrap','Zlatitrap','Slatitrap'],['Village in the fields west of Plovdiv.','Село сред полетата западно от Пловдив.','Vesnice mezi poli západně od Plovdivu.','Dedina medzi poliami západne od Plovdivu.','Dorf zwischen den Feldern westlich von Plowdiw.']],
 [44,-1871,1116,['Ustina','Устина','Ustina','Ustina','Ustina'],['Village at the foot of the Rhodopes with the Ustina fortress and waterfall nearby.','Село в подножието на Родопите, до крепостта Устина и водопад.','Vesnice na úpatí Rodop s pevností Ustina a vodopádem nedaleko.','Dedina na úpätí Rodopov s pevnosťou Ustina a vodopádom neďaleko.','Dorf am Fuß der Rhodopen mit der Festung Ustina und einem Wasserfall in der Nähe.']],
 [45,-1155,2131,['Sitovo Waterfall','Ситовски водопад','Sitovský vodopád','Sitovský vodopád','Wasserfall von Sitowo'],['Waterfall in the forests above Sitovo.','Водопад в горите над Ситово.','Vodopád v lesích nad Sitovem.','Vodopád v lesoch nad Sitovom.','Wasserfall in den Wäldern oberhalb von Sitowo.']],
 [46,-1871,1226,['Ustina Waterfall','Устински водопад','Ustinský vodopád','Ustinský vodopád','Wasserfall von Ustina'],['Waterfall in the gorge above the village of Ustina.','Водопад в дерето над село Устина.','Vodopád v soutěsce nad vesnicí Ustina.','Vodopád v rokline nad dedinou Ustina.','Wasserfall in der Schlucht oberhalb von Ustina.']],
 [47,-1123,2213,['Shtutgrad','Щутград','Štutgrad','Štutgrad','Schtutgrad'],['Remains of a Thracian fortress near Sitovo.','Останки от тракийска крепост край Ситово.','Pozůstatky thrácké pevnosti u Sitova.','Pozostatky tráckej pevnosti pri Sitove.','Reste einer thrakischen Festung bei Sitowo.']],
 [48,-1695,1457,['Momino Kale','Момино кале','Momino kale','Momino kale','Momino Kale'],['Ruins of a Thracian fortress on a rocky hill in the western Rhodopes.','Руини на тракийска крепост на скалист хълм в западните Родопи.','Zbytky thrácké pevnosti na skalnatém kopci v západních Rodopech.','Zvyšky tráckej pevnosti na skalnatom kopci v západných Rodopoch.','Ruinen einer thrakischen Festung auf einem Felshügel in den westlichen Rhodopen.']],
 [49,-779,1240,['Gradets Fortress','Крепост „Градец“','Pevnost Gradec','Pevnosť Gradec','Festung Gradez'],['Ruins of an old fortress in the hills south of Hrabrino.','Руини на стара крепост в хълмовете южно от Храбрино.','Zbytky staré pevnosti v kopcích jižně od Hrabrina.','Zvyšky starej pevnosti v kopcoch južne od Hrabrina.','Ruinen einer alten Festung in den Hügeln südlich von Hrabrino.']],
 [50,-1840,1179,['Ustina Fortress','Крепост „Устина“','Pevnost Ustina','Pevnosť Ustina','Festung Ustina'],['Ruins of a fortress guarding the valley above Ustina.','Руини на крепост, пазила долината над Устина.','Zbytky pevnosti, která střežila údolí nad Ustinou.','Zvyšky pevnosti, ktorá strážila údolie nad Ustinou.','Ruinen einer Festung, die das Tal oberhalb von Ustina bewachte.']],
 [51,-737,1789,['Dakeritsa Rocks','Скали „Дакерица“','Skály Dakerica','Skaly Dakerica','Felsen Dakeriza'],['Rock formation with a viewpoint near Dedovo.','Скални образувания с гледка край Дедово.','Skalní útvar s vyhlídkou u Dedova.','Skalný útvar s vyhliadkou pri Dedove.','Felsformation mit Aussichtspunkt bei Dedowo.']],
 [52,-706,2607,['Garvanitsa Cave','Пещера „Гарваница“','Jeskyně Garvanica','Jaskyňa Garvanica','Höhle Garwaniza'],['Cave in the forests deep in the Rhodopes.','Пещера в горите дълбоко в Родопите.','Jeskyně v lesích hluboko v Rodopech.','Jaskyňa v lesoch hlboko v Rodopoch.','Höhle in den Wäldern tief in den Rhodopen.']],
 [53,-1691,1943,['Varhovrah Hut','Хижа „Върховръх“','Chata Varhovrah','Chata Varhovrah','Hütte Warhowrah'],['Mountain hut in the Rhodopes, a base for hiking.','Планинска хижа в Родопите, база за преходи.','Horská chata v Rodopech, výchozí bod pro túry.','Horská chata v Rodopoch, východisko pre túry.','Berghütte in den Rhodopen, Ausgangspunkt für Wanderungen.']],
 [54,-812,1683,['Ravnishta','Равнища','Ravništa','Ravništa','Rawnischta'],['Small hamlet next to Dedovo, high in the Rhodopes.','Малка махала до Дедово, високо в Родопите.','Malá osada vedle Dedova, vysoko v Rodopech.','Malá osada vedľa Dedova, vysoko v Rodopoch.','Kleiner Weiler neben Dedowo, hoch in den Rhodopen.']],
 [55,-810,1690,['Factory for Food and Dances','Фабрика за храна и танци','Továrna na jídlo a tanec','Fabrika na jedlo a tance','Fabrik für Essen und Tanz'],['Guesthouse in Ravnishta near Dedovo, across the river.','Къща за гости в Равнища край Дедово, отвъд реката.','Penzion v Ravništi u Dedova, za řekou.','Penzión v Ravništi pri Dedove, za riekou.','Gästehaus in Rawnischta bei Dedowo, jenseits des Flusses.']],
 [56,-465,5470,['Pamporovo ski resort','Курорт Пампорово','Lyžařské středisko Pamporovo','Lyžiarske stredisko Pamporovo','Skigebiet Pamporovo'],['Bulgaria\'s best-known Rhodope ski resort, about 1,650 m high near Smolyan. Pistes, lifts and buildings come from OpenStreetMap. Blue = easy, red = intermediate, black = difficult, green = beginners.','Най-известният ски курорт в Родопите, на около 1650 м близо до Смолян. Пистите, лифтовете и сградите са по данни от OpenStreetMap. Синьо = лесна, червено = средна, черно = трудна, зелено = за начинаещи.','Nejznámější lyžařské středisko Rodop, ve výšce asi 1 650 m u Smoljanu. Sjezdovky, lanovky a budovy podle OpenStreetMap. Modrá = lehká, červená = střední, černá = těžká, zelená = pro začátečníky.','Najznámejšie lyžiarske stredisko Rodopov, vo výške asi 1 650 m pri Smoljane. Zjazdovky, lanovky a budovy podľa OpenStreetMap. Modrá = ľahká, červená = stredná, čierna = ťažká, zelená = pre začiatočníkov.','Das bekannteste Skigebiet der Rhodopen, etwa 1.650 m hoch bei Smoljan. Pisten, Lifte und Gebäude nach OpenStreetMap. Blau = leicht, Rot = mittel, Schwarz = schwer, Grün = Anfänger.']],
 [57,-574,5623,['Snezhanka peak & TV tower','Връх Снежанка и телевизионната кула','Vrchol Sněžanka a televizní věž','Vrchol Snežanka a televízna veža','Gipfel Sneschanka & Fernsehturm'],['The top of Pamporovo at 1,926 m. Most chairlifts end here, next to the TV tower with its viewing platform.','Най-високата точка на Пампорово – 1926 м. Повечето седалкови лифтове стигат дотук, до телевизионната кула с площадка за наблюдение.','Nejvyšší bod Pamporova, 1 926 m. Většina sedačkových lanovek končí tady u televizní věže s vyhlídkou.','Najvyšší bod Pamporova, 1 926 m. Väčšina sedačkových lanoviek končí tu pri televíznej veži s vyhliadkou.','Der höchste Punkt von Pamporovo, 1.926 m. Die meisten Sessellifte enden hier am Fernsehturm mit Aussichtsplattform.']],
 [58,4762,-645,['Chirpan','Чирпан','Čirpan','Čirpan','Tschirpan'],['A town in Stara Zagora province on the Upper Thracian Plain, birthplace of the poet Peyo Yavorov. Streets and buildings from OpenStreetMap.','Град в област Стара Загора, в Горнотракийската низина, родното място на поета Пейо Яворов. Улиците и сградите са по OpenStreetMap.','Město v oblasti Stara Zagora v Hornothrácké nížině, rodiště básníka Pejo Javorova. Ulice a budovy podle OpenStreetMap.','Mesto v oblasti Stara Zagora v Hornotráckej nížine, rodisko básnika Pejo Javorova. Ulice a budovy podľa OpenStreetMap.','Stadt in der Provinz Stara Sagora in der Oberthrakischen Tiefebene, Geburtsort des Dichters Pejo Jaworow. Straßen und Gebäude nach OpenStreetMap.']],
 [59,4770,-668,['Peyo Yavorov House Museum','Къща музей „Пейо Яворов“','Dům-muzeum Pejo Javorova','Dom-múzeum Pejo Javorova','Pejo-Jaworow-Hausmuseum'],['The house museum of Peyo Yavorov, one of Bulgaria\'s best-known poets, who was born in Chirpan.','Къща музей на Пейо Яворов – един от най-известните български поети, роден в Чирпан.','Dům-muzeum Pejo Javorova, jednoho z nejznámějších bulharských básníků, rodáka z Čirpanu.','Dom-múzeum Pejo Javorova, jedného z najznámejších bulharských básnikov, rodáka z Čirpanu.','Hausmuseum von Pejo Jaworow, einem der bekanntesten Dichter Bulgariens, der in Tschirpan geboren wurde.']],
 [60,4790,-614,['Church of St Archangel Michael','Църква „Свети Архангел Михаил“','Kostel sv. archanděla Michaela','Kostol sv. archanjela Michala','Kirche des Erzengels Michael'],['One of the Orthodox churches of Chirpan.','Един от православните храмове в Чирпан.','Jeden z pravoslavných kostelů v Čirpanu.','Jeden z pravoslávnych kostolov v Čirpane.','Eine der orthodoxen Kirchen von Tschirpan.']],
 [61,7239,-3148,['Stara Zagora','Стара Загора','Stara Zagora','Stara Zagora','Stara Sagora'],['Capital of the province, one of the oldest cities in Europe, rebuilt with straight streets after it burned in 1877.','Областният център, един от най-старите градове в Европа, построен наново с прави улици след опожаряването през 1877 г.','Krajské město, jedno z nejstarších v Evropě, po požáru v roce 1877 postavené znovu s rovnými ulicemi.','Krajské mesto, jedno z najstarších v Európe, po požiari v roku 1877 postavené nanovo s rovnými ulicami.','Provinzhauptstadt, eine der ältesten Städte Europas, nach dem Brand von 1877 mit geraden Straßen neu aufgebaut.']],
 [62,7239,-3174,['Augusta Traiana forum','Античен форум „Августа Траяна“','Antické fórum Augusta Traiana','Antické fórum Augusta Traiana','Antikes Forum Augusta Traiana'],['The Roman forum of Augusta Traiana – the Roman name of Stara Zagora, after Emperor Trajan – in the middle of the modern city.','Римският форум на Августа Траяна – римското име на Стара Загора, по император Траян – в центъра на днешния град.','Římské fórum Augusty Traiany – římského jména Staré Zagory podle císaře Traiana – uprostřed dnešního města.','Rímske fórum Augusty Traiany – rímskeho mena Starej Zagory podľa cisára Traiana – uprostred dnešného mesta.','Das römische Forum von Augusta Traiana – der römische Name Stara Sagoras nach Kaiser Trajan – mitten in der heutigen Stadt.']],
 [63,7115,-3145,['Neolithic Dwellings Museum','Музей „Неолитни жилища“','Muzeum neolitických obydlí','Múzeum neolitických obydlí','Museum der Jungsteinzeit-Häuser'],['Two houses from the 6th millennium BC, preserved where they stood – among the best-preserved Neolithic homes in Europe.','Две къщи от VI хилядолетие пр.н.е., запазени на мястото си – сред най-добре запазените неолитни жилища в Европа.','Dva domy z 6. tisíciletí př. n. l. zachované na původním místě – patří k nejzachovalejším neolitickým obydlím v Evropě.','Dva domy zo 6. tisícročia pred n. l. zachované na pôvodnom mieste – patria k najzachovalejším neolitickým obydliam v Európe.','Zwei Häuser aus dem 6. Jahrtausend v. Chr. an ihrem Originalplatz – unter den am besten erhaltenen jungsteinzeitlichen Häusern Europas.']],
 [64,5320,-5311,['Kazanlak','Казанлък','Kazanlak','Kazanlak','Kasanlak'],['The town of the Rose Valley, between the Balkan Mountains and Sredna Gora, famous for Bulgarian rose oil.','Градът в Розовата долина, между Стара планина и Средна гора, прочут с българското розово масло.','Město v Růžovém údolí mezi Starou planinou a Srednou Gorou, proslulé bulharským růžovým olejem.','Mesto v Ružovom údolí medzi Starou planinou a Srednou Gorou, preslávené bulharským ružovým olejom.','Die Stadt im Rosental zwischen Balkan und Sredna Gora, berühmt für bulgarisches Rosenöl.']],
 [65,5368,-5385,['Thracian Tomb of Kazanlak','Казанлъшка тракийска гробница','Thrácká hrobka v Kazanlaku','Trácka hrobka v Kazanlaku','Thrakergrab von Kasanlak'],['A Thracian tomb from the 4th century BC with famous frescoes, on the UNESCO World Heritage list since 1979.','Тракийска гробница от IV в. пр.н.е. с прочути стенописи, в списъка на ЮНЕСКО от 1979 г.','Thrácká hrobka ze 4. století př. n. l. se slavnými freskami, na seznamu UNESCO od roku 1979.','Trácka hrobka zo 4. storočia pred n. l. so slávnymi freskami, na zozname UNESCO od roku 1979.','Thrakisches Grab aus dem 4. Jh. v. Chr. mit berühmten Fresken, seit 1979 UNESCO-Welterbe.']],
 [66,5279,-5357,['Rose Museum','Музей на розата','Muzeum růže','Múzeum ruže','Rosenmuseum'],['A museum about rose growing and rose oil distilling, next to a rose garden.','Музей за розопроизводството и дестилирането на розово масло, до розариум.','Muzeum pěstování růží a destilace růžového oleje, vedle rozária.','Múzeum pestovania ruží a destilácie ružového oleja, vedľa rozária.','Ein Museum über Rosenanbau und Rosenöl-Destillation, neben einem Rosengarten.']],
 [67,4790,-6390,['Shipka Memorial Church','Храм-паметник „Рождество Христово“','Pamětní chrám v Šipce','Pamätný chrám v Šipke','Gedächtniskirche Schipka'],['A church with golden domes built in memory of the soldiers who fell at Shipka Pass in the war of 1877–78.','Храм със златни куполи, издигнат в памет на загиналите на Шипченския проход във войната от 1877–78 г.','Chrám se zlatými kopulemi postavený na památku vojáků padlých v průsmyku Šipka ve válce 1877–78.','Chrám so zlatými kupolami postavený na pamiatku vojakov padlých v priesmyku Šipka vo vojne 1877–78.','Kirche mit goldenen Kuppeln zum Gedenken an die am Schipkapass im Krieg 1877–78 Gefallenen.']],
 [68,4825,-6213,['Tomb of Seuthes III','Гробницата на Севт III (Голяма Косматка)','Hrobka Seutha III.','Hrobka Seutha III.','Grab von Seuthes III.'],['The Golyama Kosmatka mound, where archaeologists found the tomb of the Thracian king Seuthes III in 2004.','Могилата Голяма Косматка, където през 2004 г. археолози откриват гробницата на тракийския цар Севт III.','Mohyla Goljama Kosmatka, kde archeologové v roce 2004 objevili hrobku thráckého krále Seutha III.','Mohyla Goľama Kosmatka, kde archeológovia v roku 2004 objavili hrobku tráckeho kráľa Seutha III.','Der Hügel Goljama Kosmatka, in dem Archäologen 2004 das Grab des Thrakerkönigs Seuthes III. fanden.']],
 [69,4639,-5319,['Koprinka reservoir','Язовир Копринка','Přehrada Koprinka','Priehrada Koprinka','Stausee Koprinka'],['A reservoir west of Kazanlak; the ancient Thracian city of Seuthopolis lies under its water.','Язовир западно от Казанлък; под водите му лежи древният тракийски град Севтополис.','Přehrada západně od Kazanlaku; pod její hladinou leží starověké thrácké město Seuthopolis.','Priehrada západne od Kazanlaku; pod jej hladinou leží staroveké trácke mesto Seuthopolis.','Stausee westlich von Kasanlak; unter seinem Wasser liegt die antike Thrakerstadt Seuthopolis.']],
 [70,3773,-5033,['Pavel Banya','Павел баня','Pavel Baňa','Pavel Baňa','Pawel Banja'],['A spa town in the Rose Valley known for its warm mineral springs.','Балнеоложки град в Розовата долина, известен с топлите си минерални извори.','Lázeňské město v Růžovém údolí známé teplými minerálními prameny.','Kúpeľné mesto v Ružovom údolí známe teplými minerálnymi prameňmi.','Kurstadt im Rosental, bekannt für ihre warmen Mineralquellen.']],
 [71,9783,-1637,['Radnevo','Раднево','Radnevo','Radnevo','Radnewo'],['A town in the coal-mining area of Maritsa Iztok, birthplace of the poet Geo Milev.','Град в миньорския район „Марица Изток“, родното място на поета Гео Милев.','Město v uhelné oblasti Marica-východ, rodiště básníka Gea Mileva.','Mesto v uhoľnej oblasti Marica-východ, rodisko básnika Gea Mileva.','Stadt im Kohlerevier Mariza-Ost, Geburtsort des Dichters Geo Milew.']],
 [72,9234,33,['Galabovo','Гълъбово','Galabovo','Galabovo','Galabowo'],['The town next to the Maritsa Iztok energy complex, the largest in South-Eastern Europe.','Градът до енергийния комплекс „Марица Изток“ – най-големия в Югоизточна Европа.','Město u energetického komplexu Marica-východ, největšího v jihovýchodní Evropě.','Mesto pri energetickom komplexe Marica-východ, najväčšom v juhovýchodnej Európe.','Die Stadt am Energiekomplex Mariza-Ost, dem größten in Südosteuropa.']],
 [73,-792,879,['Parvenets Waterfall & eco trail','Първенецки водопад и екопътека','Vodopád a naučná stezka Parvenec','Vodopád a náučný chodník Parvenec','Wasserfall & Ökopfad Parwenez'],['A small waterfall on the Tamrashka river above Parvenets, with a path of benches, a chapel of St Mary, a spring and a picnic place. Along the river you can see old stone ruins.','Малък водопад на Тъмрашка река над Първенец, с пътека с пейки, параклис „Св. Богородица“, чешма и място за пикник. По реката се виждат стари каменни руини.','Malý vodopád na řece Tamraška nad Parvencem, se stezkou s lavičkami, kaplí sv. Marie, pramenem a místem na piknik. U řeky jsou vidět staré kamenné zříceniny.','Malý vodopád na rieke Tamraška nad Parvencom, s chodníkom s lavičkami, kaplnkou sv. Márie, prameňom a miestom na piknik. Pri rieke vidno staré kamenné zrúcaniny.','Ein kleiner Wasserfall an der Tamraschka über Parwenez, mit einem Weg voller Bänke, einer Marienkapelle, einer Quelle und einem Picknickplatz. Am Fluss sieht man alte Steinruinen.']],
 [74,-10412,3384,['Bansko','Банско','Bansko','Bansko','Bansko'],['Bulgaria’s biggest ski resort, an old town at the foot of the Pirin mountains. Pistes, lifts, streets and paths from OpenStreetMap.','Най-големият ски курорт в България – стар град в подножието на Пирин. Писти, лифтове, улици и пътеки по OpenStreetMap.','Největší bulharské lyžařské středisko, staré město na úpatí Pirinu. Sjezdovky, lanovky, ulice a stezky podle OpenStreetMap.','Najväčšie bulharské lyžiarske stredisko, staré mesto na úpätí Pirinu. Zjazdovky, lanovky, ulice a chodníky podľa OpenStreetMap.','Bulgariens größtes Skigebiet, eine alte Stadt am Fuß des Pirin. Pisten, Lifte, Straßen und Wege nach OpenStreetMap.']],
 [75,-9438,-1380,['Borovets','Боровец','Borovec','Borovec','Borowez'],['The oldest winter resort in Bulgaria, in the Rila mountains below Musala, the highest peak of the Balkans (2,925 m).','Най-старият зимен курорт в България, в Рила под Мусала – най-високия връх на Балканите (2925 м).','Nejstarší zimní středisko v Bulharsku, v pohoří Rila pod Musalou, nejvyšší horou Balkánu (2 925 m).','Najstaršie zimné stredisko v Bulharsku, v pohorí Rila pod Musalou, najvyšším vrchom Balkánu (2 925 m).','Der älteste Wintersportort Bulgariens, im Rila-Gebirge unter dem Musala, dem höchsten Gipfel des Balkans (2.925 m).']],
 [76,-528,4642,['Chepelare & Mechi Chal','Чепеларе и Мечи чал','Čepelare a Meči čal','Čepelare a Meči čal','Tschepelare & Metschi Tschal'],['A small Rhodope town right next to Pamporovo, with its own ski area on Mechi Chal ("Bear Peak", 1,873 m).','Малък родопски град точно до Пампорово, със собствена ски зона на връх Мечи чал (1873 м).','Malé rodopské město hned vedle Pamporova s vlastním lyžařským areálem na Meči čalu („Medvědí vrch“, 1 873 m).','Malé rodopské mesto hneď vedľa Pamporova s vlastným lyžiarskym areálom na Meči čale („Medvedí vrch“, 1 873 m).','Kleine Rhodopenstadt direkt neben Pamporovo mit eigenem Skigebiet am Metschi Tschal („Bärengipfel“, 1.873 m).']],
 [77,-9776,3584,['Dobrinishte','Добринище','Dobrinište','Dobrinište','Dobrinischte'],['A quiet spa town next to Bansko, known for mineral springs and a chairlift up to the Bezbog hut in Pirin.','Спокоен балнеоложки град до Банско, известен с минералните си извори и седалковия лифт до хижа Безбог в Пирин.','Klidné lázeňské město vedle Banska, známé minerálními prameny a sedačkovou lanovkou k chatě Bezbog v Pirinu.','Pokojné kúpeľné mesto vedľa Banska, známe minerálnymi prameňmi a sedačkovou lanovkou k chate Bezbog v Pirine.','Ruhiger Kurort neben Bansko, bekannt für Mineralquellen und den Sessellift zur Besbog-Hütte im Pirin.']],
 [78,1057,1492,['Asenovgrad','Асеновград','Asenovgrad','Asenovgrad','Assenowgrad'],['A town at the gate of the Rhodopes, where the Chepelarska river leaves the mountains. Known for wine and for its many churches and chapels.','Град пред вратите на Родопите, където Чепеларска река излиза от планината. Известен с виното и с многото си църкви и параклиси.','Město u brány Rodop, kde řeka Čepelarska opouští hory. Známé vínem a množstvím kostelů a kaplí.','Mesto pri bráne Rodopov, kde rieka Čepelarska opúšťa hory. Známe vínom a množstvom kostolov a kaplniek.','Stadt am Tor zu den Rhodopen, wo die Tschepelarska die Berge verlässt. Bekannt für Wein und ihre vielen Kirchen und Kapellen.']],
 [79,1026,1730,['Asen’s Fortress','Асенова крепост','Asenova pevnost','Asenova pevnosť','Assen-Festung'],['A medieval fortress on a steep rock above the river. Its best-preserved building is the two-storey Church of the Holy Mother of God from the 12th–13th century.','Средновековна крепост на стръмна скала над реката. Най-добре запазена е двуетажната църква „Света Богородица Петричка“ от XII–XIII век.','Středověká pevnost na strmé skále nad řekou. Nejlépe zachovaný je dvoupatrový kostel Svaté Bohorodičky z 12.–13. století.','Stredoveká pevnosť na strmej skale nad riekou. Najlepšie zachovaný je dvojpodlažný kostol Svätej Bohorodičky z 12.–13. storočia.','Mittelalterliche Festung auf einem steilen Felsen über dem Fluss. Am besten erhalten ist die zweistöckige Muttergotteskirche aus dem 12.–13. Jahrhundert.']],
 [80,828,2223,['Bachkovo Monastery','Бачковски манастир','Bačkovský klášter','Bačkovský kláštor','Batschkowo-Kloster'],['One of the oldest and largest monasteries in Bulgaria, founded in 1083 in the valley of the Chepelarska river.','Един от най-старите и най-големите манастири в България, основан през 1083 г. в долината на Чепеларска река.','Jeden z nejstarších a největších klášterů v Bulharsku, založený roku 1083 v údolí řeky Čepelarska.','Jeden z najstarších a najväčších kláštorov v Bulharsku, založený v roku 1083 v údolí rieky Čepelarska.','Eines der ältesten und größten Klöster Bulgariens, 1083 im Tal der Tschepelarska gegründet.']],
 [81,479,-5521,['Karlovo','Карлово','Karlovo','Karlovo','Karlowo'],['A town in the Rose Valley below the Balkan Mountains, birthplace of the national hero Vasil Levski.','Град в Розовата долина под Стара планина, родното място на Васил Левски.','Město v Růžovém údolí pod Starou planinou, rodiště národního hrdiny Vasila Levského.','Mesto v Ružovom údolí pod Starou planinou, rodisko národného hrdinu Vasila Levského.','Stadt im Rosental unter dem Balkangebirge, Geburtsort des Nationalhelden Wassil Lewski.']],
 [82,41,-5700,['Sopot','Сопот','Sopot','Sopot','Sopot'],['A small town under the steep slopes of the Balkan Mountains, birthplace of the writer Ivan Vazov; popular for paragliding.','Малък град под стръмните склонове на Стара планина, родното място на Иван Вазов; известен с парапланеризма.','Městečko pod strmými svahy Staré planiny, rodiště spisovatele Ivana Vazova; oblíbené pro paragliding.','Mestečko pod strmými svahmi Starej planiny, rodisko spisovateľa Ivana Vazova; obľúbené pre paragliding.','Kleinstadt unter den steilen Hängen des Balkans, Geburtsort des Schriftstellers Iwan Wasow; beliebt bei Gleitschirmfliegern.']],
 [83,1866,-5232,['Kalofer','Калофер','Kalofer','Kalofer','Kalofer'],['A mountain town on the Tundzha river, birthplace of the poet and revolutionary Hristo Botev.','Планински град на река Тунджа, родното място на поета и революционер Христо Ботев.','Horské město na řece Tundže, rodiště básníka a revolucionáře Christa Boteva.','Horské mesto na rieke Tundža, rodisko básnika a revolucionára Christa Boteva.','Bergstadt an der Tundscha, Geburtsort des Dichters und Revolutionärs Christo Botew.']],
 [84,-339,-4019,['Hisarya','Хисаря','Chisarja','Chisarja','Chissarja'],['A spa town with warm mineral springs and some of the best-preserved Roman town walls in Bulgaria.','Балнеоложки град с топли минерални извори и едни от най-добре запазените римски крепостни стени в България.','Lázeňské město s teplými minerálními prameny a jedněmi z nejzachovalejších římských hradeb v Bulharsku.','Kúpeľné mesto s teplými minerálnymi prameňmi a jednými z najzachovalejších rímskych hradieb v Bulharsku.','Kurstadt mit warmen Mineralquellen und einer der besterhaltenen römischen Stadtmauern Bulgariens.']],
 [85,-2312,1102,['Krichim','Кричим','Kričim','Kričim','Kritschim'],['A town where the Vacha river leaves the Rhodopes and enters the Thracian plain.','Град, където река Въча излиза от Родопите и навлиза в Тракийската низина.','Město, kde řeka Vača opouští Rodopy a vtéká do Thrácké nížiny.','Mesto, kde rieka Vača opúšťa Rodopy a vteká do Tráckej nížiny.','Stadt, wo die Watscha die Rhodopen verlässt und in die Thrakische Ebene fließt.']],
 [86,-11784,-6186,['Sofia','София','Sofie','Sofia','Sofia'],['The capital of Bulgaria, at the foot of Vitosha mountain.','Столицата на България, в подножието на Витоша.','Hlavní město Bulharska na úpatí pohoří Vitoša.','Hlavné mesto Bulharska na úpätí pohoria Vitoša.','Die Hauptstadt Bulgariens am Fuß des Witoscha-Gebirges.']],
 [87,26139,-11933,['Varna','Варна','Varna','Varna','Warna'],['The largest city on the Bulgarian Black Sea coast, often called the sea capital.','Най-големият град на българското Черноморие, наричан често морската столица.','Největší město na bulharském pobřeží Černého moře, často zvané mořská metropole.','Najväčšie mesto na bulharskom pobreží Čierneho mora, často nazývané morská metropola.','Die größte Stadt an der bulgarischen Schwarzmeerküste, oft „Meereshauptstadt“ genannt.']],
 [88,22406,-4039,['Burgas','Бургас','Burgas','Burgas','Burgas'],['A port city on the southern Black Sea coast, surrounded by large lakes.','Пристанищен град на южното Черноморие, заобиколен от големи езера.','Přístavní město na jižním pobřeží Černého moře, obklopené velkými jezery.','Prístavné mesto na južnom pobreží Čierneho mora, obklopené veľkými jazerami.','Hafenstadt an der südlichen Schwarzmeerküste, umgeben von großen Seen.']],
 [89,7169,-10393,['Veliko Tarnovo','Велико Търново','Veliko Tarnovo','Veliko Tarnovo','Weliko Tarnowo'],['The old capital on the bends of the Yantra river, with the Tsarevets fortress on a hill.','Старата столица в завоите на река Янтра, с крепостта Царевец на хълма.','Staré hlavní město v meandrech řeky Jantry s pevností Carevec na kopci.','Staré hlavné mesto v meandroch rieky Jantra s pevnosťou Carevec na kopci.','Die alte Hauptstadt in den Schleifen der Jantra, mit der Festung Zarewez auf einem Hügel.']],
 [90,10046,-18854,['Ruse','Русе','Ruse','Ruse','Russe'],['The largest Bulgarian port on the Danube, linked to Romania by the Danube Bridge.','Най-голямото българско пристанище на Дунав, свързано с Румъния чрез Дунав мост.','Největší bulharský přístav na Dunaji, spojený s Rumunskem mostem přes Dunaj.','Najväčší bulharský prístav na Dunaji, spojený s Rumunskom mostom cez Dunaj.','Der größte bulgarische Donauhafen, durch die Donaubrücke mit Rumänien verbunden.']],
 [91,-11632,95,['Rila Monastery','Рилски манастир','Rilský klášter','Rilský kláštor','Rila-Kloster'],['The largest and most famous monastery in Bulgaria, deep in the Rila mountains.','Най-големият и най-известен манастир в България, дълбоко в Рила планина.','Největší a nejznámější klášter v Bulharsku, hluboko v pohoří Rila.','Najväčší a najznámejší kláštor v Bulharsku, hlboko v pohorí Rila.','Das größte und bekannteste Kloster Bulgariens, tief im Rila-Gebirge.']],
 [92,-13693,1457,['Blagoevgrad','Благоевград','Blagoevgrad','Blagoevgrad','Blagoewgrad'],['A university town and the centre of south-western Bulgaria, with the old Varosha quarter.','Университетски град и център на Югозападна България със стария квартал Вароша.','Univerzitní město a centrum jihozápadního Bulharska se starou čtvrtí Varoša.','Univerzitné mesto a centrum juhozápadného Bulharska so starou štvrťou Varoša.','Universitätsstadt und Zentrum Südwestbulgariens mit dem alten Viertel Waroscha.']],
 [93,-1082,-14104,['Pleven','Плевен','Pleven','Pleven','Plewen'],['Known for the Pleven Panorama, which recalls the siege of 1877 in the war that freed Bulgaria.','Известен с Панорамата „Плевенска епопея“, посветена на обсадата от 1877 г.','Známý Plevenskou panoramou, která připomíná obléhání z roku 1877.','Známy Plevenskou panorámou, ktorá pripomína obliehanie z roku 1877.','Bekannt für das Panorama von Plewen, das an die Belagerung von 1877 erinnert.']],
 [94,17965,-12561,['Shumen','Шумен','Šumen','Šumen','Schumen'],['A city below a large fortress and the huge monument “1300 Years of Bulgaria”; the Madara Rider is nearby.','Град под голяма крепост и огромния паметник „1300 години България“; наблизо е Мадарският конник.','Město pod velkou pevností a obřím památníkem „1300 let Bulharska“; nedaleko je Madarský jezdec.','Mesto pod veľkou pevnosťou a obrovským pamätníkom „1300 rokov Bulharska“; neďaleko je Madarský jazdec.','Stadt unter einer großen Festung und dem riesigen Denkmal „1300 Jahre Bulgarien“; in der Nähe liegt der Reiter von Madara.']],
 [95,25438,-15884,['Dobrich','Добрич','Dobrič','Dobrič','Dobritsch'],['The centre of Dobrudzha, the wide plain that is called the granary of Bulgaria.','Център на Добруджа – широката равнина, наричана житницата на България.','Centrum Dobrudže, široké roviny, které se říká obilnice Bulharska.','Centrum Dobrudže, širokej roviny, ktorej sa hovorí obilnica Bulharska.','Zentrum der Dobrudscha, der weiten Ebene, die als Kornkammer Bulgariens gilt.']],
 [96,12933,-6009,['Sliven','Сливен','Sliven','Sliven','Sliwen'],['A town at the foot of the Blue Rocks, known as the town of the hundred voivodes.','Град в подножието на Сините камъни, известен като града на стоте войводи.','Město na úpatí Modrých skal, známé jako město sta vojvodů.','Mesto na úpätí Modrých skál, známe ako mesto sto vojvodov.','Stadt am Fuß der Blauen Felsen, bekannt als Stadt der hundert Woiwoden.']],
 [97,14545,-3806,['Yambol','Ямбол','Jambol','Jambol','Jambol'],['A town on the Tundzha river; the ancient Thracian town of Kabile lies close by.','Град на река Тунджа; наблизо е древният тракийски град Кабиле.','Město na řece Tundža; nedaleko leží starověké thrácké město Kabile.','Mesto na rieke Tundža; neďaleko leží staroveké trácke mesto Kabile.','Stadt an der Tundscha; in der Nähe liegt die antike thrakische Stadt Kabile.']],
 [98,6661,2309,['Haskovo','Хасково','Chaskovo','Chaskovo','Chaskowo'],['A city in southern Bulgaria with a very tall statue of the Virgin Mary above the centre.','Град в Южна България с много висока статуя на Света Богородица над центъра.','Město na jihu Bulharska s velmi vysokou sochou Panny Marie nad centrem.','Mesto na juhu Bulharska s veľmi vysokou sochou Panny Márie nad centrom.','Stadt in Südbulgarien mit einer sehr hohen Marienstatue über dem Zentrum.']],
 [99,5146,5547,['Kardzhali','Кърджали','Kărdžali','Kărdžali','Kardschali'],['A town in the Eastern Rhodopes on the Arda river between two reservoirs; the rock city of Perperikon is nearby.','Град в Източните Родопи на река Арда между два язовира; наблизо е скалният град Перперикон.','Město ve Východních Rodopech na řece Arda mezi dvěma přehradami; nedaleko je skalní město Perperikon.','Mesto vo Východných Rodopoch na rieke Arda medzi dvoma priehradami; neďaleko je skalné mesto Perperikon.','Stadt in den Ostrhodopen an der Arda zwischen zwei Stauseen; in der Nähe liegt die Felsenstadt Perperikon.']],
 [100,-299,6307,['Smolyan','Смолян','Smoljan','Smoľan','Smoljan'],['A long mountain town in the heart of the Rhodopes with a planetarium, close to Pamporovo.','Дълъг планински град в сърцето на Родопите с планетариум, близо до Пампорово.','Dlouhé horské město v srdci Rodop s planetáriem, blízko Pamporova.','Dlhé horské mesto v srdci Rodopov s planetáriom, blízko Pamporova.','Lang gestreckte Bergstadt im Herzen der Rhodopen mit Planetarium, nahe Pamporowo.']],
 [101,-3444,-517,['Pazardzhik','Пазарджик','Pazardžik','Pazardžik','Pasardschik'],['A town on the Maritsa west of Plovdiv; its cathedral church has a famous carved walnut iconostasis.','Град на Марица западно от Пловдив; съборната му църква има прочут резбован орехов иконостас.','Město na Marici západně od Plovdivu; jeho chrám má slavný vyřezávaný ořechový ikonostas.','Mesto na Marici západne od Plovdivu; jeho chrám má slávny vyrezávaný orechový ikonostas.','Stadt an der Mariza westlich von Plowdiw; ihre Kathedralkirche hat eine berühmte geschnitzte Ikonostase aus Nussholz.']],
 [102,-14186,-5201,['Pernik','Перник','Pernik','Pernik','Pernik'],['A mining town south-west of Sofia, home of the Surva festival of masked dancers.','Миньорски град югозападно от София, домакин на фестивала на маскарадните игри „Сурва“.','Hornické město jihozápadně od Sofie, kde se koná festival masek Surva.','Banícke mesto juhozápadne od Sofie, kde sa koná festival masiek Surva.','Bergbaustadt südwestlich von Sofia, Heimat des Maskenfestivals Surwa.']],
 [103,-17009,-1547,['Kyustendil','Кюстендил','Kjustendil','Kjustendil','Kjustendil'],['A spa town with warm mineral springs, surrounded by cherry orchards; in Roman times it was called Pautalia.','Балнеоложки град с топли минерални извори сред черешови градини; през римско време се е наричал Пауталия.','Lázeňské město s teplými minerálními prameny mezi třešňovými sady; za Římanů se jmenovalo Pautalia.','Kúpeľné mesto s teplými minerálnymi prameňmi medzi čerešňovými sadmi; za Rimanov sa volalo Pautalia.','Kurstadt mit warmen Mineralquellen inmitten von Kirschgärten; in römischer Zeit hieß sie Pautalia.']],
 [104,-15455,-20524,['Vidin','Видин','Vidin','Vidin','Widin'],['A town on the Danube with Baba Vida, the best-preserved medieval castle in Bulgaria.','Град на Дунав с Баба Вида – най-добре запазената средновековна крепост в България.','Město na Dunaji s hradem Baba Vida, nejlépe zachovaným středověkým hradem v Bulharsku.','Mesto na Dunaji s hradom Baba Vida, najlepšie zachovaným stredovekým hradom v Bulharsku.','Stadt an der Donau mit Baba Wida, der besterhaltenen mittelalterlichen Burg Bulgariens.']],
 [105,-12622,-14103,['Montana','Монтана','Montana','Montana','Montana'],['A town in north-western Bulgaria below the Balkan Mountains, next to the Ogosta reservoir.','Град в Северозападна България под Стара планина, до язовир Огоста.','Město na severozápadě Bulharska pod Starou planinou, u přehrady Ogosta.','Mesto na severozápade Bulharska pod Starou planinou, pri priehrade Ogosta.','Stadt in Nordwestbulgarien unterhalb des Balkangebirges, am Ogosta-Stausee.']],
 [106,-9916,-11809,['Vratsa','Враца','Vraca','Vraca','Wraza'],['A town right under the high cliffs of the Vratsa Balkan; the Ledenika cave is nearby.','Град точно под високите скали на Врачанския Балкан; наблизо е пещерата Леденика.','Město přímo pod vysokými skalami Vračanského Balkánu; nedaleko je jeskyně Ledenika.','Mesto priamo pod vysokými skalami Vračanského Balkánu; neďaleko je jaskyňa Ledenika.','Stadt direkt unter den hohen Felsen des Wraza-Balkans; in der Nähe liegt die Höhle Ledenika.']],
 [107,-277,-11054,['Lovech','Ловеч','Loveč','Loveč','Lowetsch'],['A town on the Osam river, known for its Covered Bridge with small shops.','Град на река Осъм, известен с Покрития мост с малки дюкяни.','Město na řece Osăm, známé Krytým mostem s malými krámky.','Mesto na rieke Osăm, známe Krytým mostom s malými obchodíkmi.','Stadt am Fluss Osam, bekannt für ihre Überdachte Brücke mit kleinen Läden.']],
 [108,4680,-8116,['Gabrovo','Габрово','Gabrovo','Gabrovo','Gabrowo'],['A long town on the Yantra near the centre of Bulgaria, known for humour; the open-air museum Etar is nearby.','Дълъг град на Янтра близо до центъра на България, известен с хумора си; наблизо е музеят на открито „Етър“.','Dlouhé město na Jantře poblíž středu Bulharska, známé humorem; nedaleko je skanzen Etăr.','Dlhé mesto na Jantre blízko stredu Bulharska, známe humorom; neďaleko je skanzen Etăr.','Lang gestreckte Stadt an der Jantra nahe der Mitte Bulgariens, bekannt für Humor; in der Nähe liegt das Freilichtmuseum Etar.']],
 [109,15055,-12299,['Targovishte','Търговище','Tărgovište','Tărgovište','Targowischte'],['An old market town in north-eastern Bulgaria; its name means “market place”.','Стар пазарен град в Североизточна България; името му означава „място за търговия“.','Staré trhové město na severovýchodě Bulharska; jeho jméno znamená „tržiště“.','Staré trhové mesto na severovýchode Bulharska; jeho meno znamená „trhovisko“.','Alte Marktstadt in Nordostbulgarien; ihr Name bedeutet „Marktplatz“.']],
 [110,14648,-15405,['Razgrad','Разград','Razgrad','Razgrad','Rasgrad'],['A town built next to the Roman town of Abritus, with the large Ibrahim Pasha Mosque in the centre.','Град до римския град Абритус, с голямата джамия „Ибрахим паша“ в центъра.','Město vedle římského města Abritus, s velkou mešitou Ibrahima paši v centru.','Mesto vedľa rímskeho mesta Abritus, s veľkou mešitou Ibrahima pašu v centre.','Stadt neben der römischen Stadt Abritus, mit der großen Ibrahim-Pascha-Moschee im Zentrum.']],
 [111,20733,-22000,['Silistra','Силистра','Silistra','Silistra','Silistra'],['A port on the Danube in the far north-east; the Srebarna lake reserve with pelicans is nearby.','Пристанище на Дунав в най-североизточната част; наблизо е резерватът Сребърна с пеликани.','Přístav na Dunaji na dalekém severovýchodě; nedaleko je rezervace jezera Srebărna s pelikány.','Prístav na Dunaji na ďalekom severovýchode; neďaleko je rezervácia jazera Srebărna s pelikánmi.','Hafen an der Donau im äußersten Nordosten; in der Nähe liegt das Reservat Srebarna-See mit Pelikanen.']],
 [112,24505,-5775,['Nesebar','Несебър','Nesebăr','Nesebăr','Nessebar'],['An ancient town on a small rocky peninsula in the Black Sea, a UNESCO World Heritage site.','Древен град на малък скалист полуостров в Черно море, обект на световното наследство на ЮНЕСКО.','Starobylé město na malém skalnatém poloostrově v Černém moři, památka UNESCO.','Starobylé mesto na malom skalnatom polostrove v Čiernom mori, pamiatka UNESCO.','Antike Stadt auf einer kleinen Felshalbinsel im Schwarzen Meer, UNESCO-Welterbe.']],
 [113,24319,-3074,['Sozopol','Созопол','Sozopol','Sozopol','Sosopol'],['One of the oldest towns on the Bulgarian coast, founded by Greeks as Apollonia.','Един от най-старите градове по българския бряг, основан от гърци като Аполония.','Jedno z nejstarších měst na bulharském pobřeží, založené Řeky jako Apollonia.','Jedno z najstarších miest na bulharskom pobreží, založené Grékmi ako Apollonia.','Eine der ältesten Städte an der bulgarischen Küste, von Griechen als Apollonia gegründet.']],
 [114,-3230,-5516,['Koprivshtitsa','Копривщица','Koprivštica','Koprivštica','Kopriwschtiza'],['A museum town of colourful Revival houses; the April Uprising of 1876 began here.','Град музей с пъстри възрожденски къщи; тук започва Априлското въстание през 1876 г.','Muzejní město barevných obrozeneckých domů; zde roku 1876 začalo Dubnové povstání.','Múzejné mesto farebných obrodeneckých domov; tu sa v roku 1876 začalo Aprílové povstanie.','Museumsstadt mit bunten Häusern der Wiedergeburtszeit; hier begann 1876 der Aprilaufstand.']],
 [115,-17110,-16500,['Belogradchik Rocks','Белоградчишки скали','Bělogradčické skály','Belogradčické skaly','Felsen von Belogradtschik'],['Tall red sandstone rocks in strange shapes, with a fortress built right among them.','Високи червени пясъчникови скали с причудливи форми и крепост, вградена сред тях.','Vysoké červené pískovcové skály podivných tvarů s pevností postavenou přímo mezi nimi.','Vysoké červené pieskovcové skaly zvláštnych tvarov s pevnosťou postavenou priamo medzi nimi.','Hohe rote Sandsteinfelsen in seltsamen Formen, mit einer Festung mitten darin.']],
 [116,-11799,-679,['Seven Rila Lakes','Седемте рилски езера','Sedm rilských jezer','Sedem rilských jazier','Sieben Rila-Seen'],['Seven glacial lakes high in the Rila mountains, one above the other.','Седем ледникови езера високо в Рила, разположени едно над друго.','Sedm ledovcových jezer vysoko v pohoří Rila, jedno nad druhým.','Sedem ľadovcových jazier vysoko v pohorí Rila, jedno nad druhým.','Sieben Gletscherseen hoch im Rila-Gebirge, einer über dem anderen.']],
 [117,-11196,6891,['Melnik','Мелник','Melnik','Melnik','Melnik'],['The smallest town in Bulgaria, hidden among sand pyramids and known for its wine.','Най-малкият град в България, скрит сред пясъчни пирамиди и известен с виното си.','Nejmenší město v Bulharsku, ukryté mezi pískovcovými pyramidami a známé vínem.','Najmenšie mesto v Bulharsku, ukryté medzi pieskovcovými pyramídami a známe vínom.','Die kleinste Stadt Bulgariens, zwischen Sandpyramiden versteckt und für ihren Wein bekannt.']]
].map(([id,x,z,names,descs]) => ({ id, x, z: z === null ? riverZ(x) : z, names, descs }));

const NP = POI.length;
/* "Did you know?" facts: diary places by id, points of interest by category; [en,bg,cs,sk,de] */
const DYK = ['Did you know…?','А знаете ли…?','Věděli jste…?','Vedeli ste…?','Wussten Sie…?'];
const FACTS = {
 86: ['Sofia\'s motto is "Grows, but does not age" – people have lived here for thousands of years.','Девизът на София е „Расте, но не старее“ – тук живеят хора от хиляди години.','Heslo Sofie zní „Roste, ale nestárne“ – lidé tu žijí tisíce let.','Heslo Sofie znie „Rastie, ale nestarne“ – ľudia tu žijú tisíce rokov.','Sofias Motto lautet „Wächst, aber altert nicht“ – hier leben seit Jahrtausenden Menschen.'],
 87: ['In the Varna Necropolis archaeologists found some of the oldest worked gold in the world, more than 6,000 years old.','Във Варненския некропол археолози откриват едно от най-старите обработени злато в света – на повече от 6000 години.','Ve varenské nekropoli našli archeologové jedno z nejstarších opracovaných zlat na světě, staré přes 6 000 let.','Vo varnianskej nekropole našli archeológovia jedno z najstarších opracovaných zlát na svete, staré vyše 6 000 rokov.','In der Nekropole von Warna fand man einige der ältesten bearbeiteten Goldstücke der Welt, über 6.000 Jahre alt.'],
 89: ['Veliko Tarnovo was the capital of the Second Bulgarian Empire from 1185 to 1393.','Велико Търново е столица на Втората българска държава от 1185 до 1393 г.','Veliko Tarnovo bylo hlavním městem druhé bulharské říše v letech 1185–1393.','Veliko Tarnovo bolo hlavným mestom druhej bulharskej ríše v rokoch 1185–1393.','Weliko Tarnowo war von 1185 bis 1393 Hauptstadt des Zweiten Bulgarischen Reiches.'],
 90: ['The Danube Bridge between Ruse and Giurgiu in Romania opened in 1954.','Дунав мост между Русе и Гюргево в Румъния е открит през 1954 г.','Most přes Dunaj mezi Ruse a rumunským Giurgiu byl otevřen v roce 1954.','Most cez Dunaj medzi Ruse a rumunským Giurgiu otvorili v roku 1954.','Die Donaubrücke zwischen Russe und Giurgiu in Rumänien wurde 1954 eröffnet.'],
 91: ['The monastery was founded in the 10th century by followers of the hermit St Ivan of Rila and has been a UNESCO World Heritage site since 1983.','Манастирът е основан през X век от последователи на отшелника свети Иван Рилски и е в списъка на ЮНЕСКО от 1983 г.','Klášter založili v 10. století následovníci poustevníka sv. Ivana Rilského; od roku 1983 je na seznamu UNESCO.','Kláštor založili v 10. storočí nasledovníci pustovníka sv. Ivana Rilského; od roku 1983 je na zozname UNESCO.','Das Kloster wurde im 10. Jahrhundert von Anhängern des Einsiedlers Iwan Rilski gegründet und ist seit 1983 UNESCO-Welterbe.'],
 81: ['Vasil Levski, called the Apostle of Freedom, was born in Karlovo in 1837.','Васил Левски, наричан Апостола на свободата, е роден в Карлово през 1837 г.','Vasil Levski, zvaný Apoštol svobody, se narodil v Karlovu roku 1837.','Vasil Levski, nazývaný Apoštol slobody, sa narodil v Karlove v roku 1837.','Wassil Lewski, der „Apostel der Freiheit“, wurde 1837 in Karlowo geboren.'],
 82: ['Ivan Vazov, author of the novel "Under the Yoke", was born in Sopot in 1850.','Иван Вазов, авторът на романа „Под игото“, е роден в Сопот през 1850 г.','Ivan Vazov, autor románu „Pod jhem“, se narodil v Sopotu roku 1850.','Ivan Vazov, autor románu „Pod jarmom“, sa narodil v Sopote v roku 1850.','Iwan Wasow, Autor des Romans „Unter dem Joch“, wurde 1850 in Sopot geboren.'],
 83: ['Hristo Botev was born in Kalofer in 1848; the highest peak of the Balkan Mountains (2,376 m), right above the town, bears his name.','Христо Ботев е роден в Калофер през 1848 г.; най-високият връх на Стара планина (2376 м), точно над града, носи неговото име.','Christo Botev se narodil v Kaloferu roku 1848; jeho jméno nese nejvyšší vrchol Staré planiny (2 376 m) přímo nad městem.','Christo Botev sa narodil v Kalofere v roku 1848; jeho meno nesie najvyšší vrch Starej planiny (2 376 m) priamo nad mestom.','Christo Botew wurde 1848 in Kalofer geboren; der höchste Gipfel des Balkans (2.376 m) direkt über der Stadt trägt seinen Namen.'],
 84: ['The Romans called the town Diocletianopolis; its southern gate, known as "The Camels", is the symbol of Hisarya.','Римляните наричат града Диоклецианопол; южната му порта, известна като „Камилите“, е символът на Хисаря.','Římané město nazývali Diocletianopolis; jeho jižní brána zvaná „Velbloudi“ je symbolem Chisarje.','Rimania mesto nazývali Diocletianopolis; jeho južná brána zvaná „Ťavy“ je symbolom Chisarje.','Die Römer nannten die Stadt Diocletianopolis; ihr Südtor, „die Kamele“ genannt, ist das Wahrzeichen von Chissarja.'],
 78: ['Until 1934 the town was called Stanimaka; it was renamed Asenovgrad after Tsar Ivan Asen II.','До 1934 г. градът се казва Станимака; преименуван е на Асеновград в чест на цар Иван Асен II.','Do roku 1934 se město jmenovalo Stanimaka; přejmenováno bylo podle cara Ivana Asena II.','Do roku 1934 sa mesto volalo Stanimaka; premenovali ho podľa cára Ivana Asena II.','Bis 1934 hieß die Stadt Stanimaka; sie wurde nach Zar Iwan Assen II. umbenannt.'],
 79: ['The fortress is named after Tsar Ivan Asen II, who strengthened it in 1231 – an inscription cut into the rock still records it.','Крепостта носи името на цар Иван Асен II, който я укрепява през 1231 г. – за това напомня надпис, изсечен в скалата.','Pevnost nese jméno cara Ivana Asena II., který ji roku 1231 opevnil – připomíná to nápis vytesaný do skály.','Pevnosť nesie meno cára Ivana Asena II., ktorý ju v roku 1231 opevnil – pripomína to nápis vytesaný do skaly.','Die Festung trägt den Namen von Zar Iwan Assen II., der sie 1231 verstärkte – eine in den Fels gehauene Inschrift erinnert daran.'],
 80: ['The monastery was founded by Gregory Pakourianos, a Byzantine commander of Georgian origin; it is the second largest in Bulgaria after Rila Monastery.','Манастирът е основан от Григорий Бакуриани – византийски военачалник от грузински произход; втори по големина в България след Рилския.','Klášter založil Gregorios Pakurianos, byzantský vojevůdce gruzínského původu; je druhý největší v Bulharsku po Rilském klášteře.','Kláštor založil Gregorios Pakurianos, byzantský vojvodca gruzínskeho pôvodu; je druhý najväčší v Bulharsku po Rilskom kláštore.','Gegründet von Gregor Pakurianos, einem byzantinischen Feldherrn georgischer Herkunft; nach dem Rila-Kloster das zweitgrößte Bulgariens.'],
 74: ['Above Bansko lies Pirin National Park, a UNESCO World Heritage site since 1983.','Над Банско е Национален парк „Пирин“ – обект на световното наследство на ЮНЕСКО от 1983 г.','Nad Banskem leží Národní park Pirin, od roku 1983 na seznamu světového dědictví UNESCO.','Nad Banskom leží Národný park Pirin, od roku 1983 na zozname svetového dedičstva UNESCO.','Über Bansko liegt der Nationalpark Pirin, seit 1983 UNESCO-Welterbe.'],
 75: ['Borovets began in 1896 as a hunting retreat of the Bulgarian royal family and was first called Chamkoria.','Боровец възниква през 1896 г. като ловна резиденция на българското царско семейство и отначало се нарича Чамкория.','Borovec vznikl v roce 1896 jako lovecké sídlo bulharské panovnické rodiny a původně se jmenoval Čamkorija.','Borovec vznikol v roku 1896 ako poľovnícke sídlo bulharskej panovníckej rodiny a pôvodne sa volal Čamkorija.','Borowez entstand 1896 als Jagdsitz der bulgarischen Herrscherfamilie und hieß zuerst Tschamkorija.'],
 76: ['Ekaterina Dafovska from Chepelare won Bulgaria’s first Winter Olympic gold medal – in biathlon at Nagano 1998.','Екатерина Дафовска от Чепеларе печели първия златен медал за България от зимни олимпийски игри – в биатлона в Нагано през 1998 г.','Ekaterina Dafovská z Čepelare získala pro Bulharsko první zlato ze zimních olympijských her – v biatlonu v Naganu 1998.','Ekaterina Dafovská z Čepelare získala pre Bulharsko prvé zlato zo zimných olympijských hier – v biatlone v Nagane 1998.','Ekaterina Dafowska aus Tschepelare gewann Bulgariens erstes Gold bei Olympischen Winterspielen – im Biathlon in Nagano 1998.'],
 77: ['"Bezbog" means "godless" – the hut and the lake above Dobrinishte carry this unusual name.','„Безбог“ – така необичайно се казват хижата и езерото над Добринище.','„Bezbog“ znamená „bez boha“ – tak se nezvykle jmenují chata i jezero nad Dobrinište.','„Bezbog“ znamená „bez boha“ – tak sa nezvyčajne volajú chata aj jazero nad Dobrinište.','„Besbog“ bedeutet „gottlos“ – so ungewöhnlich heißen Hütte und See über Dobrinischte.'],
 73: ['The old name of the Tamrashka river is Dermendere – Turkish for "mill river". Watermills once used its water to grind grain, and the stone ruins by the path may be what is left of them.','Старото име на Тъмрашка река е Дермендере – на турски „воденична река“. Някога по нея воденици са мелели зърно, а каменните руини край пътеката може би са останки от тях.','Staré jméno řeky Tamraška je Dermendere – turecky „mlýnská řeka“. Kdysi na ní vodní mlýny mlely obilí a kamenné zříceniny u stezky jsou možná jejich pozůstatky.','Staré meno rieky Tamraška je Dermendere – po turecky „mlynská rieka“. Kedysi na nej vodné mlyny mleli obilie a kamenné zrúcaniny pri chodníku sú možno ich pozostatky.','Der alte Name der Tamraschka ist Dermendere – türkisch für „Mühlenfluss“. Früher mahlten hier Wassermühlen Getreide, und die Steinruinen am Weg könnten Reste davon sein.'],
 58: ['Chirpan lies on the Upper Thracian Plain, with the low Chirpan Heights rising to the north of the town.','Чирпан е в Горнотракийската низина, а на север от града се издигат Чирпанските възвишения.','Čirpan leží v Hornothrácké nížině, severně od města se zvedají Čirpanské vrchy.','Čirpan leží v Hornotráckej nížine, severne od mesta sa dvíhajú Čirpanské vrchy.','Tschirpan liegt in der Oberthrakischen Tiefebene; nördlich der Stadt erheben sich die Tschirpan-Höhen.'],
 59: ['"Yavorov" was a pen name – the poet was born Peyo Kracholov in 1878.','„Яворов“ е псевдоним – поетът е роден като Пейо Крачолов през 1878 г.','„Javorov“ byl pseudonym – básník se narodil v roce 1878 jako Pejo Kračolov.','„Javorov“ bol pseudonym – básnik sa narodil v roku 1878 ako Pejo Kračolov.','„Jaworow“ war ein Künstlername – geboren wurde der Dichter 1878 als Pejo Kratscholow.'],
 56: ['Pamporovo lies in the Central Rhodopes, and snow groomers prepare its pistes at night so they are smooth in the morning.','Пампорово е в Средните Родопи, а ратраците подготвят пистите през нощта, за да са гладки сутринта.','Pamporovo leží ve středních Rodopech a rolby upravují sjezdovky v noci, aby byly ráno hladké.','Pamporovo leží v stredných Rodopoch a ratraky upravujú zjazdovky v noci, aby boli ráno hladké.','Pamporovo liegt in den Mittleren Rhodopen; Pistenraupen präparieren die Pisten nachts, damit sie morgens glatt sind.'],
 57: ['Snezhanka means "Snow White" in Bulgarian.','Снежанка е българското име на Снежанка от приказката на братя Грим.','Sněžanka je bulharsky Sněhurka.','Snežanka je po bulharsky Snehulienka.','Sneschanka ist der bulgarische Name für Schneewittchen.'],
 1: ['Plovdiv is one of the oldest continuously inhabited cities in Europe – people already lived on Nebet Tepe about 6,000 years ago.','Пловдив е един от най-старите непрекъснато обитавани градове в Европа – на Небет тепе е имало живот още преди около 6000 години.','Plovdiv patří k nejstarším nepřetržitě obývaným městům Evropy – na Nebet tepe žili lidé už asi před 6000 lety.','Plovdiv patrí k najstarším nepretržite obývaným mestám Európy – na Nebet tepe žili ľudia už asi pred 6000 rokmi.','Plowdiw ist eine der ältesten durchgehend bewohnten Städte Europas – auf dem Nebet Tepe lebten schon vor etwa 6000 Jahren Menschen.'],
 2: ['The theatre lay hidden underground until a landslide in the late 1960s revealed it.','Театърът е бил скрит под земята, докато свлачище в края на 60-те години не го разкрива.','Divadlo bylo ukryté pod zemí, dokud ho koncem 60. let neodkryl sesuv půdy.','Divadlo bolo ukryté pod zemou, kým ho koncom 60. rokov neodkryl zosuv pôdy.','Das Theater lag verborgen unter der Erde, bis es Ende der 1960er-Jahre ein Erdrutsch freilegte.'],
 3: ['In 2019 Plovdiv was a European Capital of Culture.','През 2019 г. Пловдив беше Европейска столица на културата.','V roce 2019 byl Plovdiv Evropským hlavním městem kultury.','V roku 2019 bol Plovdiv Európskym hlavným mestom kultúry.','2019 war Plowdiw Kulturhauptstadt Europas.'],
 4: ['Kapana means "the trap" – its tangle of narrow streets made it easy to get lost.','Капана означава „капанът“ – в лабиринта от тесни улички лесно се губиш.','Kapana znamená „past“ – ve spleti úzkých uliček se snadno zabloudí.','Kapana znamená „pasca“ – v spleti úzkych uličiek sa ľahko zablúdi.','Kapana bedeutet „die Falle“ – im Gewirr der engen Gassen verirrt man sich leicht.'],
 5: ['The Roman stadium could hold about 30,000 spectators; most of it still lies under the Main Street.','Римският стадион е побирал около 30 000 зрители; по-голямата част от него още е под Главната.','Římský stadion pojal asi 30 000 diváků; většina z něj dodnes leží pod hlavní ulicí.','Rímsky štadión pojal asi 30 000 divákov; väčšina z neho dodnes leží pod hlavnou ulicou.','Das römische Stadion fasste rund 30.000 Zuschauer; der größte Teil liegt noch unter der Hauptstraße.'],
 6: ['The Main Street is often called one of the longest pedestrian streets in Europe.','Главната често е наричана една от най-дългите пешеходни улици в Европа.','Hlavní ulice bývá označována za jednu z nejdelších pěších zón v Evropě.','Hlavná ulica býva označovaná za jednu z najdlhších peších zón v Európe.','Die Hauptstraße gilt als eine der längsten Fußgängerzonen Europas.'],
 8: ['Philippopolis, the ancient name of Plovdiv, comes from Philip II of Macedon, father of Alexander the Great.','Филипопол, античното име на Пловдив, идва от Филип II Македонски, бащата на Александър Велики.','Philippopolis, starověké jméno Plovdivu, pochází od Filipa II. Makedonského, otce Alexandra Velikého.','Philippopolis, staroveké meno Plovdivu, pochádza od Filipa II. Macedónskeho, otca Alexandra Veľkého.','Philippopolis, der antike Name Plowdiws, geht auf Philipp II. von Makedonien zurück, den Vater Alexanders des Großen.'],
 10: ['The Alyosha statue is about 11 metres tall and was unveiled in 1957.','Статуята Альоша е висока около 11 метра и е открита през 1957 г.','Socha Aljoši je vysoká asi 11 metrů a byla odhalena v roce 1957.','Socha Aľošu je vysoká asi 11 metrov a bola odhalená v roku 1957.','Die Aljoscha-Statue ist etwa 11 Meter hoch und wurde 1957 enthüllt.'],
 11: ['Plovdiv is called the city of seven hills – but one of them, Markovo Tepe, was quarried away.','Пловдив е наричан градът на седемте хълма – но един от тях, Марково тепе, е изчезнал заради кариера.','Plovdivu se říká město sedmi kopců – jeden z nich, Markovo tepe, však zmizel v lomu.','Plovdivu sa hovorí mesto siedmich kopcov – jeden z nich, Markovo tepe, však zmizol v lome.','Plowdiw heißt Stadt der sieben Hügel – doch einer davon, Markowo Tepe, wurde abgetragen.'],
 13: ['The Plovdiv Fair dates back to 1892 and is one of the oldest fairs in the Balkans.','Пловдивският панаир датира от 1892 г. и е сред най-старите на Балканите.','Plovdivský veletrh sahá do roku 1892 a patří k nejstarším na Balkáně.','Plovdivský veľtrh siaha do roku 1892 a patrí k najstarším na Balkáne.','Die Messe Plowdiw geht auf 1892 zurück und gehört zu den ältesten auf dem Balkan.'],
 14: ['The rowing canal is more than two kilometres long.','Гребният канал е дълъг над два километра.','Veslařský kanál je dlouhý přes dva kilometry.','Veslársky kanál je dlhý vyše dvoch kilometrov.','Der Ruderkanal ist über zwei Kilometer lang.'],
 21: ['Parvenets was once called Ferdinandovo.','Първенец някога се е наричал Фердинандово.','Parvenec se kdysi jmenoval Ferdinandovo.','Parvenec sa kedysi volal Ferdinandovo.','Parwenez hieß früher Ferdinandowo.'],
 35: ['Plovdiv Airport lies right next to Krumovo.','Летище Пловдив се намира точно до Крумово.','Letiště Plovdiv leží hned vedle Krumova.','Letisko Plovdiv leží hneď vedľa Krumova.','Der Flughafen Plowdiw liegt direkt neben Krumowo.'],
 37: ['Orizari means "rice growers" – rice used to be grown in the plain around Plovdiv.','Оризари означава „оризари“ – в низината около Пловдив някога се е отглеждал ориз.','Orizari znamená „pěstitelé rýže“ – v nížině kolem Plovdivu se kdysi pěstovala rýže.','Orizari znamená „pestovatelia ryže“ – v nížine okolo Plovdivu sa kedysi pestovala ryža.','Orisari bedeutet „Reisbauern“ – in der Ebene um Plowdiw wurde früher Reis angebaut.'],
 38: ['The Sitovo inscription, carved into a rock near the village and found in 1928, has never been deciphered.','Ситовският надпис, издълбан в скала край селото и открит през 1928 г., и до днес не е разчетен.','Sitovský nápis, vytesaný do skály u vesnice a nalezený v roce 1928, nebyl dodnes rozluštěn.','Sitovský nápis, vytesaný do skaly pri dedine a nájdený v roku 1928, nebol dodnes rozlúštený.','Die Inschrift von Sitowo, 1928 in einem Felsen beim Dorf entdeckt, ist bis heute nicht entziffert.']
};
const CFACTS = {
 wi: ['Mavrud is an old red grape of this region; legend says it is named after a brave young man whose mother secretly made wine.','Мавруд е стар червен сорт от този край; според легендата носи името на смел момък, чиято майка тайно правела вино.','Mavrud je stará červená odrůda tohoto kraje; podle pověsti nese jméno statečného mladíka, jehož matka tajně dělala víno.','Mavrud je stará červená odroda tohto kraja; podľa povesti nesie meno statočného mládenca, ktorého matka tajne robila víno.','Mawrud ist eine alte rote Rebsorte dieser Gegend; der Sage nach trägt sie den Namen eines tapferen Jünglings, dessen Mutter heimlich Wein machte.'],
 fo: ['Typical dishes to try: shopska salad, banitsa, kebapche and patatnik – a Rhodope potato pie.','Типични ястия: шопска салата, баница, кебапче и пататник – родопско ястие от картофи.','Typická jídla k ochutnání: šopský salát, banica, kebapče a patatnik – rodopský bramborový koláč.','Typické jedlá na ochutnanie: šopský šalát, banica, kebapče a patatnik – rodopský zemiakový koláč.','Typische Gerichte: Schopska-Salat, Baniza, Kebaptsche und Patatnik – ein Kartoffelauflauf aus den Rhodopen.'],
 sc: ['24 May is the Day of Bulgarian Education and Culture and of Slavonic Literature – schools celebrate the Cyrillic alphabet.','24 май е Денят на българската просвета и култура и на славянската писменост – училищата празнуват кирилицата.','24. května je Den bulharské osvěty a kultury a slovanského písemnictví – školy slaví cyrilici.','24. mája je Deň bulharskej osvety a kultúry a slovanského písomníctva – školy oslavujú cyriliku.','Der 24. Mai ist der Tag der bulgarischen Bildung und Kultur und des slawischen Schrifttums – Schulen feiern das kyrillische Alphabet.'],
 un: ['Plovdiv University is named after Paisius of Hilendar, who wrote the "Slavonic-Bulgarian History" in 1762.','Пловдивският университет носи името на Паисий Хилендарски, който написва „История славянобългарска“ през 1762 г.','Plovdivská univerzita nese jméno Paisije Chilendarského, který v roce 1762 napsal „Slovanobulharské dějiny“.','Plovdivská univerzita nesie meno Paisija Chilendarského, ktorý v roku 1762 napísal „Slovanobulharské dejiny“.','Die Universität Plowdiw trägt den Namen von Paisij Hilendarski, der 1762 die „Slawobulgarische Geschichte“ schrieb.'],
 kg: ['A kindergarten in Bulgarian is "detska gradina" – literally a "children\'s garden", just like the German word Kindergarten.','Детската градина буквално означава „градина за деца“ – точно като немската дума Kindergarten.','Mateřská škola se bulharsky řekne „detska gradina“ – doslova „dětská zahrada“, stejně jako německé Kindergarten.','Materská škola sa po bulharsky povie „detska gradina“ – doslova „detská záhrada“, rovnako ako nemecké Kindergarten.','Kindergarten heißt auf Bulgarisch „detska gradina“ – wörtlich „Kindergarten“, genau wie im Deutschen.'],
 wf: ['Rhodope waterfalls are at their most impressive in spring, when the snow melts.','Родопските водопади са най-пълноводни през пролетта, когато се топи снегът.','Rodopské vodopády jsou nejmohutnější na jaře, kdy taje sníh.','Rodopské vodopády sú najmohutnejšie na jar, keď sa topí sneh.','Die Wasserfälle der Rhodopen sind im Frühling zur Schneeschmelze am eindrucksvollsten.'],
 ru: ['The Thracians often built their fortresses on rocky, hard-to-reach peaks in the Rhodopes.','Траките често са строели крепостите си на скалисти, труднодостъпни върхове в Родопите.','Thrákové často stavěli své pevnosti na skalnatých, těžko přístupných vrcholech Rodop.','Trákovia často stavali svoje pevnosti na skalnatých, ťažko prístupných vrcholoch Rodopov.','Die Thraker errichteten ihre Festungen oft auf felsigen, schwer zugänglichen Gipfeln der Rhodopen.'],
 ch: ['Many village churches in the region were built in the 19th century, during the Bulgarian National Revival.','Много селски църкви в региона са построени през XIX век, по време на Възраждането.','Mnoho vesnických kostelů v kraji vzniklo v 19. století, v době bulharského národního obrození.','Mnoho dedinských kostolov v kraji vzniklo v 19. storočí, v čase bulharského národného obrodenia.','Viele Dorfkirchen der Region entstanden im 19. Jahrhundert, zur Zeit der bulgarischen Wiedergeburt.'],
 cc: ['The chitalishte is a uniquely Bulgarian community centre with a library, stage and courses – the first ones opened in 1856.','Читалището е уникална българска институция – с библиотека, сцена и курсове; първите са открити през 1856 г.','Čitalište je typicky bulharský kulturní dům s knihovnou, jevištěm a kurzy – první vznikly v roce 1856.','Čitalište je typicky bulharský kultúrny dom s knižnicou, javiskom a kurzami – prvé vznikli v roku 1856.','Das Tschitalischte ist ein typisch bulgarisches Kulturhaus mit Bibliothek, Bühne und Kursen – die ersten entstanden 1856.'],
 th: ['Every village in Rodopi municipality has its own kmetstvo – a local mayor\'s office.','Всяко село в община Родопи има свое кметство.','Každá vesnice obce Rodopi má vlastní kmetstvo – místní starostenský úřad.','Každá dedina obce Rodopi má vlastné kmetstvo – miestny starostovský úrad.','Jedes Dorf der Gemeinde Rodopi hat sein eigenes Kmetstwo – ein örtliches Bürgermeisteramt.'],
 mo: ['Many village monuments honour local people who fell in the wars of the early 20th century.','Много паметници в селата почитат местните хора, загинали във войните в началото на XX век.','Mnoho vesnických pomníků připomíná místní padlé ve válkách na počátku 20. století.','Mnoho dedinských pamätníkov pripomína miestnych padlých vo vojnách na začiatku 20. storočia.','Viele Dorfdenkmäler erinnern an Einheimische, die in den Kriegen des frühen 20. Jahrhunderts fielen.'],
 vp: ['On clear days the view reaches across the Upper Thracian Plain all the way to the Balkan Mountains.','В ясни дни погледът стига през Горнотракийската низина чак до Стара планина.','Za jasných dnů je vidět přes Hornothráckou nížinu až na Staru planinu.','Za jasných dní je vidieť cez Hornotrácku nížinu až na Starú planinu.','An klaren Tagen reicht der Blick über die Oberthrakische Ebene bis zum Balkangebirge.'],
 pk: ['The Rhodopes are among the oldest mountains on the Balkan Peninsula.','Родопите са сред най-старите планини на Балканския полуостров.','Rodopy patří k nejstarším pohořím Balkánského poloostrova.','Rodopy patria k najstarším pohoriam Balkánskeho polostrova.','Die Rhodopen gehören zu den ältesten Gebirgen der Balkanhalbinsel.'],
 sp: ['Roadside fountains (cheshmi) often carry plaques naming the people who built them.','Чешмите край пътищата често имат плочи с имената на хората, които са ги изградили.','Studánky u cest (češmi) často nesou desky se jmény těch, kdo je postavili.','Studničky pri cestách (češmi) často nesú tabuľky s menami tých, ktorí ich postavili.','Brunnen am Wegesrand (Tscheschmi) tragen oft Tafeln mit den Namen ihrer Erbauer.'],
 cv: ['Thanks to their marble and limestone, the Rhodopes hide hundreds of caves.','Благодарение на мрамора и варовика Родопите крият стотици пещери.','Díky mramoru a vápenci skrývají Rodopy stovky jeskyní.','Vďaka mramoru a vápencu skrývajú Rodopy stovky jaskýň.','Dank Marmor und Kalkstein verbergen die Rhodopen Hunderte Höhlen.'],
 hu: ['Bulgarian mountain huts (hizhi) offer simple beds and hot meals to hikers.','Българските хижи предлагат скромни легла и топла храна за туристите.','Bulharské horské chaty (chiži) nabízejí turistům jednoduchá lůžka a teplé jídlo.','Bulharské horské chaty (chiži) ponúkajú turistom jednoduché postele a teplé jedlo.','Bulgarische Berghütten (Chischi) bieten Wanderern einfache Betten und warmes Essen.'],
 mu: ['Small local museums often keep traditional costumes, tools and crafts of the region.','Малките местни музеи често пазят носии, сечива и занаяти от региона.','Malá místní muzea často uchovávají kroje, nářadí a řemesla kraje.','Malé miestne múzeá často uchovávajú kroje, náradie a remeslá kraja.','Kleine Heimatmuseen bewahren oft Trachten, Werkzeuge und Handwerk der Region.'],
 at: ['The Rhodopes are rich in legends – many rocks and springs have their own story.','Родопите са богати на легенди – много скали и извори имат своя история.','Rodopy jsou bohaté na pověsti – mnoho skal a pramenů má svůj příběh.','Rodopy sú bohaté na povesti – mnoho skál a prameňov má svoj príbeh.','Die Rhodopen sind reich an Sagen – viele Felsen und Quellen haben ihre eigene Geschichte.']
};
/* ---------- learning features: modes, quests, quiz, timeline, animals ---------- */
const MODES = ['all','kids','students'];
const GRADES = ['all', 'g1', 'g2', 'g3'];
const LT = {
 mode: [['All','Kids','Students'],['Всички','Деца','Ученици'],['Vše','Děti','Studenti'],['Všetko','Deti','Študenti'],['Alle','Kinder','Schüler']],
 quests: ['Quests','Мисии','Výpravy','Výpravy','Aufgaben'],
 badge: ['Badge earned','Нова значка','Nový odznak','Nový odznak','Abzeichen erhalten'],
 ask: ['Ask me a question','Задай ми въпрос','Polož mi otázku','Polož mi otázku','Stell mir eine Frage'],
 quiz: ['Quiz','Викторина','Kvíz','Kvíz','Quiz'],
 qBg: ['How is "{n}" written in Bulgarian (Cyrillic)?','Как се изписва „{n}“ на латиница?','Jak se píše „{n}“ bulharsky (cyrilicí)?','Ako sa píše „{n}“ po bulharsky (cyrilikou)?','Wie schreibt man „{n}“ auf Bulgarisch (kyrillisch)?'],
 qWf: ['Which of these is a waterfall?','Кое от тези е водопад?','Co z toho je vodopád?','Čo z toho je vodopád?','Was davon ist ein Wasserfall?'],
 qHigh: ['Which of these places lies highest?','Кое от тези места е най-високо?','Které z těchto míst leží nejvýš?','Ktoré z týchto miest leží najvyššie?','Welcher dieser Orte liegt am höchsten?'],
 qNear: ['Which village is closest to {n}?','Кое село е най-близо до {n}?','Která vesnice je nejblíž k {n}?','Ktorá dedina je najbližšie k {n}?','Welches Dorf liegt {n} am nächsten?'],
 qEra: ['Which era does "{n}" come from?','От коя епоха е „{n}“?','Z jakého období pochází „{n}“?','Z akého obdobia pochádza „{n}“?','Aus welcher Epoche stammt „{n}“?'],
 ok: ['Correct!','Правилно!','Správně!','Správne!','Richtig!'],
 no: ['Not quite – the answer is: ','Не съвсем – верният отговор е: ','Ne tak docela – správně je: ','Nie celkom – správne je: ','Nicht ganz – richtig ist: '],
 tl: ['Timeline','Времева линия','Časová osa','Časová os','Zeitleiste'],
 eras: [['All eras','Thracians','Romans','Middle Ages','Ottoman era','Revival & today'],['Всички епохи','Траки','Римляни','Средновековие','Османски период','Възраждане и днес'],['Všechna období','Thrákové','Římané','Středověk','Osmanská doba','Obrození a dnešek'],['Všetky obdobia','Trákovia','Rimania','Stredovek','Osmanská doba','Obrodenie a dnešok'],['Alle Epochen','Thraker','Römer','Mittelalter','Osmanische Zeit','Wiedergeburt & heute']],
 eraTxt: [
  ['','Until the 1st century: Thracian tribes lived here. Plovdiv was the Thracian town Eumolpias, and burial mounds and rock fortresses dot the land.','1st–4th century: Philippopolis became a major Roman city with a theatre, stadium, forum and aqueduct.','5th–14th century: Byzantines and Bulgarians fought over the region, and fortresses guarded the Rhodope passes.','14th–19th century: under Ottoman rule Plovdiv (Filibe) grew into a trade centre with mosques, a clock tower and craft quarters.','From the 19th century: merchants built colourful Revival houses, and schools and chitalishta spread to the villages.'],
  ['','До I век: тук живеят тракийски племена. Пловдив е тракийският град Евмолпия, а могили и скални крепости осейват земята.','I–IV век: Филипопол става голям римски град с театър, стадион, форум и акведукт.','V–XIV век: Византия и България воюват за региона, а крепости пазят родопските проходи.','XIV–XIX век: под османска власт Пловдив (Филибе) става търговски център с джамии, часовникова кула и занаятчийски квартали.','От XIX век: търговци строят цветни възрожденски къщи, а училища и читалища се появяват и в селата.'],
  ['','Do 1. století: žily zde thrácké kmeny. Plovdiv byl thráckým městem Eumolpias a krajinu posévají mohyly a skalní pevnosti.','1.–4. století: Philippopolis se stal velkým římským městem s divadlem, stadionem, fórem a akvaduktem.','5.–14. století: o kraj bojovali Byzantinci a Bulhaři a pevnosti střežily průsmyky Rodop.','14.–19. století: pod osmanskou vládou se Plovdiv (Filibe) stal obchodním centrem s mešitami, hodinovou věží a řemeslnými čtvrtěmi.','Od 19. století: obchodníci stavěli barevné obrozenecké domy a do vesnic se šířily školy a čitalište.'],
  ['','Do 1. storočia: žili tu trácke kmene. Plovdiv bol tráckym mestom Eumolpias a krajinu posievajú mohyly a skalné pevnosti.','1.–4. storočie: Philippopolis sa stal veľkým rímskym mestom s divadlom, štadiónom, fórom a akvaduktom.','5.–14. storočie: o kraj bojovali Byzantínci a Bulhari a pevnosti strážili priesmyky Rodopov.','14.–19. storočie: pod osmanskou vládou sa Plovdiv (Filibe) stal obchodným centrom s mešitami, hodinovou vežou a remeselníckymi štvrťami.','Od 19. storočia: obchodníci stavali farebné obrodenecké domy a do dedín sa šírili školy a čitalištia.'],
  ['','Bis zum 1. Jahrhundert: Hier lebten thrakische Stämme. Plowdiw war die thrakische Stadt Eumolpias; Grabhügel und Felsfestungen prägen das Land.','1.–4. Jahrhundert: Philippopolis wurde eine bedeutende römische Stadt mit Theater, Stadion, Forum und Aquädukt.','5.–14. Jahrhundert: Byzantiner und Bulgaren kämpften um die Region; Festungen bewachten die Rhodopenpässe.','14.–19. Jahrhundert: Unter osmanischer Herrschaft wuchs Plowdiw (Filibe) zum Handelszentrum mit Moscheen, Uhrturm und Handwerkervierteln.','Ab dem 19. Jahrhundert: Kaufleute bauten bunte Häuser der Wiedergeburt, Schulen und Tschitalischta kamen in die Dörfer.']
 ],
 animals: ['Animals','Животни','Zvířata','Zvieratá','Tiere']
};
const lt = (k) => LT[k][LI()];
const ERA = { 1:1, 47:1, 48:1, 2:2, 5:2, 8:2, 18:2, 17:3, 4:4, 7:4, 3:5, 9:5, 10:5, 13:5 };
const ANIM = {
 bear: { names: ['Brown bear','Кафява мечка','Medvěd hnědý','Medveď hnedý','Braunbär'], fact: ['Brown bears live in the Rhodope forests. They are most active at dusk and usually avoid people.','Кафявите мечки живеят в родопските гори. Най-активни са привечер и обикновено избягват хората.','Medvědi hnědí žijí v rodopských lesích. Nejaktivnější jsou za soumraku a lidem se většinou vyhýbají.','Medvede hnedé žijú v rodopských lesoch. Najaktívnejšie sú za súmraku a ľuďom sa väčšinou vyhýbajú.','Braunbären leben in den Wäldern der Rhodopen. Sie sind meist in der Dämmerung aktiv und meiden Menschen.'] },
 deer: { names: ['Red deer','Благороден елен','Jelen lesní','Jeleň lesný','Rothirsch'], fact: ['Red deer roam the Rhodope forests – males grow a new set of antlers every year.','Благородни елени бродят из родопските гори – мъжките сменят рогата си всяка година.','Rodopskými lesy se toulají jeleni – samcům každý rok narostou nové parohy.','Rodopskými lesmi sa túlajú jelene – samcom každý rok narastú nové parohy.','Rothirsche durchstreifen die Rhodopenwälder – Männchen bekommen jedes Jahr ein neues Geweih.'] },
 stork: { names: ['White stork','Бял щъркел','Čáp bílý','Bocian biely','Weißstorch'], fact: ['White storks return to Bulgarian villages every spring and build big nests on poles and chimneys.','Белите щъркели се връщат в българските села всяка пролет и вият големи гнезда по стълбове и комини.','Čápi bílí se každé jaro vracejí do bulharských vesnic a stavějí velká hnízda na sloupech a komínech.','Bociany biele sa každú jar vracajú do bulharských dedín a stavajú veľké hniezda na stĺpoch a komínoch.','Weißstörche kehren jeden Frühling in bulgarische Dörfer zurück und bauen große Nester auf Masten und Schornsteinen.'] },
 sheep: { names: ['Sheep','Овца','Ovce','Ovca','Schaf'], fact: ['Shepherds have grazed sheep on Rhodope pastures for centuries – much Bulgarian white cheese (sirene) is made from sheep\'s milk.','Овчари пасат овце по родопските пасища от векове – голяма част от българското бяло сирене се прави от овче мляко.','Pastevci pasou ovce na rodopských pastvinách po staletí – velká část bulharského bílého sýra (sirene) je z ovčího mléka.','Pastieri pasú ovce na rodopských pasienkoch po stáročia – veľká časť bulharského bieleho syra (sirene) je z ovčieho mlieka.','Seit Jahrhunderten weiden Hirten Schafe auf den Rhodopen-Weiden – viel bulgarischer Weißkäse (Sirene) wird aus Schafsmilch gemacht.'] },
 cow: { names: ['Cow','Крава','Kráva','Krava','Kuh'], fact: ['The bacterium that turns milk into Bulgarian yoghurt is called Lactobacillus bulgaricus.','Бактерията, която превръща млякото в българско кисело мляко, се казва Lactobacillus bulgaricus.','Bakterie, která mění mléko v bulharský jogurt, se jmenuje Lactobacillus bulgaricus.','Baktéria, ktorá mení mlieko na bulharský jogurt, sa volá Lactobacillus bulgaricus.','Das Bakterium, das Milch zu bulgarischem Joghurt macht, heißt Lactobacillus bulgaricus.'] },
 horse: { names: ['Horse','Кон','Kůň','Kôň','Pferd'], fact: ['In Bulgarian villages you can still sometimes meet a horse-drawn cart on the road.','В българските села понякога още може да се срещне каруца, теглена от кон.','V bulharských vesnicích můžete na silnici stále občas potkat koňský povoz.','V bulharských dedinách môžete na ceste ešte občas stretnúť konský povoz.','In bulgarischen Dörfern begegnet man manchmal noch einem Pferdewagen.'] },
 boar: { names: ['Wild boar','Дива свиня','Divoké prase','Diviak','Wildschwein'], fact: ['Wild boars dig up the forest floor with their snouts, looking for roots, acorns and beechnuts.','Дивите свине ровят горската почва с муцуните си и търсят корени, жълъди и бук.','Divoká prasata rozrývají lesní půdu rypákem a hledají kořínky, žaludy a bukvice.','Diviaky rozrývajú lesnú pôdu rypákom a hľadajú korienky, žalude a bukvice.','Wildschweine wühlen mit dem Rüssel im Waldboden nach Wurzeln, Eicheln und Bucheckern.'] },
 fox: { names: ['Red fox','Лисица','Liška obecná','Líška hrdzavá','Rotfuchs'], fact: ['A fox can hear a mouse moving under the snow and pounces on it with a high jump.','Лисицата чува мишка, която се движи под снега, и се хвърля върху нея с висок скок.','Liška slyší myš pohybující se pod sněhem a skočí na ni vysokým skokem.','Líška počuje myš pohybujúcu sa pod snehom a skočí na ňu vysokým skokom.','Ein Fuchs hört eine Maus unter dem Schnee und stürzt sich mit einem hohen Sprung auf sie.'] }
};
/* quests: id, icon, modes, names [en,bg,cs,sk,de] [name, desc], goal */
const QUESTS = [
 ['wf','wf',['all','kids','students'],[['Waterfall hunter','Find 2 waterfalls'],['Ловец на водопади','Открий 2 водопада'],['Lovec vodopádů','Najdi 2 vodopády'],['Lovec vodopádov','Nájdi 2 vodopády'],['Wasserfalljäger','Finde 2 Wasserfälle']],2],
 ['ru','ru',['all','kids','students'],[['Thracian explorer','Visit 3 ruins or fortresses'],['Изследовател на траките','Посети 3 руини или крепости'],['Badatel Thráků','Navštiv 3 zříceniny nebo pevnosti'],['Bádateľ Trákov','Navštív 3 zrúcaniny alebo pevnosti'],['Thraker-Forscher','Besuche 3 Ruinen oder Festungen']],3],
 ['vil','hu',['all','kids','students'],[['Village hopper','Visit 6 villages of Rodopi'],['Обиколка на селата','Посети 6 села от община Родопи'],['Po vesnicích','Navštiv 6 vesnic obce Rodopi'],['Po dedinách','Navštív 6 dedín obce Rodopi'],['Dorfhüpfer','Besuche 6 Dörfer der Gemeinde Rodopi']],6],
 ['plv','mu',['all','kids','students'],[['Plovdiv walker','Visit 5 places in Plovdiv'],['Разходка из Пловдив','Посети 5 места в Пловдив'],['Procházka Plovdivem','Navštiv 5 míst v Plovdivu'],['Prechádzka Plovdivom','Navštív 5 miest v Plovdive'],['Plowdiw-Spaziergang','Besuche 5 Orte in Plowdiw']],5],
 ['mtn','pk',['all','kids','students'],[['Mountain climber','Reach a place above 800 m'],['Планинар','Стигни до място над 800 м'],['Horolezec','Dostaň se na místo nad 800 m'],['Horolezec','Dostaň sa na miesto nad 800 m'],['Bergsteiger','Erreiche einen Ort über 800 m']],1],
 ['an','an',['all','kids'],[['Animal spotter','Find 3 animals'],['Следотърсач','Открий 3 животни'],['Stopař','Najdi 3 zvířata'],['Stopár','Nájdi 3 zvieratá'],['Tierspürer','Finde 3 Tiere']],3],
 ['ch','ch',['all','kids'],[['Bell ringer','Find 3 churches'],['Звънар','Открий 3 църкви'],['Zvoník','Najdi 3 kostely'],['Zvonár','Nájdi 3 kostoly'],['Glöckner','Finde 3 Kirchen']],3],
 ['qz','at',['all','kids','students'],[['Quiz master','Answer 5 questions correctly'],['Шампион по викторина','Отговори правилно на 5 въпроса'],['Mistr kvízu','Odpověz správně na 5 otázek'],['Majster kvízu','Odpovedz správne na 5 otázok'],['Quizmeister','Beantworte 5 Fragen richtig']],5],
 ['era','vp',['all','students'],[['Time traveller','Visit places from 3 different eras'],['Пътешественик във времето','Посети места от 3 различни епохи'],['Cestovatel časem','Navštiv místa ze 3 různých období'],['Cestovateľ v čase','Navštív miesta z 3 rôznych období'],['Zeitreisender','Besuche Orte aus 3 Epochen']],3]
];

const PCAT = { 92:'th', 93:'th', 94:'th', 95:'th', 96:'th', 97:'th', 98:'th', 99:'th', 100:'th', 101:'th', 102:'th', 103:'th', 104:'th', 105:'th', 106:'th', 107:'th', 108:'th', 109:'th', 110:'th', 111:'th', 112:'ru', 113:'ru', 114:'mu', 115:'ru', 116:'wf', 117:'wi', 86:'th', 87:'th', 88:'th', 89:'ru', 90:'th', 91:'ch', 81:'th', 82:'th', 83:'th', 84:'ru', 85:'th', 78:'th', 79:'ru', 80:'ch', 74:'at', 75:'at', 76:'at', 77:'hu', 73:'wf', 61:'th', 62:'ru', 63:'mu', 64:'th', 65:'ru', 66:'mu', 67:'ch', 68:'ru', 69:'wf', 70:'th', 71:'th', 72:'th', 58:'th', 59:'mu', 60:'ch', 56:'at', 57:'pk', 45:'wf', 46:'wf', 47:'ru', 48:'ru', 49:'ru', 50:'ru', 51:'vp', 52:'cv', 53:'hu' };

const CATS = { an: LT.animals, wi: ["Wineries", "Винарни", "Vinařství", "Vinárstva", "Weingüter"], fo: ["Restaurants", "Ресторанти", "Restaurace", "Reštaurácie", "Restaurants"], ca: ["Cafés", "Кафенета", "Kavárny", "Kaviarne", "Cafés"], st: ["Places to stay", "Места за настаняване", "Ubytování", "Ubytovanie", "Unterkünfte"], un: ["Universities & colleges", "Университети и колежи", "Univerzity a vysoké školy", "Univerzity a vysoké školy", "Universitäten & Hochschulen"], sc: ["Schools", "Училища", "Školy", "Školy", "Schulen"], kg: ["Kindergartens", "Детски градини", "Mateřské školy", "Materské školy", "Kindergärten"],
 "ch": ["Churches", "Църкви", "Kostely", "Kostoly", "Kirchen"], "th": ["Town halls", "Кметства", "Obecní úřady", "Obecné úrady", "Rathäuser"], "cc": ["Community centres", "Читалища", "Kulturní domy", "Kultúrne domy", "Kulturhäuser"], "mu": ["Museums", "Музеи", "Muzea", "Múzeá", "Museen"], "mo": ["Monuments", "Паметници", "Pomníky", "Pamätníky", "Denkmäler"], "ru": ["Ruins & fortresses", "Руини и крепости", "Zříceniny a pevnosti", "Zrúcaniny a pevnosti", "Ruinen & Festungen"], "wf": ["Waterfalls", "Водопади", "Vodopády", "Vodopády", "Wasserfälle"], "vp": ["Viewpoints", "Гледки", "Vyhlídky", "Vyhliadky", "Aussichtspunkte"], "cv": ["Caves", "Пещери", "Jeskyně", "Jaskyne", "Höhlen"], "hu": ["Huts", "Хижи", "Chaty", "Chaty", "Hütten"], "pk": ["Peaks", "Върхове", "Vrcholy", "Vrcholy", "Gipfel"], "sp": ["Springs", "Извори", "Prameny", "Pramene", "Quellen"], "at": ["Attractions", "Забележителности", "Zajímavosti", "Zaujímavosti", "Sehenswürdigkeiten"]};
const CATC = { wi:'#8e1b4a', fo:'#d35400', ca:'#8d6e63', st:'#00838f', un:'#6c3fb5', sc:'#2b6cd4', kg:'#e8589a', an:'#e67e22', ch:'#8e44ad', th:'#d4a017', cc:'#2e86c1', mu:'#b9770e', mo:'#7f8c8d', ru:'#a04000', wf:'#1f9bd1', vp:'#16a085', cv:'#5d4037', hu:'#6d8b3a', pk:'#455a64', sp:'#29b6f6', at:'#c0392b' };
const ICON = { wi:'<path d="M8 3h8c0 5-1 8-4 8s-4-3-4-8z"/><path d="M12 11v9M8 21h8"/>', fo:'<path d="M6 3v8M4 3v4a2 2 0 0 0 4 0V3M6 11v10M17 3c-2 2-2 7 0 9v9"/>', ca:'<path d="M4 8h12v6a5 5 0 0 1-10 0zM16 10h2a2 2 0 0 1 0 4h-2M5 21h12"/>', st:'<path d="M3 18v-8M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.5"/>', un:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/><path d="M22 9v6"/>', sc:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/><path d="M22 9v6"/>', kg:'<circle cx="12" cy="7" r="3"/><path d="M6 21v-4a6 6 0 0 1 12 0v4"/><path d="M3 21h18"/>', an:'<circle cx="8" cy="8" r="2"/><circle cx="16" cy="8" r="2"/><circle cx="5" cy="13" r="2"/><circle cx="19" cy="13" r="2"/><path d="M12 13c-3 0-5 3-5 5s2 2 5 2 5 0 5-2-2-5-5-5z"/>', ch:'<path d="M12 3v18M7 8h10"/>', th:'<path d="M6 21V4M6 4h11l-2 4 2 4H6"/>', cc:'<path d="M4 5h7v14H4zM13 5h7v14h-7z"/>', mu:'<path d="M3 21h18M5 21V10M10 21V10M14 21V10M19 21V10M2 10l10-6 10 6z"/>', mo:'<path d="M10 21l1-16h2l1 16zM7 21h10"/>', ru:'<path d="M3 21h18M5 21v-9h3v-3h3v6h3v-8h3v14"/>', wf:'<path d="M8 3v10M12 3v14M16 3v10M5 21c3-2 11-2 14 0"/>', vp:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', cv:'<path d="M3 20c0-9 4-15 9-15s9 6 9 15M9 20c0-4 1-7 3-7s3 3 3 7"/>', hu:'<path d="M3 12l9-8 9 8M6 10v10h12V10"/>', pk:'<path d="M2 20L9 7l4 6 2-3 7 10z"/>', sp:'<path d="M12 3c4 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-6 6-12z"/>', at:'<path d="M12 3l2.7 6 6.3.6-4.8 4.2 1.4 6.2L12 17l-5.6 3 1.4-6.2L3 9.6 9.3 9z"/>' };
const icon = (c) => `<i class="ic" style="background:${CATC[c] || '#555'}"><svg viewBox="0 0 24 24">${ICON[c] || ICON.at}</svg></i>`;
const GROUPS = [
 { ids: (i) => i <= 20, name: ['Plovdiv','Пловдив','Plovdiv','Plovdiv','Plowdiw'] },
 { ids: (i) => (i > 20 && i <= 44) || i === 54 || i === 55, name: ['Rodopi municipality – villages','Община Родопи – села','Obec Rodopi – vesnice','Obec Rodopi – dediny','Gemeinde Rodopi – Dörfer'] },
 { ids: (i) => (i > 44 && i < 54) || i === 73, name: ['Rodopi – nature & history','Родопи – природа и история','Rodopi – příroda a historie','Rodopi – príroda a história','Rodopi – Natur & Geschichte'] },
 { ids: (i) => i >= 78 && i <= 85, name: ['Plovdiv province','Област Пловдив','Plovdivská oblast','Plovdivská oblasť','Provinz Plowdiw'] },
 { ids: (i) => i >= 58 && i <= 72, name: ['Stara Zagora province','Област Стара Загора','Oblast Stara Zagora','Oblasť Stara Zagora','Provinz Stara Sagora'] },
 { ids: (i) => i === 56 || i === 57 || (i >= 74 && i <= 77), name: ['Ski & mountain resorts','Ски и планински курорти','Lyžařská a horská střediska','Lyžiarske a horské strediská','Ski- & Bergorte'] },
 { ids: (i) => (i >= 86 && i <= 90) || (i >= 92 && i <= 111), sort: true, name: ['Bulgaria – cities','България – градове','Bulharsko – města','Bulharsko – mestá','Bulgarien – Städte'] },
 { ids: (i) => i === 91 || i > 111, sort: true, name: ['Bulgaria – sights','България – забележителности','Bulharsko – památky','Bulharsko – pamiatky','Bulgarien – Sehenswürdigkeiten'] }
];
const RANKS = [0, 3, 8, 18, 32, 55];
const SEASONS = ['jaro','leto','podzim','zima'];
const WEATHER = ['jasno','oblacno','mlha','dest','snih'];
let st = { visited:{}, season:'leto', weather:'jasno', time:15, lang:'en' };
try { Object.assign(st, JSON.parse(localStorage.getItem('rodopi3d') || localStorage.getItem('plovdiv3d') || '{}')); } catch(e) {}
if (!LANGS.includes(st.lang)) st.lang = 'en';
st.sv = st.sv || {}; st.an = st.an || {}; st.qok = st.qok || 0; st.badges = st.badges || {}; st.era = st.era || 0;
if (!['all','kids','students'].includes(st.mode)) st.mode = 'all';
if (!['all','g1','g2','g3'].includes(st.grade)) st.grade = st.mode === 'kids' ? 'g1' : st.mode === 'students' ? 'g3' : 'all';
document.body.classList.add('g-' + st.grade);
st.layers = Object.assign({ sc:1, un:1, kg:0, wi:1, fo:0, ca:0, st:0, an:1, ch:1, th:1, cc:1, mu:1, mo:1, ru:1, wf:1, vp:1, cv:1, hu:1, pk:0, sp:0, at:1 }, st.layers || {});
const TT = () => TXT[st.lang], LI = () => LANGS.indexOf(st.lang);
POI.forEach(p => { Object.defineProperty(p, 'name', { get: () => p.names[LI()] }); Object.defineProperty(p, 'desc', { get: () => p.descs[LI()] }); });
const save = () => { try { localStorage.setItem('rodopi3d', JSON.stringify(st)); } catch(e) {} };

/* ---------- terrain ---------- */
const g = (x,z,cx,cz,r,H) => H * Math.exp(-((x-cx)**2 + (z-cz)**2) / (2*r*r));
const HILLS = [[35,-80,12,9],[50,-54,11,7],[20,-48,10,7],[-30,-5,10,6],[-110,-40,16,11],[-120,60,17,9],[-62,-58,8,4]];
const nz = (x,z) => Math.sin(x*.05)*Math.cos(z*.043) + .5*Math.sin(x*.11 + z*.07);
const sm = (a,b,v) => { const t = Math.min(1, Math.max(0, (v-a)/(b-a))); return t*t*(3-2*t); };
const rise = (z) => 30 * sm(150, 860, z);
const MT0 = 930, VEX = 1.7;
const ridge = (x, z) => { let v = 0, a = 1, f = 1; for (let k = 0; k < 3; k++) { v += a * (1 - Math.abs(Math.sin(x*.021*f + Math.sin(z*.013*f)*1.7) * Math.cos(z*.019*f + Math.sin(x*.011*f)*1.3))); a *= .5; f *= 2.1; } return v; };
let STREAM = [[-790,1150],[-765,960],[-752,830],[-744,750],[-726,690],[-690,600],[-610,470],[-540,320],[-488,150],[-450,10],[-424,-70]];
function demH(x, z){
 const { x0, dx, nx, z0, dz, nz: NZ, el } = DEM;
 const fx = Math.min(nx - 1.001, Math.max(0, (x - x0)/dx)), fz = Math.min(NZ - 1.001, Math.max(0, (z - z0)/dz));
 const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, w = fz - j, e = (a, b) => el[b*nx + a];
 const d = ((e(i,j)*(1-u) + e(i+1,j)*u)*(1-w) + (e(i,j+1)*(1-u) + e(i+1,j+1)*u)*w - 160) / 10;
 return d > 0 ? d*VEX + sm(25, 70, d) * 7 * (ridge(x, z) - .9) : d;
}
function triH(D, x, z){ const fx = Math.max(0, Math.min(D.nx - 1.001, (x - D.x0)/D.dx)), fz = Math.max(0, Math.min(D.nz - 1.001, (z - D.z0)/D.dx)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, w = fz - j;
 const h = (a, b) => patchH(D, D.x0 + a*D.dx, D.z0 + b*D.dx), h10 = h(i + 1, j), h01 = h(i, j + 1);
 if (u + w <= 1) { const h00 = h(i, j); return h00 + u*(h10 - h00) + w*(h01 - h00); } const h11 = h(i + 1, j + 1); return h11 + (1 - u)*(h01 - h11) + (1 - w)*(h10 - h11); }
/* landmark models placed inside detailed towns; OSM buildings under them are skipped */
const LMK = { sofia: [{ x: -11693.4, z: -6165, r: 4.2, k: 'nevsky' }], 'veliko-tarnovo': [{ x: 7457.9, z: -10475, r: 2, k: 'tsar' }, { x: 7464.9, z: -10448, r: 1, k: 'tower' }], shipka: [{ x: 4789.6, z: -6390.5, r: 2.6, k: 'shipka' }], varna: [{ x: 26100.1, z: -11835.7, r: 2.6, k: 'varnacat' }] };
function patchH(D, x, z){
 const fx = Math.min(D.nx - 1.001, Math.max(0, (x - D.x0)/D.dx)), fz = Math.min(D.nz - 1.001, Math.max(0, (z - D.z0)/D.dx));
 const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, w = fz - j, e = (a, b) => D.el[b*D.nx + a];
 const d = (((e(i,j)*(1-u) + e(i+1,j)*u)*(1-w) + (e(i,j+1)*(1-u) + e(i+1,j+1)*u)*w) - 160) / 10;
 if (D.flat) return d * VEX;
 return d > 0 ? d*VEX + sm(25, 70, d) * 7 * (ridge(x, z) - .9) : d;
}
const pampH = (x, z) => patchH(PAMP.dem, x, z), chirH = (x, z) => patchH(CHIR.dem, x, z);
if (PAMP) PAMP.dem.flat = true; if (CHEP) CHEP.dem.flat = true;
const PATCHES = [PAMP, CHEP, PROV, EAST, BGC].filter(Boolean).map(j => j.dem);
const patchClamp = (D, x, z) => [Math.min(D.x0 + (D.nx-1)*D.dx, Math.max(D.x0, x)), Math.min(D.z0 + (D.nz-1)*D.dx, Math.max(D.z0, z))];
const patchD = (x, z) => { let best = { d: 1e9, D: null }; for (const D of PATCHES) { const [cx, cz] = patchClamp(D, x, z), d = Math.hypot(x - cx, z - cz); if (d === 0) return { d, D }; if (d < best.d) best = { d, D }; } return best; };
const pampD = (x, z) => patchD(x, z).d;
const MTN = (x, z, h) => DEM ? sm(40*VEX, 62*VEX, h) * sm(380, 560, z) : sm(MT0-30, MT0+80, z);
function H(x,z){
 if (PATCHES.length && !(x > -1900 && x < 880 && z > -480 && z < 2660)) { const r = patchD(x, z); if (r.d === 0) return patchH(r.D, x, z); }
 if (DEM) { const w = Math.max(sm(260, 420, z), sm(430, 650, Math.hypot(x, z*1.15))); if (w > 0) { const p = w < 1 ? Hp(x, z) : 0; let h = p*(1-w) + (demH(x, z) + .25*nz(x, z))*w;
   if (EAST) { const E = EAST.dem, xa = E.x0, xb = E.x0 + (E.nx-1)*E.dx, za = E.z0, zb = E.z0 + (E.nz-1)*E.dx; let wb = 0; if (x > 760) wb = sm(760, 880, x); if (xa < -1900) { if (x < -1780) wb = Math.max(wb, sm(-1780, -1900, x)); if (z < -360) wb = Math.max(wb, sm(-360, -480, z)); if (z > 2540) wb = Math.max(wb, sm(2540, 2660, z)); }
    wb *= sm(zb, zb - 120, z) * sm(za, za + 120, z); if (wb > 0) h += (patchH(E, x, z) - h) * wb; }
   return h; } }
 return Hp(x, z);
}
function Hp(x,z){
 let h = .4 + .25*nz(x,z) + rise(z) + 3*nz(x*.31,z*.27)*sm(250,600,z);
 for (const k of HILLS) h += g(x,z,...k);
 const m = sm(MT0, MT0+230, z);
 if (m > 0) h += m * (95 + 40*Math.sin(x/70) + 25*nz(x*1.7,z*1.3) + 18*Math.sin(x/23+z/31));
 const d = Math.abs(z - riverZ(x));
 if (d < 16) h = Math.min(h, -1.6 + d*.13);
 if (x > -362 && x < -138 && z > -162 && z < -150) h = -1.6;
 return h;
}
const C = (hex) => new THREE.Color(hex);
const PAL = {
 jaro:{field:['#b9d47a','#cfe08a','#a9c96a','#d7d98f'],grass:C('#a3d26f'),hill:C('#7fbb60'),mtn:C('#5a975a'),tree:['#5fa45a','#86c063','#f2c4d6']},
 leto:{field:['#dcd690','#c9d580','#e6d08a','#bcd07c'],grass:C('#a9cf74'),hill:C('#80b864'),mtn:C('#5c995d'),tree:['#3f7f5f','#5f9e4f','#2f6a58']},
 podzim:{field:['#dcbb7c','#cba268','#e5cc8d','#bb8d5c'],grass:C('#c6c47c'),hill:C('#b49b57'),mtn:C('#7d8b53'),tree:['#e0913a','#c95f34','#e8b84a']},
 zima:{field:['#c9c6ae','#b9b59c','#d3d0bb','#bdb69c'],grass:C('#bdbb9e'),hill:C('#9a9a80'),mtn:C('#6f7a66'),tree:['#6b5a46','#7d6c55','#4f6a5a']}
};
for (const k in PAL) PAL[k].field = PAL[k].field.map(C);
const urban = C('#e8dfc9'), sand = C('#c9b98f'), snowC = C('#f1f4f7'), rock = C('#8d8a80');

const scene = new THREE.Scene();
const ERA_OBJS = [], ERA_INST = [];
const GLOW = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext && c.getContext('2d'); if (g) { const r = g.createRadialGradient(32,32,0,32,32,32); r.addColorStop(0,'rgba(255,255,255,1)'); r.addColorStop(.25,'rgba(255,255,255,.75)'); r.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0,0,64,64); } return new THREE.CanvasTexture(c); })();
const ROADMATS = [];
const eraObj = (o, f, t = 9) => { ERA_OBJS.push([o, f, t]); return o; };
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true });
let PR = Math.min(1.5, devicePixelRatio);
renderer.setPixelRatio(PR);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const camera = new THREE.PerspectiveCamera(50, 1, 1, 120000);
camera.position.set(-500, 250, 500);
const controls = new THREE.MapControls(camera, renderer.domElement);
controls.target.set(-720, 30, 830);
controls.enableDamping = true; controls.dampingFactor = .08;
controls.maxPolarAngle = 1.42; controls.minDistance = 12; controls.maxDistance = 34000;
controls.screenSpacePanning = false;

const tg = new THREE.PlaneGeometry(2780, 3140, 347, 392);
tg.rotateX(-Math.PI/2); tg.translate(-510, 0, 1090);
const tp = tg.attributes.position;
for (let i = 0; i < tp.count; i++) tp.setY(i, H(tp.getX(i), tp.getZ(i)));
tg.computeVertexNormals();
tg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tp.count*3), 3));
function lowpoly(cell){
 const m = new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 0, specular: 0x000000 });
 m.onBeforeCompile = (s) => {
  s.vertexShader = 'varying vec3 vLP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vLP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  s.fragmentShader = 'varying vec3 vLP;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 vec2 lg = vLP.xz / ${cell.toFixed(2)}; vec2 lf = fract(lg); float ltri = step(lf.x, lf.y);
 float lh = fract(sin(dot(floor(lg) + ltri*vec2(17.0, 3.0), vec2(127.1, 311.7))) * 43758.5453);
 diffuseColor.rgb *= 0.94 + 0.12*lh;`);
 };
 return m;
}
const terrain = new THREE.Mesh(tg, lowpoly(8.01));
terrain.receiveShadow = true; scene.add(terrain);
/* distant horizon: Rhodopes continue south, Sredna Gora and Stara Planina to the north */
const XA = -1900, XB = 880, ZA = -480, ZB = 2660;
const hg = new THREE.PlaneGeometry(12000, 12000, 150, 150); hg.rotateX(-Math.PI/2); hg.translate(-510, 0, 1090);
const hp = hg.attributes.position, HZ = new Float32Array(hp.count);
for (let i = 0; i < hp.count; i++) {
 const x = hp.getX(i), z = hp.getZ(i), cx = Math.min(XB, Math.max(XA, x)), cz = Math.min(ZB, Math.max(ZA, z)), d = Math.hypot(x - cx, z - cz);
 if (d < 1) { hp.setY(i, -40); continue; }
 const e = H(cx, cz), r = ridge(x*.5, z*.5);
 const south = sm(1400, 3600, z) * (150 + 70*r) * VEX, sredna = 95*VEX*Math.exp(-(((z + 3000)/800)**2)) * (.7 + .5*r), stara = 150*VEX*sm(-3900, -4800, z) * (.8 + .4*r);
 const west = sm(-1900, -4500, x) * sm(600, 2400, z) * 110 * VEX * (.7 + .5*r), plain = 2 + 4*nz(x*.3, z*.3);
 const tgt = Math.max(plain, south, sredna, stara, west);
 let y = e + (tgt - e) * sm(0, 900, d);
 const pr = patchD(x, z), dp = pr.d; if (dp < 520) { const D = pr.D; y = dp === 0 ? patchH(D, x, z) - 2.5 : patchH(D, ...patchClamp(D, x, z)) * (1 - sm(0, 520, dp)) + y * sm(0, 520, dp); }
 hp.setY(i, y); HZ[i] = y;
}
hg.computeVertexNormals();
hg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(hp.count*3), 3));
const horizon = new THREE.Mesh(hg, lowpoly(80)); scene.add(horizon);

const water = new THREE.Mesh(new THREE.PlaneGeometry(2780, 3140), new THREE.MeshPhongMaterial({ color: '#8cc4dc', shininess: 60, transparent: true, opacity: .93 }));
water.rotation.x = -Math.PI/2; water.position.set(-510, -.7, 1090); scene.add(water);

/* ---------- city ---------- */
const rnd = (() => { let s = 7; return () => (s = (s*16807) % 2147483647) / 2147483647; })();
const near = (x,z,cx,cz,r) => (x-cx)**2 + (z-cz)**2 < r*r;
const inOld = (x,z) => ((x-38)/30)**2 + ((z-56+112)/24)**2 < 1;
const OPEN = [[33,-37,9],[5,-20,8],[10,48,8],[-25,58,16],[-10,140,10],[-30,-5,9],[-110,-40,14],[0,-180,35],[-110,-188,20],[240,172,24],[-265,-230,10]];
const B = [], R = [];
/* roads: major polylines (subdivided) + secondary grid */
const along = (fn, a, b, s = 10) => { const o = []; for (let t = a; t <= b; t += s) o.push(fn(t)); return o; };
const line = (pts) => { const o = []; for (let i = 0; i < pts.length-1; i++) { const [x1,z1] = pts[i], [x2,z2] = pts[i+1], n = Math.max(1, Math.ceil(Math.hypot(x2-x1,z2-z1)/10)); for (let k = 0; k < n; k++) o.push([x1+(x2-x1)*k/n, z1+(z2-z1)*k/n]); } o.push(pts[pts.length-1]); return o; };
const MAJOR = [
 along(x => [x, riverZ(x)+22], -340, 340), along(x => [x, riverZ(x)-24], -340, 340),
 line([[-6,32],[-120,28],[-200,22],[-340,18]]), line([[70,-26],[160,-24],[340,-22]]), line([[-40,-24],[-150,-22],[-340,-20]]),
 line([[-60,-320],[-60,240]]), line([[95,-320],[95,240]]), line([[-180,-130],[-180,240]]), line([[200,-320],[200,240]]),
 line([[-340,110],[340,110]]), line([[-340,-250],[340,-250]]), line([[-340,200],[340,200]]),
 ...(OSM ? [line([[-180,200],[-240,236],[-290,269]])] : [line([[-180,200],[-300,250],[-445,322],[-560,480],[-640,620],[-700,735],[-722,830]]), line([[-445,322],[-420,480],[-404,655],[-398,800]]), line([[-700,738],[-560,700],[-404,655]]), line([[-900,760],[-712,748]])])
];
const SEG = [];
MAJOR.forEach(p => { for (let i = 0; i < p.length-1; i++) SEG.push([p[i][0],p[i][1],p[i+1][0],p[i+1][1],5,0]); });
const GR = 24;
for (let a = -240; a <= 240; a += GR) for (let b = -240; b < 240; b += GR) {
 for (const [x1,z1,x2,z2] of [[a+4,b+4,a+4,b+4+GR],[b+4,a+4,b+4+GR,a+4]]) {
  const mx = (x1+x2)/2, mz = (z1+z2)/2;
  if (Math.hypot(mx, mz*1.15) > 235 || Math.abs(mz - riverZ(mx)) < 26 || H(mx,mz) - rise(mz) > 2.2 || inOld(mx,mz) || OPEN.some(o => near(mx,mz,...o))) continue;
  SEG.push([x1,z1,x2,z2,2.4,1]);
 }
}
const segD = (x,z,s) => { const [x1,z1,x2,z2] = s, dx = x2-x1, dz = z2-z1, t = Math.max(0, Math.min(1, ((x-x1)*dx + (z-z1)*dz)/(dx*dx+dz*dz))); return Math.hypot(x - x1 - t*dx, z - z1 - t*dz); };
let SEGI = null, SEGN = 0;
function onRoad(x,z,m){
 if (!SEGI || SEGN !== SEG.length) { SEGI = new Map(); SEGN = SEG.length; for (const s of SEG) { for (let a = Math.floor(Math.min(s[0],s[2])/20); a <= Math.floor(Math.max(s[0],s[2])/20); a++) for (let b = Math.floor(Math.min(s[1],s[3])/20); b <= Math.floor(Math.max(s[1],s[3])/20); b++) { const k = a+','+b; if (!SEGI.has(k)) SEGI.set(k, []); SEGI.get(k).push(s); } } }
 const cx = Math.floor(x/20), cz = Math.floor(z/20);
 for (let a = cx-1; a <= cx+1; a++) for (let b = cz-1; b <= cz+1; b++) { const L = SEGI.get(a+','+b); if (L) for (const s of L) if (segD(x,z,s) < s[4]/2 + m) return true; }
 return false;
}
const roadY = (x,z) => Math.max(H(x,z), .45) + .1;
function blocked(x,z,h){
 if (onRoad(x,z,2.6)) return true;
 if (Math.abs(z - riverZ(x)) < 20) return true;
 if (x > -370 && x < -130 && z > -172 && z < -140) return true;
 if (z > 143 && z < 157) return true;
 if (z > -20 && z < 42 && Math.abs(x - 2) < 4) return true;
 for (const o of OPEN) if (near(x,z,...o)) return true;
 return h - rise(z) > 2.4 && !inOld(x,z);
}
if (OSM) { const rv = OSM.w.find(q => q[2] === 'Тъмрашка река'); if (rv) STREAM = rv[1].filter(p => p[0] > -968 && p[0] < 528 && p[1] > -358 && p[1] < 1138); }
const STR = line(STREAM);
const strD = (x,z) => { let d = 1e9; for (let i = 0; i < STR.length-1; i++) { const s = [STR[i][0],STR[i][1],STR[i+1][0],STR[i+1][1]]; if (Math.abs(x-s[0]) < 40 && Math.abs(z-s[1]) < 40) d = Math.min(d, segD(x,z,s)); } return d; };
/* ---------- villages: organic streets, plots, gardens, fences ---------- */
const VIL = OSM ? [] : [[-715,755,95,0],[-400,672,75,0],[-445,322,50,0]];
const SPINES = OSM ? [] : [
 [line([[-640,620],[-700,735],[-722,830]]), line([[-900,760],[-712,748]]), line([[-700,738],[-560,700]])],
 [line([[-420,480],[-404,655],[-398,800]]), line([[-560,700],[-404,655]])],
 [line([[-300,250],[-445,322],[-560,480]])]
];
const occ = new Set(), ck = (x,z) => Math.round(x/1.5)+','+Math.round(z/1.5);
const free = (x,z) => !occ.has(ck(x,z));
const mark = (x,z,r) => { for (let a = -r; a <= r; a += 1.5) for (let b = -r; b <= r; b += 1.5) if (a*a + b*b <= r*r) occ.add(ck(x+a, z+b)); };
[[-712,749,11],[-723,739,6],[-699,762,7],[-729,763,8],[-398,668,9],[-388,678,6]].forEach(c => mark(...c));
const inV = (v,x,z) => Math.hypot(x-v[0], z-v[1]) < v[2];
const STREETS = [];
function nearX(x, z, m, sx, sz){ onRoad(0,0,0); const cx = Math.floor(x/20), cz = Math.floor(z/20); for (let a = cx-1; a <= cx+1; a++) for (let b = cz-1; b <= cz+1; b++) { const L = SEGI.get(a+','+b); if (L) for (const s of L) if (segD(sx,sz,s) > 15 && segD(x,z,s) < s[4]/2 + m) return true; } return false; }
function grow(v, x, z, a, len, depth){
 const pts = [[x,z]]; let cx = x, cz = z;
 for (let L = 0; L < len; L += 7) { a += (rnd()-.5)*.2; const nx = cx + Math.cos(a)*7, nz = cz + Math.sin(a)*7; if (!inV(v,nx,nz) || strD(nx,nz) < 5 || Math.abs(nz - riverZ(nx)) < 25 || nearX(nx,nz,13.2,x,z)) break; pts.push([nx,nz]); cx = nx; cz = nz; }
 if (pts.length < 4) return;
 STREETS.push([pts, 1.2]);
 for (let i = 0; i < pts.length-1; i++) SEG.push([pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],2.4,1]);
 if (depth < 3) for (let i = 3; i < pts.length-1; i += 3) if (rnd() < .8) grow(v, pts[i][0], pts[i][1], a + (rnd() < .5 ? 1 : -1)*(Math.PI/2 + (rnd()-.5)*.3), 25 + rnd()*45, depth+1);
}
VIL.forEach((v,vi) => SPINES[vi].forEach(sp => {
 STREETS.push([sp.filter(p => inV(v,p[0],p[1])), 2.5]);
 for (let i = 1; i < sp.length-1; i += 1) { const p = sp[i]; if (rnd() < .35) continue; if (!inV(v,p[0],p[1])) continue; const a = Math.atan2(sp[i+1][1]-p[1], sp[i+1][0]-p[0]); for (const sg of [1,-1]) if (rnd() < .85) grow(v, p[0] + Math.cos(a+sg*Math.PI/2)*3, p[1] + Math.sin(a+sg*Math.PI/2)*3, a + sg*(Math.PI/2 + (rnd()-.5)*.35), 45 + rnd()*70, 0); }
}));
for (let round = 0; round < 4; round++) STREETS.slice().forEach(([pts, hw]) => { const v = VIL.find(q => inV(q, pts[0][0], pts[0][1])); if (!v) return; for (let i = 1; i < pts.length-1; i += 1) { const a = Math.atan2(pts[i+1][1]-pts[i][1], pts[i+1][0]-pts[i][0]); for (const sg of [1,-1]) if (rnd() < .5) grow(v, pts[i][0], pts[i][1], a + sg*(Math.PI/2 + (rnd()-.5)*.25), 25 + rnd()*45, 3); } const e = pts[pts.length-1], q = pts[pts.length-2]; if (rnd() < .6) grow(v, e[0], e[1], Math.atan2(e[1]-q[1], e[0]-q[0]) + (rnd()-.5)*1.2, 25 + rnd()*30, 3); });
const vilC = ['#f1ece2','#e9dcc4','#f3e3b5','#dfe6e8','#efd3c2','#e8e4da','#f0e0c8','#d9e2d0'];
const villaC = ['#f4f4f2','#e6e6e3','#d9d4cc','#cfd6da'];
const fenceC = ['#ece7dc','#a39a8a','#4e7a3a','#3d4044'];
const FEN = [], GARD = [], POOL = [], PARK = [], BAL = [], VT = [], GH = [], OV = [];
STREETS.forEach(([pts, hw]) => {
 const v = VIL.find(q => pts.length && inV(q, pts[0][0], pts[0][1])) || VIL[0], vi = VIL.indexOf(v);
 for (let i = 0; i < pts.length-1; i++) {
  const [x1,z1] = pts[i], [x2,z2] = pts[i+1], L = Math.hypot(x2-x1,z2-z1); if (L < 4) continue;
  const dx = (x2-x1)/L, dz = (z2-z1)/L, rot = -Math.atan2(dz,dx);
  for (let t = 3.1; t < L; t += 6.2) for (const sg of [1,-1]) {
   const nx = -dz*sg, nz = dx*sg, mx = x1 + dx*t, mz = z1 + dz*t, pw = 6, pd = 6.5 + rnd()*2.5, f0 = hw + 1;
   const P = (a, b) => [mx + nx*(f0+b) + dx*a, mz + nz*(f0+b) + dz*a];
   const probe = [P(0,1.5), P(0,pd/2), P(0,pd-1.5), P(-2.1,pd/2), P(2.1,pd/2)];
   if (!inV(v, ...P(0,pd/2)) || strD(...P(0,pd/2)) < 6) continue;
   if (!probe.every(q => free(...q) && !onRoad(q[0], q[1], .3))) continue;
   if (rnd() > .97 - Math.hypot(mx-v[0], mz-v[1])/v[2]*.3) continue;
   probe.forEach(q => mark(q[0], q[1], 1.8));
   const villa = vi === 1 && rnd() < .4, two = rnd() < (villa ? .7 : .45);
   const hw2 = Math.min(pw-.8, villa ? 4.4+rnd()*1.1 : 3+rnd()*1.4), hd = villa ? 3.6+rnd() : 2.8+rnd()*1.1, ht = two ? 1.05+rnd()*.25 : .62+rnd()*.18;
   const [hx,hz] = P((rnd()-.5)*.8, 1.3 + hd/2), gh = H(hx,hz);
   const b = [hx,hz,gh,hw2,hd,ht, villa ? villaC[rnd()*4|0] : vilC[rnd()*8|0], rot, villa ? 'w' : 'v'];
   B.push(b); if (!villa || rnd() < .35) R.push(b);
   if (two && rnd() < .6) { const [bx,bz] = P(0, 1.3 - .3); BAL.push([bx, bz, gh + ht*.52, rot + (sg > 0 ? 0 : Math.PI), hw2*.6]); }
   const fc = fenceC[rnd()*4|0], hedge = fc === '#4e7a3a', fh = hedge ? .55 : .38, ft = hedge ? .3 : .09, gate = (rnd()-.5)*2.4;
   const piece = (a1, a2, b1, b2) => { const [ax,az] = P(a1,b1), [bx,bz] = P(a2,b2); FEN.push([(ax+bx)/2, (az+bz)/2, -Math.atan2(bz-az, bx-ax), Math.hypot(bx-ax, bz-az), fh, ft, fc]); };
   piece(-pw/2, gate-.9, 0, 0); piece(gate+.9, pw/2, 0, 0); piece(-pw/2, -pw/2, 0, pd); piece(-pw/2, pw/2, pd, pd);
   const [gx,gz] = P(0, pd*.74); GARD.push([gx, gz, rot, pw-.6, pd*.44, ['#7fae55','#8a6a46','#6f9e4a','#9a7a52'][rnd()*4|0]]);
   if (rnd() < (villa ? .45 : .12)) { const [qx,qz] = P((rnd()-.5)*1.5, pd*.7); POOL.push([qx, qz, rot]); }
   else if (rnd() < .35) { const [sx,sz] = P(pw/2-1.2, pd-1.2); const sb = [sx, sz, H(sx,sz), 1.6, 1.4, .5, '#cbbfa8', rot, 'v']; B.push(sb); R.push(sb); }
   for (let k = 0; k < (rnd()*3|0); k++) { const [tx,tz] = P((rnd()-.5)*(pw-1.5), pd*.55 + rnd()*pd*.35); VT.push([tx, tz, H(tx,tz), .9 + rnd()*.6, rnd()*3|0]); }
   if (rnd() < .38) { const [cx2,cz2] = P(gate, .9); PARK.push([cx2, cz2, rot - Math.PI/2*sg, rnd()*8|0]); }
  }
 }
});
/* village centres */
const SQ = OSM ? [] : [[-712,749,.12],[-398,668,-.2]];
SQ.forEach(([x,z]) => { for (let k = 0; k < 8; k++) { const a = k/8*Math.PI*2; VT.push([x + Math.cos(a)*8, z + Math.sin(a)*6, H(x,z), 1.2, k%3]); } });
if (!OSM) {
B.push([-699,762,H(-699,762),8,5,1.1,'#e8d9b8',.12,'c']); R.push(B[B.length-1]);
B.push([-729,763,H(-729,763),11,3.6,1.45,'#f0e6cf',.12,'s']);
B.push([-734,769,H(-734,769),3.6,9,1.45,'#f0e6cf',.12,'s']);
B.push([-386,662,H(-386,662),7,4,.9,'#efe2c8',-.2,'c']); R.push(B[B.length-1]);
}
/* ---------- real data from OpenStreetMap (Parvenec, Markovo) ---------- */
const OR = [], OD = [], OCARS = [], CHURCH = [];
const inOSM = (x,z) => !!OSM && (OSM.reg || [[-975,-235,405,975]]).some(r => x > r[0]-5 && x < r[1]+5 && z > r[2]-5 && z < r[3]+5);
const VCORE = new Set(), vck = (x,z) => Math.round(x/6)+','+Math.round(z/6);
const pip = (x, z, p) => { let c = false; for (let i = 0, j = p.length-1; i < p.length; j = i++) { const [xi,zi] = p[i], [xj,zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj-xi)*(z-zi)/(zj-zi) + xi) c = !c; } return c; };
const sub = (p, st) => { const o = []; for (let i = 0; i < p.length-1; i++) { const [x1,z1] = p[i], [x2,z2] = p[i+1], n = Math.max(1, Math.ceil(Math.hypot(x2-x1,z2-z1)/st)); for (let k = 0; k < n; k++) o.push([x1+(x2-x1)*k/n, z1+(z2-z1)*k/n]); } o.push(p[p.length-1]); return o; };
const LUP = [];
let ORI = null;
const onOR = (x, z, m) => { if (!ORI) return false; const L = ORI.get(Math.floor(x/10)+','+Math.floor(z/10)); if (L) for (const s of L) if (segD(x,z,s) < s[4]/2 + m) return true; return false; };
if (OSM) {
 const RW = [1.1, .95, .8, .6, .38, .3, .16];
 OSM.r.forEach(([c, p]) => {
  const q = sub(p, 4);
  for (let i = 0; i < q.length-1; i++) { OR.push([q[i][0], q[i][1], q[i+1][0], q[i+1][1], RW[c], c]); if (c <= 2 && i % 2 === 0) OD.push([(q[i][0]+q[i+1][0])/2, (q[i][1]+q[i+1][1])/2, -Math.atan2(q[i+1][1]-q[i][1], q[i+1][0]-q[i][0])]); }
  if (c <= 3) { const L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i-1] + Math.hypot(q[i][0]-q[i-1][0], q[i][1]-q[i-1][1])); if (L[L.length-1] > 25) OCARS.push({ p: q, L, k: .28, off: RW[c]*.25, w: c <= 2 ? 3 : 1 }); }
 });
 ORI = new Map();
 for (const s of OR) { const k = Math.floor((s[0]+s[2])/20)+','+Math.floor((s[1]+s[3])/20); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const kk = (Math.floor((s[0]+s[2])/20)+a)+','+(Math.floor((s[1]+s[3])/20)+b); if (!ORI.has(kk)) ORI.set(kk, []); ORI.get(kk).push(s); } }
 OSM.l.forEach(([c, p]) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; p.forEach(([x,z]) => { x0 = Math.min(x0,x); x1 = Math.max(x1,x); z0 = Math.min(z0,z); z1 = Math.max(z1,z); }); LUP.push({ c, p, x0, x1, z0, z1 }); });
 const luAt = (x, z) => { for (const l of LUP) if (x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1 && pip(x, z, l.p)) return l.c; return -1; };
 window._luAt = luAt;
 /* buildings */
 const occB = new Set(), ckB = (x,z) => Math.round(x/.6)+','+Math.round(z/.6);
 OSM.b.forEach(([x, z, w, d, ang, lv, ty]) => {
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) VCORE.add((Math.round(x/6)+a)+','+(Math.round(z/6)+b));
  if (w < .25 || d < .2) return;
  const rot = -ang, h = H(x,z), area = w*d;
  for (let a = -w/2; a <= w/2; a += .5) for (let b = -d/2; b <= d/2; b += .5) occB.add(ckB(x + a*Math.cos(ang) - b*Math.sin(ang), z + a*Math.sin(ang) + b*Math.cos(ang)));
  let ht, tag, col = vilC[rnd()*8|0];
  if (ty === 1) { ht = .7; tag = 'rc'; col = '#f3eee4'; CHURCH.push([x, z, h, w, d, rot]); }
  else if (ty === 3 || ty === 4 || area > 4.5) { ht = lv ? lv*.32 + .1 : .55 + rnd()*.25; tag = 'ri'; col = ['#d9d4cc','#c9c6bf','#e2ddd2'][rnd()*3|0]; }
  else if (area < .32) { ht = .26; tag = 'rs'; col = ['#cbbfa8','#b9b3a6','#d8cfbf'][rnd()*3|0]; }
  else { ht = lv ? lv*.32 + .1 : (rnd() < .5 ? .42 : .74); tag = 'r'; }
  const b = [x, z, h, w, d, ht, col, rot, tag];
  B.push(b); if (tag === 'r' || tag === 'rc' || (tag === 'rs' && rnd() < .5)) R.push(b);
 });
 /* town halls and community centres: highlight the real building */
 SIGHTS.forEach(([sx, sz, c]) => { if (c !== 'th' && c !== 'cc') return; let best = null, bd = 6; for (const b of B) { if (!b[8] || b[8][0] !== 'r') continue; const d = Math.hypot(b[0]-sx, b[1]-sz); if (d < bd) { bd = d; best = b; } } if (best) { best[6] = c === 'th' ? '#f0c060' : '#9cc4ea'; if (best[5] < .6) best[5] = .74; } });
 /* garden trees around houses */
 OSM.b.forEach(([x, z, w, d]) => { if (w*d > 3) return; for (let k = 0; k < 2; k++) { if (rnd() < .45) continue; const a = rnd()*6.28, r = Math.max(w,d)/2 + .7 + rnd()*1.1, tx = x + Math.cos(a)*r, tz = z + Math.sin(a)*r; if (occB.has(ckB(tx,tz)) || onOR(tx,tz,.35)) continue; VT.push([tx, tz, H(tx,tz), .3 + rnd()*.18, rnd()*3|0]); } });
 /* vineyards, orchards, forest, greenhouses inside land-use polygons */
 let nv = 0, no = 0, nf = 0;
 LUP.forEach(l => {
  const ar = (l.x1-l.x0)*(l.z1-l.z0);
  if (l.c === 2 && nv < 16000) { for (let z = l.z0; z < l.z1; z += 2) for (let x = l.x0; x < l.x1; x += 3) if (pip(x+1.5, z, l.p) && !onOR(x+1.5, z, .3)) { OV.push([x+1.5, z]); nv++; } }
  else if (l.c === 3 && no < 3500) { for (let z = l.z0; z < l.z1; z += 2) for (let x = l.x0; x < l.x1; x += 2) if (pip(x, z, l.p) && !onOR(x, z, .4)) { VT.push([x + (rnd()-.5)*.3, z, H(x,z), .28 + rnd()*.08, 1]); no++; } }
  else if (l.c === 4 && nf < 2500) { for (let z = l.z0; z < l.z1; z += 1.8) for (let x = l.x0; x < l.x1; x += 1.8) if (pip(x, z, l.p) && rnd() < .8) { VT.push([x + (rnd()-.5)*1.2, z + (rnd()-.5)*1.2, H(x,z), .45 + rnd()*.25, rnd()*3|0]); nf++; } }
  else if (l.c === 8) { for (let z = l.z0; z < l.z1; z += 1) for (let x = l.x0; x < l.x1; x += 3.2) if (pip(x+1.6, z, l.p)) GH.push([x+1.6, z, 0, 1]); }
 });
}
/* greenhouses on the fields */
if (VIL.length) for (let i = 0; i < 40; i++) { const v = VIL[i % 2], a = rnd()*6.28, d = v[2] + 12 + rnd()*60, cx = v[0] + Math.cos(a)*d, cz = v[1] + Math.sin(a)*d*.7, r = rnd()*.4; if (onRoad(cx,cz,6) || strD(cx,cz) < 10 || cz > MT0-10) continue; for (let k = 0; k < 3 + (rnd()*3|0); k++) GH.push([cx + Math.sin(r)*k*3.2, cz + Math.cos(r)*k*3.2, -r]); }
const facade = ['#e8e1d3','#d9cdb4','#c8c2b8','#efe6d0','#bfb6a6','#e2d6c2'];
const oldC = ['#e3b23c','#3f6d9e','#c0533a','#eadcc0','#7a9a5b','#d98a5a'];
const panel = ['#d8d4cc','#c9c3b5','#b9c1c6','#e0dbd0'];
for (let x = -340; x <= 340; x += 8) for (let z = -300; z <= 235; z += 8) {
 const px = x + (rnd()-.5)*3, pz = z + (rnd()-.5)*3, h = H(px,pz);
 if (inOld(px,pz) || blocked(px,pz,h)) continue;
 const r = Math.hypot(px, pz*1.15);
 if (px > 150 && px < 320 && pz > -20 && pz < 140) { if (rnd() < .55) B.push([px,pz,h,6+rnd()*3,2.2,4.5+rnd()*3.5,panel[rnd()*4|0],rnd()<.5?0:Math.PI/2,'p']); continue; }
 if (r < 95) { if (rnd() < .85) B.push([px,pz,h,5+rnd()*1.5,5+rnd()*1.5,1.6+rnd()*2.4,facade[rnd()*6|0],0]); }
 else if (r < 230) { if (rnd() < .7) { const w = 3.5+rnd()*2.5; B.push([px,pz,h,w,w*.9,.9+rnd()*1.8,facade[rnd()*6|0],0]); if (rnd() < .35) R.push(B[B.length-1]); } }
 else if (r < 320) { if (rnd() < .4) { const w = 3+rnd(); B.push([px,pz,h,w,w,.6+rnd()*.5,facade[rnd()*6|0],rnd()*.4,'v']); R.push(B[B.length-1]); } }
}
for (let x = 10; x <= 70; x += 4.5) for (let z = -78; z <= -34; z += 4.5) {
 const px = x + (rnd()-.5)*1.5, pz = z + (rnd()-.5)*1.5, h = H(px,pz);
 if (!inOld(px,pz) || h > 7.5 || near(px,pz,33,-37,9) || rnd() < .25) continue;
 const w = 2.4+rnd()*1.2; B.push([px,pz,h,w,w*.9,.7+rnd()*.5,oldC[rnd()*6|0],rnd()*Math.PI,'o']); R.push(B[B.length-1]);
}
for (let i = 0; i < 6; i++) B.push([-30+i*12,-190+(i%2)*14,H(0,-185),10,12,1.4,'#eef0f2',0]);
/* merge simple geometries with per-part vertex colours (non-indexed) */
function merge(parts){
 const P = [], N = [], Cc = [];
 for (const [geo, col] of parts) { const g2 = geo.index ? geo.toNonIndexed() : geo; g2.computeVertexNormals(); const c = C(col), pa = g2.attributes.position.array, na = g2.attributes.normal.array; for (let i = 0; i < pa.length; i++) { P.push(pa[i]); N.push(na[i]); } for (let i = 0; i < pa.length/3; i++) Cc.push(c.r, c.g, c.b); }
 const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N,3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc,3)); return g;
}
function tri(v){ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v,3)); return g; }
const o = .1, x0 = -.5-o, x1 = .5+o, z0 = -.5-o, z1 = .5+o;
const gableG = merge([
 [tri([x0,0,z0, x1,1,0, x1,0,z0,  x0,0,z0, x0,1,0, x1,1,0,  x0,0,z1, x1,0,z1, x1,1,0,  x0,0,z1, x1,1,0, x0,1,0]), '#ffffff'],
 [tri([-.5,0,-.5, -.5,0,.5, -.5,1,0,  .5,0,-.5, .5,1,0, .5,0,.5]), '#b9b2a6']
]);
const hipG = merge([[new THREE.ConeGeometry(.78, 1, 4, 1).rotateY(Math.PI/4).translate(0,.5,0), '#ffffff']]);
B.forEach(b => { const tag = b[8], d = Math.hypot(b[0] - 5, b[1] + 30);
 b[9] = tag === 'o' ? (rnd() < .3 ? 3 : 4) : tag === 'rc' ? 4 : (tag && tag[0] === 'r') || tag === 'v' || tag === 'w' ? (rnd() < .12 ? 4 : 5) : tag === 'p' ? 5 : (d < 80 && rnd() < .35 ? 2 : d < 130 && rnd() < .4 ? 4 : 5); });
const WALL = [], WALL2 = [], GAB = [], HIP = [], CAP = [], UNIT = [], CHIM = [];
const M = new THREE.Object3D();
const place = (b, dx, y, dz) => { M.position.set(b[0], 0, b[1]); M.rotation.set(0, b[7], 0); M.translateX(dx); M.translateZ(dz); M.position.y = y; };
const roofSet = new Set(R);
B.forEach(b => {
 const [x,z,h,w,d,ht,col,rot,tag] = b;
 if (tag === 'o') {
  WALL.push([b, 0, h-.3, 0, w, ht*.55+.3, d, col]);
  WALL.push([b, 0, h+ht*.55, 0, w+.5, ht*.45, d+.2, col]);
  (rnd() < .5 ? HIP : GAB).push([b, h+ht, w+.5, d+.2]);
  return;
 }
 (tag && tag[0] === 'r' ? WALL2 : WALL).push([b, 0, h-.3, 0, w, ht+.3, d, col]);
 if (roofSet.has(b)) {
  const hip = tag !== 'v' && tag !== 'rc' && tag !== 'rs' && rnd() < (tag === 'r' ? .28 : .45);
  (hip ? HIP : GAB).push([b, h+ht, w, d]);
  if (tag === 'r' ? rnd() < .6 : tag !== 'rs' && tag !== 'rc' && rnd() < .75) CHIM.push([b, (rnd()-.5)*w*.5, h+ht+Math.min(w,d)*.18, (rnd()-.5)*d*.3, tag === 'r' ? .3 : 1]);
 } else {
  CAP.push([b, h+ht, w, d]);
  const n = tag === 'p' ? 2 : ht > 1.5 ? 1 + (rnd()*2|0) : tag === 'ri' && w*d > 6 ? 1 + (rnd()*2|0) : 0;
  for (let k = 0; k < n; k++) UNIT.push([b, tag === 'p' ? (k ? -1 : 1)*w*.25 : (rnd()-.5)*w*.5, h+ht, (rnd()-.5)*d*.4, tag === 'p' ? 1.4 : tag === 'ri' ? .25+rnd()*.25 : .5+rnd()*.7]);
 }
});
const winU = { value: 0 };
function winMat(U, V, ni){
 const m = new THREE.MeshLambertMaterial();
 m.onBeforeCompile = (s) => {
  s.uniforms.uNight = winU;
  s.vertexShader = 'varying vec3 vWP; varying vec3 vWN;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWP = (modelMatrix * instanceMatrix * vec4(transformed,1.0)).xyz; vWN = normalize(mat3(modelMatrix * instanceMatrix) * objectNormal);'.replace(/ \* instanceMatrix/g, ni ? '' : ' * instanceMatrix'));
  s.fragmentShader = 'uniform float uNight; varying vec3 vWP; varying vec3 vWN;\nfloat hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n' + s.fragmentShader
   .replace('#include <color_fragment>', `#include <color_fragment>
 float side = 1.0 - step(0.5, abs(vWN.y));
 float uu = abs(vWN.x) > abs(vWN.z) ? vWP.z : vWP.x;
 float fx = fract(uu/${U.toFixed(3)}), fy = fract(vWP.y/${V.toFixed(3)});
 float win = side * step(0.28,fx) * step(fx,0.72) * step(0.32,fy) * step(fy,0.8);
 float lit = step(0.55, hs(vec2(floor(uu/${U.toFixed(3)}), floor(vWP.y/${V.toFixed(3)})) + floor(vWP.xz*0.07)));
 diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22,0.27,0.33), win*0.7);`)
   .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += win * lit * uNight * vec3(1.0,0.72,0.38);');
 };
 return m;
}
const bMat = winMat(1.3, .45);
const bMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0), bMat, Math.max(1, WALL.length));
WALL.forEach((q,i) => { place(q[0], q[1], q[2], q[3]); M.scale.set(q[4], q[5], q[6]); M.updateMatrix(); bMesh.setMatrixAt(i, M.matrix); bMesh.setColorAt(i, C(q[7])); });
const b2Mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0), winMat(.42, .32), Math.max(1, WALL2.length));
WALL2.forEach((q,i) => { place(q[0], q[1], q[2], q[3]); M.scale.set(q[4], q[5], q[6]); M.updateMatrix(); b2Mesh.setMatrixAt(i, M.matrix); b2Mesh.setColorAt(i, C(q[7])); });
if (!WALL2.length) b2Mesh.setColorAt(0, C('#fff'));
const roofMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const gMesh = new THREE.InstancedMesh(gableG, roofMat, Math.max(1, GAB.length));
GAB.forEach((q,i) => { const [b,y,w,d] = q, swap = d > w; place(b, 0, y, 0); if (swap) M.rotateY(Math.PI/2); M.scale.set(swap ? d : w, Math.min(w,d)*.38, swap ? w : d); M.updateMatrix(); gMesh.setMatrixAt(i, M.matrix); });
const hMesh = new THREE.InstancedMesh(hipG, roofMat, Math.max(1, HIP.length));
HIP.forEach((q,i) => { const [b,y,w,d] = q; place(b, 0, y, 0); M.scale.set(w*1.05, Math.min(w,d)*.36, d*1.05); M.updateMatrix(); hMesh.setMatrixAt(i, M.matrix); });
const capMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0), new THREE.MeshLambertMaterial({ color: '#8d9095' }), Math.max(1, CAP.length));
CAP.forEach((q,i) => { const [b,y,w,d] = q; place(b, 0, y, 0); M.scale.set(Math.max(.1, w - Math.min(.35, w*.12)), w < 2 ? .05 : .1, Math.max(.1, d - Math.min(.35, d*.12))); M.updateMatrix(); capMesh.setMatrixAt(i, M.matrix); });
const unitMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0), new THREE.MeshLambertMaterial({ color: '#c4c7ca' }), Math.max(1, UNIT.length));
UNIT.forEach((q,i) => { const [b,dx,y,dz,sz] = q; place(b, dx, y, dz); M.scale.set(sz, sz*.45, sz*.7); M.updateMatrix(); unitMesh.setMatrixAt(i, M.matrix); });
const chMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(.28,.7,.28).translate(0,.35,0), new THREE.MeshLambertMaterial({ color: '#7b4a36' }), Math.max(1, CHIM.length));
CHIM.forEach((q,i) => { const [b,dx,y,dz,k] = q; place(b, dx, y, dz); M.scale.set(k,k,k); M.updateMatrix(); chMesh.setMatrixAt(i, M.matrix); });
[[bMesh, WALL], [b2Mesh, WALL2], [gMesh, GAB], [hMesh, HIP], [capMesh, CAP], [unitMesh, UNIT], [chMesh, CHIM]].forEach(([m, L]) => ERA_INST.push([m, Uint8Array.from(L, q => q[0][9] || 5)]));
[bMesh, b2Mesh, gMesh, hMesh, capMesh, unitMesh, chMesh].forEach(m => { m.castShadow = true; m.receiveShadow = true; scene.add(m); });
/* road meshes */
/* roads: split into short pieces that tilt with the terrain, so they lie smoothly on slopes instead of stepping */
const roadPieces = (segs, yf, maxL) => { const out = []; segs.forEach((sg, si) => { const [x1, z1, x2, z2] = sg, L = Math.hypot(x2-x1, z2-z1), n = Math.max(1, Math.ceil(L/maxL));
 for (let k = 0; k < n; k++) { const ax = x1 + (x2-x1)*k/n, az = z1 + (z2-z1)*k/n, bx = x1 + (x2-x1)*(k+1)/n, bz = z1 + (z2-z1)*(k+1)/n; out.push([ax, az, bx, bz, yf(ax, az), yf(bx, bz), si]); } }); return out; };
const placePiece = (m, i, q, w, ext) => { const [ax, az, bx, bz, ya, yb] = q, L = Math.hypot(bx-ax, bz-az); M.position.set((ax+bx)/2, (ya+yb)/2, (az+bz)/2); M.rotation.set(0, -Math.atan2(bz-az, bx-ax), Math.atan2(yb-ya, L)); M.scale.set(L + ext, .04, w); M.updateMatrix(); m.setMatrixAt(i, M.matrix); };
const RDP = roadPieces(SEG, (x, z) => roadY(x, z) + .04, 3);
const rdMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1), new THREE.MeshLambertMaterial(), RDP.length); ROADMATS.push(rdMesh.material);
RDP.forEach((q, i) => { const sg = SEG[q[6]]; placePiece(rdMesh, i, q, sg[4], Math.min(.6, sg[4]*.5)); rdMesh.setColorAt(i, C(sg[5] ? '#9ea2b4' : '#767c96')); });
rdMesh.receiveShadow = true; scene.add(rdMesh); eraObj(rdMesh, 5);
if (OR.length) {
 const RCOL = ['#6c7290','#727894','#787e99','#8187a0','#9095ab','#d9c9a4','#e6dbc0'];
 const ORP = roadPieces(OR, (x, z) => H(x, z) + .1, 3);
 const orMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1), new THREE.MeshLambertMaterial(), ORP.length); ROADMATS.push(orMesh.material);
 ORP.forEach((q, i) => { const sg = OR[q[6]]; placePiece(orMesh, i, q, sg[4], sg[4]*.5); orMesh.setColorAt(i, C(RCOL[sg[5]])); });
 const odMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1), new THREE.MeshBasicMaterial({ color: '#ecebe4' }), Math.max(1, OD.length));
 OD.forEach((q,i) => { M.position.set(q[0], H(q[0],q[1]) + .16, q[1]); M.rotation.set(0,q[2],0); M.scale.set(.7, .01, .05); M.updateMatrix(); odMesh.setMatrixAt(i, M.matrix); });
 orMesh.receiveShadow = true; scene.add(orMesh, odMesh); eraObj(odMesh, 5); ERA_INST.push([orMesh, Uint8Array.from(ORP, q => OR[q[6]][5] >= 5 ? 3 : 5)]);
}
/* vineyard rows */
const vrMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0), new THREE.MeshLambertMaterial({ color: '#4f7a34' }), Math.max(1, OV.length));
OV.forEach((q,i) => { M.position.set(q[0], H(q[0],q[1]) - .02, q[1]); M.rotation.set(0,0,0); M.scale.set(2.6, .22, .3); M.updateMatrix(); vrMesh.setMatrixAt(i, M.matrix); });
scene.add(vrMesh);
const SW = [], DASH = [];
SEG.forEach(s => { const [x1,z1,x2,z2,w,minor] = s, L = Math.hypot(x2-x1,z2-z1), a = -Math.atan2(z2-z1, x2-x1), nx = -(z2-z1)/L, nz = (x2-x1)/L, mx = (x1+x2)/2, mz = (z1+z2)/2;
 const city = Math.hypot(mx, mz*1.15) < 300 || VIL.some(v => Math.hypot(mx-v[0], mz-v[1]) < v[2]);
 if (city) for (const sg of [1,-1]) SW.push([mx + nx*(w/2+.45)*sg, mz + nz*(w/2+.45)*sg, a, L+.6]);
 if (!minor) DASH.push([mx, mz, a]);
});
const swMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1), new THREE.MeshLambertMaterial({ color: '#cdc8bd' }), SW.length);
SW.forEach((q,i) => { M.position.set(q[0], roadY(q[0],q[1])+.04, q[1]); M.rotation.set(0,q[2],0); M.scale.set(q[3], .28, .9); M.updateMatrix(); swMesh.setMatrixAt(i, M.matrix); });
const dMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1), new THREE.MeshBasicMaterial({ color: '#eeeeea' }), DASH.length);
DASH.forEach((q,i) => { M.position.set(q[0], roadY(q[0],q[1])+.1, q[1]); M.rotation.set(0,q[2],0); M.scale.set(3, .02, .14); M.updateMatrix(); dMesh.setMatrixAt(i, M.matrix); });
swMesh.receiveShadow = true; scene.add(swMesh, dMesh); eraObj(swMesh, 5); eraObj(dMesh, 5);
/* village details */
const box1 = () => new THREE.BoxGeometry(1,1,1).translate(0,.5,0);
const fenMesh = new THREE.InstancedMesh(box1(), new THREE.MeshLambertMaterial(), Math.max(1, FEN.length));
FEN.forEach((q,i) => { M.position.set(q[0], H(q[0],q[1])-.05, q[1]); M.rotation.set(0,q[2],0); M.scale.set(q[3], q[4], q[5]); M.updateMatrix(); fenMesh.setMatrixAt(i, M.matrix); fenMesh.setColorAt(i, C(q[6])); });
const gardMesh = new THREE.InstancedMesh(box1(), new THREE.MeshLambertMaterial(), Math.max(1, GARD.length));
GARD.forEach((q,i) => { M.position.set(q[0], H(q[0],q[1])-.02, q[1]); M.rotation.set(0,q[2],0); M.scale.set(q[3], .07, q[4]); M.updateMatrix(); gardMesh.setMatrixAt(i, M.matrix); });
const poolG = merge([[new THREE.BoxGeometry(2.2,.12,1.3).translate(0,.06,0), '#e9e6df'], [new THREE.BoxGeometry(1.9,.04,1.0).translate(0,.13,0), '#3ea6d8']]);
const poolMesh = new THREE.InstancedMesh(poolG, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, POOL.length));
POOL.forEach((q,i) => { M.position.set(q[0], H(q[0],q[1]), q[1]); M.rotation.set(0,q[2],0); M.scale.set(1,1,1); M.updateMatrix(); poolMesh.setMatrixAt(i, M.matrix); });
const balG = merge([[new THREE.BoxGeometry(1,.07,.6), '#d8d4cc'], [new THREE.BoxGeometry(1,.3,.04).translate(0,.18,-.28), '#4f5357']]);
const balMesh = new THREE.InstancedMesh(balG, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, BAL.length));
BAL.forEach((q,i) => { M.position.set(q[0], q[2], q[1]); M.rotation.set(0,q[3],0); M.scale.set(q[4],1,1); M.updateMatrix(); balMesh.setMatrixAt(i, M.matrix); });
const ghMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,12,1,true,0,Math.PI).rotateZ(Math.PI/2), new THREE.MeshLambertMaterial({ color: '#eef3f2', transparent: true, opacity: .78, side: THREE.DoubleSide }), Math.max(1, GH.length));
GH.forEach((q,i) => { M.position.set(q[0], H(q[0],q[1]), q[1]); M.rotation.set(0,q[2],0); if (q[3]) M.scale.set(3.1, .32, .4); else M.scale.set(12, 1.25, 1.3); M.updateMatrix(); ghMesh.setMatrixAt(i, M.matrix); });
[fenMesh, gardMesh, poolMesh, balMesh, ghMesh].forEach(m => { m.receiveShadow = true; scene.add(m); eraObj(m, 5); });
/* street lamps: posts + glowing heads at night */
const LP = [], POST = [];
MAJOR.forEach(p => { for (let i = 0; i < p.length-1; i += 2) { const [x,z] = p[i], [x2,z2] = p[i+1], L = Math.hypot(x2-x,z2-z) || 1, nx = -(z2-z)/L, nz = (x2-x)/L, a = -Math.atan2(z2-z, x2-x); for (const sg of [1,-1]) { const px = x + nx*3.3*sg, pz = z + nz*3.3*sg; POST.push([px, pz, a + (sg > 0 ? Math.PI : 0)]); LP.push(px - nx*.6*sg, roadY(px,pz)+1.75, pz - nz*.6*sg); } } });
for (let i = 0; i < OR.length; i += 5) { const [x1,z1,x2,z2,w,c] = OR[i]; if (c > 3) continue; const L = Math.hypot(x2-x1,z2-z1) || 1, nx = -(z2-z1)/L, nz = (x2-x1)/L, sg = i % 2 ? 1 : -1, px = x1 + nx*(w/2+.15)*sg, pz = z1 + nz*(w/2+.15)*sg; POST.push([px, pz, -Math.atan2(z2-z1, x2-x1) + (sg > 0 ? Math.PI : 0), .4]); LP.push(px - nx*.25*sg, H(px,pz) + .72, pz - nz*.25*sg); }
const postG = merge([[new THREE.CylinderGeometry(.05,.07,1.8,5).translate(0,.9,0), '#5d6166'], [new THREE.BoxGeometry(.08,.06,.7).translate(0,1.8,.3), '#5d6166'], [new THREE.BoxGeometry(.2,.08,.25).translate(0,1.76,.6), '#e8e4d6']]);
const postMesh = new THREE.InstancedMesh(postG, new THREE.MeshLambertMaterial({ vertexColors: true }), POST.length);
POST.forEach((q,i) => { M.position.set(q[0], q[3] ? H(q[0],q[1]) : roadY(q[0],q[1]), q[1]); M.rotation.set(0, q[2] + Math.PI/2, 0); M.scale.set(q[3] || 1, q[3] || 1, q[3] || 1); M.updateMatrix(); postMesh.setMatrixAt(i, M.matrix); });
scene.add(postMesh); eraObj(postMesh, 5);
const lampG = new THREE.BufferGeometry(); lampG.setAttribute('position', new THREE.Float32BufferAttribute(LP, 3));
const lampM = new THREE.PointsMaterial({ color: '#ffcf87', size: 2.4, map: GLOW, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
eraObj(scene.add(new THREE.Points(lampG, lampM)).children[scene.children.length - 1], 5);

/* trees */
const T = [];
for (let i = 0; i < 70000 && T.length < 9500; i++) {
 const x = -1900 + rnd()*2770, z = -480 + rnd()*3130, h = H(x,z), dr = Math.abs(z - riverZ(x)), sd = strD(x,z), vd = Math.min(...VIL.map(v => Math.hypot(x-v[0], z-v[1]) - v[2]));
 let ok = false;
 const mt = MTN(x,z,h) > .5;
 if (mt) ok = rnd() < .45 && h < 190 && !VCORE.has(vck(x,z));
 else if (OSM ? sd > .9 && sd < 2.6 : sd > 2.5 && sd < 7) ok = rnd() < .8;
 else if (vd > 0 && vd < 25) ok = rnd() < .3 && !onRoad(x,z,1.5);
 else if (z > 260 && !mt) ok = rnd() < .02;
 else if (dr > 13 && dr < 18.5) ok = rnd() < .7;
 else if (h - rise(z) > 2.4 && x > -360 && !inOld(x,z) && !near(x,z,35,-80,9) && !near(x,z,-30,-5,4) && !near(x,z,-110,-40,5) && !near(x,z,-120,60,4)) ok = true;
 else if (near(x,z,-25,58,15) || near(x,z,240,172,24) || near(x,z,-250,-166,14) && x > -360) ok = rnd() < .75;
 else if (Math.hypot(x, z*1.15) > 120 && Math.hypot(x, z*1.15) < 330 && z < 240 && rnd() < .12) ok = true;
 if (ok && !mt && onRoad(x,z,1.5)) ok = false;
 if (ok && inOSM(x,z) && !mt && !(sd > .9 && sd < 2.6)) ok = false;
 if (ok && inOSM(x,z) && onOR(x,z,.5)) ok = false;
 if (ok) T.push([x,z,h, mt ? (DEM ? 1.2+rnd()*.9 : 2.5+rnd()*2) : 1.3+rnd()*1.3, rnd()*3|0, undefined, mt]);
}
VT.forEach(t => T.push(t));
const decG = merge([[new THREE.CylinderGeometry(.09,.14,1,5).translate(0,.5,0), '#6b4a32'], [new THREE.IcosahedronGeometry(.75,0).scale(1,.9,1).translate(0,1.35,0), '#ffffff'], [new THREE.IcosahedronGeometry(.5,0).translate(.35,1.75,.15), '#f2f2f2'], [new THREE.IcosahedronGeometry(.45,0).translate(-.3,1.65,-.25), '#e8e8e8']]);
const conG = merge([[new THREE.CylinderGeometry(.08,.12,.6,5).translate(0,.3,0), '#5a3e2a'], [new THREE.ConeGeometry(.75,1.1,7).translate(0,1,0), '#ffffff'], [new THREE.ConeGeometry(.58,.95,7).translate(0,1.55,0), '#f0f0f0'], [new THREE.ConeGeometry(.38,.8,7).translate(0,2.05,0), '#e6e6e6']]);
T.forEach(t => { t[5] = t[6] ? rnd() < .65 : t[1] > 250 && rnd() < .15; });
const TD = T.filter(t => !t[5]), TC = T.filter(t => t[5]);
const tMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const tMesh = new THREE.InstancedMesh(decG, tMat, Math.max(1, TD.length)), cMesh = new THREE.InstancedMesh(conG, tMat, Math.max(1, TC.length));
const putT = (mesh) => (t,i) => { M.position.set(t[0], t[2]-.1, t[1]); M.rotation.set(0, rnd()*6.28, 0); const k = t[3]*.85; M.scale.set(k, k*(1.1+rnd()*.3), k); M.updateMatrix(); mesh.setMatrixAt(i, M.matrix); };
TD.forEach(putT(tMesh)); TC.forEach(putT(cMesh));
scene.add(tMesh, cMesh);
/* vineyards and orchards around the villages */
const VR = [];
for (let i = 0; i < (OSM ? 0 : 160); i++) { const cx = -820 + rnd()*500, cz = 420 + rnd()*360; if (VIL.some(v => Math.hypot(cx-v[0], cz-v[1]) < v[2]+15) || strD(cx,cz) < 12 || onRoad(cx,cz,8)) continue; const a = Math.floor(rnd()*4)*Math.PI/4 * .25; for (let r = 0; r < 9; r++) VR.push([cx + Math.sin(a)*r*2.2, cz + Math.cos(a)*r*2.2, a]); }
const vMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0), new THREE.MeshLambertMaterial({ color: '#4f7a34' }), Math.max(1, VR.length));
VR.forEach((q,i) => { M.position.set(q[0], H(q[0],q[1])-.05, q[1]); M.rotation.set(0,q[2],0); M.scale.set(16, .7, .55); M.updateMatrix(); vMesh.setMatrixAt(i, M.matrix); });
scene.add(vMesh);

/* landmarks */
let LME = 5;
const lm = (geo, color, x, z, y = 0, ry = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color })); m.position.set(x, H(x,z)+y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m); ERA_OBJS.push([m, LME, 9]); return m; };
LME = 4;
lm(new THREE.BoxGeometry(1.4,7,1.4).translate(0,3.5,0), '#d9cdb4', -30, -5);
lm(new THREE.ConeGeometry(1.2,2,4).translate(0,8,0), '#6e4a35', -30, -5, 0, Math.PI/4);
LME = 5;
lm(new THREE.BoxGeometry(3,3,3).translate(0,1.5,0), '#9a9a95', -110, -40);
lm(new THREE.CylinderGeometry(.7,.9,8,8).translate(0,7,0), '#7b7d80', -110, -40);
LME = 2;
for (let k = 0; k < 6; k++) lm(new THREE.CylinderGeometry(9-k*1.2, 9-k*1.2, .6, 24, 1, false, 0, Math.PI).translate(0,k*.55,0), '#e9e4d8', 33, -37, -1, Math.PI);
lm(new THREE.BoxGeometry(6,.5,16).translate(0,.25,0), '#d8cfbd', 5, -24);
LME = 4;
lm(new THREE.BoxGeometry(5,2.4,5).translate(0,1.2,0), '#d7c7a8', 9, -15);
lm(new THREE.SphereGeometry(2.2,12,8,0,Math.PI*2,0,Math.PI/2).translate(0,2.4,0), '#8a8f94', 9, -15);
lm(new THREE.CylinderGeometry(.35,.4,7,8).translate(0,3.5,0), '#e6dccb', 12.5, -12);
LME = 5;
lm(new THREE.BoxGeometry(5,1.2,32).translate(0,.6,0), '#7a5b3d', -15, riverZ(-15), .3);
lm(new THREE.BoxGeometry(5.6,1.2,32).translate(0,1.8,0), '#b9a27a', -15, riverZ(-15), .3);
lm(new THREE.BoxGeometry(32,2.2,8).translate(0,1.1,0), '#e7e0d0', -10, 138);
lm(new THREE.BoxGeometry(800,.4,2).translate(0,.2,0), '#4b4038', 0, 150);
LME = 1;
lm(new THREE.BoxGeometry(6,1.6,6).translate(0,.8,0), '#b9a98d', 35, -80);
LME = 5;
lm(new THREE.CylinderGeometry(4,4,.3,24), '#7fb3d6', -25, 58, .1);
LME = 2;
for (let k = 0; k < 9; k++) lm(new THREE.CylinderGeometry(.35,.35,1.6,6).translate(0,.8,0), '#ece6da', 4+(k%3)*3, 44+(k/3|0)*3);
LME = 5;
const street = lm(new THREE.BoxGeometry(5,.15,62), '#e9dfcc', 2, 11, .05);
/* Hisar Kapia + church */
LME = 3;
lm(new THREE.BoxGeometry(1.2,3,2).translate(-1.6,1.5,0), '#a99a82', 40, -63);
lm(new THREE.BoxGeometry(1.2,3,2).translate(1.6,1.5,0), '#a99a82', 40, -63);
lm(new THREE.BoxGeometry(4.6,1.1,2).translate(0,3.4,0), '#a99a82', 40, -63);
LME = 4;
lm(new THREE.BoxGeometry(3,2.4,5).translate(0,1.2,0), '#efe7d6', 45, -68);
lm(new THREE.BoxGeometry(1.3,5,1.3).translate(0,2.5,3), '#efe7d6', 45, -68);
lm(new THREE.SphereGeometry(1,10,6,0,Math.PI*2,0,Math.PI/2).translate(0,2.4,-.5), '#7b8a5e', 45, -68);
/* Nebet tepe walls */
LME = 1;
for (let k = 0; k < 11; k++) { const a = k/11*Math.PI*2, x = 35 + Math.cos(a)*7.5, z = -80 + Math.sin(a)*6; if (k === 4) continue; lm(new THREE.BoxGeometry(4.2,1.5,.9).translate(0,.5,0), '#b4a68c', x, z, 0, -a + Math.PI/2); }
/* TV tower on Mladezhki halm */
LME = 5;
lm(new THREE.CylinderGeometry(.35,.6,26,8).translate(0,13,0), '#e8e8e6', -116, 57);
lm(new THREE.CylinderGeometry(1.6,1.2,2,10).translate(0,19,0), '#c84a3a', -116, 57);
lm(new THREE.CylinderGeometry(.15,.15,6,6).translate(0,29,0), '#c84a3a', -116, 57);
/* Stadion Plovdiv */
const sb = lm(new THREE.CylinderGeometry(1,1.3,2.2,40,1,true).translate(0,1.1,0), '#c9cdd2', -110, -188); sb.scale.set(14,1,9); sb.material.side = THREE.DoubleSide;
const sf = lm(new THREE.CylinderGeometry(1,1,.2,40), '#4f9a45', -110, -188, .1); sf.scale.set(12.6,1,7.6);
/* Roman aqueduct */
LME = 2;
for (let k = 0; k < 15; k++) lm(new THREE.BoxGeometry(1.2,3.2,1.6).translate(0,1.6,0), '#b8a07e', -300 + k*5, -230 + k*.6);
lm(new THREE.BoxGeometry(72,1,1.8).translate(0,3.6,0), '#b8a07e', -265, -225.8, 0, -Math.atan2(.6,5));
LME = 5;
/* village squares, churches, fountains */
function church(x, z, r, big){
 const k = big ? 1 : .8;
 lm(new THREE.BoxGeometry(6.5*k,2.8*k,3.2*k).translate(0,1.4*k,0), '#f3eee4', x, z, 0, r);
 lm(gableG.clone().scale(6.9*k,1.3*k,3.5*k).translate(0,2.8*k,0), '#a84a2e', x, z, 0, r);
 lm(new THREE.CylinderGeometry(1.5*k,1.5*k,2.4*k,12,1,false,0,Math.PI).translate(0,1.2*k,0).translate(3.25*k,0,0), '#f3eee4', x, z, 0, r);
 lm(new THREE.BoxGeometry(1.7*k,6.2*k,1.7*k).translate(-4*k,3.1*k,0), '#f3eee4', x, z, 0, r);
 lm(new THREE.CylinderGeometry(.9*k,.9*k,.8*k,10).translate(-4*k,6.6*k,0), '#f3eee4', x, z, 0, r);
 lm(new THREE.SphereGeometry(.95*k,12,8,0,Math.PI*2,0,Math.PI/2).translate(-4*k,7*k,0), '#8aa07a', x, z, 0, r);
 lm(new THREE.BoxGeometry(.08,.9,.08).translate(-4*k,8.4*k,0), '#d4af37', x, z, 0, r);
}
church(-723, 739, .12 + Math.PI/2, true); church(-388, 678, -.2, false);
SQ.forEach(([x,z,r]) => {
 lm(new THREE.BoxGeometry(18,.22,14), '#d6ccb9', x, z, .05, r);
 lm(new THREE.CylinderGeometry(1.7,1.8,.45,16).translate(0,.22,0), '#cfc6b6', x, z, .1);
 lm(new THREE.CylinderGeometry(1.45,1.45,.05,16).translate(0,.42,0), '#6fb0d8', x, z, .1);
 lm(new THREE.CylinderGeometry(.18,.25,1.3,8).translate(0,.9,0), '#cfc6b6', x, z, .1);
 lm(new THREE.BoxGeometry(2.4,1.1,.9).translate(0,.55,0), '#7d8a94', x + 8, z - 7, 0, r);
});
for (let k = 0; k < 4; k++) lm(new THREE.CylinderGeometry(.16,.16,1.1,8).translate(0,.55,0), '#f6f1e6', -701.5 + k*1.4, 758.9 + k*.17);
/* churches: bell tower + dome on the real church footprints */
 LME = 4;
 CHURCH.forEach(([x, z, h, w, d, rot]) => { const L = Math.max(w,d), tw = Math.min(w,d)*.55, th = 1.9, ang = w >= d ? rot : rot + Math.PI/2;
  lm(new THREE.BoxGeometry(tw, th, tw).translate(-L/2 + tw/2, th/2, 0), '#f3eee4', x, z, 0, ang);
  lm(new THREE.SphereGeometry(tw*.55, 12, 8, 0, Math.PI*2, 0, Math.PI/2).translate(-L/2 + tw/2, th, 0), '#8aa07a', x, z, 0, ang);
  lm(new THREE.BoxGeometry(.04, .35, .04).translate(-L/2 + tw/2, th + tw*.55 + .15, 0), '#d4af37', x, z, 0, ang); });
/* ---------- animals (3D + clickable) ---------- */
{
 const sp = { bear: [], deer: [], stork: [] };
 let tries = 0;
 while ((sp.bear.length < 7 || sp.deer.length < 9) && tries++ < 4000) {
  const x = -1850 + rnd()*2650, z = 900 + rnd()*1700, h = H(x, z);
  if (VCORE.has(vck(x, z))) continue;
  if (h > 70*VEX && sp.bear.length < 7) sp.bear.push([x, z]); else if (h > 35*VEX && h < 70*VEX && sp.deer.length < 9) sp.deer.push([x, z]);
 }
 [21, 22, 28, 29, 34, 37, 40, 43].forEach(id => { const p = POI.find(q => q.id === id); if (p) sp.stork.push([p.x + 9, p.z + 7]); });
 const bearG = merge([[new THREE.BoxGeometry(1.6,.9,.8).translate(0,.95,0), '#5b3a24'], [new THREE.BoxGeometry(.6,.55,.55).translate(.95,1.2,0), '#5b3a24'], [new THREE.BoxGeometry(.25,.2,.3).translate(1.3,1.1,0), '#3b2618'], ...[[.5,.25],[.5,-.25],[-.5,.25],[-.5,-.25]].map(([a,b]) => [new THREE.BoxGeometry(.3,.6,.3).translate(a,.3,b), '#4a2f1d'])]);
 const deerG = merge([[new THREE.BoxGeometry(1.4,.6,.5).translate(0,1.1,0), '#9a6438'], [new THREE.BoxGeometry(.25,.7,.25).translate(.65,1.55,0).rotateZ(-.2), '#9a6438'], [new THREE.BoxGeometry(.45,.3,.3).translate(.95,1.95,0), '#8a5530'], [new THREE.BoxGeometry(.05,.5,.6).translate(.85,2.3,0), '#d9c7a8'], ...[[.5,.18],[.5,-.18],[-.5,.18],[-.5,-.18]].map(([a,b]) => [new THREE.BoxGeometry(.14,.85,.14).translate(a,.42,b), '#7a4a28'])]);
 const storkG = merge([[new THREE.CylinderGeometry(.08,.1,3.2,6).translate(0,1.6,0), '#8a8f94'], [new THREE.CylinderGeometry(.7,.55,.3,10).translate(0,3.3,0), '#7a5a38'], [new THREE.BoxGeometry(.7,.35,.35).translate(0,3.75,0), '#f4f4f0'], [new THREE.BoxGeometry(.5,.12,.4).translate(-.15,3.85,0), '#222'], [new THREE.BoxGeometry(.12,.4,.12).translate(.4,4,0), '#f4f4f0'], [new THREE.BoxGeometry(.35,.06,.06).translate(.6,4.15,0), '#d9472b'], [new THREE.BoxGeometry(.05,.35,.05).translate(.05,3.5,.08), '#d9472b']]);
 const mk = (geo, arr, k) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, arr.length)); arr.forEach(([x, z], i) => { M.position.set(x, H(x, z) - .05, z); M.rotation.set(0, (x*13 + z*7) % 6.28, 0); M.scale.set(k, k, k); M.updateMatrix(); m.setMatrixAt(i, M.matrix); }); m.count = arr.length; m.castShadow = true; scene.add(m); };
 mk(bearG, sp.bear, .55); mk(deerG, sp.deer, .5); mk(storkG, sp.stork, .5);
 for (const k in sp) sp[k].forEach(([x, z], i) => SIGHTS.push([x, z, 'an', '', '', 0, k, i]));
}
/* ---------- life: pedestrians on streets, grazing herds and wild animals ---------- */
{
 const person = (o) => merge([
  [new THREE.BoxGeometry(.13, .42, .09).translate(0, .21, .07), o.leg || '#2d3640'], [new THREE.BoxGeometry(.13, .42, .09).translate(0, .21, -.07), o.leg || '#2d3640'],
  [new THREE.BoxGeometry(.2, .42, .32).translate(0, .62, 0).rotateZ(o.bend || 0), '#ffffff'],
  [new THREE.SphereGeometry(.1, 7, 5).translate((o.bend || 0)*-.75, .92, 0), '#e9c6a5'], [new THREE.SphereGeometry(.105, 7, 4, 0, 6.3, 0, 1.5).translate((o.bend || 0)*-.75, .95, 0), o.hair || '#4a3424'],
  ...(o.extra || [])]);
 const adultG = person({}), elderG = person({ bend: -.28, hair: '#d9d9d9', leg: '#5a5048', extra: [[new THREE.CylinderGeometry(.015, .015, .75, 5).translate(.28, .37, .12), '#6b4a2e']] });
 const kidG = person({ hair: '#8a5a2b', leg: '#3a5a8a', extra: [[new THREE.BoxGeometry(.1, .22, .22).translate(-.15, .65, 0), '#e67e22']] });
 const pramG = person({ extra: [[new THREE.BoxGeometry(.42, .2, .3).translate(.52, .42, 0), '#34495e'], [new THREE.SphereGeometry(.17, 8, 5, 0, 6.3, 0, 1.6).rotateZ(.6).translate(.42, .5, 0), '#34495e'], [new THREE.CylinderGeometry(.015, .015, .32, 4).rotateZ(.9).translate(.22, .6, 0), '#222'], ...[[.37, .13], [.37, -.13], [.68, .13], [.68, -.13]].map(([a, b]) => [new THREE.CylinderGeometry(.07, .07, .03, 8).rotateX(Math.PI/2).translate(a, .07, b), '#111'])] });
 const routes = [];
 const addR = (p, y, off, n) => { const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i-1] + Math.hypot(p[i][0]-p[i-1][0], p[i][1]-p[i-1][1])); if (L[L.length-1] > 12) routes.push({ p, L, len: L[L.length-1], y, off, n }); };
 addR([[5,-22],[4,-5],[3,10],[1,30],[0,45],[-3,62],[-6,75]], 'r', 0, 60);
 addR([[-20,-50],[-10,-38],[0,-30],[12,-34],[25,-44]], 'r', 0, 20);
 if (typeof MAJOR !== 'undefined') MAJOR.forEach(p => { const q = p.filter(([x, z]) => Math.hypot(x, z*1.15) < 280); if (q.length > 1) addR(q, 'r', 3.1, 8); });
 if (OSM) { const RW = [1.1, .95, .8, .6, .38, .3, .16]; let k = 0;
  OSM.r.forEach(([c, p]) => { if (c < 2 || c > 5 || p.length < 2) return; const m = p[Math.floor(p.length/2)]; if (!VIL.some(v => Math.hypot(m[0]-v[0], m[1]-v[1]) < v[2]*.9)) return; if (k++ % 3) return; addR(p, 'h', RW[c]/2 + .25, 2); }); }
 const totN = routes.reduce((a, r) => a + r.n, 0), KINDS = [];
 const PEDS = []; routes.forEach(r => { for (let i = 0; i < r.n; i++) { const u = rnd(), kind = u < .52 ? 0 : u < .7 ? 1 : u < .88 ? 2 : 3; PEDS.push({ r, s: rnd()*r.len, v: (kind === 1 ? .22 : kind === 2 ? .45 : .35) * (rnd() < .5 ? 1 : -1) * (.8 + rnd()*.4), side: (rnd() < .5 ? 1 : -1) * (r.off || (rnd() - .5)*3), kind, ph: rnd()*6.28, idx: 0 }); } });
 const geos = [adultG, elderG, kidG, pramG], sc = [.55, .52, .36, .55], cnt = [0, 0, 0, 0];
 PEDS.forEach(p => { p.idx = cnt[p.kind]++; });
 const JC = ['#c0392b','#2980b9','#27ae60','#8e44ad','#f39c12','#16a085','#7f8c8d','#d35400','#e84393','#2c3e50','#f1c40f','#ecf0f1'];
 const PM = geos.map((g, k) => { const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, cnt[k])); for (let i = 0; i < cnt[k]; i++) m.setColorAt(i, C(JC[(i*5 + k*3) % JC.length])); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; });
 /* herds and wild animals wandering around a home spot */
 const sheepG = merge([[new THREE.SphereGeometry(.45, 8, 6).scale(1.35, .85, .9).translate(0, .62, 0), '#f1eee6'], [new THREE.BoxGeometry(.28, .28, .24).translate(.6, .72, 0), '#3a3430'], ...[[.3,.18],[.3,-.18],[-.3,.18],[-.3,-.18]].map(([a, b]) => [new THREE.BoxGeometry(.09, .36, .09).translate(a, .18, b), '#3a3430'])]);
 const cowG = merge([[new THREE.BoxGeometry(1.5, .75, .65).translate(0, .95, 0), '#ffffff'], [new THREE.BoxGeometry(.45, .4, .4).translate(.92, 1.15, 0), '#ffffff'], [new THREE.BoxGeometry(.25, .06, .06).translate(.95, 1.4, .18), '#e8e0d0'], [new THREE.BoxGeometry(.25, .06, .06).translate(.95, 1.4, -.18), '#e8e0d0'], [new THREE.BoxGeometry(.5, .3, .66).translate(-.2, 1.05, 0), '#3a2a20'], ...[[.55,.22],[.55,-.22],[-.55,.22],[-.55,-.22]].map(([a, b]) => [new THREE.BoxGeometry(.15, .6, .15).translate(a, .3, b), '#5a4a3a'])]);
 const horseG = merge([[new THREE.BoxGeometry(1.5, .6, .5).translate(0, 1.2, 0), '#ffffff'], [new THREE.BoxGeometry(.3, .75, .28).translate(.8, 1.6, 0).rotateZ(-.15), '#ffffff'], [new THREE.BoxGeometry(.5, .25, .25).translate(1.05, 1.95, 0), '#ffffff'], [new THREE.BoxGeometry(.6, .12, .1).translate(.6, 1.95, 0), '#2a1a10'], [new THREE.BoxGeometry(.08, .55, .08).translate(-.8, 1.05, 0).rotateZ(.25), '#2a1a10'], ...[[.55,.16],[.55,-.16],[-.55,.16],[-.55,-.16]].map(([a, b]) => [new THREE.BoxGeometry(.12, .95, .12).translate(a, .47, b), '#ffffff'])]);
 const boarG = merge([[new THREE.BoxGeometry(1.1, .55, .5).translate(0, .62, 0), '#4a3a2e'], [new THREE.BoxGeometry(.45, .4, .38).translate(.7, .6, 0), '#3e3026'], [new THREE.BoxGeometry(.18, .18, .22).translate(.98, .52, 0), '#2a201a'], [new THREE.BoxGeometry(.2, .05, .04).translate(.95, .55, .14), '#efe6d0'], [new THREE.BoxGeometry(.2, .05, .04).translate(.95, .55, -.14), '#efe6d0'], ...[[.35,.16],[.35,-.16],[-.35,.16],[-.35,-.16]].map(([a, b]) => [new THREE.BoxGeometry(.11, .4, .11).translate(a, .2, b), '#2a201a'])]);
 const foxG = merge([[new THREE.BoxGeometry(.8, .3, .26).translate(0, .45, 0), '#d2691e'], [new THREE.BoxGeometry(.3, .26, .24).translate(.5, .58, 0), '#d2691e'], [new THREE.BoxGeometry(.18, .12, .12).translate(.7, .54, 0), '#f4e9dc'], [new THREE.ConeGeometry(.06, .15, 4).translate(.48, .78, .07), '#3a2416'], [new THREE.ConeGeometry(.06, .15, 4).translate(.48, .78, -.07), '#3a2416'], [new THREE.CylinderGeometry(.09, .03, .6, 6).rotateZ(1.2).translate(-.62, .45, 0), '#d2691e'], [new THREE.SphereGeometry(.07, 6, 4).translate(-.9, .36, 0), '#f4e9dc'], ...[[.28,.09],[.28,-.09],[-.28,.09],[-.28,-.09]].map(([a, b]) => [new THREE.BoxGeometry(.07, .32, .07).translate(a, .16, b), '#2a1a10'])]);
 const shepG = person({ hair: '#3a2a1a', leg: '#4a3a2a', extra: [[new THREE.CylinderGeometry(.02, .02, 1.2, 5).translate(.25, .6, .1), '#6b4a2e']] });
 const HERD = { sheep: [], cow: [], horse: [], boar: [], fox: [], shep: [] };
 const okSpot = (x, z) => !VCORE.has(vck(x, z)) && !onRoad(x, z, 3) && !(typeof onOR === 'function' && onOR(x, z, 2)) && H(x, z) > .5;
 const findSpot = (test, n) => { const out = []; let t = 0; while (out.length < n && t++ < 6000) { const v = VIL[Math.floor(rnd()*VIL.length)] || [0, 0, 60]; const a = rnd()*6.28, d = (v[2] || 60) + 25 + rnd()*260, x = v[0] + Math.cos(a)*d, z = v[1] + Math.sin(a)*d; if (x < -1880 || x > 860 || z < -460 || z > 2640) continue; const h = H(x, z); if (okSpot(x, z) && test(h, x, z)) out.push([x, z]); } return out; };
 const flock = (kind, homes, n, spread, R) => homes.forEach(([x, z], g) => { for (let i = 0; i < n; i++) HERD[kind].push({ hx: x + (rnd() - .5)*spread, hz: z + (rnd() - .5)*spread, x: x, z: z, a: rnd()*6.28, R, sp: kind === 'fox' ? .9 : kind === 'boar' ? .5 : .12, wait: rnd()*5, g }); });
 const sheepHomes = findSpot((h) => h > 6*VEX && h < 60*VEX, 9), cowHomes = findSpot((h, x, z) => h < 12*VEX && Math.hypot(x, z*1.15) > 360, 7), horseHomes = findSpot((h) => h < 20*VEX, 5), boarHomes = findSpot((h) => h > 20*VEX, 7), foxHomes = findSpot(() => true, 9);
 flock('sheep', sheepHomes, 10, 9, 7); flock('cow', cowHomes, 5, 7, 6); flock('horse', horseHomes, 2, 4, 6); flock('boar', boarHomes, 3, 4, 12); flock('fox', foxHomes, 1, 0, 22);
 sheepHomes.forEach(([x, z]) => HERD.shep.push({ hx: x + 6, hz: z + 4, x: x + 6, z: z + 4, a: 0, R: 4, sp: .2, wait: 3 }));
 const COWC = ['#f4f1ea', '#7a4a2a', '#2d2a28', '#c8a070'], HORC = ['#7a4a2a', '#3a2a20', '#c9b08a', '#efe9df'];
 const HM = { sheep: [sheepG, .5], cow: [cowG, .5], horse: [horseG, .5], boar: [boarG, .5], fox: [foxG, .5], shep: [shepG, .55] };
 const HMM = {}; for (const k in HM) { const arr = HERD[k], m = new THREE.InstancedMesh(HM[k][0], new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, arr.length)); arr.forEach((q, i) => m.setColorAt(i, C(k === 'cow' ? COWC[i % 4] : k === 'horse' ? HORC[(i + q.g) % 4] : k === 'shep' ? '#6b5a3a' : '#ffffff'))); m.castShadow = true; m.frustumCulled = false; scene.add(m); HMM[k] = m; if (k !== 'shep') arr.forEach((q, i) => { if (k === 'fox' || i % (k === 'sheep' ? 10 : k === 'cow' ? 5 : k === 'horse' ? 2 : 3) === 0) SIGHTS.push([q.hx, q.hz, 'an', '', '', 0, k, i]); }); }
 window._lifeStep = (dt, et) => {
  const tg = controls.target, cd = camera.position.distanceTo(tg), show = cd < 650;
  const a = (st.time-6)/12*Math.PI, day = sm(-.12, .25, Math.sin(a)), wet = st.weather === 'dest' || st.weather === 'snih' ? .45 : 1, frac = Math.min(1, (.2 + .8*day) * wet);
  PM.forEach((m, k) => { m.visible = show; m.count = Math.max(0, Math.round(cnt[k]*frac)); });
  for (const k in HMM) HMM[k].visible = show && !(k === 'cow' || k === 'horse' || k === 'sheep' || k === 'shep') || (show && st.season !== 'zima');
  if (!show) return;
  PEDS.forEach(p => { if (p.idx >= PM[p.kind].count) return; const r = p.r; p.s += p.v*dt; if (p.s > r.len || p.s < 0) { p.v = -p.v; p.s = Math.max(0, Math.min(r.len, p.s)); }
   if (Math.abs(r.p[0][0] - tg.x) + Math.abs(r.p[0][1] - tg.z) > 900) return;
   let j = 1; while (j < r.p.length - 1 && r.L[j] < p.s) j++; const A = r.p[j-1], B = r.p[j], f = (p.s - r.L[j-1]) / Math.max(.001, r.L[j] - r.L[j-1]), dx = B[0]-A[0], dz = B[1]-A[1], l = Math.hypot(dx, dz) || 1;
   const side = r.off ? (p.v > 0 ? 1 : -1) * r.off : p.side, x = A[0] + dx*f - dz/l*side, z = A[1] + dz*f + dx/l*side, y = (r.y === 'r' ? roadY(x, z) + (r.off ? .32 : .06) : H(x, z) + .05) + Math.abs(Math.sin(et*7 + p.ph))*.025;
   const s = sc[p.kind]; M.position.set(x, y, z); M.rotation.set(0, -Math.atan2(dz*Math.sign(p.v), dx*Math.sign(p.v)), 0); M.scale.set(s, s, s); M.updateMatrix(); PM[p.kind].setMatrixAt(p.idx, M.matrix); });
  PM.forEach(m => { m.instanceMatrix.needsUpdate = true; });
  for (const k in HERD) { const m = HMM[k], s = HM[k][1]; if (!m.visible) continue; HERD[k].forEach((q, i) => {
   if (q.wait > 0) q.wait -= dt; else { q.x += Math.cos(q.a)*q.sp*dt*3; q.z += Math.sin(q.a)*q.sp*dt*3; const d = Math.hypot(q.x - q.hx, q.z - q.hz); if (d > q.R) q.a = Math.atan2(q.hz - q.z, q.hx - q.x) + (rnd() - .5); if (rnd() < dt*.4) { q.wait = 1 + rnd()*(k === 'fox' ? 2 : 6); q.a += (rnd() - .5)*2; } }
   const graze = q.wait > 0 && (k === 'sheep' || k === 'cow' || k === 'horse') ? .25 : 0;
   M.position.set(q.x, H(q.x, q.z) - .03, q.z); M.rotation.set(0, -q.a, -graze); M.scale.set(s, s, s); M.updateMatrix(); m.setMatrixAt(i, M.matrix); });
   m.instanceMatrix.needsUpdate = true; }
 };
}

{ const bx = 828, bz = 2223, by = H(bx, bz), wall = '#efe6d6', roof = '#a4472b';
 const mon = new THREE.Mesh(merge([[new THREE.BoxGeometry(7, 1.6, .8).translate(0, .8, -3), wall], [new THREE.BoxGeometry(7, 1.6, .8).translate(0, .8, 3), wall], [new THREE.BoxGeometry(.8, 1.6, 6.8).translate(-3.5, .8, 0), wall], [new THREE.BoxGeometry(.8, 1.6, 6.8).translate(3.5, .8, 0), wall],
  [new THREE.BoxGeometry(7.3, .3, 1.1).translate(0, 1.75, -3), roof], [new THREE.BoxGeometry(7.3, .3, 1.1).translate(0, 1.75, 3), roof], [new THREE.BoxGeometry(1.1, .3, 7.1).translate(-3.5, 1.75, 0), roof], [new THREE.BoxGeometry(1.1, .3, 7.1).translate(3.5, 1.75, 0), roof],
  [new THREE.BoxGeometry(1.6, 1.8, 2.8).translate(0, .9, 0), '#d9b99a'], [new THREE.BoxGeometry(1.8, .3, 3).translate(0, 1.95, 0), roof], [new THREE.CylinderGeometry(.6, .6, 1, 8).translate(0, 2.5, 0), '#d9b99a'], [new THREE.SphereGeometry(.68, 8, 5, 0, 6.3, 0, 1.6).translate(0, 3, 0), '#6b8f71'], [new THREE.BoxGeometry(.06, .5, .06).translate(0, 3.9, 0), '#d4af37'], [new THREE.BoxGeometry(.3, .06, .06).translate(0, 3.95, 0), '#d4af37'],
  [new THREE.BoxGeometry(.9, 2.6, .9).translate(-1.8, 1.3, 1.6), '#d9b99a'], [new THREE.ConeGeometry(.75, .8, 4).rotateY(Math.PI/4).translate(-1.8, 3, 1.6), roof]]), new THREE.MeshLambertMaterial({ vertexColors: true }));
 mon.position.set(bx, by - .2, bz); mon.rotation.y = .3; mon.castShadow = true; scene.add(mon); eraObj(mon, 3); }
/* props that show what a building is for: parasols at restaurants and cafes, barrels at pubs and wineries, signs at hotels, crosses at pharmacies, columns at museums, canopies at fuel stations */
const PROPG = (() => { const par = (x, z, c) => [[new THREE.CylinderGeometry(.02, .02, .75, 5).translate(x, .37, z), '#e6e6e6'], [new THREE.ConeGeometry(.42, .22, 8).translate(x, .82, z), c], [new THREE.CylinderGeometry(.16, .16, .03, 8).translate(x, .32, z), '#f4f1e6'], [new THREE.BoxGeometry(.1, .2, .1).translate(x + .28, .1, z), '#6b4a2e'], [new THREE.BoxGeometry(.1, .2, .1).translate(x - .28, .1, z), '#6b4a2e']];
 const sign = (c, h) => [[new THREE.CylinderGeometry(.025, .025, h, 5).translate(0, h/2, 0), '#59606a'], [new THREE.BoxGeometry(.55, .36, .06).translate(0, h + .1, 0), c]];
 return {
  food: merge([...par(0, 0, '#d9432f'), ...par(.95, .25, '#f4f1e6'), ...par(.4, -.85, '#d9432f')]),
  cafe: merge([...par(0, 0, '#c59d5f'), ...par(.9, .2, '#6f4e37'), [new THREE.BoxGeometry(.5, .35, .05).translate(-.6, .5, 0), '#3a2a20']]),
  bar: merge([[new THREE.CylinderGeometry(.2, .2, .38, 10).translate(0, .19, 0), '#7a4a2a'], [new THREE.CylinderGeometry(.21, .21, .04, 10).translate(0, .1, 0), '#3a3f4a'], [new THREE.CylinderGeometry(.21, .21, .04, 10).translate(0, .28, 0), '#3a3f4a'], [new THREE.CylinderGeometry(.2, .2, .38, 10).rotateZ(Math.PI/2).translate(.55, .2, .1), '#8a5a3a'], ...sign('#8e1b4a', 1.1).map(([g, c]) => [g.translate(-.5, 0, 0), c])]),
  stay: merge([...sign('#00838f', 1.5), [new THREE.BoxGeometry(.06, .22, .07).translate(-.12, 1.6, 0), '#ffffff'], [new THREE.BoxGeometry(.06, .22, .07).translate(.12, 1.6, 0), '#ffffff'], [new THREE.BoxGeometry(.24, .06, .07).translate(0, 1.6, 0), '#ffffff'], [new THREE.CylinderGeometry(.015, .015, 1.9, 4).translate(.7, .95, 0), '#ddd'], [new THREE.BoxGeometry(.4, .24, .02).translate(.9, 1.75, 0), '#d9432f'], [new THREE.CylinderGeometry(.015, .015, 1.9, 4).translate(1.2, .95, 0), '#ddd'], [new THREE.BoxGeometry(.4, .24, .02).translate(1.4, 1.75, 0), '#2e86de']]),
  pharm: merge([[new THREE.CylinderGeometry(.025, .025, 1.3, 5).translate(0, .65, 0), '#59606a'], [new THREE.BoxGeometry(.5, .16, .08).translate(0, 1.45, 0), '#27ae60'], [new THREE.BoxGeometry(.16, .5, .08).translate(0, 1.45, 0), '#27ae60']]),
  culture: merge([...[-.6, -.2, .2, .6].map(x => [new THREE.CylinderGeometry(.07, .08, 1.1, 8).translate(x, .55, 0), '#f1ece2']), [new THREE.BoxGeometry(1.6, .12, .35).translate(0, 1.16, 0), '#f1ece2'], [new THREE.CylinderGeometry(.01, .9, .4, 3, 1).rotateY(Math.PI/2).scale(1, 1, .2).translate(0, 1.42, 0), '#e2d9c8'], [new THREE.BoxGeometry(1.7, .08, .5).translate(0, .04, 0), '#cfc6b4']]),
  fuel: merge([[new THREE.BoxGeometry(1.8, .1, 1.1).translate(0, 1.1, 0), '#d9432f'], [new THREE.BoxGeometry(1.7, .06, 1).translate(0, 1.02, 0), '#f4f1e6'], [new THREE.CylinderGeometry(.05, .05, 1.05, 6).translate(-.7, .52, 0), '#ddd'], [new THREE.CylinderGeometry(.05, .05, 1.05, 6).translate(.7, .52, 0), '#ddd'], [new THREE.BoxGeometry(.2, .45, .15).translate(-.2, .22, 0), '#2e86de'], [new THREE.BoxGeometry(.2, .45, .15).translate(.2, .22, 0), '#2e86de']])
 }; })();
const PROPKIND = { restaurant: 'food', fast_food: 'food', food_court: 'food', cafe: 'cafe', ice_cream: 'cafe', bakery: 'cafe', bar: 'bar', pub: 'bar', winery: 'bar', hotel: 'stay', guest_house: 'stay', hostel: 'stay', motel: 'stay', pharmacy: 'pharm', hospital: 'pharm', clinic: 'pharm', doctors: 'pharm', museum: 'culture', theatre: 'culture', library: 'culture', arts_centre: 'culture', community_centre: 'culture', townhall: 'culture', fuel: 'fuel', fo: 'food', ca: 'cafe', st: 'stay', wi: 'bar', mu: 'culture', cc: 'culture' };
function makeProps(items, hf, parent){ const by = {}; items.forEach(([x, z, t]) => { const k = PROPKIND[t]; if (k) (by[k] = by[k] || []).push([x, z]); }); const out = [];
 for (const k in by) { const m = new THREE.InstancedMesh(PROPG[k], new THREE.MeshLambertMaterial({ vertexColors: true }), by[k].length); by[k].forEach(([x, z], i) => { const a = (x*7.3 + z*3.1) % 6.28, px = x + Math.cos(a)*.5, pz = z + Math.sin(a)*.5; M.position.set(px, hf(px, pz), pz); M.rotation.set(0, a, 0); M.scale.set(1.15, 1.15, 1.15); M.updateMatrix(); m.setMatrixAt(i, M.matrix); m.setColorAt(i, C('#ffffff')); }); m.castShadow = true; parent.add(m); out.push(m); }
 return out; }
makeProps(SIGHTS.filter(q => q[0] > -1890 && q[0] < 870 && q[1] > -470 && q[1] < 2650), (x, z) => H(x, z) + .05, scene).forEach(m => eraObj(m, 5));
/* sights in 3D: ruins, monuments, waterfalls */
{
 const RU = [], MO = [], WF = [];
 SIGHTS.forEach(([x, z, c]) => { if (c === 'ru') RU.push([x, z]); else if (c === 'mo') MO.push([x, z]); else if (c === 'wf') WF.push([x, z]); });
 const ruG = merge([[new THREE.BoxGeometry(2.2,.9,.45).translate(0,.45,-1), '#b3a68e'], [new THREE.BoxGeometry(.45,1.4,2.2).translate(-1,.7,0), '#a89c84'], [new THREE.BoxGeometry(1.2,.5,.45).translate(.6,.25,1), '#b8ab93'], [new THREE.BoxGeometry(.6,1.9,.6).translate(-1,.95,-1), '#9e927b'], [new THREE.BoxGeometry(.5,.35,.5).translate(1.1,.17,-.2), '#a89c84']]);
 const ruM = new THREE.InstancedMesh(ruG, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, RU.length));
 RU.forEach(([x, z], i) => { M.position.set(x, H(x, z) - .1, z); M.rotation.set(0, (x*7 + z*3) % 6.28, 0); M.scale.set(1.3,1.3,1.3); M.updateMatrix(); ruM.setMatrixAt(i, M.matrix); });
 ruM.count = RU.length;
 const moG = merge([[new THREE.BoxGeometry(1.1,.35,1.1).translate(0,.17,0), '#c9c4b8'], [new THREE.CylinderGeometry(.18,.32,2.6,4).rotateY(Math.PI/4).translate(0,1.65,0), '#e6e1d6']]);
 const moM = new THREE.InstancedMesh(moG, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, MO.length));
 MO.forEach(([x, z], i) => { M.position.set(x, H(x, z), z); M.rotation.set(0,0,0); M.scale.set(1,1,1); M.updateMatrix(); moM.setMatrixAt(i, M.matrix); });
 moM.count = MO.length;
 const wfMat = new THREE.MeshBasicMaterial({ color: '#dff1fb', transparent: true, opacity: .85, side: THREE.DoubleSide });
 WF.forEach(([x, z]) => { const y = H(x, z); const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 6), wfMat); pl.position.set(x, y + 3, z); pl.rotation.y = (x + z) % 3; scene.add(pl); const pool = new THREE.Mesh(new THREE.CircleGeometry(1.6, 14), new THREE.MeshLambertMaterial({ color: '#6fb0d8' })); pool.rotation.x = -Math.PI/2; pool.position.set(x, y + .15, z); scene.add(pool); });
 ruM.castShadow = moM.castShadow = true; scene.add(ruM, moM); eraObj(ruM, 1); eraObj(moM, 5);
 /* Via Diagonalis – the Roman road through Philippopolis (approximate line) */
 const vd = line([[-1900,-130],[-1300,-90],[-800,-50],[-300,-10],[0,15],[400,40],[880,60]]), VDs = [];
 for (let i = 0; i < vd.length-1; i++) VDs.push([vd[i], vd[i+1]]);
 const vdM = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1), new THREE.MeshLambertMaterial({ color: '#a39684' }), VDs.length);
 VDs.forEach(([a, b], i) => { const mx = (a[0]+b[0])/2, mz = (a[1]+b[1])/2; M.position.set(mx, Math.max(H(mx, mz), .2) + .12, mz); M.rotation.set(0, -Math.atan2(b[1]-a[1], b[0]-a[0]), 0); M.scale.set(Math.hypot(b[0]-a[0], b[1]-a[1]) + .5, .15, 1.4); M.updateMatrix(); vdM.setMatrixAt(i, M.matrix); });
 scene.add(vdM); eraObj(vdM, 2, 4);
 /* Thracian huts around Nebet Tepe and the burial mounds */
 const HUTS = [];
 for (let k = 0; k < 14; k++) { const a = k/14*6.28 + rnd()*.3, r = 13 + rnd()*9; HUTS.push([35 + Math.cos(a)*r, -80 + Math.sin(a)*r]); }
 SIGHTS.filter(q => q[2] === 'ru' && /tumulus|thracian/.test(q[6] || '')).slice(0, 25).forEach(([x, z]) => { for (let k = 0; k < 3; k++) HUTS.push([x + 6 + (rnd()-.5)*8, z + (rnd()-.5)*8]); });
 const hutG = merge([[new THREE.CylinderGeometry(.9,.95,.8,10).translate(0,.4,0), '#b59a73'], [new THREE.ConeGeometry(1.15,1,10).translate(0,1.3,0), '#8f7a4c']]);
 const hutM = new THREE.InstancedMesh(hutG, new THREE.MeshLambertMaterial({ vertexColors: true }), HUTS.length);
 HUTS.forEach(([x, z], i) => { M.position.set(x, H(x, z) - .05, z); M.rotation.set(0, 0, 0); M.scale.set(1,1,1); M.updateMatrix(); hutM.setMatrixAt(i, M.matrix); });
 hutM.castShadow = true; scene.add(hutM); eraObj(hutM, 1, 1);
}
/* Parvenetska reka ribbon */
{ const pos = [], idx = []; STR.forEach(([x,z], i) => { const n = STR[Math.min(i+1, STR.length-1)], q = STR[Math.max(i-1,0)], dx = n[0]-q[0], dz = n[1]-q[1], l = Math.hypot(dx,dz) || 1, w = OSM ? .45 + i/STR.length*.5 : 1.8 + i/STR.length*1.5; const y = H(x,z) + .12; pos.push(x - dz/l*w, y, z + dx/l*w, x + dz/l*w, y, z - dx/l*w); if (i) { const a = (i-1)*2; idx.push(a, a+1, a+2, a+1, a+3, a+2); } });
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setIndex(idx); sg.computeVertexNormals();
  scene.add(new THREE.Mesh(sg, new THREE.MeshLambertMaterial({ color: '#5a8fb8', side: THREE.DoubleSide }))); }
/* train, boats, cars, birds, clouds */
const train = new THREE.Group();
for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(7,1.6,1.6), new THREE.MeshLambertMaterial({ color: k ? '#2f6a8f' : '#d9472b' })); m.position.x = -k*7.6; m.castShadow = true; train.add(m); }
train.position.set(-400, H(0,150)+1.2, 150); scene.add(train); eraObj(train, 5);
const boats = [0,1,2,3].map(k => { const m = new THREE.Mesh(new THREE.BoxGeometry(4,.35,.6), new THREE.MeshLambertMaterial({ color: k%2 ? '#f2f2ee' : '#e3a21a' })); m.position.set(-350 + k*55, -1.35, -156 + (k%2 ? 2 : -2)); scene.add(m); eraObj(m, 5); return m; });
const CARS = MAJOR.map(p => { const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i-1] + Math.hypot(p[i][0]-p[i-1][0], p[i][1]-p[i-1][1])); return { p, L }; });
const prof = new THREE.Shape(); [[-1,.18],[1.02,.18],[1.05,.48],[.55,.55],[.28,.88],[-.55,.88],[-.85,.55],[-1.05,.5]].forEach(([a,b],i) => i ? prof.lineTo(a,b) : prof.moveTo(a,b)); prof.closePath();
const body = new THREE.ExtrudeGeometry(prof, { depth: .86, bevelEnabled: true, bevelThickness: .06, bevelSize: .05, bevelSegments: 2 }).translate(0,0,-.43);
const wheel = (x,z) => [new THREE.CylinderGeometry(.21,.21,.16,10).rotateX(Math.PI/2).translate(x,.21,z), '#1d1f22'];
const carG = merge([[body, '#ffffff'], [new THREE.BoxGeometry(.75,.28,1.0).translate(-.13,.7,0), '#2a3540'], [new THREE.BoxGeometry(.05,.2,.8).translate(1.08,.38,0), '#f4f0d0'], wheel(.62,.46), wheel(.62,-.46), wheel(-.62,.46), wheel(-.62,-.46)]);
const busG = merge([[new THREE.BoxGeometry(2.6,1,1).translate(0,.72,0), '#ffffff'], [new THREE.BoxGeometry(2.5,.32,1.04).translate(0,.95,0), '#25313b'], [new THREE.BoxGeometry(.05,.55,.9).translate(1.31,.85,0), '#25313b'], wheel(.85,.48), wheel(.85,-.48), wheel(-.8,.48), wheel(-.8,-.48)]);
const NC = 280, NBUS = 26, carMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const carM = new THREE.InstancedMesh(carG, carMat, NC), busM = new THREE.InstancedMesh(busG, carMat, NBUS);
for (let i = 0; i < NBUS; i++) busM.setColorAt(i, C(i % 3 ? '#e3b21f' : '#f2f2ee'));
busM.castShadow = true; scene.add(busM); eraObj(busM, 5);
const parkM = new THREE.InstancedMesh(carG, carMat, Math.max(1, PARK.length));
const parkCols = ['#c8372b','#f2f2ee','#2b2f36','#2f5d8e','#9aa1a8','#d8d4cc','#4a6e3c','#7a1f2b'];
PARK.forEach((q,i) => { M.position.set(q[0], H(q[0],q[1]), q[1]); M.rotation.set(0,q[2],0); M.scale.set(.5,.5,.5); M.updateMatrix(); parkM.setMatrixAt(i, M.matrix); parkM.setColorAt(i, C(parkCols[q[3]])); });
if (!PARK.length) { parkM.setColorAt(0, C('#fff')); parkM.count = 0; }
scene.add(parkM); eraObj(parkM, 5);
const cars = []; const carCols = ['#c8372b','#f2f2ee','#2b2f36','#2f5d8e','#9aa1a8','#d8d4cc','#4a6e3c','#7a1f2b'];
const OCW = OCARS.flatMap(r => Array(r.w).fill(r));
for (let i = 0; i < NC; i++) { const r = i >= 150 && OCW.length ? OCW[(rnd()*OCW.length)|0] : CARS[i % CARS.length]; cars.push({ r, s: rnd()*r.L[r.L.length-1], v: (6 + rnd()*7) * (rnd() < .5 ? 1 : -1) }); carM.setColorAt(i, C(carCols[i % 8])); }
for (let j = 0; j < NBUS; j++) { const r = CARS[(j*5) % CARS.length]; cars.push({ r, s: rnd()*r.L[r.L.length-1], v: (5 + rnd()*2) * (j % 2 ? 1 : -1), bus: j }); }
scene.add(carM); eraObj(carM, 5);
const carLG = new THREE.BufferGeometry(); carLG.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NC+NBUS)*3), 3));
const carLM = new THREE.PointsMaterial({ color: '#fff1c4', size: 1.1, map: GLOW, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
const carL = new THREE.Points(carLG, carLM); carL.frustumCulled = false; scene.add(carL); eraObj(carL, 5);
const birdG = new THREE.BufferGeometry(); birdG.setAttribute('position', new THREE.Float32BufferAttribute([-1,0,-.4, 0,0,.5, 0,0,-.2, 0,0,-.2, 0,0,.5, 1,0,-.4], 3)); birdG.computeVertexNormals();
const FLOCKS = [[35,-80,26,22],[-838,1071,40,20],[-712,748,45,20]];
const NB = 45, birdM = new THREE.InstancedMesh(birdG, new THREE.MeshBasicMaterial({ color: '#2b2f36', side: THREE.DoubleSide }), NB);
birdM.frustumCulled = false; scene.add(birdM);
const birds = Array.from({ length: NB }, (_, i) => ({ f: FLOCKS[i % 3], a: rnd()*6.28, r: .6 + rnd()*.5, h: rnd()*6, sp: .25 + rnd()*.2 }));
const clouds = new THREE.Group(), cMat = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: .9 });
for (let k = 0; k < 44; k++) { const c = new THREE.Group(); for (let j = 0; j < 5; j++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(8 + rnd()*7, 1), cMat); m.position.set(j*9 - 18, rnd()*4, (rnd()-.5)*10); m.scale.y = .55; c.add(m); } c.position.set(-1900 + rnd()*2780, 260 + rnd()*70, -480 + rnd()*3140); c.userData.k = k; clouds.add(c); }
scene.add(clouds);

/* precipitation */
const PN = 5000, pg = new THREE.BufferGeometry(), pp = new Float32Array(PN*3);
for (let i = 0; i < PN; i++) { pp[i*3] = (rnd()-.5)*300; pp[i*3+1] = rnd()*140; pp[i*3+2] = (rnd()-.5)*300; }
pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
const pMat = new THREE.PointsMaterial({ color: '#ffffff', size: 1, transparent: true, opacity: .8, depthWrite: false });
const precip = new THREE.Points(pg, pMat); precip.frustumCulled = false; scene.add(precip);

/* lights */
const hemi = new THREE.HemisphereLight('#cfe6ff', '#6b5a3a', .6); scene.add(hemi);
const moonL = new THREE.DirectionalLight('#a9bde8', 0); scene.add(moonL, moonL.target);
const sun = new THREE.DirectionalLight('#fff3dc', 1); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left:-110, right:110, top:110, bottom:-110, near:10, far:900 });
sun.shadow.bias = -.0008; scene.add(sun, sun.target);
scene.fog = new THREE.Fog('#93c6ea', 400, 1200);

/* ---------- conditions ---------- */
let LUV = null;
function paint(){
 const P = PAL[st.season], snow = st.season === 'zima' ? 1 : st.weather === 'snih' ? .85 : 0;
 const line = (DEM ? { jaro:95*VEX, leto:999, podzim:100*VEX, zima:32*VEX } : { jaro:150, leto:400, podzim:165, zima:60 })[st.season] - (st.weather === 'snih' ? 30 : 0);
 const col = tg.attributes.color, c = new THREE.Color(), tn = tg.attributes.normal;
 if (OSM && !LUV) { LUV = new Int8Array(tp.count).fill(-1); for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = tp.getZ(i); if (inOSM(x,z)) LUV[i] = window._luAt(x,z); } }
 for (let i = 0; i < tp.count; i++) {
  const x = tp.getX(i), z = tp.getZ(i), h = tp.getY(i);
  if (h < -.4) c.copy(sand);
  else {
   const r = Math.hypot(x, z*1.15), uw = Math.max((1 - sm(120,330,r)) * .75, ...VIL.map(v => (1 - sm(v[2]*.6, v[2]*1.05, Math.hypot(x-v[0], z-v[1]))) * .3));
   const fh = Math.abs(Math.sin(Math.floor(x/38)*12.9898 + Math.floor((z + x*.15)/27)*78.233) * 43758.5) % 1;
   c.copy(P.grass);
   const m = MTN(x, z, h);
   if (r > 300 && m < .5) c.lerp(P.field[Math.floor(fh*4)], .85 * sm(300, 380, r));
   c.lerp(P.hill, sm(1.5,5,h - rise(z)));
   if (LUV && LUV[i] >= 0) { const u = LUV[i]; const S = st.season;
    const LC = { 0: '#a9b07a', 2: { jaro:'#8aa05a', leto:'#6f8c45', podzim:'#a87e3a', zima:'#8f846a' }[S], 3: { jaro:'#8fbf6a', leto:'#6f9a48', podzim:'#a8823e', zima:'#8f8a73' }[S], 4: '#4a6a36', 5: { jaro:'#93c060', leto:'#a9b45a', podzim:'#a8994e', zima:'#9a9677' }[S], 6: '#b8b2a5', 7: '#8a9a78', 8: '#c9ccc4', 9: '#6fa84f' }[u];
    if (LC) c.set(LC); }
   c.lerp(urban, uw);
   if (m > 0) { c.lerp(P.mtn, m); c.lerp(rock, (DEM ? sm(95*VEX,125*VEX,h) : sm(150,210,h))*.5); }
   if (h > 4) { const ny = tn.getY(i); c.lerp(rock, sm(.9, .68, ny) * .6 * (1 - uw)); c.multiplyScalar(.9 + .14*sm(.75, 1, ny)); }
   if (m > .3 && h > line) c.lerp(snowC, sm(line, line+25, h) * (.55 + .45*sm(.7, .9, tn.getY(i))));
  }
  if (snow && h > -.4 && MTN(x,z,h) < .5) c.lerp(snowC, snow*.85);
  col.setXYZ(i, c.r, c.g, c.b);
 }
 col.needsUpdate = true;
 { const hc = hg.attributes.color; for (let i = 0; i < hp.count; i++) { const y = HZ[i]; c.copy(P.field[i % 4]).lerp(P.grass, .5).lerp(P.hill, sm(8, 40, y)).lerp(P.mtn, sm(40, 120, y)).lerp(rock, sm(200, 280, y) * .4); if (y > line && st.season !== 'leto') c.lerp(snowC, sm(line, line + 40, y)); if (snow) c.lerp(snowC, snow * .8); hc.setXYZ(i, c.r, c.g, c.b); } hc.needsUpdate = true; }
 const tcol = (t) => { const tc = C(t[6] && st.season !== 'podzim' ? (t[5] ? '#2f5530' : '#4a6b36') : t[5] ? '#355e35' : P.tree[t[4]]); if (snow) tc.lerp(snowC, .55); return tc; };
 if (window._pp) window._pp(P, snow);
 if (window._cp) window._cp(P, snow);
 if (window._provPaint) window._provPaint(P, snow);
 TD.forEach((t,i) => tMesh.setColorAt(i, tcol(t))); TC.forEach((t,i) => cMesh.setColorAt(i, tcol(t)));
 const roofC = (i) => { const rc = C(['#b5532f','#5d6680','#d9773f','#8a3f2e','#6f7891','#c0623a','#4f5870','#a4472b'][i%8]); if (snow) rc.lerp(snowC, .9); return rc; };
 GAB.forEach((q,i) => gMesh.setColorAt(i, roofC(i))); HIP.forEach((q,i) => hMesh.setColorAt(i, roofC(i+1)));
 if (!GAB.length) gMesh.setColorAt(0, roofC(0)); if (!HIP.length) hMesh.setColorAt(0, roofC(0)); if (!TD.length) tMesh.setColorAt(0, C('#fff')); if (!TC.length) cMesh.setColorAt(0, C('#fff'));
 GARD.forEach((q,i) => { const gc = C(q[5]); if (st.season === 'podzim') gc.lerp(C('#a8834a'), .5); if (st.season === 'zima') gc.lerp(C('#8f8a73'), .6); if (snow) gc.lerp(snowC, .9); gardMesh.setColorAt(i, gc); });
 if (!GARD.length) gardMesh.setColorAt(0, C('#fff'));
 [tMesh, cMesh, gMesh, hMesh, gardMesh].forEach(m => m.instanceColor.needsUpdate = true);
 capMesh.material.color.set(snow ? '#eef1f4' : '#8d9095'); vMesh.material.color.set({ jaro:'#6e9a3e', leto:'#4f7a34', podzim:'#a5782e', zima:'#6b5a46' }[st.season]); vrMesh.material.color.copy(vMesh.material.color);
 street.material.color.set(snow ? '#f4f6f8' : '#e9dfcc');
 light();
}
const NIGHT = C('#14243a'), DAY = C('#bcdbe6'), DUSK = C('#ee9a6a'), GREY = C('#a3abb3');
function light(){
 const t = st.time, a = (t-6)/12*Math.PI, elev = Math.sin(a), day = sm(-.12, .25, elev);
 const ow = { jasno:0, oblacno:.6, mlha:.8, dest:.75, snih:.7 }[st.weather];
 const sky = NIGHT.clone().lerp(DAY, day).lerp(DUSK, Math.exp(-((elev/.13)**2)) * .65 * (1-ow));
 sky.lerp(GREY.clone().multiplyScalar(.25 + .75*day), ow*.85);
 scene.background = sky; scene.fog.color.copy(sky);
 const f = { jasno:[900,4600], oblacno:[500,2200], mlha:[25,230], dest:[140,620], snih:[110,520] }[st.weather];
 scene.fog.near = f[0]; scene.fog.far = f[1]; window._fogB = f;
 sun.intensity = day * (1 - ow*.75) * 1.05;
 sun.color.set(elev < .25 ? '#ffc58f' : '#fff3dc');
 hemi.intensity = .42 + .3*day;
 hemi.color.set(day > .3 ? '#cfe6ff' : '#7f93c4'); hemi.groundColor.set(day > .3 ? '#6b5a3a' : '#3a3550');
 moonL.intensity = (1-day) * (st.weather === 'jasno' ? .55 : .3);
 ROADMATS.forEach(m => m.emissive.set('#c08a4a').multiplyScalar((1-day) * .22));
 winU.value = (1-day) * 1.1;
 lampM.opacity = carLM.opacity = sm(.25, .8, 1-day);
 clouds.visible = st.weather !== 'mlha';
 clouds.children.forEach(c => { c.visible = st.weather !== 'jasno' || c.userData.k < 6; });
 cMat.color.set(ow > .5 ? '#c3c8cd' : '#ffffff').multiplyScalar(.35 + .65*day);
 const p = st.weather === 'dest' || st.weather === 'snih';
 precip.visible = p;
 pMat.size = st.weather === 'snih' ? 1.1 : .45;
 pMat.color.set(st.weather === 'snih' ? '#ffffff' : '#b9cde0');
 window._sunDir = new THREE.Vector3(Math.cos(a)*300, Math.max(30, elev*300), 140);
 $('tlab').textContent = `${String(Math.floor(t)%24).padStart(2,'0')}:${String(Math.round((t%1)*60)).padStart(2,'0')}`;
}

/* ---------- UI ---------- */
const seg = (el, vals, labels, key, after) => {
 el.innerHTML = vals.map((v,i) => `<button data-v="${v}" aria-pressed="${st[key]===v}">${labels[i]}</button>`).join('');
 el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; st[key] = b.dataset.v; [...el.children].forEach(c => c.setAttribute('aria-pressed', c === b)); save(); after(); };
};
function applyLang(){
 if (window._srchLang) window._srchLang();
 const t = TT(); document.documentElement.lang = st.lang; document.title = t.title;
 $('ttl').textContent = t.title; $('tag').textContent = t.tag.replace('{n}', NP); $('hint').textContent = t.hint;
 $('dttl').textContent = t.diary; $('diary').setAttribute('aria-label', t.diary); $('rlab').textContent = t.rank; $('reset').textContent = t.reset;
 $('dcol').setAttribute('aria-label', t.col); $('dcol').title = t.col; $('dhide').setAttribute('aria-label', t.hide); $('dhide').title = t.hide; $('bclean').title = t.clean; $('bclean').setAttribute('aria-label', t.clean);
 $('lttl').textContent = t.layers; renderLayers();
 seg($('mode'), GRADES, [LT.mode[LI()][0], '1–4', '5–7', '8–12'], 'grade', applyGrade); { const gl_ = ['School grade','Клас','Ročník','Ročník','Klassenstufe'][LI()]; $('mode').setAttribute('aria-label', gl_); $('mode').title = gl_; }
 if (typeof renderQuests === 'function') { $('qttl').textContent = lt('quests'); $('qask').textContent = lt('ask'); $('tlttl').textContent = lt('tl'); renderQuests(); applyEra(); }
 $('cfly').textContent = t.fly; $('cclose').textContent = t.close; $('ltime').textContent = t.time; $('lseason').textContent = t.season; $('lweather').textContent = t.weather;
 seg($('season'), SEASONS, t.seasons, 'season', paint); seg($('weather'), WEATHER, t.wx, 'weather', paint);
 seg($('lang'), LANGS, LANGS.map(l => l.toUpperCase()), 'lang', applyLang);
 POI.forEach(p => { if (p.el) p.el.lastChild.textContent = p.name; });
 if (typeof renderDiary === 'function' && POI[0].el) renderDiary();
 if (cur) { if (cur.sight) selectSight(cur.sight, false); else select(cur, false); }
}
$('time').value = st.time;
$('time').oninput = (e) => { st.time = +e.target.value; save(); light(); };

let cur = null;
const poiY = p => H(p.x, p.z) + (p.id === 10 ? 12 : p.id === 7 ? 10 : 4), sgY = q => H(q.x, q.z) + (q.c === 'wf' ? 7 : q.c === 'mo' ? 3.4 : q.c === 'an' ? (q.sp === 'stork' ? 3.2 : 1.8) : 2.5);
const labels = POI.map(p => { const b = document.createElement('button'); b.className = 'lbl' + ([21,22,23,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,54,58].includes(p.id) ? ' vil' : ''); b.innerHTML = `<span class="dot">${p.id}</span><span></span>`; b.lastChild.textContent = p.name; b.onclick = () => select(p, true); $('labels').appendChild(b); p.el = b; p.y = poiY(p); return b; });
applyLang();
function renderDiary(){
 const n = POI.filter(p => st.visited[p.id]).length;
 st.grp = st.grp || { 0: true };
 $('list').innerHTML = `<button id="ovw" class="ovw">🗺️ <span></span></button>` + GROUPS.map((g, gi) => { const ps = POI.filter(p => g.ids(p.id)), k = ps.filter(p => st.visited[p.id]).length; if (g.sort) ps.sort((a, b) => a.name.localeCompare(b.name));
  return `<details data-g="${gi}" ${st.grp[gi] ? 'open' : ''}><summary><span></span><span>${k} / ${ps.length}</span></summary><ul>${ps.map(p => `<li><button data-id="${p.id}" class="${st.visited[p.id]?'on':''}"><span class="dot">${p.id}</span><span></span></button></li>`).join('')}</ul></details>`; }).join('');
 [...$('list').querySelectorAll('details')].forEach(d => { const gi = +d.dataset.g; d.querySelector('summary span').textContent = GROUPS[gi].name[LI()]; d.addEventListener('toggle', () => { st.grp[gi] = d.open; if (d.open) [...$('list').querySelectorAll('details')].forEach(o => { if (o !== d && o.open) { o.open = false; st.grp[+o.dataset.g] = false; } }); save(); }); });
 [...$('list').querySelectorAll('button[data-id]')].forEach(b => { const p = POI.find(q => q.id === +b.dataset.id); b.lastChild.textContent = p.name + (st.visited[p.id] ? ' ✓' : ''); b.onclick = () => select(p, true); });
 { const TL_ = { p: ['Places','Места','Místa','Miesta','Orte'], q: ['Quests','Мисии','Úkoly','Úlohy','Aufgaben'], m: ['Map','Карта','Mapa','Mapa','Karte'] }, db = $('dbody'), qc = ($('qcnt').textContent || '').trim(); if (!TL_[st.dtab]) st.dtab = 'p'; db.dataset.tab = st.dtab;
  [...$('dtabs').children].forEach(b => { const k = b.dataset.t; b.textContent = TL_[k][LI()] + (k === 'q' && qc ? ' ' + qc : ''); b.setAttribute('aria-selected', st.dtab === k ? 'true' : 'false'); b.onclick = () => { st.dtab = k; save(); ['qsec', 'tlsec', 'layers'].forEach(id => { $(id).open = true; }); renderDiary(); }; }); ['qsec', 'tlsec', 'layers'].forEach(id => { $(id).open = true; }); }
 POI.forEach(p => p.el.classList.toggle('on', !!st.visited[p.id]));
 $('ovw').lastChild.textContent = ['Whole Bulgaria from above','Цяла България отгоре','Celé Bulharsko shora','Celé Bulharsko zhora','Ganz Bulgarien von oben'][LI()];
 $('ovw').onclick = () => { const to = new THREE.Vector3(6150, 0, -6600); flight = { t: 0, ft: controls.target.clone(), fc: camera.position.clone(), tt: to, tc: new THREE.Vector3(6150, 27000, 9000), p: null, dur: 4 }; };
 $('cnt').textContent = `${n} / ${NP}`; $('dtoggle').textContent = `${TT().dbtn} ${n}/${NP}`;
 $('prog').style.width = (n/NP*100) + '%';
 $('rank').textContent = TT().ranks[RANKS.filter(r => n >= r).length - 1];
}
$('dtoggle').onclick = () => { if (document.body.classList.contains('dh-off') && innerWidth > 700) { document.body.classList.remove('dh-off'); st.dHidden = false; save(); return; } const o = $('diary').classList.toggle('open'); $('dtoggle').setAttribute('aria-expanded', o); };
$('dcol').onclick = () => { const c = $('diary').classList.toggle('col'); $('dcol').setAttribute('aria-expanded', !c); st.dCol = c; save(); };
$('dhide').onclick = () => { document.body.classList.add('dh-off'); $('diary').classList.remove('open'); st.dHidden = true; save(); };
if (st.dCol) { $('diary').classList.add('col'); $('dcol').setAttribute('aria-expanded', false); }
if (st.dHidden) document.body.classList.add('dh-off');
if (st.clean) { document.body.classList.add('clean'); $('bclean').setAttribute('aria-pressed', true); }
$('reset').onclick = () => { st.visited = {}; save(); renderDiary(); };
/* points of interest layer */
var SG = SIGHTS.filter(q => q[0] > -1900 && q[0] < 880 && q[1] > -480 && q[1] < 2660).map(([x, z, c, name, nameEn, ele, civ, idx]) => (c === 'an' ? { x, z, c, sp: civ, i: idx, get name(){ return ANIM[civ].names[LI()]; }, nameEn: '', ele: 0, y: 0, el: null } : { x, z, c, name, nameEn, ele, civ, y: 0, el: null }));
SG.forEach(q => { q.y = sgY(q); const b = document.createElement('button'); b.className = 'sg'; b.innerHTML = icon(q.c) + '<span></span>'; b.onclick = (e) => { e.stopPropagation(); selectSight(q, false); }; $('sights').appendChild(b); q.el = b; });
const TRL = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sht',ъ:'a',ь:'y',ю:'yu',я:'ya' };
const translit = (s) => s.replace(/[а-яА-Я]/g, (ch) => { const lo = ch.toLowerCase(), t = TRL[lo] ?? ch; return ch === lo ? t : t.charAt(0).toUpperCase() + t.slice(1); });
const bgName = (n, ne) => st.lang === 'bg' ? n : (ne || translit(n));
const SING = { wi: ['Winery','Винарна','Vinařství','Vinárstvo','Weingut'], fo: ['Restaurant','Ресторант','Restaurace','Reštaurácia','Restaurant'], ca: ['Café','Кафене','Kavárna','Kaviareň','Café'], st: ['Accommodation','Настаняване','Ubytování','Ubytovanie','Unterkunft'], ch: ['Church','Църква','Kostel','Kostol','Kirche'], th: ['Town hall','Кметство','Obecní úřad','Obecný úrad','Rathaus'], cc: ['Community centre','Читалище','Kulturní dům','Kultúrny dom','Kulturhaus'], mu: ['Museum','Музей','Muzeum','Múzeum','Museum'], mo: ['Monument','Паметник','Pomník','Pamätník','Denkmal'], ru: ['Ruin','Руина','Zřícenina','Zrúcanina','Ruine'], wf: ['Waterfall','Водопад','Vodopád','Vodopád','Wasserfall'], vp: ['Viewpoint','Гледка','Vyhlídka','Vyhliadka','Aussichtspunkt'], cv: ['Cave','Пещера','Jeskyně','Jaskyňa','Höhle'], hu: ['Mountain hut','Хижа','Chata','Chata','Hütte'], pk: ['Peak','Връх','Vrchol','Vrchol','Gipfel'], sp: ['Spring','Извор','Pramen','Prameň','Quelle'], at: ['Sight','Забележителност','Zajímavost','Zaujímavosť','Sehenswürdigkeit'], sc: ['School','Училище','Škola','Škola','Schule'], un: ['University','Университет','Univerzita','Univerzita','Universität'], kg: ['Kindergarten','Детска градина','Mateřská škola','Materská škola','Kindergarten'] };
const VILIDS = [21,22,23,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,54];
SG.forEach(q => { if (q.c === 'an') return; let best = null, bd = 160; for (const p of POI) { if (!VILIDS.includes(p.id) && p.id !== 0) continue; const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < bd) { bd = d; best = p; } } q.vil = best; });
function sgLabel(q){ if (q.c === 'an') return q.name; if (q.name) return bgName(q.name, q.nameEn); const s = (SING[q.c] || SING.at)[LI()]; return q.vil ? s + ' · ' + q.vil.name : s; }
function relabelSG(){ SG.forEach(q => { let sp = q.el.children[1]; if (!sp) { sp = document.createElement('span'); q.el.appendChild(sp); } sp.textContent = sgLabel(q); }); }
{ const ED = SG.filter(q => q.c === 'sc' || q.c === 'un' || q.c === 'kg');
 const pinG = merge([[new THREE.CylinderGeometry(.06, .06, 3.2, 5).translate(0, 1.6, 0), '#f4f1e6'], [new THREE.BoxGeometry(.05, .8, 1.2).translate(0, 2.8, .62), '#ffffff'], [new THREE.SphereGeometry(.16, 6, 4).translate(0, 3.3, 0), '#f4d35e']]);
 const pinM = new THREE.InstancedMesh(pinG, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, ED.length));
 ED.forEach((q, i) => { M.position.set(q.x, H(q.x, q.z), q.z); M.rotation.set(0, i, 0); M.scale.set(1, 1, 1); M.updateMatrix(); pinM.setMatrixAt(i, M.matrix); pinM.setColorAt(i, C(CATC[q.c])); });
 pinM.castShadow = true; scene.add(pinM); window._edPins = pinM; }
function renderLayers(){
 const box = $('lchips'); if (!box || !SG) return;
 box.innerHTML = Object.keys(CATS).filter(c => SG.some(q => q.c === c)).map(c => `<button data-c="${c}" aria-pressed="${!!st.layers[c]}">${icon(c)}<span></span></button>`).join('');
 [...box.querySelectorAll('button')].forEach(b => { b.lastChild.textContent = `${CATS[b.dataset.c][LI()]} (${SG.filter(q => q.c === b.dataset.c).length})`; b.onclick = () => { st.layers[b.dataset.c] = st.layers[b.dataset.c] ? 0 : 1; b.setAttribute('aria-pressed', !!st.layers[b.dataset.c]); save(); }; });
}
renderLayers();
const VI = { alt: ['Altitude','Надморска височина','Nadmořská výška','Nadmorská výška','Höhe'], from: ['from Plovdiv centre (straight line)','от центъра на Пловдив (по права линия)','z centra Plovdivu (vzdušnou čarou)','z centra Plovdivu (vzdušnou čiarou)','vom Zentrum Plowdiws (Luftlinie)'], pistes: ['Pistes','Писти','Sjezdovky','Zjazdovky','Pisten'], lifts: ['lifts','лифта','vleků a lanovek','vlekov a lanoviek','Lifte'], trails: ['Paths & trails','Пътеки','Stezky','Chodníky','Wege'], tip: ['Tip','Съвет','Tip','Tip','Tipp'],
 dn: [['green','blue','red','black'],['зелени','сини','червени','черни'],['zelené','modré','červené','černé'],['zelené','modré','červené','čierne'],['grün','blau','rot','schwarz']] };
const TIPS = {
 wf: ['Waterfalls are fullest in spring after the snow melts; paths can be wet and slippery, so wear sturdy shoes.','Водопадите са най-пълноводни през пролетта след топенето на снега; пътеките може да са мокри и хлъзгави – обуй здрави обувки.','Vodopády mají nejvíc vody na jaře po tání sněhu; stezky bývají mokré a kluzké, vezmi si pevné boty.','Vodopády majú najviac vody na jar po topení snehu; chodníky bývajú mokré a šmykľavé, vezmi si pevnú obuv.','Wasserfälle führen im Frühling nach der Schneeschmelze am meisten Wasser; Wege können nass und rutschig sein – feste Schuhe anziehen.'],
 ru: ['Old walls can be loose – stay on the paths, do not climb on the ruins and take nothing but photos.','Старите зидове може да са нестабилни – върви по пътеките, не се качвай по руините и взимай само снимки.','Staré zdi mohou být uvolněné – drž se stezek, nelez po zříceninách a odnes si jen fotky.','Staré múry môžu byť uvoľnené – drž sa chodníkov, nelez po zrúcaninách a odnes si iba fotky.','Alte Mauern können locker sein – auf den Wegen bleiben, nicht auf Ruinen klettern und nur Fotos mitnehmen.'],
 ch: ['In Orthodox churches dress modestly and keep quiet; lighting a candle is a common custom.','В православните храмове се влиза с прилично облекло и се пази тишина; паленето на свещ е обичай.','Do pravoslavných kostelů se chodí ve slušném oblečení a potichu; zapálení svíčky je běžný zvyk.','Do pravoslávnych kostolov sa chodí v slušnom oblečení a potichu; zapálenie sviečky je bežný zvyk.','In orthodoxen Kirchen kleidet man sich dezent und ist leise; eine Kerze anzuzünden ist üblich.'],
 mu: ['Check opening hours before you go – many small museums close on Mondays or for a lunch break.','Провери работното време предварително – много малки музеи са затворени в понеделник или имат обедна почивка.','Před cestou si ověř otevírací dobu – mnoho malých muzeí má v pondělí zavřeno nebo polední pauzu.','Pred cestou si over otváracie hodiny – veľa malých múzeí má v pondelok zatvorené alebo obedňajšiu prestávku.','Vorher die Öffnungszeiten prüfen – viele kleine Museen sind montags oder über Mittag geschlossen.'],
 pk: ['Mountain weather changes fast: take water, a warm layer and a rain jacket, and start early.','Времето в планината се променя бързо: вземи вода, топла дреха и яке за дъжд и тръгни рано.','Počasí na horách se rychle mění: vezmi si vodu, teplou vrstvu a nepromokavou bundu a vyraz brzy.','Počasie na horách sa rýchlo mení: vezmi si vodu, teplú vrstvu a nepremokavú bundu a vyraz skoro.','Das Bergwetter ändert sich schnell: Wasser, eine warme Schicht und Regenjacke mitnehmen und früh starten.'],
 hu: ['Mountain huts (hizha) offer simple beds and hot food; in season it is wise to call ahead.','Хижите предлагат прости легла и топла храна; през сезона е добре да се обадиш предварително.','Horské chaty (chiža) nabízejí jednoduché nocleh a teplé jídlo; v sezóně je dobré zavolat předem.','Horské chaty (chiža) ponúkajú jednoduchý nocľah a teplé jedlo; v sezóne je dobré zavolať vopred.','Berghütten (Hischa) bieten einfache Betten und warmes Essen; in der Saison besser vorher anrufen.'],
 cv: ['Caves stay cool all year – bring a warm layer and a torch, and never go into unlit caves alone.','В пещерите е хладно целогодишно – вземи топла дреха и фенер и никога не влизай сам в неосветени пещери.','V jeskyních je chladno po celý rok – vezmi si teplou vrstvu a baterku a nikdy nechoď do neosvětlených jeskyní sám.','V jaskyniach je chladno po celý rok – vezmi si teplú vrstvu a baterku a nikdy nechoď do neosvetlených jaskýň sám.','In Höhlen ist es ganzjährig kühl – warme Schicht und Lampe mitnehmen und nie allein in unbeleuchtete Höhlen gehen.'],
 vp: ['The best light for views and photos is early in the morning or just before sunset.','Най-хубавата светлина за гледки и снимки е рано сутрин или малко преди залез.','Nejlepší světlo na výhledy a fotky je brzy ráno nebo těsně před západem slunce.','Najlepšie svetlo na výhľady a fotky je skoro ráno alebo tesne pred západom slnka.','Das beste Licht für Aussicht und Fotos gibt es früh morgens oder kurz vor Sonnenuntergang.'],
 sp: ['Roadside fountains (cheshma) are part of Bulgarian tradition; many were built in memory of someone.','Крайпътните чешми са част от българската традиция; много от тях са построени в памет на някого.','Studánky u cest (češma) patří k bulharské tradici; mnohé byly postaveny na něčí památku.','Studničky pri cestách (češma) patria k bulharskej tradícii; mnohé boli postavené na niečiu pamiatku.','Brunnen am Wegesrand (Tscheschma) gehören zur bulgarischen Tradition; viele wurden zum Gedenken an jemanden gebaut.'],
 ski: ['In winter check which lifts and pistes are open before you go; in summer the same lifts take hikers up to the trails.','През зимата провери кои лифтове и писти работят; през лятото същите лифтове качват туристите към пътеките.','V zimě si před cestou ověř, které lanovky a sjezdovky jsou v provozu; v létě tytéž lanovky vyvezou turisty ke stezkám.','V zime si pred cestou over, ktoré lanovky a zjazdovky sú v prevádzke; v lete tie isté lanovky vyvezú turistov k chodníkom.','Im Winter vorher prüfen, welche Lifte und Pisten offen sind; im Sommer bringen dieselben Lifte Wanderer zu den Wegen.'],
 vil: ['Say "Dobar den" (good day) in the village – and remember that in Bulgaria a nod can mean "no" and a head shake "yes".','Поздрави с „Добър ден“ – и помни, че в България кимането може да значи „не“, а поклащането на глава – „да“.','Pozdrav „Dobar den“ – a pamatuj, že v Bulharsku může kývnutí znamenat „ne“ a zavrtění hlavou „ano“.','Pozdrav „Dobar den“ – a pamätaj, že v Bulharsku môže prikývnutie znamenať „nie“ a pokrútenie hlavou „áno“.','Grüße mit „Dobar den“ – und denk daran: In Bulgarien kann Nicken „nein“ und Kopfschütteln „ja“ bedeuten.']
};
function visitorInfo(x, z, cat, isVil){
 const L = LI(), km = Math.hypot(x, z)/100, rows = [`<div>⛰ ${VI.alt[L]}: <b>${Math.round(H(x, z) > 0 ? H(x, z)/VEX*10 + 160 : H(x, z)*10 + 160)} m</b> · 📍 <b>${km < 10 ? km.toFixed(1) : Math.round(km)} km</b> ${VI.from[L]}</div>`];
 const rs = typeof RESORTS !== 'undefined' ? RESORTS.find(r => { const D = r.R.dem; return x >= D.x0 - 20 && x <= D.x0 + (D.nx-1)*D.dx + 20 && z >= D.z0 - 20 && z <= D.z0 + (D.nz-1)*D.dx + 20; }) : null;
 if (rs && rs.stats) { const S = rs.stats, dn = VI.dn[L]; rows.push(`<div>🎿 ${VI.pistes[L]}: <b>${S.km.toFixed(1)} km</b> (${[0, 1, 2, 3].filter(i => S.by[i] > .05).map(i => dn[i] + ' ' + S.by[i].toFixed(1)).join(', ')}) · <b>${S.lifts}</b> ${VI.lifts[L]} · ${S.lo}–${S.hi} m</div><div>🥾 ${VI.trails[L]}: <b>${S.trail.toFixed(0)} km</b></div>`); }
 const tip = TIPS[rs ? 'ski' : isVil ? 'vil' : cat]; if (tip) rows.push(`<div>💡 <b>${VI.tip[L]}:</b> ${tip[L]}</div>`);
 $('cinfo').innerHTML = rows.join('');
}
let FQ = [], FI = 0;
function showFact(f, x, z){ const d = $('dyk'), A = AREA[areaAt(x ?? controls.target.x, z ?? controls.target.z)];
 FQ = (f ? [f] : []).concat(A ? shuffle(A.f.slice()) : []); FI = 0; if (!FQ.length) { d.hidden = true; return; }
 $('dykt').textContent = DYK[LI()]; $('dykn').textContent = QL.more[LI()] + ' ›'; $('dykn').hidden = FQ.length < 2; $('dykx').textContent = FQ[0][LI()]; d.hidden = false; }
$('dykn').onclick = () => { FI = (FI + 1) % FQ.length; $('dykx').textContent = FQ[FI][LI()]; };
function selectSight(q, fly){
 cur = { sight: q }; $('card').style.display = 'block';
 $('cimg').hidden = true; $('ccred').hidden = true;
 $('cname').textContent = sgLabel(q);
 $('cbg').textContent = CATS[q.c][LI()] + (q.ele ? ` · ${q.ele} m` : '');
 $('cdesc').textContent = q.nameEn && q.nameEn !== q.name ? q.nameEn : ''; if (q.c === 'an') $('cinfo').innerHTML = ''; else visitorInfo(q.x, q.z, q.c, false);
 showFact(q.c === 'an' ? ANIM[q.sp].fact : CFACTS[q.c], q.x, q.z);
 markSight(q);
 if (fly) flyTo({ x: q.x, y: q.y, z: q.z, id: 0, sight: true });
}
let sgTick = 0;
function sightsStep(){
 if (++sgTick % 2) return;
 const W = innerWidth, Hh = innerHeight, cp = camera.position;
 for (const q of SG) {
  const on = st.layers[q.c] && !(q.c === 'an' && st.mode === 'students'); let vis = false;
  if (on) { const dx = q.x - cp.x, dz = q.z - cp.z, dy = q.y - cp.y, d2 = dx*dx + dy*dy + dz*dz;
   if (d2 < 420*420) { v.set(q.x, q.y, q.z).project(camera); vis = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
    if (vis) { const d = Math.sqrt(d2); const ef = st.era && q.c !== 'an' && sightEra(q) !== st.era; q.el.style.transform = `translate(${(v.x*.5+.5)*W - 11}px, ${(-v.y*.5+.5)*Hh - 11}px)`; q.el.style.zIndex = String(900 - Math.round(d/2)); const lab = q.el.children[1]; if (lab) lab.style.display = d < (q.name ? 340 : 240) ? '' : 'none'; q.el.style.opacity = ef ? .2 : d > 300 ? .75 : 1; } } }
  if (q.vis !== vis) { q.el.style.display = vis ? 'flex' : 'none'; q.vis = vis; }
 }
}
/* ---------- modes, quests, quiz, timeline ---------- */
const sightEra = (q) => q.c === 'ru' ? (/thracian|tumulus|megalith/.test(q.civ || '') ? 1 : q.civ === 'palace' ? 5 : 0) : (q.c === 'mo' || q.c === 'cc') ? 5 : 0;
function applyGrade(){ if (!GRADES.includes(st.grade)) st.grade = st.mode === 'kids' ? 'g1' : st.mode === 'students' ? 'g3' : 'all'; st.mode = { all: 'all', g1: 'kids', g2: 'students', g3: 'students' }[st.grade]; document.body.classList.remove('g-all', 'g-g1', 'g-g2', 'g-g3'); document.body.classList.add('g-' + st.grade); save(); applyMode(); }
function applyMode(){
 document.body.classList.remove('m-all','m-kids','m-students'); document.body.classList.add('m-' + st.mode);
 if (st.mode === 'kids' && st.era) { st.era = 0; save(); if (typeof applyEra === 'function' && $('era')) applyEra(); }
 renderQuests();
}
function questProg(){
 const vis = POI.filter(p => st.visited[p.id]), sv = Object.values(st.sv);
 const eras = new Set([...vis.map(p => ERA[p.id]).filter(Boolean), ...sv.map(s => s.e).filter(Boolean)]);
 return {
  wf: sv.filter(s => s.c === 'wf').length + vis.filter(p => p.id === 45 || p.id === 46).length,
  ru: sv.filter(s => s.c === 'ru').length + vis.filter(p => p.id >= 47 && p.id <= 50).length,
  vil: vis.filter(p => GROUPS[1].ids(p.id)).length,
  plv: vis.filter(p => GROUPS[0].ids(p.id)).length,
  mtn: (vis.some(p => H(p.x, p.z) > 64) || sv.some(s => s.h > 64)) ? 1 : 0,
  an: Object.keys(st.an).length,
  ch: sv.filter(s => s.c === 'ch').length,
  qz: st.qok,
  era: eras.size
 };
}
function renderQuests(){
 if (!$('qlist')) return;
 const pr = questProg(), list = QUESTS.filter(q => q[2].includes(st.mode));
 let done = 0;
 $('qlist').innerHTML = list.map(q => { const v = Math.min(q[4], pr[q[0]] || 0), ok = v >= q[4]; if (ok) done++; return `<li class="${ok ? 'done' : ''}">${icon(q[1])}<div><b></b><em></em><div class="pb"><i style="width:${v/q[4]*100}%"></i></div></div><span>${v}/${q[4]}</span></li>`; }).join('');
 [...$('qlist').children].forEach((li, i) => { const nm = list[i][3][LI()]; li.querySelector('b').textContent = nm[0]; li.querySelector('em').textContent = nm[1]; });
 $('qcnt').textContent = `${done}/${list.length}`;
 list.forEach(q => { if ((pr[q[0]] || 0) >= q[4] && !st.badges[q[0]]) { st.badges[q[0]] = Date.now(); save(); const t = $('toast'); t.textContent = `${lt('badge')}: ${q[3][LI()][0]}`; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); } });
}
function markSight(q){
 if (q.c === 'an') { st.an[q.sp + q.i] = 1; } else st.sv[q.x + ',' + q.z] = { c: q.c, e: sightEra(q), h: q.y };
 save(); renderQuests();
}
/* quiz */
/* ---------- area-specific quiz questions and extra "Did you know" facts; [en,bg,cs,sk,de] ---------- */
const AREA = {
 plov: { n: ['Plovdiv','Пловдив','Plovdiv','Plovdiv','Plowdiw'],
  q: [
   [['Which king gave Plovdiv the name Philippopolis?','Кой цар дава на Пловдив името Филипопол?','Který král dal Plovdivu jméno Filippopolis?','Ktorý kráľ dal Plovdivu meno Filippopolis?','Welcher König gab Plowdiw den Namen Philippopolis?'], [['Philip II of Macedon','Филип II Македонски','Filip II. Makedonský','Filip II. Macedónsky','Philipp II. von Makedonien'], ['Alexander the Great','Александър Велики','Alexandr Veliký','Alexander Veľký','Alexander der Große'], ['Julius Caesar','Юлий Цезар','Julius Caesar','Július Caesar','Julius Caesar']]],
   [['In which year was Plovdiv a European Capital of Culture?','През коя година Пловдив е Европейска столица на културата?','Ve kterém roce byl Plovdiv Evropským hlavním městem kultury?','V ktorom roku bol Plovdiv Európskym hlavným mestom kultúry?','In welchem Jahr war Plowdiw Kulturhauptstadt Europas?'], [['2019','2019','2019','2019','2019'], ['2007','2007','2007','2007','2007'], ['2015','2015','2015','2015','2015']]],
   [['What does the name of the Kapana quarter mean?','Какво означава името на квартал Капана?','Co znamená název čtvrti Kapana?','Čo znamená názov štvrte Kapana?','Was bedeutet der Name des Viertels Kapana?'], [['The trap','Капанът','Past','Pasca','Die Falle'], ['The bridge','Мостът','Most','Most','Die Brücke'], ['The bakery','Фурната','Pekárna','Pekáreň','Die Bäckerei']]],
   [['Plovdiv is known as the city of how many hills?','Пловдив е известен като града на колко тепета?','Plovdiv je známý jako město kolika kopců?','Plovdiv je známy ako mesto koľkých kopcov?','Plowdiw ist als Stadt von wie vielen Hügeln bekannt?'], [['Seven','Седем','Sedmi','Siedmich','Sieben'], ['Three','Три','Tří','Troch','Drei'], ['Twelve','Дванадесет','Dvanácti','Dvanástich','Zwölf']]],
   [['Which river flows through Plovdiv?','Коя река тече през Пловдив?','Která řeka protéká Plovdivem?','Ktorá rieka preteká Plovdivom?','Welcher Fluss fließt durch Plowdiw?'], [['Maritsa','Марица','Marica','Marica','Maritza'], ['Iskar','Искър','Iskar','Iskar','Iskar'], ['Danube','Дунав','Dunaj','Dunaj','Donau']]],
   [['Where was the Unification of Bulgaria proclaimed in 1885?','Къде е обявено Съединението на България през 1885 г.?','Kde bylo v roce 1885 vyhlášeno sjednocení Bulharska?','Kde bolo v roku 1885 vyhlásené zjednotenie Bulharska?','Wo wurde 1885 die Vereinigung Bulgariens ausgerufen?'], [['Plovdiv','Пловдив','Plovdiv','Plovdiv','Plowdiw'], ['Sofia','София','Sofie','Sofia','Sofia'], ['Varna','Варна','Varna','Varna','Warna']]],
   [['What did the Romans call Plovdiv?','Как римляните наричат Пловдив?','Jak Plovdiv nazývali Římané?','Ako Plovdiv nazývali Rimania?','Wie nannten die Römer Plowdiw?'], [['Trimontium','Тримонциум','Trimontium','Trimontium','Trimontium'], ['Serdica','Сердика','Serdica','Serdica','Serdica'], ['Odessos','Одесос','Odessos','Odessos','Odessos']]]
  ],
  f: [
   ['The Thracians called the city Pulpudeva, the Romans Trimontium – "three hills".','Траките наричат града Пулпудева, а римляните – Тримонциум, „трихълмие“.','Thrákové město nazývali Pulpudeva, Římané Trimontium – „tři kopce“.','Trákovia mesto nazývali Pulpudeva, Rimania Trimontium – „tri kopce“.','Die Thraker nannten die Stadt Pulpudeva, die Römer Trimontium – „drei Hügel“.'],
   ['The Unification of Bulgaria was proclaimed in Plovdiv on 6 September 1885.','Съединението на България е обявено в Пловдив на 6 септември 1885 г.','Sjednocení Bulharska bylo vyhlášeno v Plovdivu 6. září 1885.','Zjednotenie Bulharska bolo vyhlásené v Plovdive 6. septembra 1885.','Die Vereinigung Bulgariens wurde am 6. September 1885 in Plowdiw ausgerufen.'],
   ['The Ancient Theatre is still used today for concerts and opera performances.','Античният театър и днес се използва за концерти и оперни спектакли.','Antické divadlo se dodnes používá pro koncerty a operní představení.','Antické divadlo sa dodnes využíva na koncerty a operné predstavenia.','Das antike Theater wird bis heute für Konzerte und Opern genutzt.'],
   ['The Maritsa is often called the longest river that flows only within the Balkans.','Марица често е наричана най-дългата река, която тече само на Балканите.','Marica bývá označována za nejdelší řeku tekoucí jen na Balkáně.','Marica býva označovaná za najdlhšiu rieku tečúcu iba na Balkáne.','Die Maritza gilt oft als längster Fluss, der nur auf dem Balkan fließt.']
  ] },
 rod: { n: ['Rodopi municipality','Община Родопи','Obec Rodopi','Obec Rodopi','Gemeinde Rodopi'],
  q: [
   [['Which mountains rise south of Rodopi municipality?','Кои планини се издигат на юг от община Родопи?','Která pohoří se zvedají jižně od obce Rodopi?','Ktoré pohorie sa dvíha južne od obce Rodopi?','Welches Gebirge erhebt sich südlich der Gemeinde Rodopi?'], [['The Rhodopes','Родопите','Rodopy','Rodopy','Die Rhodopen'], ['The Balkan Mountains','Стара планина','Stará planina','Stará planina','Der Balkan'], ['Pirin','Пирин','Pirin','Pirin','Pirin']]],
   [['What was the village of Parvenets once called?','Как се е казвало по-рано село Първенец?','Jak se dříve jmenovala vesnice Parvenec?','Ako sa kedysi volala dedina Parvenec?','Wie hieß das Dorf Parwenez früher?'], [['Ferdinandovo','Фердинандово','Ferdinandovo','Ferdinandovo','Ferdinandowo'], ['Philippovo','Филипово','Filipovo','Filipovo','Filipowo'], ['Aleksandrovo','Александрово','Aleksandrovo','Aleksandrovo','Aleksandrowo']]],
   [['Which big city does Rodopi municipality surround?','Около кой голям град се простира община Родопи?','Kolem kterého velkého města se rozkládá obec Rodopi?','Okolo ktorého veľkého mesta sa rozprestiera obec Rodopi?','Um welche große Stadt liegt die Gemeinde Rodopi?'], [['Plovdiv','Пловдив','Plovdiv','Plovdiv','Plowdiw'], ['Smolyan','Смолян','Smoljan','Smoljan','Smoljan'], ['Burgas','Бургас','Burgas','Burgas','Burgas']]],
   [['Which bird builds big nests on poles in the villages?','Коя птица вие големи гнезда по стълбовете в селата?','Který pták staví velká hnízda na sloupech ve vesnicích?','Ktorý vták stavia veľké hniezda na stĺpoch v dedinách?','Welcher Vogel baut große Nester auf Masten in den Dörfern?'], [['White stork','Белият щъркел','Čáp bílý','Bocian biely','Weißstorch'], ['Swan','Лебед','Labuť','Labuť','Schwan'], ['Owl','Бухал','Výr','Výr','Uhu']]],
   [['What does the village name Orizari mean?','Какво означава името на село Оризари?','Co znamená název vesnice Orizari?','Čo znamená názov dediny Orizari?','Was bedeutet der Dorfname Orisari?'], [['Rice growers','Оризопроизводители','Pěstitelé rýže','Pestovatelia ryže','Reisbauern'], ['Fishermen','Рибари','Rybáři','Rybári','Fischer'], ['Blacksmiths','Ковачи','Kováři','Kováči','Schmiede']]],
   [['Which red wine grape is typical of the Plovdiv region?','Кой червен винен сорт е типичен за Пловдивския край?','Která červená odrůda je typická pro kraj Plovdivu?','Ktorá červená odroda je typická pre kraj Plovdivu?','Welche rote Rebsorte ist typisch für die Region Plowdiw?'], [['Mavrud','Мавруд','Mavrud','Mavrud','Mawrud'], ['Riesling','Ризлинг','Ryzlink','Rizling','Riesling'], ['Merlot','Мерло','Merlot','Merlot','Merlot']]]
  ],
  f: [
   ['Rodopi municipality is made up only of villages – its administration sits in Plovdiv.','Община Родопи се състои само от села, а администрацията ѝ е в Пловдив.','Obec Rodopi tvoří jen vesnice – její úřad sídlí v Plovdivu.','Obec Rodopi tvoria iba dediny – jej úrad sídli v Plovdive.','Die Gemeinde Rodopi besteht nur aus Dörfern – ihre Verwaltung sitzt in Plowdiw.'],
   ['The Upper Thracian Plain around Plovdiv is one of Bulgaria\'s most fertile areas – famous for vegetables, fruit and vineyards.','Горнотракийската низина около Пловдив е сред най-плодородните в България – прочута със зеленчуци, плодове и лозя.','Hornothrácká nížina kolem Plovdivu patří k nejúrodnějším v Bulharsku – proslulá zeleninou, ovocem a vinicemi.','Hornotrácka nížina okolo Plovdivu patrí k najúrodnejším v Bulharsku – známa zeleninou, ovocím a viničami.','Die Oberthrakische Tiefebene um Plowdiw gehört zu den fruchtbarsten Gegenden Bulgariens – bekannt für Gemüse, Obst und Wein.'],
   ['Mavrud is an old red grape variety typical of the Plovdiv and Asenovgrad area.','Мавруд е стар червен сорт грозде, типичен за Пловдивско и Асеновградско.','Mavrud je stará červená odrůda typická pro okolí Plovdivu a Asenovgradu.','Mavrud je stará červená odroda typická pre okolie Plovdivu a Asenovgradu.','Mawrud ist eine alte rote Rebsorte, typisch für die Gegend um Plowdiw und Assenowgrad.'],
   ['Storks arrive in the villages in spring and fly back to Africa at the end of summer.','Щъркелите пристигат в селата през пролетта и отлитат обратно към Африка в края на лятото.','Čápi přilétají do vesnic na jaře a na konci léta odlétají zpět do Afriky.','Bociany priletia do dedín na jar a na konci leta odlietajú späť do Afriky.','Störche kommen im Frühling in die Dörfer und fliegen Ende des Sommers zurück nach Afrika.']
  ] },
 nat: { n: ['the Rhodopes','Родопите','Rodopy','Rodopy','die Rhodopen'],
  q: [
   [['Which legendary singer is said to come from the Rhodopes?','Кой легендарен певец според преданията е от Родопите?','Který legendární pěvec prý pocházel z Rodop?','Ktorý legendárny spevák vraj pochádzal z Rodopov?','Welcher sagenhafte Sänger soll aus den Rhodopen stammen?'], [['Orpheus','Орфей','Orfeus','Orfeus','Orpheus'], ['Homer','Омир','Homér','Homér','Homer'], ['Achilles','Ахил','Achilles','Achilles','Achilles']]],
   [['Which large wild animal lives in Rhodope forests?','Кое голямо диво животно живее в родопските гори?','Které velké divoké zvíře žije v rodopských lesích?','Ktoré veľké divé zviera žije v rodopských lesoch?','Welches große Wildtier lebt in den Wäldern der Rhodopen?'], [['Brown bear','Кафява мечка','Medvěd hnědý','Medveď hnedý','Braunbär'], ['Lion','Лъв','Lev','Lev','Löwe'], ['Moose','Лос','Los','Los','Elch']]],
   [['Why are there so many caves in the Rhodopes?','Защо в Родопите има толкова много пещери?','Proč je v Rodopech tolik jeskyní?','Prečo je v Rodopoch toľko jaskýň?','Warum gibt es in den Rhodopen so viele Höhlen?'], [['Marble and limestone','Мрамор и варовик','Mramor a vápenec','Mramor a vápenec','Marmor und Kalkstein'], ['Volcanoes','Вулкани','Sopky','Sopky','Vulkane'], ['Glaciers','Ледници','Ledovce','Ľadovce','Gletscher']]],
   [['Into which other country do the Rhodopes continue?','В коя друга държава продължават Родопите?','Do které další země Rodopy pokračují?','Do ktorej ďalšej krajiny Rodopy pokračujú?','In welches andere Land reichen die Rhodopen?'], [['Greece','Гърция','Řecko','Grécko','Griechenland'], ['Romania','Румъния','Rumunsko','Rumunsko','Rumänien'], ['Serbia','Сърбия','Srbsko','Srbsko','Serbien']]],
   [['What is special about the Sitovo inscription?','Какво е особеното на Ситовския надпис?','Čím je zvláštní sitovský nápis?','Čím je zvláštny sitovský nápis?','Was ist besonders an der Inschrift von Sitowo?'], [['Nobody has deciphered it','Никой не го е разчел','Nikdo ho nerozluštil','Nikto ho nerozlúštil','Niemand hat sie entziffert'], ['It is made of gold','Направен е от злато','Je ze zlata','Je zo zlata','Sie ist aus Gold'], ['It is under water','Под водата е','Je pod vodou','Je pod vodou','Sie liegt unter Wasser']]]
  ],
  f: [
   ['A Rhodope folk song, "Izlel e Delyo Haydutin", flies through space on the Voyager Golden Record.','Родопската песен „Излел е Дельо хайдутин“ лети в Космоса на Златната плоча на „Вояджър“.','Rodopská píseň „Izlel e Deljo hajdutin“ letí vesmírem na Zlaté desce sond Voyager.','Rodopská pieseň „Izlel e Deľo hajdutin“ letí vesmírom na Zlatej platni sond Voyager.','Das Rhodopen-Lied „Isljal e Deljo Hajdutin“ fliegt auf der Golden Record der Voyager-Sonden durchs All.'],
   ['The deep-sounding Rhodope bagpipe is called kaba gaida.','Плътно звучащата родопска гайда се нарича каба гайда.','Hluboce znějící rodopské dudy se jmenují kaba gajda.','Hlboko znejúce rodopské gajdy sa volajú kaba gajda.','Der tief klingende Rhodopen-Dudelsack heißt Kaba Gaida.'],
   ['The Rhodopes continue across the border into Greece.','Родопите продължават отвъд границата в Гърция.','Rodopy pokračují přes hranici do Řecka.','Rodopy pokračujú cez hranicu do Grécka.','Die Rhodopen setzen sich jenseits der Grenze in Griechenland fort.'],
   ['Legends say Orpheus\'s music was so beautiful that animals, trees and even stones followed him.','Легендите разказват, че музиката на Орфей била толкова красива, че животни, дървета и дори камъни го следвали.','Pověsti vyprávějí, že Orfeova hudba byla tak krásná, že ho následovala zvířata, stromy i kameny.','Povesti hovoria, že Orfeova hudba bola taká krásna, že ho nasledovali zvieratá, stromy aj kamene.','Sagen erzählen, Orpheus\' Musik sei so schön gewesen, dass ihm Tiere, Bäume und sogar Steine folgten.']
  ] },
 chir: { n: ['Chirpan','Чирпан','Čirpan','Čirpan','Tschirpan'],
  q: [
   [['Which famous poet was born in Chirpan?','Кой известен поет е роден в Чирпан?','Který slavný básník se narodil v Čirpanu?','Ktorý slávny básnik sa narodil v Čirpane?','Welcher berühmte Dichter wurde in Tschirpan geboren?'], [['Peyo Yavorov','Пейо Яворов','Pejo Javorov','Pejo Javorov','Pejo Jaworow'], ['Hristo Botev','Христо Ботев','Christo Botev','Christo Botev','Christo Botew'], ['Ivan Vazov','Иван Вазов','Ivan Vazov','Ivan Vazov','Iwan Wasow']]],
   [['What was Peyo Yavorov\'s real surname?','Какво е истинското фамилно име на Пейо Яворов?','Jaké bylo skutečné příjmení Pejo Javorova?','Aké bolo skutočné priezvisko Pejo Javorova?','Wie lautete Pejo Jaworows echter Nachname?'], [['Kracholov','Крачолов','Kračolov','Kračolov','Kratscholow'], ['Popov','Попов','Popov','Popov','Popow'], ['Ivanov','Иванов','Ivanov','Ivanov','Iwanow']]],
   [['In which province is Chirpan?','В коя област е Чирпан?','Ve které oblasti leží Čirpan?','V ktorej oblasti leží Čirpan?','In welcher Provinz liegt Tschirpan?'], [['Stara Zagora','Стара Загора','Stara Zagora','Stara Zagora','Stara Sagora'], ['Plovdiv','Пловдив','Plovdiv','Plovdiv','Plowdiw'], ['Haskovo','Хасково','Chaskovo','Chaskovo','Chaskowo']]],
   [['Which motorway passes south of Chirpan?','Коя магистрала минава южно от Чирпан?','Která dálnice vede jižně od Čirpanu?','Ktorá diaľnica vedie južne od Čirpanu?','Welche Autobahn führt südlich an Tschirpan vorbei?'], [['Trakia','Тракия','Trakija','Trakija','Trakija'], ['Hemus','Хемус','Hemus','Hemus','Hemus'], ['Struma','Струма','Struma','Struma','Struma']]],
   [['Which river flows through Chirpan?','Коя река тече през Чирпан?','Která řeka protéká Čirpanem?','Ktorá rieka preteká Čirpanom?','Welcher Fluss fließt durch Tschirpan?'], [['Tekirska reka','Текирска река','Tekirska reka','Tekirska reka','Tekirska reka'], ['Tundzha','Тунджа','Tundža','Tundža','Tundscha'], ['Iskar','Искър','Iskar','Iskar','Iskar']]]
  ],
  f: [
   ['Peyo Yavorov, born in Chirpan in 1878, is one of the most important Bulgarian poets of the early 20th century.','Пейо Яворов, роден в Чирпан през 1878 г., е сред най-значимите български поети от началото на XX век.','Pejo Javorov, narozený v Čirpanu v roce 1878, patří k nejvýznamnějším bulharským básníkům počátku 20. století.','Pejo Javorov, narodený v Čirpane v roku 1878, patrí k najvýznamnejším bulharským básnikom začiatku 20. storočia.','Pejo Jaworow, 1878 in Tschirpan geboren, gehört zu den bedeutendsten bulgarischen Dichtern des frühen 20. Jahrhunderts.'],
   ['The Trakia motorway, linking Sofia with Burgas on the Black Sea, runs just south of Chirpan.','Магистрала „Тракия“, която свързва София с Бургас, минава точно на юг от Чирпан.','Dálnice Trakija, spojující Sofii s Burgasem u Černého moře, vede těsně jižně od Čirpanu.','Diaľnica Trakija, spájajúca Sofiu s Burgasom pri Čiernom mori, vedie tesne južne od Čirpanu.','Die Autobahn Trakija von Sofia nach Burgas am Schwarzen Meer verläuft knapp südlich von Tschirpan.'],
   ['The Tekirska river flows through the middle of the town.','Текирска река тече през средата на града.','Tekirska reka protéká středem města.','Tekirska reka preteká stredom mesta.','Die Tekirska reka fließt mitten durch die Stadt.']
  ] },
 sz: { n: ['Stara Zagora province','Област Стара Загора','Oblast Stara Zagora','Oblasť Stara Zagora','Provinz Stara Sagora'],
  q: [
   [['What was Stara Zagora called in Roman times?','Как се е казвала Стара Загора по римско време?','Jak se Stará Zagora jmenovala v římských dobách?','Ako sa Stara Zagora volala v rímskych časoch?','Wie hieß Stara Sagora zur Römerzeit?'], [['Augusta Traiana','Августа Траяна','Augusta Traiana','Augusta Traiana','Augusta Traiana'], ['Philippopolis','Филипопол','Filippopolis','Filippopolis','Philippopolis'], ['Serdica','Сердика','Serdica','Serdica','Serdica']]],
   [['Which flower is Kazanlak famous for?','С кое цвете е прочут Казанлък?','Kterou květinou je proslulý Kazanlak?','Ktorou kvetinou je preslávený Kazanlak?','Für welche Blume ist Kasanlak berühmt?'], [['The rose','Розата','Růží','Ružou','Die Rose'], ['The tulip','Лалето','Tulipánem','Tulipánom','Die Tulpe'], ['The sunflower','Слънчогледът','Slunečnicí','Slnečnicou','Die Sonnenblume']]],
   [['Which UNESCO site is in Kazanlak?','Кой обект на ЮНЕСКО е в Казанлък?','Která památka UNESCO je v Kazanlaku?','Ktorá pamiatka UNESCO je v Kazanlaku?','Welche UNESCO-Stätte liegt in Kasanlak?'], [['The Thracian Tomb','Тракийската гробница','Thrácká hrobka','Trácka hrobka','Das Thrakergrab'], ['Rila Monastery','Рилският манастир','Rilský klášter','Rilský kláštor','Das Rila-Kloster'], ['Boyana Church','Боянската църква','Bojanský kostel','Bojanský kostol','Die Kirche von Bojana']]],
   [['Which Thracian city lies under the Koprinka reservoir?','Кой тракийски град лежи под язовир Копринка?','Které thrácké město leží pod přehradou Koprinka?','Ktoré trácke mesto leží pod priehradou Koprinka?','Welche Thrakerstadt liegt unter dem Stausee Koprinka?'], [['Seuthopolis','Севтополис','Seuthopolis','Seuthopolis','Seuthopolis'], ['Pulpudeva','Пулпудева','Pulpudeva','Pulpudeva','Pulpudeva'], ['Odessos','Одесос','Odessos','Odessos','Odessos']]],
   [['Which poet was born in Radnevo?','Кой поет е роден в Раднево?','Který básník se narodil v Radnevu?','Ktorý básnik sa narodil v Radneve?','Welcher Dichter wurde in Radnewo geboren?'], [['Geo Milev','Гео Милев','Geo Milev','Geo Milev','Geo Milew'], ['Peyo Yavorov','Пейо Яворов','Pejo Javorov','Pejo Javorov','Pejo Jaworow'], ['Hristo Botev','Христо Ботев','Christo Botev','Christo Botev','Christo Botew']]],
   [['Between which mountains lies the Rose Valley?','Между кои планини е Розовата долина?','Mezi kterými horami leží Růžové údolí?','Medzi ktorými pohoriami leží Ružové údolie?','Zwischen welchen Gebirgen liegt das Rosental?'], [['Balkan Mts and Sredna Gora','Стара планина и Средна гора','Stará planina a Sredna Gora','Stará planina a Sredna Gora','Balkan und Sredna Gora'], ['Rila and Pirin','Рила и Пирин','Rila a Pirin','Rila a Pirin','Rila und Pirin'], ['Rhodopes and Strandzha','Родопи и Странджа','Rodopy a Strandža','Rodopy a Strandža','Rhodopen und Strandscha']]]
  ],
  f: [
   ['Stara Zagora was burned in 1877 during the Russo-Turkish War and rebuilt with a regular grid of straight streets.','Стара Загора е опожарена през 1877 г. по време на Руско-турската война и е построена наново с правилна мрежа от прави улици.','Stará Zagora vyhořela v roce 1877 během rusko-turecké války a byla postavena znovu s pravidelnou sítí rovných ulic.','Stara Zagora vyhorela v roku 1877 počas rusko-tureckej vojny a bola postavená nanovo s pravidelnou sieťou rovných ulíc.','Stara Sagora brannte 1877 im Russisch-Türkischen Krieg nieder und wurde mit einem regelmäßigen Raster gerader Straßen neu gebaut.'],
   ['The Rose Festival in Kazanlak is held every year at the beginning of June, when the roses are picked.','Празникът на розата в Казанлък се провежда всяка година в началото на юни, когато се берат розите.','Slavnosti růží v Kazanlaku se konají každý rok začátkem června, kdy se sbírají růže.','Slávnosti ruží v Kazanlaku sa konajú každý rok začiatkom júna, keď sa zbierajú ruže.','Das Rosenfest in Kasanlak findet jedes Jahr Anfang Juni statt, wenn die Rosen gepflückt werden.'],
   ['Several tonnes of rose petals are needed to make a single kilogram of rose oil.','За един килограм розово масло са нужни няколко тона розов цвят.','Na jediný kilogram růžového oleje je potřeba několik tun růžových okvětních lístků.','Na jediný kilogram ružového oleja treba niekoľko ton ružových lupienkov.','Für ein einziges Kilogramm Rosenöl braucht man mehrere Tonnen Rosenblüten.'],
   ['The area around Kazanlak is called the Valley of the Thracian Kings because of its many Thracian tombs.','Районът около Казанлък се нарича Долината на тракийските царе заради многото тракийски гробници.','Okolí Kazanlaku se kvůli mnoha thráckým hrobkám nazývá Údolí thráckých králů.','Okolie Kazanlaku sa pre množstvo tráckych hrobiek nazýva Údolie tráckych kráľov.','Die Gegend um Kasanlak heißt wegen ihrer vielen Thrakergräber Tal der Thrakerkönige.']
  ] },
 bg: { n: ['Bulgaria','България','Bulharsko','Bulharsko','Bulgarien'],
  q: [
   [['What is the capital of Bulgaria?','Коя е столицата на България?','Jaké je hlavní město Bulharska?','Aké je hlavné mesto Bulharska?','Was ist die Hauptstadt Bulgariens?'], [['Sofia','София','Sofie','Sofia','Sofia'], ['Plovdiv','Пловдив','Plovdiv','Plovdiv','Plowdiw'], ['Varna','Варна','Varna','Varna','Warna']]],
   [['Which river forms most of Bulgaria\'s northern border?','Коя река очертава по-голямата част от северната граница на България?','Která řeka tvoří většinu severní hranice Bulharska?','Ktorá rieka tvorí väčšinu severnej hranice Bulharska?','Welcher Fluss bildet den größten Teil der Nordgrenze Bulgariens?'], [['The Danube','Дунав','Dunaj','Dunaj','Die Donau'], ['The Maritsa','Марица','Marica','Marica','Die Maritza'], ['The Iskar','Искър','Iskar','Iskar','Der Iskar']]],
   [['Which sea lies east of Bulgaria?','Кое море е на изток от България?','Které moře leží na východ od Bulharska?','Ktoré more leží na východ od Bulharska?','Welches Meer liegt östlich von Bulgarien?'], [['The Black Sea','Черно море','Černé moře','Čierne more','Das Schwarze Meer'], ['The Aegean Sea','Егейско море','Egejské moře','Egejské more','Die Ägäis'], ['The Adriatic Sea','Адриатическо море','Jaderské moře','Jadranské more','Die Adria']]],
   [['Which city was the capital of the Second Bulgarian Empire?','Кой град е столица на Втората българска държава?','Které město bylo hlavním městem druhé bulharské říše?','Ktoré mesto bolo hlavným mestom druhej bulharskej ríše?','Welche Stadt war Hauptstadt des Zweiten Bulgarischen Reiches?'], [['Veliko Tarnovo','Велико Търново','Veliko Tarnovo','Veliko Tarnovo','Weliko Tarnowo'], ['Ruse','Русе','Ruse','Ruse','Russe'], ['Burgas','Бургас','Burgas','Burgas','Burgas']]],
   [['Which alphabet is used in Bulgaria?','Коя азбука се използва в България?','Jaké písmo se používá v Bulharsku?','Aké písmo sa používa v Bulharsku?','Welches Alphabet wird in Bulgarien verwendet?'], [['Cyrillic','Кирилица','Cyrilice','Cyrilika','Kyrillisch'], ['Latin','Латиница','Latinka','Latinka','Lateinisch'], ['Greek','Гръцка','Řecké','Grécke','Griechisch']]]
  ],
  f: [
   ['The Balkan Mountains (Stara planina) run across the whole of Bulgaria from west to east and gave the Balkan Peninsula its name.','Стара планина пресича цяла България от запад на изток и дава името на Балканския полуостров.','Stará planina se táhne přes celé Bulharsko od západu k východu a dala jméno Balkánskému poloostrovu.','Stará planina sa tiahne cez celé Bulharsko od západu na východ a dala meno Balkánskemu polostrovu.','Das Balkangebirge (Stara Planina) durchzieht ganz Bulgarien von West nach Ost und gab der Balkanhalbinsel ihren Namen.'],
   ['The EuroVelo 6 cycle route follows the Danube along Bulgaria\'s northern border, and EuroVelo 13 follows the former Iron Curtain in the south.','Веломаршрутът ЕвроВело 6 следва Дунав по северната граница на България, а ЕвроВело 13 – бившата Желязна завеса на юг.','Cyklotrasa EuroVelo 6 sleduje Dunaj podél severní hranice Bulharska a EuroVelo 13 bývalou železnou oponu na jihu.','Cyklotrasa EuroVelo 6 sleduje Dunaj pozdĺž severnej hranice Bulharska a EuroVelo 13 bývalú železnú oponu na juhu.','Der EuroVelo 6 folgt der Donau an Bulgariens Nordgrenze, der EuroVelo 13 dem früheren Eisernen Vorhang im Süden.'],
   ['Bulgaria was founded in 681 and is one of the oldest states in Europe that still carries its original name.','България е основана през 681 г. и е сред най-старите държави в Европа, запазили първоначалното си име.','Bulharsko bylo založeno roku 681 a patří k nejstarším státům Evropy, které si uchovaly původní jméno.','Bulharsko bolo založené v roku 681 a patrí k najstarším štátom Európy, ktoré si zachovali pôvodné meno.','Bulgarien wurde 681 gegründet und gehört zu den ältesten Staaten Europas, die ihren ursprünglichen Namen tragen.']
  ] },
 pp: { n: ['Plovdiv province','Област Пловдив','Plovdivská oblast','Plovdivská oblasť','Provinz Plowdiw'],
  q: [
   [['Which national hero was born in Karlovo?','Кой национален герой е роден в Карлово?','Který národní hrdina se narodil v Karlovu?','Ktorý národný hrdina sa narodil v Karlove?','Welcher Nationalheld wurde in Karlowo geboren?'], [['Vasil Levski','Васил Левски','Vasil Levski','Vasil Levski','Wassil Lewski'], ['Hristo Botev','Христо Ботев','Christo Botev','Christo Botev','Christo Botew'], ['Georgi Rakovski','Георги Раковски','Georgi Rakovski','Georgi Rakovski','Georgi Rakowski']]],
   [['Which writer was born in Sopot?','Кой писател е роден в Сопот?','Který spisovatel se narodil v Sopotu?','Ktorý spisovateľ sa narodil v Sopote?','Welcher Schriftsteller wurde in Sopot geboren?'], [['Ivan Vazov','Иван Вазов','Ivan Vazov','Ivan Vazov','Iwan Wasow'], ['Peyo Yavorov','Пейо Яворов','Pejo Javorov','Pejo Javorov','Pejo Jaworow'], ['Geo Milev','Гео Милев','Geo Milev','Geo Milev','Geo Milew']]],
   [['Which peak above Kalofer is the highest in the Balkan Mountains?','Кой връх над Калофер е най-високият в Стара планина?','Který vrchol nad Kaloferem je nejvyšší ve Staré planině?','Ktorý vrch nad Kaloferom je najvyšší v Starej planine?','Welcher Gipfel über Kalofer ist der höchste des Balkangebirges?'], [['Botev','Ботев','Botev','Botev','Botew'], ['Musala','Мусала','Musala','Musala','Musala'], ['Snezhanka','Снежанка','Sněžanka','Snežanka','Sneschanka']]],
   [['What did the Romans call Hisarya?','Как римляните наричат Хисаря?','Jak Římané nazývali Chisarju?','Ako Rimania nazývali Chisarju?','Wie nannten die Römer Chissarja?'], [['Diocletianopolis','Диоклецианопол','Diocletianopolis','Diocletianopolis','Diocletianopolis'], ['Trimontium','Тримонциум','Trimontium','Trimontium','Trimontium'], ['Augusta Traiana','Августа Траяна','Augusta Traiana','Augusta Traiana','Augusta Traiana']]],
   [['What was Asenovgrad called until 1934?','Как се е казвал Асеновград до 1934 г.?','Jak se do roku 1934 jmenoval Asenovgrad?','Ako sa do roku 1934 volal Asenovgrad?','Wie hieß Assenowgrad bis 1934?'], [['Stanimaka','Станимака','Stanimaka','Stanimaka','Stanimaka'], ['Filibe','Филибе','Filibe','Filibe','Filibe'], ['Chamkoria','Чамкория','Čamkorija','Čamkorija','Tschamkorija']]]
  ],
  f: [
   ['The Rose Valley stretches along the southern foot of the Balkan Mountains, from Karlovo to Kazanlak.','Розовата долина се простира в южното подножие на Стара планина – от Карлово до Казанлък.','Růžové údolí se táhne podél jižního úpatí Staré planiny od Karlova po Kazanlak.','Ružové údolie sa tiahne pozdĺž južného úpätia Starej planiny od Karlova po Kazanlak.','Das Rosental zieht sich am Südfuß des Balkangebirges von Karlowo bis Kasanlak.'],
   ['Three great Bulgarians were born in three neighbouring towns: Levski in Karlovo, Vazov in Sopot and Botev in Kalofer.','Трима велики българи са родени в три съседни града: Левски в Карлово, Вазов в Сопот и Ботев в Калофер.','Tři velcí Bulhaři se narodili ve třech sousedních městech: Levski v Karlovu, Vazov v Sopotu a Botev v Kaloferu.','Traja veľkí Bulhari sa narodili v troch susedných mestách: Levski v Karlove, Vazov v Sopote a Botev v Kalofere.','Drei große Bulgaren wurden in drei Nachbarstädten geboren: Lewski in Karlowo, Wasow in Sopot und Botew in Kalofer.'],
   ['Sredna Gora is a low mountain range between the Rose Valley and the Thracian plain.','Средна гора е ниска планина между Розовата долина и Тракийската низина.','Sredna Gora je nízké pohoří mezi Růžovým údolím a Thráckou nížinou.','Sredna Gora je nízke pohorie medzi Ružovým údolím a Tráckou nížinou.','Die Sredna Gora ist ein niedriges Gebirge zwischen Rosental und Thrakischer Ebene.']
  ] },
 ski: { n: ['Rila & Pirin','Рила и Пирин','Rila a Pirin','Rila a Pirin','Rila & Pirin'],
  q: [
   [['Which is the highest peak of the Balkans?','Кой е най-високият връх на Балканите?','Která je nejvyšší hora Balkánu?','Ktorý je najvyšší vrch Balkánu?','Welcher ist der höchste Gipfel des Balkans?'], [['Musala (2,925 m)','Мусала (2925 м)','Musala (2 925 m)','Musala (2 925 m)','Musala (2.925 m)'], ['Vihren (2,914 m)','Вихрен (2914 м)','Vichren (2 914 m)','Vichren (2 914 m)','Wichren (2.914 m)'], ['Botev (2,376 m)','Ботев (2376 м)','Botev (2 376 m)','Botev (2 376 m)','Botew (2.376 m)']]],
   [['In which mountains is Bansko?','В коя планина е Банско?','Ve kterém pohoří leží Bansko?','V ktorom pohorí leží Bansko?','In welchem Gebirge liegt Bansko?'], [['Pirin','Пирин','Pirin','Pirin','Pirin'], ['Rila','Рила','Rila','Rila','Rila'], ['The Rhodopes','Родопите','Rodopy','Rodopy','Rhodopen']]],
   [['What was Borovets first called?','Как се е казвал отначало Боровец?','Jak se Borovec původně jmenoval?','Ako sa Borovec pôvodne volal?','Wie hieß Borowez zuerst?'], [['Chamkoria','Чамкория','Čamkorija','Čamkorija','Tschamkorija'], ['Filibe','Филибе','Filibe','Filibe','Filibe'], ['Trimontium','Тримонциум','Trimontium','Trimontium','Trimontium']]],
   [['Which is the highest peak of Pirin?','Кой е най-високият връх на Пирин?','Která je nejvyšší hora Pirinu?','Ktorý je najvyšší vrch Pirinu?','Welcher ist der höchste Gipfel des Pirin?'], [['Vihren','Вихрен','Vichren','Vichren','Wichren'], ['Musala','Мусала','Musala','Musala','Musala'], ['Snezhanka','Снежанка','Sněžanka','Snežanka','Sneschanka']]]
  ],
  f: [
   ['Musala in Rila (2,925 m) is the highest peak between the Alps and the Caucasus.','Мусала в Рила (2925 м) е най-високият връх между Алпите и Кавказ.','Musala v Rile (2 925 m) je nejvyšší hora mezi Alpami a Kavkazem.','Musala v Rile (2 925 m) je najvyšší vrch medzi Alpami a Kaukazom.','Der Musala im Rila (2.925 m) ist der höchste Gipfel zwischen Alpen und Kaukasus.'],
   ['Vihren (2,914 m) above Bansko is the highest peak of Pirin and the second highest in Bulgaria.','Вихрен (2914 м) над Банско е най-високият връх на Пирин и вторият по височина в България.','Vichren (2 914 m) nad Banskem je nejvyšší hora Pirinu a druhá nejvyšší v Bulharsku.','Vichren (2 914 m) nad Banskom je najvyšší vrch Pirinu a druhý najvyšší v Bulharsku.','Der Wichren (2.914 m) über Bansko ist der höchste Gipfel des Pirin und der zweithöchste Bulgariens.'],
   ['Piste colours tell the difficulty: green and blue are easy, red is intermediate, black is difficult.','Цветовете на пистите показват трудността: зелено и синьо са лесни, червено – средно трудни, черно – трудни.','Barvy sjezdovek značí obtížnost: zelená a modrá jsou lehké, červená střední, černá těžká.','Farby zjazdoviek označujú obtiažnosť: zelená a modrá sú ľahké, červená stredná, čierna ťažká.','Pistenfarben zeigen die Schwierigkeit: Grün und Blau sind leicht, Rot mittel, Schwarz schwer.']
  ] },
 pam: { n: ['Pamporovo','Пампорово','Pamporovo','Pamporovo','Pamporovo'],
  q: [
   [['Which colour marks the most difficult pistes?','С какъв цвят се отбелязват най-трудните писти?','Jakou barvou se značí nejtěžší sjezdovky?','Akou farbou sa značia najťažšie zjazdovky?','Welche Farbe kennzeichnet die schwierigsten Pisten?'], [['Black','Черен','Černou','Čiernou','Schwarz'], ['Blue','Син','Modrou','Modrou','Blau'], ['Green','Зелен','Zelenou','Zelenou','Grün']]],
   [['What is the highest peak of Pamporovo?','Кой е най-високият връх на Пампорово?','Který je nejvyšší vrchol Pamporova?','Ktorý je najvyšší vrchol Pamporova?','Welcher ist der höchste Gipfel von Pamporovo?'], [['Snezhanka','Снежанка','Sněžanka','Snežanka','Sneschanka'], ['Musala','Мусала','Musala','Musala','Mussala'], ['Vihren','Вихрен','Vichren','Vichren','Wichren']]],
   [['How high is Snezhanka peak?','Колко висок е връх Снежанка?','Jak vysoký je vrchol Sněžanka?','Aký vysoký je vrchol Snežanka?','Wie hoch ist der Gipfel Sneschanka?'], [['1,926 m','1926 м','1 926 m','1 926 m','1.926 m'], ['2,925 m','2925 м','2 925 m','2 925 m','2.925 m'], ['1,226 m','1226 м','1 226 m','1 226 m','1.226 m']]],
   [['What do snow groomers do?','Какво правят ратраците?','Co dělají rolby?','Čo robia ratraky?','Was machen Pistenraupen?'], [['Prepare the pistes','Подготвят пистите','Upravují sjezdovky','Upravujú zjazdovky','Sie präparieren die Pisten'], ['Clear the roads','Чистят пътищата','Odklízejí silnice','Odpratávajú cesty','Sie räumen die Straßen'], ['Carry skiers uphill','Качват скиорите нагоре','Vozí lyžaře nahoru','Vozia lyžiarov hore','Sie bringen Skifahrer bergauf']]],
   [['Which town is closest to Pamporovo?','Кой град е най-близо до Пампорово?','Které město je nejblíž Pamporovu?','Ktoré mesto je najbližšie k Pamporovu?','Welche Stadt liegt Pamporovo am nächsten?'], [['Smolyan','Смолян','Smoljan','Smoljan','Smoljan'], ['Sofia','София','Sofie','Sofia','Sofia'], ['Varna','Варна','Varna','Varna','Warna']]],
   [['What does the name Snezhanka mean?','Какво означава името Снежанка в приказките?','Co znamená jméno Sněžanka?','Čo znamená meno Snežanka?','Was bedeutet der Name Sneschanka?'], [['Snow White','Снежанка от приказката на братя Грим','Sněhurka','Snehulienka','Schneewittchen'], ['Snowflake','Снежинка','Sněhová vločka','Snehová vločka','Schneeflocke'], ['Snowman','Снежен човек','Sněhulák','Snehuliak','Schneemann']]]
  ],
  f: [
   ['The Smolyan Lakes, a group of small mountain lakes, lie just south of Pamporovo\'s pistes.','Смолянските езера – група малки планински езера – са точно на юг от пистите на Пампорово.','Smoljanská jezera, skupina malých horských jezer, leží hned jižně od sjezdovek Pamporova.','Smoljanské jazerá, skupina malých horských jazier, ležia hneď južne od zjazdoviek Pamporova.','Die Smoljan-Seen, eine Gruppe kleiner Bergseen, liegen gleich südlich der Pisten von Pamporovo.'],
   ['"The Wall" (Стената) is the name of one of Pamporovo\'s steep black runs.','„Стената“ е името на една от стръмните черни писти в Пампорово.','„Stěna“ (Стената) je jméno jedné z prudkých černých sjezdovek Pamporova.','„Stena“ (Стената) je meno jednej z prudkých čiernych zjazdoviek Pamporova.','„Die Wand“ (Стената) heißt eine der steilen schwarzen Pisten von Pamporovo.'],
   ['Skiers ride on two skis, snowboarders stand sideways on one board.','Скиорите карат на две ски, а сноубордистите стоят странично на една дъска.','Lyžaři jezdí na dvou lyžích, snowboardisté stojí bokem na jednom prkně.','Lyžiari jazdia na dvoch lyžiach, snowboardisti stoja bokom na jednej doske.','Skifahrer fahren auf zwei Skiern, Snowboarder stehen seitlich auf einem Brett.']
  ] }
};
const inDem = (J, x, z) => { if (!J) return false; const D = J.dem; return x >= D.x0 && x <= D.x0 + (D.nx-1)*D.dx && z >= D.z0 && z <= D.z0 + (D.nz-1)*D.dx; };
const areaAt = (x, z) => {
 if (!(x > -1900 && x < 880 && z > -480 && z < 2660)) { if (RES_MAN.some(m => x > m.bbox[0] && x < m.bbox[1] && z > m.bbox[2] && z < m.bbox[3])) return 'ski'; if (inDem(PAMP, x, z) || inDem(CHEP, x, z)) return 'pam'; if (Math.hypot(x - 4762, z + 645) < 450) return 'chir'; if (inDem(PROV, x, z) && x > 2600) return 'sz'; if (inDem(EAST, x, z)) return 'pp'; return 'bg'; }
 if (Math.hypot(x, z*1.15) < 330) return 'plov'; let best = null, bd = 1e9; for (const p of POI) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } } return best && best.id >= 45 && best.id <= 53 ? 'nat' : z > 1500 ? 'nat' : 'rod'; };
const curArea = () => areaAt(controls.target.x, controls.target.z);

const QL = { near: ['Which place is closest to you right now?','Кое място е най-близо до теб в момента?','Které místo je ti teď nejblíž?','Ktoré miesto je ti teraz najbližšie?','Welcher Ort ist dir gerade am nächsten?'],
 around: ['Which of these can you find near you?','Кое от тези можеш да намериш наблизо?','Které z těchto míst najdeš poblíž?','Ktoré z týchto miest nájdeš neďaleko?','Welchen dieser Orte findest du in deiner Nähe?'],
 elev: ['Roughly how high above sea level are you?','Приблизително на каква надморска височина си?','Přibližně v jaké nadmořské výšce jsi?','Približne v akej nadmorskej výške si?','Wie hoch über dem Meer bist du ungefähr?'],
 more: ['More','Още','Další','Ďalej','Mehr'], search: ['Search a place…','Търси място…','Hledat místo…','Hľadať miesto…','Ort suchen…'], none: ['Nothing found','Няма резултати','Nic nenalezeno','Nič sa nenašlo','Nichts gefunden'] };
const realM = (x, z) => { const h = H(x, z); return Math.round(h > 0 ? h/VEX*10 + 160 : h*10 + 160); };
function localQuestion(){
 const L = LI(), tg = controls.target, area = curArea(), A = AREA[area], r = Math.random();
 if (r < .5 && A) { const q = pick(A.q, 1)[0], o = shuffle([0, 1, 2]); return { q: q[0][L], o: o.map(i => q[1][i][L]), a: o.indexOf(0) }; }
 if (r < .7 && area !== 'pam' && area !== 'chir') { const sorted = POI.filter(p => p.id !== 55 && p.id < 56).map(p => [p, Math.hypot(p.x - tg.x, p.z - tg.z)]).sort((a, b) => a[1] - b[1]); const near = sorted[0][0], far = pick(sorted.slice(4, 20).map(e => e[0]), 2); const o = shuffle([near, ...far]); return { q: QL.near[L], o: o.map(p => p.name), a: o.indexOf(near) }; }
 if (r < .88) { const nm = (q) => q[4] && L !== 1 ? q[4] : L === 1 ? q[3] : translit(q[3]);
  const named = SIGHTS.filter(q => q[2] !== 'an' && q[3]), near = named.filter(q => Math.hypot(q[0] - tg.x, q[1] - tg.z) < 160), far = named.filter(q => Math.hypot(q[0] - tg.x, q[1] - tg.z) > 700);
  if (near.length && far.length > 2) { const n = pick(near, 1)[0], f = pick(far, 2), o = shuffle([n, ...f]), names = o.map(nm); if (new Set(names).size === 3) return { q: QL.around[L], o: names, a: o.indexOf(n) }; } }
 const m = realM(tg.x, tg.z), rm = Math.max(50, Math.round(m/50)*50), opts = shuffle(rm < 450 ? [rm, rm + 300, rm + 650] : [rm, rm - 300, rm + 300]);
 const round = () => rm;
 return { q: QL.elev[L], o: opts.map(v => `~${v} m`), a: opts.indexOf(round(m)) };
}
const pick = (arr, n) => { const a = arr.slice(), o = []; while (a.length && o.length < n) o.push(a.splice((Math.random()*a.length)|0, 1)[0]); return o; };
const shuffle = (a) => a.sort(() => Math.random() - .5);
const VILL = () => POI.filter(p => GROUPS[1].ids(p.id) && p.id < 54 && p.id !== 23 && p.id !== 24 && p.id !== 25);
function makeQuestion(){
 const kidsQ = [], stuQ = [], L = LI();
 const base = POI.filter(p => p.id <= 44 || p.id === 54);
 kidsQ.push(() => { const p = pick(base, 1)[0]; const opts = shuffle([p, ...pick(base.filter(q => q !== p), 2)]); const bg = L === 1; return { q: lt('qBg').replace('{n}', bg ? p.names[1] : p.name), o: opts.map(q => bg ? q.names[0] : q.names[1]), a: opts.indexOf(p) }; });
 kidsQ.push(() => { const w = pick(POI.filter(p => p.id === 45 || p.id === 46), 1)[0]; const others = pick(VILL(), 2).map(p => p.name); const o = shuffle([w.name, ...others]); return { q: lt('qWf'), o, a: o.indexOf(w.name) }; });
 stuQ.push(() => { const ps = pick(base, 3), hs = ps.map(p => H(p.x, p.z)), best = hs.indexOf(Math.max(...hs)); return { q: lt('qHigh'), o: ps.map(p => p.name), a: best }; });
 stuQ.push(() => { const v = VILL(), p = pick(v, 1)[0], rest = v.filter(q => q !== p).sort((a, b) => Math.hypot(a.x-p.x, a.z-p.z) - Math.hypot(b.x-p.x, b.z-p.z)); const near = rest[0], o = shuffle([near, ...pick(rest.slice(3), 2)]); return { q: lt('qNear').replace('{n}', p.name), o: o.map(q => q.name), a: o.indexOf(near) }; });
 stuQ.push(() => { const ps = POI.filter(p => ERA[p.id]); const p = pick(ps, 1)[0], e = ERA[p.id], names = LT.eras[L], wrong = pick([1,2,3,4,5].filter(x => x !== e), 2), o = shuffle([e, ...wrong]); return { q: lt('qEra').replace('{n}', p.name), o: o.map(x => names[x]), a: o.indexOf(e) }; });
 if (Math.random() < .75) { const lq = localQuestion(); if (lq) return lq; }
 const pool = st.mode === 'kids' ? kidsQ : st.mode === 'students' ? stuQ : kidsQ.concat(stuQ);
 for (let k = 0; k < 6; k++) { const q = pick(pool, 1)[0](); if (q) return q; }
 return null;
}
function showQuiz(){
 const q = makeQuestion(); if (!q) return;
 $('qzt').textContent = lt('quiz'); $('qzq').textContent = q.q; $('qzr').textContent = ''; $('qzc').textContent = TT().close;
 $('qzo').innerHTML = q.o.map((_, i) => `<button data-i="${i}"></button>`).join('');
 [...$('qzo').children].forEach((b, i) => { b.textContent = q.o[i]; b.onclick = () => {
  if ($('qzo').dataset.done) return; $('qzo').dataset.done = 1;
  const ok = i === q.a; b.classList.add(ok ? 'ok' : 'bad'); $('qzo').children[q.a].classList.add('ok');
  $('qzr').textContent = ok ? lt('ok') : lt('no') + q.o[q.a];
  if (ok) { st.qok++; save(); renderQuests(); }
 }; });
 delete $('qzo').dataset.done; $('quiz').hidden = false;
}
$('qzc').onclick = () => { $('quiz').hidden = true; };
$('qask').onclick = showQuiz;
/* search: diary places, points of interest, Pamporovo hotels, peaks, lifts and pistes */
const norm = (t) => translit(String(t || '')).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function searchIndex(){
 const out = [];
 POI.forEach(p => out.push({ keys: p.names.map(norm).join('|'), label: () => p.name, sub: () => (GROUPS.find(g => g.ids(p.id)) || GROUPS[0]).name[LI()], c: PCAT[p.id] || 'at', go: () => select(p, true) }));
 SG.forEach(q => { if (q.c === 'an' || !q.name) return; out.push({ keys: [q.name, q.nameEn].map(norm).join('|'), label: () => bgName(q.name, q.nameEn), sub: () => CATS[q.c][LI()], c: q.c, go: () => { selectSight(q, true); } }); });
 if (PAMP) { const sub = () => AREA.pam.n[LI()], fly = (x, z, n) => () => { flyTo({ x, z, y: H(x, z) + 2, sight: true }); const t = $('toast'); t.textContent = n(); t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2200); };
  PAMP.named.forEach(n => { const c = n[2] === 'peak' ? 'pk' : n[2] === 'alpine_hut' ? 'hu' : n[2] === 'viewpoint' ? 'vp' : 'at', lab = () => bgName(n[3], n[4]); out.push({ keys: [n[3], n[4]].map(norm).join('|'), label: lab, sub, c, go: fly(n[0], n[1], lab) }); });
  REGIONS.forEach(RG => { const psub = () => RG.sub[LI()]; RG.places.forEach(q => { if (!q[3]) return; const lab = () => bgName(q[3], q[4]); out.push({ keys: [q[3], q[4]].map(norm).join('|'), label: lab, sub: psub, c: q[2] === 'city' || q[2] === 'town' ? 'th' : 'at', go: fly(q[0], q[1], lab) }); }); });
  { const csub = () => AREA.sz.n[LI()]; const seenC = new Set(); TOWN_MAN.forEach(m => m.named.forEach(n => { if (seenC.has(n[3])) return; seenC.add(n[3]); const lab = () => bgName(n[3], n[4]); out.push({ keys: [n[3], n[4]].map(norm).join('|'), label: lab, sub: () => bgName(m.name, m.nameEn), c: n[2] === 'place_of_worship' ? 'ch' : n[2] === 'museum' ? 'mu' : n[2] === 'monument' || n[2] === 'memorial' ? 'mo' : n[2] === 'community_centre' ? 'cc' : n[2] === 'archaeological_site' ? 'ru' : n[2] === 'school' ? 'sc' : 'at', go: fly(n[0], n[1], lab) }); })); }
  const seenN = new Set(); [...PAMP.pistes, ...PAMP.lifts].forEach(e => { if (!e.n || seenN.has(e.n)) return; seenN.add(e.n); const q = e.p[Math.floor(e.p.length/2)], lab = () => bgName(e.n, e.ne); out.push({ keys: [e.n, e.ne].map(norm).join('|'), label: lab, sub, c: e.t ? 'at' : 'vp', go: fly(q[0], q[1], lab) }); }); }
 return out;
}
let SIDX = null, sSel = 0, sHits = [];
function runSearch(){
 const q = norm($('sq').value.trim()), box = $('sres'); if (!SIDX) SIDX = searchIndex();
 if (q.length < 2) { box.hidden = true; return; }
 sHits = SIDX.filter(e => e.keys.includes(q)).sort((a, b) => (a.keys.startsWith(q) || a.keys.includes('|' + q) ? 0 : 1) - (b.keys.startsWith(q) || b.keys.includes('|' + q) ? 0 : 1)).slice(0, 10); sSel = 0;
 box.innerHTML = sHits.length ? sHits.map((e, i) => `<button data-i="${i}" class="${i ? '' : 'on'}">${icon(e.c)}<span></span><small></small></button>`).join('') : `<div style="padding:8px 10px;opacity:.7"></div>`;
 if (!sHits.length) box.firstChild.textContent = QL.none[LI()]; else [...box.children].forEach((b, i) => { b.children[1].textContent = sHits[i].label(); b.children[2].textContent = sHits[i].sub(); b.onclick = () => goHit(i); });
 box.hidden = false;
}
function goHit(i){ const e = sHits[i]; if (!e) return; $('sres').hidden = true; $('sq').value = ''; $('sq').blur(); e.go(); }
window._srchLang = () => { $('sq').placeholder = QL.search[LI()]; if (window._prelabel) window._prelabel(); if (window._crelabel) window._crelabel(); relabelSG(); if (window._provRelabel) window._provRelabel(); if (window._eduLang) window._eduLang(); }; window._srchLang();
$('sq').addEventListener('input', runSearch);
$('sq').addEventListener('keydown', (ev) => { ev.stopPropagation(); const box = $('sres'); if (ev.key === 'Enter') goHit(sSel); else if (ev.key === 'Escape') { box.hidden = true; $('sq').blur(); } else if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); sSel = (sSel + (ev.key === 'ArrowDown' ? 1 : -1) + sHits.length) % Math.max(1, sHits.length); [...box.children].forEach((b, k) => b.classList.toggle('on', k === sSel)); } });
$('sq').addEventListener('blur', () => setTimeout(() => { $('sres').hidden = true; }, 200));
/* timeline */
function applyEraWorld(e){
 const E = e || 5;
 ERA_OBJS.forEach(([o, f, t]) => { const ok = E >= f && E <= t; o.userData.eraOk = ok; o.visible = ok; });
 ERA_INST.forEach(([m, eras]) => { const a = m.instanceMatrix.array; if (!m.userData.orig) m.userData.orig = a.slice(); const o = m.userData.orig; for (let i = 0; i < eras.length; i++) { const show = eras[i] <= E; for (let k = 0; k < 16; k++) a[i*16+k] = show ? o[i*16+k] : 0; } m.instanceMatrix.needsUpdate = true; });
}
function applyEra(){
 const e = st.era; $('era').value = e; $('eralab').textContent = LT.eras[LI()][e]; $('eratxt').textContent = LT.eraTxt[LI()][e] || '';
 POI.forEach(p => { if (p.el) p.el.style.filter = e && ERA[p.id] !== e ? 'opacity(.3) grayscale(1)' : ''; });
 applyEraWorld(e);
}
$('era').oninput = (ev) => { st.era = +ev.target.value; save(); applyEra(); };

applyMode(); applyLang();
function select(p, fly){
 cur = p; $('card').style.display = 'block';
 $('cname').textContent = p.name; $('cbg').textContent = st.lang === 'bg' ? p.names[0] : p.names[1]; $('cdesc').textContent = p.desc; visitorInfo(p.x, p.z, PCAT[p.id], VILIDS.includes(p.id));
 showFact(FACTS[p.id] || (PCAT[p.id] ? CFACTS[PCAT[p.id]] : null), p.x, p.z);
 const ph = PHOTOS[p.id], im = $('cimg'), cr = $('ccred');
 if (ph) { im.src = ph.f; im.alt = p.name; im.hidden = false; cr.textContent = `${TT().photo}: ${ph.a} · ${ph.l} · Wikimedia Commons`; cr.href = ph.u; cr.hidden = false; } else { im.hidden = true; cr.hidden = true; }
 if (fly) { $('diary').classList.remove('open'); flyTo(p); }
}
$('cfly').onclick = () => { if (!cur) return; if (cur.sight) selectSight(cur.sight, true); else flyTo(cur); };
$('cclose').onclick = () => { $('card').style.display = 'none'; };
let flight = null;
function flyTo(p){
 const to = new THREE.Vector3(p.x, p.y - 2, p.z);
 const dir = camera.position.clone().sub(controls.target).setLength(p.sight ? 45 : p.id > 111 ? 220 : p.id >= 92 ? 420 : p.id >= 86 && p.id <= 91 ? 500 : p.id >= 81 && p.id <= 85 ? 170 : p.id === 78 ? 180 : p.id === 79 || p.id === 80 ? 70 : p.id >= 74 && p.id <= 77 ? 200 : p.id === 61 ? 260 : p.id === 64 ? 200 : p.id === 69 ? 260 : p.id === 58 ? 160 : p.id === 56 ? 150 : p.id === 57 ? 80 : p.id >= 21 ? 55 : p.id === 14 || p.id === 15 ? 120 : 70);
 dir.y = Math.max(dir.y, 30);
 flight = { t:0, ft: controls.target.clone(), fc: camera.position.clone(), tt: to, tc: to.clone().add(dir), p: p.sight ? null : p, dur: Math.min(5.5, 1.4 + controls.target.distanceTo(to)/2600) };
}
let toastT;
function collect(p){
 if (st.visited[p.id]) return;
 st.visited[p.id] = Date.now(); save(); renderDiary();
 const t = $('toast'); t.textContent = `${TT().found}: ${p.name}`; t.classList.add('show');
 clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200);
 renderQuests(); if ((st.mode === 'kids' || st.mode === 'students') && innerWidth > 700 && performance.now() > 20000) setTimeout(showQuiz, 1400);
}

/* ---------- extra navigation: buttons, keys, ground following ---------- */
const HOME = { c: new THREE.Vector3(-500, 250, 500), t: new THREE.Vector3(-720, 30, 830) };
const nav = { rot: 0, zoom: 0, pan: [0, 0], tilt: 0 };
function zoomBy(f){ const d = camera.position.clone().sub(controls.target); const L = Math.min(controls.maxDistance, Math.max(controls.minDistance, d.length()*f)); camera.position.copy(controls.target).add(d.setLength(L)); }
function rotBy(a){ const d = camera.position.clone().sub(controls.target); d.applyAxisAngle(new THREE.Vector3(0,1,0), a); camera.position.copy(controls.target).add(d); }
function tiltBy(a){ const d = camera.position.clone().sub(controls.target), sph = new THREE.Spherical().setFromVector3(d); sph.phi = Math.min(controls.maxPolarAngle, Math.max(.15, sph.phi + a)); camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph)); }
const held = {};
$('nav').addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); const a = b.dataset.a;
 if (a === 'clean') { const on = document.body.classList.toggle('clean'); b.setAttribute('aria-pressed', on); st.clean = on; save(); return; }
 if (a === 'home') { flight = { t:0, ft: controls.target.clone(), fc: camera.position.clone(), tt: HOME.t.clone(), tc: HOME.c.clone(), p: null }; return; }
 held.btn = a; });
addEventListener('pointerup', () => { held.btn = null; }); addEventListener('pointercancel', () => { held.btn = null; });
addEventListener('keydown', (e) => { if (e.target.closest && e.target.closest('input,textarea')) return; held[e.key.toLowerCase()] = true; });
addEventListener('keyup', (e) => { held[e.key.toLowerCase()] = false; });
addEventListener('blur', () => { for (const k in held) held[k] = false; });
function navStep(dt){
 const b = held.btn, k = held;
 const zin = b === 'in' || k['+'] || k['='], zout = b === 'out' || k['-'], rl = b === 'rl' || k['q'], rr = b === 'rr' || k['e'], tu = b === 'up' || k['r'], td = k['f'];
 if (zin) zoomBy(1 - 1.6*dt); if (zout) zoomBy(1 + 1.6*dt);
 if (rl) rotBy(1.2*dt); if (rr) rotBy(-1.2*dt);
 if (tu) tiltBy(-.8*dt); if (td) tiltBy(.8*dt);
 const fwd = (k['w'] || k['arrowup']) ? 1 : (k['s'] || k['arrowdown']) ? -1 : 0, side = (k['d'] || k['arrowright']) ? 1 : (k['a'] || k['arrowleft']) ? -1 : 0;
 if (fwd || side) { const dir = controls.target.clone().sub(camera.position); dir.y = 0; dir.normalize(); const rt = new THREE.Vector3(-dir.z, 0, dir.x), sp = camera.position.distanceTo(controls.target) * .9 * dt, mv = dir.multiplyScalar(fwd*sp).add(rt.multiplyScalar(side*sp)); controls.target.add(mv); camera.position.add(mv); }
}
function groundStep(dt){
 const t = controls.target, gy = H(t.x, t.z);
 const dy = (gy - t.y) * Math.min(1, dt*4); t.y += dy; camera.position.y += dy;
 const cg = H(camera.position.x, camera.position.z) + 4; if (camera.position.y < cg) camera.position.y = cg;
}
/* adaptive quality: drop shadows / resolution if the frame rate is low */
let fpsT = 0, fpsN = 0, quality = 2, settled = false, lastFps = 0;
function qualityStep(dt){
 fpsT += dt; fpsN++;
 if (fpsT > 1.5) { const fps = fpsN / fpsT; lastFps = fps; fpsT = 0; fpsN = 0; $('fps').textContent = `${fps.toFixed(0)} fps · q${quality} · ${renderer.info.render.calls} dc · ${(renderer.info.render.triangles/1e6).toFixed(1)}M tri`;
  if (settled || quality === 0) return;
  if (fps < 28) { quality--; if (quality === 1) { renderer.shadowMap.enabled = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); } else { PR = 1; renderer.setPixelRatio(1); resize(); } } else if (fps > 45) settled = true; }
}
/* ---------- Pamporovo ski resort: real OSM pistes, lifts, buildings; skiers and chairlift riders ---------- */
const RESORTS = [];
function buildResort(PAMP){
 const PSTEP = { on: false }, pampH = (x, z) => patchH(PAMP.dem, x, z), TLINE = PAMP.key === 'pamporovo' ? 1880 : PAMP.key === 'chepelare' ? 1900 : 2080;
 const D = PAMP.dem, PW = (D.nx - 1)*D.dx, PD = (D.nz - 1)*D.dx;
 const pg = new THREE.Group(); scene.add(pg);
 /* terrain patch on the exact DEM grid */
 const ptg = new THREE.PlaneGeometry(PW, PD, D.nx - 1, D.nz - 1); ptg.rotateX(-Math.PI/2); ptg.translate(D.x0 + PW/2, 0, D.z0 + PD/2);
 const ptp = ptg.attributes.position;
 for (let i = 0; i < ptp.count; i++) ptp.setY(i, pampH(ptp.getX(i), ptp.getZ(i)));
 ptg.computeVertexNormals(); ptg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ptp.count*3), 3));
 const pTer = new THREE.Mesh(ptg, lowpoly(5)); pTer.receiveShadow = true; pg.add(pTer);
 /* occupancy grids (2.5 units) for pistes, lifts, roads, buildings */
 const G = 2.5, GX = Math.ceil(PW/G) + 1, GZ = Math.ceil(PD/G) + 1;
 const gPiste = new Uint8Array(GX*GZ), gClear = new Uint8Array(GX*GZ);
 const gi = (x, z) => { const i = Math.round((x - D.x0)/G), j = Math.round((z - D.z0)/G); return i < 0 || j < 0 || i >= GX || j >= GZ ? -1 : j*GX + i; };
 const segD = (px, pz, a, b) => { const dx = b[0]-a[0], dz = b[1]-a[1], l = dx*dx + dz*dz || 1, t = Math.max(0, Math.min(1, ((px-a[0])*dx + (pz-a[1])*dz)/l)); return Math.hypot(px - a[0] - dx*t, pz - a[1] - dz*t); };
 function stamp(arr, p, r, v){ for (let k = 1; k < p.length; k++) { const a = p[k-1], b = p[k];
  const i0 = Math.floor((Math.min(a[0],b[0]) - r - D.x0)/G), i1 = Math.ceil((Math.max(a[0],b[0]) + r - D.x0)/G), j0 = Math.floor((Math.min(a[1],b[1]) - r - D.z0)/G), j1 = Math.ceil((Math.max(a[1],b[1]) + r - D.z0)/G);
  for (let j = Math.max(0, j0); j <= Math.min(GZ-1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(GX-1, i1); i++) if (segD(D.x0 + i*G, D.z0 + j*G, a, b) < r) arr[j*GX + i] = Math.max(arr[j*GX + i], v); } }
 const PW_ = { novice: 2.8, easy: 2.8, intermediate: 2.4, advanced: 2.1, expert: 1.8, freeride: 1.8 };
 const PCOL = { novice: '#2e9b4f', easy: '#2f6fd6', intermediate: '#d23a2e', advanced: '#1d1d1d', expert: '#1d1d1d', freeride: '#e67e22', '': '#2f6fd6' };
 const pistes = PAMP.pistes.filter(p => p.ty === 'downhill' && p.p.length > 1);
 pistes.forEach(p => { p.w = PW_[p.d] || 2.6; stamp(gPiste, p.p, p.w, 1); stamp(gClear, p.p, p.w + 1.2, 1); });
 PAMP.lifts.forEach(l => stamp(gClear, l.p, 2.2, 1));
 PAMP.roads.forEach(r => stamp(gClear, r.p, r.t === 'path' || r.t === 'footway' || r.t === 'track' ? .9 : 1.8, 1));
 PAMP.bld.forEach(b => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; b.p.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }); for (let x = x0 - 1.5; x <= x1 + 1.5; x += G) for (let z = z0 - 1.5; z <= z1 + 1.5; z += G) { const k = gi(x, z); if (k >= 0) gClear[k] = 1; } });
 /* ribbons draped on the terrain */
 function ribbon(p, w, lift, cols){
  const pts = []; for (let k = 1; k < p.length; k++) { const a = p[k-1], b = p[k], n = Math.max(1, Math.ceil(Math.hypot(b[0]-a[0], b[1]-a[1])/1.5)); for (let s = 0; s < n; s++) pts.push([a[0] + (b[0]-a[0])*s/n, a[1] + (b[1]-a[1])*s/n]); }
  pts.push(p[p.length-1]); const P = [], Cc = [];
  const L = pts.map((q, k) => { const a = pts[Math.max(0, k-1)], b = pts[Math.min(pts.length-1, k+1)], dx = b[0]-a[0], dz = b[1]-a[1], l = Math.hypot(dx, dz) || 1; return [[q[0] - dz/l*w, q[1] + dx/l*w], [q[0] + dz/l*w, q[1] - dx/l*w]]; });
  for (let k = 1; k < L.length; k++) { const [a0, a1] = L[k-1], [b0, b1] = L[k]; for (const q of [a0, a1, b1, a0, b1, b0]) { P.push(q[0], pampH(q[0], q[1]) + lift, q[1]); Cc.push(...cols); } }
  return [P, Cc];
 }
 function ribbonMesh(list, mat){ const P = [], Cc = []; list.forEach(([pp, cc]) => { for (let i = 0; i < pp.length; i++) P.push(pp[i]); for (let i = 0; i < cc.length; i++) Cc.push(cc[i]); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; pg.add(m); return m; }
 const ribMat = () => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
 const pisteBase = pistes.map(p => { const c = C(PCOL[p.d] || '#2f6fd6'); return ribbon(p.p, p.w, .04, [c.r, c.g, c.b]); });
 const pisteMesh = ribbonMesh(pisteBase, ribMat());
 const pisteTint = pisteMesh.geometry.attributes.color.array.slice();
 const lineMesh = ribbonMesh(pistes.map(p => { const c = C(PCOL[p.d] || '#2f6fd6'); return ribbon(p.p, .32, .09, [c.r, c.g, c.b]); }), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
 const paved = PAMP.roads.filter(r => !['track','path','footway','steps','cycleway','construction'].includes(r.t)), tracks = PAMP.roads.filter(r => r.t === 'track' || r.t === 'path' || r.t === 'footway');
 const roadM = ribbonMesh(paved.map(r => ribbon(r.p, r.t === 'tertiary' || r.t === 'secondary' ? .55 : .4, .05, [1, 1, 1])), ribMat());
 const trackM = ribbonMesh(tracks.map(r => ribbon(r.p, .22, .05, [1, 1, 1])), ribMat());
 /* buildings: walls with windows lit at night, steep alpine roofs */
 const WP = [], WC = [], RP = [], RB = [];
 const wallCols = ['#e8dcc4', '#d9c3a0', '#8a5a3a', '#efe6d6', '#c9a67a'], roofCols = ['#5d6680', '#8a3f2e', '#4f5870', '#6e2f24'];
 PAMP.bld.forEach((b, n) => {
  let p = b.p.slice(); if (p.length > 2 && p[0][0] === p[p.length-1][0] && p[0][1] === p[p.length-1][1]) p.pop(); if (p.length < 3) return;
  let A = 0, cx = 0, cz = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, gmin = 1e9;
  p.forEach((q, k) => { const r = p[(k+1) % p.length]; A += q[0]*r[1] - r[0]*q[1]; cx += q[0]; cz += q[1]; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); gmin = Math.min(gmin, pampH(q[0], q[1])); });
  A = Math.abs(A)/2; cx /= p.length; cz /= p.length;
  const lv = b.lv || (b.t === 'hotel' || A > 9 ? 5 : A > 4 ? 3 : 2), y0 = gmin - .4, y1 = gmin + lv*.32 + .2, rh = Math.min(x1 - x0, z1 - z0)*.42 + .15;
  const wc = C(b.t === 'hotel' || A > 9 ? wallCols[n % 2 ? 0 : 3] : wallCols[n % 5]);
  p.forEach((q, k) => { const r = p[(k+1) % p.length]; for (const [x, y, z] of [[q[0], y0, q[1]], [r[0], y0, r[1]], [r[0], y1, r[1]], [q[0], y0, q[1]], [r[0], y1, r[1]], [q[0], y1, q[1]]]) { WP.push(x, y, z); WC.push(wc.r, wc.g, wc.b); }
   RP.push(q[0], y1, q[1], r[0], y1, r[1], cx, y1 + rh, cz); RB.push(n % 4, n % 4, n % 4); });
 });
 const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(WP, 3)); wg.setAttribute('color', new THREE.Float32BufferAttribute(WC, 3)); wg.computeVertexNormals();
 const wm = winMat(.42, .32, true); wm.vertexColors = true; wm.side = THREE.DoubleSide;
 const walls = new THREE.Mesh(wg, wm); walls.castShadow = walls.receiveShadow = true; pg.add(walls);
 const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(RP, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(RP.length), 3)); rg.computeVertexNormals();
 const roofs = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); roofs.castShadow = true; pg.add(roofs);
 /* spruce forest except on pistes, lift corridors, roads, buildings and the open summit */
 const spruce = merge([[new THREE.CylinderGeometry(.07, .09, .5, 5).translate(0, .25, 0), '#5a4030'], [new THREE.ConeGeometry(.75, 1.4, 7).translate(0, 1.05, 0), '#ffffff'], [new THREE.ConeGeometry(.55, 1.1, 7).translate(0, 1.7, 0), '#ffffff'], [new THREE.ConeGeometry(.33, .8, 7).translate(0, 2.3, 0), '#ffffff']]);
 const TR = []; let seed = 7; const rr = () => (seed = (seed*16807) % 2147483647) / 2147483647;
 const TS = Math.max(5, Math.sqrt(PW*PD/14000));
 for (let z = D.z0 + 3; z < D.z0 + PD - 3; z += TS) for (let x = D.x0 + 3; x < D.x0 + PW - 3; x += TS) {
  const px = x + (rr() - .5)*TS*.88, pz = z + (rr() - .5)*TS*.88, k = gi(px, pz); if (k < 0 || gClear[k]) continue;
  const h = pampH(px, pz), m = h/VEX*10 + 160; if (m > TLINE || nz(px*.4, pz*.4) > 1.15 || rr() < .08) continue;
  TR.push([px, h, pz, .8 + rr()*.6, rr()]);
 }
 const trM = new THREE.InstancedMesh(spruce, new THREE.MeshLambertMaterial({ vertexColors: true }), TR.length); trM.castShadow = true;
 TR.forEach((t, i) => { M.position.set(t[0], t[1] - .1, t[2]); M.rotation.set(0, t[4]*6.28, 0); M.scale.set(t[3], t[3]*(1.1 + t[4]*.3), t[3]); M.updateMatrix(); trM.setMatrixAt(i, M.matrix); trM.setColorAt(i, C('#2f5a35')); });
 pg.add(trM);
 /* lifts: pylons, cables, stations, moving chairs */
 const LIFTS = PAMP.lifts.map(l => { const chair = /chair|gondola|mixed/.test(l.t), drag = /bar|drag|platter|rope/.test(l.t), carpet = l.t === 'magic_carpet';
  const p = l.p.slice(); if (pampH(p[0][0], p[0][1]) > pampH(p[p.length-1][0], p[p.length-1][1])) p.reverse();
  const top = p.map((q, k) => pampH(q[0], q[1]) + (k === 0 || k === p.length - 1 ? (chair ? .9 : .6) : chair ? 1.35 : .8));
  const Lc = [0]; for (let k = 1; k < p.length; k++) Lc.push(Lc[k-1] + Math.hypot(p[k][0]-p[k-1][0], p[k][1]-p[k-1][1]));
  return { ...l, p, top, Lc, chair, drag, carpet, len: Lc[Lc.length-1] }; });
 const at = (L, s, side) => { const p = L.p, Lc = L.Lc; let k = 1; while (k < p.length - 1 && Lc[k] < s) k++; const a = p[k-1], b = p[k], f = Math.max(0, Math.min(1, (s - Lc[k-1]) / Math.max(.001, Lc[k] - Lc[k-1]))), dx = b[0]-a[0], dz = b[1]-a[1], l = Math.hypot(dx, dz) || 1;
  const x = a[0] + dx*f - dz/l*side, z = a[1] + dz*f + dx/l*side; return [x, Math.max(L.top[k-1] + (L.top[k] - L.top[k-1])*f, pampH(x, z) + (L.chair ? .7 : .45)), z, Math.atan2(dz, dx)]; };
 const PY = [], CAB = [], STA = [];
 LIFTS.forEach(L => { if (L.carpet) return;
  L.p.forEach((q, k) => { if (k === 0 || k === L.p.length - 1) STA.push([q[0], pampH(q[0], q[1]), q[1], L.chair ? 1 : .6]); else PY.push([q[0], pampH(q[0], q[1]), q[1], L.top[k] - pampH(q[0], q[1])]); });
  for (const side of L.chair ? [.38, -.38] : [0]) for (let s = 0; s < L.len; s += 3) { const a = at(L, s, side), b = at(L, Math.min(L.len, s + 3), side); CAB.push(a[0], a[1], a[2], b[0], b[1], b[2]); } });
 const pyM = new THREE.InstancedMesh(new THREE.CylinderGeometry(.06, .09, 1, 6).translate(0, .5, 0), new THREE.MeshLambertMaterial({ color: '#7d8590' }), PY.length);
 PY.forEach((q, i) => { M.position.set(q[0], q[1] - .1, q[2]); M.rotation.set(0, 0, 0); M.scale.set(1, q[3] + .15, 1); M.updateMatrix(); pyM.setMatrixAt(i, M.matrix); }); pg.add(pyM);
 const caG = new THREE.BufferGeometry(); caG.setAttribute('position', new THREE.Float32BufferAttribute(CAB, 3)); pg.add(new THREE.LineSegments(caG, new THREE.LineBasicMaterial({ color: '#3a3f46' })));
 const stM = new THREE.InstancedMesh(merge([[new THREE.BoxGeometry(1.6, .7, 1.2).translate(0, .35, 0), '#9aa3ad'], [new THREE.BoxGeometry(1.9, .12, 1.5).translate(0, .76, 0), '#c0392b']]), new THREE.MeshLambertMaterial({ vertexColors: true }), STA.length);
 STA.forEach((q, i) => { M.position.set(q[0], q[1] - .1, q[2]); M.scale.set(q[3], q[3], q[3]); M.updateMatrix(); stM.setMatrixAt(i, M.matrix); }); stM.castShadow = true; pg.add(stM);
 const CH = []; LIFTS.forEach((L, li) => { if (!L.chair) return; const n = Math.floor(2*L.len/6); for (let i = 0; i < n; i++) CH.push([li, i*6, i % 3 !== 2]); });
 const chM = new THREE.InstancedMesh(merge([[new THREE.BoxGeometry(.04, .55, .04).translate(0, -.27, 0), '#30343a'], [new THREE.BoxGeometry(.55, .05, .3).translate(0, -.55, .03), '#30343a'], [new THREE.BoxGeometry(.55, .28, .04).translate(0, -.42, -.12), '#c0392b']]), new THREE.MeshLambertMaterial({ vertexColors: true }), CH.length);
 const sitG = merge([[new THREE.BoxGeometry(.2, .26, .16).translate(0, -.38, -.04), '#ffffff'], [new THREE.SphereGeometry(.08, 6, 5).translate(0, -.18, -.04), '#e9c6a5'], [new THREE.BoxGeometry(.18, .06, .26).translate(0, -.53, .1), '#2d3640']]);
 const riM = new THREE.InstancedMesh(sitG, new THREE.MeshLambertMaterial({ vertexColors: true }), CH.length);
 const JK = ['#e74c3c', '#2980b9', '#f1c40f', '#8e44ad', '#16a085', '#e67e22', '#2c3e50', '#ff6fa8', '#27ae60', '#ecf0f1'];
 CH.forEach((c, i) => riM.setColorAt(i, C(JK[i % JK.length]))); pg.add(chM, riM);
 /* skiers going down the pistes, and skiers pulled up the drag lifts */
 const runs = pistes.map(p => { const q = p.p.slice(); if (pampH(q[0][0], q[0][1]) < pampH(q[q.length-1][0], q[q.length-1][1])) q.reverse(); const Lc = [0]; for (let k = 1; k < q.length; k++) Lc.push(Lc[k-1] + Math.hypot(q[k][0]-q[k-1][0], q[k][1]-q[k-1][1])); return { p: q, Lc, len: Lc[Lc.length-1], w: p.w, d: p.d }; }).filter(r => r.len > 8);
 const totLen = runs.reduce((a, r) => a + r.len, 0);
 const pickRun = () => { let x = rr()*totLen; for (const r of runs) { x -= r.len; if (x <= 0) return r; } return runs[0]; };
 const skierG = merge([[new THREE.BoxGeometry(.07, .5, .7).translate(-.09, .03, .1), '#22262b'], [new THREE.BoxGeometry(.07, .5, .7).translate(.09, .03, .1), '#22262b'], [new THREE.BoxGeometry(.24, .3, .14).translate(0, .22, 0), '#2d3640'], [new THREE.BoxGeometry(.28, .32, .18).translate(0, .5, -.02), '#ffffff'], [new THREE.SphereGeometry(.09, 7, 5).translate(0, .74, 0), '#e9c6a5'], [new THREE.SphereGeometry(.095, 7, 4, 0, 6.3, 0, 1.6).translate(0, .77, 0), '#ffffff']]);
 skierG.rotateY(Math.PI/2);
 const NS = runs.length ? 170 : 0, DRAGS = LIFTS.filter(L => L.drag && L.len > 6), ND = DRAGS.reduce((a, L) => a + Math.floor(L.len/9), 0);
 const skM = new THREE.InstancedMesh(skierG, new THREE.MeshLambertMaterial({ vertexColors: true }), NS + ND); skM.castShadow = true;
 const SK = []; for (let i = 0; i < NS; i++) { const r = pickRun(); SK.push({ r, s: rr()*r.len, v: (r.d === 'advanced' ? 2.6 : r.d === 'intermediate' ? 2.1 : 1.5) * (.7 + rr()*.6), ph: rr()*6.28, f: .9 + rr()*.9, kid: rr() < .22 }); skM.setColorAt(i, C(JK[(i*7) % JK.length])); }
 const DR = []; DRAGS.forEach(L => { for (let i = 0; i < Math.floor(L.len/9); i++) { DR.push({ L, s: i*9 }); skM.setColorAt(NS + DR.length - 1, C(JK[(DR.length*3) % JK.length])); } });
 pg.add(skM);
 const boardG = merge([[new THREE.BoxGeometry(1.0, .04, .26).translate(0, .02, 0), '#22262b'], [new THREE.BoxGeometry(.1, .42, .1).translate(-.14, .25, 0), '#2d3640'], [new THREE.BoxGeometry(.1, .42, .1).translate(.14, .25, 0), '#2d3640'], [new THREE.BoxGeometry(.18, .34, .3).translate(0, .6, 0), '#ffffff'], [new THREE.SphereGeometry(.09, 7, 5).translate(0, .85, 0), '#e9c6a5'], [new THREE.SphereGeometry(.1, 7, 4, 0, 6.3, 0, 1.6).translate(0, .87, 0), '#ffffff']]);
 const NB = runs.length ? 60 : 0, sbM = new THREE.InstancedMesh(boardG, new THREE.MeshLambertMaterial({ vertexColors: true }), NB); sbM.castShadow = true;
 const SB = []; for (let i = 0; i < NB; i++) { const r = pickRun(); SB.push({ r, s: rr()*r.len, v: 1.7 + rr()*1.2, ph: rr()*6.28, f: .6 + rr()*.5 }); sbM.setColorAt(i, C(JK[(i*5 + 3) % JK.length])); }
 pg.add(sbM);
 /* children sledging on gentle slopes near the resort */
 const gentle = runs.filter(r => r.d === 'novice' || r.d === 'easy');
 const sledG = merge([[new THREE.BoxGeometry(.6, .06, .32).translate(0, .1, 0), '#b5532f'], [new THREE.BoxGeometry(.6, .04, .04).translate(0, .03, .13), '#555'], [new THREE.BoxGeometry(.6, .04, .04).translate(0, .03, -.13), '#555'], [new THREE.BoxGeometry(.2, .24, .2).translate(-.05, .27, 0), '#ffffff'], [new THREE.SphereGeometry(.075, 7, 5).translate(-.05, .46, 0), '#e9c6a5'], [new THREE.ConeGeometry(.08, .14, 7).translate(-.05, .56, 0), '#c0392b']]);
 const NL = gentle.length ? 26 : 0, slM = new THREE.InstancedMesh(sledG, new THREE.MeshLambertMaterial({ vertexColors: true }), NL);
 const SL = []; for (let i = 0; i < NL; i++) { const r = gentle[i % gentle.length], st0 = Math.max(0, r.len - 14 - rr()*18); SL.push({ r, a: st0, s: st0 + rr()*12, v: .9 + rr()*.7, side: (rr() - .5)*1.6*r.w, wait: 0 }); slM.setColorAt(i, C(JK[(i*3 + 1) % JK.length])); }
 pg.add(slM);
 /* snow groomers on the pistes and snow ploughs on the roads, ping-pong along their routes */
 const groomG = merge([[new THREE.BoxGeometry(1.1, .32, .2).translate(0, .16, .3), '#2b2b2b'], [new THREE.BoxGeometry(1.1, .32, .2).translate(0, .16, -.3), '#2b2b2b'], [new THREE.BoxGeometry(.9, .28, .6).translate(-.05, .42, 0), '#e5541f'], [new THREE.BoxGeometry(.38, .3, .52).translate(.18, .7, 0), '#e5541f'], [new THREE.BoxGeometry(.34, .16, .5).translate(.2, .73, 0), '#2a3a4a'], [new THREE.BoxGeometry(.12, .3, 1.0).translate(.68, .18, 0), '#d0d3d6'], [new THREE.BoxGeometry(.3, .08, .9).translate(-.66, .1, 0), '#888']]);
 const plowG = merge([[new THREE.BoxGeometry(.5, .45, .5).translate(.45, .42, 0), '#f39c12'], [new THREE.BoxGeometry(.3, .2, .46).translate(.5, .55, 0), '#2a3a4a'], [new THREE.BoxGeometry(.95, .4, .55).translate(-.3, .42, 0), '#f39c12'], [new THREE.BoxGeometry(.1, .3, .9).translate(.82, .2, 0), '#c0c4c8'], ...[-.55, -.15, .4].flatMap(x => [[new THREE.CylinderGeometry(.13, .13, .62, 8).rotateX(Math.PI/2).translate(x, .13, 0), '#1b1b1b']]), [new THREE.BoxGeometry(.12, .06, .3).translate(.45, .68, 0), '#ffb000']]);
 const route = (p) => { const Lc = [0]; for (let k = 1; k < p.length; k++) Lc.push(Lc[k-1] + Math.hypot(p[k][0]-p[k-1][0], p[k][1]-p[k-1][1])); return { p, Lc, len: Lc[Lc.length-1] }; };
 const along = (r, s) => { const p = r.p; let j = 1; while (j < p.length - 1 && r.Lc[j] < s) j++; const a = p[j-1], b = p[j], f = Math.max(0, Math.min(1, (s - r.Lc[j-1]) / Math.max(.001, r.Lc[j] - r.Lc[j-1]))); return [a[0] + (b[0]-a[0])*f, a[1] + (b[1]-a[1])*f, Math.atan2(b[1]-a[1], b[0]-a[0])]; };
 const VE = [];
 runs.slice().sort((a, b) => b.len - a.len).slice(0, 4).forEach((r, i) => VE.push({ r, s: r.len*i/4, v: .8, g: 1, m: 0 }));
 paved.map(r => route(r.p)).sort((a, b) => b.len - a.len).slice(0, 3).forEach((r, i) => VE.push({ r, s: r.len*(.2 + i*.3), v: 1.6, g: 0, m: 1 }));
 const grM = new THREE.InstancedMesh(groomG, new THREE.MeshLambertMaterial({ vertexColors: true }), VE.filter(q => q.g).length), plM = new THREE.InstancedMesh(plowG, new THREE.MeshLambertMaterial({ vertexColors: true }), VE.filter(q => !q.g).length);
 grM.castShadow = plM.castShadow = true; pg.add(grM, plM);
 const vlG = new THREE.BufferGeometry(); vlG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(VE.length*6), 3)); const vLights = new THREE.Points(vlG, carLM); vLights.frustumCulled = false; pg.add(vLights);
 /* Snezhanka TV tower */
 const tw = PAMP.key === 'pamporovo' ? (PAMP.named.find(n => n[2] === 'tower') || PAMP.named.find(n => n[2] === 'peak' && n[5] > 1900)) : null;
 if (tw) { const ty = pampH(tw[0], tw[1]); const tower = new THREE.Mesh(merge([[new THREE.CylinderGeometry(.55, 1.1, 10, 12).translate(0, 5, 0), '#e6e8ea'], [new THREE.CylinderGeometry(1.5, 1.2, 1.3, 14).translate(0, 10.2, 0), '#c9cdd2'], [new THREE.CylinderGeometry(1.65, 1.65, .25, 14).translate(0, 11, 0), '#9aa3ad'], [new THREE.CylinderGeometry(.35, .5, 2.4, 8).translate(0, 12.3, 0), '#e6e8ea'], [new THREE.CylinderGeometry(.08, .14, 3.4, 6).translate(0, 15.2, 0), '#d0352b'], [new THREE.CylinderGeometry(.09, .09, .6, 6).translate(0, 14, 0), '#ffffff']]), new THREE.MeshLambertMaterial({ vertexColors: true }));
  tower.position.set(tw[0], ty - .2, tw[1]); tower.castShadow = true; pg.add(tower); }
 /* night lighting: floodlight poles along the pistes, lights at lift stations, red beacon on the tower, softly lit snow */
 { const PLMP = [], PPOL = [];
  pistes.forEach((p, pi) => { let acc = 0, n = 0; for (let k = 1; k < p.p.length; k++) { const a = p.p[k-1], b = p.p[k], l = Math.hypot(b[0]-a[0], b[1]-a[1]); if (l < .01) continue;
   for (let s = (9 - acc % 9); s < l; s += 9) { const side = (n++ % 2 ? 1 : -1) * (p.w + .35), x = a[0] + (b[0]-a[0])*s/l - (b[1]-a[1])/l*side, z = a[1] + (b[1]-a[1])*s/l + (b[0]-a[0])/l*side, y = pampH(x, z); PPOL.push([x, y, z]); PLMP.push(x, y + 1.75, z); } acc += l; } });
  STA.forEach(q => PLMP.push(q[0], q[1] + 1.2, q[2]));
  if (tw) { const ty = pampH(tw[0], tw[1]); PLMP.push(tw[0], ty + 16.6, tw[1], tw[0], ty + 11.2, tw[1] + 1.6, tw[0], ty + 11.2, tw[1] - 1.6); }
  const poleM = new THREE.InstancedMesh(new THREE.CylinderGeometry(.035, .05, 1.75, 5).translate(0, .87, 0), new THREE.MeshLambertMaterial({ color: '#59606a' }), Math.max(1, PPOL.length));
  PPOL.forEach((q, i) => { M.position.set(q[0], q[1] - .05, q[2]); M.rotation.set(0, 0, 0); M.scale.set(1, 1, 1); M.updateMatrix(); poleM.setMatrixAt(i, M.matrix); }); pg.add(poleM);
  const plG = new THREE.BufferGeometry(); plG.setAttribute('position', new THREE.Float32BufferAttribute(PLMP, 3)); const pl = new THREE.Points(plG, lampM); pl.frustumCulled = false; pg.add(pl);
  ROADMATS.push(pisteMesh.material, roadM.material); }
 /* labels for named lifts and pistes */
 const PL = [], seen = new Set();
 const addL = (x, z, n, ne, col, kind) => { const b = document.createElement('div'); b.className = 'plbl'; b.innerHTML = `<i style="background:${col}"></i><span></span>`; $('labels').appendChild(b); PL.push({ x, z, y: pampH(x, z) + 1.2, n, ne, el: b, kind }); };
 pistes.forEach(p => { if (!p.n || seen.has(p.n)) return; seen.add(p.n); const q = p.p[Math.floor(p.p.length/2)]; addL(q[0], q[1], p.n, p.ne, PCOL[p.d] || '#2f6fd6', 'p'); });
 LIFTS.forEach(L => { if (!L.n) return; const q = at(L, L.len*.55, 0); addL(q[0], q[2], L.n, L.ne, '#566573', 'l'); });
 PAMP.named.filter(n => n[2] === 'peak' && n[5]).forEach(n => addL(n[0], n[1], n[3] + ` ${n[5]} m`, n[4] ? n[4] + ` ${n[5]} m` : '', '#455a64', 'k'));
 const relabel = () => PL.forEach(l => { l.el.lastChild.textContent = bgName(l.n, l.ne); });
 PAMP.named.filter(n => n[2] === 'alpine_hut' || n[2] === 'lake' || n[2] === 'waterfall' || n[2] === 'town').forEach(n => addL(n[0], n[1], n[3], n[4], n[2] === 'alpine_hut' ? '#6d8b3a' : n[2] === 'town' ? '#14202e' : '#1f9bd1', 'k'));
 relabel();
 /* hikers on the paths all year round (with poles; in winter they are snowshoers) */
 const hikeR = tracks.map(r => { const Lc = [0]; for (let k = 1; k < r.p.length; k++) Lc.push(Lc[k-1] + Math.hypot(r.p[k][0]-r.p[k-1][0], r.p[k][1]-r.p[k-1][1])); return { p: r.p, Lc, len: Lc[Lc.length-1] }; }).filter(r => r.len > 20);
 const hikeTot = hikeR.reduce((a, r) => a + r.len, 0), HK = [];
 if (hikeR.length) for (let i = 0; i < Math.min(90, Math.round(hikeTot/60)); i++) { let x = rr()*hikeTot, r = hikeR[0]; for (const q of hikeR) { x -= q.len; if (x <= 0) { r = q; break; } } HK.push({ r, s: rr()*r.len, v: (.35 + rr()*.2) * (rr() < .5 ? 1 : -1), ph: rr()*6 }); }
 const hikerG = merge([[new THREE.BoxGeometry(.13, .42, .09).translate(0, .21, .07), '#3a3f4a'], [new THREE.BoxGeometry(.13, .42, .09).translate(0, .21, -.07), '#3a3f4a'], [new THREE.BoxGeometry(.2, .42, .32).translate(0, .62, 0), '#ffffff'], [new THREE.BoxGeometry(.14, .34, .26).translate(-.17, .66, 0), '#5d4037'], [new THREE.SphereGeometry(.1, 7, 5).translate(0, .92, 0), '#e9c6a5'], [new THREE.SphereGeometry(.105, 7, 4, 0, 6.3, 0, 1.5).translate(0, .95, 0), '#c0392b'], [new THREE.CylinderGeometry(.012, .012, .8, 4).rotateZ(.25).translate(.2, .4, .2), '#222'], [new THREE.CylinderGeometry(.012, .012, .8, 4).rotateZ(.25).translate(.2, .4, -.2), '#222']]);
 const hkM = new THREE.InstancedMesh(hikerG, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, HK.length)); HK.forEach((h, i) => hkM.setColorAt(i, C(JK[(i*3) % JK.length]))); hkM.castShadow = true; hkM.frustumCulled = false; pg.add(hkM);
 /* islands far from the main map get a skirt of surrounding mountains */
 let skirt = null, skG = null;
 if (PAMP.island && !BGC && window._noBG) { skG = new THREE.PlaneGeometry(PW + 1400, PD + 1400, 44, 44); skG.rotateX(-Math.PI/2); skG.translate(D.x0 + PW/2, 0, D.z0 + PD/2); const sp_ = skG.attributes.position; let mean = 0; for (let i = 0; i < ptp.count; i += 37) mean += ptp.getY(i); mean /= Math.ceil(ptp.count/37);
  for (let i = 0; i < sp_.count; i++) { const x = sp_.getX(i), z = sp_.getZ(i), cx = Math.min(D.x0 + PW, Math.max(D.x0, x)), cz = Math.min(D.z0 + PD, Math.max(D.z0, z)), d = Math.hypot(x - cx, z - cz), e = pampH(cx, cz); sp_.setY(i, d === 0 ? e - 14 : e + (mean*.8 - e)*sm(0, 700, d) + sm(0, 200, d)*12*(ridge(x*.6, z*.6) - .9)); }
  skG.computeVertexNormals(); skG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sp_.count*3), 3)); skirt = new THREE.Mesh(skG, lowpoly(30)); pg.add(skirt); }
 /* colours by season */
 PSTEP.paint = (P, snowMain) => {
  const snow = st.season === 'zima' || st.weather === 'snih' ? 1 : st.season === 'jaro' ? .8 : 0; PSTEP.snow = snow;
  const col = ptg.attributes.color, tn = ptg.attributes.normal, c = new THREE.Color();
  for (let i = 0; i < ptp.count; i++) { const x = ptp.getX(i), z = ptp.getZ(i), h = ptp.getY(i), ny = tn.getY(i), m = h/VEX*10 + 160, k = gi(x, z), op = k >= 0 && gPiste[k];
   c.copy(P.mtn).lerp(P.hill, op ? .7 : sm(TLINE - 80, TLINE + 20, m)*.6); if (m > TLINE + 150) c.lerp(rock, sm(TLINE + 150, TLINE + 500, m)*.7); c.lerp(rock, sm(.85, .62, ny)*.6);
   if (snow) c.lerp(snowC, snow * (op ? 1 : .92) * (.6 + .4*sm(.6, .85, ny)));
   c.multiplyScalar(.88 + .14*ny); col.setXYZ(i, c.r, c.g, c.b); }
  col.needsUpdate = true;
  const pc = pisteMesh.geometry.attributes.color, base = snow ? C('#f7f9fb') : P.hill.clone().lerp(C('#c9d98f'), .25);
  for (let i = 0; i < pc.count; i++) { c.r = pisteTint[i*3]; c.g = pisteTint[i*3+1]; c.b = pisteTint[i*3+2]; c.lerp(base, snow ? .86 : .8); pc.setXYZ(i, c.r, c.g, c.b); } pc.needsUpdate = true;
  lineMesh.visible = true; roadM.material.color.set(snow ? '#b9bec9' : '#7a8099'); trackM.material.color.set(snow ? '#e8ecf0' : '#d9c9a4');
  const rc = rg.attributes.color; for (let i = 0; i < rc.count; i++) { c.set(roofCols[RB[i]]); if (snow) c.lerp(snowC, .85); rc.setXYZ(i, c.r, c.g, c.b); } rc.needsUpdate = true;
  TR.forEach((t, i) => { c.set(t[4] < .2 ? '#2a4f30' : t[4] < .6 ? '#2f5a35' : '#38663c'); if (snow) c.lerp(snowC, .42*snow); trM.setColorAt(i, c); }); trM.instanceColor.needsUpdate = true;
  if (skirt) { const sc = skG.attributes.color, sp_ = skG.attributes.position; for (let i = 0; i < sp_.count; i++) { const mm = sp_.getY(i)/VEX*10 + 160; c.copy(P.mtn).lerp(rock, sm(TLINE, TLINE + 400, mm)*.6); if (snow) c.lerp(snowC, snow*.85); sc.setXYZ(i, c.r, c.g, c.b); } sc.needsUpdate = true; }
  skM.count = snow > .5 ? NS + ND : 0; sbM.count = snow > .5 ? NB : 0; slM.count = snow > .5 ? NL : 0; grM.visible = plM.visible = vLights.visible = snow > .5;
 };
 const PC = new THREE.Vector3(D.x0 + PW/2, 200, D.z0 + PD/2);
 PSTEP.step = (dt, et) => {
  const tg = controls.target, dc = Math.hypot(camera.position.x - PC.x, camera.position.z - PC.z);
  pg.visible = dc < 3800; const active = Math.hypot(tg.x - PC.x, tg.z - PC.z) < Math.max(700, Math.hypot(PW, PD)*.6) && camera.position.distanceTo(tg) < 900;
  const W = innerWidth, Hh = innerHeight, d0 = camera.position.distanceTo(tg);
  PL.forEach(l => { v.set(l.x, l.y, l.z); const d = v.distanceTo(camera.position); v.project(camera); const vis = active && v.z < 1 && d < (l.kind === 'p' ? 260 : 380) && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05; l.el.style.display = vis ? 'flex' : 'none'; if (vis) l.el.style.transform = `translate(${(v.x*.5+.5)*W}px, ${(-v.y*.5+.5)*Hh}px) translate(-50%,-50%)`; });
  if (!active) return;
  { const day = sm(-.12, .25, Math.sin((st.time-6)/12*Math.PI)); hkM.count = Math.round(HK.length * (.15 + .85*day) * (st.weather === 'dest' || st.weather === 'snih' ? .4 : 1) * (PSTEP.snow ? .5 : 1));
   HK.forEach((h, i) => { if (i >= hkM.count) return; h.s += h.v*dt; if (h.s > h.r.len || h.s < 0) { h.v = -h.v; h.s = Math.max(0, Math.min(h.r.len, h.s)); } const p = h.r.p; let j = 1; while (j < p.length - 1 && h.r.Lc[j] < h.s) j++; const a = p[j-1], b = p[j], f = (h.s - h.r.Lc[j-1]) / Math.max(.001, h.r.Lc[j] - h.r.Lc[j-1]), x = a[0] + (b[0]-a[0])*f, z = a[1] + (b[1]-a[1])*f;
    M.position.set(x, pampH(x, z) + .05 + Math.abs(Math.sin(et*6 + h.ph))*.02, z); M.rotation.set(0, -Math.atan2((b[1]-a[1])*Math.sign(h.v), (b[0]-a[0])*Math.sign(h.v)), 0); M.scale.set(.6, .6, .6); M.updateMatrix(); hkM.setMatrixAt(i, M.matrix); }); hkM.instanceMatrix.needsUpdate = true; }
  CH.forEach((c, i) => { const L = LIFTS[c[0]]; c[1] = (c[1] + dt*1.1) % (2*L.len); const up = c[1] < L.len, s = up ? c[1] : 2*L.len - c[1], q = at(L, s, up ? .38 : -.38);
   M.position.set(q[0], q[1], q[2]); M.rotation.set(0, -q[3] + (up ? 0 : Math.PI) + Math.PI/2, 0); M.scale.set(1, 1, 1); M.updateMatrix(); chM.setMatrixAt(i, M.matrix);
   if (!(c[2] && (up || !PSTEP.snow))) M.scale.set(0, 0, 0), M.updateMatrix(); riM.setMatrixAt(i, M.matrix); });
  chM.instanceMatrix.needsUpdate = riM.instanceMatrix.needsUpdate = true;
  if (skM.count) {
   SK.forEach((k, i) => { k.s += k.v*dt; if (k.s >= k.r.len) { k.r = pickRun(); k.s = 0; } const r = k.r, p = r.p; let j = 1; while (j < p.length - 1 && r.Lc[j] < k.s) j++;
    const a = p[j-1], b = p[j], f = (k.s - r.Lc[j-1]) / Math.max(.001, r.Lc[j] - r.Lc[j-1]), dx = b[0]-a[0], dz = b[1]-a[1], l = Math.hypot(dx, dz) || 1, wob = Math.sin(et*k.f + k.ph), off = wob * r.w * .6;
    const x = a[0] + dx*f - dz/l*off, z = a[1] + dz*f + dx/l*off, sc = k.kid ? .62 : 1;
    M.position.set(x, pampH(x, z) + .04, z); M.rotation.set(0, -Math.atan2(dz, dx) + Math.cos(et*k.f + k.ph)*.55, wob*.25); M.scale.set(sc, sc, sc); M.updateMatrix(); skM.setMatrixAt(i, M.matrix); });
   DR.forEach((k, i) => { k.s = (k.s + dt*.9) % k.L.len; const q = at(k.L, k.s, .5); M.position.set(q[0], pampH(q[0], q[2]) + .04, q[2]); M.rotation.set(0, -q[3], 0); M.scale.set(1, 1, 1); M.updateMatrix(); skM.setMatrixAt(NS + i, M.matrix); });
   skM.instanceMatrix.needsUpdate = true;
   SB.forEach((k, i) => { k.s += k.v*dt; if (k.s >= k.r.len) { k.r = pickRun(); k.s = 0; } const q = along(k.r, k.s), wob = Math.sin(et*k.f + k.ph), off = wob*k.r.w*.75, a = q[2];
    const x = q[0] - Math.sin(a)*off, z = q[1] + Math.cos(a)*off; M.position.set(x, pampH(x, z) + .04, z); M.rotation.set(0, -a + Math.PI/2 + Math.cos(et*k.f + k.ph)*.5, wob*.3); M.scale.set(1, 1, 1); M.updateMatrix(); sbM.setMatrixAt(i, M.matrix); });
   sbM.instanceMatrix.needsUpdate = true;
   SL.forEach((k, i) => { if (k.wait > 0) k.wait -= dt; else { k.s += k.v*dt; if (k.s >= k.r.len) { k.s = k.a; k.wait = 1 + rr()*3; } } const q = along(k.r, k.s), a = q[2], x = q[0] - Math.sin(a)*k.side, z = q[1] + Math.cos(a)*k.side;
    M.position.set(x, pampH(x, z) + .03, z); M.rotation.set(0, -a, 0); M.scale.set(1, 1, 1); M.updateMatrix(); slM.setMatrixAt(i, M.matrix); });
   slM.instanceMatrix.needsUpdate = true;
   const la = vlG.attributes.position.array; let gi_ = 0, pi_ = 0;
   VE.forEach((k, i) => { k.s += k.v*dt; if (k.s > k.r.len || k.s < 0) { k.v = -k.v; k.s = Math.max(0, Math.min(k.r.len, k.s)); } const q = along(k.r, k.s), dir = k.v > 0 ? 0 : Math.PI, off = k.g ? 0 : .5*(k.v > 0 ? 1 : -1), a = q[2];
    const x = q[0] - Math.sin(a)*off, z = q[1] + Math.cos(a)*off, y = pampH(x, z) + .03, sc = k.g ? 1.25 : 1.1; M.position.set(x, y, z); M.rotation.set(0, -a + dir, 0); M.scale.set(sc, sc, sc); M.updateMatrix();
    (k.g ? grM : plM).setMatrixAt(k.g ? gi_++ : pi_++, M.matrix); const fx = Math.cos(a)*(k.v > 0 ? 1 : -1), fz = Math.sin(a)*(k.v > 0 ? 1 : -1); la[i*6] = x + fx*1; la[i*6+1] = y + .75; la[i*6+2] = z + fz*1; la[i*6+3] = x + fx*1; la[i*6+4] = y + .75; la[i*6+5] = z + fz*1 + .01; });
   grM.instanceMatrix.needsUpdate = plM.instanceMatrix.needsUpdate = vlG.attributes.position.needsUpdate = true;
  }
 };
 { const by = [0, 0, 0, 0]; runs.forEach(r => { by[r.d === 'novice' ? 0 : r.d === 'easy' || !r.d ? 1 : r.d === 'intermediate' ? 2 : 3] += r.len/100; }); let lo = 1e9, hi = -1e9; pistes.forEach(p => p.p.forEach(q => { const m = pampH(q[0], q[1])/VEX*10 + 160; lo = Math.min(lo, m); hi = Math.max(hi, m); }));
  PSTEP.stats = { by, km: by.reduce((a, b) => a + b, 0), lifts: LIFTS.length, lo: Math.round(lo/10)*10, hi: Math.round(hi/10)*10, trail: hikeTot/100 }; }
 PSTEP.on = true; PSTEP.relabel = relabel; PSTEP.pg = pg; PSTEP.PL = PL; PSTEP.R = PAMP; RESORTS.push(PSTEP); return PSTEP;
}
if (PAMP) { PAMP.key = 'pamporovo'; buildResort(PAMP); }
if (CHEP) { CHEP.key = 'chepelare'; buildResort(CHEP); }
window._pp = (P, snow) => { window._lastP2 = [P, snow]; RESORTS.forEach(r => r.paint(P, snow)); }; window._pstep = (dt, et) => RESORTS.forEach(r => r.step(dt, et)); window._prelabel = () => RESORTS.forEach(r => r.relabel());
/* other resorts load when you fly close */
const RLOAD = {};
async function loadResort(m){
 RLOAD[m.key] = 'loading';
 try { const r = await fetch('resorts/' + m.key + '.json'); if (!r.ok) throw 0; const R_ = await r.json(); if (RLOAD[m.key] !== 'loading') return;
  R_.key = m.key; R_.island = !!m.island; R_.dem.flat = true; PATCHES.unshift(R_.dem); if (window._provLower) window._provLower(m.key, true); const h = buildResort(R_); toFlat(h.pg); if (window._lastP2) h.paint(...window._lastP2); RLOAD[m.key] = h;
 } catch (e) { RLOAD[m.key] = null; }
}
function unloadResort(m){ const h = RLOAD[m.key]; RLOAD[m.key] = null; if (!h || h === 'loading') return; if (window._provLower) window._provLower(m.key, false); scene.remove(h.pg); h.pg.traverse(o => { if (o.geometry) o.geometry.dispose(); }); h.PL.forEach(l => l.el.remove()); const i = RESORTS.indexOf(h); if (i >= 0) RESORTS.splice(i, 1); const di = PATCHES.indexOf(h.R.dem); if (di >= 0) PATCHES.splice(di, 1); }
let rmTick = 1;
window._resMgr = (dt) => { rmTick += dt; if (rmTick < .5) return; rmTick = 0; const tg = controls.target, far = Math.max(0, camera.position.distanceTo(tg) - 700)*.5;
 RES_MAN.forEach(m => { const bx = m.bbox, d = Math.hypot(Math.max(bx[0] - tg.x, 0, tg.x - bx[1]), Math.max(bx[2] - tg.z, 0, tg.z - bx[3])) + far; if (d < 1100 && !RLOAD[m.key]) loadResort(m); else if (d > 2600 && RLOAD[m.key]) unloadResort(m); }); };
const inResBox = (x, z) => RES_MAN.some(m => x > m.bbox[0] - 200 && x < m.bbox[1] + 200 && z > m.bbox[2] - 200 && z < m.bbox[3] + 200);

/* ---------- Chirpan (Stara Zagora province): real OSM town, terrain, traffic and people ---------- */
const TOWNS = [];
function buildTown(T){
 const chirH = (x, z) => patchH(T.dem, x, z);
 { const L = LMK[T.key] || []; if (L.length) T.bld = T.bld.filter(b => !L.some(l => Math.hypot(b.p[0][0] - l.x, b.p[0][1] - l.z) < l.r)); }
 { const tp = T.named.find(n => n[2] === 'town' || n[2] === 'city'); const D0 = T.dem; T.cx = tp ? tp[0] : D0.x0 + (D0.nx-1)*D0.dx/2; T.cz = tp ? tp[1] : D0.z0 + (D0.nz-1)*D0.dx/2;
  const ds = T.bld.map(b => Math.hypot(b.p[0][0] - T.cx, b.p[0][1] - T.cz)).sort((a, b) => a - b); T.r = Math.max(120, ds[Math.floor(ds.length*.8)] || 175); }
 const TCX = T.cx, TCZ = T.cz, TR_ = T.r;
 const D = T.dem, PW = (D.nx - 1)*D.dx, PD = (D.nz - 1)*D.dx, cg = new THREE.Group(); scene.add(cg);
 const ctg = new THREE.PlaneGeometry(PW, PD, D.nx - 1, D.nz - 1); ctg.rotateX(-Math.PI/2); ctg.translate(D.x0 + PW/2, 0, D.z0 + PD/2);
 const ctp = ctg.attributes.position, SEA = T.dem.el.some(e => e <= 0); for (let i = 0; i < ctp.count; i++) { const y = chirH(ctp.getX(i), ctp.getZ(i)); ctp.setY(i, SEA && y <= -15.95 ? -19 : y); }
 ctg.computeVertexNormals(); ctg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ctp.count*3), 3));
 const cTer = new THREE.Mesh(ctg, lowpoly(5)); cTer.receiveShadow = true; cg.add(cTer);
 if (SEA) cg.add(new THREE.Mesh(new THREE.PlaneGeometry(PW, PD).rotateX(-Math.PI/2).translate(D.x0 + PW/2, -15.97, D.z0 + PD/2), new THREE.MeshPhongMaterial({ color: '#6fb1cf', shininess: 50 })));
 /* land use per terrain vertex (polygon test with bounding boxes) */
 const LU = T.lu.map(([k, p]) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; p.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }); return { k, p, b: [x0, x1, z0, z1] }; });
 const luAt = (x, z) => { for (const l of LU) if (x > l.b[0] && x < l.b[1] && z > l.b[2] && z < l.b[3] && pip(x, z, l.p)) return l.k; return ''; };
 const CLU = new Array(ctp.count); for (let i = 0; i < ctp.count; i++) CLU[i] = luAt(ctp.getX(i), ctp.getZ(i));
 const G = 2.5, GX = Math.ceil(PW/G) + 1, GZ = Math.ceil(PD/G) + 1, gBuilt = new Uint8Array(GX*GZ), gRoad = new Uint8Array(GX*GZ);
 const gi = (x, z) => { const i = Math.round((x - D.x0)/G), j = Math.round((z - D.z0)/G); return i < 0 || j < 0 || i >= GX || j >= GZ ? -1 : j*GX + i; };
 const segD2 = (px, pz, a, b) => { const dx = b[0]-a[0], dz = b[1]-a[1], l = dx*dx + dz*dz || 1, t = Math.max(0, Math.min(1, ((px-a[0])*dx + (pz-a[1])*dz)/l)); return Math.hypot(px - a[0] - dx*t, pz - a[1] - dz*t); };
 function stamp(arr, p, r){ for (let k = 1; k < p.length; k++) { const a = p[k-1], b = p[k];
  for (let j = Math.max(0, Math.floor((Math.min(a[1],b[1]) - r - D.z0)/G)); j <= Math.min(GZ-1, Math.ceil((Math.max(a[1],b[1]) + r - D.z0)/G)); j++) for (let i = Math.max(0, Math.floor((Math.min(a[0],b[0]) - r - D.x0)/G)); i <= Math.min(GX-1, Math.ceil((Math.max(a[0],b[0]) + r - D.x0)/G)); i++) if (segD2(D.x0 + i*G, D.z0 + j*G, a, b) < r) arr[j*GX + i] = 1; } }
 const RWD = { motorway: 1.1, motorway_link: .5, trunk: .9, primary: .8, secondary: .65, secondary_link: .45, tertiary: .55, unclassified: .42, residential: .4, living_street: .35, service: .26, pedestrian: .45, footway: .14, path: .12, track: .22, steps: .14, cycleway: .14 };
 T.roads.forEach(r => stamp(gRoad, r.p, (RWD[r.t] || .3) + .3));
 function ribbon(p, w, lift, cols){ const pts = []; for (let k = 1; k < p.length; k++) { const a = p[k-1], b = p[k], n = Math.max(1, Math.ceil(Math.hypot(b[0]-a[0], b[1]-a[1])/2)); for (let s = 0; s < n; s++) pts.push([a[0] + (b[0]-a[0])*s/n, a[1] + (b[1]-a[1])*s/n]); } pts.push(p[p.length-1]);
  const L = pts.map((q, k) => { const a = pts[Math.max(0, k-1)], b = pts[Math.min(pts.length-1, k+1)], dx = b[0]-a[0], dz = b[1]-a[1], l = Math.hypot(dx, dz) || 1; return [[q[0] - dz/l*w, q[1] + dx/l*w], [q[0] + dz/l*w, q[1] - dx/l*w]]; }), P = [], Cc = [];
  for (let k = 1; k < L.length; k++) { const [a0, a1] = L[k-1], [b0, b1] = L[k]; for (const q of [a0, a1, b1, a0, b1, b0]) { P.push(q[0], chirH(q[0], q[1]) + lift, q[1]); Cc.push(...cols); } } return [P, Cc]; }
 function ribbonMesh(list, mat){ const P = [], Cc = []; list.forEach(([pp, cc]) => { for (const v of pp) P.push(v); for (const v of cc) Cc.push(v); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; cg.add(m); return m; }
 const ribMat = (f) => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: f || -2, polygonOffsetUnits: f || -2 });
 const rc = (t) => C(t === 'motorway' || t === 'motorway_link' ? '#646a86' : t === 'track' || t === 'path' ? '#d9c9a4' : t === 'footway' || t === 'pedestrian' || t === 'steps' || t === 'cycleway' ? '#eadfc6' : '#7a8099');
 const roadsM = ribbonMesh(T.roads.map(r => { const c = rc(r.t); return ribbon(r.p, RWD[r.t] || .3, .05, [c.r, c.g, c.b]); }), ribMat(-2));
 ROADMATS.push(roadsM.material);
 const waterM = ribbonMesh(T.wl.map(w => ribbon(w.p, w.t === 'river' ? 1 : .45, .03, [.31, .53, .69])), ribMat(-3));
 const railM = ribbonMesh(T.rail.map(p => ribbon(p, .28, .07, [.36, .3, .26])), ribMat(-3));
 /* buildings: houses with red tiled hip roofs, blocks of flats with flat roofs and lit windows at night */
 const WP = [], WC = [], RP = [], RC = [], FL = [];
 const wallC = ['#efe6d6', '#e8dcc4', '#f2ead9', '#e0cfb1', '#d9c7a8', '#ece2cf'], roofC = ['#b5532f', '#5d6680', '#d9773f', '#6f7891'];
 T.bld.forEach((b, n) => {
  let p = b.p.slice(); if (p.length > 2 && p[0][0] === p[p.length-1][0] && p[0][1] === p[p.length-1][1]) p.pop(); if (p.length < 3) return;
  let A = 0, cx = 0, cz = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, gmin = 1e9;
  p.forEach((q, k) => { const r = p[(k+1) % p.length]; A += q[0]*r[1] - r[0]*q[1]; cx += q[0]; cz += q[1]; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); gmin = Math.min(gmin, chirH(q[0], q[1])); });
  A = Math.abs(A)/2; cx /= p.length; cz /= p.length; if (A < .25) return;
  for (let x = x0; x <= x1 + .1; x += G) for (let z = z0; z <= z1 + .1; z += G) { const k = gi(x, z); if (k >= 0) gBuilt[k] = 1; }
  const big = b.t === 'apartments' || A > 6, ind = ['hangar', 'industrial', 'warehouse', 'roof', 'supermarket', 'retail'].includes(b.t) || A > 14, church = b.t === 'church' || b.a === 'place_of_worship';
  const hsh = Math.abs(Math.sin(n*12.9898)*43758.5) % 1, lv = b.lv || (ind ? 2 : big ? (A > 9 ? 6 + Math.floor(hsh*3) : 4) : A > 2.2 ? 2 + Math.floor(hsh*2) : hsh < .35 ? 1 : 2);
  const y0 = gmin - .3, y1 = gmin + lv*.3 + (ind ? .4 : .15), wc = C(ind ? '#c9cdd2' : big ? (hsh < .5 ? '#e9e4da' : '#d8d2c4') : wallC[n % wallC.length]);
  p.forEach((q, k) => { const r = p[(k+1) % p.length]; for (const [x, y, z] of [[q[0], y0, q[1]], [r[0], y0, r[1]], [r[0], y1, r[1]], [q[0], y0, q[1]], [r[0], y1, r[1]], [q[0], y1, q[1]]]) { WP.push(x, y, z); WC.push(wc.r, wc.g, wc.b); } });
  if (big || ind) { FL.push([p, y1 + .02, ind ? '#9aa0a6' : '#8d9095']); }
  else { const rh = Math.min(x1 - x0, z1 - z0)*.32 + .12, ci = church ? 3 : n % 4; p.forEach((q, k) => { const r = p[(k+1) % p.length]; RP.push(q[0], y1, q[1], r[0], y1, r[1], cx, y1 + rh, cz); RC.push(ci, ci, ci); }); }
  if (church) { const tw = merge([[new THREE.BoxGeometry(.9, 2.2, .9).translate(0, 1.1, 0), '#f1ece2'], [new THREE.ConeGeometry(.7, 1.1, 4).rotateY(Math.PI/4).translate(0, 2.75, 0), '#6b4a3a'], [new THREE.BoxGeometry(.06, .5, .06).translate(0, 3.5, 0), '#d4af37'], [new THREE.BoxGeometry(.3, .06, .06).translate(0, 3.55, 0), '#d4af37']]);
   const m = new THREE.Mesh(tw, new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.set(x0 + .5, gmin + lv*.3, (z0 + z1)/2); m.castShadow = true; cg.add(m); }
 });
 const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(WP, 3)); wg.setAttribute('color', new THREE.Float32BufferAttribute(WC, 3)); wg.computeVertexNormals();
 const wm = winMat(.42, .3, true); wm.vertexColors = true; wm.side = THREE.DoubleSide; const walls = new THREE.Mesh(wg, wm); walls.castShadow = walls.receiveShadow = true; cg.add(walls);
 const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(RP, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(RP.length), 3)); rg.computeVertexNormals();
 const roofs = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); roofs.castShadow = true; cg.add(roofs);
 const FP = []; FL.forEach(([p, y]) => { const sh = new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, z))), g = new THREE.ShapeGeometry(sh), a = g.attributes.position; const idx = g.index ? g.index.array : null, n = idx ? idx.length : a.count; for (let i = 0; i < n; i++) { const k = idx ? idx[i] : i; FP.push(a.getX(k), y, a.getY(k)); } });
 const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(FP, 3)); fg.computeVertexNormals();
 const flats = new THREE.Mesh(fg, new THREE.MeshLambertMaterial({ color: '#8d9095', side: THREE.DoubleSide })); cg.add(flats);
 /* trees: parks, gardens between houses, street trees, woods */
 const TRS = []; let sd = 11; const rr = () => (sd = (sd*16807) % 2147483647) / 2147483647;
 for (let z = D.z0 + 2; z < D.z0 + PD - 2; z += 3.2) for (let x = D.x0 + 2; x < D.x0 + PW - 2; x += 3.2) {
  const px = x + (rr() - .5)*2.6, pz = z + (rr() - .5)*2.6, k = gi(px, pz); if (k < 0 || gBuilt[k] || gRoad[k]) continue;
  const lu = luAt(px, pz), town = Math.hypot(px - TCX, (pz - TCZ)*1.1) < TR_;
  const pr = lu === 'p' ? .75 : lu === 'w' ? .9 : lu === 'cm' ? .5 : lu === 'f' || lu === 'v' || lu === 's' || lu === 'i' ? 0 : town ? .3 : .05;
  if (rr() < pr) TRS.push([px, chirH(px, pz), pz, .55 + rr()*.5, rr()]); }
 const treeG = merge([[new THREE.CylinderGeometry(.06, .09, .7, 5).translate(0, .35, 0), '#6b4a2e'], [new THREE.SphereGeometry(.55, 7, 5).scale(1, 1.1, 1).translate(0, 1.1, 0), '#ffffff']]);
 const ctM = new THREE.InstancedMesh(treeG, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, TRS.length)); ctM.castShadow = true;
 TRS.forEach((t, i) => { M.position.set(t[0], t[1] - .05, t[2]); M.rotation.set(0, t[4]*6, 0); M.scale.set(t[3], t[3], t[3]); M.updateMatrix(); ctM.setMatrixAt(i, M.matrix); ctM.setColorAt(i, C('#5e8f3e')); }); cg.add(ctM);
 /* towns with few mapped buildings: fill residential areas with simple houses */
 if (T.bld.length < 1500) { const HSx = [];
  LU.filter(l => l.k === 'r').forEach(l => { for (let x = l.b[0]; x <= l.b[1]; x += 3.4) for (let z = l.b[2]; z <= l.b[3]; z += 3.4) { if (rr() < .4) continue; const px = x + (rr() - .5)*1.2, pz = z + (rr() - .5)*1.2, k = gi(px, pz); if (k < 0 || gBuilt[k] || gRoad[k] || !pip(px, pz, l.p)) continue; HSx.push([px, chirH(px, pz), pz, rr()*.4, .8 + rr()*.4, Math.floor(rr()*8)]); } });
  if (HSx.length) { const hg_ = merge([[new THREE.BoxGeometry(1.2, .75, .95).translate(0, .37, 0), '#ffffff'], [new THREE.BoxGeometry(1.22, .12, .04).translate(0, .45, .48), '#3a3f4a']]), rg_ = new THREE.ConeGeometry(.92, .62, 4).rotateY(Math.PI/4).scale(1, 1, .8).translate(0, 1.06, 0);
   const hm = new THREE.InstancedMesh(hg_, new THREE.MeshLambertMaterial({ vertexColors: true }), HSx.length), rm = new THREE.InstancedMesh(rg_, new THREE.MeshLambertMaterial(), HSx.length);
   HSx.forEach((h, i) => { M.position.set(h[0], h[1] - .15, h[2]); M.rotation.set(0, h[3], 0); M.scale.set(h[4], h[4], h[4]); M.updateMatrix(); hm.setMatrixAt(i, M.matrix); rm.setMatrixAt(i, M.matrix); hm.setColorAt(i, C(wallC[h[5] % wallC.length])); rm.setColorAt(i, C(roofC[h[5] % roofC.length])); });
   hm.castShadow = rm.castShadow = true; cg.add(hm, rm); } }
 (LMK[T.key] || []).forEach(l => { const W = '#e9e2d0', GR = '#5f8f7a', GO = '#d4af37', P = [], dome = (r, x, y, z, c) => P.push([new THREE.SphereGeometry(r, 10, 6, 0, 6.3, 0, 1.6).translate(x, y, z), c]), box = (w, h, d, x, y, z, c) => P.push([new THREE.BoxGeometry(w, h, d).translate(x, y, z), c]), cyl = (r, h, x, y, z, c, n) => P.push([new THREE.CylinderGeometry(r, r, h, n || 10).translate(x, y, z), c]);
  const cathedral = (wall, roof, big, small) => { box(4.6, 2.2, 6.4, 0, 1.1, 0, wall); box(6.4, 2, 3, 0, 1, .4, wall); box(4.8, .25, 6.6, 0, 2.3, 0, roof); box(6.6, .25, 3.2, 0, 2.1, .4, roof);
   cyl(1.5, 1.6, 0, 3.2, .4, wall, 12); dome(1.6, 0, 4, .4, big); box(.07, .7, .07, 0, 5.9, .4, GO); box(.36, .07, .07, 0, 6, .4, GO);
   box(1.5, 4.6, 1.5, 0, 2.3, -3.4, wall); cyl(.6, .7, 0, 4.95, -3.4, wall); dome(.72, 0, 5.3, -3.4, big); box(.06, .5, .06, 0, 6.2, -3.4, GO);
   [[-1.7, -1.3], [1.7, -1.3], [-1.7, 2.1], [1.7, 2.1]].forEach(([x, z]) => { cyl(.55, .7, x, 2.75, z, wall); dome(.62, x, 3.1, z, small); });
   cyl(1.2, 1.8, 0, .9, 3.5, wall); dome(1.2, 0, 1.8, 3.5, roof); };
  let sc = 1, rot = Math.PI/2;
  if (l.k === 'nevsky') cathedral(W, GR, GO, GR);
  else if (l.k === 'varnacat') { cathedral('#d9cdb8', '#7a8f8a', GO, '#9aa9a4'); sc = .62; }
  else if (l.k === 'shipka') { cathedral('#e8b9a8', '#3f7f5f', GO, GO); sc = .5; rot = 0; }
  else if (l.k === 'tsar') { box(1.5, 1.7, 2.6, 0, .85, 0, '#cdbfa8'); box(1.7, .3, 2.8, 0, 1.85, 0, '#a4472b'); box(.9, 3.4, .9, 0, 1.7, -1.8, '#cdbfa8'); P.push([new THREE.ConeGeometry(.8, .9, 4).rotateY(Math.PI/4).translate(0, 3.85, -1.8), '#a4472b']); cyl(.6, 1.2, 0, .6, 1.6, '#cdbfa8'); for (let a = 0; a < 9; a++) { const t = a/9*6.283, wx = Math.cos(t)*4.2, wz = Math.sin(t)*3.4; P.push([new THREE.BoxGeometry(2.6, .9, .35).rotateY(-t + Math.PI/2).translate(wx, .2, wz), '#9a917f']); } }
  else if (l.k === 'tower') { box(.9, 2, .9, 0, 1, 0, '#9a917f'); box(1.1, .3, 1.1, 0, 2.1, 0, '#8a8272'); [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]].forEach(([x, z]) => box(.25, .3, .25, x, 2.4, z, '#8a8272')); }
  const m = new THREE.Mesh(merge(P), new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.set(l.x, chirH(l.x, l.z) - .1, l.z); m.rotation.y = rot; m.scale.set(sc, sc, sc); m.castShadow = true; cg.add(m); });
 if (T.key === 'asenovgrad') { const fx = 1026, fz = 1730, fy = chirH(fx, fz);
  const fort = new THREE.Mesh(merge([[new THREE.CylinderGeometry(3.2, 4.6, 5, 7).translate(0, -2.2, 0), '#8d8a80'], [new THREE.BoxGeometry(1.5, 1.5, 3.4).translate(0, 1.05, 0), '#c9b79a'], [new THREE.BoxGeometry(1.6, .5, 3.5).translate(0, 2.05, 0), '#a85a3a'], [new THREE.CylinderGeometry(.62, .62, 1.3, 8).translate(0, 2.7, -.5), '#c9b79a'], [new THREE.SphereGeometry(.68, 8, 5, 0, 6.3, 0, 1.6).translate(0, 3.35, -.5), '#a85a3a'], [new THREE.BoxGeometry(.9, 2.6, .9).translate(0, 1.6, 1.9), '#c9b79a'], [new THREE.ConeGeometry(.75, .7, 4).rotateY(Math.PI/4).translate(0, 3.25, 1.9), '#a85a3a'], [new THREE.BoxGeometry(5.2, .9, .35).translate(0, .4, -2.6), '#9a917f'], [new THREE.BoxGeometry(.35, .9, 4.4).translate(2.5, .4, -.4), '#9a917f'], [new THREE.BoxGeometry(.7, 1.6, .7).translate(2.5, .8, -2.6), '#9a917f']]), new THREE.MeshLambertMaterial({ vertexColors: true }));
  fort.position.set(fx, fy + .3, fz); fort.rotation.y = .5; fort.scale.set(1.3, 1.3, 1.3); fort.castShadow = true; cg.add(fort); }
 makeProps(T.named, (x, z) => chirH(x, z) + .05, cg);
 /* street lamps along town streets */
 const LP = []; T.roads.forEach(r => { if (!['residential', 'tertiary', 'secondary', 'pedestrian', 'unclassified', 'living_street'].includes(r.t)) return; let acc = 0; for (let k = 1; k < r.p.length; k++) { const a = r.p[k-1], b = r.p[k], l = Math.hypot(b[0]-a[0], b[1]-a[1]); for (let s = (8 - acc % 8); s < l; s += 8) { const x = a[0] + (b[0]-a[0])*s/l + (b[1]-a[1])/l*.7, z = a[1] + (b[1]-a[1])*s/l - (b[0]-a[0])/l*.7; LP.push(x, chirH(x, z) + .9, z); } acc += l; } });
 const lampG = new THREE.BufferGeometry(); lampG.setAttribute('position', new THREE.Float32BufferAttribute(LP, 3)); cg.add(new THREE.Points(lampG, lampM));
 /* cars and people moving along the real streets */
 const route = (p) => { const L = [0]; for (let k = 1; k < p.length; k++) L.push(L[k-1] + Math.hypot(p[k][0]-p[k-1][0], p[k][1]-p[k-1][1])); return { p, L, len: L[L.length-1] }; };
 const along = (r, s) => { const p = r.p; let j = 1; while (j < p.length - 1 && r.L[j] < s) j++; const a = p[j-1], b = p[j], f = Math.max(0, Math.min(1, (s - r.L[j-1]) / Math.max(.001, r.L[j] - r.L[j-1]))); return [a[0] + (b[0]-a[0])*f, a[1] + (b[1]-a[1])*f, Math.atan2(b[1]-a[1], b[0]-a[0])]; };
 const carRoutes = T.roads.filter(r => ['motorway', 'secondary', 'tertiary', 'residential', 'unclassified'].includes(r.t)).map(r => Object.assign(route(r.p), { t: r.t })).filter(r => r.len > 15);
 const walkRoutes = T.roads.filter(r => ['footway', 'pedestrian', 'residential', 'living_street'].includes(r.t)).map(r => Object.assign(route(r.p), { t: r.t })).filter(r => r.len > 10 && Math.hypot(r.p[0][0] - TCX, r.p[0][1] - TCZ) < TR_*1.25);
 const cg2 = merge([[new THREE.BoxGeometry(2.0, .5, .9).translate(0, .4, 0), '#ffffff'], [new THREE.BoxGeometry(1.1, .4, .82).translate(-.15, .82, 0), '#2a3540'], ...[[.65, .45], [.65, -.45], [-.65, .45], [-.65, -.45]].map(([a, b]) => [new THREE.CylinderGeometry(.2, .2, .12, 8).rotateX(Math.PI/2).translate(a, .2, b), '#111'])]);
 const CARS = []; carRoutes.forEach(r => { const n = r.t === 'motorway' ? Math.ceil(r.len/40) : r.t === 'residential' ? (rr() < .5 ? 1 : 0) : Math.ceil(r.len/60); for (let i = 0; i < n; i++) CARS.push({ r, s: rr()*r.len, v: (r.t === 'motorway' ? 9 : r.t === 'residential' ? 2.2 : 4) * (rr() < .5 ? 1 : -1) }); });
 const CC = ['#c0392b', '#ecf0f1', '#2c3e50', '#7f8c8d', '#2980b9', '#f1c40f', '#27ae60', '#bdc3c7', '#8e44ad'];
 const ccM = new THREE.InstancedMesh(cg2, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, CARS.length)); CARS.forEach((c, i) => ccM.setColorAt(i, C(CC[i % CC.length]))); ccM.castShadow = true; cg.add(ccM);
 const clG = new THREE.BufferGeometry(); clG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(CARS.length*3), 3)); const cLights = new THREE.Points(clG, carLM); cLights.frustumCulled = false; cg.add(cLights);
 const pedG = merge([[new THREE.BoxGeometry(.13, .42, .09).translate(0, .21, .07), '#2d3640'], [new THREE.BoxGeometry(.13, .42, .09).translate(0, .21, -.07), '#2d3640'], [new THREE.BoxGeometry(.2, .42, .32).translate(0, .62, 0), '#ffffff'], [new THREE.SphereGeometry(.1, 7, 5).translate(0, .92, 0), '#e9c6a5']]);
 const PEDS = []; walkRoutes.forEach(r => { const n = r.t === 'pedestrian' ? 8 : r.t === 'footway' ? 2 : 1; for (let i = 0; i < n; i++) PEDS.push({ r, s: rr()*r.len, v: (.3 + rr()*.2) * (rr() < .5 ? 1 : -1), side: (rr() - .5)*(RWD[r.t] || .4)*2 + (r.t === 'residential' ? (rr() < .5 ? .55 : -.55) : 0), kid: rr() < .2, ph: rr()*6 }); });
 const cpM = new THREE.InstancedMesh(pedG, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, PEDS.length)); PEDS.forEach((p, i) => cpM.setColorAt(i, C(CC[(i*7) % CC.length]))); cpM.castShadow = true; cg.add(cpM);
 /* train on the railway */
 const railR = T.rail.map(route).sort((a, b) => b.len - a.len)[0];
 const trainG = merge([[new THREE.BoxGeometry(3.4, .9, .8).translate(0, .75, 0), '#2e7d4f'], [new THREE.BoxGeometry(3.4, .12, .82).translate(0, 1.25, 0), '#d9d9d9'], [new THREE.BoxGeometry(3.42, .25, .84).translate(0, .85, 0), '#e8e2c8']]);
 const trM = new THREE.InstancedMesh(trainG, new THREE.MeshLambertMaterial({ vertexColors: true }), 4); trM.castShadow = true; cg.add(trM); const TRN = { s: 0, v: 5 };
 /* labels for the named places */
 const CL = [], MINOR = ['restaurant', 'cafe', 'bar', 'pub', 'fast_food', 'hotel', 'guest_house', 'bakery', 'ice_cream', 'pharmacy', 'cinema', 'fountain', 'viewpoint', 'artwork', 'archaeological_site', 'castle', 'ruins', 'monastery', 'townhall', 'university', 'stadium', 'sports_centre', 'swimming_pool', 'playground'], KEEP = [...MINOR, 'museum', 'place_of_worship', 'monument', 'memorial', 'community_centre', 'park', 'marketplace', 'theatre', 'hospital', 'school', 'town', 'attraction', 'arts_centre', 'library'];
 const lc = { restaurant: '#d35400', fast_food: '#d35400', cafe: '#8d6e63', bar: '#8e1b4a', pub: '#8e1b4a', bakery: '#c59d5f', ice_cream: '#e8589a', hotel: '#00838f', guest_house: '#00838f', castle: '#a04000', ruins: '#a04000', archaeological_site: '#a04000', monastery: '#8e44ad', viewpoint: '#16a085', museum: '#b9770e', place_of_worship: '#8e44ad', monument: '#7f8c8d', memorial: '#7f8c8d', community_centre: '#2e86c1', park: '#27ae60', marketplace: '#d35400', school: '#5d6d7e', hospital: '#c0392b', town: '#14202e' };
 const seenC = new Set(); T.named.forEach(n => { if (!KEEP.includes(n[2]) || seenC.has(n[3])) return; seenC.add(n[3]); const b = document.createElement('div'); b.className = 'plbl'; b.innerHTML = `<i style="background:${lc[n[2]] || '#566573'}"></i><span></span>`; $('labels').appendChild(b); CL.push({ x: n[0], z: n[1], y: chirH(n[0], n[1]) + 1.6, n: n[3], ne: n[4], el: b, town: n[2] === 'town' || n[2] === 'city', minor: ['restaurant', 'cafe', 'bar', 'pub', 'fast_food', 'hotel', 'guest_house', 'bakery', 'ice_cream', 'pharmacy', 'playground'].includes(n[2]) }); });
 const relabel = () => CL.forEach(l => { l.el.lastChild.textContent = bgName(l.n, l.ne); }); relabel();
 const paintT = (P, snow) => {
  const col = ctg.attributes.color, tn = ctg.attributes.normal, c = new THREE.Color(), S = st.season;
  const LC = { f: P.field, v: { jaro:'#7fa04f', leto:'#6f8c45', podzim:'#a87e3a', zima:'#8f846a' }[S], o: { jaro:'#8fbf6a', leto:'#6f9a48', podzim:'#a8823e', zima:'#8f8a73' }[S], p: '#6fa84f', s: '#6fa84f', cm: '#7f9a6a', g: P.grass, w: '#4a6a36', r: '#cfc5ae', i: '#b8b2a5', c: '#c9c2b2' };
  for (let i = 0; i < ctp.count; i++) { const x = ctp.getX(i), z = ctp.getZ(i), k = CLU[i], r = Math.hypot(x - TCX, (z - TCZ)*1.1);
   const fh = Math.abs(Math.sin(Math.floor(x/30)*12.9898 + Math.floor((z + x*.2)/22)*78.233)*43758.5) % 1;
   if (k === 'f' || (!k && r > TR_*1.15)) c.copy(P.field[Math.floor(fh*4)]); else if (k && LC[k]) c.set(LC[k]); else c.copy(P.grass).lerp(urban, sm(TR_*1.5, TR_*.7, r)*.7);
   if (snow) c.lerp(snowC, snow*.85); c.multiplyScalar(.9 + .12*tn.getY(i)); col.setXYZ(i, c.r, c.g, c.b); }
  col.needsUpdate = true;
  const rca = rg.attributes.color; for (let i = 0; i < rca.count; i++) { c.set(roofC[RC[i]]); if (snow) c.lerp(snowC, .88); rca.setXYZ(i, c.r, c.g, c.b); } rca.needsUpdate = true;
  flats.material.color.set(snow ? '#eef1f4' : '#8d9095');
  TRS.forEach((t, i) => { c.copy(C(S === 'zima' ? '#6b5a46' : S === 'podzim' ? (t[4] < .5 ? '#d98a2b' : '#c2552d') : S === 'jaro' ? (t[4] < .2 ? '#f2c4d6' : '#7cbf55') : (t[4] < .5 ? '#4f8a3a' : '#6a9e43'))); if (snow) c.lerp(snowC, .5); ctM.setColorAt(i, c); }); ctM.instanceColor.needsUpdate = true;
 };
 const CPC = { x: D.x0 + PW/2, z: D.z0 + PD/2 };
 const stepT = (dt, et) => {
  const tg = controls.target, dc = Math.hypot(camera.position.x - CPC.x, camera.position.z - CPC.z); cg.visible = dc < 3800;
  const active = Math.hypot(tg.x - CPC.x, tg.z - CPC.z) < Math.max(600, PW*.6) && camera.position.distanceTo(tg) < 800, W = innerWidth, Hh = innerHeight;
  CL.forEach(l => { v.set(l.x, l.y, l.z); const d = v.distanceTo(camera.position); v.project(camera); const vis = active && v.z < 1 && d < (l.town ? 700 : l.minor ? 90 : 260) && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05; l.el.style.display = vis ? 'flex' : 'none'; if (vis) l.el.style.transform = `translate(${(v.x*.5+.5)*W}px, ${(-v.y*.5+.5)*Hh}px) translate(-50%,-50%)`; });
  if (!active) return;
  const la = clG.attributes.position.array;
  CARS.forEach((c, i) => { c.s += c.v*dt; if (c.s > c.r.len || c.s < 0) { c.v = -c.v; c.s = Math.max(0, Math.min(c.r.len, c.s)); } const q = along(c.r, c.s), a = q[2], sg = Math.sign(c.v), off = (RWD[c.r.t] || .4)*.45*sg, x = q[0] - Math.sin(a)*off, z = q[1] + Math.cos(a)*off, y = chirH(x, z) + .06;
   M.position.set(x, y, z); M.rotation.set(0, -a + (sg < 0 ? Math.PI : 0), 0); M.scale.set(.32, .32, .32); M.updateMatrix(); ccM.setMatrixAt(i, M.matrix); la[i*3] = x + Math.cos(a)*sg*.35; la[i*3+1] = y + .15; la[i*3+2] = z + Math.sin(a)*sg*.35; });
  ccM.instanceMatrix.needsUpdate = clG.attributes.position.needsUpdate = true;
  const day = sm(-.12, .25, Math.sin((st.time-6)/12*Math.PI)); cpM.count = Math.round(PEDS.length * Math.min(1, (.2 + .8*day) * (st.weather === 'dest' || st.weather === 'snih' ? .45 : 1)));
  PEDS.forEach((p, i) => { if (i >= cpM.count) return; p.s += p.v*dt; if (p.s > p.r.len || p.s < 0) { p.v = -p.v; p.s = Math.max(0, Math.min(p.r.len, p.s)); } const q = along(p.r, p.s), a = q[2], x = q[0] - Math.sin(a)*p.side, z = q[1] + Math.cos(a)*p.side, s = p.kid ? .36 : .55;
   M.position.set(x, chirH(x, z) + .06 + Math.abs(Math.sin(et*7 + p.ph))*.02, z); M.rotation.set(0, -a + (p.v < 0 ? Math.PI : 0), 0); M.scale.set(s, s, s); M.updateMatrix(); cpM.setMatrixAt(i, M.matrix); });
  cpM.instanceMatrix.needsUpdate = true;
  if (railR) { TRN.s += TRN.v*dt; if (TRN.s > railR.len + 60 || TRN.s < -60) TRN.v = -TRN.v; for (let k = 0; k < 4; k++) { const s = TRN.s - k*3.6*Math.sign(TRN.v), q = along(railR, Math.max(0, Math.min(railR.len, s))); M.position.set(q[0], chirH(q[0], q[1]) + .07, q[1]); M.rotation.set(0, -q[2], 0); M.scale.set(1, 1, 1); M.updateMatrix(); if (s < 0 || s > railR.len) { M.scale.set(0, 0, 0); M.updateMatrix(); } trM.setMatrixAt(k, M.matrix); } trM.instanceMatrix.needsUpdate = true; }
 };
 const hT = { T, paint: paintT, step: stepT, relabel, cg, CL, mats: [roadsM.material] }; TOWNS.push(hT); return hT;
}
/* towns are built when you fly close and removed again when you leave, to keep the map fast */
const TLOAD = {}, HSAVE = {};
function horizLower(m, on){ const b = m.bbox; if (on) { const sv = []; for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), z = hp.getZ(i); if (x > b[0] - 90 && x < b[1] + 90 && z > b[2] - 90 && z < b[3] + 90) { sv.push([i, hp.getY(i)]); hp.setY(i, hp.getY(i) - 45); } } HSAVE[m.key] = sv; } else (HSAVE[m.key] || []).forEach(([i, y]) => hp.setY(i, y)); hp.needsUpdate = true; }
async function loadTown(m){
 TLOAD[m.key] = 'loading';
 try { const r = await fetch('towns/' + m.key + '.json'); if (!r.ok) throw 0; const T = await r.json(); if (TLOAD[m.key] !== 'loading') return;
  installTown(m, T);
 } catch (e) { TLOAD[m.key] = null; }
}
function installTown(m, T){
 {
  T.key = m.key; PATCHES.unshift(T.dem); if (window._provLower) window._provLower(m.key, true); horizLower(m, true);
  const h = buildTown(T);
  if (m.island && BGC) { const BASE = m.base || BGC.dem; const b = m.bbox, ax = [], az = [], M_ = 140, st_ = 20; const axis = (a0, a1, out) => { for (let v = a0 - M_; v < a0 - .01; v += st_) out.push(v); const n = Math.max(1, Math.round((a1 - a0)/st_)); for (let k = 0; k <= n; k++) out.push(a0 + (a1 - a0)*k/n); for (let v = a1 + st_; v < a1 + M_ + .01; v += st_) out.push(v); };
   axis(b[0], b[1], ax); axis(b[2], b[3], az); const AP = [], hy = (x, z) => { const cx = Math.min(b[1] - .01, Math.max(b[0] + .01, x)), cz = Math.min(b[3] - .01, Math.max(b[2] + .01, z)), d = Math.hypot(x - cx, z - cz), e = patchH(T.dem, cx, cz), c = triH(BASE, x, z); if (c <= -15.95 && e <= -15.95) return -17; const t = sm(0, 40, d); return e + (c - e)*t + .25*t; };
   const inn = (x, z) => x > b[0] - .01 && x < b[1] + .01 && z > b[2] - .01 && z < b[3] + .01;
   for (let i = 0; i < ax.length - 1; i++) for (let j = 0; j < az.length - 1; j++) { const x0 = ax[i], x1 = ax[i+1], z0 = az[j], z1 = az[j+1]; if (inn(x0, z0) && inn(x1, z1)) continue; const q = [[x0, z0], [x0, z1], [x1, z0], [x1, z0], [x0, z1], [x1, z1]]; q.forEach(([x, z]) => AP.push(x, hy(x, z), z)); }
   const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.Float32BufferAttribute(AP, 3)); ag.computeVertexNormals(); const apron = new THREE.Mesh(ag, new THREE.MeshLambertMaterial({ color: '#b9c98a' })); apron.receiveShadow = true; h.cg.add(apron); h.apron = apron; }
  const MAPm = toFlat(h.cg); if (h.apron) { const am = h.apron.material, p0 = h.paint; h.paint = (P, snow) => { p0(P, snow); am.color.set(snow ? '#eef2f4' : P.field || '#b9c98a'); }; } h.mats = h.mats.map(x => MAPm.get(x) || x); if (window._lastPaint) h.paint(...window._lastPaint); TLOAD[m.key] = h; return h;
 }
}
function unloadTown(m){
 const h = TLOAD[m.key]; TLOAD[m.key] = null; if (!h || h === 'loading') return;
 scene.remove(h.cg); h.cg.traverse(o => { if (o.geometry) o.geometry.dispose(); });
 h.CL.forEach(l => l.el.remove()); const ti = TOWNS.indexOf(h); if (ti >= 0) TOWNS.splice(ti, 1);
 const di = PATCHES.indexOf(h.T.dem); if (di >= 0) PATCHES.splice(di, 1);
 h.mats.forEach(mt => { const k = ROADMATS.indexOf(mt); if (k >= 0) ROADMATS.splice(k, 1); });
 if (window._provLower) window._provLower(m.key, false); horizLower(m, false);
}
let tmTick = 1;
window._townMgr = (dt) => { tmTick += dt; if (tmTick < .5) return; tmTick = 0; const tg = controls.target, cp = camera.position, far = Math.max(0, cp.distanceTo(tg) - 600)*.5;
 TOWN_MAN.forEach(m => { const bx = m.bbox, d = Math.hypot(Math.max(bx[0] - tg.x, 0, tg.x - bx[1]), Math.max(bx[2] - tg.z, 0, tg.z - bx[3])) + far;
  if (d < 900 && !TLOAD[m.key]) loadTown(m); else if (d > 2000 && TLOAD[m.key]) unloadTown(m); }); };
window._cp = (P, snow) => { window._lastPaint = [P, snow]; TOWNS.forEach(t => t.paint(P, snow)); }; window._cstep = (dt, et) => TOWNS.forEach(t => t.step(dt, et)); window._crelabel = () => TOWNS.forEach(t => t.relabel());
/* ---------- Stara Zagora province: coarse terrain, real roads, rivers, reservoirs, simplified villages ---------- */
const REGIONS = [];
function buildRegion(PROV, subName){
 const PROVSTEP = { sub: subName };
 PROV.res = PROV.res.filter(p => p.length > 2); PROV.lu = PROV.lu.filter(([k, p]) => p.length > 2); PROV.water = PROV.water.filter(([n, p]) => p.length > 2);
 const D = PROV.dem, PW = (D.nx - 1)*D.dx, PD = (D.nz - 1)*D.dx, pv = new THREE.Group(); scene.add(pv);
 const COARSE = D.dx >= 100, dbox = (P) => [P.x0, P.x0 + (P.nx-1)*P.dx, P.z0, P.z0 + (P.nz-1)*P.dx], BOXES = RES_MAN.concat([PAMP && { key: 'pamporovo', bbox: dbox(PAMP.dem) }, CHEP && { key: 'chepelare', bbox: dbox(CHEP.dem) }].filter(Boolean));
 const inMain = (x, z) => x > -1899 && x < 879 && z > -479 && z < 2659, EARLY = PATCHES.slice(0, PATCHES.indexOf(PROV.dem)).filter(P => P.dx >= 25);
 const underT = (x, z) => inMain(x, z) || EARLY.some(P => x > P.x0 && x < P.x0 + (P.nx-1)*P.dx && z > P.z0 && z < P.z0 + (P.nz-1)*P.dx);
 const fine = (x, z) => inMain(x, z) || TOWN_MAN.some(m => x >= m.bbox[0] && x <= m.bbox[1] && z >= m.bbox[2] && z <= m.bbox[3]);
 PROV.places = PROV.places.filter(q => !inMain(q[0], q[1])); PROV.water = PROV.water.filter(([n, p]) => !inMain(p[0][0], p[0][1])); PROV.res = PROV.res.filter(p => !inMain(p[0][0], p[0][1]));
 const g = new THREE.PlaneGeometry(PW, PD, D.nx - 1, D.nz - 1); g.rotateX(-Math.PI/2); g.translate(D.x0 + PW/2, 0, D.z0 + PD/2);
 const seaY = h => D.dx >= 100 && h <= -15.95 ? -19 : h; const gp = g.attributes.position, TIDX = {}; for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i); gp.setY(i, seaY(patchH(D, x, z)) - (underT(x, z) ? 40 : 0)); for (const m of TOWN_MAN) if (x >= m.bbox[0] && x <= m.bbox[1] && z >= m.bbox[2] && z <= m.bbox[3]) (TIDX[m.key] = TIDX[m.key] || []).push(i); }
 const DROP = D.dx >= 100 ? 45 : 3; if (COARSE) { for (const m of BOXES) for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i); if (x >= m.bbox[0] && x <= m.bbox[1] && z >= m.bbox[2] && z <= m.bbox[3]) (TIDX[m.key] = TIDX[m.key] || []).push(i); } }
 PROVSTEP.lower = (key, on) => { (TIDX[key] || []).forEach(i => { const x = gp.getX(i), z = gp.getZ(i); gp.setY(i, seaY(patchH(D, x, z)) - (underT(x, z) ? 40 : on ? DROP : 0)); }); gp.needsUpdate = true; };
 PROVSTEP.addBox = (key, b) => { if (TIDX[key]) return; const a = []; if (b[1] > D.x0 && b[0] < D.x0 + PW && b[3] > D.z0 && b[2] < D.z0 + PD) for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i); if (x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3]) a.push(i); } TIDX[key] = a; };
 PROVSTEP.dropBox = (key) => { delete TIDX[key]; };
 if (COARSE) ['pamporovo', 'chepelare'].forEach(k => PROVSTEP.lower(k, true));
 g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(gp.count*3), 3));
 const ter = new THREE.Mesh(g, lowpoly(D.dx)); if (COARSE) { const sea = new THREE.Mesh(new THREE.PlaneGeometry(PW, PD).rotateX(-Math.PI/2).translate(D.x0 + PW/2, -15.9, D.z0 + PD/2), new THREE.MeshPhongMaterial({ color: '#6fb1cf', shininess: 50 })); pv.add(sea); const known = new Set(); REGIONS.forEach(r => r.places.forEach(q => known.add(q[3]))); PROV.places = PROV.places.filter(q => !known.has(q[3])); } ter.receiveShadow = true; pv.add(ter);
 /* land-use class per vertex: forest, vineyard, orchard, residential */
 const polys = PROV.lu.map(([k, p]) => ({ k, p })).concat(PROV.res.map(p => ({ k: 'r', p })));
 polys.forEach(o => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; o.p.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }); o.b = [x0, x1, z0, z1]; });
 const CLS = new Uint8Array(gp.count), KC = { w: 1, v: 2, o: 3, r: 4 };
 const cellIdx = (x, z) => [Math.round((x - D.x0)/D.dx), Math.round((z - D.z0)/D.dx)];
 polys.forEach(o => { const [i0, j0] = cellIdx(o.b[0], o.b[2]), [i1, j1] = cellIdx(o.b[1], o.b[3]);
  for (let j = Math.max(0, j0); j <= Math.min(D.nz - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(D.nx - 1, i1); i++) { const x = D.x0 + i*D.dx, z = D.z0 + j*D.dx; if (pip(x, z, o.p)) { const k = j*D.nx + i; if (KC[o.k] > CLS[k] || o.k === 'r') CLS[k] = KC[o.k]; } } });
 const mAt = (i) => patchH(D, gp.getX(i), gp.getZ(i))/VEX*10 + 160;
 /* forest trees on forest cells and high slopes */
 const TRE = []; let sd = 23; const rr = () => (sd = (sd*16807) % 2147483647) / 2147483647;
 for (let i = 0; i < gp.count && TRE.length < 26000 && !COARSE; i++) { const x = gp.getX(i), z = gp.getZ(i), m = mAt(i); if (fine(x, z) || underT(x, z)) continue;
  const forest = CLS[i] === 1 || (CLS[i] === 0 && m > 650 && m < 1750 && nz(x*.05, z*.05) > .85);
  if (!forest) continue; const n = m > 900 ? 3 : 2; for (let k = 0; k < n; k++) { const px = x + (rr() - .5)*D.dx, pz = z + (rr() - .5)*D.dx; TRE.push([px, H(px, pz), pz, 2 + rr()*1.6, m > 1000 ? 1 : rr() < .35 ? 1 : 0]); } }
 const conG = merge([[new THREE.CylinderGeometry(.1, .14, .6, 5).translate(0, .3, 0), '#5a4030'], [new THREE.ConeGeometry(.9, 1.7, 6).translate(0, 1.3, 0), '#ffffff'], [new THREE.ConeGeometry(.6, 1.2, 6).translate(0, 2.1, 0), '#ffffff']]);
 const decG = merge([[new THREE.CylinderGeometry(.1, .14, .8, 5).translate(0, .4, 0), '#6b4a2e'], [new THREE.IcosahedronGeometry(.9, 0).scale(1, .9, 1).translate(0, 1.5, 0), '#ffffff']]);
 const CON = TRE.filter(t => t[4]), DEC = TRE.filter(t => !t[4]);
 const mkT = (arr, geo) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, arr.length)); arr.forEach((t, i) => { M.position.set(t[0], t[1] - .1, t[2]); M.rotation.set(0, i, 0); M.scale.set(t[3], t[3], t[3]); M.updateMatrix(); m.setMatrixAt(i, M.matrix); m.setColorAt(i, C('#3f7f5f')); }); pv.add(m); return m; };
 const conM = mkT(CON, conG), decM = mkT(DEC, decG);
 /* ribbons: roads, rivers, railways */
 function ribbon(p, w, lift, col, out){ for (let k = 1; k < p.length; k++) { const a = p[k-1], b = p[k], dx = b[0]-a[0], dz = b[1]-a[1], l = Math.hypot(dx, dz); if (l < .01) continue; const n = Math.max(1, Math.ceil(l/6)), nx_ = -dz/l*w, nz_ = dx/l*w;
  for (let s = 0; s < n; s++) { const x1 = a[0] + dx*s/n, z1 = a[1] + dz*s/n, x2 = a[0] + dx*(s+1)/n, z2 = a[1] + dz*(s+1)/n; if ((COARSE ? underT : inMain)((x1 + x2)/2, (z1 + z2)/2)) continue; const q = [[x1 + nx_, z1 + nz_], [x1 - nx_, z1 - nz_], [x2 - nx_, z2 - nz_], [x2 + nx_, z2 + nz_]];
   for (const [qx, qz] of [q[0], q[1], q[2], q[0], q[2], q[3]]) { out.P.push(qx, H(qx, qz) + lift, qz); out.C.push(col.r, col.g, col.b); } } } }
 const mk = (fill, f) => { const o = { P: [], C: [] }; fill(o); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(o.P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(o.C, 3)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f })); m.receiveShadow = true; pv.add(m); return m; };
 const RWP = [1.3, 1.1, .9, .7, .55, .45], RCP = ['#646a86', '#6c7290', '#727894', '#7a8099', '#8187a0', '#7a8099'].map(C);
 mk(o => PROV.roads.forEach(([c, p]) => { if (p.every(([x, z]) => fine(x, z))) return; ribbon(p, RWP[c] || .5, .08, RCP[c] || RCP[4], o); }), -2);
 mk(o => PROV.rivers.forEach(([n, p]) => ribbon(p, .9, .05, C('#8cc4dc'), o)), -3);
 mk(o => PROV.rail.forEach(p => ribbon(p, .3, .1, C('#6a5a4c'), o)), -3);
 /* reservoirs and lakes */
 const WP = []; PROV.water.forEach(([n, p]) => { if (p.length < 4) return; let y = 1e9; p.forEach(([x, z]) => { y = Math.min(y, H(x, z)); }); const sh = new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, z))), sg_ = new THREE.ShapeGeometry(sh), a = sg_.attributes.position, idx = sg_.index ? sg_.index.array : null, n_ = idx ? idx.length : a.count; for (let i = 0; i < n_; i++) { const k = idx ? idx[i] : i; WP.push(a.getX(k), y + .25, a.getY(k)); } });
 const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(WP, 3)); wg.computeVertexNormals();
 const lakes = new THREE.Mesh(wg, new THREE.MeshPhongMaterial({ color: '#8cc4dc', shininess: 60, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); pv.add(lakes);
 /* life on the water: sailboats, rowing and motor boats, windsurfers, kitesurfers, swimmers, kayaks on rivers */
 const LAKES = []; PROV.water.forEach(([n, p]) => { if (p.length < 4) return; let A = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y = 1e9; p.forEach((q, k) => { const r = p[(k+1) % p.length]; A += q[0]*r[1] - r[0]*q[1]; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); y = Math.min(y, H(q[0], q[1])); }); A = Math.abs(A)/2; if (A > 350) LAKES.push({ n, p, A, b: [x0, x1, z0, z1], y: y + .25, cx: (x0 + x1)/2, cz: (z0 + z1)/2 }); });
 const inLake = (L, x, z) => x > L.b[0] && x < L.b[1] && z > L.b[2] && z < L.b[3] && pip(x, z, L.p);
 const shoreD = (L, x, z) => { let d = 1e9; for (let k = 0; k < L.p.length; k++) { const a = L.p[k], b = L.p[(k+1) % L.p.length], dx = b[0]-a[0], dz = b[1]-a[1], l = dx*dx + dz*dz || 1, t = Math.max(0, Math.min(1, ((x-a[0])*dx + (z-a[1])*dz)/l)); d = Math.min(d, Math.hypot(x - a[0] - dx*t, z - a[1] - dz*t)); } return d; };
 const spot = (L, near) => { for (let t = 0; t < 80; t++) { const x = L.b[0] + rr()*(L.b[1] - L.b[0]), z = L.b[2] + rr()*(L.b[3] - L.b[2]); if (!inLake(L, x, z)) continue; const d = shoreD(L, x, z); if (near ? d < 4 : d > 6) return [x, z]; } return null; };
 const CR = [], SW = [];
 LAKES.forEach(L => { const add = (kind, n, sp) => { for (let i = 0; i < n; i++) { const s = spot(L, false); if (s) CR.push({ L, kind, x: s[0], z: s[1], a: rr()*6.28, sp: sp*(.7 + rr()*.6), turn: 0 }); } };
  add('sail', Math.min(10, Math.floor(L.A/900)), 1.1); add('row', Math.min(6, Math.floor(L.A/1200) + 1), .35); add('motor', Math.min(4, Math.floor(L.A/2500)), 3);
  if (L.A > 2500) { add('wind', Math.min(6, Math.floor(L.A/2000)), 2); add('kite', Math.min(4, Math.floor(L.A/3000)), 3); }
  for (let i = 0; i < Math.min(14, Math.floor(L.A/150)); i++) { const s = spot(L, true); if (s) SW.push({ L, x: s[0], z: s[1], hx: s[0], hz: s[1], a: rr()*6.28, ph: rr()*6 }); } });
 const RIVK = []; PROV.rivers.forEach(([n, p]) => { if (p.length < 6) return; let len = 0; for (let k = 1; k < p.length; k++) len += Math.hypot(p[k][0]-p[k-1][0], p[k][1]-p[k-1][1]); if (len > 300 && rr() < .5) RIVK.push({ p, len, s: rr()*len, v: .8 + rr()*.5 }); });
 const hullG = merge([[new THREE.BoxGeometry(1.5, .26, .55).translate(0, .13, 0), '#f6f3ea'], [new THREE.ConeGeometry(.28, .5, 4).rotateZ(-Math.PI/2).rotateX(Math.PI/4).scale(1, .5, 1).translate(1, .13, 0), '#f6f3ea'], [new THREE.CylinderGeometry(.03, .03, 2.1, 5).translate(.2, 1.3, 0), '#d9d9d9']]);
 const sailShape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 1.85), new THREE.Vector2(-1.0, 0)]);
 const sailG = merge([[new THREE.ShapeGeometry(sailShape).translate(.2, .35, 0), '#ffffff']]);
 const rowG = merge([[new THREE.BoxGeometry(1.1, .22, .45).translate(0, .11, 0), '#8a5a3a'], [new THREE.BoxGeometry(.18, .3, .22).translate(0, .38, 0), '#ffffff'], [new THREE.SphereGeometry(.09, 6, 4).translate(0, .6, 0), '#e9c6a5'], [new THREE.BoxGeometry(.04, .02, 1.2).translate(.05, .3, 0).rotateY(.3), '#6b4a2e']]);
 const motorG = merge([[new THREE.BoxGeometry(1.4, .3, .6).translate(0, .15, 0), '#ffffff'], [new THREE.BoxGeometry(.5, .25, .5).translate(-.1, .42, 0), '#2a3a4a'], [new THREE.BoxGeometry(.2, .05, .62).translate(.4, .3, 0), '#ffffff']]);
 const surfer = [[new THREE.BoxGeometry(.11, .38, .08).translate(0, .24, .06), '#2d3640'], [new THREE.BoxGeometry(.11, .38, .08).translate(0, .24, -.06), '#2d3640'], [new THREE.BoxGeometry(.18, .36, .26).translate(0, .6, 0), '#ffffff'], [new THREE.SphereGeometry(.09, 6, 4).translate(0, .87, 0), '#e9c6a5']];
 const windG = merge([[new THREE.BoxGeometry(1.0, .05, .26).translate(0, .03, 0), '#f6f3ea'], ...surfer, [new THREE.CylinderGeometry(.02, .02, 1.7, 4).rotateX(-.25).translate(.15, .9, .25), '#d9d9d9']]);
 const wsailG = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 1.6), new THREE.Vector2(.9, .15)])).rotateX(-.25).translate(.15, .1, .32);
 const kiteBoardG = merge([[new THREE.BoxGeometry(.75, .05, .28).translate(0, .03, 0), '#f6f3ea'], ...surfer]);
 const kiteG = new THREE.SphereGeometry(1.2, 10, 4, 0, Math.PI*2, 0, .9).scale(1.6, .55, .7);
 const swimG = merge([[new THREE.SphereGeometry(.1, 7, 5).translate(0, .05, 0), '#e9c6a5'], [new THREE.SphereGeometry(.105, 7, 4, 0, 6.3, 0, 1.5).translate(0, .07, 0), '#ffffff'], [new THREE.BoxGeometry(.5, .04, .07).translate(.05, .0, .12), '#e9c6a5'], [new THREE.BoxGeometry(.5, .04, .07).translate(.05, .0, -.12), '#e9c6a5']]);
 const kayakG = merge([[new THREE.BoxGeometry(1.1, .14, .22).translate(0, .07, 0), '#f39c12'], [new THREE.BoxGeometry(.16, .24, .18).translate(0, .26, 0), '#c0392b'], [new THREE.SphereGeometry(.08, 6, 4).translate(0, .45, 0), '#e9c6a5'], [new THREE.BoxGeometry(.03, .02, .9).translate(0, .3, 0).rotateY(.8), '#333']]);
 const byKind = (k) => CR.filter(c => c.kind === k);
 const mkI = (geo, n, col, flat) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: flat ? THREE.DoubleSide : THREE.FrontSide }), Math.max(1, n)); for (let i = 0; i < Math.max(1, n); i++) m.setColorAt(i, C(col ? col[i % col.length] : '#ffffff')); m.castShadow = true; m.frustumCulled = false; pv.add(m); return m; };
 const SAILC = ['#e74c3c', '#f1c40f', '#ffffff', '#3498db', '#e67e22', '#9b59b6'], KITEC = ['#e84393', '#00b894', '#fdcb6e', '#0984e3', '#d63031'];
 const W = { sail: byKind('sail'), row: byKind('row'), motor: byKind('motor'), wind: byKind('wind'), kite: byKind('kite') };
 const WM = { sail: mkI(hullG, W.sail.length), sails: mkI(sailG, W.sail.length, SAILC, true), row: mkI(rowG, W.row.length), motor: mkI(motorG, W.motor.length), wind: mkI(windG, W.wind.length, ['#ffd166', '#06d6a0', '#ef476f']), wsail: mkI(wsailG, W.wind.length, SAILC, true), kite: mkI(kiteBoardG, W.kite.length, ['#118ab2', '#ef476f']), kites: mkI(kiteG, W.kite.length, KITEC, true), swim: mkI(swimG, SW.length, ['#e74c3c', '#f1c40f', '#3498db', '#ffffff', '#2ecc71']), kayak: mkI(kayakG, RIVK.length) };
 const lineG = new THREE.BufferGeometry(); lineG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(W.kite.length*12), 3)); const kiteLines = new THREE.LineSegments(lineG, new THREE.LineBasicMaterial({ color: '#2a2a2a' })); kiteLines.frustumCulled = false; pv.add(kiteLines);
 const wind = { a: .7 };
 PROVSTEP.water = (dt, et) => {
  const cp = camera.position, warm = st.season === 'leto' || (st.season === 'jaro' && st.weather === 'jasno'), cold = st.season === 'zima', day = sm(-.12, .25, Math.sin((st.time-6)/12*Math.PI)), calm = st.weather !== 'dest' && st.weather !== 'snih';
  const show = { sail: !cold && day > .2, sails: !cold && day > .2, row: !cold && day > .2, motor: !cold && day > .2, wind: warm && day > .3 && calm, wsail: warm && day > .3 && calm, kite: warm && day > .3 && calm, kites: warm && day > .3 && calm, swim: st.season === 'leto' && day > .4 && calm, kayak: !cold && day > .2 };
  for (const k in WM) WM[k].visible = show[k]; kiteLines.visible = show.kite;
  if (!Object.values(show).some(Boolean)) return;
  const near = (x, z) => Math.hypot(x - cp.x, z - cp.z) < 1600;
  const move = (c, dt) => { const nx = c.x + Math.cos(c.a)*c.sp*dt, nz = c.z + Math.sin(c.a)*c.sp*dt; if (inLake(c.L, nx, nz) && shoreD(c.L, nx, nz) > 2.5) { c.x = nx; c.z = nz; if (rr() < dt*.1) c.turn = (rr() - .5)*.6; c.a += c.turn*dt; } else c.a += 1.5 + rr(); };
  const put = (m, i, x, y, z, ry, s, rz) => { M.position.set(x, y, z); M.rotation.set(0, ry, rz || 0); M.scale.set(s, s, s); M.updateMatrix(); m.setMatrixAt(i, M.matrix); };
  ['sail', 'row', 'motor', 'wind', 'kite'].forEach(k => { W[k].forEach((c, i) => { if (!near(c.x, c.z)) return; if (k === 'sail' || k === 'wind' || k === 'kite') { const da = ((wind.a + (Math.sin(c.a*3) > 0 ? 1.2 : -1.2)) - c.a); c.a += Math.sin(da)*dt*.3; } move(c, dt);
   const bob = Math.sin(et*2 + c.x)*.03, heel = k === 'sail' || k === 'wind' ? .15 : 0;
   put(WM[k], i, c.x, c.L.y + bob, c.z, -c.a, k === 'row' ? .9 : 1, heel);
   if (k === 'sail') put(WM.sails, i, c.x, c.L.y + bob, c.z, -c.a, 1, heel);
   if (k === 'wind') put(WM.wsail, i, c.x, c.L.y + bob, c.z, -c.a, 1, heel);
   if (k === 'kite') { const kx = c.x + Math.cos(wind.a)*9, kz = c.z + Math.sin(wind.a)*9, ky = c.L.y + 8 + Math.sin(et*.8 + i)*1.2; put(WM.kites, i, kx, ky, kz, -wind.a + Math.PI/2, 1, Math.sin(et*.8 + i)*.3);
    const la = lineG.attributes.position.array, o = i*12; la[o] = c.x; la[o+1] = c.L.y + .6; la[o+2] = c.z; la[o+3] = kx - .8; la[o+4] = ky - .3; la[o+5] = kz; la[o+6] = c.x; la[o+7] = c.L.y + .6; la[o+8] = c.z; la[o+9] = kx + .8; la[o+10] = ky - .3; la[o+11] = kz; } }); WM[k].instanceMatrix.needsUpdate = true; });
  WM.sails.instanceMatrix.needsUpdate = WM.wsail.instanceMatrix.needsUpdate = WM.kites.instanceMatrix.needsUpdate = true; lineG.attributes.position.needsUpdate = true;
  if (show.swim) { SW.forEach((s, i) => { if (!near(s.x, s.z)) return; const nx = s.x + Math.cos(s.a)*.25*dt, nz = s.z + Math.sin(s.a)*.25*dt; if (Math.hypot(nx - s.hx, nz - s.hz) < 4 && inLake(s.L, nx, nz)) { s.x = nx; s.z = nz; } else s.a += 2; put(WM.swim, i, s.x, s.L.y - .02 + Math.sin(et*3 + s.ph)*.03, s.z, -s.a, 1, 0); }); WM.swim.instanceMatrix.needsUpdate = true; }
  RIVK.forEach((k, i) => { k.s += k.v*dt; if (k.s > k.len) k.s = 0; let s = k.s, j = 1, acc = 0; const p = k.p; for (; j < p.length; j++) { const l = Math.hypot(p[j][0]-p[j-1][0], p[j][1]-p[j-1][1]); if (acc + l >= s) break; acc += l; } j = Math.min(j, p.length - 1); const a = p[j-1], b = p[j], l = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1, f = Math.min(1, (s - acc)/l), x = a[0] + (b[0]-a[0])*f, z = a[1] + (b[1]-a[1])*f;
   put(WM.kayak, i, x, H(x, z) + .12, z, -Math.atan2(b[1]-a[1], b[0]-a[0]), 1, Math.sin(et*3 + i)*.08); }); WM.kayak.instanceMatrix.needsUpdate = true;
 };
 /* simplified houses in villages (towns with real buildings are skipped) */
 const HS = [], PL = PROV.places.filter(q => !isNaN(q[0]));
 const resB = PROV.res.map(p => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; p.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }); return { p, b: [x0, x1, z0, z1] }; });
 const roadNear = (() => { const G = 6, map = new Map(); PROV.roads.forEach(([c, p]) => { for (let k = 1; k < p.length; k++) { const a = p[k-1], b = p[k], l = Math.hypot(b[0]-a[0], b[1]-a[1]); for (let s = 0; s <= l; s += 3) { const x = a[0] + (b[0]-a[0])*s/l, z = a[1] + (b[1]-a[1])*s/l; map.set(Math.round(x/G) + ',' + Math.round(z/G), 1); } } }); return (x, z) => map.has(Math.round(x/G) + ',' + Math.round(z/G)); })();
 const addHouses = (x0, x1, z0, z1, inside, ang) => { const ca = Math.cos(ang), sa = Math.sin(ang), cx = (x0 + x1)/2, cz = (z0 + z1)/2, R = Math.hypot(x1 - x0, z1 - z0)/2;
  for (let u = -R; u <= R; u += 3.4) for (let w = -R; w <= R; w += 3.4) { if (rr() < .42) continue; const x = cx + u*ca - w*sa + (rr() - .5)*1.2, z = cz + u*sa + w*ca + (rr() - .5)*1.2; if (!inside(x, z) || fine(x, z) || roadNear(x, z)) continue; HS.push([x, H(x, z), z, ang + (rr() < .3 ? Math.PI/2 : 0), .8 + rr()*.45, Math.floor(rr()*8)]); if (HS.length > 70000) return; } };
 if (!COARSE) resB.forEach(o => { if (HS.length > 70000) return; addHouses(o.b[0], o.b[1], o.b[2], o.b[3], (x, z) => pip(x, z, o.p), rr()*3); });
 PL.forEach(([x, z, t]) => { if (COARSE || t === 'city' || fine(x, z)) return; if (resB.some(o => x > o.b[0] - 20 && x < o.b[1] + 20 && z > o.b[2] - 20 && z < o.b[3] + 20)) return; const r = t === 'town' ? 70 : t === 'village' ? 32 : 14; addHouses(x - r, x + r, z - r, z + r, (px, pz) => Math.hypot(px - x, pz - z) < r*(.8 + .3*nz(px*.2, pz*.2)), rr()*3); });
 const houseG = merge([[new THREE.BoxGeometry(1.2, .75, .95).translate(0, .37, 0), '#ffffff'], [new THREE.BoxGeometry(1.22, .12, .04).translate(0, .45, .48), '#3a3f4a'], [new THREE.BoxGeometry(.12, .3, .12).translate(.3, 1.15, .1), '#7a3b2e']]);
 const roofG = new THREE.ConeGeometry(.92, .62, 4).rotateY(Math.PI/4).scale(1.0, 1, .8).translate(0, 1.06, 0);
 const hM = new THREE.InstancedMesh(houseG, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, HS.length)), rM = new THREE.InstancedMesh(roofG, new THREE.MeshLambertMaterial(), Math.max(1, HS.length));
 const HW = ['#f2ead9', '#efe6d6', '#e8dcc4', '#f5efe2', '#e0cfb1', '#ece2cf', '#f0e4c8', '#e6d9bd'], HR = ['#b5532f', '#5d6680', '#d9773f', '#8a3f2e', '#6f7891', '#c0623a', '#4f5870', '#a4472b'];
 HS.forEach((h, i) => { M.position.set(h[0], h[1] - .15, h[2]); M.rotation.set(0, h[3], 0); M.scale.set(h[4], h[4], h[4]); M.updateMatrix(); hM.setMatrixAt(i, M.matrix); rM.setMatrixAt(i, M.matrix); hM.setColorAt(i, C(HW[h[5]])); rM.setColorAt(i, C(HR[h[5]])); });
 hM.castShadow = rM.castShadow = true; pv.add(hM, rM);
 /* settlement names */
 const VL = PL.filter(q => q[3]).map(([x, z, t, n, ne, pop]) => { const b = document.createElement('div'); b.className = 'vtx' + (t === 'city' || t === 'town' ? ' big' : ''); $('labels').appendChild(b); return { x, z, y: H(x, z) + 3, t, n, ne, el: b, far: COARSE && t === 'city' ? 60000 : COARSE && t === 'town' ? 9000 : (t === 'city' ? 3500 : t === 'town' ? 1800 : t === 'peak' ? 1500 : t === 'village' ? 700 : 300) * (COARSE && t !== 'peak' ? 2.2 : 1) }; });
 const relabelV = () => VL.forEach(l => { l.el.textContent = bgName(l.n, l.ne); }); relabelV();
 if (PROV.cycle) { const CP = []; PROVSTEP.cycle = PROV.cycle.map(c => { let L = 0; c.segs.forEach(sg => { for (let k = 1; k < sg.length; k++) { const a = sg[k-1], b = sg[k], l = Math.hypot(b[0]-a[0], b[1]-a[1]), n = Math.max(1, Math.ceil(l/20)); L += l; for (let q = 0; q < n; q++) { const x1 = a[0] + (b[0]-a[0])*q/n, z1 = a[1] + (b[1]-a[1])*q/n, x2 = a[0] + (b[0]-a[0])*(q+1)/n, z2 = a[1] + (b[1]-a[1])*(q+1)/n; CP.push(x1, H(x1, z1) + .9, z1, x2, H(x2, z2) + .9, z2); } } }); const mid = c.segs[Math.floor(c.segs.length/2)][0]; return { n: c.n, ne: c.ne, ref: c.ref, net: c.net, L, mid }; }).filter(c => c.L > 300).sort((a, b) => b.L - a.L);
  const cgm = new THREE.BufferGeometry(); cgm.setAttribute('position', new THREE.Float32BufferAttribute(CP, 3)); const cl = new THREE.LineSegments(cgm, new THREE.LineBasicMaterial({ color: '#19c37d' })); cl.frustumCulled = false; pv.add(cl); window._cycle = PROVSTEP.cycle; }
 PROVSTEP.relabel = relabelV; PROVSTEP.places = PL;
 PROVSTEP.paint = (P, snow) => { const col = g.attributes.color, tn = g.attributes.normal, c = new THREE.Color(), S = st.season;
  const vin = C({ jaro:'#8fb35a', leto:'#7c9a4c', podzim:'#b5853f', zima:'#9a8f73' }[S]), orc = C({ jaro:'#9fc874', leto:'#7fa652', podzim:'#b88c44', zima:'#9a9478' }[S]);
  for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i), k = CLS[i], m = mAt(i), ny = tn.getY(i), fh = Math.abs(Math.sin(Math.floor(x/34)*12.9898 + Math.floor((z + x*.25)/26)*78.233)*43758.5) % 1;
   if (k === 1 || (k === 0 && m > 650 && m < 1750 && nz(x*.05, z*.05) > .85)) c.copy(P.mtn).lerp(P.hill, .25); else if (k === 2) c.copy(vin); else if (k === 3) c.copy(orc); else if (k === 4) c.copy(urban); else if (m > 1750) c.copy(P.hill).lerp(rock, .35); else if (m > 600) c.copy(P.grass).lerp(P.hill, .5); else c.copy(P.field[Math.floor(fh*4)]);
   c.lerp(rock, sm(.82, .6, ny)*.5); const line = S === 'zima' ? 300 : S === 'jaro' ? 1500 : S === 'podzim' ? 1800 : 9999; if (snow || m > line) c.lerp(snowC, Math.max(snow*.85, sm(line, line + 200, m)*.9)); c.multiplyScalar(.9 + .12*ny); col.setXYZ(i, c.r, c.g, c.b); }
  col.needsUpdate = true;
  CON.forEach((t, i) => { c.set(i % 3 ? '#2f6a58' : '#3f7f5f'); if (snow) c.lerp(snowC, .45); conM.setColorAt(i, c); }); conM.instanceColor.needsUpdate = true;
  DEC.forEach((t, i) => { c.set(S === 'podzim' ? (i % 3 ? '#e0913a' : '#c95f34') : S === 'zima' ? '#7d6c55' : S === 'jaro' ? '#86c063' : (i % 2 ? '#5f9e4f' : '#4f8a3a')); if (snow) c.lerp(snowC, .5); decM.setColorAt(i, c); }); decM.instanceColor.needsUpdate = true;
  HS.forEach((h, i) => { c.set(HR[h[5]]); if (snow) c.lerp(snowC, .88); rM.setColorAt(i, c); }); rM.instanceColor.needsUpdate = true;
 };
 PROVSTEP.tick = (dt, et) => { PROVSTEP.step(); if (pv.visible) PROVSTEP.water(dt || .016, et || 0); };
 PROVSTEP.step = () => { const cp = camera.position, W = innerWidth, Hh = innerHeight, inProv = COARSE || cp.x > D.x0 - 3000;
  pv.visible = inProv; VL.forEach(l => { if (!inProv) { if (l.vis) { l.el.style.display = 'none'; l.vis = false; } return; } const d = Math.hypot(l.x - cp.x, l.z - cp.z, l.y - cp.y); let vis = d < l.far; if (vis) { v.set(l.x, l.y, l.z).project(camera); vis = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05; if (vis) l.el.style.transform = `translate(${(v.x*.5+.5)*W}px, ${(-v.y*.5+.5)*Hh}px) translate(-50%,-50%)`; } if (vis !== l.vis) { l.el.style.display = vis ? 'block' : 'none'; l.vis = vis; } }); };
 PROVSTEP.pv = pv; REGIONS.push(PROVSTEP); return PROVSTEP;
}
if (PROV) buildRegion(PROV, ['Stara Zagora province','Област Стара Загора','Oblast Stara Zagora','Oblasť Stara Zagora','Provinz Stara Sagora']);
if (EAST) buildRegion(EAST, ['Plovdiv province','Област Пловдив','Plovdivská oblast','Plovdivská oblasť','Provinz Plowdiw']);
window._provLower = (k, on) => REGIONS.forEach(r => r.lower(k, on)); window._provPaint = (P, snow) => REGIONS.forEach(r => r.paint(P, snow)); window._provStep = (dt, et) => REGIONS.forEach(r => r.tick(dt, et)); window._provRelabel = () => REGIONS.forEach(r => r.relabel());
/* ---------- school tools: ruler with terrain profile, lessons for teachers, history story, archaeology dig, timeline order ---------- */
const EDT = {
 ruler: ['Ruler','Линийка','Pravítko','Pravítko','Lineal'], lesson: ['Lesson','Урок','Hodina','Hodina','Unterricht'], story: ['Story','История','Příběh','Príbeh','Geschichte'], dig: ['Dig','Разкопки','Vykopávky','Vykopávky','Grabung'], order: ['Timeline','Хронология','Časová osa','Časová os','Zeitleiste'],
 rhint: ['Click points on the map to measure a route.','Кликни точки на картата, за да измериш маршрут.','Klikej na body na mapě a změř trasu.','Klikaj na body na mape a zmeraj trasu.','Klicke Punkte auf der Karte, um eine Strecke zu messen.'],
 dist: ['Distance','Разстояние','Vzdálenost','Vzdialenosť','Entfernung'], up: ['Ascent','Изкачване','Stoupání','Stúpanie','Anstieg'], down: ['Descent','Спускане','Klesání','Klesanie','Abstieg'], slope: ['Max slope','Макс. наклон','Max. sklon','Max. sklon','Max. Steigung'], from: ['Start','Начало','Start','Štart','Start'], to: ['End','Край','Cíl','Cieľ','Ziel'],
 clear: ['Clear','Изчисти','Vymazat','Vymazať','Löschen'], close: ['Close','Затвори','Zavřít','Zavrieť','Schließen'], undo: ['Undo','Назад','Zpět','Späť','Zurück'],
 lnew: ['New lesson','Нов урок','Nová hodina','Nová hodina','Neue Stunde'], lopen: ['Open lesson','Отвори урок','Otevřít hodinu','Otvoriť hodinu','Stunde öffnen'], ltitle: ['Lesson title','Заглавие на урока','Název hodiny','Názov hodiny','Titel der Stunde'],
 lhint: ['Click on the map to add a stop, then write a task for it.','Кликни на картата, за да добавиш спирка, и напиши задача.','Klikni na mapu, přidej zastávku a napiš k ní úkol.','Klikni na mapu, pridaj zastávku a napíš k nej úlohu.','Klicke auf die Karte, um einen Halt hinzuzufügen, und schreibe eine Aufgabe dazu.'],
 task: ['Task or question','Задача или въпрос','Úkol nebo otázka','Úloha alebo otázka','Aufgabe oder Frage'], ans: ['Answer (optional)','Отговор (по избор)','Odpověď (nepovinné)','Odpoveď (nepovinné)','Antwort (optional)'],
 code: ['Lesson code – send it to your students','Код на урока – изпрати го на учениците','Kód hodiny – pošli ho žákům','Kód hodiny – pošli ho žiakom','Code der Stunde – schicke ihn den Schülern'], copy: ['Copy code','Копирай кода','Kopírovat kód','Kopírovať kód','Code kopieren'], copied: ['Copied','Копирано','Zkopírováno','Skopírované','Kopiert'],
 paste: ['Paste the lesson code from your teacher','Постави кода от учителя','Vlož kód od učitele','Vlož kód od učiteľa','Füge den Code deiner Lehrkraft ein'], start: ['Start','Започни','Začít','Začať','Starten'], bad: ['This code does not work','Кодът не работи','Kód nefunguje','Kód nefunguje','Dieser Code funktioniert nicht'],
 go: ['Fly there','Лети дотам','Letět tam','Letieť tam','Hinfliegen'], check: ['Check','Провери','Zkontrolovat','Skontrolovať','Prüfen'], ok: ['Correct!','Вярно!','Správně!','Správne!','Richtig!'], no: ['Not quite – try again','Не съвсем – опитай пак','Ne úplně – zkus to znovu','Nie celkom – skús znova','Nicht ganz – versuch es nochmal'], done: ['Done','Готово','Hotovo','Hotovo','Fertig'], save: ['Save & get code','Запази и вземи код','Uložit a získat kód','Uložiť a získať kód','Speichern & Code holen'], stop: ['Stop','Спирка','Zastávka','Zastávka','Halt'], mine: ['My lessons','Моите уроци','Moje hodiny','Moje hodiny','Meine Stunden'],
 next: ['Next','Напред','Další','Ďalej','Weiter'], prev: ['Back','Назад','Zpět','Späť','Zurück'],
 digNo: ['Fly to a ruin, tumulus or fortress first, then press Dig.','Първо лети до руина, могила или крепост и натисни Разкопки.','Nejdřív leť k zřícenině, mohyle nebo pevnosti a stiskni Vykopávky.','Najprv leť k zrúcanine, mohyle alebo pevnosti a stlač Vykopávky.','Fliege zuerst zu einer Ruine, einem Hügelgrab oder einer Festung und drücke Grabung.'],
 digT: ['Archaeological dig','Археологически разкопки','Archeologický výzkum','Archeologický výskum','Archäologische Grabung'], digH: ['Dig carefully – each square has 3 layers of soil. Find 3 artefacts with 24 digs.','Копай внимателно – всяко квадратче има 3 пласта пръст. Намери 3 находки с 24 копания.','Kopej opatrně – každý čtverec má 3 vrstvy hlíny. Najdi 3 nálezy na 24 kopnutí.','Kopaj opatrne – každý štvorec má 3 vrstvy hliny. Nájdi 3 nálezy na 24 kopnutí.','Grabe vorsichtig – jedes Feld hat 3 Erdschichten. Finde 3 Fundstücke mit 24 Spatenstichen.'], left: ['Digs left','Остават','Zbývá kopnutí','Zostáva kopnutí','Übrige Stiche'], win: ['All artefacts found!','Всички находки са открити!','Všechny nálezy objeveny!','Všetky nálezy objavené!','Alle Funde entdeckt!'], lose: ['Out of digs – try again.','Свършиха копанията – опитай пак.','Došla kopnutí – zkus to znovu.','Došli kopnutia – skús to znova.','Keine Stiche mehr – versuch es nochmal.'], again: ['Dig again','Копай отново','Kopat znovu','Kopať znova','Nochmal graben'],
 ordT: ['Put the events in order','Подреди събитията','Seřaď události','Zoraď udalosti','Bringe die Ereignisse in die richtige Reihenfolge'], ordH: ['Tap the events from the oldest to the newest.','Натискай събитията от най-старото към най-новото.','Ťukej na události od nejstarší po nejnovější.','Ťukaj na udalosti od najstaršej po najnovšiu.','Tippe die Ereignisse vom ältesten zum neuesten an.'], ordOk: ['Perfect order!','Перфектен ред!','Perfektní pořadí!','Perfektné poradie!','Perfekte Reihenfolge!'], ordNo: ['Not in order – look at the years.','Не е по ред – виж годините.','Není to po pořadí – podívej se na roky.','Nie je to po poradí – pozri sa na roky.','Nicht in Reihenfolge – sieh dir die Jahre an.']
};
const ET = (k) => (EDT[k] || [k])[LI()];
const STORY = [
 [35, -80, 1, 90, ['About 6000 BC','Около 6000 г. пр.н.е.','Kolem 6000 př. n. l.','Okolo 6000 pred n. l.','Um 6000 v. Chr.'], ['The first people settle on Nebet Tepe. Plovdiv is one of the oldest continuously inhabited cities in Europe; later the Thracians build a fortress here.','Първите хора се заселват на Небет тепе. Пловдив е сред най-старите непрекъснато обитавани градове в Европа; по-късно траките издигат тук крепост.','První lidé se usazují na Nebet tepe. Plovdiv patří k nejstarším nepřetržitě obývaným městům Evropy; později tu Thrákové staví pevnost.','Prví ľudia sa usádzajú na Nebet tepe. Plovdiv patrí k najstarším nepretržite obývaným mestám Európy; neskôr tu Trákovia stavajú pevnosť.','Die ersten Menschen siedeln auf dem Nebet Tepe. Plowdiw gehört zu den ältesten durchgehend bewohnten Städten Europas; später bauen die Thraker hier eine Festung.']],
 [40, -63, 1, 90, ['342 BC','342 г. пр.н.е.','342 př. n. l.','342 pred n. l.','342 v. Chr.'], ['Philip II of Macedon, father of Alexander the Great, conquers the Thracian town and names it Philippopolis.','Филип II Македонски, бащата на Александър Велики, превзема тракийския град и го нарича Филипопол.','Filip II. Makedonský, otec Alexandra Velikého, dobývá thrácké město a pojmenuje ho Filippopolis.','Filip II. Macedónsky, otec Alexandra Veľkého, dobyje trácke mesto a pomenuje ho Filippopolis.','Philipp II. von Makedonien, Vater Alexanders des Großen, erobert die Thrakerstadt und nennt sie Philippopolis.']],
 [33, -37, 2, 80, ['AD 46','46 г.','46 n. l.','46 n. l.','46 n. Chr.'], ['Thrace becomes a Roman province and the city is called Trimontium – "three hills". The Ancient Theatre is built at the end of the 1st century.','Тракия става римска провинция, а градът се нарича Тримонциум – „трихълмие“. Античният театър е построен в края на I век.','Thrákie se stává římskou provincií a město se jmenuje Trimontium – „tři kopce“. Antické divadlo vzniká koncem 1. století.','Trácia sa stáva rímskou provinciou a mesto sa volá Trimontium – „tri kopce“. Antické divadlo vzniká koncom 1. storočia.','Thrakien wird römische Provinz, die Stadt heißt Trimontium – „drei Hügel“. Ende des 1. Jahrhunderts entsteht das antike Theater.']],
 [5, -20, 2, 80, ['2nd century','II век','2. století','2. storočie','2. Jahrhundert'], ['The Roman Stadium is built for about 30,000 spectators – today you can see part of it under the main street.','Римският стадион е построен за около 30 000 зрители – днес част от него се вижда под главната улица.','Římský stadion pro asi 30 000 diváků – dnes je jeho část vidět pod hlavní ulicí.','Rímsky štadión pre asi 30 000 divákov – dnes je jeho časť vidieť pod hlavnou ulicou.','Das römische Stadion für etwa 30.000 Zuschauer – heute sieht man einen Teil unter der Hauptstraße.']],
 [40, -63, 3, 90, ['Middle Ages','Средновековие','Středověk','Stredovek','Mittelalter'], ['The city passes between Byzantium and the Bulgarian state. The Slavs call it Pəldin – the root of today’s name Plovdiv.','Градът минава ту към Византия, ту към българската държава. Славяните го наричат Пълдин – оттам идва днешното име Пловдив.','Město patří střídavě Byzanci a bulharskému státu. Slované mu říkají Păldin – odtud dnešní jméno Plovdiv.','Mesto patrí striedavo Byzancii a bulharskému štátu. Slovania ho volajú Păldin – odtiaľ dnešné meno Plovdiv.','Die Stadt wechselt zwischen Byzanz und dem bulgarischen Staat. Die Slawen nennen sie Păldin – daher der heutige Name Plowdiw.']],
 [5, -20, 4, 80, ['1364','1364','1364','1364','1364'], ['The Ottomans take the city and call it Filibe. The Dzhumaya Mosque becomes one of its landmarks.','Османците превземат града и го наричат Филибе. Джумая джамия става един от символите му.','Osmané dobývají město a nazývají ho Filibe. Mešita Džumaja se stává jedním z jeho symbolů.','Osmani dobyjú mesto a nazývajú ho Filibe. Mešita Džumaja sa stáva jedným z jeho symbolov.','Die Osmanen erobern die Stadt und nennen sie Filibe. Die Dschumaja-Moschee wird zu einem ihrer Wahrzeichen.']],
 [52, -56, 5, 80, ['18th–19th century','XVIII–XIX век','18.–19. století','18.–19. storočie','18.–19. Jahrhundert'], ['During the Bulgarian National Revival, rich merchants build colourful houses in the Old Town.','През Възраждането богати търговци строят шарените къщи в Стария град.','V době bulharského národního obrození stavějí bohatí obchodníci barevné domy ve Starém městě.','V čase bulharského národného obrodenia stavajú bohatí obchodníci farebné domy v Starom meste.','In der Bulgarischen Wiedergeburt bauen reiche Kaufleute die bunten Häuser der Altstadt.']],
 [0, 40, 5, 110, ['1878–1885','1878–1885','1878–1885','1878–1885','1878–1885'], ['After the Russo-Turkish War, Plovdiv becomes the capital of Eastern Rumelia. On 6 September 1885 the Unification of Bulgaria is proclaimed here.','След Руско-турската война Пловдив става столица на Източна Румелия. На 6 септември 1885 г. тук е обявено Съединението на България.','Po rusko-turecké válce se Plovdiv stává hlavním městem Východní Rumélie. 6. září 1885 je zde vyhlášeno sjednocení Bulharska.','Po rusko-tureckej vojne sa Plovdiv stáva hlavným mestom Východnej Rumélie. 6. septembra 1885 tu vyhlásili zjednotenie Bulharska.','Nach dem Russisch-Türkischen Krieg wird Plowdiw Hauptstadt Ostrumeliens. Am 6. September 1885 wird hier die Vereinigung Bulgariens ausgerufen.']],
 [-10, -38, 0, 90, ['2019','2019','2019','2019','2019'], ['Plovdiv is a European Capital of Culture. Its old streets, like Kapana, are full of art, cafés and festivals.','Пловдив е Европейска столица на културата. Старите му улици, като Капана, са пълни с изкуство, кафенета и фестивали.','Plovdiv je Evropským hlavním městem kultury. Staré ulice jako Kapana jsou plné umění, kaváren a festivalů.','Plovdiv je Európskym hlavným mestom kultúry. Staré ulice ako Kapana sú plné umenia, kaviarní a festivalov.','Plowdiw ist Kulturhauptstadt Europas. Alte Straßen wie Kapana sind voller Kunst, Cafés und Festivals.']]
];
const EVENTS = [
 [-6000, ['First settlement on Nebet Tepe','Първо селище на Небет тепе','První osada na Nebet tepe','Prvá osada na Nebet tepe','Erste Siedlung auf dem Nebet Tepe'], '~6000 BC'],
 [-342, ['Philip II names the city Philippopolis','Филип II нарича града Филипопол','Filip II. pojmenuje město Filippopolis','Filip II. pomenuje mesto Filippopolis','Philipp II. nennt die Stadt Philippopolis'], '342 BC'],
 [46, ['Thrace becomes a Roman province','Тракия става римска провинция','Thrákie se stává římskou provincií','Trácia sa stáva rímskou provinciou','Thrakien wird römische Provinz'], 'AD 46'],
 [1364, ['The Ottomans take the city (Filibe)','Османците превземат града (Филибе)','Osmané dobývají město (Filibe)','Osmani dobyjú mesto (Filibe)','Die Osmanen erobern die Stadt (Filibe)'], '1364'],
 [1762, ['Paisius of Hilendar writes the Slavonic-Bulgarian History','Паисий Хилендарски написва „История славянобългарска“','Paisij Chilendarský píše Slovanobulharské dějiny','Paisij Chilendarský píše Slovanobulharské dejiny','Paisij Hilendarski schreibt die Slawobulgarische Geschichte'], '1762'],
 [1878, ['Liberation – Plovdiv becomes capital of Eastern Rumelia','Освобождение – Пловдив става столица на Източна Румелия','Osvobození – Plovdiv hlavním městem Východní Rumélie','Oslobodenie – Plovdiv hlavným mestom Východnej Rumélie','Befreiung – Plowdiw wird Hauptstadt Ostrumeliens'], '1878'],
 [1885, ['Unification of Bulgaria proclaimed in Plovdiv','Съединението е обявено в Пловдив','V Plovdivu vyhlášeno sjednocení Bulharska','V Plovdive vyhlásené zjednotenie Bulharska','Vereinigung Bulgariens in Plowdiw ausgerufen'], '1885'],
 [2019, ['Plovdiv – European Capital of Culture','Пловдив – Европейска столица на културата','Plovdiv – Evropské hlavní město kultury','Plovdiv – Európske hlavné mesto kultúry','Plowdiw – Kulturhauptstadt Europas'], '2019']
];
const ARTE = [
 ['🪙', ['Coin','Монета','Mince','Minca','Münze'], ['Thracian kings such as Seuthes III minted their own coins.','Тракийски царе като Севт III секат свои монети.','Thráčtí králové jako Seuthés III. razili vlastní mince.','Trácki králi ako Seuthes III. razili vlastné mince.','Thrakerkönige wie Seuthes III. prägten eigene Münzen.']],
 ['🏺', ['Amphora','Амфора','Amfora','Amfora','Amphore'], ['Amphorae were clay jars for carrying wine and olive oil.','Амфорите са глинени съдове за пренасяне на вино и зехтин.','Amfory byly hliněné nádoby na víno a olivový olej.','Amfory boli hlinené nádoby na víno a olivový olej.','Amphoren waren Tonkrüge für Wein und Olivenöl.']],
 ['📌', ['Fibula','Фибула','Spona (fibula)','Spona (fibula)','Fibel'], ['A fibula is an ancient brooch – a safety pin for fastening clothes.','Фибулата е древна брошка – игла за закопчаване на дрехите.','Fibula je starověká spona – zavírací jehlice na oděv.','Fibula je staroveká spona – zatváracia ihlica na odev.','Eine Fibel ist eine antike Gewandnadel, eine Art Sicherheitsnadel.']],
 ['🏹', ['Arrowhead','Връх на стрела','Hrot šípu','Hrot šípu','Pfeilspitze'], ['The Thracians were famous horsemen and warriors.','Траките са известни като умели конници и воини.','Thrákové byli proslulí jezdci a bojovníci.','Trákovia boli preslávení jazdci a bojovníci.','Die Thraker waren berühmte Reiter und Krieger.']],
 ['💍', ['Gold earring','Златна обица','Zlatá náušnice','Zlatá náušnica','Goldener Ohrring'], ['Thracian goldsmiths made fine gold treasures, like the one found at Panagyurishte.','Тракийските златари правят прекрасни златни съкровища, като Панагюрското.','Thráčtí zlatníci vytvářeli nádherné zlaté poklady, jako je ten z Panagjurište.','Trácki zlatníci vytvárali nádherné zlaté poklady, ako je ten z Panagjurište.','Thrakische Goldschmiede schufen feine Goldschätze wie den von Panagjurischte.']]
];
st.edu = st.edu || { dig: 0, story: 0, ruler: 0 }; st.lessons = st.lessons || [];
QUESTS.push(['dig', 'ru', ['all', 'kids', 'students'], [['Archaeologist','Find artefacts at 2 digs'],['Археолог','Открий находки на 2 разкопки'],['Archeolog','Najdi nálezy na 2 vykopávkách'],['Archeológ','Nájdi nálezy na 2 vykopávkach'],['Archäologe','Finde Fundstücke bei 2 Grabungen']], 2],
 ['story', 'mu', ['all', 'students'], [['Historian','Follow the whole story of Plovdiv'],['Историк','Проследи цялата история на Пловдив'],['Historik','Projdi celý příběh Plovdivu'],['Historik','Prejdi celý príbeh Plovdivu'],['Historiker','Folge der ganzen Geschichte Plowdiws']], 1],
 ['ruler', 'vp', ['all', 'students'], [['Surveyor','Measure a route longer than 2 km'],['Геодезист','Измери маршрут, по-дълъг от 2 км'],['Zeměměřič','Změř trasu delší než 2 km'],['Geodet','Zmeraj trasu dlhšiu ako 2 km'],['Landvermesser','Miss eine Strecke über 2 km']], 1]);
{ const qp = questProg; questProg = function(){ const r = qp(); r.dig = st.edu.dig; r.story = st.edu.story; r.ruler = st.edu.ruler; return r; }; }
const realElev = (h) => Math.round(h > 0 ? h/VEX*10 + 160 : h*10 + 160);
/* pick the ground under the pointer by marching along the camera ray */
const _ray = new THREE.Vector3(), _o = new THREE.Vector3();
function pickGround(cx, cy){
 const r = $('gl').getBoundingClientRect(); _ray.set((cx - r.left)/r.width*2 - 1, -(cy - r.top)/r.height*2 + 1, .5).unproject(camera).sub(camera.position).normalize(); _o.copy(camera.position);
 let t = 0, st_ = 2, prev = 0; for (let i = 0; i < 4000; i++) { t += st_; const x = _o.x + _ray.x*t, y = _o.y + _ray.y*t, z = _o.z + _ray.z*t; if (y < H(x, z)) { let a = prev, b = t; for (let k = 0; k < 16; k++) { const m = (a + b)/2, mx = _o.x + _ray.x*m, mz = _o.z + _ray.z*m; if (_o.y + _ray.y*m < H(mx, mz)) b = m; else a = m; } return [_o.x + _ray.x*b, _o.z + _ray.z*b]; } prev = t; st_ = Math.min(30, 2 + t*.01); if (t > 9000) break; }
 return null;
}
let EDU = { tool: null }; const edu = $('edu');
const eduOpen = (html) => { edu.innerHTML = html; edu.hidden = false; };
let eduClose = () => { edu.hidden = true; EDU = { tool: null }; rulerClear(); lessonMarks([]); document.body.classList.remove('picking'); renderTools(); };
function renderTools(){ const box = $('tools'); box.innerHTML = ''; [['ruler','📏'],['lesson','🎓'],['story','📜'],['dig','⛏'],['order','🕰']].forEach(([k, ic]) => { const b = document.createElement('button'); b.innerHTML = '<i>' + ic + '</i><span>' + ET(k) + '</span>'; b.title = ET(k); b.setAttribute('data-k', k); b.setAttribute('aria-pressed', EDU.tool === k); b.onclick = () => { if (EDU.tool === k) eduClose(); else openTool(k); }; box.appendChild(b); }); }
function openTool(k){ eduClose(); EDU.tool = k; renderTools(); ({ ruler: rulerOpen, lesson: lessonHome, story: storyOpen, dig: digOpen, order: orderOpen })[k](); }
/* click detection on the map (short tap without dragging) */
{ let d0 = null; $('gl').addEventListener('pointerdown', e => { d0 = [e.clientX, e.clientY, performance.now()]; });
 $('gl').addEventListener('pointerup', e => { if (!d0 || !EDU.tool) return; const moved = Math.hypot(e.clientX - d0[0], e.clientY - d0[1]), dt = performance.now() - d0[2]; d0 = null; if (moved > 6 || dt > 450) return; const g = pickGround(e.clientX, e.clientY); if (!g) return; if (EDU.tool === 'ruler') rulerAdd(g); else if (EDU.tool === 'lesson' && EDU.edit) lessonAdd(g); }); }
/* --- ruler --- */
const rMat = new THREE.LineBasicMaterial({ color: '#f4d35e', depthTest: false, transparent: true }), rDot = new THREE.MeshBasicMaterial({ color: '#1d2b25', depthTest: false });
let rLine = null, rDots = [], RPTS = [];
function rulerClear(){ RPTS = []; if (rLine) { scene.remove(rLine); rLine.geometry.dispose(); rLine = null; } rDots.forEach(d => scene.remove(d)); rDots = []; }
function rulerOpen(){ document.body.classList.add('picking'); rulerRender(); }
function rulerAdd(g){ RPTS.push(g); rulerRender(); }
function rulerRender(){
 if (rLine) { scene.remove(rLine); rLine.geometry.dispose(); rLine = null; } rDots.forEach(d => scene.remove(d)); rDots = [];
 const prof = []; let dist = 0, up = 0, down = 0, maxS = 0;
 const P3 = []; for (let k = 0; k < RPTS.length; k++) { const [x, z] = RPTS[k]; const dot = new THREE.Mesh(new THREE.SphereGeometry(.9, 10, 8), rDot); dot.position.set(x, H(x, z) + .5, z); dot.renderOrder = 10; scene.add(dot); rDots.push(dot);
  if (k === 0) { prof.push([0, realElev(H(x, z))]); continue; } const [px, pz] = RPTS[k-1], L = Math.hypot(x - px, z - pz), n = Math.max(2, Math.ceil(L/3));
  for (let s = 1; s <= n; s++) { const qx = px + (x - px)*s/n, qz = pz + (z - pz)*s/n, e = realElev(H(qx, qz)), d = dist + L*s/n, pe = prof[prof.length-1]; const de = e - pe[1], dd = (d - pe[0])*10; if (de > 0) up += de; else down -= de; if (dd > 0) maxS = Math.max(maxS, Math.abs(de)/dd*100); prof.push([d, e]); }
  dist += L; }
 for (let k = 1; k < RPTS.length; k++) { const [px, pz] = RPTS[k-1], [x, z] = RPTS[k], L = Math.hypot(x - px, z - pz), n = Math.max(2, Math.ceil(L/2)); for (let s = 0; s <= n; s++) { const qx = px + (x - px)*s/n, qz = pz + (z - pz)*s/n; P3.push(new THREE.Vector3(qx, H(qx, qz) + .6, qz)); } }
 if (P3.length > 1) { rLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(P3), rMat); rLine.renderOrder = 9; scene.add(rLine); }
 const km = dist*10/1000; if (km > 2 && !st.edu.ruler) { st.edu.ruler = 1; save(); renderQuests(); }
 let svg = ''; if (prof.length > 1) { const W = 300, Hh = 90, e0 = Math.min(...prof.map(p => p[1])), e1 = Math.max(...prof.map(p => p[1])), rng = Math.max(10, e1 - e0), X = (d) => d/dist*W, Y = (e) => Hh - 6 - (e - e0)/rng*(Hh - 16);
  svg = `<svg viewBox="0 0 ${W} ${Hh}" class="prof"><polygon points="0,${Hh} ${prof.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ')} ${W},${Hh}" fill="#f4d35e" fill-opacity=".35"/><polyline points="${prof.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ')}" fill="none" stroke="#f4d35e" stroke-width="2"/><text x="4" y="12">${e1} m</text><text x="4" y="${Hh - 2}">${e0} m</text><text x="${W - 4}" y="${Hh - 2}" text-anchor="end">${km.toFixed(2)} km</text></svg>`; }
 const st0 = prof.length ? prof[0][1] : '–', st1 = prof.length ? prof[prof.length-1][1] : '–';
 eduOpen(`<h3>📏 ${ET('ruler')}</h3><p class="eh">${ET('rhint')}</p><div class="estat"><span>${ET('dist')}<b>${km.toFixed(2)} km</b></span><span>${ET('up')}<b>${Math.round(up)} m</b></span><span>${ET('down')}<b>${Math.round(down)} m</b></span><span>${ET('slope')}<b>${Math.round(maxS)} %</b></span><span>${ET('from')}<b>${st0} m</b></span><span>${ET('to')}<b>${st1} m</b></span></div>${svg}<div class="row"><button class="btn ghost" id="eundo">${ET('undo')}</button><button class="btn ghost" id="eclr">${ET('clear')}</button><button class="btn" id="ex">${ET('close')}</button></div>`);
 $('eundo').onclick = () => { RPTS.pop(); rulerRender(); }; $('eclr').onclick = () => { RPTS = []; rulerRender(); }; $('ex').onclick = eduClose;
}
/* --- lessons: teacher builds a route with tasks, students open it with a code --- */
let lMarks = [];
function lessonMarks(stops){ lMarks.forEach(m => m.el.remove()); lMarks = stops.map((s, i) => { const el = document.createElement('div'); el.className = 'lmark'; el.textContent = i + 1; $('labels').appendChild(el); return { el, x: s.x, z: s.z, y: H(s.x, s.z) + 2 }; }); }
window._eduStep = () => { if (!lMarks.length) return; const W = innerWidth, Hh = innerHeight; lMarks.forEach(m => { v.set(m.x, m.y, m.z).project(camera); const vis = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05; m.el.style.display = vis ? 'flex' : 'none'; if (vis) m.el.style.transform = `translate(${(v.x*.5+.5)*W}px, ${(-v.y*.5+.5)*Hh}px) translate(-50%,-100%)`; }); };
const enc = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/, ''), dec = (s) => JSON.parse(decodeURIComponent(escape(atob(s.trim().replace(/\s+/g, '')))));
const escH = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function lessonHome(){
 const mine = st.lessons.map((l, i) => `<li><button class="lnk" data-i="${i}">🎓 ${escH(l.t || '–')} (${l.s.length})</button></li>`).join('');
 eduOpen(`<h3>🎓 ${ET('lesson')}</h3><div class="row"><button class="btn" id="lnew">${ET('lnew')}</button></div><p class="eh">${ET('paste')}</p><textarea id="lcode" rows="2"></textarea><div class="row"><button class="btn ghost" id="lgo">${ET('start')}</button><button class="btn ghost" id="ex">${ET('close')}</button></div>${mine ? `<p class="eh"><b>${ET('mine')}</b></p><ul class="ll">${mine}</ul>` : ''}`);
 $('lnew').onclick = () => { EDU.edit = { t: '', s: [] }; lessonEdit(); };
 $('lgo').onclick = () => { try { const L = dec($('lcode').value); if (!L.s || !L.s.length) throw 0; lessonRun(L); } catch (e) { const t = $('toast'); t.textContent = ET('bad'); t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2000); } };
 edu.querySelectorAll('.lnk').forEach(b => b.onclick = () => { EDU.edit = JSON.parse(JSON.stringify(st.lessons[+b.dataset.i])); EDU.editIdx = +b.dataset.i; lessonEdit(); });
 $('ex').onclick = eduClose;
}
function lessonEdit(){
 const L = EDU.edit; document.body.classList.add('picking'); lessonMarks(L.s);
 eduOpen(`<h3>🎓 ${ET('lnew')}</h3><input id="lt" placeholder="${ET('ltitle')}" value="${escH(L.t)}"><p class="eh">${ET('lhint')}</p><ol class="lst">${L.s.map((s, i) => `<li><input data-i="${i}" data-k="q" placeholder="${ET('task')}" value="${escH(s.q)}"><input data-i="${i}" data-k="a" placeholder="${ET('ans')}" value="${escH(s.a || '')}"><button class="ib" data-del="${i}" aria-label="×">×</button></li>`).join('')}</ol><div class="row"><button class="btn" id="lsave" ${L.s.length ? '' : 'disabled'}>${ET('save')}</button><button class="btn ghost" id="ex">${ET('close')}</button></div><div id="lout"></div>`);
 $('lt').oninput = (e) => { L.t = e.target.value; };
 edu.querySelectorAll('ol input').forEach(inp => inp.oninput = () => { L.s[+inp.dataset.i][inp.dataset.k] = inp.value; });
 edu.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { L.s.splice(+b.dataset.del, 1); lessonEdit(); });
 edu.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => e.stopPropagation()));
 $('lsave').onclick = () => { if (EDU.editIdx != null) st.lessons[EDU.editIdx] = L; else { st.lessons.push(L); EDU.editIdx = st.lessons.length - 1; } save(); const code = enc(L);
  $('lout').innerHTML = `<p class="eh"><b>${ET('code')}</b></p><textarea rows="3" readonly id="lc">${code}</textarea><button class="btn ghost" id="lcp">${ET('copy')}</button>`;
  $('lc').onclick = () => $('lc').select(); $('lcp').onclick = () => { $('lc').select(); try { navigator.clipboard.writeText(code).then(() => { $('lcp').textContent = ET('copied'); }, () => { document.execCommand('copy'); $('lcp').textContent = ET('copied'); }); } catch (e) { document.execCommand('copy'); } }; };
 $('ex').onclick = eduClose;
}
function lessonAdd([x, z]){ EDU.edit.s.push({ x: Math.round(x), z: Math.round(z), q: '', a: '' }); lessonEdit(); const ins = edu.querySelectorAll('ol input[data-k="q"]'); if (ins.length) ins[ins.length - 1].focus(); }
function lessonRun(L){
 EDU.tool = 'lesson'; EDU.edit = null; EDU.run = { L, i: 0, done: {} }; document.body.classList.remove('picking'); lessonMarks(L.s); lessonStep();
}
function lessonStep(){
 const R = EDU.run, L = R.L, s = L.s[R.i], n = Object.keys(R.done).length;
 eduOpen(`<h3>🎓 ${escH(L.t || ET('lesson'))}</h3><div class="bar"><i style="width:${n/L.s.length*100}%"></i></div><p class="eh">${ET('stop')} ${R.i + 1} / ${L.s.length}${R.done[R.i] ? ' ✓' : ''}</p><p class="eq">${escH(s.q || '')}</p>${s.a ? `<input id="la" placeholder="…"><button class="btn ghost" id="lchk">${ET('check')}</button><p id="lres"></p>` : ''}<div class="row"><button class="btn ghost" id="lprev" ${R.i ? '' : 'disabled'}>${ET('prev')}</button><button class="btn" id="lfly">${ET('go')}</button><button class="btn ghost" id="lnext">${R.i < L.s.length - 1 ? ET('next') : ET('done')}</button></div>`);
 $('lfly').onclick = () => flyTo({ x: s.x, z: s.z, y: H(s.x, s.z) + 2, sight: true });
 if (s.a) { $('la').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') $('lchk').click(); }); $('lchk').onclick = () => { const ok = norm($('la').value).includes(norm(s.a)) && $('la').value.trim(); $('lres').textContent = ok ? ET('ok') : ET('no'); $('lres').className = ok ? 'ok' : 'bad'; if (ok) { R.done[R.i] = 1; st.qok = (st.qok || 0) + 1; save(); renderQuests(); } }; } else R.done[R.i] = 1;
 $('lprev').onclick = () => { R.i--; lessonStep(); }; $('lnext').onclick = () => { if (R.i < L.s.length - 1) { R.i++; lessonStep(); $('lfly').click(); } else eduClose(); };
}
/* --- story mode --- */
function storyOpen(){ EDU.si = 0; storyStep(); }
function storyStep(){
 const i = EDU.si, s = STORY[i]; st.era = s[2]; applyEra(); flyTo({ x: s[0], z: s[1], y: H(s[0], s[1]) + 2, sight: true });
 eduOpen(`<h3>📜 ${s[4][LI()]}</h3><div class="bar"><i style="width:${(i + 1)/STORY.length*100}%"></i></div><p class="eq">${s[5][LI()]}</p><div class="row"><button class="btn ghost" id="sp" ${i ? '' : 'disabled'}>${ET('prev')}</button><button class="btn" id="sn">${i < STORY.length - 1 ? ET('next') : ET('done')}</button></div>`);
 $('sp').onclick = () => { EDU.si--; storyStep(); }; $('sn').onclick = () => { if (EDU.si < STORY.length - 1) { EDU.si++; storyStep(); } else { st.edu.story = 1; st.era = 0; applyEra(); save(); renderQuests(); eduClose(); } };
}
/* --- archaeology dig --- */
function digOpen(){
 const tg = controls.target; let best = null, bd = 260; SG.forEach(q => { if (q.c !== 'ru') return; const d = Math.hypot(q.x - tg.x, q.z - tg.z); if (d < bd) { bd = d; best = q; } }); POI.forEach(p => { if (PCAT[p.id] !== 'ru') return; const d = Math.hypot(p.x - tg.x, p.z - tg.z); if (d < bd) { bd = d; best = { name: p.name }; } });
 if (!best) { eduOpen(`<h3>⛏ ${ET('digT')}</h3><p class="eq">${ET('digNo')}</p><div class="row"><button class="btn" id="ex">${ET('close')}</button></div>`); $('ex').onclick = eduClose; return; }
 const cells = Array.from({ length: 36 }, () => ({ d: 0, a: -1 })), picks = shuffle([0, 1, 2, 3, 4]).slice(0, 3); shuffle([...Array(36).keys()]).slice(0, 3).forEach((c, k) => { cells[c].a = picks[k]; cells[c].depth = 1 + Math.floor(Math.random()*3); });
 EDU.dig = { cells, left: 24, found: [], site: best.name ? (typeof best.name === 'string' ? best.name : '') : '' }; digRender();
}
function digRender(){
 const G = EDU.dig, over = G.found.length === 3 || G.left <= 0;
 const soil = ['#c9a36b', '#a87d4a', '#7d5a36', '#5a4028'];
 eduOpen(`<h3>⛏ ${ET('digT')}</h3><p class="eh">${escH(G.site ? bgName(G.site, '') : '')}</p><p class="eh">${ET('digH')}</p><div class="dig">${G.cells.map((c, i) => { const show = c.a >= 0 && c.d >= c.depth; return `<button data-i="${i}" style="background:${show ? '#f4e9c8' : soil[Math.min(3, c.d)]}" ${over || show || c.d >= 3 ? 'disabled' : ''}>${show ? ARTE[c.a][0] : ''}</button>`; }).join('')}</div><p class="eh">${ET('left')}: <b>${G.left}</b> · ${G.found.map(a => ARTE[a][0]).join(' ')}</p><div id="dfact">${G.found.length ? `<b>${ARTE[G.found[G.found.length - 1]][1][LI()]}</b> – ${ARTE[G.found[G.found.length - 1]][2][LI()]}` : ''}</div>${over ? `<p class="${G.found.length === 3 ? 'ok' : 'bad'}">${G.found.length === 3 ? ET('win') : ET('lose')}</p>` : ''}<div class="row">${over ? `<button class="btn ghost" id="dagain">${ET('again')}</button>` : ''}<button class="btn" id="ex">${ET('close')}</button></div>`);
 edu.querySelectorAll('.dig button').forEach(b => b.onclick = () => { const c = G.cells[+b.dataset.i]; c.d++; G.left--; if (c.a >= 0 && c.d >= c.depth && !G.found.includes(c.a)) { G.found.push(c.a); if (G.found.length === 3) { st.edu.dig++; save(); renderQuests(); } } digRender(); });
 if ($('dagain')) $('dagain').onclick = digOpen; $('ex').onclick = eduClose;
}
/* --- put events in order --- */
function orderOpen(){ const ev = shuffle(EVENTS.slice()).slice(0, 5); EDU.ord = { ev: shuffle(ev.slice()), picked: [] }; orderRender(); }
function orderRender(){
 const O = EDU.ord, done = O.picked.length === O.ev.length, right = done && O.picked.every((e, i, a) => !i || a[i-1][0] < e[0]);
 eduOpen(`<h3>🕰 ${ET('ordT')}</h3><p class="eh">${ET('ordH')}</p><ol class="ord">${O.picked.map(e => `<li>${e[1][LI()]}${done ? ` <b>${e[2]}</b>` : ''}</li>`).join('')}</ol><div class="evs">${O.ev.filter(e => !O.picked.includes(e)).map(e => `<button class="btn ghost" data-y="${e[0]}">${e[1][LI()]}</button>`).join('')}</div>${done ? `<p class="${right ? 'ok' : 'bad'}">${right ? ET('ordOk') : ET('ordNo')}</p>` : ''}<div class="row">${done ? `<button class="btn ghost" id="oagain">${ET('again')}</button>` : `<button class="btn ghost" id="oundo" ${O.picked.length ? '' : 'disabled'}>${ET('undo')}</button>`}<button class="btn" id="ex">${ET('close')}</button></div>`);
 edu.querySelectorAll('.evs button').forEach(b => b.onclick = () => { O.picked.push(O.ev.find(e => e[0] === +b.dataset.y)); if (O.picked.length === O.ev.length && O.picked.every((e, i, a) => !i || a[i-1][0] < e[0])) { st.qok = (st.qok || 0) + 1; save(); renderQuests(); } orderRender(); });
 if ($('oundo')) $('oundo').onclick = () => { O.picked.pop(); orderRender(); }; if ($('oagain')) $('oagain').onclick = orderOpen; $('ex').onclick = eduClose;
}
$('hbtn').onclick = () => { const o = $('binfo').hidden; $('binfo').hidden = !o; $('hbtn').setAttribute('aria-expanded', o); };
$('ctlb').onclick = () => { const o = document.body.classList.toggle('ctl-on'); $('ctlb').setAttribute('aria-expanded', o); };
if (innerWidth <= 700) { $('brand').classList.add('min'); $('bmin').textContent = '▸'; $('bmin').setAttribute('aria-expanded', false); }
$('bmin').onclick = () => { const m = $('brand').classList.toggle('min'); $('bmin').textContent = m ? '▸' : '▾'; $('bmin').setAttribute('aria-expanded', !m); };
/* --- hiking and bike trails from OpenStreetMap route relations --- */
EDT.cyc = ['Cycle routes (Bulgaria)','Веломаршрути (България)','Cyklotrasy (Bulharsko)','Cyklotrasy (Bulharsko)','Radrouten (Bulgarien)']; EDT.trails = ['Trails','Маршрути','Trasy','Trasy','Routen']; EDT.thint = ['Marked routes from OpenStreetMap. Pick one to see its length, ascent and elevation profile.','Маркирани маршрути от OpenStreetMap. Избери маршрут, за да видиш дължина, изкачване и профил.','Značené trasy z OpenStreetMap. Vyber trasu a uvidíš délku, stoupání a výškový profil.','Značené trasy z OpenStreetMap. Vyber trasu a uvidíš dĺžku, stúpanie a výškový profil.','Markierte Routen aus OpenStreetMap. Wähle eine für Länge, Anstieg und Höhenprofil.'];
const TRAILS = [];
if (MORE) { const TC = { yellow: '#f1c40f', blue: '#2e86de', green: '#27ae60', red: '#e74c3c', white: '#ecf0f1' };
 MORE.routes.forEach(r => { if (!r.n || r.n.startsWith('?')) return; let best = [], cur = []; r.p.forEach(q => { if (q[0] > -1890 && q[0] < 870 && q[1] > -470 && q[1] < 2650) cur.push(q); else { if (cur.length > best.length) best = cur; cur = []; } }); if (cur.length > best.length) best = cur; if (best.length < 8) return;
  let L = 0; for (let k = 1; k < best.length; k++) L += Math.hypot(best[k][0]-best[k-1][0], best[k][1]-best[k-1][1]); if (L < 60) return;
  const col = TC[(r.col || '').split(/[:;]/)[0]] || (r.t === 'mtb' ? '#e67e22' : '#c0392b');
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(best.map(q => new THREE.Vector3(q[0], H(q[0], q[1]) + .4, q[1]))), new THREE.LineBasicMaterial({ color: col })); scene.add(line);
  TRAILS.push({ n: r.n, ne: r.ne, t: r.t, col, p: best, L }); });
 TRAILS.sort((a, b) => a.L - b.L); }
function trailsOpen(){
 eduOpen(`<h3>🥾 ${ET('trails')}</h3><p class="eh">${ET('thint')}</p><ul class="ll">${TRAILS.map((t, i) => `<li><button class="lnk" data-i="${i}"><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${t.col};margin-right:6px"></i>${escH(bgName(t.n, t.ne))} · ${(t.L/100).toFixed(1)} km${t.t === 'mtb' ? ' 🚲' : ''}</button></li>`).join('')}</ul>${window._cycle && window._cycle.length ? `<p class="eh"><b>🚲 ${ET('cyc')}</b></p><ul class="ll">${window._cycle.slice(0, 40).map((c, i) => `<li><button class="cyc" data-i="${i}"><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#19c37d;margin-right:6px"></i>${escH((c.ref ? c.ref + ' · ' : '') + bgName(c.n, c.ne))} · ${Math.round(c.L/100)} km</button></li>`).join('')}</ul>` : ''}<div class="row"><button class="btn" id="ex">${ET('close')}</button></div>`);
 edu.querySelectorAll('.cyc').forEach(b => { b.className = 'lnk cyc2'; b.onclick = () => { const c = window._cycle[+b.dataset.i]; flyTo({ x: c.mid[0], z: c.mid[1], y: H(c.mid[0], c.mid[1]) + 2, sight: true }); }; });
 edu.querySelectorAll('.lnk:not(.cyc2)').forEach(b => b.onclick = () => { const t = TRAILS[+b.dataset.i], step = Math.max(1, Math.ceil(t.p.length/70)); EDU.tool = 'ruler'; renderTools(); document.body.classList.add('picking'); RPTS = t.p.filter((_, k) => k % step === 0 || k === t.p.length - 1).map(q => [q[0], q[1]]); rulerRender(); const m = t.p[Math.floor(t.p.length/2)]; flyTo({ x: m[0], z: m[1], y: H(m[0], m[1]) + 2, sight: true }); });
 $('ex').onclick = eduClose;
}
renderTools();
window._eduLang = () => { renderTools(); if (EDU.tool === 'ruler') rulerRender(); };

/* ---------- ground mode (walk / bike / drive at eye level) and guided tour ---------- */
Object.assign(EDT, {
 walk: ['Explore','Разходка','Průzkum','Prieskum','Erkunden'], tour: ['Tour','Обиколка','Prohlídka','Prehliadka','Rundflug'],
 wfoot: ['On foot','Пеша','Pěšky','Pešo','Zu Fuß'], wbike: ['Bike','Колело','Kolo','Bicykel','Fahrrad'], wcar: ['Car','Кола','Auto','Auto','Auto'],
 whint: ['W/S or ↑/↓ to move, A/D or ←/→ to turn. You start where the map is centred.','W/S или ↑/↓ за движение, A/D или ←/→ за завой. Започваш там, където е центрирана картата.','W/S nebo ↑/↓ pohyb, A/D nebo ←/→ zatáčení. Začínáš tam, kde je mapa vystředěná.','W/S alebo ↑/↓ pohyb, A/D alebo ←/→ zatáčanie. Začínaš tam, kde je mapa vycentrovaná.','W/S oder ↑/↓ bewegen, A/D oder ←/→ drehen. Du startest in der Kartenmitte.'],
 alt: ['Altitude','Надморска височина','Nadmořská výška','Nadmorská výška','Höhe'], speed: ['Speed','Скорост','Rychlost','Rýchlosť','Tempo'],
 tstop: ['Stop tour','Спри обиколката','Ukončit prohlídku','Ukončiť prehliadku','Tour beenden'], tskip: ['Next stop','Следваща спирка','Další zastávka','Ďalšia zastávka','Nächster Halt']
});
const WALK = { on: false, x: 0, z: 0, a: 0, mode: 'wfoot', btn: {} }, WSP = { wfoot: [1.4, 1.7, 5], wbike: [5, 1.9, 18], wcar: [14, 1.6, 50] };
function walkOpen(){
 const tg = controls.target; WALK.on = true; WALK.x = tg.x; WALK.z = tg.z; WALK.a = Math.atan2(tg.z - camera.position.z, tg.x - camera.position.x); document.body.classList.add('walking'); walkRender();
}
function walkRender(){
 eduOpen(`<h3>🚶 ${ET('walk')}</h3><div class="seg" id="wmode">${['wfoot', 'wbike', 'wcar'].map(m => `<button data-m="${m}" aria-pressed="${WALK.mode === m}">${ET(m)}</button>`).join('')}</div><p class="eh">${ET('whint')}</p><div class="wpad"><span></span><button data-k="f">▲</button><span></span><button data-k="l">◀</button><button data-k="b">▼</button><button data-k="r">▶</button></div><p class="eh">${ET('alt')}: <b id="walt"></b> · ${ET('speed')}: <b>${WSP[WALK.mode][2]} km/h</b></p><div class="row"><button class="btn" id="ex">${ET('close')}</button></div>`);
 edu.querySelectorAll('#wmode button').forEach(b => b.onclick = () => { WALK.mode = b.dataset.m; walkRender(); });
 edu.querySelectorAll('.wpad button').forEach(b => { const k = b.dataset.k; b.addEventListener('pointerdown', (e) => { e.preventDefault(); WALK.btn[k] = true; }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => { WALK.btn[k] = false; })); });
 $('ex').onclick = eduClose;
}
function walkExit(){ if (!WALK.on) return; WALK.on = false; WALK.btn = {}; document.body.classList.remove('walking'); const y = H(WALK.x, WALK.z); controls.target.set(WALK.x + Math.cos(WALK.a)*12, H(WALK.x + Math.cos(WALK.a)*12, WALK.z + Math.sin(WALK.a)*12), WALK.z + Math.sin(WALK.a)*12); camera.position.set(WALK.x - Math.cos(WALK.a)*40, y + 35, WALK.z - Math.sin(WALK.a)*40); }
let waltT = 0;
window._walkStep = (dt) => {
 if (!WALK.on) return; const k = held, b = WALK.btn, sp = WSP[WALK.mode];
 const fwd = (k['w'] || k['arrowup'] || b.f) ? 1 : (k['s'] || k['arrowdown'] || b.b) ? -.6 : 0, turn = (k['d'] || k['arrowright'] || b.r) ? 1 : (k['a'] || k['arrowleft'] || b.l) ? -1 : 0;
 WALK.a += turn * 1.6 * dt; const nx = WALK.x + Math.cos(WALK.a)*fwd*sp[0]*dt, nz = WALK.z + Math.sin(WALK.a)*fwd*sp[0]*dt;
 if (H(nx, nz) > -.3 || H(WALK.x, WALK.z) <= -.3) { WALK.x = nx; WALK.z = nz; }
 const y = H(WALK.x, WALK.z) + sp[1] + (fwd && WALK.mode === 'wfoot' ? Math.abs(Math.sin(performance.now()*.008))*.06 : 0), ax = WALK.x + Math.cos(WALK.a)*10, az = WALK.z + Math.sin(WALK.a)*10, ay = H(ax, az) + sp[1];
 camera.position.set(WALK.x, y, WALK.z); camera.lookAt(ax, y + Math.max(-4, Math.min(4, (ay - y)*.6)), az); controls.target.set(ax, ay - sp[1], az);
 waltT += dt; if (waltT > .5) { waltT = 0; const el = $('walt'); if (el) el.textContent = realElev(H(WALK.x, WALK.z)) + ' m'; }
};
/* guided tour: flies between highlights with a caption; any click on the map stops it */
const TOUR_IDS = [2, 3, 10, 21, 73, 45, 57, 58, 61, 65, 67];
let TOURS = null;
function tourOpen(){ TOURS = { i: -1, t: 0, list: TOUR_IDS.map(id => POI.find(p => p.id === id)).filter(Boolean) }; tourNext(); }
function tourNext(){
 if (!TOURS) return; TOURS.i++; if (TOURS.i >= TOURS.list.length) { eduClose(); return; } const p = TOURS.list[TOURS.i]; TOURS.t = 0;
 flyTo({ x: p.x, z: p.z, y: H(p.x, p.z) + 2, sight: true });
 eduOpen(`<h3>🎬 ${escH(p.name)}</h3><div class="bar"><i style="width:${(TOURS.i + 1)/TOURS.list.length*100}%"></i></div><p class="eq">${escH(p.desc)}</p><div class="row"><button class="btn ghost" id="tn">${ET('tskip')}</button><button class="btn" id="ex">${ET('tstop')}</button></div>`);
 $('tn').onclick = tourNext; $('ex').onclick = eduClose;
}
window._tourStep = (dt) => { if (!TOURS) return; if (flight) return; TOURS.t += dt; rotBy(.12*dt); if (TOURS.t > 9) tourNext(); };
$('gl').addEventListener('pointerdown', () => { if (TOURS) eduClose(); });
{ const ec = eduClose; eduClose = function(){ walkExit(); TOURS = null; ec(); }; }
{ const ot = openTool; openTool = function(k){ if (k === 'walk' || k === 'tour' || k === 'trails') { eduClose(); EDU.tool = k; renderTools(); (k === 'walk' ? walkOpen : k === 'tour' ? tourOpen : trailsOpen)(); } else ot(k); }; }
{ const rt = renderTools; renderTools = function(){ rt(); const box = $('tools'); [['walk', '🚶'], ['tour', '🎬'], ['trails', '🥾']].forEach(([k, ic]) => { const b = document.createElement('button'); b.innerHTML = '<i>' + ic + '</i><span>' + ET(k) + '</span>'; b.title = ET(k); b.setAttribute('data-k', k); b.setAttribute('aria-pressed', EDU.tool === k); b.onclick = () => { if (EDU.tool === k) eduClose(); else openTool(k); }; box.appendChild(b); }); }; }
renderTools();
window.WALKON = () => WALK.on;
/* ---------- loop ---------- */
function resize(){ const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w/h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
function toFlat(root){ const MAP = new Map(); root.traverse(o => { const m = o.material; if (!m || !m.isMeshLambertMaterial || String(m.onBeforeCompile).includes('uNight')) return;
  let n = MAP.get(m); if (!n) { n = new THREE.MeshPhongMaterial({ color: m.color, vertexColors: m.vertexColors, side: m.side, transparent: m.transparent, opacity: m.opacity, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits, emissive: m.emissive, flatShading: true, shininess: 0, specular: 0x000000, depthWrite: m.depthWrite }); MAP.set(m, n); }
  o.material = n; });
 for (let i = 0; i < ROADMATS.length; i++) if (MAP.has(ROADMATS[i])) ROADMATS[i] = MAP.get(ROADMATS[i]);
 root.traverse(o => { if (o.isInstancedMesh && !o.instanceColor) for (let i = 0; i < o.count; i++) o.setColorAt(i, new THREE.Color('#ffffff')); });
 return MAP; }
toFlat(scene);
scene.traverse(o => { if (o.isInstancedMesh) { if (!o.instanceColor) { for (let i = 0; i < o.count; i++) o.setColorAt(i, new THREE.Color('#ffffff')); } } });
paint(); renderDiary();
const v = new THREE.Vector3(), clock = new THREE.Clock();
let errShown = 0;
function showErr(e){ if (errShown++ > 3) return; let b = $('err'); if (!b) { b = document.createElement('pre'); b.id = 'err'; b.style.cssText = 'position:absolute;left:14px;top:140px;max-width:min(520px,calc(100% - 28px));max-height:40%;overflow:auto;background:#fff3f0;color:#7a1f10;border:1px solid #e0a090;border-radius:10px;padding:10px;font:12px/1.4 monospace;white-space:pre-wrap;z-index:9;pointer-events:auto'; document.getElementById('app').appendChild(b); } b.textContent += String(e && (e.stack || e.message) || e).slice(0, 600) + '\n'; }
addEventListener('error', (e) => showErr(e.error || e.message));
addEventListener('unhandledrejection', (e) => showErr(e.reason));
function frame(){
 requestAnimationFrame(frame);
 try { frameBody(); } catch (e) { showErr(e); }
}
function frameBody(){
 const dt = Math.min(.05, clock.getDelta());
 if (flight) {
  flight.t = Math.min(1, flight.t + dt/(flight.dur || 1.6)); const e = flight.t < .5 ? 2*flight.t**2 : 1 - (-2*flight.t+2)**2/2;
  controls.target.lerpVectors(flight.ft, flight.tt, e); camera.position.lerpVectors(flight.fc, flight.tc, e);
  camera.position.y += Math.sin(e*Math.PI) * (flight.dur > 5 ? 2500 : flight.dur > 2.5 ? 400 : 40);
  if (flight.t >= 1) { if (flight.p) collect(flight.p); flight = null; }
 }
 if (!flight && !(window.WALKON && window.WALKON())) { navStep(dt); groundStep(dt); }
 if (window._tourStep) window._tourStep(dt);
 qualityStep(dt);
 if (!flight && (BGC || window._noBG) && pampD(controls.target.x, controls.target.z) > 120 && !inResBox(controls.target.x, controls.target.z)) { controls.target.x = Math.max(-1890, Math.min(870, controls.target.x)); controls.target.z = Math.max(-470, Math.min(2650, controls.target.z)); }
 controls.update();
 if (window._fogB) { const fd_ = camera.position.distanceTo(controls.target), fk = Math.max(1, fd_/1500)*(fd_ > 5000 ? 5 : 1); scene.fog.near = window._fogB[0]*fk; scene.fog.far = window._fogB[1]*fk; }
 if (window._walkStep) window._walkStep(dt);
 const tgt = controls.target, dist = camera.position.distanceTo(tgt);
 { const nn = dist > 6000 ? 40 : dist > 1500 ? 6 : 1; if (camera.near !== nn) { camera.near = nn; camera.updateProjectionMatrix(); } }
 for (const p of POI) if (!st.visited[p.id] && dist < 120 && Math.hypot(tgt.x-p.x, tgt.z-p.z) < 18) collect(p);
 if (window._sunDir) { sun.position.copy(tgt).add(window._sunDir); sun.target.position.copy(tgt); moonL.position.set(tgt.x - window._sunDir.x, tgt.y + 260, tgt.z - window._sunDir.z + 80); moonL.target.position.copy(tgt); }
 if (precip.visible) {
  const sp = st.weather === 'snih' ? 9 : 70, a = pg.attributes.position.array;
  for (let i = 0; i < PN; i++) { a[i*3+1] -= sp*dt*(.7 + (i%5)*.1); if (st.weather === 'snih') a[i*3] += Math.sin(i + clock.elapsedTime)*dt*1.5; if (a[i*3+1] < 0) a[i*3+1] = 140; }
  pg.attributes.position.needsUpdate = true; precip.position.set(tgt.x, 0, tgt.z);
 }
 water.material.color.set(st.season === 'zima' ? '#a9c4d4' : '#8cc4dc');
 const et = clock.elapsedTime;
 train.position.x += 22*dt; if (train.position.x > 440) train.position.x = -440;
 boats.forEach((b,k) => { b.position.x += (k%2 ? -4 : 4.5)*dt; if (b.position.x > -142) b.position.x = -358; if (b.position.x < -358) b.position.x = -142; });
 const la = carLG.attributes.position.array;
 cars.forEach((c,i) => {
  const L = c.r.L, tot = L[L.length-1]; c.s += c.v*dt; if (c.r.k) { if (c.s > tot) { c.s = tot; c.v = -c.v; } if (c.s < 0) { c.s = 0; c.v = -c.v; } } else c.s = (c.s + tot) % tot;
  let k = 1; while (k < L.length-1 && L[k] < c.s) k++;
  const a = c.r.p[k-1], b = c.r.p[k], f = (c.s - L[k-1]) / Math.max(.001, L[k]-L[k-1]);
  const dx = b[0]-a[0], dz = b[1]-a[1], len = Math.hypot(dx,dz) || 1, side = (c.v > 0 ? 1 : -1) * (c.r.off || 1.2);
  const x = a[0] + dx*f - dz/len*side, z = a[1] + dz*f + dx/len*side, y = c.r.k ? H(x,z) + .14 : roadY(x,z) + .09;
  M.position.set(x, y, z); M.rotation.set(0, -Math.atan2(dz*Math.sign(c.v), dx*Math.sign(c.v)), 0); if (c.bus === undefined) { const k = c.r.k || .5; M.scale.set(k,k,k); M.updateMatrix(); carM.setMatrixAt(i, M.matrix); } else { M.scale.set(.62,.62,.62); M.updateMatrix(); busM.setMatrixAt(c.bus, M.matrix); }
  const lf = c.bus === undefined ? 1.1*(c.r.k || .5) : .85; la[i*3] = x + dx/len*Math.sign(c.v)*lf; la[i*3+1] = y + .4*(c.r.k || .5); la[i*3+2] = z + dz/len*Math.sign(c.v)*lf;
 });
 carM.instanceMatrix.needsUpdate = busM.instanceMatrix.needsUpdate = true; carLG.attributes.position.needsUpdate = true;
 birds.forEach((b,i) => {
  b.a += b.sp*dt; const [fx,fz,fr,fh] = b.f, x = fx + Math.cos(b.a)*fr*b.r, z = fz + Math.sin(b.a)*fr*b.r;
  M.position.set(x, H(fx,fz) + fh + b.h + Math.sin(et*.8+i)*1.5, z); M.rotation.set(0, -b.a, 0);
  M.scale.set(.9 * (.35 + .65*Math.abs(Math.sin(et*7 + i))), 1, .9); M.updateMatrix(); birdM.setMatrixAt(i, M.matrix);
 });
 birdM.instanceMatrix.needsUpdate = true;
 clouds.children.forEach(c => { c.position.x += 3*dt; if (c.position.x > 900) c.position.x = -1920; });
 const W = innerWidth, Hh = innerHeight;
 for (const p of POI) {
  v.set(p.x, p.y, p.z); const d = v.distanceTo(camera.position); v.project(camera);
  const vis = v.z < 1 && d < 520 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
  p.el.style.display = vis ? 'flex' : 'none';
  if (vis) { p.el.style.transform = `translate(${(v.x*.5+.5)*W}px, ${(-v.y*.5+.5)*Hh}px) translate(-50%, ${p.el.classList.contains('vil') ? '-50%' : 'calc(-100% - 25px)'})`; p.el.style.opacity = d > 330 ? .7 : 1; p.el.style.zIndex = String(1000 - Math.round(d)); }
 }
 const near = dist < 380; [vrMesh, postMesh, fenMesh, gardMesh, poolMesh, balMesh, swMesh, dMesh, chMesh, unitMesh, parkM].forEach(m => { if (m) m.visible = near && m.userData.eraOk !== false; });
 sightsStep();
 if (window._pstep) window._pstep(dt, et);
 if (window._lifeStep) window._lifeStep(dt, et);
 if (window._cstep) window._cstep(dt, et);
 if (window._provStep) window._provStep(dt, et);
 if (window._townMgr) window._townMgr(dt);
 if (window._resMgr) window._resMgr(dt);
 if (window._eduStep) window._eduStep();
 if (window._sndStep) window._sndStep(dt);
 if (window._liveStep) window._liveStep(dt);
 renderer.render(scene, camera);
}
/* ---------- ambient sound (synthesised in the browser, off until the visitor turns it on) and night stars ---------- */
{ const sb = $('snd'), ST = ['Sounds of the landscape','Звуци на природата','Zvuky krajiny','Zvuky krajiny','Klänge der Landschaft']; let AC = null, N = null; const SND = { tB: 2, tBell: 3 }; st.sound = false;
 const noise = () => { const b = AC.createBuffer(1, AC.sampleRate*2, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random()*2 - 1; const q = AC.createBufferSource(); q.buffer = b; q.loop = true; q.start(); return q; };
 const chain = (src, type, f, q) => { const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = AC.createGain(); g.gain.value = 0; src.connect(fl); fl.connect(g); g.connect(N); return g; };
 const start = () => { AC = new (window.AudioContext || window.webkitAudioContext)(); N = AC.createGain(); N.gain.value = 1; N.connect(AC.destination);
  SND.wind = chain(noise(), 'bandpass', 650, .5); SND.water = chain(noise(), 'bandpass', 1500, .7);
  const o = AC.createOscillator(); o.type = 'square'; o.frequency.value = 4300; const lf = AC.createOscillator(); lf.type = 'square'; lf.frequency.value = 26; const lg = AC.createGain(); lg.gain.value = .5; const am = AC.createGain(); am.gain.value = .5; lf.connect(lg); lg.connect(am.gain); o.connect(am); SND.cr = chain(am, 'bandpass', 4300, 6); o.start(); lf.start(); };
 const chirp = () => { const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), f = 2400 + Math.random()*2200, n = 2 + Math.floor(Math.random()*4); o.type = 'sine'; g.gain.value = 0; o.connect(g); g.connect(N);
  for (let k = 0; k < n; k++) { const a = t + k*.11; o.frequency.setValueAtTime(f, a); o.frequency.exponentialRampToValueAtTime(f*(1.25 + Math.random()*.3), a + .06); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(.22, a + .015); g.gain.linearRampToValueAtTime(0, a + .08); } o.start(t); o.stop(t + n*.11 + .1); };
 const bell = (vol) => { const t = AC.currentTime; [[1, 1], [2, .6], [2.4, .35], [3, .25], [4.2, .15]].forEach(([m, a]) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = 330*m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol*a, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + 3.2/m + .6); o.connect(g); g.connect(N); o.start(t); o.stop(t + 4.2); }); };
 const paintB = () => { sb.textContent = st.sound ? '🔊' : '🔇'; sb.setAttribute('aria-pressed', st.sound ? 'true' : 'false'); sb.title = ST[LI()]; sb.setAttribute('aria-label', ST[LI()]); }; paintB();
 const say = (m) => { const t = $('toast'); if (!t) return; t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3500); };
 sb.onclick = () => { st.sound = !st.sound; try { if (st.sound && !AC) start(); if (AC) { if (st.sound) { N.gain.value = 1; const pr = AC.resume(); chirp(); if (!st.music) mb.onclick();  const chk = () => { if (st.sound && AC.state !== 'running') say(['The browser is blocking sound in this view.','Браузърът блокира звука в този изглед.','Prohlížeč v tomto zobrazení blokuje zvuk.','Prehliadač v tomto zobrazení blokuje zvuk.','Der Browser blockiert hier den Ton.'][LI()]); }; if (pr && pr.then) pr.then(() => setTimeout(chk, 300), chk); else setTimeout(chk, 300); } else { N.gain.value = 0; if (st.music) mb.onclick(); else AC.suspend(); } } } catch (e) { st.sound = false; say('Sound: ' + (e && e.message || e)); } paintB(); };
/* regional folk-style music, composed on the fly: metre, scale and instruments follow the folklore region under the camera */
 const mb = $('mus'), MT = ['Folk music of the region','Народна музика на областта','Lidová hudba regionu','Ľudová hudba regiónu','Volksmusik der Region']; let MG = null; st.music = false;
 const REG = {
  rod: { n: ['Rhodopes – kaba gaida, slow song','Родопи – каба гайда, бавна песен','Rodopy – kaba gajda, pomalá píseň','Rodopy – kaba gajda, pomalá pieseň','Rhodopen – Kaba-Gaida, langsames Lied'], u: .46, m: [2, 2, 2, 2], sc: [0, 3, 5, 7, 10], f: 98, lead: 'gaida', drone: 1, drum: 0, split: .12 },
  thr: { n: ['Thrace – rachenitsa in 7/8, kaval','Тракия – ръченица в 7/8, кавал','Thrákie – račenica v 7/8, kaval','Trácia – račenica v 7/8, kaval','Thrakien – Ratschenitza im 7/8, Kaval'], u: .15, m: [2, 2, 3], sc: [0, 1, 4, 5, 7, 8, 10], f: 146.8, lead: 'kaval', drone: 0, drum: 1, split: .55 },
  shop: { n: ['Shopluk – fast horo, gadulka','Шоплук – бързо хоро, гъдулка','Šopsko – rychlé choro, gadulka','Šopsko – rýchle choro, gadulka','Schopluk – schnelles Horo, Gadulka'], u: .115, m: [2, 2], sc: [0, 2, 3, 5, 7], f: 164.8, lead: 'gadulka', drone: 2, drum: 1, split: .7 },
  pir: { n: ['Pirin – 7/8 with tambura','Пирин – 7/8 с тамбура','Pirin – 7/8 s tamburou','Pirin – 7/8 s tamburou','Pirin – 7/8 mit Tambura'], u: .17, m: [3, 2, 2], sc: [0, 2, 3, 5, 7, 8, 10], f: 130.8, lead: 'tambura', drone: 1, drum: 1, split: .6 },
  dob: { n: ['Dobrudzha – heavy slow dance, gadulka','Добруджа – тежък бавен танц, гъдулка','Dobrudža – těžký pomalý tanec, gadulka','Dobrudža – ťažký pomalý tanec, gadulka','Dobrudscha – schwerer langsamer Tanz, Gadulka'], u: .21, m: [2, 2, 3], sc: [0, 2, 4, 5, 7, 9, 10], f: 123.5, lead: 'gadulka', drone: 0, drum: 2, split: .3 },
  nor: { n: ['Northern Bulgaria – kopanitsa in 11/8','Северна България – копаница в 11/8','Severní Bulharsko – kopanica v 11/8','Severné Bulharsko – kopanica v 11/8','Nordbulgarien – Kopanitza im 11/8'], u: .135, m: [2, 2, 3, 2, 2], sc: [0, 2, 4, 5, 7, 9, 11], f: 146.8, lead: 'kaval', drone: 0, drum: 1, split: .6 },
  str: { n: ['Strandzha and the coast – gaida','Странджа и морето – гайда','Strandža a pobřeží – gajda','Strandža a pobrežie – gajda','Strandscha und Küste – Gaida'], u: .2, m: [2, 2], sc: [0, 2, 3, 5, 7, 8, 10], f: 146.8, lead: 'gaida', drone: 1, drum: 1, split: .4 } };
 const regAt = (x, z) => { const lon = 24.749 + x/8257, lat = 42.142 - z/11132; if (lon > 26.9 && lat > 43.3) return 'dob'; if (lon > 26.9 && lat < 42.75) return 'str'; if (lat > 42.75) return lon < 23.9 && lat < 43.2 ? 'shop' : 'nor'; if (lon < 23.9) return lat > 42.15 ? 'shop' : 'pir'; return lat < 41.93 ? 'rod' : 'thr'; };
 const MUS = { reg: null, ev: [], i: 0, t: 0, chk: 9, drone: [], bar: 0 };
 const fr = (R_, k) => { const L = R_.sc.length, o = Math.floor(k/L); return R_.f*2*Math.pow(2, (R_.sc[((k % L) + L) % L] + 12*o)/12); };
 const phrase = (R_, start, endOn) => { const ev = []; let k = start; for (let b = 0; b < 4; b++) R_.m.forEach((g, gi) => { const last = b === 3 && gi === R_.m.length - 1, parts = !last && Math.random() < R_.split ? (g === 3 ? (Math.random() < .5 ? [2, 1] : [1, 1, 1]) : [1, 1]) : [g];
   parts.forEach((d, pi) => { if (last) k = endOn; else { k += [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random()*7)]; if (b === 3) k += Math.sign(endOn - k); k = Math.max(-1, Math.min(R_.sc.length + 2, k)); } ev.push({ k, d, bar: gi === 0 && pi === 0 }); }); }); return ev; };
 const compose = (R_) => { const A = phrase(R_, 2, 0), B = phrase(R_, 4, 2); return A.concat(A, B, A); };
 const tone = (R_, e, t) => { const dur = e.d*R_.u, f = fr(R_, e.k), o = AC.createOscillator(), g = AC.createGain(), fl = AC.createBiquadFilter(); let peak = .14, a = .03, lead = R_.lead;
  if (lead === 'gaida') { o.type = 'sawtooth'; fl.type = 'bandpass'; fl.frequency.value = 1150; fl.Q.value = 1.4; peak = .2; a = .015; if (Math.random() < .5) { o.frequency.setValueAtTime(fr(R_, e.k + 1), t); o.frequency.setValueAtTime(f, t + .045); } else o.frequency.setValueAtTime(f, t); }
  else if (lead === 'kaval') { o.type = 'sine'; fl.type = 'lowpass'; fl.frequency.value = 3200; peak = .2; a = .04; o.frequency.setValueAtTime(f*2, t); if (Math.random() < .35) { o.frequency.setValueAtTime(fr(R_, e.k + 1)*2, t); o.frequency.setValueAtTime(f*2, t + .04); } }
  else if (lead === 'gadulka') { o.type = 'sawtooth'; fl.type = 'lowpass'; fl.frequency.value = 2100; peak = .11; a = .035; o.frequency.setValueAtTime(f, t); o.frequency.setValueAtTime(f*1.006, t + dur*.5); }
  else { o.type = 'triangle'; fl.type = 'lowpass'; fl.frequency.value = 2600; peak = .26; a = .004; o.frequency.setValueAtTime(f, t); }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a);
  if (lead === 'tambura') g.gain.exponentialRampToValueAtTime(.001, t + Math.max(.28, dur*1.5)); else { g.gain.setValueAtTime(peak, t + Math.max(a, dur - .03)); g.gain.linearRampToValueAtTime(0, t + dur + .02); }
  o.connect(fl); fl.connect(g); g.connect(MG); o.start(t); o.stop(t + Math.max(.35, dur*1.5) + .1); };
 const drum = (t, strong) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(strong ? 95 : 190, t); o.frequency.exponentialRampToValueAtTime(strong ? 48 : 120, t + .12); g.gain.setValueAtTime(strong ? .5 : .12, t); g.gain.exponentialRampToValueAtTime(.001, t + (strong ? .22 : .07)); o.connect(g); g.connect(MG); o.start(t); o.stop(t + .3); };
 const stopDrone = () => { MUS.drone.forEach(o => { try { o.stop(AC.currentTime + .6); } catch (e) {} }); MUS.drone = []; };
 const SEA = { jaro: { u: .92, sp: .12, n: ['spring','пролет','jaro','jar','Frühling'] }, leto: { u: 1, sp: 0, n: ['summer','лято','léto','leto','Sommer'] }, podzim: { u: 1.12, sp: -.12, n: ['autumn','есен','podzim','jeseň','Herbst'] }, zima: { u: 1.25, sp: -.22, n: ['winter, with bells','зима, със звънчета','zima, se zvonky','zima, so zvončekmi','Winter, mit Glöckchen'] } };
 let REC = {}, AU = null; fetch('music/manifest.json').then(r => r.ok ? r.json() : {}).then(j => { REC = j || {}; MUS.chk = 9; MUS.reg = MUS.reg && REC[MUS.reg] ? null : MUS.reg; }).catch(() => {});
 /* one audio element, first started inside the click on the sound button, so that phones allow it to keep playing */
 let AUel = null, AUtok = 0;
 const stopRec = () => { if (!AU) return; const a = AU, tk = ++AUtok; AU = null; let v = a.volume; const iv = setInterval(() => { v -= .08; if (tk !== AUtok) return clearInterval(iv); if (v <= 0) { clearInterval(iv); a.pause(); } else { try { a.volume = v; } catch (e) {} } }, 60); };
 const recFor = (key) => (REC[key] && REC[key].length ? REC[key] : REC.all && REC.all.length ? REC.all : null);
 const playRec = (key) => { const L = recFor(key), pool = L.length > 1 ? L.filter(q => q !== MUS.last) : L, tr = pool[Math.floor(Math.random()*pool.length)], T = AC.currentTime, tk = ++AUtok; MUS.last = tr; MUS.list = L; MUS.reg = key; MUS.cur = null; MUS.sea = st.season; stopDrone(); MG.gain.cancelScheduledValues(T); MG.gain.setTargetAtTime(0, T, .15);
  if (!AUel) AUel = new Audio(); const a = AUel, drop = () => { if (tk !== AUtok) return; AU = null; const k = L.indexOf(tr); if (k >= 0) L.splice(k, 1); MUS.reg = null; MUS.chk = 9; };
  a.onended = () => { if (tk === AUtok && st.music) playRec(key); }; a.onerror = drop; a.preload = 'auto'; a.onloadedmetadata = null;
  a.loop = L.length === 1; try { a.volume = 0; } catch (e) {} a.src = /^https?:/.test(tr.f) ? tr.f : 'music/' + tr.f; AU = a; say(['♪ Loading music…','♪ Музиката се зарежда…','♪ Načítám hudbu…','♪ Načítavam hudbu…','♪ Musik wird geladen…'][LI()], 20000);
  const pr = a.play(); const ok = () => { if (tk !== AUtok) return; say('♪ ' + tr.title + ' — ' + tr.author + ' (' + tr.licence + ')', 6000); let v = 0; const iv = setInterval(() => { v += .06; if (tk !== AUtok || v >= .75) { clearInterval(iv); if (tk === AUtok) { try { a.volume = .75; } catch (e) {} } } else { try { a.volume = v; } catch (e) {} } }, 60); };
  if (pr && pr.then) pr.then(ok, (e) => { if (tk !== AUtok) return; if (e && e.name === 'NotAllowedError') { AU = null; MUS.reg = null; MUS.chk = -3; } else if (!e || e.name !== 'AbortError') drop(); }); else ok(); };
 const NOM = ['Music plays on the website: anderko.github.io/bg-minimap','Музиката звучи на сайта: anderko.github.io/bg-minimap','Hudba hraje na webu: anderko.github.io/bg-minimap','Hudba hrá na webe: anderko.github.io/bg-minimap','Musik läuft auf der Website: anderko.github.io/bg-minimap'];
 const startReg = (key) => { if (recFor(key)) { if (AU && MUS.list === recFor(key)) { MUS.reg = key; MUS.sea = st.season; return; } return playRec(key); } stopRec(); stopDrone(); MUS.reg = key; MUS.cur = null; MUS.sea = st.season; MUS.list = null; if (!MUS.told) { MUS.told = 1; say('♪ ' + NOM[LI()], 6000); } return; const B_ = REG[key], sf = SEA[st.season] || SEA.leto, R_ = Object.assign({}, B_, { u: B_.u*sf.u, split: Math.max(.05, Math.min(.85, B_.split + sf.sp)), bells: st.season === 'zima' }), T = AC.currentTime; MUS.cur = R_; MUS.sea = st.season; MUS.reg = key; MUS.ev = compose(R_); MUS.i = 0; MUS.t = T + .9; MUS.loops = 0; MG.gain.cancelScheduledValues(T); MG.gain.setTargetAtTime(0, T, .15); MG.gain.setTargetAtTime(.9, T + .8, .3); stopDrone();
  if (R_.drone) [1, 1.5].forEach((m, n) => { const o = AC.createOscillator(), fl = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = R_.f*(R_.drone === 2 ? 2 : 1)*(n ? m : 1); fl.type = 'lowpass'; fl.frequency.value = 600; g.gain.setValueAtTime(0, T); g.gain.setTargetAtTime(n ? .025 : .06, T + .9, .4); o.connect(fl); fl.connect(g); g.connect(MG); o.start(T); MUS.drone.push(o); });
  say('♪ ' + R_.n[LI()] + ' · ' + sf.n[LI()], 4500); };
 const musStep = (dt) => { MUS.chk += dt; if (MUS.chk > 2) { MUS.chk = 0; const k = regAt(controls.target.x, controls.target.z); if (k !== MUS.reg || (MUS.sea !== st.season && !AU)) startReg(k); } const R_ = MUS.reg && MUS.cur; if (!R_) return; if (MUS.t < AC.currentTime - .5) MUS.t = AC.currentTime + .1;
  while (MUS.t < AC.currentTime + .3) { const e = MUS.ev[MUS.i]; if (e.bar && R_.drum) { let off = 0; R_.m.forEach((g, gi) => { drum(MUS.t + off*R_.u, gi === 0 || R_.drum === 2); if (g === 3 || R_.drum === 2) drum(MUS.t + (off + g - 1)*R_.u, false); off += g; }); } if (e.bar && R_.bells) [0, .5].forEach(q => { const o = AC.createOscillator(), g = AC.createGain(), a = MUS.t + q*R_.u*R_.m[0]; o.type = 'sine'; o.frequency.value = 2350 + q*600; g.gain.setValueAtTime(.07, a); g.gain.exponentialRampToValueAtTime(.001, a + .3); o.connect(g); g.connect(MG); o.start(a); o.stop(a + .35); }); tone(R_, e, MUS.t); MUS.t += e.d*R_.u; MUS.i++; if (MUS.i >= MUS.ev.length) { MUS.i = 0; MUS.ev = compose(R_); MUS.t += R_.u*R_.m.reduce((a, b) => a + b, 0); } } };
 const paintM = () => { mb.style.opacity = st.music ? 1 : .55; mb.setAttribute('aria-pressed', st.music ? 'true' : 'false'); mb.title = MT[LI()]; mb.setAttribute('aria-label', MT[LI()]); }; paintM();
 mb.onclick = () => { st.music = !st.music; try { if (st.music) { if (!AC) { start(); N.gain.value = st.sound ? 1 : 0; } if (!MG) { MG = AC.createGain(); MG.gain.value = 0; MG.connect(AC.destination); } AC.resume(); MUS.reg = null; MUS.chk = 0; try { startReg(regAt(controls.target.x, controls.target.z)); } catch (e) {} } else if (AC) { MG.gain.setTargetAtTime(0, AC.currentTime, .1); stopDrone(); stopRec(); MUS.reg = null; if (!st.sound) setTimeout(() => { if (!st.music && !st.sound) AC.suspend(); }, 700); } } catch (e) { st.music = false; say('Music: ' + (e && e.message || e)); } paintM(); };
 const CHURCH = () => { const out = []; SG.forEach(q => { if (q.c === 'ch') out.push([q.x, q.z]); }); TOWN_MAN.forEach(m => m.named.forEach(n => { if (n[2] === 'place_of_worship') out.push([n[0], n[1]]); })); Object.values(LMK).forEach(L => L.forEach(l => out.push([l.x, l.z]))); return out; }; let CH = null;
 const WF = SG.filter(q => q.c === 'wf').map(q => [q.x, q.z]);
 window._sndStep = (dt) => { if (AC && st.music) musStep(dt); if (!AC || !st.sound) return; const tg = controls.target, cp = camera.position, dist = Math.hypot(cp.x - tg.x, cp.y - tg.y, cp.z - tg.z), near = 1 - sm(120, 900, dist);
  const day = sm(-.12, .25, Math.sin((st.time - 6)/12*Math.PI)), rain = st.weather === 'dest', T = AC.currentTime, set = (g, v) => g.gain.setTargetAtTime(v, T, .5);
  let wd = 1e9; WF.forEach(q => { wd = Math.min(wd, Math.hypot(q[0] - tg.x, q[1] - tg.z)); }); if (tg.x > -362 && tg.x < -138) wd = Math.min(wd, Math.abs(tg.z + 156) + 6);
  const sea = BGC && patchH(BGC.dem, tg.x, tg.z) <= -15.6 && tg.x > 20000;
  set(SND.wind, .012 + .1*sm(400, 4000, dist) + (rain ? .1 : 0) + (st.weather === 'snih' ? .08 : 0) + (st.season === 'podzim' ? .03 + .03*Math.sin(T*.45) : st.season === 'zima' ? .04 + .03*Math.sin(T*.3) : 0));
  set(SND.water, Math.max(.5*(1 - sm(6, 60, wd))*near, sea ? .3*(.6 + .4*Math.sin(T*.9))*(1 - sm(300, 2500, dist)) : 0, rain ? .25 : 0));
  set(SND.cr, day < .2 && !rain && (st.season === 'leto' || st.season === 'jaro') ? .05*near : 0);
  SND.tB -= dt; if (SND.tB < 0) { SND.tB = .4 + Math.random()*2.2; if (day > .4 && !rain && st.season !== 'zima' && dist < 1500 && !sea) chirp(); }
  const hgt = H(tg.x, tg.z), lonT = 24.749 + tg.x/8257, coast = lonT > 27.35 && hgt < 8;
  SND.tR = (SND.tR || 3) - dt; if (SND.tR < 0) { SND.tR = 2.5 + Math.random()*5; if (day > .3 && dist < 1500) {
   if (coast) { const n = 2 + Math.floor(Math.random()*3); for (let k = 0; k < n; k++) { const o = AC.createOscillator(), g = AC.createGain(), a = T + k*.33; o.type = 'triangle'; o.frequency.setValueAtTime(1500 + Math.random()*300, a); o.frequency.exponentialRampToValueAtTime(950, a + .26); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(.12, a + .04); g.gain.linearRampToValueAtTime(0, a + .28); o.connect(g); g.connect(N); o.start(a); o.stop(a + .3); } }
   else if (hgt > 95 && st.season !== 'zima') { const n = 3 + Math.floor(Math.random()*5); for (let k = 0; k < n; k++) { const o = AC.createOscillator(), g = AC.createGain(), a = T + k*(.18 + Math.random()*.2); o.type = 'sine'; o.frequency.value = 1700 + Math.random()*900; g.gain.setValueAtTime(.09, a); g.gain.exponentialRampToValueAtTime(.001, a + .35); o.connect(g); g.connect(N); o.start(a); o.stop(a + .4); } } } }
  if (day > .6 && !rain && st.season === 'leto' && hgt < 45 && tg.z > -8000 && !coast) set(SND.cr, .025*near);
  SND.tS = (SND.tS || 4) - dt; if (SND.tS < 0) { SND.tS = 5 + Math.random()*7; if (day > .4 && dist < 1500 && !rain && !coast) {
   if (st.season === 'jaro') [[0, 659], [.42, 523]].forEach(([q, f]) => { const o = AC.createOscillator(), g = AC.createGain(), a = T + q; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(.14, a + .04); g.gain.linearRampToValueAtTime(0, a + .3); o.connect(g); g.connect(N); o.start(a); o.stop(a + .35); });
   else if (st.season === 'zima' || st.season === 'podzim') for (let k = 0; k < 2 + Math.floor(Math.random()*2); k++) { const o = AC.createOscillator(), fl = AC.createBiquadFilter(), g = AC.createGain(), a = T + k*.38; o.type = 'sawtooth'; o.frequency.setValueAtTime(520, a); o.frequency.linearRampToValueAtTime(430, a + .22); fl.type = 'bandpass'; fl.frequency.value = 1300; fl.Q.value = 2.5; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(.16, a + .03); g.gain.linearRampToValueAtTime(0, a + .25); o.connect(fl); fl.connect(g); g.connect(N); o.start(a); o.stop(a + .3); } } }
  SND.tBell -= dt; if (SND.tBell < 0) { SND.tBell = 25 + Math.random()*30; if (!CH || CH.n !== TOWN_MAN.length) { CH = CHURCH(); CH.n = TOWN_MAN.length; } let d = 1e9; for (const q of CH) { const e = Math.hypot(q[0] - tg.x, q[1] - tg.z); if (e < d) d = e; } if (d < 14 && dist < 200 && day > .3) { const v = .12*(1 - sm(3, 14, d)) + .04; bell(v); setTimeout(() => { if (st.sound) bell(v*.8); }, 1400); } }
 };
 const SN = 900, sp = new Float32Array(SN*3); for (let i = 0; i < SN; i++) { const y = .04 + .96*Math.random(), a = Math.random()*6.283, r = Math.sqrt(1 - y*y); sp[i*3] = Math.cos(a)*r*18000; sp[i*3+1] = y*18000; sp[i*3+2] = Math.sin(a)*r*18000; }
 const sgm = new THREE.BufferGeometry(); sgm.setAttribute('position', new THREE.BufferAttribute(sp, 3)); const stars = new THREE.Points(sgm, new THREE.PointsMaterial({ color: '#ffffff', size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); stars.frustumCulled = false; stars.visible = false; scene.add(stars);
 const snd0 = window._sndStep; window._sndStep = (dt) => { const day = sm(-.12, .25, Math.sin((st.time - 6)/12*Math.PI)), clear = st.weather === 'jasno' ? 1 : st.weather === 'oblacno' ? .3 : 0, o = Math.max(0, 1 - day*2.5)*clear; stars.visible = o > .01; if (stars.visible) { stars.material.opacity = o; stars.position.set(camera.position.x, camera.position.y, camera.position.z); } snd0(dt); };
}
/* ---------- live detail from OpenStreetMap: real buildings, streets and named places for any spot in the country.
   It needs permission to fetch from the internet (e.g. on GitHub Pages); where that is blocked it switches itself off. ---------- */
{ const TS = 240, LIVE = new Map(), EMPTY = new Set(), DEMT = new Map(); let busy = false, okNet = null, cool = 0, tk = 0, fails = 0;
 const EPS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
 const LON = x => 24.749 + x/8257, LAT = z => 42.142 - z/11132, PX = lon => Math.round((lon - 24.749)*82570)/10, PZ = lat => Math.round((42.142 - lat)*111320)/10;
 const LT_ = { load: ['Loading details from OpenStreetMap…','Зареждане на детайли от OpenStreetMap…','Načítám detaily z OpenStreetMap…','Načítavam detaily z OpenStreetMap…','Lade Details von OpenStreetMap…'], busy: ['The map server is busy, trying again soon.','Сървърът е зает, нов опит след малко.','Mapový server je vytížený, zkusím to znovu.','Mapový server je vyťažený, skúsim to znova.','Der Kartenserver ist ausgelastet, neuer Versuch folgt.'] };
 const say = (m, ms) => { const t = $('toast'); if (!t) return; t.textContent = m; t.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => t.classList.remove('show'), ms || 2500); };
 const fetchT = async (url, opt, ms) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { return await fetch(url, Object.assign({ signal: c.signal }, opt)); } finally { clearTimeout(t); } };
 const getOSM = (b) => { const q = `[out:json][timeout:25][bbox:${LAT(b[3]).toFixed(5)},${LON(b[0]).toFixed(5)},${LAT(b[2]).toFixed(5)},${LON(b[1]).toFixed(5)}];(way[building];way[highway];way[waterway];way[natural~"^(water|wood|beach)$"];way[landuse];way[leisure~"^(park|garden|pitch|stadium)$"];way[railway=rail];node[name][~"^(amenity|tourism|historic|place)$"~"."];);out geom qt;`;
  /* ask all map servers at once and take the first good answer; the main OSM API joins after a short head start */
  return new Promise((res) => { const cs = []; let left = EPS.length + 1, done = false, net = 0; const body = 'data=' + encodeURIComponent(q);
   const fin = (els) => { if (done) return; if (els) { done = true; cs.forEach(c => { try { c.abort(); } catch (e) {} }); res(els); } else if (--left === 0) { if (!net && okNet === null) okNet = false; res(null); } };
   EPS.forEach(ep => { const c = new AbortController(), t = setTimeout(() => c.abort(), 30000); cs.push(c); fetch(ep, { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: c.signal }).then(r => { net++; return r.ok ? r.json() : null; }).then(j => fin(j && j.elements ? j.elements : null)).catch(e => { if (e && e.name === 'AbortError') net++; fin(null); }).then(() => clearTimeout(t)); });
   setTimeout(() => { if (done) return; osmApi([LON(b[0]), LAT(b[3]), LON(b[1]), LAT(b[2])], 0).then(e => { if (e) net++; fin(e); }).catch(() => fin(null)); }, 1200); }); };
 /* tiles are kept in the browser (IndexedDB) for 30 days, so a second visit is instant */
 const dbp = new Promise((res) => { try { const rq = indexedDB.open('bg3d-live', 1); rq.onupgradeneeded = () => rq.result.createObjectStore('t'); rq.onsuccess = () => res(rq.result); rq.onerror = () => res(null); } catch (e) { res(null); } });
 const dbGet = (k) => dbp.then(db => db ? new Promise((res) => { try { const g = db.transaction('t').objectStore('t').get(k); g.onsuccess = () => res(g.result && Date.now() - g.result.at < 2592e6 ? g.result.T : null); g.onerror = () => res(null); } catch (e) { res(null); } }) : null);
 const dbPut = (k, T) => dbp.then(db => { if (db) try { db.transaction('t', 'readwrite').objectStore('t').put({ at: Date.now(), T }, k); } catch (e) {} });
 let TIDXS = null; fetch('tiles/index.json').then(r => r.ok ? r.json() : null).then(j => { if (j && j.v === 2 && j.keys) { TIDXS = new Set(j.keys.split(' ')); EMPTY.clear(); } }).catch(() => {});
 const unpack = (J_, b) => { const P = (f) => { const o = []; for (let k = 0; k < f.length; k += 2) o.push([b[0] + f[k]/10, b[2] + f[k+1]/10]); return o; };
  return { name: J_.n || '', nameEn: J_.e || '', place: 'village', bld: J_.b.map(q => ({ lv: q[0], t: q[1] || 'yes', a: q[2], p: P(q[3]) })), roads: J_.r.map(q => ({ t: q[0], p: P(q[1]) })), wl: J_.w.map(q => ({ t: q[0], n: q[1], p: P(q[2]) })), water: J_.a.map(P), lu: J_.l.map(q => [q[0], P(q[1])]), rail: J_.t.map(P), named: (() => { const c = {}; return J_.m.filter(q => { c[q[2]] = (c[q[2]] || 0) + 1; return c[q[2]] <= (['restaurant', 'cafe', 'bar', 'pub', 'fast_food', 'hotel', 'guest_house', 'pharmacy', 'artwork', 'memorial', 'school'].includes(q[2]) ? 10 : 30); }).map(q => [b[0] + q[0]/10, b[2] + q[1]/10, q[2], q[3], q[4], q[5]]); })() }; };
 const PRE = new Map(), want = (i, j) => { const key = 'live' + i + '_' + j; if (!PRE.has(key)) { const b = [i*TS, i*TS + TS, j*TS, j*TS + TS]; PRE.set(key, (async () => { if (TIDXS) { if (!TIDXS.has(i + '_' + j)) return { bld: [], roads: [] }; const [r, dem] = await Promise.all([fetch('tiles/' + i + '_' + j + '.json'), getDEM(b)]); if (!r.ok || !dem) return null; const T = unpack(await r.json(), b); T.dem = dem; return T; } const c = await dbGet(key); if (c) return c; const [els, dem] = await Promise.all([getOSM(b), getDEM(b)]); if (!els || !dem) return null; okNet = true; const T = parse(els, b); T.dem = dem; dbPut(key, T); return T; })().catch(() => null)); if (PRE.size > 40) PRE.delete(PRE.keys().next().value); } return PRE.get(key); };
 /* fallback: the main OpenStreetMap API (XML); big areas are split into quarters */
 const osmApi = async (q, depth) => { const r = await fetchT('https://api.openstreetmap.org/api/0.6/map?bbox=' + q.map(v => v.toFixed(5)).join(','), {}, 30000);
  if (r.status === 400 && depth < 2) { const mx = (q[0] + q[2])/2, my = (q[1] + q[3])/2; let out = []; for (const s of [[q[0], q[1], mx, my], [mx, q[1], q[2], my], [q[0], my, mx, q[3]], [mx, my, q[2], q[3]]]) { const e = await osmApi(s, depth + 1); if (!e) return null; out = out.concat(e); } const seen = new Set(); return out.filter(e => { const k = e.type + e.id; if (seen.has(k)) return false; seen.add(k); return true; }); }
  if (!r.ok) return null; const d = new DOMParser().parseFromString(await r.text(), 'text/xml'), N = new Map(), out = [], tags = (n) => { const t = {}; for (const c of n.children) if (c.tagName === 'tag') t[c.getAttribute('k')] = c.getAttribute('v'); return t; };
  for (const n of d.getElementsByTagName('node')) { const lat = +n.getAttribute('lat'), lon = +n.getAttribute('lon'); N.set(n.getAttribute('id'), { lat, lon }); if (n.children.length) { const t = tags(n); if (t.name) out.push({ type: 'node', id: n.getAttribute('id'), lat, lon, tags: t }); } }
  for (const w of d.getElementsByTagName('way')) { const g = []; for (const c of w.children) if (c.tagName === 'nd') { const p = N.get(c.getAttribute('ref')); if (p) g.push(p); } out.push({ type: 'way', id: w.getAttribute('id'), geometry: g, tags: tags(w) }); }
  return out; };
 const demTile = (tx, ty) => { const k = tx + '/' + ty; if (DEMT.has(k)) return DEMT.get(k); const pr = new Promise((res) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { try { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c2 = cv.getContext('2d'); c2.drawImage(im, 0, 0); res(c2.getImageData(0, 0, 256, 256).data); } catch (e) { res(null); } }; im.onerror = () => res(null); im.src = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/${tx}/${ty}.png`; }); DEMT.set(k, pr); if (DEMT.size > 24) DEMT.delete(DEMT.keys().next().value); return pr; };
 const getDEM = async (b) => { const n = 4096, l2x = lo => (lo + 180)/360*n, l2y = la => (1 - Math.log(Math.tan(la*Math.PI/180) + 1/Math.cos(la*Math.PI/180))/Math.PI)/2*n, nx = TS/5 + 1, el = new Array(nx*nx), T = {};
  for (let tx = Math.floor(l2x(LON(b[0]))); tx <= Math.floor(l2x(LON(b[1]))); tx++) for (let ty = Math.floor(l2y(LAT(b[2]))); ty <= Math.floor(l2y(LAT(b[3]))); ty++) T[tx + '/' + ty] = await demTile(tx, ty);
  for (let j = 0; j < nx; j++) for (let i = 0; i < nx; i++) { const fx = l2x(LON(b[0] + i*5)), fy = l2y(LAT(b[2] + j*5)), tx = Math.floor(fx), ty = Math.floor(fy), d = T[tx + '/' + ty]; if (!d) return null; const k = (Math.min(255, Math.floor((fy - ty)*256))*256 + Math.min(255, Math.floor((fx - tx)*256)))*4; el[j*nx + i] = Math.round(d[k]*256 + d[k+1] + d[k+2]/256 - 32768); }
  return { x0: b[0], z0: b[2], dx: 5, nx, nz: nx, el }; };
 const LUK = { residential: 'r', industrial: 'i', commercial: 'c', retail: 'c', cemetery: 'cm', grass: 'g', meadow: 'g', forest: 'w', railway: 'i', construction: 'i', religious: 'c', vineyard: 'v', orchard: 'o', farmland: 'f' };
 const AM = ['restaurant', 'cafe', 'bar', 'pub', 'fast_food', 'theatre', 'library', 'place_of_worship', 'townhall', 'university', 'school', 'cinema', 'marketplace', 'fountain', 'pharmacy', 'hospital', 'community_centre'], TO = ['museum', 'hotel', 'guest_house', 'attraction', 'viewpoint', 'artwork', 'gallery'];
 const parse = (els, b) => { const ins = (x, z, m) => x >= b[0] - m && x <= b[1] + m && z >= b[2] - m && z <= b[3] + m, T = { name: '', nameEn: '', place: 'village', bld: [], roads: [], wl: [], water: [], lu: [], rail: [], named: [] }, seen = new Set();
  const runs = (p) => { const out = []; let cur = []; p.forEach(q => { if (ins(q[0], q[1], 0)) cur.push(q); else { if (cur.length > 1) out.push(cur); cur = []; } }); if (cur.length > 1) out.push(cur); return out; };
  const clampP = (p) => p.map(q => [Math.min(b[1], Math.max(b[0], q[0])), Math.min(b[3], Math.max(b[2], q[1]))]);
  const addN = (x, z, t) => { const c = t.historic || (TO.includes(t.tourism) && t.tourism) || (AM.includes(t.amenity) && t.amenity) || (t.leisure === 'park' && 'park') || ((t.place === 'town' || t.place === 'village' || t.place === 'city') && 'town'); if (!c || !t.name || seen.has(t.name) || !ins(x, z, 0)) return; seen.add(t.name); T.named.push([x, z, c, t.name, t['name:en'] || '', t.religion || '']); if (c === 'town' && !T.name) { T.name = t.name; T.nameEn = t['name:en'] || ''; } };
  els.forEach(e => { const t = e.tags || {}; if (e.type === 'node') { addN(PX(e.lon), PZ(e.lat), t); return; } if (e.type !== 'way' || !e.geometry) return; const p = e.geometry.filter(Boolean).map(g => [PX(g.lon), PZ(g.lat)]); if (p.length < 2) return;
   if (t.name) addN(Math.round(p.reduce((a, q) => a + q[0], 0)/p.length*10)/10, Math.round(p.reduce((a, q) => a + q[1], 0)/p.length*10)/10, t);
   if (t.building) { if (ins(p[0][0], p[0][1], 0)) T.bld.push({ p, lv: +(t['building:levels'] || 0) || 0, t: t.building, a: t.amenity || t.historic || t.tourism || '' }); }
   else if (t.highway) { if (!['footway', 'path', 'steps', 'cycleway', 'service', 'track', 'corridor', 'elevator', 'platform', 'proposed', 'construction'].includes(t.highway)) runs(p).forEach(r => T.roads.push({ t: t.highway, p: r })); }
   else if (t.waterway) runs(p).forEach(r => T.wl.push({ t: t.waterway, p: r, n: t.name || '' }));
   else if (t.railway === 'rail') runs(p).forEach(r => T.rail.push(r));
   else if (p.length > 2 && p.some(q => ins(q[0], q[1], 0))) { const c = clampP(p); if (t.natural === 'water') T.water.push(c); else if (t.landuse && LUK[t.landuse]) T.lu.push([LUK[t.landuse], c]); else if (t.leisure === 'park' || t.leisure === 'garden') T.lu.push(['p', c]); else if (t.leisure === 'pitch' || t.leisure === 'stadium') T.lu.push(['s', c]); else if (t.natural === 'wood') T.lu.push(['w', c]); else if (t.natural === 'beach') T.lu.push(['r', c]); } });
  return T; };
 const hideInst = (b) => { const sv = []; REGIONS.forEach(r => r.pv.traverse(o => { if (!o.isInstancedMesh || !o.instanceMatrix) return; const a = o.instanceMatrix.array; let ch = false; for (let i = 0; i < o.count; i++) { const k = i*16, x = a[k+12], z = a[k+14]; if (x > b[0] && x < b[1] && z > b[2] && z < b[3] && (a[k] || a[k+5] || a[k+10])) { sv.push([o, i, a.slice(k, k + 12)]); for (let n = 0; n < 12; n++) a[k+n] = 0; ch = true; } } if (ch) o.instanceMatrix.needsUpdate = true; })); return sv; };
 const showInst = (sv) => { const touched = new Set(); sv.forEach(([o, i, m]) => { o.instanceMatrix.array.set(m, i*16); touched.add(o); }); touched.forEach(o => { o.instanceMatrix.needsUpdate = true; }); };
 const blocked = (b) => (b[1] > -1900 && b[0] < 880 && b[3] > -480 && b[2] < 2660) || TOWN_MAN.concat(RES_MAN).some(m => b[1] > m.bbox[0] && b[0] < m.bbox[1] && b[3] > m.bbox[2] && b[2] < m.bbox[3]) || [PAMP, CHEP].filter(Boolean).some(j => { const D = j.dem; return b[1] > D.x0 && b[0] < D.x0 + (D.nx-1)*D.dx && b[3] > D.z0 && b[2] < D.z0 + (D.nz-1)*D.dx; });
 const loadTile = async (i, j, quiet) => { const key = 'live' + i + '_' + j, b = [i*TS, i*TS + TS, j*TS, j*TS + TS]; busy = true; if (!quiet) say(LT_.load[LI()], 20000);
  try { const T = await want(i, j); if (!T) { PRE.delete(key); if (okNet !== false) { fails++; cool = performance.now() + 15000; if (!quiet) say(LT_.busy[LI()]); else $('toast').classList.remove('show'); } else $('toast').classList.remove('show'); return; }
   if (T.bld.length + T.roads.length < 3) { EMPTY.add(key); $('toast').classList.remove('show'); return; }
   const fineR = [PROV, EAST].filter(Boolean).find(q => { const D = q.dem; return b[0] > D.x0 && b[1] < D.x0 + (D.nx-1)*D.dx && b[2] > D.z0 && b[3] < D.z0 + (D.nz-1)*D.dx; });
   const m = { key, bbox: b, island: !fineR, named: [], name: T.name, nameEn: T.nameEn, live: true }; REGIONS.forEach(r => r.addBox(key, b));
   const h = installTown(m, T); h.sv = hideInst(b); LIVE.set(key, { m, h, cx: b[0] + TS/2, cz: b[2] + TS/2 }); $('toast').classList.remove('show');
  } catch (e) { EMPTY.add(key); showErr(e); } finally { busy = false; } };
 const dropTile = (key) => { const L = LIVE.get(key); LIVE.delete(key); showInst(L.h.sv || []); unloadTown(L.m); REGIONS.forEach(r => r.dropBox(key)); };
 window._liveStep = (dt) => { tk += dt; if (tk < .5) return; tk = 0; if (okNet === false || !BGC) return; const tg = controls.target, cp = camera.position, dist = Math.hypot(cp.x - tg.x, cp.y - tg.y, cp.z - tg.z);
  LIVE.forEach((L, key) => { if (Math.hypot(L.cx - tg.x, L.cz - tg.z) > 1100 + Math.min(600, dist)) dropTile(key); });
  const D = BGC.dem, tileOK = (i, j) => { const key = 'live' + i + '_' + j, b = [i*TS, i*TS + TS, j*TS, j*TS + TS]; return !LIVE.has(key) && !EMPTY.has(key) && !blocked(b) && b[0] > D.x0 && b[1] < D.x0 + (D.nx-1)*D.dx && b[2] > D.z0 && b[3] < D.z0 + (D.nz-1)*D.dx; };
  /* while flying somewhere, start fetching the destination tile right away */
  if (flight && flight.tt && flight.tc && performance.now() > cool && Math.hypot(flight.tc.x - flight.tt.x, flight.tc.y - flight.tt.y, flight.tc.z - flight.tt.z) < 650) { const i = Math.floor(flight.tt.x/TS), j = Math.floor(flight.tt.z/TS); if (tileOK(i, j)) want(i, j); }
  if (busy || flight || dist > 650 || performance.now() < cool) return; if (tg.x < D.x0 || tg.x > D.x0 + (D.nx-1)*D.dx || tg.z < D.z0 || tg.z > D.z0 + (D.nz-1)*D.dx) return;
  const ci = Math.floor(tg.x/TS), cj = Math.floor(tg.z/TS); let best = null, bd = 1e9; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { const i = ci + a, j = cj + c, key = 'live' + i + '_' + j; if (LIVE.has(key) || EMPTY.has(key)) continue; if (TIDXS && !TIDXS.has(i + '_' + j)) { EMPTY.add(key); continue; } const d = Math.hypot((i + .5)*TS - tg.x, (j + .5)*TS - tg.z); if (d < bd && (a === 0 && c === 0 || d < (TIDXS ? 330 : 250))) { const b = [i*TS, i*TS + TS, j*TS, j*TS + TS]; if (blocked(b) || [.1, .5, .9].every(u => [.1, .5, .9].every(w => patchH(D, (i + u)*TS, (j + w)*TS) <= -15.95))) { EMPTY.add(key); continue; } bd = d; best = [i, j, !(a === 0 && c === 0)]; } }
  if (best) loadTile(best[0], best[1], best[2]); };
}
/* ---------- shareable view: the address carries position, zoom, direction, season, time and weather ---------- */
{ const SL = { copied: ['Link to this view copied','Връзката към този изглед е копирана','Odkaz na tento pohled zkopírován','Odkaz na tento pohľad skopírovaný','Link zu dieser Ansicht kopiert'], share: ['Share this view','Сподели този изглед','Sdílet tento pohled','Zdieľať tento pohľad','Diese Ansicht teilen'] };
 const BASE = /github\.io$/.test(location.hostname) ? location.origin + location.pathname : 'https://anderko.github.io/bg-minimap/';
 const viewHash = () => { const t = controls.target, c = camera.position, dx = c.x - t.x, dy = c.y - t.y, dz = c.z - t.z, d = Math.hypot(dx, dy, dz) || 1; return '#' + [(42.142 - t.z/11132).toFixed(5), (24.749 + t.x/8257).toFixed(5), Math.round(d*10), Math.round(Math.atan2(dx, dz)*180/Math.PI), Math.round(Math.acos(Math.max(-1, Math.min(1, dy/d)))*180/Math.PI), st.season, st.time, st.weather].join(','); };
 const applyHash = () => { const p = decodeURIComponent(location.hash.slice(1)).split(','); if (p.length < 5) return false; const lat = +p[0], lon = +p[1], d = Math.max(12, Math.min(34000, +p[2]/10)), az = +p[3]*Math.PI/180, po = Math.max(.05, Math.min(1.42, +p[4]*Math.PI/180)); if (![lat, lon, d, az, po].every(isFinite) || lat < 41 || lat > 44.5 || lon < 22 || lon > 29) return false;
  const x = (lon - 24.749)*8257, z = (42.142 - lat)*11132, y = H(x, z); controls.target.set(x, y, z); camera.position.set(x + d*Math.sin(po)*Math.sin(az), y + d*Math.cos(po), z + d*Math.sin(po)*Math.cos(az)); controls.update(); flight = null; if (!BGC) window._hv = 1;
  if (SEASONS.includes(p[5])) st.season = p[5]; if (isFinite(+p[6]) && p[6] !== undefined && p[6] !== '') st.time = Math.max(0, Math.min(24, +p[6])); if (WEATHER.includes(p[7])) st.weather = p[7];
  try { $('time').value = st.time; applyLang(); paint(); light(); } catch (e) {} return true; };
 try { if (location.hash.length > 8) applyHash(); } catch (e) {}
 addEventListener('hashchange', () => { try { if (location.hash !== last) applyHash(); } catch (e) {} });
 let last = '', tk = 0; const step0 = window._liveStep; window._liveStep = (dt) => { if (step0) step0(dt); tk += dt; if (tk < 1.2 || flight) return; tk = 0; const h = viewHash(); if (h !== last) { last = h; try { history.replaceState(null, '', h); } catch (e) {} } };
 const sh = $('shr'); sh.title = SL.share[LI()]; sh.onclick = async () => { const url = BASE + viewHash(), t = $('toast'), done = (m) => { t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3500); };
  try { if (navigator.share && /Mobi|Android|iPhone|iPad/.test(navigator.userAgent)) { await navigator.share({ title: document.title, url }); return; } } catch (e) {}
  try { await navigator.clipboard.writeText(url); done(SL.copied[LI()]); } catch (e) { const i = document.createElement('input'); i.value = url; i.style.cssText = 'position:fixed;left:10px;right:10px;bottom:10px;z-index:99999;padding:10px;font-size:14px'; document.body.appendChild(i); i.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e2) {} if (ok) { i.remove(); done(SL.copied[LI()]); } else { done(url); setTimeout(() => i.remove(), 15000); } } };
}
const HEROES = [{"x": 461, "z": -5497, "e": "🦁", "n": ["Vasil Levski", "Васил Левски", "Vasil Levski", "Vasil Levski", "Wassil Lewski"], "t": ["The Apostle of Freedom", "Апостолът на свободата", "Apoštol svobody", "Apoštol slobody", "Der Apostel der Freiheit"], "w": ["Born in Karlovo in 1837. He travelled the country in disguise and built a secret network of people who wanted a free Bulgaria. “Levski” means “like a lion” – friends gave him the name after a huge jump.", "Роден в Карлово през 1837 г. Обикаля страната преоблечен и създава тайна мрежа от хора, които искат свободна България. Наричат го Левски заради неговия „лъвски“ скок.", "Narodil se v Karlovu roku 1837. V přestrojení procestoval zemi a vybudoval tajnou síť lidí, kteří chtěli svobodné Bulharsko. „Levski“ znamená „lví“ – jméno dostal po obrovském skoku.", "Narodil sa v Karlove v roku 1837. V prestrojení precestoval krajinu a vybudoval tajnú sieť ľudí, ktorí chceli slobodné Bulharsko. „Levski“ znamená „leví“ – meno dostal po obrovskom skoku.", "1837 in Karlowo geboren. Verkleidet reiste er durchs Land und baute ein geheimes Netz von Menschen auf, die ein freies Bulgarien wollten. „Lewski“ heißt „löwengleich“ – den Namen bekam er nach einem gewaltigen Sprung."]}, {"x": 1050, "z": -6020, "e": "✍️", "n": ["Hristo Botev", "Христо Ботев", "Christo Botev", "Christo Botev", "Christo Botew"], "t": ["The poet who became a hero", "Поетът, който стана герой", "Básník, který se stal hrdinou", "Básnik, ktorý sa stal hrdinom", "Der Dichter, der zum Helden wurde"], "w": ["Born in Kalofer in 1848. He wrote only about twenty poems, yet every Bulgarian knows them. In 1876 he crossed the Danube on the steamship Radetzky to fight for freedom. Every 2 June at noon sirens sound and the whole country stands still for him.", "Роден в Калофер през 1848 г. Написва само около двайсет стихотворения, но всеки българин ги знае. През 1876 г. преминава Дунав с парахода „Радецки“, за да се бори за свобода. Всяка година на 2 юни по обед сирените звучат и цялата страна застива в негова памет.", "Narodil se v Kaloferu roku 1848. Napsal jen asi dvacet básní, ale zná je každý Bulhar. Roku 1876 přeplul Dunaj na parníku Radecký, aby bojoval za svobodu. Každého 2. června v poledne zní sirény a celá země se na jeho počest zastaví.", "Narodil sa v Kalofere v roku 1848. Napísal len asi dvadsať básní, ale pozná ich každý Bulhar. V roku 1876 preplával Dunaj na parníku Radecký, aby bojoval za slobodu. Každý 2. jún na poludnie znejú sirény a celá krajina sa na jeho počesť zastaví.", "1848 in Kalofer geboren. Er schrieb nur etwa zwanzig Gedichte, doch jeder Bulgare kennt sie. 1876 überquerte er auf dem Dampfer Radetzky die Donau, um für die Freiheit zu kämpfen. Jeden 2. Juni um zwölf heulen die Sirenen und das ganze Land steht für ihn still."]}, {"x": 170, "z": -5330, "e": "📖", "n": ["Ivan Vazov", "Иван Вазов", "Ivan Vazov", "Ivan Vazov", "Iwan Wasow"], "t": ["The patriarch of Bulgarian literature", "Патриархът на българската литература", "Patriarcha bulharské literatury", "Patriarcha bulharskej literatúry", "Der Patriarch der bulgarischen Literatur"], "w": ["Born in Sopot in 1850. His novel “Under the Yoke” is the most famous Bulgarian book and has been translated into more than 30 languages. The national theatre in Sofia carries his name.", "Роден в Сопот през 1850 г. Романът му „Под игото“ е най-известната българска книга и е преведен на повече от 30 езика. Народният театър в София носи неговото име.", "Narodil se v Sopotu roku 1850. Jeho román „Pod jhem“ je nejslavnější bulharská kniha a byl přeložen do více než 30 jazyků. Národní divadlo v Sofii nese jeho jméno.", "Narodil sa v Sopote v roku 1850. Jeho román „Pod jarmom“ je najslávnejšia bulharská kniha a preložili ho do viac ako 30 jazykov. Národné divadlo v Sofii nesie jeho meno.", "1850 in Sopot geboren. Sein Roman „Unter dem Joch“ ist das berühmteste bulgarische Buch und wurde in mehr als 30 Sprachen übersetzt. Das Nationaltheater in Sofia trägt seinen Namen."]}, {"x": -10444, "z": 3424, "e": "🪶", "n": ["Paisiy of Hilendar", "Паисий Хилендарски", "Paisij Chilendarský", "Paisij Chilendarský", "Paisi von Hilandar"], "t": ["The monk who woke a nation with one book", "Монахът, който събуди народа с една книга", "Mnich, který probudil národ jedinou knihou", "Mních, ktorý prebudil národ jedinou knihou", "Der Mönch, der ein Volk mit einem Buch weckte"], "w": ["By tradition born in Bansko in 1722. In 1762 he finished his “Slavonic-Bulgarian History” and told Bulgarians to be proud of their language and past. There were no printing presses, so people copied the whole book by hand, again and again.", "Според преданието е роден в Банско през 1722 г. През 1762 г. завършва „История славянобългарска“ и призовава българите да се гордеят с езика и миналото си. Печатници няма, затова хората преписват книгата на ръка отново и отново.", "Podle tradice se narodil v Bansku roku 1722. Roku 1762 dopsal „Dějiny slavjanobulharské“ a vyzval Bulhary, aby byli hrdí na svůj jazyk a minulost. Tiskárny nebyly, a tak lidé knihu znovu a znovu opisovali ručně.", "Podľa tradície sa narodil v Bansku v roku 1722. V roku 1762 dopísal „Dejiny slavianobulharské“ a vyzval Bulharov, aby boli hrdí na svoj jazyk a minulosť. Tlačiarne neboli, a tak ľudia knihu znova a znova odpisovali ručne.", "Der Überlieferung nach 1722 in Bansko geboren. 1762 vollendete er seine „Slawobulgarische Geschichte“ und rief die Bulgaren auf, stolz auf Sprache und Vergangenheit zu sein. Druckereien gab es nicht, also schrieb man das Buch immer wieder von Hand ab."]}, {"x": 17035, "z": -11342, "e": "👑", "n": ["Tsar Simeon the Great", "Цар Симеон Велики", "Car Simeon Veliký", "Cár Simeon Veľký", "Zar Simeon der Große"], "t": ["The king of the Golden Age – and of the alphabet", "Царят на Златния век – и на азбуката", "Car Zlatého věku – a abecedy", "Cár Zlatého veku – a abecedy", "Der Zar des Goldenen Zeitalters – und des Alphabets"], "w": ["He ruled from Preslav between 893 and 927. In his time writers and scholars of the Preslav Literary School shaped the Cyrillic alphabet. Today about 250 million people around the world write with it.", "Управлява от Преслав между 893 и 927 г. По негово време книжовниците от Преславската книжовна школа оформят кирилицата. Днес с нея пишат около 250 милиона души по света.", "Vládl z Preslavi v letech 893–927. Za jeho časů vzdělanci Preslavské literární školy vytvořili cyrilici. Dnes jí píše asi 250 milionů lidí na světě.", "Vládol z Preslavu v rokoch 893 – 927. Za jeho čias vzdelanci Preslavskej literárnej školy vytvorili cyriliku. Dnes ňou píše asi 250 miliónov ľudí na svete.", "Er regierte von 893 bis 927 von Preslaw aus. In seiner Zeit formten die Gelehrten der Schule von Preslaw die kyrillische Schrift. Heute schreiben rund 250 Millionen Menschen weltweit mit ihr."]}, {"x": 19684, "z": -13859, "e": "🐎", "n": ["Khan Asparuh", "Хан Аспарух", "Chán Asparuch", "Chán Asparuch", "Khan Asparuch"], "t": ["The founder of Bulgaria", "Основателят на България", "Zakladatel Bulharska", "Zakladateľ Bulharska", "Der Gründer Bulgariens"], "w": ["In 681 he founded the Bulgarian state with its first capital at Pliska. More than 1,300 years later the country still has the same name – one of the oldest in Europe.", "През 681 г. основава българската държава с първа столица Плиска. Повече от 1300 години по-късно страната все още носи същото име – едно от най-старите в Европа.", "Roku 681 založil bulharský stát s prvním hlavním městem Pliska. O více než 1300 let později má země stále stejné jméno – jedno z nejstarších v Evropě.", "V roku 681 založil bulharský štát s prvým hlavným mestom Pliska. O viac ako 1300 rokov neskôr má krajina stále rovnaké meno – jedno z najstarších v Európe.", "681 gründete er den bulgarischen Staat mit der ersten Hauptstadt Pliska. Mehr als 1300 Jahre später trägt das Land noch immer denselben Namen – einen der ältesten Europas."]}, {"x": 14038, "z": -8298, "e": "🐋", "n": ["Petar Beron", "Петър Берон", "Petăr Beron", "Petăr Beron", "Petar Beron"], "t": ["The man behind the first fun schoolbook", "Човекът, който направи първия интересен учебник", "Muž, který vytvořil první zábavnou učebnici", "Muž, ktorý vytvoril prvú zábavnú učebnicu", "Der Mann hinter dem ersten spannenden Schulbuch"], "w": ["Born in Kotel around 1799. In 1824 he published a primer with pictures of animals. It ends with a whale and a dolphin, so children called it the “Fish Primer”. It was the first modern Bulgarian textbook.", "Роден в Котел около 1799 г. През 1824 г. издава буквар с картинки на животни. Накрая има кит и делфин, затова децата го наричат „Рибен буквар“. Това е първият съвременен български учебник.", "Narodil se v Kotelu kolem roku 1799. Roku 1824 vydal slabikář s obrázky zvířat. Končí velrybou a delfínem, a tak mu děti říkaly „Rybí slabikář“. Byla to první moderní bulharská učebnice.", "Narodil sa v Koteli okolo roku 1799. V roku 1824 vydal šlabikár s obrázkami zvierat. Končí sa veľrybou a delfínom, a tak ho deti volali „Rybí šlabikár“. Bola to prvá moderná bulharská učebnica.", "Um 1799 in Kotel geboren. 1824 gab er eine Fibel mit Tierbildern heraus. Sie endet mit Wal und Delfin, deshalb nannten die Kinder sie „Fischfibel“. Sie war das erste moderne bulgarische Schulbuch."]}, {"x": 4680, "z": -8116, "e": "🏫", "n": ["Vasil Aprilov", "Васил Априлов", "Vasil Aprilov", "Vasil Aprilov", "Wassil Aprilow"], "t": ["He opened a school for everyone", "Той отвори училище за всички", "Otevřel školu pro všechny", "Otvoril školu pre všetkých", "Er öffnete eine Schule für alle"], "w": ["Born in Gabrovo in 1789. He was a merchant who spent his money on education: in 1835 he helped open in Gabrovo the first modern Bulgarian school, where children learned in their own language.", "Роден в Габрово през 1789 г. Търговец, който дава парите си за образование: през 1835 г. помага да се открие в Габрово първото новобългарско светско училище, където децата учат на родния си език.", "Narodil se v Gabrovu roku 1789. Byl to kupec, který své peníze dával na vzdělání: roku 1835 pomohl v Gabrovu otevřít první moderní bulharskou školu, kde se děti učily ve vlastním jazyce.", "Narodil sa v Gabrove v roku 1789. Bol to kupec, ktorý svoje peniaze dával na vzdelanie: v roku 1835 pomohol v Gabrove otvoriť prvú modernú bulharskú školu, kde sa deti učili vo vlastnom jazyku.", "1789 in Gabrowo geboren. Ein Kaufmann, der sein Geld in Bildung steckte: 1835 half er, in Gabrowo die erste moderne bulgarische Schule zu eröffnen, in der Kinder in ihrer eigenen Sprache lernten."]}, {"x": -4625, "z": -4033, "e": "🚩", "n": ["Rayna Knyaginya", "Райна Княгиня", "Rajna Kňagiňa", "Rajna Kňagiňa", "Rajna Knjaginja"], "t": ["The teacher with the flag", "Учителката със знамето", "Učitelka s praporem", "Učiteľka so zástavou", "Die Lehrerin mit der Fahne"], "w": ["She was a 20-year-old teacher in Panagyurishte when she sewed the flag of the April Uprising of 1876, with a lion and the words “Freedom or Death”, and rode with it through the town.", "Тя е 20-годишна учителка в Панагюрище, когато ушива знамето на Априлското въстание от 1876 г. – с лъв и думите „Свобода или смърт“ – и минава с него на кон през града.", "Byla dvacetiletou učitelkou v Panagjurište, když ušila prapor Dubnového povstání roku 1876 se lvem a slovy „Svoboda, nebo smrt“ a projela s ním na koni městem.", "Bola dvadsaťročnou učiteľkou v Panagjurište, keď ušila zástavu Aprílového povstania v roku 1876 s levom a slovami „Sloboda alebo smrť“ a prešla s ňou na koni mestom.", "Sie war eine 20-jährige Lehrerin in Panagjurischte, als sie die Fahne des Aprilaufstands von 1876 nähte – mit einem Löwen und den Worten „Freiheit oder Tod“ – und mit ihr durch die Stadt ritt."]}, {"x": 9951, "z": -18992, "e": "🏠", "n": ["Baba Tonka", "Баба Тонка", "Baba Tonka", "Baba Tonka", "Baba Tonka"], "t": ["The bravest grandma on the Danube", "Най-смелата баба край Дунава", "Nejstatečnější babička na Dunaji", "Najodvážnejšia babka na Dunaji", "Die mutigste Oma an der Donau"], "w": ["Tonka Obretenova lived in Ruse. Her house was a secret shelter for freedom fighters and her own children joined them. Today the house is a museum.", "Тонка Обретенова живее в Русе. Къщата ѝ е тайно убежище за борците за свобода, а и нейните деца се включват в борбата. Днес къщата е музей.", "Tonka Obretenova žila v Ruse. Její dům byl tajným úkrytem bojovníků za svobodu a přidaly se k nim i její děti. Dnes je v domě muzeum.", "Tonka Obretenova žila v Ruse. Jej dom bol tajným úkrytom bojovníkov za slobodu a pridali sa k nim aj jej deti. Dnes je v dome múzeum.", "Tonka Obretenowa lebte in Russe. Ihr Haus war ein geheimes Versteck für Freiheitskämpfer, und ihre eigenen Kinder schlossen sich ihnen an. Heute ist das Haus ein Museum."]}, {"x": 4913, "z": -16431, "e": "🥾", "n": ["Aleko Konstantinov", "Алеко Константинов", "Aleko Konstantinov", "Aleko Konstantinov", "Aleko Konstantinow"], "t": ["The Lucky One who invented hiking trips", "Щастливеца, който измисли туризма", "Šťastlivec, který vymyslel turistiku", "Šťastlivec, ktorý vymyslel turistiku", "Der Glückliche, der das Wandern erfand"], "w": ["Born in Svishtov in 1863. He wrote the funny stories about Bay Ganyo. In 1895 he invited people to climb Cherni Vrah above Sofia – about 300 came, and organised hiking in Bulgaria was born.", "Роден в Свищов през 1863 г. Автор е на смешните разкази за Бай Ганьо. През 1895 г. кани хората да изкачат Черни връх над София – идват около 300 души и така се ражда организираният туризъм в България.", "Narodil se ve Svištově roku 1863. Napsal veselé příběhy o Baj Ganjovi. Roku 1895 pozval lidi na výstup na Černi vrăch nad Sofií – přišlo jich asi 300 a zrodila se organizovaná turistika v Bulharsku.", "Narodil sa vo Svištove v roku 1863. Napísal veselé príbehy o Baj Ganjovi. V roku 1895 pozval ľudí na výstup na Černi vrăch nad Sofiou – prišlo ich asi 300 a zrodila sa organizovaná turistika v Bulharsku.", "1863 in Swischtow geboren. Er schrieb die lustigen Geschichten über Baj Ganjo. 1895 lud er dazu ein, den Tscherni Wrach über Sofia zu besteigen – etwa 300 kamen, und das organisierte Wandern in Bulgarien war geboren."]}, {"x": -17770, "z": -7235, "e": "🥛", "n": ["Dr Stamen Grigorov", "Д-р Стамен Григоров", "Dr. Stamen Grigorov", "Dr. Stamen Grigorov", "Dr. Stamen Grigorow"], "t": ["He found the secret of yoghurt", "Той откри тайната на киселото мляко", "Objevil tajemství jogurtu", "Objavil tajomstvo jogurtu", "Er fand das Geheimnis des Joghurts"], "w": ["Born in the village of Studen Izvor in 1878. In 1905, aged 27, he looked at Bulgarian yoghurt under a microscope and discovered the bacterium that makes it. Scientists named it after Bulgaria: Lactobacillus bulgaricus.", "Роден в село Студен извор през 1878 г. През 1905 г., на 27 години, разглежда българско кисело мляко под микроскоп и открива бактерията, която го прави. Учените я наричат на България: Lactobacillus bulgaricus.", "Narodil se ve vesnici Studen Izvor roku 1878. Roku 1905, ve 27 letech, se podíval na bulharský jogurt pod mikroskopem a objevil bakterii, která ho vytváří. Vědci ji pojmenovali po Bulharsku: Lactobacillus bulgaricus.", "Narodil sa v dedine Studen Izvor v roku 1878. V roku 1905, ako 27-ročný, sa pozrel na bulharský jogurt pod mikroskopom a objavil baktériu, ktorá ho vytvára. Vedci ju pomenovali po Bulharsku: Lactobacillus bulgaricus.", "1878 im Dorf Studen Iswor geboren. 1905, mit 27 Jahren, betrachtete er bulgarischen Joghurt unter dem Mikroskop und entdeckte das Bakterium, das ihn entstehen lässt. Die Wissenschaft benannte es nach Bulgarien: Lactobacillus bulgaricus."]}, {"x": 12947, "z": -2683, "e": "💻", "n": ["John Atanasoff", "Джон Атанасов", "John Atanasoff", "John Atanasoff", "John Atanasoff"], "t": ["A father of the computer with roots here", "Един от бащите на компютъра с корени тук", "Jeden z otců počítače s kořeny tady", "Jeden z otcov počítača s koreňmi tu", "Ein Vater des Computers mit Wurzeln hier"], "w": ["His father was born in the village of Boyadzhik near Yambol and left for America as a boy. John Atanasoff became a physicist and, between 1939 and 1942, built the first electronic digital computer.", "Баща му е роден в село Бояджик край Ямбол и заминава за Америка още като момче. Джон Атанасов става физик и между 1939 и 1942 г. създава първия електронен цифров компютър.", "Jeho otec se narodil ve vesnici Bojadžik u Jambolu a jako chlapec odešel do Ameriky. John Atanasoff se stal fyzikem a v letech 1939–1942 postavil první elektronický číslicový počítač.", "Jeho otec sa narodil v dedine Bojadžik pri Jambole a ako chlapec odišiel do Ameriky. John Atanasoff sa stal fyzikom a v rokoch 1939 – 1942 postavil prvý elektronický číslicový počítač.", "Sein Vater wurde im Dorf Bojadschik bei Jambol geboren und ging als Junge nach Amerika. John Atanasoff wurde Physiker und baute zwischen 1939 und 1942 den ersten elektronischen Digitalrechner."]}, {"x": -299, "z": 6307, "e": "🚀", "n": ["Valya Balkanska", "Валя Балканска", "Valja Balkanska", "Valja Balkanska", "Walja Balkanska"], "t": ["Her song is flying through space", "Нейната песен лети в космоса", "Její píseň letí vesmírem", "Jej pieseň letí vesmírom", "Ihr Lied fliegt durchs All"], "w": ["A folk singer from the Rhodopes. Her song “Izlel e Delyo Haydutin”, sung with a kaba gaida, was put on the golden record aboard the Voyager probes in 1977. Voyager 1 has already left the Solar System – with a Rhodope song on board.", "Народна певица от Родопите. Песента ѝ „Излел е Дельо хайдутин“, изпята с каба гайда, е записана на златната плоча на сондите „Вояджър“ през 1977 г. „Вояджър 1“ вече напусна Слънчевата система – с родопска песен на борда.", "Lidová zpěvačka z Rodop. Její píseň „Izlel e Deljo chajdutin“, zpívaná s kaba gajdou, byla roku 1977 uložena na zlatou desku sond Voyager. Voyager 1 už opustil Sluneční soustavu – s rodopskou písní na palubě.", "Ľudová speváčka z Rodopov. Jej pieseň „Izlel e Deľo chajdutin“, spievaná s kaba gajdou, sa v roku 1977 dostala na zlatú platňu sond Voyager. Voyager 1 už opustil Slnečnú sústavu – s rodopskou piesňou na palube.", "Eine Volkssängerin aus den Rhodopen. Ihr Lied „Islel e Deljo Hajdutin“, gesungen zur Kaba-Gaida, kam 1977 auf die Goldene Schallplatte der Voyager-Sonden. Voyager 1 hat das Sonnensystem bereits verlassen – mit einem Rhodopenlied an Bord."]}, {"x": -3047, "z": 5867, "e": "🎵", "n": ["Orpheus", "Орфей", "Orfeus", "Orfeus", "Orpheus"], "t": ["The singer who charmed even stones", "Певецът, който омайваше дори камъните", "Pěvec, který okouzlil i kameny", "Spevák, ktorý očaril aj kamene", "Der Sänger, der sogar Steine verzauberte"], "w": ["A hero of ancient legends from the Rhodopes. People said that animals, trees and rocks stopped to listen when he played his lyre. By legend he went down to the underworld through the Devil’s Throat cave near Trigrad.", "Герой от древните легенди за Родопите. Разказват, че животни, дървета и скали спирали да го слушат, когато свирел на лира. Според легендата слязъл в подземния свят през пещерата Дяволското гърло край Триград.", "Hrdina dávných pověstí z Rodop. Vyprávělo se, že zvířata, stromy i skály se zastavily, když hrál na lyru. Podle pověsti sestoupil do podsvětí jeskyní Ďáblovo hrdlo u Trigradu.", "Hrdina dávnych povestí z Rodopov. Hovorilo sa, že zvieratá, stromy aj skaly zastali, keď hral na lýre. Podľa povesti zostúpil do podsvetia jaskyňou Diablovo hrdlo pri Trigrade.", "Ein Held uralter Sagen aus den Rhodopen. Man erzählte, dass Tiere, Bäume und Felsen innehielten, wenn er die Leier spielte. Der Sage nach stieg er durch die Höhle Teufelsschlund bei Trigrad in die Unterwelt hinab."]}, {"x": -12141, "z": 6419, "e": "⚔️", "n": ["Spartacus", "Спартак", "Spartakus", "Spartakus", "Spartacus"], "t": ["The gladiator who shook Rome", "Гладиаторът, който разтърси Рим", "Gladiátor, který otřásl Římem", "Gladiátor, ktorý otriasol Rímom", "Der Gladiator, der Rom erschütterte"], "w": ["A Thracian who, by tradition, came from the lands along the Struma river near today’s Sandanski. Between 73 and 71 BC he led tens of thousands of slaves in an uprising against Rome.", "Тракиец, който според преданието произхожда от земите по река Струма край днешния Сандански. Между 73 и 71 г. пр. Хр. води десетки хиляди роби във въстание срещу Рим.", "Thrák, který podle tradice pocházel z kraje u řeky Strumy poblíž dnešního Sandanski. V letech 73–71 př. n. l. vedl desítky tisíc otroků v povstání proti Římu.", "Trák, ktorý podľa tradície pochádzal z kraja pri rieke Struma neďaleko dnešného Sandanski. V rokoch 73 – 71 pred n. l. viedol desaťtisíce otrokov v povstaní proti Rímu.", "Ein Thraker, der der Überlieferung nach aus dem Land an der Struma beim heutigen Sandanski stammte. Zwischen 73 und 71 v. Chr. führte er Zehntausende Sklaven in einem Aufstand gegen Rom."]}];
/* ---------- Heroes of Bulgaria: collectible cards for primary-school children (album, guessing game, share) ---------- */
{ const HT = { ttl: ['Heroes of Bulgaria','Герои на България','Hrdinové Bulharska','Hrdinovia Bulharska','Helden Bulgariens'], sub: ['Fly to a star on the map and collect the card.','Прелети до звезда на картата и събери картата.','Doleť ke hvězdě na mapě a získej kartu.','Doleť k hviezde na mape a získaj kartu.','Flieg zu einem Stern auf der Karte und sammle die Karte.'], wow: ['WOW!','УАУ!','WOW!','WAU!','WOW!'], got: ['Card collected!','Картата е събрана!','Karta získána!','Karta získaná!','Karte gesammelt!'], next: ['Next hero ›','Следващ герой ›','Další hrdina ›','Ďalší hrdina ›','Nächster Held ›'], game: ['🎲 Guess the hero','🎲 Познай героя','🎲 Hádej hrdinu','🎲 Hádaj hrdinu','🎲 Rate den Helden'], who: ['Who is it?','Кой е това?','Kdo to je?','Kto je to?','Wer ist das?'], yes: ['Correct! 🎉','Вярно! 🎉','Správně! 🎉','Správne! 🎉','Richtig! 🎉'], no: ['Not quite – it was','Не съвсем – това беше','Ne tak úplně – byl to','Nie celkom – bol to','Nicht ganz – es war'], share: ['Share my album','Сподели албума','Sdílet album','Zdieľať album','Album teilen'], close: ['Close','Затвори','Zavřít','Zavrieť','Schließen'], fly: ['Fly there','Прелети дотам','Leť tam','Leť tam','Hinfliegen'], all: ['You have them all – you are a true explorer of Bulgaria! 🏆','Имаш всички – ти си истински изследовател на България! 🏆','Máš všechny – jsi opravdový objevitel Bulharska! 🏆','Máš všetkých – si ozajstný objaviteľ Bulharska! 🏆','Du hast alle – du bist ein echter Bulgarien-Entdecker! 🏆'], msg: ['I collected {n} of {m} heroes of Bulgaria in Bulgaria 3D. Can you beat me?','Събрах {n} от {m} герои на България в България 3D. Можеш ли повече?','Mám {n} z {m} hrdinů Bulharska v Bulharsko 3D. Překonáš mě?','Mám {n} z {m} hrdinov Bulharska v Bulharsko 3D. Prekonáš ma?','Ich habe {n} von {m} Helden Bulgariens in Bulgarien 3D gesammelt. Schaffst du mehr?'] };
 st.heroes = st.heroes || {}; const L = () => LI(), cnt = () => HEROES.filter((h, i) => st.heroes[i]).length;
 const css = document.createElement('style'); css.textContent = `.hero{position:absolute;left:0;top:0;display:none;width:46px;height:46px;border-radius:50%;border:3px solid #fff;background:radial-gradient(circle at 30% 30%,#ffe98a,#f5a623);box-shadow:0 0 0 3px #e08a00,0 6px 14px rgba(0,0,0,.35);font-size:24px;line-height:1;cursor:pointer;animation:heroP 1.6s ease-in-out infinite;z-index:1200}.hero.got{filter:saturate(.55);animation:none;opacity:.85}.hero::after{content:"★";position:absolute;right:-6px;top:-8px;font-size:16px;color:#fff;text-shadow:0 0 3px #b36b00}
@keyframes heroP{0%,100%{box-shadow:0 0 0 3px #e08a00,0 0 0 0 rgba(245,166,35,.7)}50%{box-shadow:0 0 0 3px #e08a00,0 0 0 14px rgba(245,166,35,0)}}
.kidrow{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px}#hchal{grid-column:span 2;display:flex;gap:6px;align-items:center;min-height:44px;padding:6px 12px;border:0;border-radius:12px;background:linear-gradient(90deg,#17bf63,#b6ec6a);color:#0d2b12;font:inherit;font-weight:900;font-size:15px;cursor:pointer}#hchal b{margin-left:auto;background:#fff8;border-radius:9px;padding:2px 8px;font-size:12px}
body.g-g1 #tools [data-k=ruler],body.g-g1 #tools [data-k=lesson],body.g-g1 #tools [data-k=dig],body.g-g1 #tools [data-k=order],body.g-g1 #tools [data-k=story],body.g-g1 #tools [data-k=trails],body.g-g2 #tools [data-k=lesson]{display:none}
body.g-g1 #cdesc,body.g-g1 #dyk,body.g-g1 #hero p,body.g-g1 #tstory p,body.g-g1 #chal p{font-size:18px}body.g-g1 #cname{font-size:26px}
body.g-g3 #hbtnW,body.g-g3 #hstory{filter:saturate(.75)}
#chal{position:absolute;left:14px;bottom:150px;z-index:4900;width:min(520px,calc(100% - 140px));padding:12px 16px 14px;border-radius:20px;background:linear-gradient(135deg,#0b3d2eee,#136a4aee 60%,#2fa36bee);color:#fff;box-shadow:0 18px 50px rgba(0,0,0,.5)}#chal h3{margin:0 0 6px;font:900 22px/1.15 'Sofia Sans Condensed',sans-serif}#chal p{margin:0;font-size:15px;line-height:1.45}#chal .rd{font-weight:800;opacity:.85;font-size:13px;margin-bottom:4px}#chal .rw{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}#chal button{min-height:40px;padding:6px 14px;border:0;border-radius:10px;background:#fff2;color:#fff;font:inherit;font-weight:800;cursor:pointer}#chal button.m{background:#fff;color:#0d2b12;margin-left:auto}#chal .st{font-size:22px;letter-spacing:2px}
.cpin{position:absolute;left:0;top:0;display:none;z-index:1300;pointer-events:none;font-size:30px;line-height:1;transform-origin:50% 100%;filter:drop-shadow(0 3px 4px rgba(0,0,0,.5))}.cpin span{position:absolute;left:50%;top:-22px;transform:translateX(-50%);white-space:nowrap;font:800 13px/1.2 inherit;background:#fff;color:#0d2b12;border-radius:8px;padding:2px 8px}
body.chal-h .vtx,body.chal-h .lbl,body.chal-h .plbl,body.chal-h .hero,body.chal-h #sights{display:none!important}
@media(max-width:1100px){#chal{bottom:170px}}@media(max-width:700px){#chal{bottom:14px;width:calc(100% - 130px)}}#hbtnW,#hstory{display:flex;gap:6px;align-items:center;min-height:42px;padding:6px 10px;border:0;border-radius:12px;color:#2a1c00;font:inherit;font-weight:900;font-size:13px;line-height:1.1;text-align:left;cursor:pointer}#hbtnW{background:linear-gradient(90deg,#f5a623,#ffd75e)}#hstory{background:linear-gradient(90deg,#ff7eb3,#ffb86b)}#hbtnW b{margin-left:auto;background:#fff8;border-radius:9px;padding:2px 6px}
#tstory{position:absolute;left:50%;bottom:150px;transform:translateX(-50%);z-index:4900;width:min(520px,calc(100% - 28px));padding:12px 16px 14px;border-radius:20px;background:linear-gradient(135deg,#1b1035ee,#3a1c71ee 55%,#d76d77ee);color:#fff;box-shadow:0 18px 50px rgba(0,0,0,.5)}#tstory .pg{display:flex;gap:4px;margin-bottom:10px}#tstory .pg i{flex:1;height:4px;border-radius:2px;background:#fff4;overflow:hidden}#tstory .pg i b{display:block;height:100%;width:0;background:#fff}#tstory .pg i.d b{width:100%}#tstory .yr{display:inline-block;background:#ffd75e;color:#2a1c00;font-weight:900;border-radius:8px;padding:1px 8px;margin-right:8px}#tstory figure{margin:0 0 10px;border-radius:14px;overflow:hidden;background:#0006}#tstory figure img{display:block;width:100%;height:210px;object-fit:cover}#tstory figcaption{font-size:10px;opacity:.7;padding:3px 8px;text-align:right}body.cine #brand,body.cine #diary,body.cine #dtoggle,body.cine #ctl,body.cine #nav,body.cine #card{display:none!important}body.cine #tstory{bottom:20px;width:min(600px,calc(100% - 28px))}@media(max-height:640px){#tstory figure img{height:120px}}
#tstory h3{margin:0 0 6px;font:900 22px/1.15 'Sofia Sans Condensed',sans-serif}#tstory p{margin:0;font-size:15px;line-height:1.45}#tstory .rw{display:flex;gap:8px;margin-top:10px}#tstory button{min-height:40px;padding:6px 14px;border:0;border-radius:10px;background:#fff2;color:#fff;font:inherit;font-weight:800;cursor:pointer}#tstory button.m{background:#fff;color:#2a1c00;margin-left:auto}
#hero{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:5000;width:min(420px,calc(100% - 28px));max-height:calc(100% - 40px);overflow:auto;padding:18px;border-radius:22px;background:linear-gradient(160deg,#fff7d6,#ffe1a8);color:#2a1c00;box-shadow:0 20px 60px rgba(0,0,0,.45);border:4px solid #fff;text-align:center}
#hero .av{font-size:64px;line-height:1;margin:2px 0 6px;filter:drop-shadow(0 4px 6px rgba(0,0,0,.2))}#hero h3{margin:0;font:900 26px/1.1 'Sofia Sans Condensed',sans-serif}#hero .tg{font-weight:800;color:#b35c00;margin:4px 0 10px}#hero .ww{display:inline-block;background:#e0245e;color:#fff;font-weight:900;border-radius:8px;padding:1px 8px;margin-right:6px;transform:rotate(-4deg)}#hero p{text-align:left;font-size:16px;line-height:1.45;margin:8px 0}
#hero .rw{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:12px}#hero button{min-height:44px;padding:8px 14px;border:0;border-radius:12px;font:inherit;font-weight:800;cursor:pointer;background:#2a1c00;color:#fff}#hero button.g{background:#fff;color:#2a1c00}
#hero .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:12px 0}#hero .grid button{aspect-ratio:1;min-height:0;padding:0;font-size:30px;background:#fff;border:3px solid #f5a623}#hero .grid button.no{filter:grayscale(1);opacity:.45;border-color:#bbb}
#hero .opt{display:grid;gap:8px;margin-top:10px}#hero .opt button{background:#fff;color:#2a1c00;border:3px solid #f5a623}
.cf{position:fixed;top:-12px;width:10px;height:14px;z-index:6000;pointer-events:none;animation:cfF linear forwards}@keyframes cfF{to{transform:translateY(105vh) rotate(720deg)}}`; document.head.appendChild(css);
 const box = document.createElement('section'); box.id = 'hero'; box.hidden = true; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box);
 const confetti = () => { for (let k = 0; k < 46; k++) { const c = document.createElement('i'); c.className = 'cf'; c.style.left = Math.random()*100 + 'vw'; c.style.background = ['#e0245e', '#f5a623', '#17bf63', '#1da1f2', '#794bc4', '#ffd75e'][k % 6]; c.style.animationDuration = (1.2 + Math.random()*1.4) + 's'; c.style.animationDelay = Math.random()*.3 + 's'; document.body.appendChild(c); setTimeout(() => c.remove(), 3200); } };
 const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
 const flyH = (h) => { flyTo({ x: h.x, z: h.z, y: H(h.x, h.z) + 2, sight: true }); };
 const shareAlbum = async () => { const url = 'https://anderko.github.io/bg-minimap/', text = HT.msg[L()].replace('{n}', cnt()).replace('{m}', HEROES.length); try { if (navigator.share) { await navigator.share({ title: HT.ttl[L()], text, url }); return; } } catch (e) {} try { await navigator.clipboard.writeText(text + ' ' + url); const t = $('toast'); t.textContent = '🔗 ✓'; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2500); } catch (e) {} };
 const close = () => { box.hidden = true; };
 const paintBtn = () => { $('hbt').textContent = '🦸 ' + HT.ttl[L()]; $('hbc').textContent = cnt() + '/' + HEROES.length; HEROES.forEach((h, i) => { if (h.el) { h.el.classList.toggle('got', !!st.heroes[i]); h.el.title = h.n[L()]; } }); };
 const card = (i) => { const h = HEROES[i], fresh = !st.heroes[i]; if (fresh) { st.heroes[i] = 1; save(); confetti(); } paintBtn(); const nx = HEROES.findIndex((q, k) => !st.heroes[k]);
  box.innerHTML = `<div class="av">${h.e}</div><h3>${esc(h.n[L()])}</h3><div class="tg">${esc(h.t[L()])}</div><p><span class="ww">${HT.wow[L()]}</span>${esc(h.w[L()])}</p>${fresh ? `<div class="tg">⭐ ${HT.got[L()]} ${cnt()}/${HEROES.length}</div>` : ''}${cnt() === HEROES.length ? `<p style="text-align:center;font-weight:800">${HT.all[L()]}</p>` : ''}<div class="rw">${nx >= 0 ? `<button data-a="n">${HT.next[L()]}</button>` : ''}<button class="g" data-a="al">🦸 ${cnt()}/${HEROES.length}</button><button class="g" data-a="x">${HT.close[L()]}</button></div>`; box.hidden = false;
  box.querySelectorAll('button').forEach(b => b.onclick = () => { const a = b.dataset.a; if (a === 'x') close(); else if (a === 'al') album(); else if (a === 'n') { close(); flyH(HEROES[nx]); } }); };
 const album = () => { box.innerHTML = `<h3>🦸 ${HT.ttl[L()]}</h3><div class="tg">${cnt()}/${HEROES.length} · ${HT.sub[L()]}</div><div class="grid">${HEROES.map((h, i) => `<button data-i="${i}" class="${st.heroes[i] ? '' : 'no'}" title="${st.heroes[i] ? esc(h.n[L()]) : '?'}">${st.heroes[i] ? h.e : '❓'}</button>`).join('')}</div><div class="rw"><button data-a="g">${HT.game[L()]}</button><button class="g" data-a="s">🔗 ${HT.share[L()]}</button><button class="g" data-a="x">${HT.close[L()]}</button></div>`; box.hidden = false;
  box.querySelectorAll('button').forEach(b => b.onclick = () => { const a = b.dataset.a; if (a === 'x') close(); else if (a === 's') shareAlbum(); else if (a === 'g') game(); else { const i = +b.dataset.i; close(); if (st.heroes[i]) card(i); else flyH(HEROES[i]); } }); };
 const game = () => { const i = Math.floor(Math.random()*HEROES.length), h = HEROES[i], o = [i]; while (o.length < 3) { const k = Math.floor(Math.random()*HEROES.length); if (!o.includes(k)) o.push(k); } o.sort(() => Math.random() - .5);
  box.innerHTML = `<div class="av">❓</div><h3>${HT.who[L()]}</h3><div class="tg">${esc(h.t[L()])}</div><div class="opt">${o.map(k => `<button data-k="${k}">${esc(HEROES[k].n[L()])}</button>`).join('')}</div><div class="rw"><button class="g" data-a="x">${HT.close[L()]}</button></div>`; box.hidden = false;
  box.querySelectorAll('button').forEach(b => b.onclick = () => { if (b.dataset.a === 'x') return close(); const ok = +b.dataset.k === i; if (ok) { confetti(); st.heroQ = (st.heroQ || 0) + 1; save(); if (window.questProg) { try { window.questProg('quiz'); } catch (e) {} } }
   box.innerHTML = `<div class="av">${h.e}</div><h3>${ok ? HT.yes[L()] : HT.no[L()] + ' ' + esc(h.n[L()])}</h3><p><span class="ww">${HT.wow[L()]}</span>${esc(h.w[L()])}</p><div class="rw"><button data-a="g">${HT.game[L()]}</button><button class="g" data-a="f">${HT.fly[L()]}</button><button class="g" data-a="x">${HT.close[L()]}</button></div>`;
   box.querySelectorAll('button').forEach(c => c.onclick = () => { const a = c.dataset.a; if (a === 'x') close(); else if (a === 'g') game(); else { close(); flyH(h); } }); }); };
 $('hbtnW').onclick = album;
 HEROES.forEach((h, i) => { const b = document.createElement('button'); b.className = 'hero'; b.textContent = h.e; b.onclick = (e) => { e.stopPropagation(); card(i); }; $('labels').appendChild(b); h.el = b; h.y = H(h.x, h.z) + 6; h.vis = false; });
 paintBtn(); let lang0 = L(), hv = new THREE.Vector3(), yk = 0;
 const s0 = window._sndStep; window._sndStep = (dt) => { if (s0) s0(dt); if (L() !== lang0) { lang0 = L(); paintBtn(); } const cp = camera.position, W = innerWidth, Hh = innerHeight; yk += dt; const re = yk > 3; if (re) yk = 0;
  HEROES.forEach(h => { if (re) h.y = H(h.x, h.z) + 6; const d = Math.hypot(h.x - cp.x, h.y - cp.y, h.z - cp.z); let vis = d < 9000; if (vis) { hv.set(h.x, h.y, h.z).project(camera); vis = hv.z < 1 && Math.abs(hv.x) < 1.05 && Math.abs(hv.y) < 1.05; } if (vis) { const sc = d > 2500 ? .7 : 1; h.el.style.transform = `translate(${(hv.x*.5+.5)*W}px, ${(-hv.y*.5+.5)*Hh}px) translate(-50%,-100%) scale(${sc})`; if (!h.vis) { h.el.style.display = 'block'; h.vis = true; } } else if (h.vis) { h.el.style.display = 'none'; h.vis = false; } }); };
 const TSTORY = [{"x": 26139, "z": -11933, "d": 900, "e": "✨", "y": ["4600 BC", "4600 пр. Хр.", "4600 př. n. l.", "4600 pred n. l.", "4600 v. Chr."], "h": ["The oldest gold in the world", "Най-старото злато в света", "Nejstarší zlato na světě", "Najstaršie zlato na svete", "Das älteste Gold der Welt"], "p": ["Near Varna, people buried their leaders with more than 3,000 gold objects – over 6,000 years ago, long before the pyramids. It is the oldest worked gold ever found.", "Край Варна хората погребвали вождовете си с над 3000 златни предмета – преди повече от 6000 години, много преди пирамидите. Това е най-старото обработено злато, откривано някога.", "U Varny lidé pohřbívali své vůdce s více než 3000 zlatými předměty – před více než 6000 lety, dávno před pyramidami. Je to nejstarší zpracované zlato, jaké kdy bylo nalezeno.", "Pri Varne ľudia pochovávali svojich vodcov s viac ako 3000 zlatými predmetmi – pred viac ako 6000 rokmi, dávno pred pyramídami. Je to najstaršie spracované zlato, aké sa kedy našlo.", "Bei Warna begruben Menschen ihre Anführer mit über 3000 Goldobjekten – vor mehr als 6000 Jahren, lange vor den Pyramiden. Es ist das älteste bearbeitete Gold, das je gefunden wurde."]}, {"x": 5318, "z": -5375, "d": 400, "e": "🏺", "y": ["400 BC", "400 пр. Хр.", "400 př. n. l.", "400 pred n. l.", "400 v. Chr."], "h": ["Thracians: riders, kings and goldsmiths", "Траките: конници, царе и златари", "Thrákové: jezdci, králové a zlatníci", "Tráci: jazdci, králi a zlatníci", "Thraker: Reiter, Könige und Goldschmiede"], "p": ["The Thracians lived here for more than a thousand years. In the valley around Kazanlak they built painted tombs for their kings – one of them is so special that UNESCO protects it.", "Траките живели тук повече от хиляда години. В долината около Казанлък строели изрисувани гробници за царете си – една от тях е толкова ценна, че е под закрилата на ЮНЕСКО.", "Thrákové tu žili více než tisíc let. V údolí kolem Kazanlăku stavěli pro své krále malované hrobky – jedna je tak výjimečná, že ji chrání UNESCO.", "Tráci tu žili viac ako tisíc rokov. V údolí okolo Kazanlăku stavali pre svojich kráľov maľované hrobky – jedna je taká výnimočná, že ju chráni UNESCO.", "Die Thraker lebten hier über tausend Jahre. Im Tal um Kasanlak bauten sie bemalte Gräber für ihre Könige – eines ist so besonders, dass die UNESCO es schützt."]}, {"x": 19684, "z": -13859, "d": 1200, "e": "🐎", "y": ["681", "681", "681", "681", "681"], "h": ["Bulgaria is born", "Ражда се България", "Rodí se Bulharsko", "Rodí sa Bulharsko", "Bulgarien entsteht"], "p": ["Khan Asparuh founds a new state with its capital at Pliska. The name Bulgaria has never changed since – for more than 1,300 years.", "Хан Аспарух основава нова държава със столица Плиска. Оттогава името България не се е променяло – вече над 1300 години.", "Chán Asparuch zakládá nový stát s hlavním městem Pliska. Jméno Bulharsko se od té doby nezměnilo – už více než 1300 let.", "Chán Asparuch zakladá nový štát s hlavným mestom Pliska. Meno Bulharsko sa odvtedy nezmenilo – už viac ako 1300 rokov.", "Khan Asparuch gründet einen neuen Staat mit der Hauptstadt Pliska. Der Name Bulgarien hat sich seitdem nie geändert – seit über 1300 Jahren."]}, {"x": 17035, "z": -11342, "d": 900, "e": "🔤", "y": ["893–927", "893–927", "893–927", "893 – 927", "893–927"], "h": ["The Golden Age and a new alphabet", "Златният век и новата азбука", "Zlatý věk a nová abeceda", "Zlatý vek a nová abeceda", "Das Goldene Zeitalter und ein neues Alphabet"], "p": ["Under Tsar Simeon, Preslav is full of books and scholars. Here the Cyrillic alphabet takes shape – the letters that about 250 million people use today.", "При цар Симеон Преслав е пълен с книги и книжовници. Тук се оформя кирилицата – буквите, с които днес пишат около 250 милиона души.", "Za cara Simeona je Preslav plný knih a učenců. Zde vzniká cyrilice – písmena, kterými dnes píše asi 250 milionů lidí.", "Za cára Simeona je Preslav plný kníh a učencov. Tu vzniká cyrilika – písmená, ktorými dnes píše asi 250 miliónov ľudí.", "Unter Zar Simeon ist Preslaw voller Bücher und Gelehrter. Hier entsteht die kyrillische Schrift – die Buchstaben, die heute rund 250 Millionen Menschen benutzen."]}, {"x": 7456, "z": -10483, "d": 500, "e": "🏰", "y": ["1185", "1185", "1185", "1185", "1185"], "h": ["Two brothers win the country back", "Двама братя връщат държавата", "Dva bratři získávají zemi zpět", "Dvaja bratia získavajú krajinu späť", "Zwei Brüder holen das Land zurück"], "p": ["After long Byzantine rule, the brothers Asen and Petar start an uprising. Tarnovo, on its steep hills above the Yantra, becomes the capital of the Second Bulgarian Empire.", "След дълго византийско владичество братята Асен и Петър вдигат въстание. Търново, върху стръмните хълмове над Янтра, става столица на Второто българско царство.", "Po dlouhé byzantské nadvládě zahajují bratři Asen a Petr povstání. Tărnovo na strmých kopcích nad Jantrou se stává hlavním městem Druhé bulharské říše.", "Po dlhej byzantskej nadvláde začínajú bratia Asen a Peter povstanie. Tărnovo na strmých kopcoch nad Jantrou sa stáva hlavným mestom Druhej bulharskej ríše.", "Nach langer byzantinischer Herrschaft beginnen die Brüder Assen und Peter einen Aufstand. Tarnowo auf seinen steilen Hügeln über der Jantra wird Hauptstadt des Zweiten Bulgarischen Reiches."]}, {"x": -11632, "z": 95, "d": 500, "e": "🕯️", "y": ["1396", "1396", "1396", "1396", "1396"], "h": ["Almost 500 years without a state", "Почти 500 години без държава", "Téměř 500 let bez státu", "Takmer 500 rokov bez štátu", "Fast 500 Jahre ohne eigenen Staat"], "p": ["Bulgaria falls under Ottoman rule. Monasteries such as Rila keep the language, the books and the old stories safe through all those centuries.", "България пада под османска власт. Манастири като Рилския пазят езика, книгите и старите предания през всички тези векове.", "Bulharsko se dostává pod osmanskou nadvládu. Kláštery jako Rilský po celá ta staletí uchovávají jazyk, knihy a staré příběhy.", "Bulharsko sa dostáva pod osmanskú nadvládu. Kláštory ako Rilský po celé tie stáročia uchovávajú jazyk, knihy a staré príbehy.", "Bulgarien fällt unter osmanische Herrschaft. Klöster wie Rila bewahren Sprache, Bücher und alte Geschichten durch all die Jahrhunderte."]}, {"x": -10444, "z": 3424, "d": 500, "e": "🪶", "y": ["1762", "1762", "1762", "1762", "1762"], "h": ["One book wakes everyone up", "Една книга събужда всички", "Jedna kniha všechny probouzí", "Jedna kniha všetkých prebúdza", "Ein Buch weckt alle auf"], "p": ["The monk Paisiy writes his history and tells Bulgarians: be proud of who you are! Schools, books and newspapers follow – the National Revival begins.", "Монахът Паисий написва своята история и казва на българите: гордейте се с това, което сте! Следват училища, книги и вестници – започва Възраждането.", "Mnich Paisij píše své dějiny a říká Bulharům: buďte hrdí na to, kdo jste! Následují školy, knihy a noviny – začíná národní obrození.", "Mních Paisij píše svoje dejiny a hovorí Bulharom: buďte hrdí na to, kto ste! Nasledujú školy, knihy a noviny – začína sa národné obrodenie.", "Der Mönch Paisi schreibt seine Geschichte und sagt den Bulgaren: Seid stolz auf das, was ihr seid! Schulen, Bücher und Zeitungen folgen – die Nationale Wiedergeburt beginnt."]}, {"x": -3230, "z": -5516, "d": 350, "e": "🔥", "y": ["1876", "1876", "1876", "1876", "1876"], "h": ["The first shot of the April Uprising", "Първата пушка на Априлското въстание", "První výstřel Dubnového povstání", "Prvý výstrel Aprílového povstania", "Der erste Schuss des Aprilaufstands"], "p": ["On 20 April a shot rings out on a small stone bridge in Koprivshtitsa. The uprising is crushed, but the whole world hears about Bulgaria.", "На 20 април на малко каменно мостче в Копривщица проехтява изстрел. Въстанието е потушено, но целият свят научава за България.", "20. dubna zazní na malém kamenném mostě v Koprivštici výstřel. Povstání je potlačeno, ale o Bulharsku se dozví celý svět.", "20. apríla zaznie na malom kamennom moste v Koprivštici výstrel. Povstanie je potlačené, ale o Bulharsku sa dozvie celý svet.", "Am 20. April fällt auf einer kleinen Steinbrücke in Kopriwschtiza ein Schuss. Der Aufstand wird niedergeschlagen, aber die ganze Welt erfährt von Bulgarien."]}, {"x": 4789, "z": -6390, "d": 500, "e": "🎉", "y": ["1878", "1878", "1878", "1878", "1878"], "h": ["Free again!", "Отново свободни!", "Znovu svobodní!", "Znova slobodní!", "Wieder frei!"], "p": ["After hard battles at the Shipka Pass in 1877, Bulgaria is free again on 3 March 1878. That day is the national holiday – with flags everywhere.", "След тежките боеве на Шипченския проход през 1877 г. България отново е свободна на 3 март 1878 г. Този ден е националният празник – със знамена навсякъде.", "Po těžkých bojích v průsmyku Šipka roku 1877 je Bulharsko 3. března 1878 znovu svobodné. Ten den je státním svátkem – s vlajkami všude.", "Po ťažkých bojoch v priesmyku Šipka v roku 1877 je Bulharsko 3. marca 1878 znova slobodné. Ten deň je štátnym sviatkom – so zástavami všade.", "Nach harten Kämpfen am Schipkapass 1877 ist Bulgarien am 3. März 1878 wieder frei. Dieser Tag ist der Nationalfeiertag – mit Fahnen überall."]}, {"x": 0, "z": -10, "d": 350, "e": "🤝", "y": ["1885", "1885", "1885", "1885", "1885"], "h": ["Two halves become one – in Plovdiv", "Две половини стават едно – в Пловдив", "Dvě poloviny se spojují – v Plovdivu", "Dve polovice sa spájajú – v Plovdive", "Zwei Hälften werden eins – in Plowdiw"], "p": ["The country was split in two. On 6 September 1885 people in Plovdiv declare the Unification of north and south. Bulgaria celebrates it every year.", "Страната била разделена на две. На 6 септември 1885 г. в Пловдив е обявено Съединението на Севера и Юга. България го празнува всяка година.", "Země byla rozdělena na dvě části. 6. září 1885 lidé v Plovdivu vyhlašují Sjednocení severu a jihu. Bulharsko ho slaví každý rok.", "Krajina bola rozdelená na dve časti. 6. septembra 1885 ľudia v Plovdive vyhlasujú Zjednotenie severu a juhu. Bulharsko ho oslavuje každý rok.", "Das Land war zweigeteilt. Am 6. September 1885 rufen die Menschen in Plowdiw die Vereinigung von Nord und Süd aus. Bulgarien feiert sie jedes Jahr."]}];
 /* "History in 60 seconds": a flight through ten moments with short captions, like social-media stories */
 const TS_ = { ttl: ['History in 60 seconds','История за 60 секунди','Dějiny za 60 sekund','Dejiny za 60 sekúnd','Geschichte in 60 Sekunden'], end: ['That was 6,600 years in one minute. Now find the heroes!','Това бяха 6600 години за една минута. Сега намери героите!','To bylo 6600 let za minutu. Teď najdi hrdiny!','To bolo 6600 rokov za minútu. Teraz nájdi hrdinov!','Das waren 6600 Jahre in einer Minute. Jetzt finde die Helden!'] };
 const sb_ = document.createElement('section'); sb_.id = 'tstory'; sb_.hidden = true; document.body.appendChild(sb_); let si = -1, sT = 0, sOn = false; const DUR = 7;
 const sShow = (i) => { si = i; sT = 0; if (i >= TSTORY.length) { sOn = false; sb_.innerHTML = `<h3>🏁 ${TS_.ttl[L()]}</h3><p>${TS_.end[L()]}</p><div class="rw"><button data-a="r">↻</button><button class="m" data-a="h">🦸 ${HT.ttl[L()]}</button></div>`; confetti(); sb_.querySelector('[data-a=r]').onclick = () => sStart(); sb_.querySelector('[data-a=h]').onclick = () => { sEnd(); album(); }; document.body.classList.remove('cine'); return; }
  const q = TSTORY[i], to = new THREE.Vector3(q.x, H(q.x, q.z), q.z), a = i*.9 + .6; flight = { t: 0, ft: controls.target.clone(), fc: camera.position.clone(), tt: to, tc: new THREE.Vector3(q.x + q.d*Math.sin(a)*.8, to.y + q.d*.5 + 60, q.z + q.d*Math.cos(a)*.8), p: null, dur: 3 };
  const hk = ['gold', 'thr', 'pliska', 'preslav', 'tarnovo', 'rila', 'paisiy', 'kopr', 'shipka', 'unif'][i], hc = HCRED[hk]; sb_.innerHTML = `<div class="pg">${TSTORY.map((_, k) => `<i class="${k < i ? 'd' : ''}"><b></b></i>`).join('')}</div>${hc ? `<figure><img src="${hc.f}" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"><figcaption>${esc(hc.a)} · ${esc(hc.l)} · Wikimedia Commons</figcaption></figure>` : ''}<h3><span class="yr">${q.y[L()]}</span>${q.e} ${esc(q.h[L()])}</h3><p>${esc(q.p[L()])}</p><div class="rw"><button data-a="p">‹</button><button data-a="n">›</button><button class="m" data-a="x">${HT.close[L()]}</button></div>`;
  sb_.querySelector('[data-a=p]').onclick = () => sShow(Math.max(0, si - 1)); sb_.querySelector('[data-a=n]').onclick = () => sShow(si + 1); sb_.querySelector('[data-a=x]').onclick = sEnd; };
 const HCRED = {"gold": {"f": "photos/h-gold.jpg", "a": "Yelkrokoyade", "l": "CC BY-SA 3.0", "u": "https://commons.wikimedia.org/wiki/File:Or_de_Varna_-_N%C3%A9cropole.jpg"}, "thr": {"f": "photos/h-thr.jpg", "a": "Kmrakmra", "l": "CC BY-SA 3.0", "u": "https://commons.wikimedia.org/wiki/File:Kazanluk_1.jpg"}, "pliska": {"f": "photos/h-pliska.jpg", "a": "Klearchos Kapoutsis from Paleo Faliro, Athens, Greece", "l": "CC BY 2.0", "u": "https://commons.wikimedia.org/wiki/File:The_Great_Basilica_Klearchos_2.jpg"}, "preslav": {"f": "photos/h-preslav.jpg", "a": "Izvora", "l": "Public domain", "u": "https://commons.wikimedia.org/wiki/File:Preslav_fortress_11.jpg"}, "tarnovo": {"f": "photos/h-tarnovo.jpg", "a": "Mark Ahsmann", "l": "Public domain", "u": "https://commons.wikimedia.org/wiki/File:20140621_Veliko_Tarnovo_002.jpg"}, "rila": {"f": "photos/h-rila.jpg", "a": "Raggatt2000", "l": "CC BY-SA 3.0", "u": "https://commons.wikimedia.org/wiki/File:Rila_Monastery,_August_2013.jpg"}, "paisiy": {"f": "photos/h-paisiy.jpg", "a": "TraceurEmil", "l": "CC BY-SA 3.0", "u": "https://commons.wikimedia.org/wiki/File:%D0%9F%D0%B0%D0%B8%D1%81%D0%B8%D0%B9_%D0%A5%D0%B8%D0%BB%D1%8F%D0%BD%D0%B4%D0%B0%D1%80%D1%81%D0%BA%D0%B8.jpg"}, "kopr": {"f": "photos/h-kopr.jpg", "a": "V. Antonoff", "l": "Public domain", "u": "https://commons.wikimedia.org/wiki/File:BulgarianRebels1876Antonoff.jpg"}, "shipka": {"f": "photos/h-shipka.jpg", "a": "Vislupus", "l": "CC BY-SA 4.0", "u": "https://commons.wikimedia.org/wiki/File:%D0%9F%D0%B0%D0%BC%D0%B5%D1%82%D0%BD%D0%B8%D0%BA%D1%8A%D1%82_%D0%BD%D0%B0_%D1%81%D0%B2%D0%BE%D0%B1%D0%BE%D0%B4%D0%B0%D1%82%D0%B0_%D0%BD%D0%B0_%D0%B2%D1%80%D1%8A%D1%85_%D0%A8%D0%B8%D0%BF%D0%BA%D0%B0_12.jpg"}, "unif": {"f": "photos/h-unif.jpg", "a": "Unknown author", "l": "Public domain", "u": "https://commons.wikimedia.org/wiki/File:Declaration_of_unification.jpg"}};
 const sEnd = () => { sOn = false; sb_.hidden = true; document.body.classList.remove('cine'); if (SP_) { sky(SP_[0], SP_[1]); SP_ = null; save(); } }; let SP_ = null;
 const sStart = () => { box.hidden = true; cb.hidden = true; sb_.hidden = false; sOn = true; if (!SP_) SP_ = [st.weather, st.time]; sky('jasno', 14); document.body.classList.add('cine'); sShow(0); };
 $('hstory').onclick = sStart; let sl_ = -1; const paintS = () => { sl_ = L(); $('hst').textContent = '⚡ ' + TS_.ttl[L()]; }; paintS();
 const s1 = window._sndStep; window._sndStep = (dt) => { if (s1) s1(dt); if (sl_ !== L()) paintS(); if (!sOn || si < 0 || si >= TSTORY.length) return; sT += dt; const b = sb_.querySelectorAll('.pg i b')[si]; if (b) b.style.width = Math.min(100, sT/DUR*100) + '%'; if (sT > DUR) sShow(si + 1); };
 const CHX = {"plov": [0, 0, ["Plovdiv", "Пловдив", "Plovdiv", "Plovdiv", "Plowdiw"]], "sea": ["sea", 0, ["the Black Sea", "Черно море", "Černé moře", "Čierne more", "das Schwarze Meer"]], "dan": ["dan", 0, ["the Danube river", "река Дунав", "řeka Dunaj", "rieka Dunaj", "die Donau"]], "rod": [0, 5500, ["the Rhodope Mountains", "Родопите", "Rodopy", "Rodopy", "die Rhodopen"], 3000], "mus": [-9611, -412, ["Musala, the highest peak", "Мусала, най-високият връх", "Musala, nejvyšší vrchol", "Musala, najvyšší vrch", "Mussala, der höchste Gipfel"]], "bot": [1389, -6399, ["Botev peak in the Balkan Mountains", "връх Ботев в Стара планина", "vrchol Botev ve Staré planině", "vrch Botev v Starej planine", "Gipfel Botew im Balkangebirge"]], "shi": [4789, -6390, ["the Shipka Pass", "Шипченският проход", "průsmyk Šipka", "priesmyk Šipka", "der Schipkapass"]], "kal": [30720, -13560, ["Cape Kaliakra", "нос Калиакра", "mys Kaliakra", "mys Kaliakra", "Kap Kaliakra"]], "vih": [-11147, 4175, ["Vihren, the highest peak of Pirin", "Вихрен, най-високият връх на Пирин", "Vichren, nejvyšší vrchol Pirinu", "Vichren, najvyšší vrch Pirinu", "Wichren, der höchste Gipfel des Pirin"]], "pli": [19684, -13859, ["Pliska, the first capital", "Плиска, първата столица", "Pliska, první hlavní město", "Pliska, prvé hlavné mesto", "Pliska, die erste Hauptstadt"]]}, CHP = {"g1": ["plov", 86, 87, 88, "sea", "dan", "rod", 90, 61, 89], "g2": [86, 87, 88, 89, 90, 61, 64, 91, 92, 93, 94, 104, 100, 108, "mus", "bot", "shi", "dan", 112, 74], "g3": [95, 96, 97, 98, 99, 101, 102, 103, 105, 106, 107, 109, 110, 111, 113, 114, 115, 116, 117, "kal", "vih", "pli", 81]};
 /* Map challenge: a place is named, the player taps where it is; points by distance. Question pools depend on the school grade. */
 const CT = { ttl: ['Map challenge','Предизвикателство с картата','Mapová výzva','Mapová výzva','Karten-Challenge'], ask: ['Tap the map: where is {n}?','Докосни картата: къде е {n}?','Ťukni do mapy: kde je {n}?','Ťukni do mapy: kde je {n}?','Tippe auf die Karte: Wo ist {n}?'], hit: ['Spot on!','Точно в целта!','Přesná trefa!','Presný zásah!','Volltreffer!'], km: ['{k} km away','На {k} км','{k} km daleko','{k} km ďaleko','{k} km entfernt'], next: ['Next ›','Напред ›','Další ›','Ďalej ›','Weiter ›'], end: ['Your score','Твоят резултат','Tvoje skóre','Tvoje skóre','Dein Ergebnis'], best: ['Best','Рекорд','Rekord','Rekord','Rekord'], again: ['Play again','Играй пак','Hrát znovu','Hrať znova','Nochmal'], share: ['Share','Сподели','Sdílet','Zdieľať','Teilen'], msg: ['I scored {s}/500 in the Bulgaria 3D map challenge. Can you beat me?','Имам {s}/500 в предизвикателството на България 3D. Можеш ли повече?','Mám {s}/500 v mapové výzvě Bulharsko 3D. Překonáš mě?','Mám {s}/500 v mapovej výzve Bulharsko 3D. Prekonáš ma?','Ich habe {s}/500 in der Karten-Challenge von Bulgarien 3D. Schaffst du mehr?'], round: ['Round','Кръг','Kolo','Kolo','Runde'] };
 const DANUBE = [[-15455, -20524], [-12471, -18681], [-8419, -18180], [-451, -16685], [3112, -16762], [4913, -16431], [9951, -18992], [12031, -20058], [20733, -22000]], COAST = [[29800, -14200], [27200, -11700], [25800, -8200], [25000, -5700], [23500, -4000], [25200, -1200]];
 const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0])*dx + (z - a[1])*dz)/(dx*dx + dz*dz || 1))); return [a[0] + dx*t, a[1] + dz*t]; };
 const nearLine = (x, z, Lp) => { let best = null, bd = 1e12; for (let k = 1; k < Lp.length; k++) { const q = segD(x, z, Lp[k-1], Lp[k]), d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; best = q; } } return best; };
 const cb = document.createElement('section'); cb.id = 'chal'; cb.hidden = true; cb.setAttribute('aria-live', 'polite'); document.body.appendChild(cb);
 const pinG = document.createElement('div'), pinT = document.createElement('div'); pinG.className = pinT.className = 'cpin'; pinG.textContent = '📍'; pinT.innerHTML = '✅<span></span>'; $('labels').appendChild(pinG); $('labels').appendChild(pinT);
 const CH = { on: false, wait: false, i: 0, sc: 0, list: [], g: null, t: null }; st.chalBest = st.chalBest || {};
 const cTarget = (id) => { if (typeof id === 'object') return id; if (typeof id === 'number') { const p = POI.find(q => q.id === id); return { x: p.x, z: p.z, n: p.name, r: 250, fact: p.desc }; } const q = CHX[id]; return { kind: typeof q[0] === 'string' ? q[0] : '', x: +q[0] || 0, z: q[1], n: q[2][L()], r: q[3] || 250, fact: '' }; };
 const overview = () => { if (CH.loc) { const y = H(CH.loc[0], CH.loc[1]); flight = { t: 0, ft: controls.target.clone(), fc: camera.position.clone(), tt: new THREE.Vector3(CH.loc[0], y, CH.loc[1]), tc: new THREE.Vector3(CH.loc[0], y + 5200, CH.loc[1] + 1500), p: null, dur: 1.4 }; return; } flight = { t: 0, ft: controls.target.clone(), fc: camera.position.clone(), tt: new THREE.Vector3(6150, 0, -6600), tc: new THREE.Vector3(6150, 27000, 9000), p: null, dur: 1.6 }; };
 const pickFar = (cx, cy) => { const r = $('gl').getBoundingClientRect(), v = new THREE.Vector3((cx - r.left)/r.width*2 - 1, -(cy - r.top)/r.height*2 + 1, .5).unproject(camera).sub(camera.position).normalize(), o = camera.position; let t = 0, prev = 0; for (let i = 0; i < 6000 && t < 90000; i++) { t += Math.max(2, t*.01); const x = o.x + v.x*t, y = o.y + v.y*t, z = o.z + v.z*t; if (y < Math.max(H(x, z), -15.9)) { let a = prev, b = t; for (let k = 0; k < 18; k++) { const m = (a + b)/2; if (o.y + v.y*m < Math.max(H(o.x + v.x*m, o.z + v.z*m), -15.9)) b = m; else a = m; } return [o.x + v.x*b, o.z + v.z*b]; } prev = t; } return null; };
 const cPaintBtn = () => { $('hct').textContent = '🎯 ' + CT.ttl[L()]; const b = st.chalBest[st.grade || 'all']; $('hcb').textContent = b ? CT.best[L()] + ' ' + b : ''; };
 const sky = (w, t) => { st.weather = w; st.time = t; try { $('time').value = t; applyLang(); paint(); light(); } catch (e) {} };
 const cEndGame = () => { if (CH.prev) { sky(CH.prev[0], CH.prev[1]); CH.prev = null; save(); } CH.on = false; CH.wait = false; cb.hidden = true; pinG.style.display = pinT.style.display = 'none'; document.body.classList.remove('chal-h'); };
 const cAsk = () => { const id = CH.list[CH.i]; CH.t = cTarget(id); CH.g = null; CH.wait = true; pinG.style.display = pinT.style.display = 'none'; overview();
  cb.innerHTML = `<div class="rd">🎯 ${CT.ttl[L()]} · ${CT.round[L()]} ${CH.i + 1}/5 · ${CH.sc}</div><h3>${esc(CT.ask[L()].replace('{n}', CH.t.n))}</h3><div class="rw"><button class="m" data-a="x">${HT.close[L()]}</button></div>`; cb.querySelector('[data-a=x]').onclick = cEndGame; };
 const cAnswer = (x, z) => { const T_ = CH.t, g = st.grade || 'all', R_ = CH.loc ? (g === 'g1' ? 2500 : 1500) : g === 'g1' ? 9000 : g === 'g2' ? 6000 : 4000, r = T_.r + (g === 'g1' ? (CH.loc ? 80 : 800) : 0); let tx = T_.x, tz = T_.z;
  if (T_.kind === 'dan') { const q = nearLine(x, z, DANUBE); tx = q[0]; tz = q[1]; } else if (T_.kind === 'sea') { if (BGC && patchH(BGC.dem, x, z) <= -15.9 && x > 21000) { tx = x; tz = z; } else { const q = nearLine(x, z, COAST); tx = q[0]; tz = q[1]; } }
  const d = Math.hypot(tx - x, tz - z), pts = d <= r ? 100 : Math.max(0, Math.round(100*(1 - (d - r)/R_))), stars = pts >= 80 ? 3 : pts >= 50 ? 2 : pts >= 20 ? 1 : 0; CH.sc += pts; CH.wait = false; CH.g = [x, z]; CH.tp = [tx, tz]; pinT.lastChild.textContent = T_.n; if (pts >= 80) confetti();
  cb.innerHTML = `<div class="rd">🎯 ${CT.round[L()]} ${CH.i + 1}/5 · ${CH.sc}</div><h3>${d <= r ? CT.hit[L()] : CT.km[L()].replace('{k}', d < 2000 ? (d/100).toFixed(1) : Math.round(d/100))} <span class="st">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</span> +${pts}</h3>${T_.fact ? `<p>${esc(T_.fact)}</p>` : ''}<div class="rw"><button data-a="x">${HT.close[L()]}</button><button class="m" data-a="n">${CT.next[L()]}</button></div>`;
  cb.querySelector('[data-a=x]').onclick = cEndGame; cb.querySelector('[data-a=n]').onclick = () => { CH.i++; if (CH.i >= 5) cFinish(); else cAsk(); }; };
 const cFinish = () => { CH.wait = false; pinG.style.display = pinT.style.display = 'none'; CH.g = null; const g = st.grade || 'all'; if (CH.sc > (st.chalBest[g] || 0)) { st.chalBest[g] = CH.sc; save(); } cPaintBtn(); if (CH.sc >= 300) confetti(); const stars = CH.sc >= 400 ? 3 : CH.sc >= 250 ? 2 : CH.sc >= 100 ? 1 : 0;
  cb.innerHTML = `<h3>🏁 ${CT.end[L()]}: ${CH.sc}/500 <span class="st">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</span></h3><p>${CT.best[L()]}: ${st.chalBest[g] || CH.sc}</p><div class="rw"><button data-a="a">↻ ${CT.again[L()]}</button><button data-a="s">🔗 ${CT.share[L()]}</button><button class="m" data-a="x">${HT.close[L()]}</button></div>`;
  cb.querySelector('[data-a=x]').onclick = cEndGame; cb.querySelector('[data-a=a]').onclick = cStart; cb.querySelector('[data-a=s]').onclick = async () => { const url = 'https://anderko.github.io/bg-minimap/', text = CT.msg[L()].replace('{s}', CH.sc); try { if (navigator.share) { await navigator.share({ title: CT.ttl[L()], text, url }); return; } } catch (e) {} try { await navigator.clipboard.writeText(text + ' ' + url); const t = $('toast'); t.textContent = '🔗 ✓'; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2500); } catch (e) {} }; };
 const cStart = () => { const g = st.grade || 'all'; let pool = (g === 'all' ? CHP.g2.concat(CHP.g3) : CHP[g]).slice(); CH.loc = null;
  { const tg = controls.target, cp = camera.position, dist = Math.hypot(cp.x - tg.x, cp.y - tg.y, cp.z - tg.z); if (dist < 5000) { const near = []; REGIONS.forEach(r => r.places.forEach(q => { if (q[3] && q[2] !== 'peak' && q[2] !== 'hamlet' && Math.hypot(q[0] - tg.x, q[1] - tg.z) < 2600) near.push(q); })); if (near.length >= 8) { CH.loc = [tg.x, tg.z]; pool = near.map(q => ({ x: q[0], z: q[1], n: bgName(q[3], q[4]), r: 60, fact: '' })); } } } CH.list = []; while (CH.list.length < 5 && pool.length) CH.list.push(pool.splice(Math.floor(Math.random()*pool.length), 1)[0]); CH.i = 0; CH.sc = 0; CH.on = true; if (!CH.prev) CH.prev = [st.weather, st.time]; sky('jasno', 13); box.hidden = true; sOn = false; sb_.hidden = true; cb.hidden = false; document.body.classList.toggle('chal-h', g !== 'g1' || !!CH.loc); if (innerWidth <= 700) $('brand').classList.add('min'); cAsk(); };
 $('hchal').onclick = cStart; cPaintBtn();
 { let d0 = null; const gl = $('gl'); gl.addEventListener('pointerdown', e => { d0 = [e.clientX, e.clientY, performance.now()]; }); gl.addEventListener('pointerup', e => { if (!d0 || !CH.on || !CH.wait || flight) { d0 = null; return; } const mv = Math.hypot(e.clientX - d0[0], e.clientY - d0[1]), dt = performance.now() - d0[2]; d0 = null; if (mv > 8 || dt > 700) return; const q = pickFar(e.clientX, e.clientY); if (q) cAnswer(q[0], q[1]); }); }
 let cl_ = -1, cg_ = ''; const s2 = window._sndStep; window._sndStep = (dt) => { if (s2) s2(dt); if (cl_ !== L() || cg_ !== st.grade) { cl_ = L(); cg_ = st.grade; cPaintBtn(); } if (!CH.on || !CH.g) return; const W = innerWidth, Hh = innerHeight; [[pinG, CH.g], [pinT, CH.tp]].forEach(([el, q]) => { hv.set(q[0], Math.max(H(q[0], q[1]), -15.9), q[1]).project(camera); const vis = hv.z < 1 && Math.abs(hv.x) < 1.1 && Math.abs(hv.y) < 1.1; el.style.display = vis ? 'block' : 'none'; if (vis) el.style.transform = `translate(${(hv.x*.5+.5)*W}px, ${(-hv.y*.5+.5)*Hh}px) translate(-50%,-100%)`; }); };
}
/* ---------- borders of provinces and municipalities (built with the detail tiles: tiles/borders.json) ---------- */
{ const BT = ['Borders of provinces and municipalities','Граници на области и общини','Hranice oblastí a obcí','Hranice oblastí a obcí','Grenzen der Provinzen und Gemeinden']; let J_ = null, grp = null, bl_ = -1; const labs = [], bv = new THREE.Vector3(); if (st.borders === undefined) st.borders = true;
 fetch('tiles/borders.json').then(r => r.ok ? r.json() : null).then(j => { if (j && j.v === 1) J_ = j; }).catch(() => {});
 const build = () => { grp = new THREE.Group(); const hy = (x, z) => Math.max(H(x, z), -15.9) + 2;
  const mk = (L, col, op) => { const P = []; L.forEach(f => { for (let k = 2; k < f.length; k += 2) { const ax = f[k-2], az = f[k-1], bx = f[k], bz = f[k+1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)/150)); for (let q = 0; q < n; q++) { const x1 = ax + (bx - ax)*q/n, z1 = az + (bz - az)*q/n, x2 = ax + (bx - ax)*(q + 1)/n, z2 = az + (bz - az)*(q + 1)/n; P.push(x1, hy(x1, z1), z1, x2, hy(x2, z2), z2); } } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: op, depthTest: false })); m.frustumCulled = false; m.renderOrder = 5; grp.add(m); };
  mk(J_.l8, '#7b3fa0', .5); mk(J_.l6, '#c0392b', .9); scene.add(grp); grp.visible = !!st.borders;
  [[J_.p, 'p'], [J_.m, 'm']].forEach(([L, k]) => L.forEach(q => labs.push({ x: q[0], z: q[1], y: H(q[0], q[1]) + 30, n: q[2], ne: q[3], k, el: null, vis: false }))); };
 $('bdt').checked = !!st.borders; $('bdt').onchange = () => { st.borders = $('bdt').checked; save(); if (grp) grp.visible = st.borders; };
 const s3 = window._sndStep; window._sndStep = (dt) => { if (s3) s3(dt); if (bl_ !== LI()) { bl_ = LI(); $('bdl').textContent = BT[LI()]; labs.forEach(l => { if (l.el) l.el.textContent = bgName(l.n, l.ne); }); }
  if (!grp) { if (J_ && BGC) build(); return; } const cp = camera.position, tg = controls.target, dist = Math.hypot(cp.x - tg.x, cp.y - tg.y, cp.z - tg.z), W = innerWidth, Hh = innerHeight;
  labs.forEach(l => { let vis = st.borders && (l.k === 'p' ? dist > 1500 && dist < 60000 : dist > 300 && dist < 7000 && Math.hypot(l.x - tg.x, l.z - tg.z) < 5000); if (vis) { bv.set(l.x, l.y, l.z).project(camera); vis = bv.z < 1 && Math.abs(bv.x) < 1.05 && Math.abs(bv.y) < 1.05; }
   if (vis) { if (!l.el) { l.el = document.createElement('div'); l.el.className = 'adm' + (l.k === 'm' ? ' m' : ''); l.el.textContent = bgName(l.n, l.ne); $('labels').appendChild(l.el); } l.el.style.transform = `translate(${(bv.x*.5+.5)*W}px, ${(-bv.y*.5+.5)*Hh}px) translate(-50%,-50%)`; if (!l.vis) { l.el.style.display = 'block'; l.vis = true; } } else if (l.vis) { l.el.style.display = 'none'; l.vis = false; } }); };
}
/* ---------- every town and village can be collected by flying close to it ---------- */
{ const VT_ = ['Towns and villages visited','Посетени градове и села','Navštívená města a vesnice','Navštívené mestá a dediny','Besuchte Städte und Dörfer']; st.vil = st.vil || {}; let tk = 0, lg = -1, n0 = -1;
 const paintV = () => { const n = Object.keys(st.vil).length; lg = LI(); n0 = n; $('vilc').textContent = '🏘 ' + VT_[LI()] + ': ' + n; };
 const s4 = window._sndStep; window._sndStep = (dt) => { if (s4) s4(dt); if (lg !== LI()) paintV(); tk += dt; if (tk < 1) return; tk = 0; if (flight) return; const tg = controls.target, cp = camera.position; if (Math.hypot(cp.x - tg.x, cp.y - tg.y, cp.z - tg.z) > 260) return;
  let best = null, bd = 30; REGIONS.forEach(r => r.places.forEach(q => { if (!q[3] || q[2] === 'peak') return; const d = Math.hypot(q[0] - tg.x, q[1] - tg.z); if (d < bd) { bd = d; best = q; } })); if (!best) return; const key = best[3] + '@' + Math.round(best[0]/50) + ',' + Math.round(best[1]/50); if (st.vil[key]) return; st.vil[key] = 1; save(); paintV();
  const t = $('toast'); t.textContent = '🏘 ' + bgName(best[3], best[4]) + ' ✓ (' + Object.keys(st.vil).length + ')'; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2600); };
 paintV();
}
$('load').remove();
frame();
function addCountry(j){
 if (!j || BGC) { if (!j) window._noBG = true; return; }
 BGC = j; PATCHES.push(j.dem);
 const r = buildRegion(j, ['Bulgaria','България','Bulharsko','Bulharsko','Bulgarien']); toFlat(r.pv);
 [RLOAD, TLOAD].forEach(L => Object.keys(L).forEach(k => { if (L[k] && L[k] !== 'loading') r.lower(k, true); }));
 if (window._lastPaint) r.paint(...window._lastPaint);
 const far = (x, z) => x < -1899 || x > 879 || z < -479 || z > 2659;
 POI.forEach(p => { if (far(p.x, p.z)) p.y = poiY(p); }); SG.forEach(q => { if (far(q.x, q.z)) q.y = sgY(q); });
 horizon.visible = false; SIDX = null; if (window._hv) { const dy = H(controls.target.x, controls.target.z) - controls.target.y; controls.target.y += dy; camera.position.y += dy; window._hv = 0; }
 fetch('bg-villages.json').then(q => q.ok ? q.json() : null).then(V => { try { if (V) addVillages(V, r); } catch (e) { showErr(e); } }).catch(() => {}).then(() => fetch('tiles/abroad.json')).then(q => q && q.ok ? q.json() : null).then(V => { try { if (V && V.length) addVillages(V, r); } catch (e) { showErr(e); } }).catch(() => {}).then(() => fetch('tiles/districts.json')).then(q => q && q.ok ? q.json() : null).then(V => { try { if (V && V.length) addVillages(V, r); } catch (e) { showErr(e); } }).catch(() => {});
}
/* every town, village and hamlet of the country: house clusters in map chunks and labels created only near the camera */
function addVillages(V, RG){
 const known = new Map(); REGIONS.forEach(q => q.places.forEach(p => { if (p[3]) (known.get(p[3]) || known.set(p[3], []).get(p[3])).push(p); }));
 const inMain = (x, z) => x > -1899 && x < 879 && z > -479 && z < 2659, box = P => [P.x0, P.x0 + (P.nx-1)*P.dx, P.z0, P.z0 + (P.nz-1)*P.dx], FB = [PROV, EAST].filter(Boolean).map(j => box(j.dem));
 const inFine = (x, z) => FB.some(b => x > b[0] && x < b[1] && z > b[2] && z < b[3]) || TOWN_MAN.some(m => x > m.bbox[0] - 30 && x < m.bbox[1] + 30 && z > m.bbox[2] - 30 && z < m.bbox[3] + 30);
 const CS = 4000, CH = new Map(), chunk = (x, z) => { const k = Math.floor(x/CS) + ',' + Math.floor(z/CS); let c = CH.get(k); if (!c) { c = { cx: (Math.floor(x/CS) + .5)*CS, cz: (Math.floor(z/CS) + .5)*CS, H: [], L: [], on: false }; CH.set(k, c); } return c; };
 let sd = 7; const rnd = () => { sd = (sd*1664525 + 1013904223) % 4294967296; return sd/4294967296; };
 const WALL = ['#f4efe4', '#efe6d2', '#f7f3ea', '#e9dfc9'].map(c => new THREE.Color(c)), ROOF = ['#b5533a', '#a8482f', '#c06a4a', '#9c4a36'].map(c => new THREE.Color(c));
 V.forEach(([x, z, t, n, ne, pop]) => { if (inMain(x, z) && t !== 'q') return; const dup = (known.get(n) || []).some(p => Math.hypot(p[0] - x, p[1] - z) < 150); if (dup && (t === 'v' || t === 'h' || t === 'q' || inFine(x, z))) return;
  const y0 = H(x, z); if (y0 < -15.9) return; const c = chunk(x, z);
  if (!dup) { c.L.push({ x, z, y: y0 + 3, n, ne, far: t === 'h' ? 1500 : t === 'q' ? 2500 : t === 'v' ? 4500 : 7000, pr: (t === 'h' ? 0 : t === 'q' ? 5e5 : t === 'v' ? 1e6 : 3e6) + (pop || 0), el: null, vis: false, sm: t === 'h' || t === 'q' }); RG.places.push([x, z, t === 'h' || t === 'q' ? 'hamlet' : t === 'v' ? 'village' : 'town', n, ne, pop]); }
  if (t === 'q' || (inFine(x, z) && (t === 't' || t === 'c'))) return;
  const cnt = t === 'c' ? 110 : t === 't' ? 45 : t === 'h' ? 4 : Math.max(6, Math.min(26, Math.round((pop || 500)/45))), Rr = 5 + Math.sqrt(cnt)*3.4, ang = rnd()*3.14, P = [];
  for (let k = 0, tr = 0; k < cnt && tr < cnt*6; tr++) { const a = rnd()*6.283, d = Math.sqrt(rnd())*Rr, hx = x + Math.cos(a)*d, hz = z + Math.sin(a)*d*.8; if (P.some(q => Math.abs(q[0] - hx) < 1.7 && Math.abs(q[1] - hz) < 1.5)) continue; const hy = H(hx, hz); if (hy < -15.9) continue; P.push([hx, hz]); c.H.push([hx, hy, hz, ang + (rnd() < .3 ? 1.57 : 0), Math.floor(rnd()*4), .85 + rnd()*.4]); k++; } });
 const vg = new THREE.Group(); RG.pv.add(vg); const wallG = new THREE.BoxGeometry(1.2, .75, .95).translate(0, .37, 0), roofG = new THREE.ConeGeometry(.92, .6, 4).rotateY(Math.PI/4).scale(1, 1, .8).translate(0, 1.05, 0), wM = new THREE.MeshLambertMaterial(), rM = new THREE.MeshLambertMaterial(), M = new THREE.Object3D();
 CH.forEach(c => { if (!c.H.length) return; const a = new THREE.InstancedMesh(wallG, wM, c.H.length), b = new THREE.InstancedMesh(roofG, rM, c.H.length);
  c.H.forEach((h, i) => { M.position.set(h[0], h[1] - .05, h[2]); M.rotation.set(0, h[3], 0); M.scale.set(h[5], h[5], h[5]); M.updateMatrix(); a.setMatrixAt(i, M.matrix); b.setMatrixAt(i, M.matrix); a.setColorAt(i, WALL[h[4]]); b.setColorAt(i, ROOF[h[4]]); });
  a.frustumCulled = b.frustumCulled = false; a.visible = b.visible = false; vg.add(a); vg.add(b); c.m = [a, b]; c.H = null; });
 toFlat(vg);
 const v3 = new THREE.Vector3(), CL = [...CH.values()]; let tk = 1;
 const hide = l => { if (l.vis) { l.el.style.display = 'none'; l.vis = false; } };
 const tick0 = RG.tick; RG.tick = (dt, et) => { tick0(dt, et); const cp = camera.position, tg = controls.target, W = innerWidth, Hh = innerHeight;
  tk += dt || .016; if (tk > .4) { tk = 0; CL.forEach(c => { const on = Math.hypot(c.cx - tg.x, c.cz - tg.z) < 7500 && cp.y < 6000; if (c.m) c.m[0].visible = c.m[1].visible = on; const lon = on && Math.hypot(c.cx - cp.x, c.cz - cp.z) < 7600; if (c.on && !lon) c.L.forEach(hide); c.on = lon; }); }
  const cand = []; CL.forEach(c => { if (!c.on) return; c.L.forEach(l => { const d = Math.hypot(l.x - cp.x, l.z - cp.z, l.y - cp.y); let vis = d < l.far; if (vis) { v3.set(l.x, l.y, l.z).project(camera); vis = v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05; } if (vis) { l.sx = (v3.x*.5+.5)*W; l.sy = (-v3.y*.5+.5)*Hh; l.d = d; cand.push(l); } else if (l.el) hide(l); }); });
  cand.sort((a, b) => (b.pr - b.d*40) - (a.pr - a.d*40)); const used = new Set(); let shown = 0;
  cand.forEach(l => { const gx = Math.floor(l.sx/120), gy = Math.floor(l.sy/22), k1 = gx + ',' + gy, k2 = (gx + (l.sx % 120 > 60 ? 1 : -1)) + ',' + gy; if (shown >= 110 || used.has(k1) || used.has(k2)) { if (l.el) hide(l); return; } used.add(k1); shown++;
   if (!l.el) { l.el = document.createElement('div'); l.el.className = 'vtx' + (l.sm ? ' sm' : ''); l.el.textContent = bgName(l.n, l.ne); $('labels').appendChild(l.el); } l.el.style.transform = `translate(${l.sx}px, ${l.sy}px) translate(-50%,-50%)`; l.el.style.fontSize = l.d > 2200 && !l.sm ? '12px' : ''; if (!l.vis) { l.el.style.display = 'block'; l.vis = true; } }); };
 const rl0 = RG.relabel; RG.relabel = () => { rl0(); CL.forEach(c => c.L.forEach(l => { if (l.el) l.el.textContent = bgName(l.n, l.ne); })); };
 SIDX = null; window._vilN = V.length;
}
BGP.then(j => setTimeout(() => { try { addCountry(j); } catch (e) { showErr(e); } }, 400));
}
