
window.__step="module 3D démarré (three.js chargé)";
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

/* =========================================================
   1. CONSTANTES, ÉQUIPES, FORMATIONS
   ========================================================= */
const L=105,W=68,GW=7.32,GH=2.44,GD=2,BR=.13,PR=.06,JOG=5.4,RUN=8.1;
const PA_D=16.5,PA_H=20.16,GA_D=5.5,GA_H=9.16,SPOT=11,CIRC=9.15;
const $=id=>document.getElementById(id);
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const hyp=Math.hypot,dist=(a,b)=>hyp(a.x-b.x,a.y-b.y),sgn=v=>v<0?-1:1;
const SKINS=['#f1c9a5','#d9a27a','#a86b45','#7a4a2c','#e8b896','#5c3a24'];
const HAIR=['#1d140c','#3b2412','#0c0c0c','#6b4a2b','#2a1a0e'];
const POSN={GB:'Gardien',DG:'Latéral gauche',DC:'Défenseur central',DD:'Latéral droit',MG:'Milieu gauche',MC:'Milieu central',MD:'Milieu droit',MDC:'Milieu défensif',MOC:'Meneur de jeu',MOG:'Milieu offensif gauche',MOD:'Milieu offensif droit',AG:'Ailier gauche',AD:'Ailier droit',BU:'Avant-centre',PG:'Piston gauche',PD:'Piston droit'};
const GK=['GB',0,4,34];
const BACK4=[['DG',1,24,9],['DC',1,20,27],['DC',1,20,41],['DD',1,24,59]];
const FORMS={
 '4-4-2':[GK,...BACK4,['MG',2,44,10],['MC',2,40,28],['MC',2,40,40],['MD',2,44,58],['BU',3,60,29],['BU',3,60,39]],
 '4-3-3':[GK,...BACK4,['MC',2,40,22],['MDC',2,35,34],['MC',2,40,46],['AG',3,59,12],['BU',3,63,34],['AD',3,59,56]],
 '4-2-3-1':[GK,...BACK4,['MDC',2,35,27],['MDC',2,35,41],['MOG',3,53,13],['MOC',3,51,34],['MOD',3,53,55],['BU',3,63,34]],
 '3-5-2':[GK,['DC',1,21,20],['DC',1,19,34],['DC',1,21,48],['PG',2,40,7],['MC',2,41,25],['MDC',2,35,34],['MC',2,41,43],['PD',2,40,61],['BU',3,60,29],['BU',3,60,39]]
};
const NUMS={'4-4-2':[1,3,4,5,2,11,8,6,7,9,10],'4-3-3':[1,3,4,5,2,8,6,10,11,9,7],'4-2-3-1':[1,3,4,5,2,6,8,11,10,7,9],'3-5-2':[1,4,5,6,3,8,10,7,2,9,11]};
const DIFF={amateur:{spd:.92,tk:.3,gk:.74,react:.8,foul:.7},pro:{spd:1,tk:.4,gk:.84,react:1,foul:1},legende:{spd:1.06,tk:.54,gk:.91,react:1.35,foul:1.1}};
const set={a:0,b:1,form:'auto',tac:'equi',len:6,diff:'pro',amb:'nuit',slot:0,cat:'nat',grp:'',q:'',pass:'assist',shot:'assist',rel:'mixte',gfx:'haute',voice:'oui',mode:'amical',swm:'touche',exc:'oui',body:'reel',wx:'auto',p2:'non',std:'boduna'};
try{Object.assign(set,JSON.parse(localStorage.getItem('uf26.set')||'{}'))}catch(e){}
/* =========================================================
   1b. BASE D'ÉQUIPES : sélections nationales + clubs
   Noms de clubs façon « sans licence » (ville + couleurs),
   joueurs inventés. Tout est modifiable via le mode Édition.
   Kit : 'maillot,liseré,short,chaussettes,motif'
   motif : uni | rayures | cerceaux | moitie | damier | bande
   ========================================================= */
const POOLS={
 fr:'Martin Bernard Dubois Moreau Laurent Lefebvre Michel Roux Fournier Girard Bonnet Dupont Lambert Fontaine Rousseau Vincent Faure Mercier Blanc Guerin Boyer Gauthier Perrin Morel Clement Masson Chevalier Picard',
 es:'García Fernández González López Martínez Sánchez Pérez Gómez Martín Jiménez Ruiz Hernández Díaz Moreno Muñoz Álvarez Romero Navarro Torres Domínguez Gil Vázquez Serrano Ramos Blanco Molina Ortega Delgado',
 pt:'Silva Santos Ferreira Pereira Oliveira Costa Rodrigues Martins Sousa Fernandes Gonçalves Gomes Lopes Marques Alves Almeida Ribeiro Pinto Carvalho Teixeira Moreira Correia Mendes Nunes Barbosa Cardoso Rocha Lima',
 it:'Rossi Russo Ferrari Esposito Bianchi Romano Colombo Ricci Marino Greco Bruno Gallo Conti De Luca Mancini Giordano Rizzo Lombardi Moretti Barbieri Fontana Santoro Mariani Rinaldi Caruso Ferri Leone Longo',
 de:'Müller Schmidt Schneider Fischer Weber Meyer Wagner Becker Schulz Hoffmann Koch Richter Klein Wolf Schröder Neumann Schwarz Zimmermann Braun Krüger Hofmann Hartmann Lange Werner Krause Lehmann Köhler Maier',
 en:'Smith Jones Taylor Brown Williams Wilson Johnson Davies Robinson Wright Thompson Evans Walker White Roberts Green Hall Wood Jackson Clarke Hughes Edwards Turner Hill Ward Baker Harris Morris',
 nl:'de Jong|Jansen|de Vries|van den Berg|Bakker|Visser|Smit|Meijer|de Boer|Mulder|de Groot|Bos|Vos|Peters|Hendriks|van Leeuwen|Dekker|Brouwer|Kok|Willems|Peeters|Maes|Claes|Wouters|Goossens|Mertens|Jacobs|Dubois',
 waf:'Diallo Traoré Koné Coulibaly Camara Touré Keita Diarra Sylla Cissé Sow Ndiaye Diop Fall Mendy Gueye Faye Sarr Ba Bamba Yao Kouassi Konaté Ouattara Bakayoko Fofana Sanogo Dembélé',
 eaf:'Okafor Adeyemi Okonkwo Mensah Boateng Asante Owusu Osei Eze Nwosu Obi Adebayo Ogunleye Afolabi Danso Appiah Agyei Darko Ibrahim Musa Etoundi Mbarga Nkoulou Ekambi Fai Onana Ngadeu Bassogog',
 ar:'Benali Haddad Mansouri Belkacem Bouzid Saïdi Ziani Amrani Ouali Chérif Tahiri Rahmani Kaddour Djebbar Lahlou Bennani Idrissi Alaoui Tazi Hassan Mahmoud Fathy Abdelaziz Khalil Nasser Fawzi Saleh Ghanem',
 sl:'Novak Kovač Horvat Petrović Jovanović Nikolić Marković Kowalski Nowak Wiśniewski Wójcik Ivanov Popov Babić Jurić Perić Vuković Pavlović Ilić Kozak Dvořák Szabó Nagy Tóth Kuznetsov Sokolov Lukić Zielinski',
 no:'Johansson Andersson Karlsson Nilsson Eriksson Larsson Olsen Hansen Nielsen Jensen Pedersen Berg Lund Dahl Holm Strand Lindqvist Svensson Persson Haugen Larsen Christensen Andersen Bakke Moen Solberg Lie Berglund',
 la:'Vargas Rojas Castro Ortiz Morales Herrera Medina Aguilar Flores Ramírez Cruz Reyes Mendoza Ríos Acosta Benítez Cabrera Paredes Sosa Ibarra Quintero Valencia Cuadrado Arango Cardona Mosquera Zapata Duarte',
 jp:'Sato Suzuki Takahashi Tanaka Watanabe Ito Yamamoto Nakamura Kobayashi Kato Yoshida Yamada Sasaki Yamaguchi Matsumoto Inoue Kimura Hayashi Shimizu Mori Ikeda Hashimoto Ishikawa Ogawa Fujita Okada Goto Hasegawa',
 kr:'Kim Lee Park Choi Jung Kang Cho Yoon Jang Lim Han Oh Seo Shin Kwon Hwang Ahn Song Yoo Hong Jeon Ko Moon Yang Son Bae Baek Heo',
 tr:'Yılmaz Kaya Demir Şahin Çelik Yıldız Yıldırım Öztürk Aydın Özdemir Arslan Doğan Kılıç Aslan Çetin Kara Koç Kurt Özkan Şimşek Polat Erdem Aksoy Ünal Güneş Bulut Avcı Tekin',
 mag:'El Idrissi|Benali|Bennani|El Amrani|Ouahbi|Tazi|Lahlou|Berrada|Chraïbi|Alaoui|Ziani|Haddad|Belkacem|Mansouri|Bouzid|Saïdi|Rahmani|Kaddour|Djebbar|Benyahia|Hamdi|Trabelsi|Jaziri|Ben Salah|Mejri|Chaabani|Gharbi|Ayari|Ferjani|Sassi|Mokhtari|Belaïd|Zerrouki|Aït Ahmed|Bensaïd|Ouazzani',
 egy:'Hassan|Mahmoud|Fathy|Abdelaziz|Khalil|Nasser|Fawzi|Saleh|Ghanem|Abdelrahman|Ashour|Hegazy|Gaber|Shehata|Tarek|Sobhi|Hamdy|Morsy|Mostafa|Ramadan|Farouk|Zaki|Kamal|Soliman|El Sayed|Abdallah|Ibrahim|Lotfy|Osman|Babiker',
 wol:'Ndiaye|Diop|Fall|Gueye|Faye|Sarr|Ba|Sow|Mbaye|Ndoye|Diouf|Seck|Thiam|Mbengue|Cissé|Niang|Kane|Diallo|Sène|Dieng|Badji|Mendy|Sané|Camara|Jallow|Ceesay|Touray|Bojang|Wade|Ndour',
 man:'Traoré|Coulibaly|Keïta|Diarra|Koné|Konaté|Sissoko|Doumbia|Dembélé|Sangaré|Bagayoko|Touré|Camara|Sylla|Soumah|Bangoura|Kouyaté|Ouédraogo|Sawadogo|Kaboré|Zongo|Compaoré|Tapsoba|Maïga|Idrissa|Moussa|Kamara|Kargbo|Conteh|Sesay',
 akan:'Mensah|Boateng|Asante|Owusu|Osei|Agyei|Appiah|Danso|Darko|Ofori|Amponsah|Acheampong|Kouassi|Kouamé|Yao|Konan|Kouadio|Koffi|N’Guessan|Bamba|Fofana|Agbo|Amewou|Kpoto|Sackor|Tetteh|Quaye|Lamptey|Annan|Ayew',
 yor:'Okafor|Adeyemi|Okonkwo|Eze|Nwosu|Obi|Adebayo|Ogunleye|Afolabi|Balogun|Olawale|Ajayi|Oladipo|Chukwu|Nnamdi|Onyeka|Uzoma|Bello|Abubakar|Yusuf|Akpan|Etim|Hounkpatin|Dossou|Agossou|Houngbo|Adjovi|Sossa|Ndukwe|Ogbonna',
 cam:'Etoundi|Mbarga|Nkoulou|Fai|Ngadeu|Ndzié|Atangana|Essomba|Ondoua|Mvondo|Tchakounté|Kamga|Fotso|Nana|Tchouameni|Obiang|Nguema|Ondo|Mba|Ndong|Mbadinga|Mahamat|Abakar|Djimadoum|Ngarasso|Yakité|Toko|Bebey|Moukam|Eboué',
 cd:'Kabongo|Mukendi|Tshibangu|Ilunga|Kalala|Mulumba|Kasongo|Mbuyi|Makiadi|Nsimba|Kinzumbi|Mampuya|Ngoma|Bouesso|Mabiala|Nkounkou|Itoua|Niyonzima|Ndayishimiye|Habimana|Nshimiyimana|Mugisha|Uwimana|Hakizimana|Bizimana|Nduwimana|Lukusa|Kanda|Mpia|Tshimanga',
 swa:'Otieno|Ochieng|Odhiambo|Kamau|Mwangi|Njoroge|Kiprotich|Mutua|Juma|Hamisi|Mwakasege|Salum|Bakari|Rashidi|Mrisho|Ssekitoleko|Okello|Kizza|Mukasa|Ssemakula|Byaruhanga|Namanya|Lule|Wasswa|Kato|Onyango|Wafula|Musa|Kibet|Omondi',
 eth:'Bekele|Tesfaye|Girma|Alemu|Haile|Kebede|Tadesse|Mengistu|Abebe|Wolde|Getachew|Desta|Gebremedhin|Tekle|Yohannes|Abdi|Farah|Warsame|Omar|Deng|Garang|Malual|Akol|Lual|Mayen|Mabior|Chol|Ayuel|Aden|Ismail',
 saf:'Mokoena|Dlamini|Nkosi|Ndlovu|Khumalo|Zulu|Mthembu|Sithole|Mahlangu|Mokwena|Molefe|Masilela|Ngcobo|Shabalala|Banda|Phiri|Mwale|Tembo|Chanda|Mulenga|Musonda|Moyo|Ncube|Sibanda|Chikwanha|Mhango|Kambwiri|Seakanyeng|Mohapi|Shikongo',
 lus:'da Silva|dos Santos|Fernandes|Tavares|Monteiro|Lopes|Semedo|Varela|Rocha|Gomes|Mendes|Fortes|Cabral|Delgado|Neto|Mateus|Manuel|Domingos|Kiala|Kanda|Dala|Macamo|Muianga|Mussa|Cumbe|Bata|Sá|Baldé|Embaló|Indjai',
 mad:'Rakotomalala|Randrianarisoa|Rasolofo|Andriamahefa|Ravelomanana|Rakotonirina|Razafindrakoto|Rabemananjara|Andrianjafy|Ratsimbazafy|Rajaonarivelo|Raharison|Abdallah|Said|M’Changama|Youssouf|Soilihi|Ali Mmadi|Ramdin|Jeetun|Bru|Labonne|Hoarau|Marie|Laurette|Esther|Pothin|Rafidy|Andrianirina|Mohamed',
 mx:'Hernández Guzmán Ochoa Salcedo Lozano Corona Araujo Gutiérrez Jiménez Vega Alvarado Romo Pineda Montes Orozco Rangel Chávez Cervantes Treviño Gallardo Sepúlveda Navarro Tapia Esquivel Solís Lara Macías Arellano'
};
for(const k in POOLS)POOLS[k]=POOLS[k].includes('|')?POOLS[k].split('|'):POOLS[k].split(' ');
const SKINW={af:[0,0,1,3,0,3],mix:[2,2,2,2,2,1],eu:[4,2,1,1,3,1],as:[2,0,0,0,5,0],la:[2,3,3,2,2,1],ar:[1,4,3,1,1,0]};
const POOLSKIN={fr:'mix',es:'eu',pt:'la',it:'eu',de:'eu',en:'mix',nl:'mix',waf:'af',eaf:'af',ar:'ar',sl:'eu',no:'eu',la:'la',jp:'as',kr:'as',tr:'ar',mx:'la',mag:'ar',egy:'ar',wol:'af',man:'af',akan:'af',yor:'af',cam:'af',cd:'af',swa:'af',eth:'af',saf:'af',lus:'af',mad:'la'};
// [code, nom, catégorie, groupe, note, formation, domicile, extérieur, noms]
const DB=[
 // ——— Sélections : Europe
 ['FRA','France','nat','Europe',88,'4-2-3-1','#1e3a8a,#ffffff,#ffffff,#dc2626,uni','#f8fafc,#1e3a8a,#1e3a8a,#f8fafc,uni','fr'],
 ['ESP','Espagne','nat','Europe',87,'4-3-3','#c1121f,#facc15,#1e3a8a,#1e3a8a,uni','#f8fafc,#c1121f,#f8fafc,#f8fafc,uni','es'],
 ['ENG','Angleterre','nat','Europe',87,'4-2-3-1','#f8fafc,#1e3a8a,#1e3a8a,#f8fafc,uni','#b91c1c,#f8fafc,#b91c1c,#b91c1c,uni','en'],
 ['GER','Allemagne','nat','Europe',85,'4-2-3-1','#f8fafc,#111111,#111111,#f8fafc,uni','#111111,#dc2626,#111111,#111111,uni','de'],
 ['POR','Portugal','nat','Europe',86,'4-3-3','#9b1c1c,#15803d,#15803d,#9b1c1c,uni','#f1f5f9,#9b1c1c,#f1f5f9,#f1f5f9,uni','pt'],
 ['ITA','Italie','nat','Europe',84,'3-5-2','#1d4ed8,#f8fafc,#f8fafc,#1d4ed8,uni','#f8fafc,#1d4ed8,#f8fafc,#f8fafc,uni','it'],
 ['NED','Pays-Bas','nat','Europe',84,'4-3-3','#f97316,#111111,#111111,#f97316,uni','#0f172a,#f97316,#0f172a,#0f172a,uni','nl'],
 ['BEL','Belgique','nat','Europe',83,'3-5-2','#b91c1c,#facc15,#b91c1c,#b91c1c,uni','#f8fafc,#b91c1c,#f8fafc,#f8fafc,uni','nl'],
 ['CRO','Croatie','nat','Europe',82,'4-3-3','#dc2626,#f8fafc,#f8fafc,#1d4ed8,damier','#1e3a8a,#dc2626,#1e3a8a,#1e3a8a,uni','sl'],
 ['SUI','Suisse','nat','Europe',79,'3-5-2','#dc2626,#f8fafc,#dc2626,#dc2626,uni','#f8fafc,#dc2626,#f8fafc,#f8fafc,uni','de'],
 ['DEN','Danemark','nat','Europe',80,'3-5-2','#c8102e,#f8fafc,#f8fafc,#c8102e,uni','#f8fafc,#c8102e,#f8fafc,#f8fafc,uni','no'],
 ['POL','Pologne','nat','Europe',77,'4-4-2','#f8fafc,#dc2626,#dc2626,#f8fafc,uni','#dc2626,#f8fafc,#dc2626,#dc2626,uni','sl'],
 ['SRB','Serbie','nat','Europe',77,'3-5-2','#b91c1c,#f8fafc,#1e3a8a,#f8fafc,uni','#f8fafc,#b91c1c,#f8fafc,#f8fafc,uni','sl'],
 ['AUT','Autriche','nat','Europe',78,'4-2-3-1','#dc2626,#f8fafc,#f8fafc,#dc2626,uni','#111111,#dc2626,#111111,#111111,uni','de'],
 ['TUR','Turquie','nat','Europe',78,'4-2-3-1','#dc2626,#f8fafc,#dc2626,#dc2626,uni','#f8fafc,#dc2626,#f8fafc,#f8fafc,uni','tr'],
 ['SWE','Suède','nat','Europe',77,'4-4-2','#facc15,#1d4ed8,#1d4ed8,#facc15,uni','#1d4ed8,#facc15,#1d4ed8,#1d4ed8,uni','no'],
 ['NOR','Norvège','nat','Europe',79,'4-3-3','#c8102e,#1e3a8a,#f8fafc,#1e3a8a,uni','#f8fafc,#c8102e,#f8fafc,#f8fafc,uni','no'],
 ['SCO','Écosse','nat','Europe',75,'3-5-2','#1e3a8a,#f8fafc,#f8fafc,#1e3a8a,uni','#f9a8d4,#1e3a8a,#1e3a8a,#f9a8d4,uni','en'],
 ['UKR','Ukraine','nat','Europe',77,'4-3-3','#facc15,#1d4ed8,#facc15,#facc15,uni','#1d4ed8,#facc15,#1d4ed8,#1d4ed8,uni','sl'],
 // ——— Amériques
 ['ARG','Argentine','nat','Amériques',88,'4-3-3','#7dd3fc,#f8fafc,#111111,#f8fafc,rayures','#1e3a8a,#7dd3fc,#1e3a8a,#1e3a8a,uni','la'],
 ['BRA','Brésil','nat','Amériques',87,'4-2-3-1','#facc15,#15803d,#1d4ed8,#f8fafc,uni','#1d4ed8,#facc15,#f8fafc,#1d4ed8,uni','pt'],
 ['URU','Uruguay','nat','Amériques',82,'4-4-2','#7dd3fc,#111111,#111111,#111111,uni','#f8fafc,#7dd3fc,#f8fafc,#f8fafc,uni','la'],
 ['COL','Colombie','nat','Amériques',81,'4-2-3-1','#facc15,#1d4ed8,#1e3a8a,#dc2626,uni','#dc2626,#facc15,#dc2626,#dc2626,uni','la'],
 ['MEX','Mexique','nat','Amériques',78,'4-3-3','#15803d,#f8fafc,#f8fafc,#dc2626,uni','#f8fafc,#15803d,#f8fafc,#f8fafc,uni','mx'],
 ['USA','États-Unis','nat','Amériques',78,'4-3-3','#f8fafc,#1e3a8a,#1e3a8a,#f8fafc,uni','#1e3a8a,#dc2626,#1e3a8a,#1e3a8a,uni','en'],
 ['CAN','Canada','nat','Amériques',76,'4-4-2','#dc2626,#f8fafc,#dc2626,#dc2626,uni','#f8fafc,#dc2626,#f8fafc,#f8fafc,uni','en'],
 ['ECU','Équateur','nat','Amériques',77,'4-4-2','#facc15,#1d4ed8,#1d4ed8,#dc2626,uni','#1d4ed8,#facc15,#1d4ed8,#1d4ed8,uni','la'],
 ['CHI','Chili','nat','Amériques',75,'4-3-3','#dc2626,#1d4ed8,#1d4ed8,#f8fafc,uni','#f8fafc,#dc2626,#f8fafc,#f8fafc,uni','la'],
 // ——— Afrique
 ['MAR','Maroc','nat','Afrique',83,'4-3-3','#c1121f,#15803d,#15803d,#c1121f,uni','#f8fafc,#c1121f,#f8fafc,#f8fafc,uni','ar'],
 ['SEN','Sénégal','nat','Afrique',81,'4-3-3','#f8fafc,#15803d,#f8fafc,#f8fafc,uni','#15803d,#facc15,#15803d,#15803d,uni','waf'],
 ['ALG','Algérie','nat','Afrique',78,'4-3-3','#f8fafc,#15803d,#f8fafc,#f8fafc,uni','#15803d,#f8fafc,#15803d,#15803d,uni','ar'],
 ['CIV','Côte d’Ivoire','nat','Afrique',79,'4-3-3','#f97316,#15803d,#f8fafc,#15803d,uni','#f8fafc,#f97316,#f8fafc,#f8fafc,uni','waf'],
 ['NGA','Nigeria','nat','Afrique',79,'4-2-3-1','#15803d,#f8fafc,#15803d,#15803d,uni','#f8fafc,#15803d,#f8fafc,#f8fafc,uni','eaf'],
 ['CMR','Cameroun','nat','Afrique',77,'4-3-3','#15803d,#facc15,#dc2626,#facc15,uni','#facc15,#15803d,#15803d,#facc15,uni','eaf'],
 ['EGY','Égypte','nat','Afrique',77,'4-2-3-1','#dc2626,#f8fafc,#f8fafc,#111111,uni','#f8fafc,#dc2626,#111111,#f8fafc,uni','ar'],
 ['TUN','Tunisie','nat','Afrique',75,'4-3-3','#dc2626,#f8fafc,#dc2626,#dc2626,uni','#f8fafc,#dc2626,#f8fafc,#f8fafc,uni','ar'],
 ['GHA','Ghana','nat','Afrique',76,'4-2-3-1','#f8fafc,#111111,#f8fafc,#f8fafc,uni','#dc2626,#facc15,#dc2626,#15803d,uni','eaf'],
 ['MLI','Mali','nat','Afrique',76,'4-3-3','#facc15,#15803d,#15803d,#facc15,uni','#15803d,#facc15,#15803d,#15803d,uni','waf'],
 // ——— Asie / Océanie
 ['JPN','Japon','nat','Asie',81,'4-2-3-1','#1e3a8a,#f8fafc,#1e3a8a,#1e3a8a,uni','#f8fafc,#1e3a8a,#f8fafc,#f8fafc,uni','jp'],
 ['KOR','Corée du Sud','nat','Asie',79,'4-2-3-1','#dc2626,#111111,#111111,#dc2626,uni','#111111,#dc2626,#111111,#111111,uni','kr'],
 ['AUS','Australie','nat','Asie',75,'4-4-2','#facc15,#15803d,#15803d,#facc15,uni','#15803d,#facc15,#15803d,#15803d,uni','en'],
 ['KSA','Arabie saoudite','nat','Asie',72,'4-2-3-1','#f8fafc,#15803d,#f8fafc,#f8fafc,uni','#15803d,#f8fafc,#15803d,#15803d,uni','ar'],
 ['IRN','Iran','nat','Asie',75,'4-4-2','#f8fafc,#dc2626,#f8fafc,#f8fafc,uni','#dc2626,#f8fafc,#dc2626,#dc2626,uni','ar'],
 // ——— Clubs : France
 ['PAR','Paris','club','France',86,'4-3-3','#0b1f4f,#dc2626,#0b1f4f,#0b1f4f,bande','#f8fafc,#0b1f4f,#f8fafc,#f8fafc,uni','fr'],
 ['MAR','Marseille','club','France',80,'4-3-3','#f8fafc,#38bdf8,#f8fafc,#f8fafc,uni','#38bdf8,#f8fafc,#38bdf8,#38bdf8,uni','fr'],
 ['LYO','Lyon','club','France',78,'4-2-3-1','#f8fafc,#dc2626,#f8fafc,#f8fafc,uni','#0b1f4f,#dc2626,#0b1f4f,#0b1f4f,uni','fr'],
 ['MCO','Monaco','club','France',79,'4-4-2','#dc2626,#f8fafc,#f8fafc,#dc2626,moitie','#111111,#dc2626,#111111,#111111,uni','fr'],
 ['LIL','Lille','club','France',78,'4-2-3-1','#dc2626,#0b1f4f,#0b1f4f,#dc2626,uni','#f8fafc,#dc2626,#f8fafc,#f8fafc,uni','fr'],
 ['LEN','Lens','club','France',77,'3-5-2','#fde047,#dc2626,#111111,#dc2626,uni','#111111,#fde047,#111111,#111111,uni','fr'],
 // ——— Espagne
 ['MDB','Madrid Blanc','club','Espagne',88,'4-3-3','#f8fafc,#ca8a04,#f8fafc,#f8fafc,uni','#111111,#ca8a04,#111111,#111111,uni','es'],
 ['BCN','Barcelone','club','Espagne',87,'4-3-3','#1e3a8a,#a50044,#1e3a8a,#1e3a8a,rayures','#facc15,#a50044,#facc15,#facc15,uni','es'],
 ['MDR','Madrid Rouge-Blanc','club','Espagne',84,'4-4-2','#dc2626,#1e3a8a,#1e3a8a,#dc2626,rayures','#1e3a8a,#dc2626,#1e3a8a,#1e3a8a,uni','es'],
 ['SEV','Séville','club','Espagne',78,'4-3-3','#f8fafc,#dc2626,#f8fafc,#f8fafc,uni','#dc2626,#f8fafc,#dc2626,#dc2626,uni','es'],
 ['BIL','Bilbao','club','Espagne',79,'4-2-3-1','#dc2626,#111111,#111111,#111111,rayures','#15803d,#f8fafc,#f8fafc,#15803d,uni','es'],
 ['SOC','Saint-Sébastien','club','Espagne',79,'4-3-3','#1d4ed8,#f8fafc,#f8fafc,#1d4ed8,rayures','#f97316,#1d4ed8,#f97316,#f97316,uni','es'],
 // ——— Angleterre
 ['MCB','Manchester Bleu','club','Angleterre',89,'4-3-3','#7dd3fc,#0b1f4f,#f8fafc,#7dd3fc,uni','#0b1f4f,#7dd3fc,#0b1f4f,#0b1f4f,uni','en'],
 ['MRD','Manchester Rouge','club','Angleterre',82,'4-2-3-1','#dc2626,#f8fafc,#f8fafc,#111111,uni','#f8fafc,#dc2626,#111111,#f8fafc,uni','en'],
 ['MRS','Liverpool','club','Angleterre',88,'4-3-3','#c8102e,#f8fafc,#c8102e,#c8102e,uni','#f8fafc,#c8102e,#f8fafc,#f8fafc,uni','en'],
 ['NLD','Londres Nord','club','Angleterre',87,'4-3-3','#dc2626,#f8fafc,#f8fafc,#f8fafc,uni','#facc15,#0b1f4f,#facc15,#facc15,uni','en'],
 ['WLD','Londres Ouest','club','Angleterre',84,'4-2-3-1','#1d4ed8,#f8fafc,#1d4ed8,#f8fafc,uni','#111111,#1d4ed8,#111111,#111111,uni','en'],
 ['NLW','Londres Blanc-Marine','club','Angleterre',82,'4-2-3-1','#f8fafc,#0b1f4f,#0b1f4f,#f8fafc,uni','#0b1f4f,#f8fafc,#0b1f4f,#0b1f4f,uni','en'],
 ['NEW','Newcastle','club','Angleterre',82,'4-3-3','#f8fafc,#111111,#111111,#111111,rayures','#15803d,#f8fafc,#15803d,#15803d,uni','en'],
 ['AVL','Birmingham Bordeaux','club','Angleterre',81,'4-4-2','#7f1d1d,#7dd3fc,#f8fafc,#7f1d1d,uni','#f8fafc,#7f1d1d,#f8fafc,#f8fafc,uni','en'],
 // ——— Italie
 ['MRN','Milan Rouge-Noir','club','Italie',83,'4-2-3-1','#dc2626,#111111,#f8fafc,#111111,rayures','#f8fafc,#dc2626,#f8fafc,#f8fafc,uni','it'],
 ['MBN','Milan Bleu-Noir','club','Italie',86,'3-5-2','#1d4ed8,#111111,#111111,#111111,rayures','#f8fafc,#1d4ed8,#f8fafc,#f8fafc,uni','it'],
 ['TNB','Turin Noir-Blanc','club','Italie',84,'3-5-2','#f8fafc,#111111,#111111,#111111,rayures','#facc15,#1e3a8a,#facc15,#facc15,uni','it'],
 ['NAP','Naples','club','Italie',84,'4-3-3','#38bdf8,#f8fafc,#f8fafc,#38bdf8,uni','#f8fafc,#38bdf8,#f8fafc,#f8fafc,uni','it'],
 ['ROM','Rome Jaune-Rouge','club','Italie',81,'3-5-2','#8b1a1a,#facc15,#f8fafc,#111111,uni','#f8fafc,#8b1a1a,#f8fafc,#f8fafc,uni','it'],
 ['LAZ','Rome Ciel','club','Italie',80,'4-3-3','#7dd3fc,#f8fafc,#f8fafc,#7dd3fc,uni','#111111,#7dd3fc,#111111,#111111,uni','it'],
 ['BGM','Bergame','club','Italie',82,'3-5-2','#1d4ed8,#111111,#111111,#111111,rayures','#f8fafc,#1d4ed8,#f8fafc,#f8fafc,uni','it'],
 // ——— Allemagne
 ['MUN','Munich Rouge','club','Allemagne',87,'4-2-3-1','#dc2626,#f8fafc,#dc2626,#dc2626,uni','#f8fafc,#dc2626,#f8fafc,#f8fafc,uni','de'],
 ['DOR','Dortmund Jaune-Noir','club','Allemagne',83,'4-2-3-1','#facc15,#111111,#111111,#facc15,uni','#111111,#facc15,#111111,#111111,uni','de'],
 ['LEV','Leverkusen','club','Allemagne',84,'3-5-2','#dc2626,#111111,#111111,#dc2626,uni','#111111,#dc2626,#111111,#111111,uni','de'],
 ['LEI','Leipzig','club','Allemagne',81,'4-4-2','#f8fafc,#dc2626,#f8fafc,#f8fafc,uni','#0b1f4f,#dc2626,#0b1f4f,#0b1f4f,uni','de'],
 ['STU','Stuttgart','club','Allemagne',79,'4-2-3-1','#f8fafc,#dc2626,#f8fafc,#f8fafc,bande','#dc2626,#f8fafc,#dc2626,#dc2626,uni','de'],
 // ——— Portugal / Pays-Bas
 ['LBR','Lisbonne Rouge','club','Portugal',81,'4-4-2','#dc2626,#f8fafc,#f8fafc,#dc2626,uni','#111111,#dc2626,#111111,#111111,uni','pt'],
 ['LBV','Lisbonne Vert','club','Portugal',81,'4-3-3','#15803d,#f8fafc,#111111,#15803d,cerceaux','#f8fafc,#15803d,#f8fafc,#f8fafc,uni','pt'],
 ['PRT','Porto Bleu','club','Portugal',80,'4-4-2','#1d4ed8,#f8fafc,#f8fafc,#1d4ed8,moitie','#f97316,#1d4ed8,#f97316,#f97316,uni','pt'],
 ['AMS','Amsterdam','club','Pays-Bas',79,'4-3-3','#f8fafc,#dc2626,#f8fafc,#f8fafc,bande','#0b1f4f,#dc2626,#0b1f4f,#0b1f4f,uni','nl'],
 ['EIN','Eindhoven','club','Pays-Bas',80,'4-3-3','#dc2626,#f8fafc,#111111,#dc2626,rayures','#111111,#dc2626,#111111,#111111,uni','nl'],
 ['RTD','Rotterdam','club','Pays-Bas',78,'4-2-3-1','#f8fafc,#dc2626,#111111,#111111,moitie','#111111,#f8fafc,#111111,#111111,uni','nl'],
 // ——— Reste du monde
 ['IST','Istanbul Jaune-Rouge','club','Monde',79,'4-2-3-1','#dc2626,#facc15,#f8fafc,#dc2626,moitie','#f8fafc,#dc2626,#f8fafc,#f8fafc,uni','tr'],
 ['GLA','Glasgow Vert','club','Monde',76,'4-3-3','#15803d,#f8fafc,#f8fafc,#f8fafc,cerceaux','#facc15,#15803d,#15803d,#facc15,uni','en'],
 ['BAB','Buenos Aires Bleu-Or','club','Monde',78,'4-4-2','#1e3a8a,#facc15,#1e3a8a,#1e3a8a,bande','#f8fafc,#1e3a8a,#f8fafc,#f8fafc,uni','la'],
 ['BAR','Buenos Aires Blanc-Rouge','club','Monde',78,'4-3-3','#f8fafc,#dc2626,#111111,#f8fafc,bande','#dc2626,#f8fafc,#dc2626,#dc2626,uni','la'],
 ['RIO','Rio Rouge-Noir','club','Monde',80,'4-2-3-1','#dc2626,#111111,#f8fafc,#dc2626,cerceaux','#f8fafc,#dc2626,#f8fafc,#f8fafc,uni','pt'],
 ['SAO','São Paulo Vert','club','Monde',79,'4-3-3','#15803d,#f8fafc,#f8fafc,#15803d,uni','#f8fafc,#15803d,#f8fafc,#f8fafc,uni','pt'],
 ['RYD','Riyad Bleu','club','Monde',80,'4-2-3-1','#1d4ed8,#f8fafc,#f8fafc,#1d4ed8,uni','#f8fafc,#1d4ed8,#f8fafc,#f8fafc,uni','ar'],
 ['CAI','Le Caire Rouge','club','Monde',77,'4-2-3-1','#dc2626,#f8fafc,#f8fafc,#dc2626,uni','#f8fafc,#dc2626,#f8fafc,#f8fafc,uni','ar'],
 ['CAS','Casablanca Rouge','club','Monde',75,'4-3-3','#dc2626,#f8fafc,#f8fafc,#dc2626,uni','#f8fafc,#dc2626,#f8fafc,#f8fafc,uni','ar'],
 ['MIA','Miami Rose','club','Monde',77,'4-3-3','#f9a8d4,#111111,#f9a8d4,#f9a8d4,uni','#111111,#f9a8d4,#111111,#111111,uni','la'],
 // ——— Ligue Ultra (clubs 100 % inventés)
 ['AZO','Azur Olympique','ultra','Ligue Ultra',83,'4-3-3','#2563eb,#ffffff,#f1f5f9,#2563eb,uni','#f8fafc,#2563eb,#2563eb,#f8fafc,uni','fr'],
 ['RET','Rouge Étoile','ultra','Ligue Ultra',84,'4-4-2','#dc2626,#fde68a,#1f2937,#dc2626,uni','#fde68a,#dc2626,#dc2626,#fde68a,uni','sl'],
 ['NFE','Nord Ferrovia','ultra','Ligue Ultra',84,'4-2-3-1','#facc15,#111111,#111111,#111111,rayures','#111111,#facc15,#111111,#111111,uni','it'],
 ['BRO','Blanc Royal','ultra','Ligue Ultra',85,'4-3-3','#f1f5f9,#7c3aed,#f1f5f9,#f1f5f9,uni','#7c3aed,#f1f5f9,#7c3aed,#7c3aed,uni','es'],
 ['AMB','Ambre Calcio','ultra','Ligue Ultra',84,'3-5-2','#f97316,#1e293b,#1e293b,#f97316,uni','#1e293b,#f97316,#1e293b,#1e293b,uni','it'],
 ['VSL','Vert Sporting','ultra','Ligue Ultra',83,'4-4-2','#15803d,#ffffff,#ffffff,#15803d,cerceaux','#f8fafc,#15803d,#f8fafc,#f8fafc,uni','pt']
];
DB.forEach((t,i)=>{if(t[0]==='MAR'&&t[2]==='club')t[0]='OMA'}); // codes uniques
// ——— AFRIQUE : les 54 sélections de la CAF (par zone) et 14 championnats de clubs
// Clubs « sans licence » (ville + couleurs), joueurs inventés avec des noms propres à chaque région.
// Tout reste modifiable avec le mode Édition.
{
  const L_=c=>{const n=parseInt(c.slice(1),16);return ((n>>16)*.299+((n>>8)&255)*.587+(n&255)*.114)/255};
  const away=h=>{const [s,tr]=h.split(',');if(L_(s)>.62){const d=L_(tr)<.5?tr:'#111827';return `${d},${s},${d},${d},uni`}return `#f8fafc,${s},#f8fafc,#f8fafc,uni`};
  // retire les anciennes fiches africaines (remplacées par les fiches complètes ci-dessous)
  for(let i=DB.length-1;i>=0;i--){const t=DB[i];if((t[2]==='nat'&&t[3]==='Afrique')||(t[2]==='club'&&(t[0]==='CAI'||t[0]==='CAS')))DB.splice(i,1)}
  // code|nom|zone|note|formation|domicile|extérieur (vide = auto)|noms|surnom
  const NAT=`
MAR|Maroc|Afrique du Nord|84|4-3-3|#c1121f,#15803d,#15803d,#c1121f,uni|#f8fafc,#c1121f,#f8fafc,#f8fafc,uni|mag|Lions de l’Atlas
ALG|Algérie|Afrique du Nord|78|4-3-3|#f8fafc,#15803d,#f8fafc,#f8fafc,uni|#15803d,#f8fafc,#15803d,#15803d,uni|mag|Fennecs
EGY|Égypte|Afrique du Nord|79|4-2-3-1|#dc2626,#f8fafc,#f8fafc,#111111,uni|#f8fafc,#dc2626,#111111,#f8fafc,uni|egy|Pharaons
TUN|Tunisie|Afrique du Nord|75|4-3-3|#dc2626,#f8fafc,#dc2626,#dc2626,uni|#f8fafc,#dc2626,#f8fafc,#f8fafc,uni|mag|Aigles de Carthage
LBY|Libye|Afrique du Nord|67|4-4-2|#dc2626,#111111,#111111,#dc2626,uni||egy|Chevaliers de la Méditerranée
SEN|Sénégal|Afrique de l’Ouest|82|4-3-3|#f8fafc,#15803d,#f8fafc,#f8fafc,uni|#15803d,#facc15,#15803d,#15803d,uni|wol|Lions de la Teranga
CIV|Côte d’Ivoire|Afrique de l’Ouest|79|4-3-3|#f97316,#15803d,#f8fafc,#15803d,uni|#f8fafc,#f97316,#f8fafc,#f8fafc,uni|akan|Éléphants
NGA|Nigeria|Afrique de l’Ouest|79|4-2-3-1|#15803d,#f8fafc,#15803d,#15803d,uni|#f8fafc,#15803d,#f8fafc,#f8fafc,uni|yor|Super Eagles
GHA|Ghana|Afrique de l’Ouest|75|4-2-3-1|#f8fafc,#111111,#f8fafc,#f8fafc,uni|#dc2626,#facc15,#dc2626,#15803d,uni|akan|Black Stars
MLI|Mali|Afrique de l’Ouest|76|4-3-3|#facc15,#15803d,#15803d,#facc15,uni|#15803d,#facc15,#15803d,#15803d,uni|man|Aigles
BFA|Burkina Faso|Afrique de l’Ouest|74|4-3-3|#15803d,#dc2626,#15803d,#15803d,uni|#f8fafc,#15803d,#f8fafc,#dc2626,uni|man|Étalons
CPV|Cap-Vert|Afrique de l’Ouest|74|4-2-3-1|#1d4ed8,#dc2626,#1d4ed8,#1d4ed8,uni|#f8fafc,#1d4ed8,#f8fafc,#f8fafc,uni|lus|Requins bleus
GUI|Guinée|Afrique de l’Ouest|72|4-3-3|#dc2626,#facc15,#facc15,#15803d,uni|#f8fafc,#dc2626,#f8fafc,#f8fafc,uni|man|Syli national
BEN|Bénin|Afrique de l’Ouest|71|4-2-3-1|#facc15,#15803d,#facc15,#dc2626,uni||yor|Guépards
TOG|Togo|Afrique de l’Ouest|67|4-4-2|#facc15,#15803d,#15803d,#dc2626,uni||akan|Éperviers
MTN|Mauritanie|Afrique de l’Ouest|68|4-4-2|#15803d,#facc15,#15803d,#15803d,uni||wol|Mourabitounes
GAM|Gambie|Afrique de l’Ouest|67|4-4-2|#dc2626,#1d4ed8,#1d4ed8,#15803d,uni||wol|Scorpions
SLE|Sierra Leone|Afrique de l’Ouest|66|4-4-2|#15803d,#1d4ed8,#15803d,#15803d,uni||man|Leone Stars
NIG|Niger|Afrique de l’Ouest|66|4-4-2|#f97316,#15803d,#f8fafc,#15803d,uni||man|Ménas
GNB|Guinée-Bissau|Afrique de l’Ouest|66|4-4-2|#dc2626,#facc15,#15803d,#dc2626,uni||lus|Djurtus
LIB|Liberia|Afrique de l’Ouest|65|4-4-2|#1d4ed8,#dc2626,#f8fafc,#dc2626,uni||akan|Lone Star
CMR|Cameroun|Afrique centrale|76|4-3-3|#15803d,#facc15,#dc2626,#facc15,uni|#facc15,#15803d,#15803d,#facc15,uni|cam|Lions indomptables
COD|RD Congo|Afrique centrale|77|4-3-3|#38bdf8,#dc2626,#38bdf8,#38bdf8,bande|#f8fafc,#38bdf8,#f8fafc,#f8fafc,uni|cd|Léopards
GAB|Gabon|Afrique centrale|72|4-3-3|#facc15,#15803d,#1d4ed8,#facc15,uni||cam|Panthères
EQG|Guinée équatoriale|Afrique centrale|70|4-4-2|#dc2626,#1d4ed8,#1d4ed8,#dc2626,uni||cam|Nzalang Nacional
CGO|Congo|Afrique centrale|66|4-4-2|#dc2626,#facc15,#15803d,#dc2626,uni||cd|Diables rouges
CTA|Centrafrique|Afrique centrale|63|4-4-2|#1d4ed8,#facc15,#f8fafc,#1d4ed8,uni||cam|Fauves
TCH|Tchad|Afrique centrale|61|4-4-2|#1d4ed8,#facc15,#1d4ed8,#facc15,uni||cam|Sao
STP|São Tomé-et-Príncipe|Afrique centrale|58|4-4-2|#15803d,#facc15,#15803d,#dc2626,uni||lus|Falcons
KEN|Kenya|Afrique de l’Est|70|4-4-2|#dc2626,#15803d,#dc2626,#dc2626,uni||swa|Harambee Stars
TAN|Tanzanie|Afrique de l’Est|69|4-2-3-1|#1d4ed8,#facc15,#1d4ed8,#15803d,uni||swa|Taifa Stars
UGA|Ouganda|Afrique de l’Est|72|4-4-2|#facc15,#111111,#dc2626,#facc15,uni||swa|Grues
RWA|Rwanda|Afrique de l’Est|67|4-4-2|#facc15,#1d4ed8,#1d4ed8,#15803d,uni||cd|Amavubi
BDI|Burundi|Afrique de l’Est|65|4-4-2|#dc2626,#15803d,#f8fafc,#dc2626,uni||cd|Hirondelles
SDN|Soudan|Afrique de l’Est|67|4-4-2|#dc2626,#f8fafc,#111111,#dc2626,uni||egy|Crocodiles du Nil
ETH|Éthiopie|Afrique de l’Est|64|4-4-2|#15803d,#facc15,#facc15,#dc2626,uni||eth|Antilopes Walia
SSD|Soudan du Sud|Afrique de l’Est|61|4-4-2|#1d4ed8,#facc15,#111111,#1d4ed8,uni||eth|Bright Stars
DJI|Djibouti|Afrique de l’Est|57|4-4-2|#38bdf8,#15803d,#f8fafc,#38bdf8,uni||eth|Riverains
SOM|Somalie|Afrique de l’Est|56|4-4-2|#38bdf8,#f8fafc,#38bdf8,#38bdf8,uni||eth|Ocean Stars
ERI|Érythrée|Afrique de l’Est|56|4-4-2|#1d4ed8,#dc2626,#15803d,#1d4ed8,uni||eth|Red Sea Boys
RSA|Afrique du Sud|Afrique australe|75|4-2-3-1|#facc15,#15803d,#15803d,#facc15,uni|#15803d,#facc15,#f8fafc,#15803d,uni|saf|Bafana Bafana
ANG|Angola|Afrique australe|72|4-2-3-1|#dc2626,#111111,#111111,#dc2626,uni||lus|Palancas Negras
ZAM|Zambie|Afrique australe|71|4-4-2|#15803d,#f97316,#15803d,#15803d,uni||saf|Chipolopolo
MOZ|Mozambique|Afrique australe|69|4-4-2|#dc2626,#facc15,#111111,#dc2626,uni||lus|Mambas
MAD|Madagascar|Afrique australe|68|4-4-2|#dc2626,#15803d,#f8fafc,#15803d,uni||mad|Barea
ZIM|Zimbabwe|Afrique australe|67|4-4-2|#facc15,#15803d,#15803d,#facc15,uni||saf|Warriors
NAM|Namibie|Afrique australe|67|4-4-2|#dc2626,#1d4ed8,#1d4ed8,#dc2626,uni||saf|Brave Warriors
COM|Comores|Afrique australe|68|4-4-2|#15803d,#f8fafc,#15803d,#15803d,uni||mad|Cœlacanthes
MWI|Malawi|Afrique australe|66|4-4-2|#dc2626,#111111,#dc2626,#dc2626,uni||saf|Flames
BOT|Botswana|Afrique australe|64|4-4-2|#38bdf8,#111111,#38bdf8,#38bdf8,uni||saf|Zèbres
LES|Lesotho|Afrique australe|62|4-4-2|#1d4ed8,#15803d,#f8fafc,#1d4ed8,uni||saf|Crocodiles
SWZ|Eswatini|Afrique australe|62|4-4-2|#1d4ed8,#facc15,#1d4ed8,#dc2626,uni||saf|Sihlangu
MRI|Maurice|Afrique australe|59|4-4-2|#dc2626,#facc15,#dc2626,#dc2626,uni||mad|Club M
SEY|Seychelles|Afrique australe|55|4-4-2|#dc2626,#1d4ed8,#f8fafc,#15803d,uni||mad|Pirates`;
  const rows=NAT.trim().split('\n').map(l=>{const [c,n,z,o,f,h,a,p,k]=l.split('|');return [c,n,'nat',z,+o,f,h,a||away(h),p,k]});
  const at=DB.findIndex(t=>t[2]==='nat'&&t[3]==='Asie');DB.splice(at<0?DB.length:at,0,...rows);
  // championnat|code|nom|note|formation|domicile|noms (vide = celui du championnat)
  const CLUBS={
'Maroc|mag':`WAC|Casablanca Rouge|76|4-3-3|#dc2626,#f8fafc,#f8fafc,#dc2626,uni
RCA|Casablanca Vert|76|4-3-3|#15803d,#f8fafc,#f8fafc,#15803d,uni
FAR|Rabat Militaire|76|4-2-3-1|#111111,#dc2626,#111111,#dc2626,uni
RSB|Berkane Orange|77|4-3-3|#f97316,#111111,#111111,#f97316,uni
MAS|Fès Jaune|72|4-4-2|#facc15,#111111,#111111,#facc15,uni
IRT|Tanger Bleu-Blanc|71|4-2-3-1|#1d4ed8,#f8fafc,#1d4ed8,#1d4ed8,rayures
FUS|Rabat Fath|72|4-3-3|#f8fafc,#1e3a8a,#1e3a8a,#f8fafc,uni
HUS|Agadir Rouge-Vert|70|4-4-2|#dc2626,#15803d,#15803d,#dc2626,moitie`,
'Égypte|egy':`AHL|Le Caire Rouge|80|4-2-3-1|#dc2626,#f8fafc,#f8fafc,#dc2626,uni
ZMK|Le Caire Blanc|77|4-3-3|#f8fafc,#dc2626,#f8fafc,#f8fafc,bande
PYR|Pyramides|79|4-3-3|#1e3a8a,#38bdf8,#1e3a8a,#1e3a8a,uni
MSR|Port-Saïd Vert|72|4-2-3-1|#15803d,#f8fafc,#f8fafc,#15803d,uni
CER|Céramique|72|4-3-3|#f97316,#111111,#111111,#f97316,uni
ISM|Ismaïlia Jaune|70|4-4-2|#facc15,#1d4ed8,#1d4ed8,#facc15,uni
ITH|Alexandrie Vert|70|4-4-2|#15803d,#f8fafc,#f8fafc,#15803d,rayures
SMH|Alexandrie Bleu|69|4-4-2|#1d4ed8,#f8fafc,#1d4ed8,#1d4ed8,uni`,
'Algérie|mag':`MCA|Alger Rouge-Vert|75|4-3-3|#dc2626,#15803d,#f8fafc,#dc2626,rayures
USM|Alger Rouge-Noir|74|4-2-3-1|#dc2626,#111111,#111111,#dc2626,rayures
CRB|Belouizdad|74|4-3-3|#dc2626,#f8fafc,#f8fafc,#dc2626,uni
JSK|Kabylie Jaune-Vert|72|4-4-2|#facc15,#15803d,#15803d,#facc15,moitie
ESE|Sétif Noir-Blanc|72|4-3-3|#111111,#f8fafc,#111111,#111111,rayures
CSC|Constantine Vert-Noir|71|4-2-3-1|#15803d,#111111,#111111,#15803d,rayures
MCR|Oran Rouge-Blanc|70|4-4-2|#dc2626,#f8fafc,#f8fafc,#dc2626,cerceaux
PAC|Paradou|70|4-3-3|#facc15,#1d4ed8,#1d4ed8,#facc15,uni`,
'Tunisie|mag':`EST|Tunis Rouge-Jaune|78|4-3-3|#dc2626,#facc15,#111111,#dc2626,rayures
CAT|Tunis Rouge-Blanc|72|4-2-3-1|#dc2626,#f8fafc,#f8fafc,#dc2626,cerceaux
ETS|Sousse Rouge-Blanc|73|4-3-3|#dc2626,#f8fafc,#f8fafc,#dc2626,uni
CSS|Sfax Noir-Blanc|72|4-4-2|#111111,#f8fafc,#111111,#111111,rayures
USO|Monastir Bleu|70|4-2-3-1|#1d4ed8,#f8fafc,#1d4ed8,#1d4ed8,uni
STT|Tunis Stade|69|4-4-2|#dc2626,#15803d,#15803d,#dc2626,uni
BGU|Ben Guerdane|68|4-4-2|#dc2626,#1d4ed8,#1d4ed8,#dc2626,uni
CAB|Bizerte Jaune-Noir|68|4-4-2|#facc15,#111111,#111111,#facc15,rayures`,
'Afrique du Sud|saf':`SUN|Pretoria Jaune|79|4-3-3|#facc15,#1d4ed8,#1d4ed8,#facc15,uni
ORL|Soweto Noir-Blanc|76|4-2-3-1|#111111,#f8fafc,#111111,#111111,uni
KCH|Soweto Or|73|4-2-3-1|#facc15,#111111,#111111,#facc15,uni
STB|Stellenbosch|72|4-3-3|#7f1d1d,#f8fafc,#7f1d1d,#7f1d1d,uni
SSU|Tshwane Bleu|71|4-4-2|#1d4ed8,#f8fafc,#f8fafc,#1d4ed8,uni
AMZ|Durban Vert|70|4-4-2|#15803d,#f8fafc,#f8fafc,#15803d,uni
CTC|Le Cap Ciel|69|4-3-3|#38bdf8,#f8fafc,#f8fafc,#38bdf8,uni
SEK|Polokwane|68|4-4-2|#f97316,#111111,#111111,#f97316,uni`,
'Nigeria|yor':`ENY|Aba Bleu|71|4-3-3|#1d4ed8,#f8fafc,#1d4ed8,#1d4ed8,uni
RVU|Port Harcourt|71|4-2-3-1|#38bdf8,#f8fafc,#38bdf8,#38bdf8,uni
RNG|Enugu Rouge|70|4-4-2|#dc2626,#f8fafc,#f8fafc,#dc2626,uni
REM|Sagamu Étoiles|70|4-3-3|#1e3a8a,#f97316,#1e3a8a,#1e3a8a,uni
PLU|Jos Plateau|68|4-4-2|#facc15,#111111,#111111,#facc15,uni
KAN|Kano Piliers|68|4-4-2|#facc15,#15803d,#15803d,#facc15,uni
SHS|Ibadan|67|4-4-2|#dc2626,#facc15,#dc2626,#dc2626,uni
LAG|Lagos Vert|67|4-4-2|#15803d,#f8fafc,#15803d,#15803d,uni`,
'Ghana|akan':`KOT|Kumasi Rouge|72|4-3-3|#dc2626,#f8fafc,#f8fafc,#dc2626,uni
HOA|Accra Arc-en-ciel|71|4-2-3-1|#facc15,#dc2626,#1d4ed8,#dc2626,rayures
MED|Tarkwa|69|4-4-2|#facc15,#15803d,#15803d,#facc15,uni
DRM|Accra Rêves|69|4-3-3|#7c3aed,#f8fafc,#7c3aed,#7c3aed,uni
ADU|Dormaa|68|4-4-2|#dc2626,#facc15,#dc2626,#dc2626,uni
BCH|Bechem|67|4-4-2|#f97316,#111111,#111111,#f97316,uni
ACL|Accra Lions|67|4-4-2|#facc15,#111111,#111111,#facc15,cerceaux
NSO|Nsoatre|66|4-4-2|#15803d,#f8fafc,#15803d,#15803d,uni`,
'Côte d’Ivoire|akan':`ASE|Abidjan Jaune-Noir|72|4-3-3|#facc15,#111111,#111111,#facc15,rayures
AFS|Abidjan Vert-Rouge|69|4-4-2|#15803d,#dc2626,#dc2626,#15803d,uni
RAB|Abidjan Racing|69|4-2-3-1|#1d4ed8,#f8fafc,#f8fafc,#1d4ed8,uni
SPD|San-Pédro|69|4-3-3|#f97316,#f8fafc,#f97316,#f97316,uni
STL|Adjamé|68|4-4-2|#dc2626,#f8fafc,#f8fafc,#dc2626,uni
SEW|San-Pédro Séwé|68|4-4-2|#15803d,#f8fafc,#f8fafc,#15803d,uni
GAG|Gagnoa|66|4-4-2|#facc15,#15803d,#15803d,#facc15,uni
BKE|Bouaké|66|4-4-2|#dc2626,#111111,#111111,#dc2626,uni`,
'Sénégal|wol':`GEF|Génération Dakar|71|4-3-3|#f97316,#1e3a8a,#1e3a8a,#f97316,uni
JAR|Dakar Vert-Blanc|70|4-4-2|#15803d,#f8fafc,#15803d,#15803d,rayures
TFC|Rufisque|69|4-2-3-1|#dc2626,#111111,#111111,#dc2626,uni
CSZ|Ziguinchor|68|4-4-2|#15803d,#facc15,#facc15,#15803d,uni
DOU|Dakar Douanes|68|4-4-2|#1e3a8a,#facc15,#1e3a8a,#1e3a8a,uni
PIK|Pikine|66|4-4-2|#f8fafc,#dc2626,#dc2626,#f8fafc,uni
GUE|Guédiawaye|66|4-4-2|#38bdf8,#f8fafc,#38bdf8,#38bdf8,uni
THI|Thiès|66|4-4-2|#facc15,#dc2626,#dc2626,#facc15,uni`,
'RD Congo|cd':`TPM|Lubumbashi Noir-Blanc|75|4-3-3|#111111,#f8fafc,#111111,#111111,rayures
VCL|Kinshasa Vert-Noir|72|4-2-3-1|#15803d,#111111,#111111,#15803d,uni
DCM|Kinshasa Vert-Blanc|71|4-3-3|#15803d,#f8fafc,#f8fafc,#15803d,cerceaux
LUP|Lubumbashi Jaune-Bleu|70|4-4-2|#facc15,#1d4ed8,#1d4ed8,#facc15,uni
MNU|Kindu|70|4-4-2|#dc2626,#facc15,#dc2626,#dc2626,uni
SAB|Mbuji-Mayi|67|4-4-2|#15803d,#facc15,#15803d,#15803d,uni
KBL|Kinshasa Bleu|67|4-4-2|#1d4ed8,#f8fafc,#1d4ed8,#1d4ed8,uni
MTD|Matadi|66|4-4-2|#f97316,#111111,#111111,#f97316,uni`,
'Cameroun|cam':`CTS|Garoua|71|4-3-3|#15803d,#f8fafc,#f8fafc,#15803d,uni
CDL|Dja-et-Lobo|70|4-2-3-1|#f8fafc,#1d4ed8,#1d4ed8,#f8fafc,uni
YVR|Yaoundé Vert-Rouge|68|4-4-2|#15803d,#dc2626,#15803d,#dc2626,moitie
TON|Yaoundé Tonnerre|67|4-4-2|#dc2626,#f8fafc,#f8fafc,#dc2626,uni
RCB|Bafoussam|67|4-4-2|#facc15,#111111,#111111,#facc15,uni
UDD|Douala Vert|67|4-4-2|#15803d,#f8fafc,#15803d,#15803d,rayures
FOV|Baham|66|4-4-2|#1d4ed8,#facc15,#1d4ed8,#1d4ed8,uni
DDY|Douala Orange|66|4-4-2|#f97316,#111111,#111111,#f97316,uni`,
'Afrique de l’Est|swa':`YAN|Dar es Salaam Jaune-Vert|75|4-3-3|#facc15,#15803d,#15803d,#facc15,uni
SIM|Dar es Salaam Rouge|74|4-2-3-1|#dc2626,#f8fafc,#f8fafc,#dc2626,uni
HIL|Omdurman Bleu|74|4-3-3|#1d4ed8,#f8fafc,#f8fafc,#1d4ed8,uni|egy
AZM|Chamazi Bleu|72|4-2-3-1|#38bdf8,#1e3a8a,#1e3a8a,#38bdf8,uni
APR|Kigali Noir-Blanc|69|4-4-2|#111111,#f8fafc,#111111,#111111,rayures|cd
GOR|Nairobi Vert|69|4-4-2|#15803d,#f8fafc,#f8fafc,#15803d,uni
KCC|Kampala|68|4-4-2|#facc15,#1d4ed8,#1d4ed8,#facc15,uni
SGE|Addis-Abeba|67|4-4-2|#facc15,#dc2626,#dc2626,#facc15,uni|eth`,
'Sahel|man':`STM|Bamako Stade|72|4-3-3|#f8fafc,#15803d,#15803d,#f8fafc,uni
HOR|Conakry Rouge-Blanc|71|4-2-3-1|#dc2626,#f8fafc,#f8fafc,#dc2626,rayures
DJO|Bamako Rouge|70|4-4-2|#dc2626,#f8fafc,#f8fafc,#dc2626,uni
RBM|Bamako Real|69|4-4-2|#1d4ed8,#f8fafc,#1d4ed8,#1d4ed8,uni
NOU|Nouadhibou|68|4-4-2|#f97316,#111111,#111111,#f97316,uni|wol
HAF|Conakry Vert|68|4-4-2|#15803d,#facc15,#15803d,#15803d,uni
RAH|Ouagadougou|68|4-4-2|#1d4ed8,#facc15,#1d4ed8,#facc15,uni
NIA|Niamey|65|4-4-2|#f97316,#15803d,#f97316,#f97316,uni`,
'Afrique australe|saf':`PET|Luanda Jaune-Bleu|74|4-3-3|#facc15,#1d4ed8,#1d4ed8,#facc15,uni|lus
PDA|Luanda Rouge-Noir|71|4-2-3-1|#dc2626,#111111,#111111,#dc2626,rayures|lus
PDY|Kitwe Orange|70|4-4-2|#f97316,#111111,#111111,#f97316,uni
DYZ|Harare Bleu|69|4-4-2|#1d4ed8,#f8fafc,#1d4ed8,#1d4ed8,uni
SAG|Dundo|68|4-4-2|#f8fafc,#1d4ed8,#1d4ed8,#f8fafc,uni|lus
ZAN|Lusaka Rouge|68|4-4-2|#dc2626,#f8fafc,#dc2626,#dc2626,uni
CAP|Harare Vert|67|4-4-2|#15803d,#f8fafc,#f8fafc,#15803d,uni
FEM|Maputo Ferroviaire|67|4-4-2|#dc2626,#facc15,#dc2626,#dc2626,uni|lus`};
  for(const k in CLUBS){const [lg,pool]=k.split('|');
    for(const l of CLUBS[k].split('\n')){const [c,n,o,f,h,p]=l.split('|');DB.push([c,n,'afr',lg,+o,f,h,away(h),p||pool])}}
}

if(!(set.a<DB.length))set.a=0;if(!(set.b<DB.length))set.b=1;
// —— édition (sauvegardée dans ce navigateur)
let EDITS={};try{EDITS=JSON.parse(localStorage.getItem('uf26.edits')||'{}')}catch(e){EDITS={}}
function saveEdits(){try{localStorage.setItem('uf26.edits',JSON.stringify(EDITS))}catch(e){}}
function seeded(str){let h=2166136261;for(const c of str)h=Math.imul(h^c.charCodeAt(0),16777619);return ()=>{h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);h^=h>>>16;return (h>>>0)/4294967296}}
const parseKit=s=>{const [shirt,trim,shorts,socks,style]=s.split(',');return {shirt,trim,shorts,socks,style}};
const BENCH_POS=[['GB',0],['DC',1],['DD',1],['MC',2],['MOC',3],['AG',3],['BU',3]];
function roster(i){ // 18 joueurs : 11 titulaires + 7 remplaçants
  const t=DB[i],ed=EDITS[t[0]]||{},r=seeded(t[0]),pool=POOLS[t[8]],sw=SKINW[POOLSKIN[t[8]]],form=t[5],F=FORMS[form],nums=NUMS[form];
  const used=new Set(),pick=()=>{let n;do{n=pool[Math.floor(r()*pool.length)]}while(used.has(n)&&used.size<pool.length);used.add(n);return n};
  const skin=()=>{let s=sw.reduce((a,b)=>a+b),x=r()*s;for(let k=0;k<6;k++){x-=sw[k];if(x<0)return SKINS[k]}return SKINS[0]};
  const base=t[4]/100,star=1+Math.floor(r()*10);
  return Array.from({length:18},(_,k)=>{
    const slot=k<11?F[k]:BENCH_POS[k-11],g=slot[1],v=()=>(r()-.5)*.08;
    const bump=(k===star?.05:0)+(k>=11?-.03:0);
    const at={sp:clamp(base+v()+[-.04,0,.01,.03][g]+bump,.5,.99),pa:clamp(base+v()+[-.05,-.02,.03,0][g]+bump,.5,.99),
      sh:clamp(base+v()+[-.2,-.08,0,.05][g]+bump,.4,.99),df:clamp(base+v()+[.05,.05,0,-.12][g]+bump,.4,.99)};
    const e=(ed.players||[])[k]||{};
    const nm=e.name||pick(),sk=skin(),hc=HAIR[Math.floor(r()*5)],bd=r()<.1,lk={};for(const f of ['hs','beard','boot','h','w'])if(e[f]!=null)lk[f]=e[f];
    return {name:nm,num:e.num||(k<11?nums[k]:12+k-11+(k-11>=0&&nums.includes(12+k-11)?7:0)),pos:slot[0],grp:g,at,skin:e.skin||sk,hair:e.hair||hc,bald:e.hs!=null?e.hs===0:bd,look:lk};
  });
}
function teamDef(i,away){
  const t=DB[i],ed=EDITS[t[0]]||{},kit=parseKit(away?t[7]:t[6]),base=t[4]/100;
  return {idx:i,id:ed.id||t[0],name:ed.name||t[1],nick:t[9]||'',cat:t[2],grp:t[3],ovr:t[4],form:t[5],sp:base,pa:base,sh:base,df:base,...kit,away:!!away};
}
const lum=c=>{const n=parseInt(c.slice(1),16);return ((n>>16)*.299+((n>>8)&255)*.587+(n&255)*.114)/255};
const cdist=(a,b)=>{const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);return hyp((x>>16)-(y>>16),((x>>8)&255)-((y>>8)&255),(x&255)-(y&255))/441};
function pickKits(a,b){ // choisit les tenues pour éviter les confusions
  const A=teamDef(a,false);let B=teamDef(b,false);
  if(cdist(A.shirt,B.shirt)<.32||cdist(A.shorts,B.shorts)+cdist(A.shirt,B.shirt)<.45)B=teamDef(b,true);
  if(cdist(A.shirt,B.shirt)<.25)B={...B,shirt:'#f8fafc',trim:'#111111',style:'uni'};
  const gks=['#111827','#f97316','#a855f7','#facc15','#0ea5e9','#e11d48','#84cc16','#64748b'];
  const best=ex=>gks.map(c=>[c,Math.min(...ex.map(e=>cdist(c,e)))]).sort((p,q)=>q[1]-p[1])[0][0];
  A.gk=best([A.shirt,B.shirt]);B.gk=best([A.shirt,B.shirt,A.gk]);
  return [A,B];
}

set.a=Math.min(set.a,DB.length-1);set.b=Math.min(set.b,DB.length-1);if(set.a===0&&set.b===1){set.a=DB.findIndex(t=>t[0]==='FRA');set.b=DB.findIndex(t=>t[0]==='BRA')}
let G=null,mute=false,camMode=0;
const CAMS=['TV','Large','Arrière'];

/* =========================================================
   2. SCÈNE 3D : stade, terrain, buts, ballon
   ========================================================= */
const app=$('app');
__S('création du rendu 3D (WebGL)');
const GPUNAME=(()=>{try{const c=document.createElement('canvas'),g=c.getContext('webgl');const d=g&&g.getExtension('WEBGL_debug_renderer_info');const r=d?g.getParameter(d.UNMASKED_RENDERER_WEBGL):'';const l=g&&g.getExtension('WEBGL_lose_context');if(l)l.loseContext();return r||''}catch(e){return ''}})();
const LOWGPU=/Intel|UHD|HD Graphics|Iris|Microsoft Basic|SwiftShader|llvmpipe|Mali|Adreno|PowerVR|Radeon\(TM\) Graphics|Vega [0-9] /i.test(GPUNAME);
if(LOWGPU&&!set.gfxUser&&!set.gfxAuto2){set.gfx='haute';set.gfxAuto2=1}
const LITE=()=>__safe||set.gfx==='rapide';await new Promise(r=>setTimeout(r,60));
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:__safe?'default':'high-performance'});
renderer.setPixelRatio(Math.min(LITE()?1.25:1.5,devicePixelRatio||1));
renderer.shadowMap.enabled=!__safe;renderer.shadowMap.type=LITE()?THREE.PCFShadowMap:THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.domElement.className='gl';app.prepend(renderer.domElement);
const scene=new THREE.Scene();
scene.background=new THREE.Color('#0b1320');scene.fog=new THREE.Fog('#0b1320',140,330);
const camera=new THREE.PerspectiveCamera(30,1,.5,900);camera.position.set(0,24,58);
const hemi=new THREE.HemisphereLight('#c6d4ff','#24401c',1.15);scene.add(hemi);
const sun=new THREE.DirectionalLight('#fff4e0',2.6);
sun.position.set(-30,60,35);sun.castShadow=true;sun.shadow.mapSize.set(LITE()?1024:2048,LITE()?1024:2048);
Object.assign(sun.shadow.camera,{left:-62,right:62,top:44,bottom:-44,near:10,far:160});
sun.shadow.bias=-.0003;sun.shadow.normalBias=.03;scene.add(sun);scene.add(sun.target);
const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(1,1,{samples:__safe?0:4,type:THREE.HalfFloatType}));composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(512,512),.32,.45,.86);composer.addPass(bloom);composer.addPass(new OutputPass());
const GRADE=new ShaderPass({uniforms:{tDiffuse:{value:null},uT:{value:0},uV:{value:.32},uSat:{value:1.08},uCon:{value:1.06}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D tDiffuse;uniform float uT,uV,uSat,uCon;varying vec2 vUv;
  float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec4 c=texture2D(tDiffuse,vUv);vec3 col=c.rgb;float l=dot(col,vec3(.299,.587,.114));
    col=mix(vec3(l),col,uSat);col=(col-.5)*uCon+.5;
    vec2 d=vUv-.5;col*=1.-uV*smoothstep(.25,.85,length(d*vec2(1.2,1.)));
    col+=(hash(vUv*vec2(1920.,1080.)+uT)-.5)*.018;gl_FragColor=vec4(clamp(col,0.,1.),c.a);}`});
composer.addPass(GRADE);
__S('éclairage');await new Promise(r=>setTimeout(r,60));
const ENV=(()=>{if(__safe)return null;try{const pm=new THREE.PMREMGenerator(renderer),t=pm.fromScene(new RoomEnvironment(renderer),.04).texture;pm.dispose();return t}catch(e){return null}})();
const skyU={top:{value:new THREE.Color('#02060f')},bot:{value:new THREE.Color('#1a2a44')},uTex:{value:null},uUse:{value:0},uEq:{value:0},uH:{value:new THREE.Vector3(0,1,2)}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(380,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,
  vertexShader:'varying float h;varying vec3 vD;void main(){vD=normalize(position);h=vD.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 top;uniform vec3 bot;uniform sampler2D uTex;uniform float uUse;uniform float uEq;uniform vec3 uH;varying float h;varying vec3 vD;
  void main(){vec3 c=mix(bot,top,smoothstep(-.05,.6,h));
    if(uUse>.5&&uEq>.5){float v=asin(clamp(h,0.,1.))/1.5707963;float u=atan(vD.z,vD.x)/6.2831853+.5;
      vec3 t=texture2D(uTex,vec2(u,clamp(v,.003,.997))).rgb;c=mix(t,bot,smoothstep(0.,-.25,h));}
    else if(uUse>.5){float v=(h-uH.x)/(uH.y-uH.x);float u=(atan(vD.z,vD.x)/6.2831853+.5)*uH.z;
      vec3 t=texture2D(uTex,vec2(u,clamp(v,.004,.996))).rgb;
      t=mix(t,top,smoothstep(1.,1.5,v));t=mix(t,bot,smoothstep(0.,-.35,v));c=t;}
    gl_FragColor=vec4(c,1.);}`}));
sky.renderOrder=-1;scene.add(sky);
const stars=(()=>{const n=1400,p=new Float32Array(n*3);for(let i=0;i<n;i++){const u=Math.random()*Math.PI*2,v=Math.acos(rnd(.15,1));p.set([Math.sin(v)*Math.cos(u)*360,Math.cos(v)*360,Math.sin(v)*Math.sin(u)*360],i*3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));return new THREE.Points(g,new THREE.PointsMaterial({color:'#dbe7ff',size:1.3,sizeAttenuation:false,fog:false}))})();scene.add(stars);
// ciels photo (Pexels, licence libre) : la photo est enroulée autour du stade, en miroir
const SKYP={jour:{eq:'sky_jour',top:'#3f7fd6',bot:'#b9d3ee',day:1},nuit:{eq:'sky_nuit',top:'#02060f',bot:'#2a2432'},
  dore:{tex:'dore',h:[.04,1.05,2],top:'#2f5684',bot:'#d8b07a',fog:'#9d917f',sun:['#ffe2b6',3,[-60,42,22]],hemi:['#fff0dc',1.45],exp:.95,bloom:.2,day:1},
  crep:{eq:'sky_crep',tex:'crep',h:[-.05,.62,2],top:'#6d6a8c',bot:'#e0925a',fog:'#7d6058',sun:['#ffb26a',2.5,[-95,20,25]],hemi:['#ffd6ad',1.05],exp:1,bloom:.28},
  orage:{eq:'sky_orage',tex:'orage',h:[-.03,.9,2],top:'#3d3a48',bot:'#b8703e',fog:'#3f2f2b',sun:['#ffbd70',2.2,[-85,26,30]],hemi:['#ffcf9a',.9],exp:1.05,bloom:.3},
  etoiles:{eq:'sky_etoiles',tex:'etoiles',h:[-.04,1.02,4],top:'#050a14',bot:'#0d2630',fog:'#08121a'},
  ville:{eq:'sky_ville',tex:'ville',h:[-.07,.62,4],top:'#06080d',bot:'#1d2129',fog:'#11151d'}};
const SKYT={};
// images générées avec Higgsfield (embarquées)
function hfURL(k){const e=document.getElementById('hf-'+k);return e?'data:'+e.dataset.m+';base64,'+e.textContent.trim():null}
function skyTex(k,eq){const id=(eq?'E':'')+k;if(!SKYT[id]){const url=eq?hfURL(k):(document.getElementById('sky-'+k)?'data:image/jpeg;base64,'+document.getElementById('sky-'+k).textContent.trim():null);if(!url)return null;
  const t=new THREE.TextureLoader().load(url,()=>{if(eq)envFromSky(id,t)});t.colorSpace=THREE.SRGBColorSpace;t.wrapS=eq?THREE.RepeatWrapping:THREE.MirroredRepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=4;SKYT[id]=t}return SKYT[id]}
// éclairage d'ambiance des joueurs tiré du ciel : panorama -> équirectangulaire complet -> PMREM
const ENVS={};let envCur='';
function envFromSky(id,t){if(__safe)return;try{const im=t.image,cv=document.createElement('canvas');cv.width=512;cv.height=256;const g=cv.getContext('2d');
  g.drawImage(im,0,0,512,128);const gr=g.createLinearGradient(0,128,0,256);gr.addColorStop(0,'#3a4a34');gr.addColorStop(1,'#1c2a18');g.fillStyle=gr;g.fillRect(0,128,512,128);
  const ct=new THREE.CanvasTexture(cv);ct.mapping=THREE.EquirectangularReflectionMapping;ct.colorSpace=THREE.SRGBColorSpace;
  const pm=new THREE.PMREMGenerator(renderer);ENVS[id]=pm.fromEquirectangular(ct).texture;pm.dispose();ct.dispose();if(envCur===id)applyEnv(id)}catch(e){console.warn('env',e)}}
function applyEnv(id){envCur=id;const e=ENVS[id]||ENV;if(!e)return;for(const m of PLAYER_MATS)m.envMap=e}
const PLAYER_MATS=[];
function applyAmb(a){const P=SKYP[a]||SKYP.nuit,day=!!P.day;
  skyU.top.value.set(P.top);skyU.bot.value.set(P.bot);let t=P.eq?skyTex(P.eq,1):null,eq=!!t;if(!t&&P.tex)t=skyTex(P.tex);
  skyU.uTex.value=t;skyU.uUse.value=t?1:0;skyU.uEq.value=eq?1:0;if(t&&!eq)skyU.uH.value.set(...P.h);applyEnv(eq?'E'+P.eq:'');
  stars.visible=!day&&!t;bloom.strength=P.bloom??(day?.18:.34);scene.fog.color.set(P.fog||(day?'#a9c9ea':'#0b1320'));
  hemi.intensity=P.hemi?P.hemi[1]:day?1.6:1.15;hemi.color.set(P.hemi?P.hemi[0]:day?'#e0efff':'#c6d4ff');
  sun.intensity=P.sun?P.sun[1]:day?3.3:2.6;sun.color.set(P.sun?P.sun[0]:day?'#fff7e6':'#fff4e0');
  if(P.sun)sun.position.set(...P.sun[2]);else sun.position.set(day?-45:-30,day?55:60,day?20:35);
  renderer.toneMappingExposure=P.exp??(day?.95:1.05);BODX.visible=STD.isBod&&!day}

const W3=(x,h,y)=>new THREE.Vector3(x-L/2,h,y-W/2);
let pitchMat=null;
// pluie et neige : particules autour du point regardé par la caméra (animées dans le shader)
const WX={kind:'clair',u:{uT:{value:0},uC:{value:new THREE.Vector3()},uS:{value:1}}};
const rainMesh=(()=>{const n=7000,pos=new Float32Array(n*6),e=new Float32Array(n*2);
  for(let i=0;i<n;i++){const x=rnd(-45,45),y=rnd(0,34),z=rnd(-35,35);pos.set([x,y,z,x,y,z],i*6);e[i*2]=0;e[i*2+1]=1}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('e',new THREE.BufferAttribute(e,1));
  const m=new THREE.ShaderMaterial({uniforms:WX.u,transparent:true,depthWrite:false,fog:false,
    vertexShader:'uniform float uT;uniform vec3 uC;attribute float e;varying float vE;void main(){vec3 p=position;float sp=24.+mod(p.x*7.3,6.);p.y=mod(p.y-uT*sp,34.);p.x+=p.y*.08;vec3 w=vec3(uC.x+p.x,p.y-.5,uC.z+p.z)+vec3(.07,.75,0.)*e;vE=e;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader:'varying float vE;void main(){gl_FragColor=vec4(.78,.84,.92,.28*(1.-vE*.6));}'});
  const l=new THREE.LineSegments(g,m);l.frustumCulled=false;l.visible=false;return l})();
const snowMesh=(()=>{const n=6000,pos=new Float32Array(n*3);for(let i=0;i<n;i++)pos.set([rnd(-45,45),rnd(0,30),rnd(-35,35)],i*3);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const m=new THREE.ShaderMaterial({uniforms:WX.u,transparent:true,depthWrite:false,fog:false,
    vertexShader:'uniform float uT;uniform vec3 uC;void main(){vec3 p=position;float sp=1.3+mod(p.z*3.1,.8);p.y=mod(p.y-uT*sp,30.);p.x+=sin(uT*.8+p.z)*.8;p.z+=cos(uT*.6+p.x)*.6;vec4 mv=viewMatrix*vec4(uC.x+p.x,p.y,uC.z+p.z,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(260./-mv.z,1.5,7.);}',
    fragmentShader:'void main(){vec2 c=gl_PointCoord-.5;if(dot(c,c)>.25)discard;gl_FragColor=vec4(1.,1.,1.,.85);}'});
  const pt=new THREE.Points(g,m);pt.frustumCulled=false;pt.visible=false;return pt})();
scene.add(rainMesh,snowMesh);
function applyWeather(kind){WX.kind=kind;rainMesh.visible=kind==='pluie';snowMesh.visible=kind==='neige';
  if(pitchMat){pitchMat.roughness=kind==='pluie'?.42:.95;pitchMat.color.set(kind==='pluie'?'#c9d6cc':kind==='neige'?'#f2f6f4':'#ffffff');pitchMat.metalness=kind==='pluie'?.08:0;
    pitchMat.emissive.set(kind==='neige'?'#33403a':'#000000')}
  ballMesh.traverse(o=>{if(o.isMesh&&o!==ballMesh&&o.material.color&&o.material.color.r>.5)o.material.color.set(kind==='neige'?'#f97316':'#f8fafc')});
  rainSnd(kind==='pluie')}
let rainG=null;function rainSnd(on){if(!AC)return;if(!rainG){const n=AC.sampleRate*2,bf=AC.createBuffer(1,n,AC.sampleRate),d=bf.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  const s=AC.createBufferSource();s.buffer=bf;s.loop=true;const f=AC.createBiquadFilter();f.type='highpass';f.frequency.value=1400;rainG=AC.createGain();rainG.gain.value=0;s.connect(f).connect(rainG).connect(master);s.start()}
  rainG.gain.setTargetAtTime(on&&!mute?.06:0,AC.currentTime,.8)}
const crowdU={t:{value:0},x:{value:.15}};const CROWD={im:null,flags:[],last:null,kind:'',k:1};let rebuildCrowd=()=>{};
const STD={old:null,bod:null,isBod:false},OLDX=new THREE.Group(),BODX=new THREE.Group(),TIFO=new THREE.Group();scene.add(OLDX,BODX,TIFO);BODX.visible=false;let crowdColors=()=>{};const screens=[];
function drawScreens(a,b,s1,s2,clk){for(const {c,t} of screens){const x=c.getContext('2d');x.fillStyle='#05080d';x.fillRect(0,0,512,192);x.fillStyle='#ff5a36';x.fillRect(0,0,512,10);
  x.font='800 64px "Barlow Condensed",Arial';x.textBaseline='middle';x.fillStyle='#fff';x.textAlign='right';x.fillText(a,165,100);x.textAlign='left';x.fillText(b,347,100);x.textAlign='center';x.fillStyle='#ffd400';x.fillText(s1+' - '+s2,256,100);x.font='600 34px "Barlow Condensed",Arial';x.fillStyle='#9fb0c2';x.fillText(clk,256,162);t.needsUpdate=true}}
const MAT=new Map(),GEO=new Map();
const mat=(c,o)=>{const k=c+(o?JSON.stringify(o):'');if(!MAT.has(k))MAT.set(k,new THREE.MeshStandardMaterial({color:c,roughness:.75,...o}));return MAT.get(k)};
const box=(w,h,d)=>{const k=w+'|'+h+'|'+d;if(!GEO.has(k))GEO.set(k,new THREE.BoxGeometry(w,h,d));return GEO.get(k)};
function canvasTex(w,h,draw,rep){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1])}
  return t;
}
{ // pelouse + lignes en relief
  const grass=canvasTex(2048,1340,(c,w,h)=>{
    const n=20;for(let i=0;i<n;i++){c.fillStyle=i%2?'#2f8a3a':'#277a32';c.fillRect(i*w/n,0,w/n+1,h)}
    for(let i=0;i<12;i++){c.fillStyle=i%2?'rgba(255,255,255,.035)':'rgba(0,0,0,.035)';c.fillRect(0,i*h/12,w,h/12+1)}
    for(let i=0;i<60000;i++){c.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'255,255,255'},${rnd(.02,.06)})`;c.fillRect(rnd(w),rnd(h),2,2)}
    const wear=(x,y,rx,ry,a)=>{const g=c.createRadialGradient(x,y,0,x,y,rx);g.addColorStop(0,`rgba(120,104,62,${a})`);g.addColorStop(1,'rgba(120,104,62,0)');c.save();c.translate(x,y);c.scale(1,ry/rx);c.translate(-x,-y);c.fillStyle=g;c.fillRect(x-rx,y-rx,rx*2,rx*2);c.restore()};
    for(const sx of [.035,.965]){wear(w*sx,h/2,w*.05,h*.14,.45);wear(w*(sx<.5?.105:.895),h/2,w*.018,h*.03,.35)}
    wear(w/2,h/2,w*.025,h*.04,.3);for(let i=0;i<40;i++)wear(rnd(w),rnd(h),rnd(20,60),rnd(15,40),.06);
  });
  const pitch=new THREE.Mesh(new THREE.PlaneGeometry(L,W),new THREE.MeshStandardMaterial({map:grass,roughness:.95}));pitchMat=pitch.material;
  {const e=document.getElementById('grassdet'),hg=hfURL('grass');if(e||hg){const det=new THREE.TextureLoader().load(hg||'data:image/jpeg;base64,'+e.textContent.trim());det.wrapS=det.wrapT=THREE.RepeatWrapping;det.anisotropy=8;
    pitchMat.onBeforeCompile=sh=>{sh.uniforms.uDet={value:det};sh.fragmentShader='uniform sampler2D uDet;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float gd=texture2D(uDet,vMapUv*vec2(${(L/1.3).toFixed(1)},${(W/1.3).toFixed(1)})).r,gd2=texture2D(uDet,vMapUv*vec2(${(L/9).toFixed(1)},${(W/9).toFixed(1)})).r;
      diffuseColor.rgb*=.74+.52*mix(gd,gd2,.45);`)}}}
  pitch.rotation.x=-Math.PI/2;pitch.receiveShadow=true;scene.add(pitch);
  const apron=new THREE.Mesh(new THREE.PlaneGeometry(L+80,W+80),mat('#235f2b',{roughness:1}));
  apron.rotation.x=-Math.PI/2;apron.position.y=-.01;apron.receiveShadow=true;scene.add(apron);
  const lm=mat('#f4f7f2',{roughness:.6}),lw=.12,lh=.02;
  const line=(x1,y1,x2,y2)=>{const d=hyp(x2-x1,y2-y1),m=new THREE.Mesh(new THREE.BoxGeometry(d+lw,lh,lw),lm);
    m.position.copy(W3((x1+x2)/2,lh/2,(y1+y2)/2));m.rotation.y=-Math.atan2(y2-y1,x2-x1);m.receiveShadow=true;scene.add(m)};
  const arc=(x,y,r,a0,a1)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(r,lw/2,4,96,a1-a0),lm);
    m.rotation.x=-Math.PI/2;m.rotation.z=a0;m.position.copy(W3(x,.006,y));m.scale.z=.4;m.receiveShadow=true;scene.add(m)};
  const spot=(x,y)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,lh,16),lm);m.position.copy(W3(x,lh/2,y));scene.add(m)};
  line(0,0,L,0);line(L,0,L,W);line(L,W,0,W);line(0,W,0,0);line(L/2,0,L/2,W);
  arc(L/2,W/2,CIRC,0,Math.PI*2);spot(L/2,W/2);
  for(const sd of [0,1]){
    const x0=sd?L:0,s=sd?-1:1;
    line(x0,W/2-PA_H,x0+s*PA_D,W/2-PA_H);line(x0+s*PA_D,W/2-PA_H,x0+s*PA_D,W/2+PA_H);line(x0+s*PA_D,W/2+PA_H,x0,W/2+PA_H);
    line(x0,W/2-GA_H,x0+s*GA_D,W/2-GA_H);line(x0+s*GA_D,W/2-GA_H,x0+s*GA_D,W/2+GA_H);line(x0+s*GA_D,W/2+GA_H,x0,W/2+GA_H);
    spot(x0+s*SPOT,W/2);
    const a=Math.acos((PA_D-SPOT)/CIRC);sd?arc(L-SPOT,W/2,CIRC,Math.PI-a,Math.PI+a):arc(SPOT,W/2,CIRC,-a,a);
    arc(x0,0,1,sd?Math.PI/2:0,sd?Math.PI:Math.PI/2);arc(x0,W,1,sd?Math.PI:-Math.PI/2,sd?Math.PI*1.5:0);
    for(const cy of [0,W]){ // drapeaux de coin
      const pole=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,1.5,6),mat('#f8fafc'));pole.position.copy(W3(x0,.75,cy));pole.castShadow=true;scene.add(pole);
      const fl=new THREE.Mesh(new THREE.PlaneGeometry(.4,.3),mat('#ff5a36',{side:THREE.DoubleSide}));fl.position.copy(W3(x0,1.35,cy));fl.position.x+=s*.2;scene.add(fl);
    }
  }
}
const netTex=canvasTex(128,128,(c,w,h)=>{c.strokeStyle='rgba(255,255,255,.95)';c.lineWidth=3;
  for(let i=0;i<=w;i+=16){c.beginPath();c.moveTo(i,0);c.lineTo(i,h);c.stroke();c.beginPath();c.moveTo(0,i);c.lineTo(w,i);c.stroke()}},[1,1]);
const nets=[];
for(const sd of [0,1]){ // buts réglementaires 7,32 x 2,44
  const g=new THREE.Group(),o=sd?1:-1,pm=mat('#ffffff',{roughness:.35,metalness:.1});
  const cyl=len=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(PR,PR,len,16),pm);m.castShadow=true;return m};
  for(const s of [-1,1]){const p=cyl(GH);p.position.set(0,GH/2,s*GW/2);g.add(p);
    const bp=cyl(GH*.8);bp.scale.set(.5,1,.5);bp.position.set(o*GD,GH*.4,s*GW/2);g.add(bp);
    const tb=new THREE.Mesh(new THREE.CylinderGeometry(PR*.5,PR*.5,hyp(GD,GH*.2),8),pm);tb.rotation.z=o*(Math.PI/2+Math.atan2(GH*.2,GD));tb.position.set(o*GD/2,GH*.9,s*GW/2);g.add(tb)}
  const bar=cyl(GW+PR*2);bar.rotation.x=Math.PI/2;bar.position.set(0,GH,0);g.add(bar);
  const nm=(rx,ry)=>{const t=netTex.clone();t.needsUpdate=true;t.repeat.set(rx,ry);return new THREE.MeshStandardMaterial({map:t,transparent:true,alphaTest:.4,side:THREE.DoubleSide,roughness:1})};
  const back=new THREE.Mesh(new THREE.PlaneGeometry(GW,GH*.8),nm(GW*2.2,GH*1.8));back.rotation.y=Math.PI/2;back.position.set(o*GD,GH*.4,0);g.add(back);
  const top=new THREE.Mesh(new THREE.PlaneGeometry(hyp(GD,GH*.2),GW),nm(GD*2.2,GW*2.2));top.rotation.x=-Math.PI/2;top.rotation.y=o*Math.atan2(GH*.2,GD);top.position.set(o*GD/2,GH*.9,0);g.add(top);
  for(const s of [-1,1]){const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(0,GH);sh.lineTo(o*GD,GH*.8);sh.lineTo(o*GD,0);
    const sn=new THREE.Mesh(new THREE.ShapeGeometry(sh),nm(.5,.5));sn.material.map.repeat.set(2.2,2.2);sn.position.set(0,0,s*GW/2);g.add(sn)}
  g.position.copy(W3(sd?L:0,0,W/2));scene.add(g);nets.push({back,o,shake:0});
}
{ // tribunes, panneaux, projecteurs
  // gradins + supporters instanciés (un seul appel de rendu pour toute la foule)
  const seatA=mat('#2b3646'),seatB=mat('#232c3a'),fans=[],m4=new THREE.Matrix4(),q4=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI),v4=new THREE.Vector3(),s4=new THREE.Vector3();
  const stand=(cx,cz,len,rot,low,sec)=>{
    const g=new THREE.Group(),rows=low?5:12;
    for(let i=0;i<rows;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(len,.8,1.5),i%2?seatA:seatB);m.position.set(0,.4+i*.85,i*1.5);m.receiveShadow=true;g.add(m)}
    if(!low){const roof=new THREE.Mesh(new THREE.BoxGeometry(len+4,.4,12),mat('#1b222c'));roof.position.set(0,13,9);g.add(roof);
      for(let x=-len/2;x<=len/2;x+=12){const c=new THREE.Mesh(box(.3,13,.3),mat('#39414d'));c.position.set(x,6.5,14.6);g.add(c)}}
    g.position.set(cx,0,cz);g.rotation.y=rot;scene.add(g);g.updateMatrixWorld(true);
    for(let i=0;i<rows;i++)for(let x=-len/2+.4;x<len/2;x+=.62){if(Math.random()<.13)continue;
      v4.set(x+rnd(-.08,.08),.8+i*.85,i*1.5+rnd(-.1,.15));s4.setScalar(rnd(.9,1.08));m4.compose(v4,q4,s4).premultiply(g.matrixWorld);fans.push([m4.clone(),sec,i])}
  };
  function buildCrowd(){const kind=set.std==='classique'?'old':'bod';if(CROWD.kind===kind&&CROWD.im)return;CROWD.kind=kind;
  fans.length=0;if(CROWD.im){scene.remove(CROWD.im);CROWD.im.geometry.dispose()}for(const g of CROWD.flags)scene.remove(g);CROWD.flags.length=0;
  { // supporters assis sur les sièges : « Soccer Stadium » (MrChimp2313, BlendSwap, CC0) ou stade Boduna
    const e=document.getElementById(kind==='old'?'seatsbin':'bodseats'),bs=atob(e.textContent.trim()),u=new Uint8Array(bs.length);for(let i=0;i<bs.length;i++)u[i]=bs.charCodeAt(i);
    const S=new Int16Array(u.buffer),occ=CROWD.k*(kind==='old'?(set.gfx==='rapide'?.36:.6):(set.gfx==='rapide'?.26:.48)),qy=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0);
    for(let i=0;i<S.length;i+=3){if(Math.random()>occ)continue;const x=S[i]/20,y=S[i+1]/20,z=S[i+2]/20;
      const dx=Math.max(Math.abs(x)-L/2,0),dz=Math.max(Math.abs(z)-W/2,0),sec=dx>dz?(x>0?'E':'W'):(z>0?'S':'N');
      const tx=Math.max(-L/2,Math.min(L/2,x)),tz=Math.max(-W/2,Math.min(W/2,z));qy.setFromAxisAngle(Y,Math.atan2(tx-x,tz-z));
      v4.set(x+rnd(-.05,.05),y-.12,z+rnd(-.05,.05));s4.setScalar(rnd(.9,1.08));m4.compose(v4,qy,s4);fans.push([m4.clone(),sec,Math.round(dx+dz)])}
  }
  {
    // supporters : silhouette (torse, tête, cheveux, bras articulés, écharpe), couleurs et réactions par camp
    const part=(g,id,piv=[0,0,0])=>{const n=g.attributes.position.count;g.setAttribute('part',new THREE.BufferAttribute(new Float32Array(n).fill(id),1));
      const pv=new Float32Array(n*3);for(let i=0;i<n;i++)pv.set(piv,i*3);g.setAttribute('piv',new THREE.BufferAttribute(pv,3));return g};
    const arm=sx=>[part(new THREE.BoxGeometry(.085,.34,.09).translate(sx*.235,.72-.17,0),3,[sx*.235,.72,0]),part(new THREE.BoxGeometry(.075,.12,.08).translate(sx*.235,.72-.4,0),4,[sx*.235,.72,0])];
    const geo=mergeGeometries([
      part(new THREE.CylinderGeometry(.165,.2,.56,6,1).scale(1,1,.72).translate(0,.47,0),0),
      part(new THREE.CylinderGeometry(.05,.06,.06,5,1,true).translate(0,.775,0),1),
      part(new THREE.SphereGeometry(.112,7,5).scale(1,1.1,1).translate(0,.88,0),1),
      part(new THREE.SphereGeometry(.12,7,3,0,Math.PI*2,0,Math.PI*.5).scale(1,1.05,1).translate(0,.9,-.012),2),
      ...arm(1),...arm(-1),
      part(new THREE.BoxGeometry(.8,.11,.02).translate(0,1.16,.02),6)]);
    const N=fans.length,aSh=new Float32Array(N*3),aSk=new Float32Array(N*3),aHa=new Float32Array(N*3),aIn=new Float32Array(N*4);
    const SK=['#f1c7a5','#e0ac8a','#c68863','#a0694a','#7a4a32','#5a3524'].map(c=>new THREE.Color(c)),HA=['#1b1410','#3a2516','#6b4423','#a7773d','#d9c08a','#8a8a8a','#0c0c0c'].map(c=>new THREE.Color(c));
    fans.forEach(([m,sec,row],i)=>{const sk=SK[Math.floor(Math.random()*SK.length)],ha=HA[Math.floor(Math.random()*HA.length)];
      aSk.set([sk.r,sk.g,sk.b],i*3);aHa.set([ha.r,ha.g,ha.b],i*3);aIn.set([2,Math.random(),Math.random()<.22?1:0,Math.random()],i*4)});
    geo.setAttribute('iSh',new THREE.InstancedBufferAttribute(aSh,3));geo.setAttribute('iSk',new THREE.InstancedBufferAttribute(aSk,3));
    geo.setAttribute('iHa',new THREE.InstancedBufferAttribute(aHa,3));geo.setAttribute('iIn',new THREE.InstancedBufferAttribute(aIn,4));
    crowdU.ch={value:new THREE.Vector2()};
    const fm=new THREE.MeshLambertMaterial();
    fm.onBeforeCompile=sh=>{sh.uniforms.uT=crowdU.t;sh.uniforms.uX=crowdU.x;sh.uniforms.uCh=crowdU.ch;
      sh.vertexShader='uniform float uT;uniform float uX;uniform vec2 uCh;attribute float part;attribute vec3 piv;attribute vec3 iSh;attribute vec3 iSk;attribute vec3 iHa;attribute vec4 iIn;varying vec3 vCol;\n'+sh.vertexShader
        .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        float ph=instanceMatrix[3].x*.37+instanceMatrix[3].z*.53+iIn.y*6.283;
        float ex=iIn.x<.5?uCh.x:iIn.x<1.5?uCh.y:0.;ex=clamp(max(ex,uX*(.55+.45*iIn.w)),0.,1.);
        float rais=clamp(ex*1.35-.3+.35*sin(uT*(2.2+iIn.w*2.)+ph),0.,1.)*step(.25,iIn.w+ex*.5);
        float clap=(1.-rais)*step(.5,iIn.y)*smoothstep(.25,.5,uX);
        float aSide=sign(piv.x);
        float th=aSide*(rais*2.75+.12+.05*sin(uT*1.7+ph))+aSide*clap*(.55+.25*sin(uT*14.+ph));
        mat2 R=mat2(cos(th),sin(th),-sin(th),cos(th));
        if(part>2.5&&part<4.5)objectNormal.xy=R*objectNormal.xy;`)
        .replace('#include <begin_vertex>',`#include <begin_vertex>
        if(part>2.5&&part<4.5){vec2 d=transformed.xy-piv.xy;transformed.xy=piv.xy+R*d;}
        if(part>5.5&&(iIn.z<.5||rais<.55))transformed=vec3(0.,.45,0.);
        transformed.y+=max(0.,sin(uT*(6.+mod(ph,3.))+ph))*.32*ex*ex+sin(uT*1.3+ph)*.02;
        transformed.x+=sin(uT*2.+ph*1.7)*.035*ex;
        vCol=part<.5||(part>2.5&&part<3.5)?iSh:part<1.5||(part>3.5&&part<4.5)?iSk:part<2.5?iHa:iSh*1.15+.05;`);
      sh.fragmentShader='varying vec3 vCol;\n'+sh.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=vCol;')};
    const im=new THREE.InstancedMesh(geo,fm,N);
    fans.forEach(([m],i)=>im.setMatrixAt(i,m));
    im.frustumCulled=false;scene.add(im);CROWD.im=im;
    // drapeaux géants qui flottent dans les tribunes
    const flags=[],flagU={uT:crowdU.t};
    const fl=(x,y,z,ry,team)=>{const c=document.createElement('canvas');c.width=128;c.height=84;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
      const fmat=new THREE.MeshLambertMaterial({map:t,side:THREE.DoubleSide});
      fmat.onBeforeCompile=sh=>{sh.uniforms.uT=crowdU.t;sh.vertexShader='uniform float uT;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        float k=(position.x+1.6)/3.2;transformed.z+=sin(uT*4.2-position.x*2.1+${(x*.3).toFixed(2)})*.28*k+sin(uT*6.3-position.y*3.)*.06*k;transformed.y-=k*k*.15;`)};
      const f=new THREE.Mesh(new THREE.PlaneGeometry(3.2,2.1,16,8),fmat);f.position.set(1.6,-1.05,0);
      const pole=new THREE.Object3D();
      const g=new THREE.Group();g.add(f,pole);g.position.set(x,y,z);g.rotation.y=ry;scene.add(g);CROWD.flags.push(g);flags.push({c,t,team})};
    const ry=(x,z)=>Math.atan2(-x,-z);
    for(const [x,y,z,tm] of [[-52,30.1,-82.6,0],[-25.2,31.3,-83.6,1],[0.2,31.9,-84.6,0],[25.4,31.3,-83.6,1],[52,30.1,-82.6,0],
      [-100.3,31.9,0,0],[-100.3,31.3,-18.8,0],[-100.3,31.3,18.8,0],[100.3,31.9,0,1],[100.3,31.3,-18.9,1],[100.3,31.3,18.9,1],
      [-52,30.1,82.6,1],[0.2,31.9,84.6,1],[52,30.1,82.6,0]].map(f=>kind==='old'?f:[f[0]*(Math.abs(f[0])>90?1.39:1.15),33.2,f[2]*(Math.abs(f[2])>70?1.43:1),f[3]]))fl(x,y+.1,z,ry(x,z),tm);
    crowdColors=(dA,dB)=>{CROWD.last=[dA,dB];const D=[dA,dB],tmp=new THREE.Color(),PAL=['#e5e7eb','#2563eb','#dc2626','#facc15','#94a3b8','#f97316','#475569','#f1f5f9','#16a34a','#111827','#7c3aed','#0ea5e9'];
      fans.forEach(([m,sec],i)=>{const r=Math.random();let side=2;
        if(sec==='W')side=r<.82?0:2;else if(sec==='E')side=r<.75?1:2;else side=r<.45?0:r<.75?1:2;
        if(side<2){const d=D[side],q=Math.random();tmp.set(q<.7?d.shirt:q<.88?d.trim:d.shorts)}else tmp.set(PAL[Math.floor(Math.random()*PAL.length)]);
        const v=rnd(.85,1.08);aSh.set([tmp.r*v,tmp.g*v,tmp.b*v],i*3);aIn[i*4]=side});
      geo.attributes.iSh.needsUpdate=true;geo.attributes.iIn.needsUpdate=true;
      for(const f of flags){const d=D[f.team],x=f.c.getContext('2d'),w=128,h=84,cols=[d.shirt,d.trim,d.shorts];
        const st=(hstr(d.name)%3);if(st===0){for(let k=0;k<3;k++){x.fillStyle=cols[k%3];x.fillRect(k*w/3,0,w/3+1,h)}}
        else if(st===1){for(let k=0;k<3;k++){x.fillStyle=cols[k===1?1:0];x.fillRect(0,k*h/3,w,h/3+1)}}
        else{x.fillStyle=d.shirt;x.fillRect(0,0,w,h);x.strokeStyle=d.trim;x.lineWidth=14;x.beginPath();x.moveTo(0,h);x.lineTo(w,0);x.stroke()}
        x.fillStyle=lum(cols[0])>.55?'#111':'#fff';x.font='800 24px "Barlow Condensed",Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(d.id,w/2,h/2);f.t.needsUpdate=true}};
  }
  if(CROWD.last)crowdColors(...CROWD.last)}
  rebuildCrowd=buildCrowd;buildCrowd();
  const ads=['ULTRA FOOT 26','STADE LUMIÈRE','FOOT TOTAL','BUT EN OR'];
  const adTex=canvasTex(1024,64,(c,w,h)=>{for(let i=0;i<4;i++){c.fillStyle=i%2?'#ff5a36':'#0f172a';c.fillRect(i*w/4,0,w/4,h);c.fillStyle='#fff';c.font='700 38px "Barlow Condensed",Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(ads[i],i*w/4+w/8,h/2+2)}},[1,1]);
  { // recompose les bannières générées : chaque marque dans un panneau 4:1 sur sa couleur de fond
    const keys=['ads_1','ads_2'].filter(k=>hfURL(k));if(keys.length){let n=0;const ims=keys.map(k=>{const im=new Image();im.onload=()=>{if(++n===keys.length)draw()};im.src=hfURL(k);return im});
      const draw=()=>{const cv=document.createElement('canvas'),P=ims.length*4;cv.width=256*P;cv.height=64;const g=cv.getContext('2d');let k=0;
        for(const im of ims)for(let q=0;q<4;q++){const sw=im.width/4,sx=q*sw,x0=k*256;const tmp=document.createElement('canvas');tmp.width=4;tmp.height=4;const tg=tmp.getContext('2d');tg.drawImage(im,sx+sw*.05,im.height*.1,4,4,0,0,4,4);
          const d=tg.getImageData(0,0,1,1).data;g.fillStyle=`rgb(${d[0]},${d[1]},${d[2]})`;g.fillRect(x0,0,256,64);const cw=sw*.97,dw=Math.min(256,64*cw/im.height);g.drawImage(im,sx+sw*.015,0,cw,im.height,x0+(256-dw)/2,0,dw,64);k++}
        adTex.image=cv;adTex.needsUpdate=true;for(const t of ADT){t.image=cv;t.needsUpdate=true}};}}
  const ADT=[];
  const board=(x,z,len,rot)=>{const t=adTex.clone();t.needsUpdate=true;ADT.push(t);t.repeat.set(Math.max(1,Math.round(len/26)),1);
    const dk=mat('#111'),m=new THREE.Mesh(box(len,.9,.15),[dk,dk,dk,dk,new THREE.MeshStandardMaterial({map:t,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:.35}),dk]);
    m.position.set(x,.45,z);m.rotation.y=rot;m.castShadow=true;scene.add(m)};
  board(0,-(W/2+4),L+8,0);
  board(-(L/2+5),-20,22,Math.PI/2);board(-(L/2+5),20,22,Math.PI/2);board(L/2+5,-20,22,-Math.PI/2);board(L/2+5,20,22,-Math.PI/2);
  { const lm=new THREE.MeshStandardMaterial({color:'#fff',emissive:'#fffbe8',emissiveIntensity:2.2});
    for(const sz of [-1,1])for(let x=-60;x<=60;x+=12){const l=new THREE.Mesh(box(7,.5,1),lm);l.position.set(x,21.6,sz*(W/2+29.8));l.rotation.x=sz*.5;OLDX.add(l)}
    for(const sx of [-1,1])for(const z of [-36,-24,24,36]){const l=new THREE.Mesh(box(1,.5,7),lm);l.position.set(sx*(L/2+29.8),21.6,z);l.rotation.z=-sx*.5;OLDX.add(l)}}
  // écrans géants derrière les buts
  for(const s of [-1,1]){const c=document.createElement('canvas');c.width=512;c.height=192;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
    const sc=new THREE.Mesh(new THREE.PlaneGeometry(15,5.6),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));sc.position.set(s*84.2,15.5,0);sc.rotation.y=-s*Math.PI/2;scene.add(sc);const scr={c,t,sc,s};
    const fr=new THREE.Mesh(box(15.8,6.4,.4),mat('#0b0f14'));fr.position.set(s*84.5,15.5,0);fr.rotation.y=-s*Math.PI/2;scene.add(fr);scr.fr=fr;screens.push(scr)}
  // bancs de touche
  for(const s of [-1,1]){const b=new THREE.Mesh(box(7,1,1.2),mat('#334155'));b.position.set(s*12,.5,W/2+6);scene.add(b)}
}
const b64buf=id=>{const e=document.getElementById(id);if(!e)return null;const b=atob(e.textContent.trim()),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer};
function applyStd(){const b=set.std!=='classique'&&!!STD.bod;STD.isBod=b;
  if(STD.old)STD.old.visible=!b;if(STD.bod)STD.bod.visible=b;OLDX.visible=!b;TIFO.visible=b;BODX.visible=b&&!(SKYP[set.amb]||{}).day;
  for(const r of screens){const x=b?BODSCR[0]:84.2,y=b?BODSCR[1]:15.5;r.sc.position.set(r.s*x,y,0);r.fr.position.set(r.s*(x+.3),y,0)}
  scene.fog.near=b?190:140;scene.fog.far=b?460:330;
  if(!b&&set.std!=='classique'){/* repli */}rebuildCrowd()}
const BODSCR=[77.5,31];
async function stadeLoad(){ // modèles BlendSwap (CC0) : stade « Soccer Stadium » (MrChimp2313) et ballon « Soccer Ball » (Dreaxe)
  const ld=new GLTFLoader();
  __S('stade classique');await new Promise(r=>setTimeout(r,60));
  try{const gl=await ld.parseAsync(await gzBuf('stadeglb'),'');
    const COL={'White':'#d4d2ca','Grey':'#7f7d84','Blue ':'#2b313b','Off White':'#e6e1cb'};
    gl.scene.traverse(o=>{if(o.isMesh){const n=o.material.name;o.material=new THREE.MeshStandardMaterial({color:COL[n]||'#8a8a8a',roughness:.88,metalness:n==='White'?.1:0,side:THREE.DoubleSide});o.receiveShadow=true;o.castShadow=false}});
    gl.scene.name='stade';scene.add(gl.scene);STD.old=gl.scene}catch(e){console.warn('stade',e)}
  __S('stade Boduna');await new Promise(r=>setTimeout(r,60));
  try{const gl=await ld.parseAsync(await gzBuf('bodglb'),''),g=gl.scene; // stade « Boduna » (fichier .blend fourni par l'utilisateur), allégé de 5,9 M à 250 k triangles
    const COLB={P_roof:'#efe8da',P_sconc:'#8e9095',P_concrete:'#a4a4a2',P_seat:'#c98410',P_seat2:'#b02a1e',P_red:'#b91c1c',P_yellow:'#d4a017',P_blue:'#1d4ed8',P_dark:'#16181c',P_darkgrey:'#3d4046',P_brown:'#73401f',P_white:'#dcdcd6',P_grass:'#245a2a'};
    g.traverse(o=>{if(o.isMesh){const n=o.material.name,met=n==='P_darkgrey';o.material=new THREE.MeshStandardMaterial({color:COLB[n]||'#8a8a8a',roughness:met?.5:.88,metalness:met?.4:0,side:THREE.DoubleSide});if(n==='P_roof')Object.assign(o.material,{transparent:true,opacity:.58,depthWrite:false});o.receiveShadow=true;o.castShadow=false}});
    { // rampes de projecteurs sous le bord intérieur du toit (bord à x ±66, z ±49,6)
      const lm=new THREE.MeshStandardMaterial({color:'#fff',emissive:'#fffbe8',emissiveIntensity:2.4});
      for(const sz of [-1,1])for(let x=-56;x<=56;x+=8){const l=new THREE.Mesh(box(5.5,.35,.9),lm);l.position.set(x,38.2,sz*48.6);l.rotation.x=sz*.55;BODX.add(l)}
      for(const sx of [-1,1])for(let z=-40;z<=40;z+=8){const l=new THREE.Mesh(box(.9,.35,5.5),lm);l.position.set(sx*64.8,38.2,z);l.rotation.z=-sx*.55;BODX.add(l)}}
    {const u=hfURL('tifo');if(u){const tt=new THREE.TextureLoader().load(u);tt.colorSpace=THREE.SRGBColorSpace;tt.anisotropy=8;
      const tf=new THREE.Mesh(new THREE.PlaneGeometry(34,9.5,24,4),new THREE.MeshStandardMaterial({map:tt,roughness:.9,side:THREE.DoubleSide}));
      const pa=tf.geometry.attributes.position;for(let i=0;i<pa.count;i++){pa.setZ(i,Math.sin(pa.getX(i)*.9)*.12)}tf.geometry.computeVertexNormals();
      tf.position.set(-96.2,9.2,0);tf.rotation.y=Math.PI/2;tf.receiveShadow=true;TIFO.add(tf)}}
    g.rotation.y=Math.PI/2;g.scale.set(.92,105/108,105/108);g.name='boduna';g.visible=false;scene.add(g);STD.bod=g}catch(e){console.warn('boduna',e)}
  applyStd()
  __S('ballon');await new Promise(r=>setTimeout(r,60));
  try{const gl=await ld.parseAsync(await gzBuf('ballglb'),'');const g=gl.scene;
    g.traverse(o=>{if(o.isMesh){const dark=o.material.color&&o.material.color.r<.2;o.material=new THREE.MeshStandardMaterial({color:dark?'#111827':'#f8fafc',roughness:dark?.5:.35});o.castShadow=true}});
    const bb=new THREE.Box3().setFromObject(g),sz=bb.getSize(new THREE.Vector3()).x||2;g.scale.setScalar(2*BR/sz);
    ballMesh.add(g);ballMesh.material.visible=false}catch(e){console.warn('ballon',e)}
}
const ballMesh=new THREE.Mesh(new THREE.SphereGeometry(BR,40,28),new THREE.MeshStandardMaterial({roughness:.38,map:canvasTex(512,256,(c,w,h)=>{
  c.fillStyle='#f8fafc';c.fillRect(0,0,w,h);c.lineCap='round';
  [['#ff5a36',26,0],['#0f172a',12,1.6],['#ff5a36',26,3.2],['#0f172a',12,4.8]].forEach(([col,lw,ph])=>{c.strokeStyle=col;c.lineWidth=lw;c.beginPath();
    for(let x=0;x<=w;x+=4){const y=h/2+Math.sin(x/w*Math.PI*4+ph)*h*.28;x?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()});
  c.strokeStyle='rgba(15,23,42,.35)';c.lineWidth=2;for(let i=0;i<8;i++){c.beginPath();c.moveTo(i*w/8,0);c.lineTo(i*w/8+20,h);c.stroke()}
})}));
ballMesh.castShadow=true;scene.add(ballMesh);
const TRN=22,trailPos=new Float32Array(TRN*3),trailCol=new Float32Array(TRN*3),trailG=new THREE.BufferGeometry();
trailG.setAttribute('position',new THREE.BufferAttribute(trailPos,3));trailG.setAttribute('color',new THREE.BufferAttribute(trailCol,3));
const trail=new THREE.Line(trailG,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.75,depthWrite:false}));trail.frustumCulled=false;scene.add(trail);const trailPts=[];
// marqueurs
const ring=new THREE.Mesh(new THREE.RingGeometry(.62,.8,40),new THREE.MeshBasicMaterial({color:'#ff5a36',transparent:true,opacity:.9}));
ring.rotation.x=-Math.PI/2;ring.position.y=.03;scene.add(ring);
const ring2=ring.clone();ring2.material=ring.material.clone();ring2.material.color.set('#38bdf8');ring2.visible=false;scene.add(ring2);
const nxRing=new THREE.Mesh(new THREE.RingGeometry(.5,.62,32),new THREE.MeshBasicMaterial({color:'#7dd3fc',transparent:true,opacity:.75,depthWrite:false}));nxRing.rotation.x=-Math.PI/2;nxRing.position.y=.025;nxRing.visible=false;scene.add(nxRing);
const cone=new THREE.Mesh(new THREE.ConeGeometry(.22,.42,4),new THREE.MeshBasicMaterial({color:'#ff5a36'}));cone.rotation.x=Math.PI;scene.add(cone);
const cone2=cone.clone();cone2.material=cone.material.clone();cone2.material.color.set('#38bdf8');if(cone2.material.emissive)cone2.material.emissive.set('#38bdf8');cone2.visible=false;scene.add(cone2);
const gauge=new THREE.Group();
{
  const mk=(w,h,c,x)=>{const g=new THREE.PlaneGeometry(w,h);g.translate(x,0,0);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:c,depthTest:false,transparent:true}));m.renderOrder=10;gauge.add(m);return m};
  mk(1.7,.3,'#0b0f14',0).material.opacity=.8;
  for(const [w,c,x] of [[.5,'#3ee07a',-.56],[.62,'#ff9f1c',0],[.5,'#ff3b5c',.56]])mk(w,.05,c,x).position.y=-.12;
  gauge.userData.fill=mk(1.6,.17,'#3ee07a',.8);gauge.userData.fill.position.set(-.8,.03,0);
}
gauge.visible=false;scene.add(gauge);
const aimArrow=new THREE.Group();
{const m=new THREE.MeshBasicMaterial({color:'#ffd400',transparent:true,opacity:.85,depthWrite:false});
  const s=new THREE.Mesh(new THREE.PlaneGeometry(.18,6),m);s.rotation.x=-Math.PI/2;s.position.set(0,.05,3);aimArrow.add(s);
  const t=new THREE.Mesh(new THREE.CircleGeometry(.45,3),m);t.rotation.x=-Math.PI/2;t.rotation.z=Math.PI/2;t.position.set(0,.05,6.2);aimArrow.add(t);}
aimArrow.visible=false;scene.add(aimArrow);
const pkMark=new THREE.Mesh(new THREE.RingGeometry(.18,.3,24),new THREE.MeshBasicMaterial({color:'#ffd400',side:THREE.DoubleSide,depthTest:false}));
pkMark.renderOrder=11;pkMark.visible=false;scene.add(pkMark);
const rxMark=new THREE.Mesh(new THREE.RingGeometry(.55,.75,32),new THREE.MeshBasicMaterial({color:'#7cc4ff',transparent:true,opacity:.95,depthWrite:false}));rxMark.rotation.x=-Math.PI/2;rxMark.visible=false;scene.add(rxMark);

/* =========================================================
   3. PERSONNAGES : modèle Mixamo (X Bot) habillé par zones
   ---------------------------------------------------------
   Le fichier GLB embarqué contient le personnage riggé (52 os)
   et 45 animations : capture de mouvement Mixamo (course dans
   8 directions, passe, frappe, tête, tacle, chute, touche,
   gestes du gardien…), sprint dérivé du footing, et mes
   animations faites main transférées sur ce squelette
   (célébration, feinte, réactions, gestes d'arbitre).
   ========================================================= */
const MX={scene:null,clips:{},chr:null,chrMap:null,chrNrm:null};
// zones : 0 peau, 1 maillot, 2 short, 3 chaussettes, 4 crampons, 5 cheveux, 6 mains/gants, 7 liseré
function mxRegions(root,real){
  root.updateMatrixWorld(true);
  root.traverse(o=>{
    if(!o.isSkinnedMesh||o.geometry.attributes.region)return;
    const g=o.geometry,P=g.attributes.position,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,n=P.count;
    const names=o.skeleton.bones.map(b=>b.name.replace('mixamorig',''));
    const reg=new Float32Array(n),bp=new Float32Array(n*3),v=new THREE.Vector3(),M=o.matrixWorld;
    for(let i=0;i<n;i++){
      v.fromBufferAttribute(P,i).applyMatrix4(M);bp[i*3]=v.x;bp[i*3+1]=v.y;bp[i*3+2]=v.z;
      let bi=0,bw=-1;for(let k=0;k<4;k++){const w=SW.getComponent(i,k);if(w>bw){bw=w;bi=SI.getComponent(i,k)}}
      const b=names[bi]||'',x=v.x,y=v.y,z=v.z,ax=Math.abs(x);let r=0;
      if(real&&(/Neck/.test(b)||(/Head/.test(b)&&y<157.5&&z>-7)))r=1;
      else if(/Head|Neck/.test(b))r=real?((y>172.5&&z<9)||(y>161&&z<-1.5)||(y>168&&ax>7.2&&z<5)?5:0):((y>166&&z<7)||y>173?5:0);
      else if(/Spine|Shoulder/.test(b))r=real?1:((y>145&&ax<10)?7:1);
      else if(/ForeArm/.test(b))r=0;
      else if(/Hand/.test(b))r=6;
      else if(/Arm/.test(b))r=ax<35?(ax>32.5?7:1):0;
      else if(/Hips/.test(b))r=y>99?1:2;
      else if(/UpLeg/.test(b))r=y>66?2:0;
      else if(/Leg/.test(b))r=y<44?(y>41?7:3):0;
      else if(/Foot|Toe/.test(b))r=4;
      reg[i]=r;
    }
    g.setAttribute('region',new THREE.BufferAttribute(reg,1));g.setAttribute('bpos',new THREE.BufferAttribute(bp,3));
    { // normales lissées : supprime l'aspect « mannequin à facettes »
      const N=g.attributes.normal,acc=new Map();
      for(let i=0;i<n;i++){const k=Math.round(bp[i*3]*40)+'|'+Math.round(bp[i*3+1]*40)+'|'+Math.round(bp[i*3+2]*40)+'|'+reg[i];let a=acc.get(k);if(!a){a=[0,0,0,[]];acc.set(k,a)}a[0]+=N.getX(i);a[1]+=N.getY(i);a[2]+=N.getZ(i);a[3].push(i)}
      for(const a of acc.values()){if(a[3].length<2)continue;const l=Math.hypot(a[0],a[1],a[2])||1;for(const i of a[3])N.setXYZ(i,a[0]/l,a[1]/l,a[2]/l)}N.needsUpdate=true}
  });
}
const STYLE_ID={uni:0,rayures:1,cerceaux:2,moitie:3,damier:4,bande:5};
const NUMTEX=new Map();
function mxNumTex(n,name){ // rouge = remplissage, alpha = remplissage + contour sombre
  const key=n+'|'+(name||'');if(NUMTEX.has(key))return NUMTEX.get(key);
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
  x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
  const txt=(t,y,fs,lw)=>{x.font=`800 ${fs}px "Barlow Condensed","Arial Narrow",Arial`;x.lineWidth=lw;x.strokeStyle='#000';x.strokeText(t,128,y);x.fillStyle='#fff';x.fillText(t,128,y)};
  if(name){let fs=46;const nm=name.toUpperCase();x.font=`800 ${fs}px "Barlow Condensed",Arial`;while(x.measureText(nm).width>230&&fs>20){fs--;x.font=`800 ${fs}px "Barlow Condensed",Arial`}txt(nm,32,fs,7)}
  if(n!=null){let fs=176;x.font=`800 ${fs}px "Barlow Condensed",Arial`;while(x.measureText(String(n)).width>220&&fs>60){fs-=6;x.font=`800 ${fs}px "Barlow Condensed",Arial`}txt(String(n),160,fs,12)}
  const t=new THREE.CanvasTexture(c);t.anisotropy=4;NUMTEX.set(key,t);return t;
}

function mxMaterial(k,real){ // tenue : couleurs par zone, motif du maillot, numéro dans le dos
  const col=c=>new THREE.Color(c);
  const U={uC:{value:[col(k.skin),col(k.shirt),col(k.shorts),col(k.socks),col('#15171b'),col(k.hair),col(k.hands||k.skin),col(k.trim)]},
    uStyle:{value:STYLE_ID[k.style]||0},uNum:{value:mxNumTex(k.num,k.name)},uNumCol:{value:col(k.numCol||'#fff')},uBoot:{value:col(k.boot||'#15171b')},uHS:{value:k.hs??1},uBeard:{value:k.beard||0},uReal:{value:real?1:0}};
  const m=new THREE.MeshStandardMaterial({roughness:.72,metalness:0});if(ENV){m.envMap=ENVS[envCur]||ENV;m.envMapIntensity=.6}PLAYER_MATS.push(m);
  if(real&&MX.chrMap){m.map=MX.chrMap;if(MX.chrNrm){m.normalMap=MX.chrNrm;m.normalScale=new THREE.Vector2(.55,.55)}}
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,U);
    sh.vertexShader='attribute float region;attribute vec3 bpos;varying vec4 vRa;varying vec4 vRb;varying vec3 vB;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRa=vec4(equal(vec4(region),vec4(0.,1.,2.,3.)));vRb=vec4(equal(vec4(region),vec4(4.,5.,6.,7.)));vB=bpos;');
    sh.fragmentShader='uniform vec3 uC[8];uniform float uStyle;uniform sampler2D uNum;uniform vec3 uNumCol;uniform vec3 uBoot;uniform float uHS;uniform float uBeard;uniform float uReal;varying vec4 vRa;varying vec4 vRb;varying vec3 vB;float rg=.75;\nfloat hn(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=rg;').replace('#include <color_fragment>',`
      int r=0;float bw=vRa.x;
      if(vRa.y>bw){bw=vRa.y;r=1;}if(vRa.z>bw){bw=vRa.z;r=2;}if(vRa.w>bw){bw=vRa.w;r=3;}
      if(vRb.x>bw){bw=vRb.x;r=4;}if(vRb.y>bw){bw=vRb.y;r=5;}if(vRb.z>bw){bw=vRb.z;r=6;}if(vRb.w>bw){bw=vRb.w;r=7;}
      vec3 c=uC[0];
      if(r==1){c=uC[1];
        if(uStyle>.5&&uStyle<1.5)c=mix(c,uC[7],step(.5,fract(vB.x/9.)));
        else if(uStyle>1.5&&uStyle<2.5)c=mix(c,uC[7],step(.5,fract(vB.y/9.)));
        else if(uStyle>2.5&&uStyle<3.5)c=mix(c,uC[7],step(0.,vB.x));
        else if(uStyle>3.5&&uStyle<4.5)c=mix(c,uC[7],mod(floor(vB.x/8.)+floor(vB.y/8.),2.));
        else if(uStyle>4.5)c=mix(c,uC[7],step(abs(vB.x),5.));
        if(vB.z<-4.&&abs(vB.x)<15.&&vB.y>106.&&vB.y<150.){vec4 t=texture2D(uNum,vec2((vB.x+15.)/30.,(vB.y-106.)/44.));c=mix(c,mix(c*.22,uNumCol,t.r),t.a);}
        else if(vB.z>5.&&abs(vB.x+8.)<4.&&vB.y>131.&&vB.y<139.){vec4 t=texture2D(uNum,vec2((vB.x+12.)/8.*.86+.07,(vB.y-131.)/8.*.62+.02));c=mix(c,mix(c*.22,uNumCol,t.r),t.a);}
      }
      else if(r==0&&vB.y>148.){rg=.5;
        if(((uHS>2.5&&uHS<3.5)||(uHS>4.5&&uHS<5.5))&&vB.z<1.5&&vB.y>151.&&abs(vB.x)<9.){c=uC[5]*(.82+.18*hn(floor(vB.xy*vec2(2.,.6))));rg=.85;}
        if(uBeard>.5&&vB.z>2.&&vB.y>153.&&abs(vB.x)<7.2){float top=uBeard>1.5?162.:160.5,bn=hn(floor(vB.xy*9.));float a=(1.-smoothstep(top-1.2,top,vB.y))*(1.-smoothstep(6.,7.2,abs(vB.x)));c=mix(c,uC[5]*.8,a*(uBeard>1.5?.85:.4)*(.7+.3*bn));}
        #ifdef USE_MAP
        if(uReal>.5){float tl=dot(texture2D(map,vMapUv).rgb,vec3(.299,.587,.114));c*=clamp(.35+.65*tl/.55,.55,1.25);}
        #endif
        if(uReal<.5&&vB.z>5.&&vB.y>158.&&vB.y<175.&&abs(vB.x)<7.){vec2 e=vec2(abs(vB.x)-3.,vB.y-168.6);float d=length(e*vec2(1.,1.6));
          if(d<.36){c=vec3(.04);rg=.15;}else if(d<.8){c=vec3(.88);rg=.2;}
          else if(abs(vB.y-170.6)<.32&&abs(abs(vB.x)-3.1)<1.4)c=uC[5]*.7;
          else if(abs(vB.y-162.8)<.35&&abs(vB.x)<2.1)c=c*.45+vec3(.12,.02,.02);}}
      else if(r==0)rg=.55;
      else if(r==5){rg=.9;float hs=hn(floor(vB.xz*vec2(3.,1.5)));
        if(uHS<.5){c=uC[0];rg=.45;}
        else if(uHS<1.5)c=uC[5]*(.85+.15*hs);
        else if(uHS<2.5)c=mix(uC[0],uC[5],.62+.1*hs);
        else if(uHS<3.5)c=uC[5]*(.82+.18*hn(floor(vB.xy*vec2(2.,.6))));
        else if(uHS<4.5)c=abs(vB.x)<2.6?uC[5]*(.85+.15*hs):mix(uC[0],uC[5],.3);
        else if(uHS<5.5)c=uC[5]*(.62+.38*step(.45,fract(vB.x*.75+sin(vB.y*.3)*.2)));
        else c=vB.y>174.5?mix(vec3(.93,.84,.58),uC[5],.18)*(.9+.1*hs):mix(uC[0],uC[5],.55);}
      else if(r==4){c=uBoot;rg=.28;if(vB.y<2.2)c=vec3(.9);}
      else if(r==2){c=uC[2];rg=.62;if(abs(abs(vB.x)-17.2)<1.1&&vB.y>70.)c=uC[7];
        if(vB.z>4.&&vB.x>3.&&vB.x<10.&&vB.y>76.&&vB.y<86.){vec4 t=texture2D(uNum,vec2((10.-vB.x)/7.*.86+.07,(vB.y-76.)/10.*.62+.02));c=mix(c,mix(c*.22,uNumCol,t.r),t.a);}}
      else if(r==3){c=uC[3];rg=.88;if(vB.y>35.6&&vB.y<37.8)c=uC[7];}
      else if(r==6){c=uC[6];rg=.6;if(abs(vB.x)<36.){c=uC[1];rg=.78;if(abs(vB.x)>33.8)c=uC[7];}
        #ifdef USE_MAP
        else if(uReal>.5)c*=clamp(.55+.45*dot(texture2D(map,vMapUv).rgb,vec3(.299,.587,.114))/.55,.7,1.15);
        #endif
      }else if(r==7){c=uC[7];rg=.7;}
      if(r==1||r==2){c*=.95+.05*sin(vB.y*.42+sin(vB.x*.17)*1.7);c*=.965+.035*hn(floor(vB.xy*vec2(5.,5.)));rg=min(rg+.06,.9);} // plis et maille du tissu
      if(uReal>.5&&r==1&&abs(vB.x)<11.){float cy=149.6-2.4*smoothstep(-2.,9.,vB.z); // encolure lisse (col en V léger)
        if(vB.y>cy+1.1){c=uC[0];rg=.55;
          #ifdef USE_MAP
          c*=clamp(.35+.65*dot(texture2D(map,vMapUv).rgb,vec3(.299,.587,.114))/.55,.55,1.25);
          #endif
        }else if(vB.y>cy){c=uC[7];rg=.7;}}
      diffuseColor.rgb=c;`).replace('#include <opaque_fragment>','outgoingLight+=vec3(.10,.11,.13)*pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),3.); // liseré de lumière : détache les joueurs de la pelouse\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey=()=>real?'mxkit3r':'mxkit3';
  return m;
}
async function gzBuf(id){const e=document.getElementById(id);if(!e)throw new Error('données absentes : '+id);
  const bin=atob(e.textContent.trim()),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
  if(!e.dataset.gz)return u8.buffer;
  if(typeof DecompressionStream==='undefined')throw new Error('navigateur trop ancien (DecompressionStream)');
  return await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}
async function mxLoad(){
  __S('décompression des joueurs');await new Promise(r=>setTimeout(r,60));const b1=await gzBuf('mxglb');__S('lecture des joueurs');await new Promise(r=>setTimeout(r,60));
  const gl=await new GLTFLoader().parseAsync(b1,'');__S('corps réalistes');await new Promise(r=>setTimeout(r,60));
  MX.scene=gl.scene;mxRegions(MX.scene);
  try{const g2=await new GLTFLoader().parseAsync(await gzBuf('chrglb'),'');MX.chr=g2.scene;mxRegions(MX.chr,true);for(const c of g2.animations)MX.clips[c.name]=c; // sprint, course, arrêt, célébrations, déception, bousculade, marche…
    MX.chr.traverse(o=>{if(o.isSkinnedMesh&&/Body/i.test(o.name)){MX.chrMap=o.material.map;MX.chrNrm=o.material.normalMap}})}catch(e){console.warn('corps',e)}
  for(const c of gl.animations)MX.clips[c.name]=c;
}
function mkModel(k){
  const real=set.body!=='mannequin'&&MX.chr,root=SkeletonUtils.clone(real?MX.chr:MX.scene),mt=mxMaterial(k,real);
  let hand=null,brow=null,head=null,neck=null;root.traverse(o=>{if(o.isSkinnedMesh){
      if(real&&/Eyes/i.test(o.name)){o.castShadow=false}
      else if(real&&/Brow/i.test(o.name)){o.material=brow||(brow=new THREE.MeshStandardMaterial({color:new THREE.Color(k.hair||'#1d140c').lerp(new THREE.Color(k.skin||'#a86b45'),.35),roughness:.9}))}
      else{o.material=mt;o.castShadow=true}o.frustumCulled=false}
    if(o.name==='mixamorigRightHand')hand=o;if(o.name==='mixamorigHead')head=o;if(o.name==='mixamorigNeck')neck=o});
  const g=new THREE.Group();g.add(root);root.scale.setScalar(.01);g.scale.setScalar(k.scale||1);if(k.sw){g.scale.x*=k.sw;g.scale.z*=k.sw}scene.add(g);
  const mixer=new THREE.AnimationMixer(root),acts={};
  for(const n of ['idle','gkIdle','jogF','jogB','jogFL','jogFR','jogBL','jogBR','strafeL','strafeR']){if(!MX.clips[n])continue;const a=mixer.clipAction(MX.clips[n]);a.play();a.enabled=false;acts[n]=a}
  const prop=new THREE.Mesh(box(9,13,1.2),mat('#ffd400',{emissive:'#ffd400',emissiveIntensity:.4}));prop.position.set(0,13,4);prop.visible=false;if(hand)hand.add(prop);
  return {g,root,mixer,acts,prop,head,neck};
}
// instants de contact (s) mesurés sur les animations
const HIT={pass:.22,shot:.18,shotRun:.48,penalty:.9,scissor:.85,header:1.3,throwIn:1.45,gkThrow:1.58,gkKick:2.12,gkDiveL:.48,gkDiveR:.43,gkDive2L:1.05,gkDive2R:.95,gkCatch:.27,gkCatchHigh:.86};
// longueur d'un cycle (2 pas) en mètres et durée naturelle, mesurées sur les pieds de chaque animation
const STR={jogF:[1.52,.833],jogB:[1.72,.8],jogFL:[1.73,.833],jogFR:[1.96,.8],jogBL:[2.08,.833],jogBR:[1.6,.733],strafeL:[2.13,.7],strafeR:[1.68,.733],gkSideL:[1.45,.533],gkSideR:[1.42,.5],run:[2.71,.733],sprint:[2.58,.533]};
const DIRS=[['jogF',0],['jogFL',45],['strafeL',90],['jogBL',135],['jogB',180],['jogBR',-135],['strafeR',-90],['jogFR',-45]];
const POSE=[];
function pose(m){
  const on=m.on||(m.on=new Set());for(const a of on)a.enabled=false;on.clear();
  for(const [n,t,w] of POSE){if(!(w>.002))continue;let a=m.acts[n];if(!a){const c=MX.clips[n];if(!c)continue;a=m.acts[n]=m.mixer.clipAction(c);a.play()}on.add(a);a.enabled=true;a.setEffectiveWeight(w);const d=a.getClip().duration;a.time=Math.min(Math.max(t,0),d-.001)}
  m.mixer.update(0);POSE.length=0;
}
const D_=n=>MX.clips[n].duration;
// regard : la tête et le cou suivent le ballon (ajouté par-dessus l'animation)
const qL=new THREE.Quaternion(),qP=new THREE.Quaternion(),qW=new THREE.Quaternion(),aY=new THREE.Vector3(0,1,0),aR=new THREE.Vector3();
function headLook(o,dt){const m=o.m;if(!m||!m.head||!m.neck)return;const b=G.ball;
  const busy=o.kA>0||o.fall>0||o.sl>=0||o.dive>0||G.state==='cel'||G.state==='replay'||(b.owner===o&&b.hands);
  let yw=0,pt=0;
  if(!busy&&G.state!=='intro'){const dx=b.x-o.x,dy=b.y-o.y,d=hyp(dx,dy);if(d>.4){let a=Math.atan2(dx,dy)-Math.atan2(o.fx,o.fy);a=Math.atan2(Math.sin(a),Math.cos(a));yw=clamp(a,-1.15,1.15)*(Math.abs(a)>2.4?0:1);pt=clamp(Math.atan2(1.55-(b.h+BR),d),-.35,.55)*.7}}
  else if(G.state==='intro')pt=-.04;
  const k=Math.min(1,dt*7);o.lkY=(o.lkY||0)+(yw-(o.lkY||0))*k;o.lkP=(o.lkP||0)+(pt-(o.lkP||0))*k;
  if(Math.abs(o.lkY)<.01&&Math.abs(o.lkP)<.01)return;
  const th=Math.atan2(o.fx,o.fy);aR.set(Math.cos(th),0,-Math.sin(th));m.g.updateMatrixWorld(true);
  for(const [bn,w] of [[m.neck,.4],[m.head,.6]]){bn.parent.getWorldQuaternion(qP);qW.setFromAxisAngle(aY,o.lkY*w);qL.setFromAxisAngle(aR,o.lkP*w);qW.multiply(qL);
    const inv=qP.clone().invert();bn.quaternion.premultiply(inv.multiply(qW).multiply(qP));bn.updateMatrixWorld(true)}}
const BLOB=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(0,0,0,.55)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
  return {geo:new THREE.PlaneGeometry(1.25,1.25).rotateX(-Math.PI/2),mat:new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false})}})();
function charAnim(o,dt,isRef){
  if(dt>0){const a=Math.atan2(o.fx,o.fy),da=Math.atan2(Math.sin(a-(o.lfa??a)),Math.cos(a-(o.lfa??a)));o.turnR=(o.turnR||0)*.85+Math.abs(da)/dt*.15;o.lfa=a}
  const m=o.m,sp=hyp(o.vx,o.vy),th=Math.atan2(o.fx,o.fy);
  if(!m.blob){m.blob=new THREE.Mesh(BLOB.geo,BLOB.mat);m.blob.position.y=.025;m.blob.renderOrder=1;m.g.add(m.blob)}m.blob.visible=!sun.castShadow;
  m.g.position.copy(W3(o.x,0,o.y));m.g.rotation.y=th;
  // virages en pleine course : demi-tour planté ou virage, le corps pivote au rythme de l'animation
  if(!isRef&&dt>0&&G.state!=='replay'&&MX.clips.turn180R){
    if(o.trn>0)o.trn-=dt;
    else{let d=th-(o.pth0??th);d=Math.atan2(Math.sin(d),Math.cos(d));o.yAcc=(o.yAcc||0)*Math.exp(-dt*5)+d;
      const a=Math.abs(o.yAcc);
      if((o.psp||0)>3.4&&a>2.3){const cut=MX.clips.cutL&&Math.random()<.5;o.trn=o.trnD=cut?.85:.62;o.trnN=cut?(o.yAcc<0?'cutR':'cutL'):(o.yAcc<0?'turn180R':'turn180L');o.trnFrom=th-o.yAcc;o.yAcc=0}
      else if((o.psp||0)>4.6&&a>1.1){o.trn=o.trnD=.42;o.trnN=o.yAcc<0?'turnRunR':'turnRunL';o.trnFrom=th-o.yAcc;o.yAcc=0}
      else if(MX.clips.turnWalk180R&&(o.psp||0)>.7&&(o.psp||0)<=3.4&&sp<3.4&&a>2.3){o.trn=o.trnD=.85;o.trnN=o.yAcc<0?'turnWalk180R':'turnWalk180L';o.trnFrom=th-o.yAcc;o.yAcc=0}
      else if(MX.clips.turnWalkL&&(o.psp||0)>.7&&(o.psp||0)<=2.8&&sp<2.8&&a>1.05){o.trn=o.trnD=.6;o.trnN=o.yAcc<0?'turnWalkR':'turnWalkL';o.trnFrom=th-o.yAcc;o.yAcc=0}}
    o.pth0=th;
    if(o.trn>0){const u=1-o.trn/o.trnD,e=u*u*(3-2*u);let dd=th-o.trnFrom;dd=Math.atan2(Math.sin(dd),Math.cos(dd));m.g.rotation.y=o.trnFrom+dd*e}}
  if(G.state!=='replay'&&sp>.25){const nc=o.nc||1.2;o.ph+=Math.PI*2*clamp(sp/(o.lc||1.8),nc*.72,nc*1.55)*dt}
  if(dt>0){let d=th-(o.pth??th);d=Math.atan2(Math.sin(d),Math.cos(d));o.pth=th;o.lean=(o.lean||0)+(clamp(-d/dt*sp*.012,-.22,.22)-(o.lean||0))*Math.min(1,dt*6);m.root.rotation.z=o.lean}
  const cyc=((o.ph/(Math.PI*2))%1+1)%1;
  // états qui prennent tout le corps
  if(!isRef){
    if(!(o.fall>0))o.fallSel=0;
    if(o.fall>0){if(!o.fallSel){o.fallSel=1;o.fallN=MX.clips.shoulderFall&&Math.random()<.5?'shoulderFall':'trip'}const e=(o.fallD||1.5)-o.fall;
      POSE.push(e<.9?(o.fallN==='shoulderFall'?['shoulderFall',.3+e*1.3,1]:['trip',.15+e*1.4,1]):['standUp',.35+(e-.9)*1.9,1]);return pose(m)}
    if(o.sl>=0){POSE.push(['slide',.2+o.sl*1.25,1]);return pose(m)}
    if(o.dive>0||(o.gk&&o.stun>0&&o.ddir)){
      if(o.dive>0&&!o.dvSel){o.dvSel=1;o.dv2=!!MX.clips.gkDive2L&&Math.random()<.5}
      const n=(o.dv2?'gkDive2':'gkDive')+(-Math.sin(th)*o.ddir>0?'L':'R');
      POSE.push([n,o.dive>0?HIT[n]+(.85-o.dive)*1.15:HIT[n]+1+(.4-Math.max(0,o.stun))*2,1]);
      if(o.dive<=0&&o.stun<=0){o.ddir=0;o.dvSel=0}return pose(m)}
    if(G.state==='cel'&&G.cel){
      if(o.celFor!==G.cel){o.celFor=G.cel;o.celN=o.t===G.cel.team?pick(['celebrate','celVictory','celFist','samba','salsa','salsa2','celFist'].filter(n=>MX.clips[n])):(Math.random()<.55||o.gk?'disappointed':(Math.random()<.5&&MX.clips.rally?'rally':''));o.celT0=G.t-rnd(0,.6)}
      const cn=o.celN;if(cn&&MX.clips[cn]&&sp<.9){POSE.push([cn,(G.t-o.celT0)%D_(cn),1]);return pose(m)}}
    if(o.thr){POSE.push(['throwIn',1.05,1]);return pose(m)}
    if(o.gkh){const n=o.ctH?'gkCatchHigh':'gkCatch';POSE.push(o.ct>=0&&o.ct<1.4?[n,HIT[n]-.1+o.ct,1]:['gkCatch',.95,1]);return pose(m)}
  }
  // geste en cours (passe, frappe, tête, feinte, relance)
  let one=0,oneN='',oneT=0;
  if(!isRef&&o.kA>0&&o.kn){oneN=o.kn;oneT=(o.kS??(HIT[oneN]??.1)-.08)+((o.kAD||.4)-o.kA);one=Math.min(1,o.kA/.22)}
  if(!isRef&&o.feint>0){oneN='feint';oneT=.32-o.feint;one=1}
  if(!isRef&&o.head>0){oneN='header';oneT=HIT.header-.3+(.85-o.head);one=Math.min(1,o.head/.15)}
  if(!isRef&&dt>0&&G.state!=='replay'){if((o.psp||0)>5.2&&sp<1.8&&!(o.stopT>0)&&MX.clips.runStop)o.stopT=.55;o.psp=sp;if(o.stopT>0)o.stopT-=dt;if(o.shv>0)o.shv-=dt}
  if(!isRef&&one===0&&o.trn>0&&MX.clips[o.trnN]){oneN=o.trnN;oneT=(1-o.trn/o.trnD)*D_(oneN)*.96;one=Math.min(1,o.trn/.08,(o.trnD-o.trn)/.06+.4)}
  if(!isRef&&dt>0&&MX.clips.walkStart&&G.state!=='replay'){if((o.psp??0)<.12&&sp>.45&&sp<2.6&&!(o.wst>0))o.wst=.55;if(o.wst>0)o.wst-=dt}
  if(!isRef&&one===0&&o.wst>0&&MX.clips.walkStart){oneN='walkStart';oneT=(1-o.wst/.55)*D_('walkStart');one=Math.min(1,o.wst/.12)*.8}
  if(!isRef&&one===0&&o.stopT>0&&MX.clips.runStop){oneN='runStop';oneT=.22+(.55-o.stopT);one=Math.min(1,o.stopT/.14)*.85}
  if(!isRef&&one===0&&o.shv>0&&MX.clips[o.shvN||'shoved']){oneN=o.shvN||'shoved';oneT=.25+(.7-o.shv)*1.1;one=Math.min(1,o.shv/.15)}
  const k=1-one;
  if(k>.001){
    // locomotion : arrêt, course dans 8 directions, sprint
    const wM=clamp((sp-.3)/1.6,0,1),gkPlay=o.gk&&G.state==='play'&&!isRef;
    const oi=o.i||0,far=!isRef&&['stop','set'].includes(G.state)&&hyp(o.x-G.ball.x,o.y-G.ball.y)>24;
    const idle=gkPlay?'gkIdle':isRef&&oi===0&&G.state==='set'&&G.sp&&G.sp.type==='fk'&&MX.clips.counting?'counting':
      G.state==='intro'&&MX.clips.lookAround&&oi%3===1?'lookAround':(G.state==='intro'||far)&&MX.clips.neckStretch&&oi%4===2?'neckStretch':(G.state==='intro'||far)&&MX.clips.armStretch&&oi%5===0?'armStretch':'idle';POSE.push([idle,(G.t+(o.i||0)*1.37)%D_(idle),(1-wM)*k]);
    if(wM>0){
      const fwd=o.vx*o.fx+o.vy*o.fy,left=o.vx*o.fy-o.vy*o.fx,ang=Math.atan2(left,fwd)*180/Math.PI;
      let LW=0,LL=0,LN=0;const acc=(n,w)=>{const r=STR[n];if(r&&w>0){LW+=w;LL+=w*r[0];LN+=w/r[1]}};
      if(gkPlay&&sp<5&&Math.abs(Math.abs(ang)-90)<45){const n=ang>0?'gkSideL':'gkSideR';POSE.push([n,cyc*D_(n),wM*k]);acc(n,1)}
      else{
        let i0=0;for(let i=0;i<8;i++){const a=DIRS[i][1],b=DIRS[(i+1)%8][1];let d=((ang-a)%360+360)%360;if(d<=45){i0=i;break}}
        const a0=DIRS[i0][1],f=(((ang-a0)%360+360)%360)/45,w0=(1-f)*wM*k,w1=f*wM*k;
        const wS=clamp((sp-5.4)/1.6,0,1)*Math.max(0,Math.cos(ang*Math.PI/180));
        const wR=MX.clips.run?clamp((sp-3)/1.3,0,1)*Math.max(0,Math.cos(ang*Math.PI/180)):0;
        if(dt>0&&G.state!=='replay')o.wph=((o.wph||0)+dt*sp/1.64)%1;
        const wW=MX.clips.walk?clamp((2.4-sp)/1,0,1)*Math.max(0,Math.cos(ang*Math.PI/180)):0;
        const push=(n,w)=>{if(n==='jogF'){if(wW>0){POSE.push(['walk',o.wph*D_('walk'),w*wW]);w*=1-wW}if(wS>0){POSE.push(['sprint',cyc*D_('sprint'),w*wS]);acc('sprint',w*wS);w*=1-wS}if(wR>0){POSE.push(['run',cyc*D_('run'),w*wR]);acc('run',w*wR);w*=1-wR}}POSE.push([n,cyc*D_(n),w]);acc(n,w)};
        push(DIRS[i0][0],w0);push(DIRS[(i0+1)%8][0],w1);
      }
      if(LW>.01&&!isRef){o.lc=LL/LW;o.nc=LN/LW}
    }
  }
  if(one>0)POSE.push([oneN,oneT,one]);
  if(!isRef&&o.react){const r=o.react,n={hips:'handsHips'}[r.n]||r.n,f=Math.min(1,r.t/.15,(r.d-r.t)/.25);
    if(f>0&&MX.clips[n]){if(n==='crouch'&&sp>.8)POSE.push(['handsHips',r.t%1,12*f*(1-one)]);else POSE.push([n,r.t%D_(n),(n==='crouch'?6:12)*f*(1-one)])}}
  if(isRef){
    m.prop.visible=false;
    if(o.i===0&&o.card&&o.card.t>0){POSE.push(['armUpR',0,12]);m.prop.visible=true;m.prop.scale.set(1,1,1);m.prop.material=mat(o.card.c==='red'?'#e11d48':'#facc15',{emissive:o.card.c==='red'?'#e11d48':'#facc15',emissiveIntensity:.5})}
    if(o.i>0){m.prop.visible=true;m.prop.scale.set(3.4,2.4,1);m.prop.material=mat('#ff5a36');if(o.up>0)POSE.push(['armUpR',0,12])}
    if(o.i===0&&G.ref&&G.ref.adv>0){G.ref.adv-=dt;POSE.push(['armsFwd',0,12])}
  }
  pose(m);
}
// geste associé à une frappe (appelé par kick)
function kickAnim(p,kind,handsBefore){
  let n='pass';
  if(kind==='throw')n='throwIn';
  else if(p.gk&&handsBefore)n=kind==='pass'?'gkThrow':'gkKick';
  else if(kind==='shot')n=G.state==='set'?'penalty':hyp(p.vx,p.vy)>4?'shotRun':'shot';
  else if(kind==='cross'||kind==='clear')n=hyp(p.vx,p.vy)>4?'shotRun':'shot';
  if(kind==='shot'&&G.volH>1.15)n='scissor';
  const start=(HIT[n]??.1)-.08;p.kn=n;p.kS=start;p.kAD=p.kA=Math.min(1.1,D_(n)-start);
}

/* =========================================================
   4. AUDIO
   ========================================================= */
let AC=null,crowdG=null,master=null;const SND={},AMB={};let surge=0,surgeT=0,celebT=0,musicG=null,noiseG=null,chantT=12;
const isAfrT=T=>T&&T.d&&(T.d.cat==='afr'||(T.d.cat==='nat'&&String(T.d.grp).startsWith('Afrique')));
// Sons du stade : ambiances en boucle (calme, chants, chants rythmés), réactions, sifflets, frappes, commentateur anglais, musique
function sndBuf(id){const e=document.getElementById('snd-'+id);if(!e)return null;const b=atob(e.textContent.trim()),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer}
function loopLayer(id,dest,g0){const buf=SND[id];if(!buf)return null;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=buf;s.loop=true;s.loopStart=.06;s.loopEnd=buf.duration-.06;g.gain.value=g0;s.connect(g).connect(dest);s.start(0,Math.random()*buf.duration*.8);return g}
function audio(){
  if(AC)return;
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=mute?0:1;master.connect(AC.destination);
    // bruit de foule de secours, le temps de décoder les vrais sons
    const n=AC.sampleRate*2,buf=AC.createBuffer(1,n,AC.sampleRate),d=buf.getChannelData(0);let l=0;
    for(let i=0;i<n;i++){l=(l+.02*(Math.random()*2-1))/1.02;d[i]=l*3.5}
    const s=AC.createBufferSource();s.buffer=buf;s.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=900;
    noiseG=AC.createGain();noiseG.gain.value=.1;s.connect(f).connect(noiseG).connect(master);s.start();
    crowdG={gain:{value:0}};
    const ids=['amb_calm','amb_chant','amb_rhythm','cheer','chance','wh_short','wh_short2','wh_long','wh_end','kick1','kick2','en_sweet','en_incred','en_amazing','en_goal','music','amb_afr','amb_ghana','chant1','chant2','chant3','cheer2','cheer3','cheer4','drumfill','music2','music3','tension'];
    Promise.all(ids.map(id=>{const ab=sndBuf(id);if(!ab)return null;return new Promise(r=>AC.decodeAudioData(ab,b=>{SND[id]=b;r()},()=>r()))})).then(()=>{
      const amb=AC.createGain();amb.gain.value=1;amb.connect(master);
      AMB.calm=loopLayer('amb_calm',amb,0);AMB.chant=loopLayer('amb_chant',amb,0);AMB.rhythm=loopLayer('amb_rhythm',amb,0);
      AMB.afr=loopLayer('amb_afr',amb,0);AMB.ghana=loopLayer('amb_ghana',amb,0);AMB.tension=loopLayer('tension',master,0);
      musicG=AC.createGain();musicG.gain.value=0;musicG.connect(master);
      const pl=['music','music2','music3'].filter(n=>SND[n]);let mi=Math.floor(Math.random()*pl.length);
      const next=()=>{const s=AC.createBufferSource();s.buffer=SND[pl[mi++%pl.length]];s.connect(musicG);s.onended=next;s.start()};if(pl.length)next();if(AMB.calm&&noiseG)noiseG.gain.setTargetAtTime(0,AC.currentTime,.5);
    });
  }catch(e){AC=null}
}
const quiet=()=>!AC||mute||(G&&G.demo);
function sfx(id,o={}){if(!AC||mute||!SND[id])return 0;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=SND[id];s.playbackRate.value=o.rate||1;g.gain.value=o.g??1;
  let node=g;if(o.pan&&AC.createStereoPanner){const pn=AC.createStereoPanner();pn.pan.value=clamp(o.pan,-1,1);g.connect(pn);node=pn}
  s.connect(g);node.connect(master);s.start(AC.currentTime+(o.delay||0));return SND[id].duration/(o.rate||1)}
function ambTick(dt){ // mixage de l'ambiance selon l'action
  if(!AC||!AMB.calm)return;const t=AC.currentTime,menu=!G||G.demo||!$('menu').hidden||!$('cupOv').hidden,
    showMusic=menu||(G&&(G.state==='intro'||G.state==='end'))||!$('end').hidden;
  surgeT-=dt;celebT-=dt;if(surgeT<0)surge+=(0-surge)*Math.min(1,dt*.8);
  const ex=typeof crowdU!=='undefined'?crowdU.x.value:.2,tense=menu?0:clamp(ex,0,1);
  const k=.35;
  AMB.calm.gain.setTargetAtTime(menu?.18:.55,t,k);
  AMB.chant.gain.setTargetAtTime(menu?.05:clamp(.12+tense*.55+surge*.5,0,1),t,k);
  AMB.rhythm.gain.setTargetAtTime(menu?0:celebT>0?.85:clamp((tense-.45)*.9,0,.35),t,.6);
  if(musicG)musicG.gain.setTargetAtTime(showMusic?.5:0,t,showMusic?.8:.4);
  // percussions africaines quand une équipe africaine joue, chants ponctuels, musique de tension sur les penaltys
  const afr=!menu&&G&&(isAfrT(G.tm[0])||isAfrT(G.tm[1]));
  if(AMB.afr){AMB.afr.gain.setTargetAtTime(afr?clamp(.22+tense*.3+(celebT>0?.3:0),0,.8):0,t,.6);AMB.ghana.gain.setTargetAtTime(afr?clamp(.12+tense*.25,0,.5):0,t,.8)}
  const pk=!menu&&G&&(G.so||(G.state==='set'&&G.sp&&G.sp.type==='pk'));if(AMB.tension)AMB.tension.gain.setTargetAtTime(pk?.42:0,t,pk?.6:.4);
  if(!menu&&G&&['play','set','cel'].includes(G.state)){chantT-=dt;if(chantT<=0){chantT=rnd(16,38);sfx(pick(['chant1','chant2','chant3']),{g:.42+tense*.25,pan:rnd(-.5,.5)})}}
}
function whistle(len,n=1){if(quiet())return;
  if(SND.wh_short){let t=0;for(let k=0;k<n;k++){const id=len>=.5?(k===n-1?'wh_end':'wh_long'):len>=.35?'wh_long':(Math.random()<.5?'wh_short':'wh_short2');t+=sfx(id,{g:.55,delay:t})*.95+.1}return}
  for(let k=0;k<n;k++){const t=AC.currentTime+k*(len+.15),o=AC.createOscillator(),lf=AC.createOscillator(),lg=AC.createGain(),g=AC.createGain();
  o.frequency.value=2900;lf.frequency.value=32;lg.gain.value=140;lf.connect(lg).connect(o.frequency);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.07,t+.02);g.gain.setValueAtTime(.07,t+len);g.gain.linearRampToValueAtTime(0,t+len+.05);
  o.connect(g).connect(master);o.start(t);lf.start(t);o.stop(t+len+.1);lf.stop(t+len+.1)}}
function thud(p,freq=650){if(quiet())return;
  if(freq===650&&SND.kick1){const pan=G&&G.ball?clamp((G.ball.x-camera.position.x-L/2)/60,-.6,.6):0;
    if(p>.6)sfx('kick1',{g:.35+p*.55,rate:rnd(.82,.95),pan});else sfx(Math.random()<.5?'kick2':'kick1',{g:.2+p*.6,rate:rnd(1,1.25),pan});return}
  const t=AC.currentTime,n=Math.floor(AC.sampleRate*.07),b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);
  const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=freq;g.gain.value=.25+p*.5;s.connect(f).connect(g).connect(master);s.start(t)}
function crowdTo(v,hold){if(!AC||mute||(G&&G.demo))return;
  surge=Math.max(surge,clamp((v-.12)*2.2,0,1));surgeT=hold;
  if(v>=.5){sfx(pick(['cheer','cheer2','cheer3','cheer4']),{g:.9});celebT=hold+7;chantT=Math.min(chantT,7);if(G&&(isAfrT(G.tm[0])||isAfrT(G.tm[1])))sfx('drumfill',{g:.75,delay:1.2})}else if(v>=.3)sfx('chance',{g:.7})}

/* =========================================================
   5. ÉTAT DU MATCH, ÉQUIPES, POSITIONS
   ========================================================= */
const att=(T,x,y)=>T.dir===1?[x,y]:[L-x,W-y];
const on=T=>T.ps.filter(p=>!p.off);
const allOn=()=>on(G.tm[0]).concat(on(G.tm[1]));
const isHumT=t=>!G.demo&&(t===0||(G.p2&&t===1)),isHum=p=>isHumT(p.t),isCtl=p=>isHum(p)&&G.C[p.t]===p;
const newStats=()=>({poss:0,shots:0,sot:0,corners:0,fouls:0,offs:0,yel:0,red:0,passes:0,passOK:0});
const hstr=s=>{let h=2166136261;for(const ch of String(s))h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0};
const BOOTS=['#111318','#f8fafc','#ef4444','#f97316','#22d3ee','#a3e635','#facc15','#3b82f6','#ec4899','#111318','#f8fafc'];
function looks(p){const h=hstr(p.name+'#'+p.num),L0=p.look||{};return {hs:L0.hs??(p.bald?0:[1,1,1,2,2,3,4,5,6][h%9]),beard:L0.beard??[0,0,0,1,1,2][(h>>4)%6],boot:L0.boot||BOOTS[(h>>8)%BOOTS.length]}}
function playerModel(p,T){
  const d=T.d;
  return mkModel({shirt:p.gk?d.gk:d.shirt,style:p.gk?'uni':d.style,shorts:p.gk?'#111827':d.shorts,socks:p.gk?'#111827':d.socks,trim:p.gk?'#e5e7eb':d.trim,skin:p.skin,hair:p.bald?p.skin:p.hair,
    hands:p.gk?'#f1f5f9':null,num:p.num,name:p.name,...looks(p),numCol:p.gk?'#fff':(cdist(d.trim,d.shirt)<.25?(lum(d.shirt)>.5?'#111':'#fff'):d.trim),scale:(p.look&&p.look.h)?p.look.h*(p.gk?1.03:1):p.gk?rnd(1.03,1.07):rnd(.94,1.05),sw:p.look&&p.look.w});
}
function mkTeam(d,dir,cpu,form,tac){
  const T={d,dir,cpu,form,tac,rel:cpu?(d.ovr>=84?'courte':['mixte','longue','courte'][Math.floor(rnd(3))]):set.rel,score:0,ps:[],bench:[],subs:0,st:newStats()},F=FORMS[form],R=roster(d.idx),used=new Set();
  for(let i=0;i<11;i++){
    const slot=F[i];let r=R.slice(0,11).find((q,k)=>!used.has(k)&&(i===0?q.grp===0:q.grp===slot[1]));
    if(!r)r=R.slice(1,11).find((q,k)=>!used.has(k+1));used.add(R.indexOf(r));
    const p={t:0,i,slot,pos:slot[0],grp:slot[1],gk:i===0,num:r.num,name:r.name,at:r.at,skin:r.skin,hair:r.hair,bald:r.bald,look:r.look||{},
      x:0,y:0,vx:0,vy:0,fx:dir,fy:0,st:1,kcd:0,tcd:0,stun:0,fall:0,slide:0,sHit:false,dive:0,ddir:0,head:0,feint:0,sl:-1,ct:-1,kA:0,run:null,runT:0,runCD:rnd(1,4),dec:0,hold:0,one:0,oneK:'',ph:rnd(6),kA:0,yel:0,off:false,cel:0};
    p.m=playerModel(p,T);T.ps.push(p);
  }
  T.bench=R.slice(11).map(r=>({...r,used:false}));
  return T;
}
function doSub(T,p,bi){
  const b=T.bench[bi];if(!b||b.used||p.off||T.subs>=5)return false;
  const out={name:p.name,num:p.num,at:p.at,skin:p.skin,hair:p.hair,bald:p.bald,look:p.look,pos:p.pos,grp:p.grp,used:true};
  Object.assign(p,{name:b.name,num:b.num,at:b.at,skin:b.skin,hair:b.hair,bald:b.bald,look:b.look||{},st:1,yel:0});
  scene.remove(p.m.g);p.m=playerModel(p,T);T.bench[bi]=out;T.subs++;
  feed(T.d.shirt,`Changement ${T.d.id} : ${b.num} ${b.name} remplace ${out.num} ${out.name}`);com('sub',{t:T.d.name,p:b.name,q:out.name},{p:1});return true;
}
function cpuSubs(){
  for(const T of G.tm){if(!T.cpu||T.subs>=5)continue;
    const tired=on(T).filter(p=>!p.gk&&p.st<.45).sort((a,c)=>a.st-c.st)[0];if(!tired)continue;
    let bi=T.bench.findIndex(b=>!b.used&&b.grp===tired.grp);if(bi<0)bi=T.bench.findIndex(b=>!b.used&&b.grp>0);
    if(bi>=0)doSub(T,tired,bi);}
}
function mkRefs(shirt){
  const k={shirt,shorts:'#111111',socks:'#111111',trim:shirt==='#111111'?'#facc15':'#111111',skin:'#e8b896',hair:'#2a1a0e',num:null};
  return [0,1,2].map(i=>({i,x:i?L/2+(i===1?-20:20):L/2-8,y:i===1?-1.3:i===2?W+1.3:W/2+12,vx:0,vy:0,fx:1,fy:0,ph:0,up:0,card:null,m:mkModel({...k,skin:['#e8b896','#a86b45','#d9a27a'][i]})}));
}
function clearMatch(){
  if(!G)return;
  for(const o of [...G.tm[0].ps,...G.tm[1].ps,...G.refs])scene.remove(o.m.g);
}
function newMatch(o={}){
  clearMatch();CM.last=0;CM.own=null;if(window.speechSynthesis)try{speechSynthesis.cancel()}catch(e){}
  const demo=!!o.demo;
  let ta=set.a,tb=set.b;if(demo){ta=Math.floor(rnd(DB.length));tb=(ta+1+Math.floor(rnd(DB.length-1)))%DB.length}
  const [dA,dB]=pickKits(ta,tb),ref=lum(dA.shirt)<.25||lum(dB.shirt)<.25||lum(dA.shorts)<.2&&lum(dB.shorts)<.2?'#facc15':'#111111';
  applyAmb(set.amb);crowdColors(dA,dB);
  if(!demo){const w=set.wx==='auto'?(Math.random()<.22?'pluie':Math.random()<.08?'neige':'clair'):set.wx;applyWeather(w)}else applyWeather('clair');
  G={demo,tm:[mkTeam(dA,1,demo,demo||set.form==='auto'?dA.form:set.form,demo?'equi':set.tac),mkTeam(dB,-1,!(set.p2==='oui'&&!demo&&set.mode==='amical'),dB.form,['equi','haut','bas'][Math.floor(rnd(3))])],refs:mkRefs(ref),
    ball:{x:L/2,y:W/2,h:0,vx:0,vy:0,vz:0,spin:0,dip:0,owner:null,hands:false,last:0,lastP:null,kid:0,roll:-1,target:null,kind:'',os:null,indirect:false,noGoal:false,taker:null,passer:null,passKid:-1,shotKid:-1},
    hel:0,half:1,len:demo?1e9:set.len*60,add:[0,0,0],stops:0,state:'play',stopT:0,after:null,kind:'',ctl:null,sp:null,
    D:demo?DIFF.pro:DIFF[set.diff],chg:{sh:0,lb:0},prevB:{},in:{mx:0,my:0,dx:0,dy:0,h:{},p:{}},press:[[],[]],chase:[null,null],mark:new Map(),
    lastOT:-1,t:0,goals:[],tr:[{m:'',t:0},{m:'',t:0}],seq:{t:-1,n:0},lastPass:null,sayT:0,pv:null,rec:[],recAcc:0,rp:null,cel:null,koTeam:Math.random()<.5?0:1,
    cam:{p:new THREE.Vector3(0,24,58),l:new THREE.Vector3(),fov:30},aim:{x:1,y:0},pk:{y:0,h:1,side:0},ref:{adv:0}};
  G.tm.forEach((T,ti)=>T.ps.forEach(p=>p.t=ti));
  // deux joueurs : chaque équipe humaine a son joueur contrôlé, ses entrées et ses jauges ; G.HT = équipe en cours de traitement
  G.p2=!demo&&set.p2==='oui'&&set.mode==='amical';G.HT=0;G.C=[null,null];G.INS=[G.in,{mx:0,my:0,dx:0,dy:0,h:{},p:{}}];G.CHG=[G.chg,{sh:0,lb:0}];
  delete G.ctl;delete G.in;delete G.chg;
  Object.defineProperty(G,'ctl',{get(){return this.C[this.HT]},set(v){this.C[this.HT]=v},configurable:true});
  Object.defineProperty(G,'in',{get(){return this.INS[this.HT]},set(v){this.INS[this.HT]=v},configurable:true});
  Object.defineProperty(G,'chg',{get(){return this.CHG[this.HT]},set(v){this.CHG[this.HT]=v},configurable:true});
  const A=G.tm[0].d,B=G.tm[1].d;
  $('nA').textContent=A.id;$('nB').textContent=B.id;$('cA').style.background=A.shirt;$('cB').style.background=B.shirt;
  $('rA').textContent=$('rB').textContent='';$('feed').innerHTML='';$('add').hidden=true;
  setPiece({type:'ko',team:G.koTeam},true);
  if(!demo){G.state='intro';G.introT=9;lineup();const box=(T)=>`<div><h3>${esc(T.d.name)} · ${T.form}</h3>${T.ps.map(p=>`<button disabled style="opacity:1">${p.num} ${esc(p.name)} <i>${esc(p.pos)}</i></button>`).join('')}</div>`;
    $('inT').textContent=`${G.tm[0].d.name} – ${G.tm[1].d.name}`;$('inP').textContent=G.comp?G.comp.label:'Les compositions';$('inL').innerHTML=box(G.tm[0])+box(G.tm[1]);ovBg('intro',G.comp&&COMP&&COMP_BG[COMP.type]||'ui_tunnel');$('intro').hidden=false;
    {const v={t:G.tm[0].d.name,o:G.tm[1].d.name,nk:G.tm[0].d.nick&&G.tm[1].d.nick?G.tm[0].d.nick:'',nko:G.tm[1].d.nick,c:''};
     if(WX.kind!=='clair')setTimeout(()=>com('wx'+WX.kind,{},{p:1,who:'c'}),9000);
     const cm=G.comp;if(cm){v.c=cm.label.split(' · ')[0];com(cm.final?'introFinal':'introComp',v,{p:2,then:'cons_intro',thenP:1,thenD:4200})}else com('intro',v,{p:2,then:'cons_intro',thenP:1,thenD:4200})}}
  if(!demo)feed('#9fb0c2',`Tirage au sort : engagement pour ${G.tm[G.koTeam].d.name}`);
}
const poss=()=>G.ball.owner?G.ball.owner.t:G.ball.last;
const spMul=p=>(.88+p.at.sp*.15)*(.84+.16*p.st)*(G.tm[p.t].cpu&&!G.demo?G.D.spd:1);
const inBox=(p,T=G.tm[p.t])=>{const [ax,ay]=att(T,p.x,p.y);return ax<PA_D&&Math.abs(ay-W/2)<PA_H};
function secondLast(T){ // x (repère d'attaque de T) de l'avant-dernier adversaire
  const xs=on(G.tm[1-T.ps[0].t]).map(q=>att(T,q.x,q.y)[0]).sort((a,b)=>b-a);return xs[1]??0;
}
function offLine(T){const [bx]=att(T,G.ball.x,G.ball.y);return Math.max(secondLast(T),bx,L/2)}
function offsidePos(q){const T=G.tm[q.t],[qx]=att(T,q.x,q.y),[bx]=att(T,G.ball.x,G.ball.y);return qx>L/2&&qx>bx+.05&&qx>secondLast(T)+.05}
function lineX(T){ // hauteur de la ligne défensive (repère de T)
  const [bx]=att(T,G.ball.x,G.ball.y),off=T.tac==='haut'?7:T.tac==='bas'?-6:0;
  const ti=G.tm.indexOf(T),push=G.tr&&G.tr[ti]&&G.tr[ti].m==='press'&&G.tr[ti].t>0||G.trig&&G.trig[ti]>0?6:0;
  return clamp(Math.min(clamp(bx-14,9,57)+off+push,bx-1.5),5,62);
}
function home(p){
  if(p.gk){const [x,y]=att(G.tm[p.t],4,W/2);return {x,y}}
  const T=G.tm[p.t],b=G.ball,[bx,by]=att(T,b.x,b.y),ps=poss()===p.t,g=p.grp;let [,,hx,hy]=p.slot;
  const off=T.tac==='haut'?5:T.tac==='bas'?-5:0;
  let x=hx+(bx-50)*[0,.5,.62,.6][g]+(ps?[0,8,10,12][g]:[0,-2,-4,-4][g])+(ps?0:off);
  if(g===1){
    if(!ps)x=lineX(T);
    else if(hy<15||hy>53)x+=6;
  }
  if(g>=2&&ps)x=Math.min(x,offLine(T)-.8+(p.osb||0));
  if(!ps&&g>=2){const lx=lineX(T);x=clamp(x,lx+(g===2?8:17),lx+(g===2?15:27))} // bloc compact : lignes espacées de 8 à 15 m, sans reculer sans raison
  if(ps&&T.rel==='courte'&&bx<24){
    if(p.pos==='DC'){x=8;hy=hy<W/2?W/2-15:hy>W/2?W/2+15:W/2}
    else if(g===1){x=Math.max(x,26)}
    else if(p.pos==='MDC'||(p.pos==='MC'&&Math.abs(hy-W/2)<8)){x=Math.min(x,22)}
  }
  x=clamp(x,g===1?5:g===2?12:20,g===1?62:g===2?90:97);
  let y=hy+(by-W/2)*(g===1?.3:.42);
  if(!ps)y+=(by-y)*(g===1?.12:.22); // coulisser vers le côté du ballon
  y=W/2+(y-W/2)*(ps?1.12:.86);
  y=clamp(y,2,W-2);
  const [wx,wy]=att(T,x,y);return {x:wx,y:wy};
}
// inertie : accélération plus forte à l'arrêt qu'en pleine course, freinage limité, virages plus larges à haute vitesse
function move(p,ux,uy,sp,dt){
  const cv=hyp(p.vx,p.vy),k=(.9+((p.at&&p.at.sp)||.7)*.2)*(G.ball.owner===p?.88:1)*(isCtl(p)?1.12:1);
  let dx=ux*sp-p.vx,dy=uy*sp-p.vy;
  if(cv<.6){const m=hyp(dx,dy),mx=11*k*dt;if(m>mx){dx*=mx/m;dy*=mx/m}}
  else{const ex=p.vx/cv,ey=p.vy/cv;let a=dx*ex+dy*ey,nx=dx-a*ex,ny=dy-a*ey;
    a=clamp(a,-13*k*dt,Math.max(1.5,9.5-.6*cv)*k*dt);const nm=hyp(nx,ny),nmx=Math.max(5.5,17-1.4*cv)*k*dt;if(nm>nmx){nx*=nmx/nm;ny*=nmx/nm}
    dx=a*ex+nx;dy=a*ey+ny}
  p.vx+=dx;p.vy+=dy}
function goTo(p,x,y,sp,dt){const dx=x-p.x,dy=y-p.y,d=hyp(dx,dy);if(d<.3)return move(p,0,0,0,dt);move(p,dx/d,dy/d,Math.min(sp,d*2.2),dt)}
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy||1,t=clamp(((px-ax)*dx+(py-ay)*dy)/l,0,1);return hyp(px-ax-t*dx,py-ay-t*dy)}
function openness(q){let o=9;for(const e of on(G.tm[1-q.t]))o=Math.min(o,dist(e,q));return o}
function landing(){ // point où le ballon retombe (h≈1)
  const b=G.ball;if(b.h<.3&&b.vz<=0)return {x:b.x+b.vx*.4,y:b.y+b.vy*.4};
  const g=9.8+b.dip,t=(b.vz+Math.sqrt(Math.max(0,b.vz*b.vz+2*g*Math.max(0,b.h-1))))/g;
  return {x:b.x+b.vx*t,y:b.y+b.vy*t};
}

/* =========================================================
   6. FRAPPES ET PASSES
   ========================================================= */
const WIND={pass:.12,shot:.15,shotRun:.24,penalty:.3,scissor:.2};
function kick(p,ux,uy,sp,vz,pw,kind,spin=0){
  const b=G.ball,T=G.tm[p.t];
  if(!G.firing&&!G.noWind&&G.state==='play'&&b.owner===p&&!b.hands&&!p.gk&&['pass','through','shot','cross','clear'].includes(kind)){
    kickAnim(p,kind,false);const w=WIND[p.kn]||.14;p.kS=(HIT[p.kn]??.1)-w;p.kAD=p.kA=Math.min(1.1,D_(p.kn)-p.kS);
    p.pend={a:[p,ux,uy,sp,vz,pw,kind,spin],t:w};return;}
  if(!G.demo&&isCtl(p))rumble(p.t,kind==='shot'?170:70,kind==='shot'?.75:.12,kind==='shot'?.5:.35);
  const handsBefore=b.hands;b.owner=null;b.hands=false;b.vx=ux*sp;b.vy=uy*sp;b.vz=vz;b.h=Math.max(b.h,.02);b.spin=spin;b.dip=0;b.kid++;b.last=p.t;b.lastP=p;b.kind=kind;if(!G.firing)b.target=null;
  p.kcd=.35;p.hold=0;if(!G.firing)kickAnim(p,kind,handsBefore);p.thr=0;thud(pw||.4);
  // photo du hors-jeu au moment de la passe
  if(G.exempt){b.os=null;G.exempt=false}
  else{const s=new Set();for(const q of on(T))if(q!==p&&!q.gk&&offsidePos(q))s.add(q);b.os=s.size?{team:p.t,set:s}:null}
  if(kind==='pass'||kind==='through'||kind==='cross'||kind==='throw'){b.passer=p;b.passKid=b.kid;T.st.passes++;
    if((kind==='pass'||kind==='through')&&!p.gk&&Math.random()<(p.grp>=2?.5:.18)&&!isCtl(p)){ // passe et va
      const [ax,ay]=att(T,p.x,p.y),[wx,wy]=att(T,clamp(ax+rnd(8,15),5,L-4),clamp(ay+rnd(-5,5),3,W-3));p.run={x:wx,y:wy};p.runT=1.9}}
  if(kind==='shot'){ // suivi pour un éventuel rebond
    for(const q of on(T)){if(q===p||q.gk||q.grp<2)continue;const [qx,qy]=att(T,q.x,q.y);if(qx>78){const [wx,wy]=att(T,L-5,clamp(qy,W/2-7,W/2+7));q.run={x:wx,y:wy};q.runT=1.3}}
    const [sx]=att(T,p.x,p.y);if(sx<80)com('longshot',{p:p.name},{p:1});else if(Math.random()<.6)com('shot',{p:p.name},{p:1})}
  if(kind==='shot'){T.st.shots++;b.shotKid=b.kid;b.shooter=p}
  if(kind==='cross'&&Math.random()<.55)com('cross',{p:p.name},{p:1});
}
function v0For(d,va){ // vitesse de départ pour que le ballon arrive à va après d mètres
  let lo=va,hi=45;for(let i=0;i<22;i++){const v=(lo+hi)/2,x=2*(v-va)-4.4*Math.log((v+2.2)/(va+2.2));if(x<d)lo=v;else hi=v}return (lo+hi)/2}
const tArrive=(v0,va)=>2*Math.log((v0+2.2)/(va+2.2));
function passGround(p,m,pt,pf=1){
  const T=G.tm[p.t];let tx,ty;
  if(pt){tx=pt.x;ty=pt.y}else{ // dans la course du receveur
    const d0=dist(p,m),va0=clamp(7+d0*.12,7,12),t0=tArrive(v0For(d0,va0),va0)+.12,lead=Math.min(1,hyp(m.vx,m.vy)/3)*(T.cpu||G.demo?.9:.75);
    tx=m.x+m.vx*t0*lead;ty=m.y+m.vy*t0*lead}
  const dx=tx-p.x,dy=ty-p.y,d=hyp(dx,dy)||1,body=(dx*p.fx+dy*p.fy)/d,spinning=(p.turnR||0)>4,awk=(body<-.3?1.45:body<.3?1.15:1)*(spinning?1.1:1);
  const va=pt?4.5:clamp(7+d*.12,7,12),v0=v0For(d,va)*pf*(awk>1.5?.92:1);
  const a=Math.atan2(dy,dx)+(Math.random()-.5)*(1-p.at.pa)*.22*(1.6-p.st*.6)*awk*(G.hp?(set.pass==='assist'?.35:.6):1);
  kick(p,Math.cos(a),Math.sin(a),clamp(v0,6,32),0,.35,pt?'through':'pass');G.ball.target=m;
}
function intercept(p,mul=1){ // premier point de la trajectoire que le joueur peut atteindre
  const b=G.ball;if(b.h>1.2||b.vz>.5)return landing();
  const v=hyp(b.vx,b.vy);if(v<.5)return {x:b.x,y:b.y};
  const ux=b.vx/v,uy=b.vy/v,spd=RUN*mul;
  for(let t=0;t<=2.6;t+=.1){const vt=(v+2.2)*Math.exp(-.5*t)-2.2;if(vt<=0)break;const s=2*(v+2.2)*(1-Math.exp(-.5*t))-2.2*t,x=b.x+ux*s,y=b.y+uy*s;if(hyp(x-p.x,y-p.y)/spd+.12<=t)return {x,y}}
  const s=2*v-4.4*Math.log((v+2.2)/2.2);return {x:b.x+ux*s,y:b.y+uy*s};
}
function passLob(p,m,c,kind='cross',pt){
  const tx=pt?pt.x:m.x+m.vx*.9,ty=pt?pt.y:m.y+m.vy*.9,dx=tx-p.x,dy=ty-p.y,d=hyp(dx,dy)||1;
  const hs=clamp(d*.55+8,11,27)*(c?.85+c*.3:1),t=d/hs,a=Math.atan2(dy,dx)+(Math.random()-.5)*(1-p.at.pa)*.18;
  kick(p,Math.cos(a),Math.sin(a),hs,4.9*t+.4,.6,kind);G.ball.target=m;
}
function through(p,m,ch){
  const T=G.tm[p.t],lead=ch===undefined?8:3+ch*11;let x,y;
  if(m.run&&m.runT>0){x=m.run.x+T.dir*(lead*.4);y=m.run.y}else{x=m.x+T.dir*lead+m.vx*.3;y=m.y+m.vy*.3}
  x=clamp(x,2,L-2);y=clamp(y,2,W-2);m.run={x,y};m.runT=2.4;passGround(p,m,{x,y});
}
function throwIn(p,m,long){
  const b=G.ball,dx=m.x+m.vx*.5-p.x,dy=m.y+m.vy*.5-p.y,d=hyp(dx,dy)||1,hs=clamp(d*.7+5,8,long?17:13),t=d/hs;
  b.h=2.1;kick(p,dx/d,dy/d,hs,(4.9*t*t-1.1)/t,.2,'throw');b.target=m;b.noGoal=true;
}
const shotKind=c=>c<.35?0:c<.8?1:2;
function shoot(p,c,aim){
  const T=G.tm[p.t],gx=T.dir===1?L+.3:-.3,ty=W/2+aim,dx=gx-p.x,dy=ty-p.y,d=hyp(dx,dy),sk=p.at.sh*(.85+.15*p.st),k=shotKind(c);
  let pr=9;for(const q of on(G.tm[1-p.t]))pr=Math.min(pr,dist(p,q));
  let ux=dx/d,uy=dy/d;const noise=(Math.random()-.5)*2*(.035+(1-sk)*.16+d*.0022+(pr<2?.05:0)+(c>.9?.04:0)),cs=Math.cos(noise),sn=Math.sin(noise);
  [ux,uy]=[ux*cs-uy*sn,ux*sn+uy*cs];
  let sp,vz,spin=0;
  if(k===0){sp=(23+c*16)*(.92+sk*.1);const t=d/sp;vz=(.25+rnd(.6)*(1.6-sk)+4.9*t*t*.55)/t}
  else if(k===1){
    sp=(20+c*9)*(.92+sk*.1);const t=d/sp,hT=.7+(c-.35)*1.6+rnd(-.5,.7)*(1.5-sk);vz=(hT+4.9*t*t)/t;
    const side=-sgn((ty-W/2)||(Math.random()-.5))*sgn(ux),nx=-uy,ny=ux,del=.11;
    ux-=side*nx*del;uy-=side*ny*del;const n=hyp(ux,uy);ux/=n;uy/=n;spin=side*2*del*sp/d;
  }else{const t=1.3+(c-.8)*2.5;sp=d/t;vz=(1.7+rnd(-.4,.6)+4.9*t*t)/t}
  kick(p,ux,uy,sp,vz,.6+c*.4,'shot',spin);
}
function header(p,kind,aim){
  const T=G.tm[p.t],b=G.ball;p.head=.85;
  if(kind==='shot'){const gx=T.dir===1?L+.3:-.3,ty=W/2+(aim??rnd(-3,3)),dx=gx-p.x,dy=ty-p.y,d=hyp(dx,dy),a=Math.atan2(dy,dx)+(Math.random()-.5)*.14;
    kick(p,Math.cos(a),Math.sin(a),rnd(13,18),rnd(-2.5,1.2)+d*.05,.5,'shot');b.h=Math.max(b.h,1.8)}
  else if(kind==='clear'){const [ax,ay]=att(T,p.x,p.y),out=ax<12&&Math.random()<.35,[tx,ty]=out?att(T,-3,ay+(ay<W/2?-8:8)):att(T,ax+20,ay+(ay<W/2?-12:12)),dx=tx-p.x,dy=ty-p.y,d=hyp(dx,dy);kick(p,dx/d,dy/d,15,5,.5,'clear')}
  else{const m=kind;const dx=m.x-p.x,dy=m.y-p.y,d=hyp(dx,dy)||1;kick(p,dx/d,dy/d,clamp(d*.8+4,6,14),2+d*.08,.4,'pass');b.target=m}
}
// risque d'interception sur la ligne de passe : un adversaire proche de la ligne, compte tenu du temps de trajet du ballon
function laneRisk(p,q){const vx=q.x-p.x,vy=q.y-p.y,d=hyp(vx,vy)||1;let r=0;
  for(const e of on(G.tm[1-p.t])){const t=((e.x-p.x)*vx+(e.y-p.y)*vy)/(d*d);if(t<.04||t>1.08)continue;
    const perp=Math.abs((e.x-p.x)*vy-(e.y-p.y)*vx)/d,reach=.85+t*d*.15;if(perp<reach)r=Math.max(r,1-perp/reach)}return r}
// receveur visé : l'écart d'angle avec le stick compte le plus (petite tolérance pour le clavier à 8 directions),
// puis la distance (le plus proche dans l'axe), puis la ligne de passe et le marquage. Pas de hasard.
function aimPick(p,dx,dy,o={}){const cone=o.cone??70;let best=null,bs=-1e9;
  for(const q of on(G.tm[p.t])){if(q===p)continue;const vx=q.x-p.x,vy=q.y-p.y,d=hyp(vx,vy);if(d<2.5||d>(o.far?62:46))continue;
    const ang=Math.acos(clamp((vx*dx+vy*dy)/d,-1,1))*57.2958;if(ang>cone)continue;
    let s=-Math.max(0,ang-9)*1.05-ang*.25-d*.3-laneRisk(p,q)*20-Math.max(0,2.2-openness(q))*2.5-(q.gk?25:0);
    if(o.want)s-=Math.abs(d-o.want)*(o.wk??.07);
    if(o.thr&&q.runT>0)s+=5;
    if(s>bs){bs=s;best=q}}
  return best}
function pickMate(p,dx,dy,far){
  {const a=aimPick(p,dx,dy,{cone:75,far});if(a)return a}
  let best=null,bs=-1e9,nb=null,nd=1e9;
  for(const q of on(G.tm[p.t])){
    if(q===p)continue;const vx=q.x-p.x,vy=q.y-p.y,d=hyp(vx,vy);
    if(!q.gk&&d<nd){nd=d;nb=q}
    if(d<3||d>(far?60:38))continue;const cs=(vx*dx+vy*dy)/d;if(cs<.35)continue;
    const s=cs*30-d*(far?.12:.45)+openness(q)*.6-(q.gk?18:0)+(far&&q.runT>0?8:0);
    if(s>bs){bs=s;best=q}
  }
  return best||nb;
}
function bestPass(p,mode){
  const T=G.tm[p.t],O=on(G.tm[1-p.t]),[pax]=att(T,p.x,p.y);let best=null,bs=-1e9;
  for(const q of on(T)){
    if(q===p||q.gk||(mode==='run'&&!(q.runT>.5))||(mode==='short'&&q.grp>2))continue;const d=dist(p,q);if(d<5||d>(mode==='long'?55:mode==='short'?30:34))continue;
    if(offsidePos(q)&&Math.random()<(mode==='run'?.6:.85)*Math.min(1,G.D.react))continue;
    let open=9,lane=9;for(const o of O){open=Math.min(open,dist(o,q));if(mode!=='long')lane=Math.min(lane,segDist(o.x,o.y,p.x,p.y,q.x,q.y))}
    if(open<1.6||lane<1.05)continue;
    const [qax]=att(T,q.x,q.y),s=(qax-pax)*.6+open*1.2-d*.06+rnd(3);
    if(s>bs){bs=s;best=q}
  }
  return best;
}

/* =========================================================
   7. LOIS DU JEU : sorties, hors-jeu, fautes, cartons, buts
   ========================================================= */
function stop(msg,t,fn,sub,kind='stop'){if(!G.demo&&minute()>55)cpuSubs();G.state='stop';G.stopT=t;G.after=fn;G.kind=kind;showMsg(msg,sub)}
function showMsg(m,sub){const e=$('msg');if(!m||G.demo){e.classList.remove('on');return}e.textContent=m;if(sub){const s=document.createElement('small');s.textContent=sub;e.appendChild(s)}e.classList.add('on')}
let sayT=0;
/* ——— Commentaire télé : un commentateur et un consultant ——— */
const VO={j:null,c:null};
function pickVoices(){try{const vs=speechSynthesis.getVoices().filter(v=>/^fr/i.test(v.lang));if(!vs.length)return;
  const fr=vs.filter(v=>/fr[-_]FR/i.test(v.lang)),a=fr.length?fr:vs,good=a.filter(v=>/natural|neural|premium|enhanced|online|google/i.test(v.name));
  const pool=good.length?good.concat(a.filter(v=>!good.includes(v))):a;
  const male=pool.filter(v=>/thomas|paul|henri|nicolas|mathieu|daniel|antoine|remy|rémy|claude|jean|male|homme/i.test(v.name));
  VO.j=male[0]||pool[0];VO.c=pool.find(v=>v!==VO.j)||vs.find(v=>v!==VO.j)||VO.j}catch(e){}}
if(window.speechSynthesis){pickVoices();speechSynthesis.onvoiceschanged=pickVoices}
const spk={p:-1,n:0};
function speak(t,o={}){
  if(set.voice!=='oui'||!window.speechSynthesis||G&&G.demo||!t)return;
  try{const pr=o.p??2,busy=speechSynthesis.speaking||speechSynthesis.pending;
    if(busy){if(o.q){if(spk.n>1)return}else if(pr>spk.p){speechSynthesis.cancel();spk.n=0}else return}
    const u=new SpeechSynthesisUtterance(t),c=o.who==='c';u.lang='fr-FR';if(c?VO.c:VO.j)u.voice=c?VO.c:VO.j;
    u.rate=o.ex?1.18:c?.98:1.08;u.pitch=o.ex?1.15:c?(VO.c===VO.j?.8:.95):1.02;
    spk.p=Math.max(spk.p,pr);spk.n++;u.onend=u.onerror=()=>{spk.n=Math.max(0,spk.n-1);if(!spk.n)spk.p=-1};speechSynthesis.speak(u)}catch(e){}}
function sayTxt(t,force,who){if(!G||G.demo)return;if(!force&&G.t-G.sayT<1.4)return;G.sayT=G.t;const e=$('say');e.textContent=t;e.classList.toggle('cons',who==='c');e.classList.add('on');sayT=who==='c'?3.4:2.6}
function say(t,force){sayTxt(t,force);if(force)speak(t)}
const CL={
 intro:['Bonsoir à tous et bienvenue pour ce {t} – {o} ! Les tribunes sont pleines, l’ambiance est électrique.','Bienvenue pour ce choc entre {t} et {o}, les deux équipes sont prêtes à en découdre.','Quelle soirée en perspective ! {t} reçoit {o}, et le stade est déjà en fusion.'],
 wxpluie:['La pluie tombe sur la pelouse, le ballon va fuser, attention aux glissades.','Terrain gorgé d’eau ce soir, les gardiens vont souffrir.'],
 wxneige:['Il neige ! Le ballon orange est de sortie, quel décor !','Conditions hivernales, la neige va ralentir le ballon.'],
 cons_intro:['{t} aura sûrement le ballon, mais attention aux contres de {o}.','Les deux équipes se connaissent bien, ça va se jouer sur des détails.','Il faudra être efficace, les occasions seront rares ce soir.','Le premier but sera très important dans ce genre de match.'],
 kickoff:['Coup d’envoi donné, c’est parti !','L’arbitre siffle le début de la rencontre !','Et c’est parti pour quatre-vingt-dix minutes de football !'],
 goal_first:['{p} ouvre le score pour {t} !','Le premier but est signé {p} !','{t} débloque la situation, but de {p} !'],
 goal_lead:['{p} redonne l’avantage à {t} !','{t} repasse devant grâce à {p} !'],
 goal_eq:['{p} égalise ! Tout est à refaire, {s} !','Et {p} remet les deux équipes à égalité !','Égalisation de {t} ! {p} !'],
 goal_double:['{p} double la mise ! {s} !','{t} fait le break, but de {p} !'],
 goal_more:['{p} enfonce le clou, {s} !','Ça tourne à la démonstration, {p} y va de son but !'],
 goal_red:['{p} réduit l’écart ! {s}, le match est relancé !','{t} revient dans le match grâce à {p} !'],
 goal_og:['Contre son camp de {p} ! Le cauchemar pour {o} !','Oh non… {p} trompe son propre gardien !'],
 brace:['C’est son doublé !','Et de deux pour {p} !'],hat:['Coup du chapeau ! Un triplé pour {p} !'],
 late:['À la {m}, c’est peut-être le but de la victoire !','Si tard dans le match… incroyable !'],
 early:['Même pas cinq minutes de jeu !','Quel début de match !'],
 cons_goal:['Regardez l’appel, c’est parfaitement senti.','Le gardien ne peut rien, c’est imparable.','Quel sang-froid devant le but.','La défense a été prise dans son dos, trop facile.','Il fallait la mettre au fond, et il ne tremble pas.','C’est l’action collective parfaite, bravo.'],
 cons_goal_og:['Ça arrive, c’est cruel pour lui.','Il voulait bien faire, il dévie dans ses propres filets.'],
 miss_high:['{p} tente… au-dessus !','Trop enlevé, {p} a voulu trop bien faire.','La frappe de {p} passe au-dessus de la barre.'],
 miss_wide:['{p}… à côté !','Ça passe à côté du poteau de {gk} !','{p} manque le cadre.','Pas cadré pour {p}.'],
 cons_miss:['Il doit cadrer celle-là.','Il avait un partenaire démarqué, il pouvait mieux faire.','Le geste était là, il manque la précision.','C’est une bonne intention, ça viendra.'],
 save:['{gk} est là !','Arrêt de {gk}.','Bien capté par {gk}.','{gk} s’interpose sans difficulté.'],
 parry:['Quelle parade de {gk} !','{gk} sort le grand jeu !','Détournée par {gk} !','Énorme réflexe de {gk} !'],
 cons_save:['Il a parfaitement fermé son angle.','Il était bien placé, rien à dire.','Une main ferme, du très grand gardien.'],
 post:['Le poteau ! {p} n’a pas de chance !','Sur le montant ! Ça passe tout près !','La barre ! Le stade retient son souffle !'],
 longshot:['{p} tente de loin…','Frappe lointaine de {p} !','{p} arme à vingt-cinq mètres…'],
 shot:['{p} frappe !','Tir de {p} !','{p} déclenche !','{p}, la frappe !'],
 header:['Tête de {p} !','{p} s’élève !','Coup de tête de {p} !'],
 cross:['{p} centre…','Centre de {p} !','{p} envoie dans la surface…'],
 onetwo:['Superbe une-deux entre {q} et {p} !','Le une-deux, et {p} s’échappe !'],
 keep:['{t} fait tourner, patience dans la construction.','Belle circulation de balle de {t}.','{t} confisque le ballon, {o} court après.'],
 offside:['Le drapeau se lève, {p} est hors-jeu.','Hors-jeu de {p}, de très peu.','{p} est parti trop tôt.'],
 cons_off:['C’était millimétré, bien vu par l’assistant.','Il doit mieux surveiller la ligne.'],
 adv:['L’arbitre laisse l’avantage, bien vu.','Il y avait faute, mais l’avantage est donné.'],
 foul:['Faute de {f} sur {p}.','{f} accroche {p}, coup franc.','Coup de sifflet, {f} est sanctionné.'],
 fk:['Coup franc très intéressant pour {t}.','Coup franc bien placé, attention !','Position idéale pour un tireur de coup franc.'],
 yellow:['Carton jaune pour {f}.','{f} est averti, c’était inévitable.','L’arbitre sort le jaune pour {f}.'],
 red:['Carton rouge ! {f} est expulsé !','C’est l’expulsion pour {f} ! {o} va devoir finir à dix.'],
 cons_card:['Il arrive beaucoup trop tard, l’arbitre n’avait pas le choix.','Il devra faire attention désormais.','Un tacle bien trop appuyé.'],
 pen:['Penalty ! L’arbitre désigne le point de penalty !','Penalty pour {t} ! Énorme occasion !'],
 cons_pen:['Il n’y a pas de discussion, il le fauche.','C’est léger… mais l’arbitre a sifflé.'],
 corner:['Corner pour {t}.','Ce sera un corner.','Le ballon est dévié, corner pour {t}.'],
 counter:['Contre-attaque de {t} !','Ça part très vite pour {t} !','Récupération, et {t} part en contre !'],
 tackle:['Beau tacle de {p} !','{p} récupère proprement.','Bien vu de {p}, ballon récupéré.'],
 dribble:['{p} élimine son adversaire !','Le crochet de {p} !','Quel geste technique de {p} !'],
 sub:['Changement pour {t} : {p} entre à la place de {q}.','{q} cède sa place à {p} côté {t}.'],
 added:['Le quatrième arbitre annonce {n} de temps additionnel.','Il y aura {n} de temps additionnel.'],
 ht:['C’est la mi-temps, {s}.','L’arbitre renvoie les acteurs aux vestiaires, {s}.'],
 cons_ht:['Une première période plutôt équilibrée, il faudra plus de prise de risque.','On attend plus de folie en seconde période.','Le coach aura des choses à dire dans le vestiaire.'],
 sh:['Les deux équipes sont de retour, place à la seconde période !','C’est reparti pour la deuxième mi-temps !'],
 ft:['C’est terminé ! {s}.','Coup de sifflet final ! {s}.'],
 cons_ft:['Un résultat logique au vu de la physionomie du match.','Quel match ! On s’est régalés.','Il faudra vite digérer et passer à la suite.'],
 champ:['C’est fini ! {t} remporte la {c} ! Quelle fête !','Le coup de sifflet final retentit, {t} est sacré ! La {c} est à eux !'],
 champN:['Les {nk} sont sur le toit de l’Afrique ! {t} remporte la {c} !'],
 introComp:['Bienvenue pour ce match de {c}. {t} contre {o}, l’enjeu est énorme ce soir !','Grand rendez-vous ce soir : {c}, {t} face à {o} !'],
 introCompN:['Bienvenue pour ce match de {c} ! Les {nk} face aux {nko}, quelle affiche !','Les {nk} contre les {nko} : place à la {c} !'],
 introFinal:['C’est la finale ! {t} et {o} se disputent la {c}. L’Afrique entière nous regarde !'],
 goal_firstN:['{p} ouvre le score, les {nk} exultent !'],goal_leadN:['{p} ! Les {nk} repassent devant !'],goal_eqN:['{p} égalise ! Les {nk} sont de retour !'],
 counterN:['Contre-attaque des {nk} !','Ça part très vite pour les {nk} !'],
 calmPossN:['Les {nk} ont clairement le contrôle du ballon.','Les {nk} monopolisent le ballon.'],
 pbpN:['{p}, pour les {nk}.'],
 pbp:['{p}.','{p}…','{p} contrôle.','Ballon pour {p}.','{p} pour {t}.'],
 pbpAtt:['{p} s’approche de la surface…','{p} accélère…','{p}, dans le camp adverse.','{p} cherche la solution…'],
 pbpBox:['{p} dans la surface !','Attention, {p} !','{p}, en position de frappe !'],
 calmScore:['Toujours {s} à la {m}.','On joue la {m}, {s}.'],
 calmPoss:['{t} a clairement le contrôle du ballon dans ce match.','{t} domine la possession pour le moment.'],
 calmShots:['Déjà {n} tirs pour {t}.','{t} multiplie les tentatives, {n} tirs déjà.'],
 calmLate:['Plus que quelques minutes à jouer, {s}.','On entre dans les dernières minutes, {s}.'],
};
const CM={last:-99,own:null,used:{}};
function scoreTxt(){if(!G)return '';const [A,B]=G.tm,a=A.score,b=B.score;if(a===b)return a===0?'toujours zéro à zéro':`${a} partout`;
  return `${Math.max(a,b)} à ${Math.min(a,b)} pour ${(a>b?A:B).d.name}`}
const minTxt=()=>`${Math.min(120,Math.floor(minute())+1)}e minute`;
function line(k,v){const a=CL[k];if(!a)return '';let i=Math.floor(Math.random()*a.length);if(a.length>1&&CM.used[k]===i)i=(i+1)%a.length;CM.used[k]=i;
  return a[i].replace(/\{(\w+)\}/g,(m,x)=>v[x]??'')}
function com(k,v={},o={}){
  if(!G||G.demo)return;if(v.nk&&CL[k+'N']&&Math.random()<.5)k+='N';const base={s:scoreTxt(),m:minTxt(),...v},t=(o.pre||'')+line(k,base)+(o.post?' '+line(o.post,base):'');if(!t.trim())return;
  CM.last=G.t;sayTxt(t,(o.p??1)>=2);if(!o.silent)speak(t,o);
  if(o.then&&Math.random()<(o.thenP??.55)){const t2=line(o.then,base);if(t2)setTimeout(()=>{if(!G||G.demo)return;sayTxt(t2,1,'c');speak(t2,{who:'c',q:1,p:o.p})},o.thenD??2400)}
}
const gkName=t=>(on(G.tm[t]).find(q=>q.gk)||{name:'le gardien'}).name;
function goalCom(T,sc,lp,og){
  const a=T.score,b=G.tm[1-sc].score,O=G.tm[1-sc],v={p:lp?lp.name:'',t:T.d.name,o:O.d.name,nk:og?'':T.d.nick},mn=minute();
  let k=og?'goal_og':a===1&&b===0?'goal_first':a===b?'goal_eq':a===b+1?'goal_lead':a===b+2?'goal_double':a>b?'goal_more':'goal_red';
  const n=og?0:G.goals.filter(g=>g.t===sc&&g.name===lp.name).length;
  const post=n===3?'hat':n===2?'brace':mn>84&&Math.abs(a-b)<=1?'late':mn<5?'early':'';
  // exclamation TV en anglais sur les beaux buts (frappe lointaine, volée, but tardif) ou de temps en temps
  const sh=G.ball.shooter,far=sh&&!og?Math.abs((T.dir===1?L:0)-sh.x)>20:false,en=set.exc==='oui'&&!og&&(far||G.volH>.6||post==='late'||Math.random()<.35)&&SND.en_sweet;
  if(en){sfx(pick(far?['en_amazing','en_sweet']:['en_sweet','en_incred','en_amazing']),{g:1,delay:.35});if(window.speechSynthesis)try{speechSynthesis.cancel()}catch(e){}}
  com(k,v,{p:5,ex:1,pre:'But ! But ! ',post,silent:en,then:og?'cons_goal_og':'cons_goal',thenP:en?1:.85,thenD:en?5200:3600});
}
function calmCom(){const [A,B]=G.tm,mn=minute(),r=Math.random(),pa=A.st.poss||0,pb=B.st.poss||0;
  if(mn>82&&mn<90)return com('calmLate',{},{p:0});
  if(r<.35&&pa+pb>60&&Math.abs(pa-pb)/(pa+pb)>.16)return com('calmPoss',{t:(pa>pb?A:B).d.name,nk:(pa>pb?A:B).d.nick},{p:0,who:'c'});
  const T=A.st.shots>=B.st.shots?A:B;if(r<.65&&T.st.shots>=4)return com('calmShots',{t:T.d.name,n:T.st.shots},{p:0,who:'c'});
  com('calmScore',{},{p:0})}
const pick=a=>a[Math.floor(Math.random()*a.length)];
let flashT=0;function flash(t){if(G.demo||G.state!=='play')return;showMsg(t);flashT=1}
function feed(col,txt){
  if(G&&G.demo)return;const f=$('feed'),d=document.createElement('div'),i=document.createElement('i');i.style.background=col;d.append(i,txt);f.prepend(d);
  while(f.children.length>4)f.lastChild.remove();setTimeout(()=>d.remove(),9000);
}
const minute=()=>(G.half-1)*45+G.hel/(G.len/2)*45;
function clockText(){const m=minute(),base=G.half*45;return m>=base?`${base}+${Math.min(G.add[G.half],Math.floor(m-base)+1)}'`:`${Math.floor(m)+1}'`}
function react(p,n,d){if(!p||p.off)return;p.react={n,t:0,d}}
const near=(T,x,y,r)=>on(T).filter(q=>hyp(q.x-x,q.y-y)<r);
function onTouch(p){ // premier contact d'un joueur avec le ballon
  const b=G.ball;
  if(b.os){
    if(b.os.set.has(p)){callOffside(p);return false}
    b.os=null;
  }
  if(b.taker&&p!==b.taker){b.indirect=false;b.noGoal=false;b.taker=null}
  if(b.passKid===b.kid&&b.passer){
    if(p.t===b.passer.t&&p!==b.passer){G.tm[p.t].st.passOK++;
      const lp=G.lastPass;if(lp&&lp.from===p&&lp.to===b.passer&&G.t-lp.t<3.5)com('onetwo',{p:p.name,q:b.passer?b.passer.name:''},{p:1});
      G.lastPass={from:b.passer,to:p,t:G.t};
      if(G.seq.t!==p.t)G.seq={t:p.t,n:0};G.seq.n++;
      if(G.seq.n===6||G.seq.n===11)com('keep',{t:G.tm[p.t].d.name,o:G.tm[1-p.t].d.name},{p:0,who:G.seq.n===11?'c':'j'});
      }
    b.passKid=-1}
  b.last=p.t;b.lastP=p;return true;
}
function callOffside(q){
  const T=G.tm[q.t];T.st.offs++;whistle(.35);
  const ar=G.refs[q.x<L/2?1:2];ar.up=2.2;react(q,MX.clips.argue?pick(['argue','argue2','protest']):'protest',1.8);
  on(G.tm[1-q.t]).filter(o=>!o.gk).sort((a,c)=>dist(a,q)-dist(c,q)).slice(0,2).forEach(o=>react(o,'appeal',1.4));com('offside',{p:q.name},{p:2,then:'cons_off',thenP:.3});
  feed('#ffd400',`Hors-jeu · ${q.num} ${q.name}`);
  G.ball.owner=null;
  stop('Hors-jeu',1.3,()=>setPiece({type:'fk',team:1-q.t,x:q.x,y:q.y,indirect:true}),`${q.name} (${T.d.id})`);
}
function checkOut(){
  const b=G.ball;if(b.owner||G.state!=='play')return;
  if(G.so&&(b.x<-BR||b.x>L+BR||b.y<-BR||b.y>W+BR)){if(!(Math.abs(b.y-W/2)<GW/2&&b.h<GH))return soResult(false)}
  if(b.x<-BR||b.x>L+BR){
    const side=b.x>L?1:-1,def=G.tm.findIndex(T=>T.dir===-side);
    if(Math.abs(b.y-W/2)<GW/2&&b.h<GH){
      if(b.noGoal||b.indirect){feed('#9fb0c2',b.noGoal?'But refusé : touche directe':'But refusé : coup franc indirect');return setPiece({type:'gk',team:def,side:b.y<W/2?-1:1},false,'Six mètres')}
      return goal(side);
    }
    if(b.kind==='shot'&&b.last!==def&&b.lastP){react(b.lastP,'handsHead',1.9);crowdTo(.32,1.2);
      for(const q of near(G.tm[b.last],b.lastP.x,b.lastP.y,22))if(q!==b.lastP&&!q.gk&&Math.random()<.45)react(q,Math.random()<.5?'handsHead':'clap',1.3);
      com(b.h>GH-.2?'miss_high':'miss_wide',{p:b.lastP.name,gk:gkName(def)},{p:3,then:'cons_miss',thenP:.45})}
    if(b.last===def){G.tm[1-def].st.corners++;com('corner',{t:G.tm[1-def].d.name},{p:1});return setPiece({type:'corner',team:1-def,x:side===1?L-.4:.4,y:b.y<W/2?.4:W-.4},false,'Corner')}
    return setPiece({type:'gk',team:def,side:b.y<W/2?-1:1},false,'Six mètres');
  }
  if(b.y<-BR||b.y>W+BR)setPiece({type:'throw',team:1-b.last,x:clamp(b.x,1,L-1),y:b.y<0?0:W},false,'Touche');
}
function goal(side){
  G.lastGoalT=G.t;if(!G.demo){rumble(0,450,.9,.9);if(G.p2)rumble(1,450,.9,.9)}
  if(G.so)return soResult(true);
  const sc=G.tm.findIndex(T=>T.dir===side),T=G.tm[sc],sh=G.ball.shooter;let lp=G.ball.lastP;
  if(lp&&lp.t!==sc&&lp.gk&&sh&&sh.t===sc&&!sh.off)lp=sh; // parade qui finit au fond : but pour le tireur
  const og=!lp||lp.t!==sc;
  T.score++;if(G.ball.shotKid===G.ball.kid)T.st.sot++;
  crowdTo(.6,3);whistle(.25);nets[side===1?1:0].shake=1;
  const who=og?`${lp?lp.name:'?'} (c.s.c.)`:`${lp.num} · ${lp.name}`;
  G.goals.push({t:sc,min:clockText(),name:og?`${lp?lp.name:'?'} (csc)`:lp.name});
  feed(T.d.shirt,`But ! ${who} · ${clockText()}`);goalCom(T,sc,lp,og);
  G.state='cel';G.cel={t:G.demo?1.5:3.2,scorer:og?on(T).filter(q=>!q.gk).sort((a,c)=>dist(a,G.ball)-dist(c,G.ball))[0]:lp,team:sc,rec:.8};
  showMsg(sc===0&&!G.demo?'BUUUT !':`But ${T.d.id}`,who);
  for(const q of near(G.tm[1-sc],G.ball.x,G.ball.y,38))react(q,q.gk||Math.random()<.3?'crouch':'hips',3.4);
}
function callFoul(f,v,how){
  const T=G.tm[f.t],V=G.tm[v.t],b=G.ball;T.st.fouls++;
  // carton ?
  const [vx]=att(V,v.x,v.y),guards=on(T).filter(q=>!q.gk&&att(V,q.x,q.y)[0]>vx).length;
  const dogso=vx>70&&guards===0&&Math.abs(v.y-W/2)<24&&(poss()===v.t||b.owner===v);
  let card=null;
  if(dogso&&!f.gk)card='red';
  else if(Math.random()<(how==='slideBack'?.7:how==='slide'?.25:how==='back'?.35:.08)*G.D.foul)card='yel';
  // avantage : l'équipe fautée garde le ballon dans le camp adverse
  if(!card&&b.owner&&b.owner.t===v.t&&vx>48){com('adv',{},{p:1});if(b.owner===v){v.stun=.25;v.shv=.7;v.shvN=MX.clips.hitSide?'hitSide':'shoved'}else{v.fall=v.fallD=1.5;v.stun=1.5}flash('Avantage !');feed('#9fb0c2',`Avantage · faute de ${f.name}`);G.ref.adv=1.2;return}
  v.fall=v.fallD=1.5;v.stun=1.5;
  whistle(.4);
  b.owner=null;
  const inPA=inBox(v,T)&&Math.abs(att(T,v.x,v.y)[1]-W/2)<PA_H;
  if(card)giveCard(f,card);
  react(f,MX.clips.argue?pick(['argue','argue2','protest']):'protest',card?2.8:2);near(V,v.x,v.y,16).filter(q=>q!==v&&!q.gk).slice(0,2).forEach(q=>react(q,'appeal',1.5));
  if(card)com(card==='red'?'red':'yellow',{f:f.name,o:T.d.name},{p:card==='red'?4:2,then:'cons_card',thenP:.5});
  {const [fx]=att(V,v.x,v.y);if(inPA)com('pen',{t:V.d.name},{p:4,then:'cons_pen',thenP:.5});else if(!card){if(fx>72)com('fk',{t:V.d.name},{p:1});else if(Math.random()<.45)com('foul',{f:f.name,p:v.name},{p:1})}}
  feed('#9fb0c2',`Faute de ${f.num} ${f.name}`);
  stop(inPA?'Penalty !':'Faute',1.6,()=>setPiece(inPA?{type:'pk',team:v.t,victim:v}:{type:'fk',team:v.t,x:v.x,y:v.y}),`${f.name} (${T.d.id})`);
  if(inPA)crowdTo(.4,2);
}
function giveCard(p,c){
  const T=G.tm[p.t];G.refs[0].card={c,t:2};
  if(c==='yel'){p.yel++;T.st.yel++;if(p.yel>=2){feed('#facc15',`2e jaune · ${p.name}`);c='red'}else{feed('#facc15',`Carton jaune · ${p.num} ${p.name}`);return}}
  T.st.red++;feed('#e11d48',`Carton rouge · ${p.num} ${p.name}`);
  G.refs[0].card={c:'red',t:2};
  setTimeout(()=>{p.off=true;p.m.g.visible=false;G.C.forEach((c,i)=>{if(c===p)G.C[i]=null});if(G.ball.owner===p)G.ball.owner=null;
    $(p.t?'rB':'rA').innerHTML='<u></u>'.repeat(T.st.red)},1500);
}
function tackle(p,o,pr){
  p.tcd=.8;p.kn='pass';p.kAD=p.kA=.35;if(o.gk&&G.ball.hands)return;
  const vx=p.x-o.x,vy=p.y-o.y,n=hyp(vx,vy)||1,behind=(o.fx*vx+o.fy*vy)/n<-.45,loose=hyp(G.ball.x-o.x,G.ball.y-o.y)>.75?1.35:1; // ballon décollé du pied : plus facile à prendre
  if(Math.random()<pr*(.75+p.at.df*.35)*(1.1-o.at.sp*.2)*(behind?.5:1)*loose){
    const b=G.ball;if(!onTouch(p))return;b.owner=p;b.target=null;o.stun=.5;o.kcd=.6;o.shv=.7;o.shvN=MX.clips.getHit&&Math.random()<.35?'getHit':'shoved';p.run=null;if(isHum(p))G.C[p.t]=p;thud(.3);if(Math.random()<.4)com('tackle',{p:p.name},{p:1});
  }else{
    p.stun=.35;
    if(Math.random()<(.08+(behind?.3:0))*G.D.foul)callFoul(p,o,behind?'back':'std');
  }
}
function swCand(excl){const b=G.ball,l=b.owner||landing();let best=null,bd=1e9;
  for(const q of on(G.tm[G.HT])){if(q.gk||q===G.ctl||(excl&&excl.includes(q)))continue;const d=hyp(q.x-l.x,q.y-l.y);if(d<bd){bd=d;best=q}}return best}
function switchCtl(incl,dir,manual){
  const c=G.ctl;
  if(dir&&c){let best=null,bd=1e9;for(const q of on(G.tm[G.HT])){if(q.gk||q===c)continue;const dx=q.x-c.x,dy=q.y-c.y,d=hyp(dx,dy)||1,cs=(dx*dir.x+dy*dir.y)/d;if(cs<.5)continue;const sc=d*(1.7-cs);if(sc<bd){bd=sc;best=q}}
    if(best){G.ctl=best;G.swHist=[best];G.swT=G.t;return}}
  const cyc=manual&&G.swT!=null&&G.t-G.swT<.9&&G.swHist;if(manual)G.swT=G.t;if(!cyc)G.swHist=[];
  let best=null;if(incl){const b=G.ball,l=b.owner||landing();let bd=1e9;for(const q of on(G.tm[G.HT])){if(q.gk)continue;const d=hyp(q.x-l.x,q.y-l.y);if(d<bd){bd=d;best=q}}}
  else best=swCand(cyc?G.swHist:null)||swCand(null);
  if(best){G.ctl=best;G.swHist.push(best)}
}

/* =========================================================
   8. COUPS DE PIED ARRÊTÉS
   ========================================================= */
function cut(fn){ // fondu au noir puis mise en place
  const f=$('fade');if(G.demo){fn();return}
  f.classList.add('on');G.state='cut';setTimeout(()=>{fn();setTimeout(()=>f.classList.remove('on'),60)},260);
}
function setPiece(sp,instant,msg){
  if(msg&&!instant){whistle(.3);G.ball.owner=null;stop(msg,.9,()=>setPiece(sp,false));return}
  const go=()=>arrange(sp);instant?go():cut(go);
}
function place(p,x,y,fx,fy){Object.assign(p,{thr:0,sl:-1,kA:0,pend:null,x:clamp(x,-3,L+3),y:clamp(y,-3,W+3),vx:0,vy:0,stun:0,fall:0,slide:0,dive:0,run:null,runT:0,head:0});if(fx!==undefined){const n=hyp(fx,fy)||1;p.fx=fx/n;p.fy=fy/n}}
function arrange(sp){
  const b=G.ball,A=G.tm[sp.team],D=G.tm[1-sp.team];
  Object.assign(b,{shooter:null,vx:0,vy:0,vz:0,h:0,spin:0,dip:0,owner:null,hands:false,target:null,os:null,indirect:!!sp.indirect,noGoal:false,taker:null,last:sp.team,kind:''});
  let taker;
  const gxA=A.dir===1?L:0; // but attaqué par A
  if(sp.type==='ko'){
    b.x=L/2;b.y=W/2;
    for(const T of G.tm)for(const p of on(T)){let [,,hx,hy]=p.slot;let kx=Math.min(hx*.72+2,49.5),ky=hy;
      if(T!==A&&hyp(kx-L/2,ky-W/2)<CIRC+.6){const a=Math.atan2(ky-W/2,kx-L/2);kx=L/2+Math.cos(a)*(CIRC+.8);ky=W/2+Math.sin(a)*(CIRC+.8)}
      const [x,y]=att(T,kx,ky);place(p,x,y,T.dir,0)}
    const sts=on(A).filter(p=>p.grp===3).sort((a,c)=>Math.abs(a.slot[3]-W/2)-Math.abs(c.slot[3]-W/2));
    taker=sts[0]||on(A).filter(p=>!p.gk)[0];
    const mate=sts[1]||on(A).filter(p=>p.grp===2)[0];
    let [x,y]=att(A,L/2-.45,W/2);place(taker,x,y,A.dir,0);
    if(mate){[x,y]=att(A,L/2-1.5,W/2+4);place(mate,x,y,A.dir,-.3)}
  }else{
    // positions de base autour du ballon
    if(sp.type==='gk'){const [x,y]=att(D,0,0);b.x=A.dir===1?GA_D:L-GA_D;b.y=W/2+sp.side*5}
    else if(sp.type==='pk'){b.x=A.dir===1?L-SPOT:SPOT;b.y=W/2}
    else{b.x=sp.x;b.y=sp.y}
    b.last=sp.team;
    for(const T of G.tm)for(const p of on(T)){const h=home(p);place(p,h.x,h.y)}
    // tireur
    const cands=on(A).filter(p=>!p.gk);
    if(sp.type==='gk')taker=A.ps[0];
    else if(sp.type==='pk')taker=sp.kicker&&!sp.kicker.off?sp.kicker:cands.filter(p=>p.grp===3)[0]||cands[0];
    else taker=cands.sort((a,c)=>dist(a,b)-dist(c,b))[0];
    const tx=gxA-b.x,ty=W/2-b.y,tn=hyp(tx,ty)||1;
    if(sp.type==='throw'){const into=b.y<1?1:-1;place(taker,b.x,b.y-into*.25,0,into);taker.thr=1}
    else if(sp.type==='corner'){place(taker,b.x+(b.x<1?-.8:.8),b.y+(b.y<1?-.8:.8),tx,ty)}
    else if(sp.type==='gk'){place(taker,b.x-A.dir*1.2,b.y,A.dir,0)}
    else place(taker,b.x-tx/tn*1.2,b.y-ty/tn*1.2,tx,ty);
    // zones spéciales
    const [bax]=att(A,b.x,b.y),dG=hyp(gxA-b.x,W/2-b.y);
    const boxSpots=[[95,W/2-3],[99,W/2+3.5],[93,W/2+6],[100,W/2-6],[89,W/2]];
    if(sp.type==='corner'||(sp.type==='fk'&&bax>62)){
      const runners=on(A).filter(p=>p!==taker&&!p.gk).sort((a,c)=>c.grp-a.grp||(a.slot[0]==='DC'?-1:1)).slice(0,5);
      runners.forEach((p,k)=>{let [sx,sy]=boxSpots[k];if(sp.type==='fk'){sx=Math.min(sx,offLine(A)-.6)}const [x,y]=att(A,sx,sy+rnd(-1,1));place(p,x,y)});
      const defs=on(D).filter(p=>!p.gk);
      for(const r of runners){const d=defs.filter(q=>!q.mk).sort((a,c)=>dist(a,r)-dist(c,r))[0];if(!d)continue;d.mk=1;const gx=D.dir===1?0:L;place(d,r.x+(gx-r.x)*.06,r.y+(W/2-r.y)*.04+rnd(-.4,.4))}
      defs.forEach(q=>delete q.mk);
    }
    if(sp.type==='fk'&&dG<33&&Math.abs(b.y-W/2)<26&&!sp.indirect||(sp.type==='fk'&&sp.indirect&&dG<24)){ // mur
      const n=dG<20?5:dG<26?4:3,ux=tx/tn,uy=ty/tn,cx=b.x+ux*CIRC,cy=b.y+uy*CIRC,px=-uy,py=ux,shift=sgn((b.y-W/2)*A.dir||1)*.3;
      const wall=on(D).filter(p=>!p.gk).sort((a,c)=>hyp(a.x-cx,a.y-cy)-hyp(c.x-cx,c.y-cy)).slice(0,n);
      wall.forEach((p,k)=>{const o=(k-(n-1)/2)*.62+shift;place(p,cx+px*o,cy+py*o,-ux,-uy);p.wall=1});
    }
    if(sp.type==='pk'){
      const gk=D.ps[0],gx=D.dir===1?0:L;place(gk,gx+D.dir*.15,W/2,D.dir,0);
      let k=0;for(const p of [...on(A),...on(D)]){if(p===taker||p===gk)continue;
        const [ax,ay]=att(A,p.x,p.y);if(ax>L-PA_D-1.5||hyp(ax-(L-SPOT),ay-W/2)<CIRC+.5){const [x,y]=att(A,L-PA_D-2-rnd(3),clamp(W/2+(k++%2?1:-1)*(4+k*1.3),4,W-4));place(p,x,y)}}
      const [x,y]=att(A,L-SPOT-2.2,W/2+.6);place(taker,x,y,A.dir,-.25*A.dir);
    }
    // distances réglementaires
    const R=sp.type==='throw'?2:CIRC;
    for(const p of on(D)){
      if(p.wall)continue;
      if(sp.type==='gk'){const [ax,ay]=att(A,p.x,p.y);if(ax<PA_D+.5&&Math.abs(ay-W/2)<PA_H+.5){const [x,y]=att(A,PA_D+1+rnd(3),ay);place(p,x,y)}continue}
      const dx=p.x-b.x,dy=p.y-b.y,d=hyp(dx,dy);if(d<R){const a=d>.01?Math.atan2(dy,dx):rnd(6.28);place(p,b.x+Math.cos(a)*(R+.4),b.y+Math.sin(a)*(R+.4))}
      if(p.gk&&sp.type!=='pk'&&sp.type!=='gk'){const gx=D.dir===1?0:L;if(Math.abs(p.x-gx)>6){const [x,y]=att(D,2,W/2);place(p,x,y)}}
    }
    for(const p of on(D))delete p.wall;
  }
  for(const p of allOn())if(p!==taker&&sp.type!=='ko'){const bx=G.ball.x-p.x,by=G.ball.y-p.y,n=hyp(bx,by)||1;p.fx=bx/n;p.fy=by/n}
  G.sp={...sp,taker,t:0};b.owner=taker;b.taker=taker;b.indirect=!!sp.indirect;
  if(sp.type==='throw'){b.h=2.1}
  if(sp.type==='throw')b.hands=true;
  G.sp_b={x:b.x,y:b.y};
  for(const t of [0,1]){if(!isHumT(t))continue;const C=G.C;
    if(sp.team===t)C[t]=taker;else if(!C[t]||C[t].off||C[t]===taker)C[t]=on(G.tm[t]).filter(q=>!q.gk).sort((a,c)=>dist(a,b)-dist(c,b))[0];
    if(sp.type==='pk'&&sp.team!==t)C[t]=G.tm[t].ps[0]}
  const T=G.tm[sp.team],gx=T.dir===1?L:0;G.aim={x:gx-b.x,y:(W/2+sgn(b.y-W/2||1)*-2)-b.y};const an=hyp(G.aim.x,G.aim.y)||1;G.aim.x/=an;G.aim.y/=an;
  G.pk={y:0,h:1,side:0,c:0};
  G.state='set';
  if(sp.type==='ko'&&!G.demo)showMsg(G.half===1&&G.hel<1?"Coup d'envoi":'Engagement');
}
function setHint(){
  const sp=G.sp,human=G.state==='set'&&sp&&sp.team===0&&!G.demo;let h='';
  if(G.state==='replay')h='<b>J</b>, <b>K</b> ou <b>Espace</b> : passer le ralenti';
  else if(G.state==='set'&&sp&&sp.type==='pk'&&sp.team===1&&!G.demo)h='Penalty adverse : <b>←/→</b> pour choisir ton plongeon';
  else if(human){
    h={ko:'Engagement : <b>J</b> passe',throw:'Touche : <b>J</b> courte · <b>I</b> longue · direction pour viser',gk:'Six mètres : <b>J</b> relance courte · <b>I</b> dégagement long',
      corner:'Corner : <b>I</b> centre (maintenir) · <b>J</b> à deux · direction pour viser',fk:'Coup franc'+(sp.indirect?' indirect':'')+' : <b>←/→</b> viser · <b>K</b> tir (maintenir la direction pour l’effet) · <b>I</b> centre · <b>J</b> passe',
      pk:'Penalty : direction pour viser le but · <b>K</b> maintenir pour la puissance'}[sp.type];
  }else if(G.ball.hands&&G.ball.owner&&G.ball.owner.gk&&G.ball.owner.t===0&&!G.demo)h='Gardien : <b>J</b> relance à la main · <b>I</b> dégagement · <b>L</b> poser le ballon au sol';
  else h='<b>J</b> passe · <b>L</b> profondeur · <b>I</b> centre · <b>K</b> tir · <b>Maj</b> sprint · <b>Espace/E</b> changer de joueur · <b>C</b> caméra';
  const e=$('hint');if(e.dataset.h!==h){e.dataset.h=h;e.innerHTML=h}
}
function execSet(dt){const h=G.HT;if(G.p2&&G.sp&&G.sp.team===1)G.HT=1;try{return execSet0(dt)}finally{G.HT=h}}
function execSet0(dt){ // exécution du coup de pied arrêté
  const sp=G.sp,p=sp.taker,b=G.ball,I=G.in,human=isHumT(sp.team);sp.t+=dt;
  if(sp.t<.5)return;
  const T=G.tm[sp.team],gx=T.dir===1?L:0;
  const fire=fn=>{G.exempt=['throw','gk','corner'].includes(sp.type);b.owner=null;b.hands=false;fn();if(G.ctl&&G.ctl.gk&&!G.demo)setTimeout(()=>{if(G.state==='play'&&G.ctl&&G.ctl.gk)switchCtl(true)},900);b.taker=p;b.indirect=!!sp.indirect;if(sp.type==='throw')b.noGoal=true;G.state='play';G.sp=null;showMsg('');p.thr=0;
    for(const q of allOn())if(q.wall)q.head=.75;};
  if(sp.type==='pk'){
    const D=G.tm[1-sp.team],gk=on(D).find(q=>q.gk);
    if(human){
      G.pk.y=clamp(G.pk.y+I.dy*3.2*dt,-GW/2-.6,GW/2+.6);G.pk.h=clamp(G.pk.h-I.my*2.4*dt,.15,2.9);
      if(I.h.sh)G.pk.c=Math.min(1,G.pk.c+dt/1);
      else if(G.pk.c>0){const c=G.pk.c;fire(()=>penKick(p,G.pk.y,G.pk.h+(c>.85?(c-.85)*14:0),c));if(gk)gkGuess(gk,G.pk.y,false)}
    }else{
      if(!G.demo&&sp.team===1&&Math.abs(I.dy)>.3)G.pk.side=sgn(I.dy);
      if(sp.t>2.2){const y=(Math.random()<.5?-1:1)*rnd(1.2,3.3),h=rnd(.3,2.1),c=rnd(.55,.85);fire(()=>penKick(p,y,h,c));if(gk)gkGuess(gk,y,!G.demo&&sp.team===1)}
    }
    return;
  }
  if(human){
    if(sp.type==='fk'){
      {const R=camRight();G.aim.x+=R.x*I.cx*1.1*dt;G.aim.y+=R.y*I.cx*1.1*dt;const n=hyp(G.aim.x,G.aim.y)||1;G.aim.x/=n;G.aim.y/=n}
      if(I.h.sh){G.chg.sh=Math.min(1,G.chg.sh+dt/1.1);G.curl=I.cx}
      else if(G.chg.sh>0){const c=G.chg.sh;G.chg.sh=0;fire(()=>fkShot(p,G.aim,c,G.curl||0));return}
    }
    const dx=Math.abs(I.dx)+Math.abs(I.dy)>.2?I.dx:(sp.type==='fk'?G.aim.x:p.fx),dy=Math.abs(I.dx)+Math.abs(I.dy)>.2?I.dy:(sp.type==='fk'?G.aim.y:p.fy);
    if(I.p.pa){const m=pickMate(p,dx,dy);if(m){fire(()=>sp.type==='throw'?throwIn(p,m,false):passGround(p,m));G.ctl=m}return}
    if(I.h.lb)G.chg.lb=Math.min(1,G.chg.lb+dt/1.1);
    else if(G.chg.lb>0){const c=G.chg.lb;G.chg.lb=0;
      let m=sp.type==='corner'||sp.type==='fk'?bestInBox(p,dx,dy):pickMate(p,dx,dy,true);
      if(m){fire(()=>sp.type==='throw'?throwIn(p,m,true):passLob(p,m,c,sp.type==='gk'?'clear':'cross'));G.ctl=m}}
    return;
  }
  if(sp.t<(G.demo?1:1.7))return;
  // IA
  const D=G.D;
  if(sp.type==='throw'){const m=bestPass(p)||pickMate(p,p.fx,p.fy);if(m)fire(()=>throwIn(p,m,dist(p,m)>14));return}
  if(sp.type==='gk'){const rel=T.rel,m=rel==='courte'?(bestPass(p,'short')||bestPass(p)):rel==='longue'?bestPass(p,'long'):Math.random()<.5?bestPass(p,'long'):bestPass(p);if(m)fire(()=>dist(p,m)>28?passLob(p,m,.7,'clear'):passGround(p,m));else{const f=on(T).filter(q=>q.grp===3)[0];if(f)fire(()=>passLob(p,f,.8,'clear'))}return}
  if(sp.type==='corner'){const m=bestInBox(p);if(m)fire(()=>passLob(p,m,.55,'cross',{x:m.x+rnd(-1,1),y:m.y+rnd(-1.5,1.5)}));return}
  if(sp.type==='ko'){const m=on(T).filter(q=>q!==p&&!q.gk).sort((a,c)=>dist(a,p)-dist(c,p))[0];fire(()=>passGround(p,m));return}
  if(sp.type==='fk'){
    const dG=hyp(gx-b.x,W/2-b.y);
    if(!sp.indirect&&dG<30&&Math.abs(b.y-W/2)<20&&Math.random()<.75){
      const ty=W/2+sgn(rnd(-1,1))*rnd(1.6,3),dx=gx-b.x,dy=ty-b.y,n=hyp(dx,dy);fire(()=>fkShot(p,{x:dx/n,y:dy/n},rnd(.62,.78),sgn(rnd(-1,1))*rnd(.4,1)));return}
    const [bax]=att(T,b.x,b.y);
    if(bax>62){const m=bestInBox(p);if(m)return fire(()=>passLob(p,m,.6,'cross'))}
    const m=bestPass(p)||pickMate(p,T.dir,0);if(m)fire(()=>passGround(p,m));
  }
}
function bestInBox(p,dx,dy){
  const T=G.tm[p.t];let best=null,bs=-1e9;
  for(const q of on(T)){if(q===p||q.gk)continue;const [ax,ay]=att(T,q.x,q.y);if(ax<84||Math.abs(ay-W/2)>18)continue;
    let s=openness(q)+rnd(2);if(dx!==undefined){const vx=q.x-p.x,vy=q.y-p.y,d=hyp(vx,vy)||1;s+=((vx*dx+vy*dy)/d)*4}
    if(s>bs){bs=s;best=q}}
  return best||pickMate(p,dx??T.dir,dy??0,true);
}
function fkShot(p,aim,c,curl){
  const T=G.tm[p.t],sk=p.at.sh,n=(Math.random()-.5)*(.03+(1-sk)*.06);
  const ux=aim.x*Math.cos(n)-aim.y*Math.sin(n),uy=aim.x*Math.sin(n)+aim.y*Math.cos(n),sp=20+c*9;
  // effet : la courbe part du côté opposé à la direction maintenue
  const R=camRight(),side=sgn(-uy*R.x+ux*R.y)*curl;
  kick(p,ux,uy,sp,3.8+c*5,.8,'shot',side*.26);G.ball.dip=3.2;
}
function penKick(p,y,h,c){
  const T=G.tm[p.t],gx=T.dir===1?L+.2:-.2,ty=W/2+y,dx=gx-p.x,dy=ty-p.y,d=hyp(dx,dy),sp=17+c*11,t=d/sp;
  const n=(Math.random()-.5)*.05*(1+c);const a=Math.atan2(dy,dx)+n;
  kick(p,Math.cos(a),Math.sin(a),sp,(h+4.9*t*t)/t,.8,'shot');
}
function gkGuess(gk,y,human){
  let side;
  if(human)side=G.pk.side;
  else{const r=Math.random();side=r<.22?0:(r<.6?sgn(y):-sgn(y));}
  if(side){gk.dive=.85;gk.ddir=side;gk.vy=side*7.4;gk.vx=0}
}

/* =========================================================
   9. INTELLIGENCE ARTIFICIELLE
   ========================================================= */
function transition(t){ // perte / récupération du ballon
  const T=G.tm[t],O=G.tm[1-t],b=G.ball,[ax]=att(T,b.x,b.y),ahead=on(O).filter(q=>!q.gk&&att(T,q.x,q.y)[0]>ax).length;
  G.tr[1-t]={m:'press',t:3};G.seq={t,n:0};
  if(ax<62&&ahead<=5){G.tr[t]={m:'counter',t:6};if(ax<50)com('counter',{t:G.tm[t].d.name,nk:G.tm[t].d.nick},{p:1});
    for(const q of on(T))if(!q.gk&&(q.grp===3||(q.grp===2&&Math.abs(q.slot[3]-W/2)>14))){const [qx,qy]=att(T,q.x,q.y),[wx,wy]=att(T,clamp(qx+rnd(14,24),20,L-4),clamp(qy+(W/2-qy)*.25,4,W-4));q.run={x:wx,y:wy};q.runT=2.6}}
}
function roles(){
  const b=G.ball,o=b.owner;G.mark.clear();
  G.tm.forEach((T,ti)=>{
    G.press[ti]=[];G.chase[ti]=null;G.sup=G.sup||[[],[]];G.sup[ti]=[];
    const human=isHumT(ti),hc=G.C[ti],outs=on(T).filter(p=>!p.gk&&!(human&&p===hc)&&p.stun<=0&&p.slide<=0);
    if(poss()!==ti){
      if(o&&!(o.gk&&b.hands)){
        outs.sort((a,c)=>dist(a,o)-dist(c,o));
        const [ox]=att(T,o.x,o.y);
        const cp=G.tr[ti].m==='press'&&G.tr[ti].t>0;
        const back=o.fx*G.tm[o.t].dir<-.3,[,oy]=att(T,o.x,o.y),edge=oy<7||oy>W-7,fresh=(G.ownT||0)<.6;
        G.trig=G.trig||[0,0];G.trig[ti]=(back||edge||fresh)&&ox>30?1:0;
        const n=human?(hc&&dist(hc,o)>6?1:0)+((cp||G.trig[ti])&&ox>40?1:0):1+((T.tac==='haut'||ox<35||back||edge||fresh||(cp&&ox>45&&T.tac!=='bas')||(ox>58&&T.tac!=='bas')||(outs[1]&&dist(outs[1],o)<9))?1:0);
        G.press[ti]=outs.slice(0,n);
      }
      const opps=on(G.tm[1-ti]).filter(q=>!q.gk&&q!==o),taken=new Set();
      for(const p of outs.filter(p=>!G.press[ti].includes(p)).sort((a,c)=>a.grp-c.grp)){
        const h=home(p);let best=null,bd=10;
        for(const q of opps){if(taken.has(q))continue;const d=hyp(q.x-h.x,q.y-h.y);if(d<bd){bd=d;best=q}}
        if(best){taken.add(best);G.mark.set(p,best)}
      }
    }
    if(o&&o.t===ti&&!(o.gk&&b.hands)){G.sup[ti]=on(T).filter(p=>!p.gk&&p!==o&&!(p.run&&p.runT>0)).sort((a,c)=>dist(a,o)-dist(c,o)).slice(0,2)}
    if(!o){
      if(b.target&&b.target.t===ti&&!b.target.off){if(!(human&&b.target===hc))G.chase[ti]=b.target;return}
      const l=landing();let best=null,bd=1e9;
      for(const p of outs){const d=hyp(p.x-l.x,p.y-l.y);if(d<bd){bd=d;best=p}}
      if(human&&hc&&hyp(hc.x-l.x,hc.y-l.y)<bd)best=null;
      G.chase[ti]=best;
    }
  });
}
function aiMove(p,dt){
  const T=G.tm[p.t],b=G.ball,o=b.owner,mul=spMul(p);
  if(p.gk)return gkMove(p,dt,mul);
  if(o===p)return T.cpu?cpuCarrier(p,dt,mul):move(p,0,0,0,dt);
  const gx=T.dir===1?0:L;
  if(o&&o.t!==p.t&&G.press[p.t][0]===p){
    const dx=gx-o.x,dy=W/2-o.y,d=hyp(dx,dy)||1;
    if(T.cpu){ // se place sur la trajectoire du porteur (côté but), puis attaque le ballon
      const dd=dist(p,o),lead=Math.min(.5,dd/8),tx=o.x+o.vx*lead+dx/d*(dd>4?1.4:.8),ty=o.y+o.vy*lead+dy/d*(dd>4?1.4:.8);
      goTo(p,tx,ty,RUN*mul*(dd<2.5?.95:1),dt);if(dd<1.5&&p.tcd<=0){p.tcd=rnd(.5,.95)/G.D.react;tackle(p,o,G.D.tk)}}
    else goTo(p,o.x+dx/d*2.5,o.y+dy/d*2.5,RUN*mul*.95,dt);
    return;
  }
  if(o&&o.t!==p.t&&G.press[p.t][1]===p){const dx=gx-o.x,dy=W/2-o.y,d=hyp(dx,dy)||1,dd=dist(p,o);if(T.cpu&&dd<1.35&&p.tcd<=0){p.tcd=rnd(.7,1.2)/G.D.react;tackle(p,o,G.D.tk*.75)}return goTo(p,o.x+dx/d*(dd<6?2.5:5),o.y+dy/d*(dd<6?2.5:5),RUN*mul*.98,dt)}
  if(!o&&G.chase[p.t]===p){const l=intercept(p,mul);return goTo(p,l.x,l.y,RUN*mul,dt)}
  const q=G.mark.get(p);
  if(q){
    const h=home(p),[qx,qy]=att(T,q.x,q.y),[hx,hy]=att(T,h.x,h.y);
    let x,y;
    if(p.grp===1){x=Math.min(hx,qx-2);y=qy*.6+hy*.4}else{x=(qx-2.6)*.6+hx*.4;y=qy*.6+hy*.4}
    const [wx,wy]=att(T,x,y),dd=hyp(wx-p.x,wy-p.y);
    return goTo(p,wx,wy,(dd>2.2?RUN:JOG*1.12)*mul,dt);
  }
  // débordement du latéral et appels dans la surface
  if(poss()===p.t&&o&&o!==p&&o.t===p.t&&!(p.runT>0)){
    const [oax,oay]=att(T,o.x,o.y),[pax,pay]=att(T,p.x,p.y),side=sgn(oay-W/2);
    if(['DG','DD','PG','PD'].includes(p.pos)&&sgn(p.slot[3]-W/2)===side&&oax>52&&Math.abs(oay-W/2)>11&&Math.random()<.015){
      const [wx,wy]=att(T,clamp(oax+9,10,L-6),side<0?3.5:W-3.5);p.run={x:wx,y:wy};p.runT=2.5;}
    else if(oax>76&&Math.abs(oay-W/2)>13&&p.grp>=2&&pax>60&&Math.random()<.05){
      const spots=[[L-6,W/2+side*3],[L-7,W/2-side*4.5],[L-11.5,W/2],[L-17,W/2-side*2]],k=(p.i+(p.grp===3?0:2))%4,[sx,sy]=spots[k],[wx,wy]=att(T,sx,sy);
      p.run={x:wx,y:wy};p.runT=1.6;}
  }
  // appels de balle
  if(poss()===p.t&&o&&o!==p&&p.grp>=2){
    p.runCD-=dt;
    if(p.runCD<=0&&!(p.runT>0)){p.osb=Math.random()<.3?rnd(.2,1.6):rnd(-1.5,0);
      p.runCD=rnd(1.5,3.5)/(T.cpu?G.D.react:1);
      const [ax,ay]=att(T,p.x,p.y),[ox]=att(T,o.x,o.y);
      if(ox>28&&Math.random()<(p.grp===3?.8:.4)&&(!offsidePos(p)||Math.random()<.25)&&ax>offLine(T)-12){
        const [wx,wy]=att(T,clamp(offLine(T)+rnd(6,14),20,L-3),clamp(ay+rnd(-7,7),3,W-3));
        p.run={x:wx,y:wy};p.runT=2.2;
      }
    }
  }
  if(p.run&&p.runT>0)return goTo(p,p.run.x,p.run.y,RUN*mul,dt);
  if(poss()===p.t&&o&&o.t===p.t&&o!==p){ // se démarquer : chercher l'espace et une ligne de passe
    p.spT=(p.spT||0)-dt;if(p.spT<=0||!p.spot){p.spT=rnd(.6,1);p.spot=G.sup&&G.sup[p.t].includes(p)?supportSpot(p,o):findSpace(p,o)}
    const d=hyp(p.spot.x-p.x,p.spot.y-p.y);return goTo(p,p.spot.x,p.spot.y,Math.max(pace(p,d,att(T,o.x,o.y)[0]>60),d>.8?2.2:0)*mul,dt);
  }
  const h=home(p),d=hyp(h.x-p.x,h.y-p.y),bo=G.ball.owner,urg=!!bo&&bo.t!==p.t&&att(G.tm[bo.t],bo.x,bo.y)[0]>45&&d>6;goTo(p,h.x,h.y,pace(p,d,urg)*mul,dt);
}
// allure réaliste hors action : marcher quand on est presque en place, trottiner, courir seulement si on est loin ou en retard
function pace(p,d,urg){const db=hyp(G.ball.x-p.x,G.ball.y-p.y),far=db>38?.78:db>25?.9:1;
  const v=d<.8?0:d<3?1.3+d*.45:d<9?2.65+(d-3)*.45:d<18?5.35+(d-9)*.22:7.4;return Math.min(RUN,v*far*(urg?1.3:1))}
function supportSpot(p,o){ // soutien : angle de passe court, ligne dégagée, ni collé ni trop loin
  const T=G.tm[p.t],[ox,oy]=att(T,o.x,o.y),[px,py]=att(T,p.x,p.y),O=on(G.tm[1-p.t]),ol=offLine(T)-.6,side=sgn(py-oy)||1;let best=null,bs=-1e9;
  for(const [dx,dy] of [[-5,10],[3,11],[8,8],[-8,4],[0,13],[10,3],[-3,7]])for(const sd of [side,-side]){
    let x=clamp(ox+dx,3,L-3);const y=clamp(oy+dy*sd,2,W-2);if(p.grp>=2)x=Math.min(x,ol);
    const [wx,wy]=att(T,x,y);let open=8,lane=5;for(const q of O){open=Math.min(open,hyp(q.x-wx,q.y-wy));lane=Math.min(lane,segDist(q.x,q.y,o.x,o.y,wx,wy))}
    let mate=9;for(const q of on(T))if(q!==p&&q!==o)mate=Math.min(mate,hyp(q.x-wx,q.y-wy));
    const sc=open*1.1+lane*1.4+Math.min(mate,7)*.5-hyp(wx-p.x,wy-p.y)*.22+(dx>0?.6:0)+(sd===side?.8:0);
    if(sc>bs){bs=sc;best={x:wx,y:wy}}}
  return best||findSpace(p,o)}
function findSpace(p,o){
  const T=G.tm[p.t],h=home(p),[hx,hy]=att(T,h.x,h.y),O=on(G.tm[1-p.t]),ol=offLine(T)-.6;let best=h,bs=-1e9;
  for(const [ox,oy] of [[0,0],[5,0],[-4,0],[0,6],[0,-6],[4,5],[4,-5],[-3,5],[-3,-5]]){
    let x=clamp(hx+ox,3,L-3);const y=clamp(hy+oy,2,W-2);if(p.grp>=2)x=Math.min(x,ol);
    const [wx,wy]=att(T,x,y);let open=8,lane=5;for(const q of O){open=Math.min(open,hyp(q.x-wx,q.y-wy));lane=Math.min(lane,segDist(q.x,q.y,o.x,o.y,wx,wy))}
    const d=hyp(wx-o.x,wy-o.y),sc=open*1.1+lane*.9-hyp(ox,oy)*.18+(x-hx)*.08-(d<6?4:0)-(d>38?3:0);
    if(sc>bs){bs=sc;best={x:wx,y:wy}}}
  return best;
}
function cpuCarrier(p,dt,mul){
  const T=G.tm[p.t],gx=T.dir===1?L:0,[ax,ay]=att(T,p.x,p.y),dG=hyp(gx-p.x,W/2-p.y);
  let pr=99;for(const q of on(G.tm[1-p.t]))pr=Math.min(pr,dist(p,q));
  p.dec-=dt;
  if(p.dec<=0){
    p.dec=(.25+rnd(.3))/G.D.react;
    // décision par évaluation des options (tir, passe, profondeur, centre, dribble, feinte)
    const ctr=G.tr[p.t].m==='counter'&&G.tr[p.t].t>0,O=on(G.tm[1-p.t]),ang=Math.abs(ay-W/2);
    const xg=clamp(1.3-dG/24,0,1)*clamp(1-ang/24,0,1)*(pr<1.4?.65:1);
    const opts=[['dribble',.32+(pr>5?.25:0)+(ax>70?.08:0)-(pr<1.6?.25:0)]];
    if(dG<34)opts.push(['shoot',xg*1.5+(dG<13?.35:0)]);
    const m=bestPass(p,ax<40&&Math.random()<.2?'long':undefined),mr=bestPass(p,'run');
    if(m){const [qx]=att(T,m.x,m.y);opts.push(['pass',.3+(qx-ax)/50+(pr<2.6?.35:0)-(ax>78&&qx<ax?.2:0),m])}
    if(mr)opts.push(['through',.45+(ctr?.3:0),mr]);
    if(ax>78&&ang>13){const c=bestInBox(p);if(c)opts.push(['cross',.6,c])}
    if(pr<2.4&&p.feint<=0)opts.push(['feint',.25*p.at.sp]);
    if(p.grp===1&&ax<35&&T.rel==='longue'){const f=on(T).find(q=>q.grp===3&&!offsidePos(q));if(f)opts.push(['long',.5,f])}
    let best=opts[0],bv=-9;for(const op of opts){const v=op[1]+rnd(.22)/G.D.react;if(v>bv){bv=v;best=op}}
    switch(best[0]){
      case 'shoot':{const gk=O.find(q=>q.gk),off=gk?Math.abs(gk.x-gx):0,c=off>4&&Math.random()<.5?rnd(.82,1):Math.random()<.5?rnd(.12,.34):rnd(.4,.78);return shoot(p,c,(Math.random()<.5?-1:1)*(.6+rnd(2.6)))}
      case 'pass':return dist(p,best[2])>30?passLob(p,best[2],.6,'pass'):passGround(p,best[2]);
      case 'through':return through(p,best[2]);
      case 'cross':return passLob(p,best[2],.55,'cross');
      case 'feint':return feint(p,0,0);
      case 'long':return passLob(p,best[2],.85,'pass');
    }
  }
  let ux=gx-p.x,uy=W/2-p.y,d=hyp(ux,uy)||1;ux/=d;uy/=d;
  for(const q of on(G.tm[1-p.t])){const dx=p.x-q.x,dy=p.y-q.y,dd=hyp(dx,dy);if(dd<7&&dd>.01){const w=(7-dd)/7*1.3;ux+=dx/dd*w;uy+=dy/dd*w}}
  if(p.y<3)uy+=.8;if(p.y>W-3)uy-=.8;
  d=hyp(ux,uy)||1;move(p,ux/d,uy/d,RUN*.86*mul,dt);
}
function gkMove(p,dt,mul){
  const T=G.tm[p.t],b=G.ball,gx=T.dir===1?0:L,s=T.dir;
  if(p.dive>0)return;
  if(b.owner===p&&!b.hands&&!isCtl(p)){ // ballon au pied : courte conduite puis relance, dégagement si pressé
    let od=99;for(const q of on(G.tm[1-p.t]))od=Math.min(od,dist(q,p));p.hold-=dt;
    if(G.state==='play'&&(od<4.2||p.hold<=0)){const m=od>2.2?(bestPass(p,'short')||bestPass(p)):null;if(m)passGround(p,m);else{const l=bestPass(p,'long')||on(T).find(q=>q.grp===3);if(l)passLob(p,l,.85,'clear')}if(m&&isHum(p))G.C[p.t]=m;return}
    const [ax,ay]=att(T,p.x,p.y),[wx,wy]=att(T,Math.min(ax+5,20),ay+(W/2-ay)*.2);return goTo(p,wx,wy,3.6*mul,dt);
  }
  if(b.owner===p){
    move(p,0,0,0,dt);
    if(G.state==='play'){p.hold-=dt;
      const humanGK=isHum(p)&&b.hands;
      if(humanGK&&p.hold<1.2){const I=G.INS[p.t],dx=Math.abs(I.dx)+Math.abs(I.dy)>.2?I.dx:s,dy=Math.abs(I.dx)+Math.abs(I.dy)>.2?I.dy:0;
        if(I.p.pa){const m=pickMate(p,dx,dy);if(m){throwOut(p,m);G.C[p.t]=m}return}
        if(I.p.th){b.hands=false;b.h=0;p.hold=99;G.C[p.t]=p;flash('Ballon au sol : les adversaires peuvent presser');return}
        if(I.p.lb||I.p.sh){const m=pickMate(p,dx,dy,true)||on(T).find(q=>q.grp===3);if(m){passLob(p,m,.9,'clear');G.C[p.t]=m}return}}
      if(p.hold<=(humanGK?-2:0))gkDistribute(p)}
    return;
  }
  if(!b.owner&&G.state==='play'){
    // tir cadré : placement / plongeon
    if(b.vx*s<-6&&b.last!==p.t){
      const t=(gx-b.x)/b.vx;
      if(t>0&&t<1.4){
        const yl=b.y+b.vy*t,yc=clamp(yl,W/2-GW/2-.3,W/2+GW/2+.3);
        if(Math.abs(yl-W/2)<GW/2+1.2){
          const off=yc-p.y;
          if(Math.abs(off)>1.1&&t<.55&&p.stun<=0){p.dive=.85;p.ddir=sgn(off);p.vx=0;p.vy=sgn(off)*Math.min(7.5,Math.abs(off)/t+1);return}
          return goTo(p,gx+s*.5,yc,9,dt);
        }
      }
    }
    const [bx,by]=att(T,b.x,b.y);
    // sortie aérienne sur centre
    if(b.h>1&&(b.kind==='cross'||b.kind==='clear')&&b.last!==p.t){const l=landing(),[lx,ly]=att(T,l.x,l.y);if(lx<GA_D+4&&Math.abs(ly-W/2)<GA_H+2)return goTo(p,l.x,l.y,8,dt)}
    // sortie dans les pieds
    if(bx<PA_D&&Math.abs(by-W/2)<PA_H&&hyp(b.vx,b.vy)<14){
      let od=99;for(const q of on(G.tm[1-p.t]))od=Math.min(od,dist(q,b));
      if(dist(p,b)<od+1.3)return goTo(p,b.x,b.y,8,dt);
    }
  }
  const dx=b.x-gx,dy=b.y-W/2,d=hyp(dx,dy)||1,r=clamp(d*.11,.8,5);
  goTo(p,gx+dx/d*r,clamp(W/2+dy/d*r,W/2-GW/2+.4,W/2+GW/2-.4),6.5*mul,dt);
}
function throwOut(p,m){const dx=m.x-p.x,dy=m.y-p.y,d=hyp(dx,dy)||1;G.ball.h=1.4;kick(p,dx/d,dy/d,clamp(d*.9+4,8,20),1.2,.2,'pass');G.ball.target=m}
function gkDistribute(p){
  const b=G.ball,rel=G.tm[p.t].rel;let m=null;
  if(b.hands&&G.state==='play'&&!isHum(p)){let od=99;for(const q of on(G.tm[1-p.t]))od=Math.min(od,dist(q,p)); // pose le ballon pour relancer au pied
    if(od>9&&(rel==='courte'?.85:.55)>Math.random()){b.hands=false;b.h=0;p.hold=rnd(1.6,3.2);return}}
  if(rel==='courte')m=bestPass(p,'short');
  else if(rel==='longue'){m=bestPass(p,'long');if(m&&m.grp<3)m=on(G.tm[p.t]).filter(q=>q.grp===3&&!offsidePos(q)).sort((a,c)=>openness(c)-openness(a))[0]||m;if(m)return passLob(p,m,.9,'clear'),(p.t===0&&!G.demo&&(G.ctl=m))}
  if(!m)m=bestPass(p);
  if(!m&&b.hands)m=bestPass(p,'long');
  if(!m){let bo=-1;for(const q of on(G.tm[p.t])){if(q.gk)continue;const o=openness(q);if(o>bo){bo=o;m=q}}}
  if(!m)return;
  if(b.hands){dist(p,m)>30?passLob(p,m,.9,'clear'):throwOut(p,m)}else{dist(p,m)>26?passLob(p,m,.8,'clear'):passGround(p,m)}
  if(isHum(p))G.C[p.t]=m;
}

/* =========================================================
   10. CONTRÔLE DU JOUEUR
   ========================================================= */
function feint(p,dx,dy){ // crochet : changement de direction brusque
  let ux=dx,uy=dy;if(!ux&&!uy){const s=Math.random()<.5?1:-1;ux=-p.fy*s;uy=p.fx*s}
  const n=hyp(ux,uy)||1;ux/=n;uy/=n;p.feint=.32;p.vx=ux*7.2;p.vy=uy*7.2;p.fx=ux;p.fy=uy;p.kA=0;
  for(const q of on(G.tm[1-p.t])){const d=dist(p,q);if(d<2.6&&q.slide<=0&&Math.random()<.55*(1.15-q.at.df)){q.stun=.45;q.vx*=.2;q.vy*=.2}}
}
function choosePass(p,dx,dy,ch,thr,lob){ // choix du receveur selon l'aide : la direction du stick d'abord
  const semi=set.pass==='semi',want=(thr?10:lob?14:5)+ch*(lob?42:34);
  const q=aimPick(p,dx,dy,{cone:semi?40:70,far:lob||thr,want:lob||semi?want:0,wk:semi?.18:.07,thr});
  if(q||semi)return q;
  let nb=null,nd=1e9;for(const m of on(G.tm[p.t])){if(m===p||m.gk)continue;const d=dist(p,m);if(d<nd){nd=d;nb=m}}return nb;
}
function mateNear(p,pt){ // coéquipier le mieux placé pour un ballon joué dans le vide
  let best=null,bd=9;for(const q of on(G.tm[p.t])){if(q===p)continue;const d=hyp(q.x-pt.x,q.y-pt.y);if(d<bd){bd=d;best=q}}return best;
}
function doPass(c,dx,dy,ch,thr,fq){
  const b=G.ball;
  if(set.pass==='manuel'){ // direction exacte, puissance de la jauge
    const sp=8+ch*21;kick(c,dx,dy,sp,0,.35,thr?'through':'pass');
    const reach=sp*1.3,pt={x:c.x+dx*reach,y:c.y+dy*reach};let best=null,bd=1e9;
    for(const q of on(G.tm[c.t])){if(q===c)continue;const vx=q.x-c.x,vy=q.y-c.y,t=vx*dx+vy*dy;if(t<0)continue;const perp=Math.abs(vx*dy-vy*dx),d=perp+Math.abs(t-reach*.7)*.25;if(perp<7&&d<bd){bd=d;best=q}}
    b.target=best;if(best){G.ctl=best;G.rx={p:best,x:dx,y:dy};if(thr){best.run={x:clamp(pt.x,2,L-2),y:clamp(pt.y,2,W-2)};best.runT=2}}return;
  }
  const q=fq&&!fq.off&&fq.t===c.t&&fq!==c?fq:choosePass(c,dx,dy,ch,thr);
  if(!q){kick(c,dx,dy,9+ch*14,0,.35,'pass');b.target=mateNear(c,{x:c.x+dx*12,y:c.y+dy*12});return} // semi : personne dans l'axe
  G.hp=1;if(thr)through(c,q,ch);else passGround(c,q,null,set.pass==='semi'?.98+ch*.3:1);G.hp=0;
  G.ctl=q;G.rx={p:q,x:dx,y:dy};
}
function shootManual(c,ch,dx,dy){ // tir dans la direction exacte du stick
  const T=G.tm[c.t],gx=T.dir===1?L:0;
  if(dx*T.dir>.15){const ty=c.y+dy/dx*(gx-c.x);return shoot(c,ch,clamp(ty-W/2,-30,30))}
  kick(c,dx,dy,18+ch*14,1+ch*4,.8,'shot');
}
function human(dt){
  const I=G.in,c=G.ctl,b=G.ball;if(!c||c.off||c.pend)return;
  const m=hyp(I.dx,I.dy);if(m>.2)I.sd={x:I.dx/m,y:I.dy/m,t:G.t};
  const mem=I.sd&&G.t-I.sd.t<.45,dx=m>.2?I.dx/m:mem?I.sd.x:c.fx,dy=m>.2?I.dy/m:mem?I.sd.y:c.fy;
  if(b.owner===c){
    if(I.p.pa){G.chg.pa=.001;G.chg.k='pa'}
    if(I.p.th){G.chg.pa=.001;G.chg.k='th'}
    if(G.chg.pa>0){
      if(I.h[G.chg.k]){G.chg.pa=Math.min(1,G.chg.pa+dt/.85);G.pv=set.pass==='manuel'?null:choosePass(c,dx,dy,G.chg.pa,G.chg.k==='th');G.pvDir={x:dx,y:dy}}
      else{const ch=G.chg.pa,th=G.chg.k==='th',pq=G.pv;G.chg.pa=0;G.pv=null;doPass(c,dx,dy,ch,th,pq);return}
    }
    if(I.p.fe&&c.feint<=0){feint(c,m>.2?dx:0,m>.2?dy:0);return}
    if(I.h.sh)G.chg.sh=Math.min(1,G.chg.sh+dt/1.1);
    else if(G.chg.sh>0){const ay=I.dy;if(set.shot==='manuel')shootManual(c,G.chg.sh,dx,dy);else shoot(c,G.chg.sh,Math.abs(ay)>.25?ay*3.3:(c.y<W/2?2.3:-2.3));G.chg.sh=0;return}
    if(I.h.lb)G.chg.lb=Math.min(1,G.chg.lb+dt/1.1);
    else if(G.chg.lb>0){const [ax]=att(G.tm[G.HT],c.x,c.y),ch=G.chg.lb;G.chg.lb=0;
      if(set.pass==='manuel'){const d=10+ch*42,pt={x:clamp(c.x+dx*d,1,L-1),y:clamp(c.y+dy*d,1,W-1)},q=mateNear(c,pt);passLob(c,q||c,ch,ax>75?'cross':'pass',pt);G.ball.target=q;if(q){G.ctl=q;G.rx={p:q,x:dx,y:dy}}}
      else{const q=ax>75&&set.pass==='assist'?bestInBox(c,dx,dy):choosePass(c,dx,dy,ch,false,true);if(q){passLob(c,q,ch,ax>75?'cross':'pass');G.ctl=q;G.rx={p:q,x:dx,y:dy}}}}
  }else{
    G.chg.sh=0;G.chg.lb=0;G.chg.pa=0;G.pv=null;
    if(I.p.sw)switchCtl(false,m>.5?{x:dx,y:dy}:null,true);
    const opp=b.owner&&b.owner.t!==G.HT;
    if(opp){if(I.p.sh&&c.slide<=0&&c.stun<=0){rumble(c.t,140,.55,.3);c.slide=.55;c.sl=0;c.sHit=false;c.vx=dx*9.5;c.vy=dy*9.5;c.fx=dx;c.fy=dy}}
    else if(!b.owner){if(I.p.sh){c.one=.8;c.oneK='sh'}if(I.p.pa){c.one=.8;c.oneK='pa'}}
  }
}
function humanMove(p,dt){
  const I=G.INS[p.t],b=G.ball,o=b.owner,mul=spMul(p),m=hyp(I.dx,I.dy);
  if(o&&o.t!==p.t&&I.h.pa){goTo(p,o.x,o.y,RUN*mul,dt);if(dist(p,o)<1.35&&p.tcd<=0)tackle(p,o,.5);return}
  if(!o&&b.target===p){const rx=G.rx&&G.rx.p===p?G.rx:null,keep=m<.2||(rx&&(I.dx*rx.x+I.dy*rx.y)/m>.5);
    if(keep){const l=intercept(p,mul);return goTo(p,l.x,l.y,RUN*mul,dt)}if(rx)G.rx=null}
  move(p,m>.1?I.dx:0,m>.1?I.dy:0,(I.h.sp&&p.st>.05?RUN:JOG)*mul*(o===p?.92:1),dt);
}

/* =========================================================
   11. PHYSIQUE : joueurs, ballon, contacts
   ========================================================= */
function stepPlayer(p,dt){
  p.kcd-=dt;p.tcd-=dt;p.runT-=dt;p.one-=dt;p.kA-=dt;p.head-=dt;if(p.sl>=0){p.sl+=dt;if(p.sl>1.2)p.sl=-1}if(p.ct>=0){p.ct+=dt;if(p.ct>3)p.ct=-1}if(p.react){p.react.t+=dt;if(p.react.t>=p.react.d)p.react=null}
  const sp=hyp(p.vx,p.vy);p.st=clamp(p.st+(sp>6.6?-.035:.012)*dt,0,1);
  if(p.fall>0){p.fall-=dt;p.stun=Math.max(p.stun,p.fall);}
  if(p.dive>0){p.dive-=dt;p.vx*=1-2.5*dt;p.vy*=1-2.5*dt;if(p.dive<=0)p.stun=.4;return}
  if(p.feint>0){p.feint-=dt;return}
  if(p.pend){p.pend.t-=dt;{const a=p.pend.a,k=Math.min(1,dt*14);p.fx+=(a[1]-p.fx)*k;p.fy+=(a[2]-p.fy)*k;const n=hyp(p.fx,p.fy)||1;p.fx/=n;p.fy/=n}move(p,p.fx,p.fy,1.6,dt);if(p.pend.t<=0){const a=p.pend.a;p.pend=null;if(G.ball.owner===p&&G.state==='play'){G.firing=true;kick(...a);G.firing=false}}return}
  if(p.slide>0){
    p.slide-=dt;p.vx*=1-3*dt;p.vy*=1-3*dt;const b=G.ball;
    if(!p.sHit&&dist(p,b)<1.2&&b.h<.7&&(!b.owner||b.owner.t!==p.t)&&!(b.owner&&b.owner.gk&&b.hands)){
      p.sHit=true;if(b.owner){b.owner.stun=1.2;b.owner.fall=b.owner.fallD=1.2;b.owner=null}
      b.vx=p.vx*.8+rnd(-2,2);b.vy=p.vy*.8+rnd(-2,2);b.vz=.6;b.kid++;b.target=null;b.os=null;p.kcd=.3;b.last=p.t;b.lastP=p;thud(.4);
    }
    if(G.state==='play')for(const q of on(G.tm[1-p.t])){
      if(q.fall>0||dist(p,q)>.85)continue;
      if(!p.sHit){const vx=p.x-q.x,vy=p.y-q.y,n=hyp(vx,vy)||1,back=(q.fx*vx+q.fy*vy)/n<-.3;p.sHit=true;callFoul(p,q,back?'slideBack':'slide');break}
      q.fall=q.fallD=1.2;
    }
    if(p.slide<=0)p.stun=.45;return;
  }
  if(p.stun>0){p.stun-=dt;return move(p,0,0,0,dt)}
  if(G.state==='stop'||G.state==='cel'){
    if(G.state==='cel')return celMove(p,dt);
    if(p===G.ball.owner)return move(p,0,0,0,dt);
    if(p.gk)return gkMove(p,dt,1);
    const h=home(p);return goTo(p,h.x,h.y,JOG*.8,dt);
  }
  if(G.state==='set'){move(p,0,0,0,dt);return}
  if(isCtl(p)&&!(G.ball.owner===p&&p.gk&&G.ball.hands))return humanMove(p,dt);
  aiMove(p,dt);
}
function celMove(p,dt){
  const c=G.cel,s=c.scorer;
  if(p===s){if(!c.spot){const cx=G.tm[c.team].dir===1?L-2:2,cy=p.y<W/2?2:W-2,dx=cx-p.x,dy=cy-p.y,d=hyp(dx,dy)||1,r=Math.min(d,10);c.spot={x:p.x+dx/d*r,y:p.y+dy/d*r}}
    p.cel=1;const d=hyp(c.spot.x-p.x,c.spot.y-p.y);if(d<.6)return move(p,0,0,0,dt);return goTo(p,c.spot.x,c.spot.y,(d>3?RUN*.85:JOG*.7),dt)}
  if(p.t===c.team&&!p.gk&&dist(p,s)<35){p.cel=1;const tx=s.x-sgn(s.x-L/2)*1.6+(p.i%2?.9:-.9),ty=s.y+(p.i%3-1)*1.3,d=hyp(tx-p.x,ty-p.y);
    if(d<.7)return move(p,0,0,0,dt);return goTo(p,tx,ty,d>6?RUN*.8:d>2.5?JOG:JOG*.55,dt)}
  move(p,0,0,0,dt);
}
function integrate(dt){
  const all=allOn();
  for(const p of all){
    p.x=clamp(p.x+p.vx*dt,-4,L+4);p.y=clamp(p.y+p.vy*dt,-4,W+4);
    const v=hyp(p.vx,p.vy);
    const bo=G.ball.owner,duel=!!bo&&bo.t!==p.t&&G.press[p.t]&&G.press[p.t][0]===p&&dist(p,bo)<6.5;
    p.duel=duel;
    const watch=G.state==='play'&&G.ball.owner!==p&&!isCtl(p)&&(p.gk?v<5.6:(duel&&v<5.6)||v<1.1)&&!(p.run&&p.runT>0)&&p.slide<=0&&p.dive<=0&&p.fall<=0;
    if(watch){const bx=G.ball.x-p.x,by=G.ball.y-p.y,n0=hyp(bx,by)||1,k=Math.min(1,dt*7);p.fx+=(bx/n0-p.fx)*k;p.fy+=(by/n0-p.fy)*k;const n=hyp(p.fx,p.fy)||1;p.fx/=n;p.fy/=n}
    else if(v>.5&&p.slide<=0&&p.dive<=0&&p.fall<=0){const k=Math.min(1,dt*12);p.fx+=(p.vx/v-p.fx)*k;p.fy+=(p.vy/v-p.fy)*k;const n=hyp(p.fx,p.fy)||1;p.fx/=n;p.fy/=n}
    else if(v<.5&&G.state==='play'&&G.ball.owner!==p){const bx=G.ball.x-p.x,by=G.ball.y-p.y,n=hyp(bx,by)||1;p.fx+=(bx/n-p.fx)*.08;p.fy+=(by/n-p.fy)*.08;const m=hyp(p.fx,p.fy)||1;p.fx/=m;p.fy/=m}
  }
  for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){
    const a=all[i],c=all[j],dx=c.x-a.x,dy=c.y-a.y,d=hyp(dx,dy);
    if(d<.75&&d>.001){const k=(.75-d)/2/d;a.x-=dx*k;a.y-=dy*k;c.x+=dx*k;c.y+=dy*k}
  }
}
function ballStep(dt){
  const b=G.ball,o=b.owner;
  if(o!==G.lastOwn){G.lastOwn=o;G.ownT=0}else G.ownT=(G.ownT||0)+dt;
  if(G.state==='set'&&G.sp&&G.sp_b){b.x=G.sp_b.x;b.y=G.sp_b.y;b.h=G.sp.type==='throw'?2.1:0;b.vx=b.vy=b.vz=0;return}
  if(o){
    if(b.hands){
      if(o.thr){b.x=o.x+o.fx*.1;b.y=o.y+o.fy*.1;b.h=2.1}else{b.x=o.x+o.fx*.3;b.y=o.y+o.fy*.3;b.h=1}
    }else{ // conduite : le joueur pousse le ballon à chaque foulée, plus loin en sprint
      const s=hyp(o.vx,o.vy),step=Math.floor(o.ph/Math.PI);
      if(step!==o.lstep){o.lstep=step;if(s>1.5&&(step%2===0||s>6.8)){o.tT=0;o.tch=.22+s*.08+(s>6.8?.6:0)*(1.15-o.at.sp*.4)}}
      o.tT=(o.tT||0)+dt;const push=(o.tch||0)*Math.exp(-o.tT*2.4),k=Math.min(1,dt*(s>6?4.5:9));
      if(o.bdx===undefined){o.bdx=o.fx;o.bdy=o.fy}o.bdx+=(o.fx-o.bdx)*k;o.bdy+=(o.fy-o.bdy)*k;const n=hyp(o.bdx,o.bdy)||1,r=.42+push;
      b.x=o.x+o.bdx/n*r;b.y=o.y+o.bdy/n*r;b.h=0;
      if(G.state==='play'&&(s>6.8||push>.5))for(const q of on(G.tm[1-o.t])){if(q.stun<=0&&q.slide<=0&&hyp(q.x-b.x,q.y-b.y)<.65&&Math.random()<(push>.5?.1:.05)&&onTouch(q)){b.owner=q;o.kcd=.4;o.pend=null;if(q.t===0&&!G.demo)G.ctl=q;break}}}
    b.vx=o.vx;b.vy=o.vy;b.vz=0;b.spin=0;
    if(G.state==='play'&&(b.x<0||b.x>L||b.y<0||b.y>W)){b.owner=null;b.last=o.t;b.lastP=o;checkOut()}
    return;
  }
  if(b.spin){b.vx+=-b.spin*b.vy*dt;b.vy+=b.spin*b.vx*dt;b.spin*=Math.exp(-.35*dt)}
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(b.h>0||b.vz>0){
    const vv=hyp(b.vx,b.vy),cd=(b.kind==='shot'||b.kind==='clear')?.0105:0; // traînée de l'air (frappes et dégagements)
    if(b.kind==='shot'&&Math.abs(b.spin)<.15&&vv>23){if(b.kxid!==b.kid){b.kxid=b.kid;b.kx=Math.random()*6.3;b.ka=rnd(.8,2.2)}const ka=b.ka*Math.sin(G.t*8.5+b.kx);b.vx+=-b.vy/vv*ka*dt;b.vy+=b.vx/vv*ka*dt} // ballon flottant
    b.vz-=(9.8+b.dip)*dt;b.vz*=Math.exp(-cd*Math.abs(b.vz)*dt);b.h+=b.vz*dt;const f=Math.exp(-(.06+cd*vv)*dt);b.vx*=f;b.vy*=f;
    if(b.h<=0){b.h=0;b.dip=0;if(b.vz<-1.5){const e=(WX.kind==='pluie'?.42:.52)-Math.min(.1,-b.vz*.006);b.vz=-b.vz*e;const fr=WX.kind==='pluie'?.9:.82;b.vx*=fr;b.vy*=fr;b.spin*=.5}else b.vz=0}
  }else{const v=hyp(b.vx,b.vy),wf=WX.kind==='pluie'?.75:WX.kind==='neige'?1.45:1,f=Math.exp(-.5*dt)*Math.max(0,1-1.1*wf*dt/(v||1));b.vx*=f;b.vy*=f;if(v<.15)b.vx=b.vy=0}
  goalFrame(dt);
}
function goalFrame(dt){
  const b=G.ball,R=BR+PR;
  for(const gx of [0,L]){
    for(const py of [W/2-GW/2,W/2+GW/2])if(b.h<GH+BR){
      const dx=b.x-gx,dy=b.y-py,d=hyp(dx,dy);
      if(d<R&&d>1e-4){const nx=dx/d,ny=dy/d,vn=b.vx*nx+b.vy*ny;if(vn<0){b.vx-=1.6*vn*nx;b.vy-=1.6*vn*ny;b.spin*=.3;thud(.9,1600);flash('Poteau !');com('post',{p:b.lastP?b.lastP.name:''},{p:3});if(b.lastP)react(b.lastP,'handsHead',2);crowdTo(.45,1.2)}b.x=gx+nx*R;b.y=py+ny*R}
    }
    if(Math.abs(b.y-W/2)<GW/2){
      const dx=b.x-gx,dh=b.h-GH,d=hyp(dx,dh);
      if(d<R&&d>1e-4){const nx=dx/d,nh=dh/d,vn=b.vx*nx+b.vz*nh;if(vn<0){b.vx-=1.6*vn*nx;b.vz-=1.6*vn*nh;thud(.9,1600);flash('Transversale !')}b.x=gx+nx*R;b.h=Math.max(0,GH+nh*R)}
    }
    const o=gx?1:-1,depth=(b.x-gx)*o;
    if(depth>0&&depth<GD+.5&&Math.abs(b.y-W/2)<GW/2+.2&&b.h<GH+.1){
      const top=GH-depth/GD*GH*.2;
      if(depth>GD-BR){b.x=gx+o*(GD-BR);if(b.vx*o>0){b.vx*=-.15;nets[gx?1:0].shake=.7}}
      if(Math.abs(b.y-W/2)>GW/2-BR){b.y=W/2+sgn(b.y-W/2)*(GW/2-BR);b.vy*=-.2}
      if(b.h>top-BR){b.h=top-BR;b.vz=Math.min(0,b.vz)}
      const f=Math.exp(-3*dt);b.vx*=f;b.vy*=f;b.spin=0;
    }
  }
}
function handsOK(p){const b=G.ball;return !(b.last===p.t&&b.lastP&&b.lastP!==p&&['pass','through','clear','throw'].includes(b.kind))}
function touchBall(){
  const b=G.ball;if(b.owner||G.state!=='play')return;const hb=b.h;
  const sp=hyp(b.vx,b.vy);let best=null,bd=9,mode='';
  for(const p of allOn()){
    if(p.kcd>0||(p.stun>0&&p.dive<=0)||p.slide>0||p.fall>0||p.pend)continue;
    const d=dist(p,b);
    if(p.gk&&inBox(p)&&handsOK(p)){if(b.h<2.6&&d<(p.dive>0?2:1.3)&&d<bd){best=p;bd=d;mode='hands'}continue}
    if(d>(b.target===p&&b.last===p.t&&sp<17?1.45:.95))continue;
    if(b.h<1.55){
      if(sp>18&&(b.kind==='shot'||b.last!==p.t)){if(d<.55&&d<bd){best=p;bd=d;mode='block'}continue}
      if(d<bd){best=p;bd=d;mode='feet'}
    }else if(b.h<2.75&&d<bd){best=p;bd=d;mode='head'}
  }
  if(!best)return;
  const p=best,T=G.tm[p.t];
  if(mode==='hands'&&sp>11&&b.last!==p.t){ // arrêt du gardien
    if(b.roll===b.kid)return;b.roll=b.kid;
    if(b.shotKid===b.kid)G.tm[b.last].st.sot++;
    const q=(isHum(p)?.86:G.D.gk)-(sp-11)*.022-(p.dive>0?.08:0)-(b.h>1.9?.12:0),r=Math.random();
    if(r>=q){
      if(r<q+.34){const fw=Math.random()<.3;b.vx=fw?b.vx*.22:-b.vx*rnd(.12,.3);b.vy=sgn(b.vy||rnd(-1,1))*(fw?rnd(10,13):rnd(5,9));b.vz=3;b.last=p.t;b.lastP=p;b.kid++;p.kcd=.6;thud(.5);flash('Parade !');react(b.lastP&&b.lastP.t!==p.t?b.lastP:null,'handsHead',1.4);com('parry',{gk:p.name},{p:3,then:'cons_save',thenP:.35})}
      else if(p.dive<=0)p.stun=.6;
      return;
    }
    flash('Arrêt !');if(b.lastP&&b.lastP.t!==p.t)react(b.lastP,'handsHead',1.4);
    com('save',{gk:p.name},{p:2,then:'cons_save',thenP:.2});
  }
  if(!onTouch(p))return;
  if(mode==='block'){b.vx=-b.vx*.35+rnd(-3,3);b.vy=-b.vy*.35+rnd(-3,3);b.vz=rnd(0,3);b.kid++;p.kcd=.4;thud(.6);flash('Contré !');return}
  if(mode==='head'){
    const human=isCtl(p),HI=G.INS[p.t],[ax,ay]=att(T,p.x,p.y),[,oy]=att(T,0,0);
    if(human&&p.one>0&&p.oneK==='sh')return header(p,'shot',HI.dy*3);
    if(!human&&ax>86&&Math.abs(ay-W/2)<14&&p.grp>1)return header(p,'shot');
    if(ax<30&&!human)return header(p,'clear');
    const m=pickMate(p,human&&hyp(HI.dx,HI.dy)>.2?HI.dx:T.dir,human?HI.dy:0);
    if(m){header(p,m);if(isHum(p))G.C[p.t]=m}else header(p,'clear');return;
  }
  if(mode==='feet'&&!p.gk&&sp>13.5&&b.lastP!==p&&Math.random()<(sp-13.5)*.045*(1.15-p.at.pa)){ // contrôle raté
    b.vx=b.vx*.22+p.fx*2.6;b.vy=b.vy*.22+p.fy*2.6;b.vz=Math.random()<.4?1.6:0;p.kcd=.25;thud(.2);return}
  b.owner=p;b.target=null;b.h=0;b.vz=0;b.spin=0;b.dip=0;p.run=null;b.hands=mode==='hands';
  if(p.gk){p.hold=b.hands?rnd(1.4,2.6):.4;p.dive=Math.min(p.dive,.15);if(b.hands){p.ct=0;p.ctH=hb>1.7}}
  if(!p.gk&&hb>.95&&!(p.one>0)){p.kn='receive';p.kS=.45;p.kAD=p.kA=.5}
  if(!p.gk&&G.tm[p.t].cpu&&hb>.6&&p.grp>1){const [ax,ay]=att(G.tm[p.t],p.x,p.y);if(ax>86&&Math.abs(ay-W/2)<13&&Math.random()<.65){G.noWind=true;G.volH=hb;b.h=hb;shoot(p,rnd(.4,.75),rnd(-3,3));G.noWind=false;G.volH=0;return}}
  if(isHum(p)&&!p.gk){
    G.C[p.t]=p;
    if(p.one>0){p.one=0;const I=G.INS[p.t],m=hyp(I.dx,I.dy);
      if(p.oneK==='sh'){G.noWind=true;G.volH=hb;b.h=hb;shoot(p,hb>.6?.5:.3,Math.abs(I.dy)>.25?I.dy*3.3:(p.y<W/2?2.3:-2.3));G.noWind=false;G.volH=0}
      else{const q=pickMate(p,m>.2?I.dx/m:p.fx,m>.2?I.dy/m:p.fy);if(q){passGround(p,q);G.C[p.t]=q}}}
  }
}

/* =========================================================
   12. ARBITRES, CÉLÉBRATION, RALENTI
   ========================================================= */
function refsStep(dt){
  const [r,a1,a2]=G.refs,b=G.ball;
  const tx=clamp(b.x-sgn(b.x-L/2||1)*9,8,L-8),ty=clamp(b.y+(b.y<W/2?11:-11),4,W-4),d=hyp(tx-r.x,ty-r.y);
  if(d>.4){const s=Math.min(d>10?7:4.5,d*1.5);r.vx+=((tx-r.x)/d*s-r.vx)*Math.min(1,dt*4);r.vy+=((ty-r.y)/d*s-r.vy)*Math.min(1,dt*4)}else{r.vx*=.8;r.vy*=.8}
  const t0=G.tm.find(T=>T.dir===1),t1=G.tm.find(T=>T.dir===-1);
  const sl=T=>{const xs=on(T).map(q=>q.x).sort((a,c)=>T.dir===1?a-c:c-a);return xs[1]??(T.dir===1?0:L)};
  const x1=clamp(Math.min(sl(t0),b.x),0,L/2),x2=clamp(Math.max(sl(t1),b.x),L/2,L);
  for(const [a,x,y] of [[a1,x1,-1.3],[a2,x2,W+1.3]]){const dd=x-a.x;a.vx+=((clamp(dd*2,-7,7))-a.vx)*Math.min(1,dt*4);a.vy=(y-a.y)*2;}
  for(const o of G.refs){o.x+=o.vx*dt;o.y+=o.vy*dt;const v=hyp(o.vx,o.vy);
    if(o.i===0){const bx=b.x-o.x,by=b.y-o.y,n=hyp(bx,by)||1;o.fx=bx/n;o.fy=by/n}else{o.fx=0;o.fy=o.i===1?1:-1}
    o.up-=dt;if(o.card)o.card.t-=dt;}
}
let KN=[];
function record(dt){
  G.recAcc+=dt;if(G.recAcc<1/30)return;G.recAcc=0;
  const ps=[...G.tm[0].ps,...G.tm[1].ps],f=new Float32Array(ps.length*20+5);let k=0;
  for(const p of ps){f.set([p.x,p.y,p.fx,p.fy,hyp(p.vx,p.vy),p.ph,p.kA,p.kAD||0,KN.indexOf(p.kn),p.sl,p.dive,p.ddir,p.head,p.fall,p.fallD||1.5,p.thr||0,(p.gkh?1:0)+(p.ctH?2:0),p.ct,p.feint,p.stun],k);k+=20}
  const b=G.ball;f.set([b.x,b.y,b.h,b.vx,b.vy],k);G.rec.push(f);if(G.rec.length>270)G.rec.shift();
}
function playFrame(f){
  const ps=[...G.tm[0].ps,...G.tm[1].ps];let k=0;
  for(const p of ps){p.x=f[k];p.y=f[k+1];p.fx=f[k+2];p.fy=f[k+3];const s=f[k+4];p.vx=p.fx*s;p.vy=p.fy*s;p.ph=f[k+5];p.kA=f[k+6];p.kAD=f[k+7];p.kn=KN[f[k+8]]||null;p.sl=f[k+9];p.dive=f[k+10];p.ddir=f[k+11];p.head=f[k+12];p.fall=f[k+13];p.fallD=f[k+14];p.thr=f[k+15];p.gkh=f[k+16]&1;p.ctH=f[k+16]&2;p.ct=f[k+17];p.feint=f[k+18];p.stun=f[k+19];k+=20}
  const b=G.ball;b.owner=null;b.x=f[k];b.y=f[k+1];b.h=f[k+2];b.vx=f[k+3];b.vy=f[k+4];
}

/* =========================================================
   13. ENTRÉES (clavier, manette, tactile)
   ========================================================= */
const K=new Set(),TS={mx:0,my:0},MAP={pa:['KeyJ'],sh:['KeyK'],th:['KeyL'],lb:['KeyI'],sp:['ShiftLeft','ShiftRight'],sw:['Space','KeyE','KeyQ','KeyU'],fe:['KeyO','KeyH']};
const MOVE={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
const active=()=>G&&!G.demo&&G.state!=='end'&&$('menu').hidden&&$('ht').hidden&&$('subsOv').hidden&&$('edit').hidden&&$('cupOv').hidden;
addEventListener('keydown',e=>{if(e.code==='KeyF'&&!e.repeat&&!/INPUT|TEXTAREA/.test((e.target&&e.target.tagName)||'')){const f=document.getElementById('fpsBox');f.hidden=!f.hidden;f.textContent='…'}

  if(!active())return;
  if(e.code==='KeyP'||e.code==='Escape'){e.preventDefault();togglePause();return}
  if(e.code==='KeyC'){cycleCam();return}
  if(MOVE[e.code]||Object.values(MAP).some(a=>a.includes(e.code))||(G.p2&&Object.values(MAP2).some(a=>a.includes(e.code))))e.preventDefault();
  K.add(e.code);
});
addEventListener('keyup',e=>K.delete(e.code));
addEventListener('blur',()=>{K.clear();if(active()&&G.state!=='pause')togglePause()});
let padStart=false,padCam=false;
const vR=new THREE.Vector3(),vF=new THREE.Vector3();
function camRight(){vR.setFromMatrixColumn(camera.matrixWorld,0);vR.y=0;vR.normalize();return {x:vR.x,y:vR.z}}
const MAP2={pa:['Numpad1','KeyN'],sh:['Numpad2','KeyM'],th:['Numpad3','Comma'],lb:['Numpad5','Period'],sp:['ShiftRight','Numpad0'],sw:['NumpadEnter','Numpad6','Enter'],fe:['Numpad4','Slash']};
const MOVE2={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
// manette : zone morte circulaire, croix sur boutons (standard) ou sur axes (pilotes génériques)
function padRead(gp){const st=gp.mapping==='standard';let ax=gp.axes[0]||0,ay=gp.axes[1]||0;const m=hyp(ax,ay);
  if(m<.18){ax=0;ay=0}else{const k=Math.min(1,(m-.18)/.82)/m;ax*=k;ay*=k}
  const bt=i=>!!(gp.buttons[i]&&(gp.buttons[i].pressed||gp.buttons[i].value>.5));
  if(bt(12))ay-=1;if(bt(13))ay+=1;if(bt(14))ax-=1;if(bt(15))ax+=1;
  if(!st){const hv=gp.axes[9];if(hv!==undefined&&hv>=-1.01&&hv<=1.01){const D=[[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]][Math.round((hv+1)*3.5)];if(D){ax+=D[0];ay+=D[1]}}
    else if(gp.axes.length>=8&&gp.axes.length<9&&(Math.abs(gp.axes[6])>.5||Math.abs(gp.axes[7])>.5)){ax+=Math.round(gp.axes[6]);ay+=Math.round(gp.axes[7])}}
  let rx=gp.axes[2]||0,ry=gp.axes[3]||0;if(hyp(rx,ry)<.25){rx=0;ry=0}
  return {ax,ay,rx,ry,bt}}
function rumble(t,ms,s,w){try{const gps=[...(navigator.getGamepads?navigator.getGamepads():[])].filter(g=>g&&g.connected),gp=gps[G&&G.p2?t:0];
  if(gp&&gp.vibrationActuator)gp.vibrationActuator.playEffect('dual-rumble',{duration:ms,strongMagnitude:s,weakMagnitude:w})}catch(e){}}
// navigation des menus à la manette : stick ou croix pour se déplacer, A valider, B retour, Start lancer, LB/RB onglets
const PADN={prev:{},rep:0,dir:''};
function padMenu(){let gp=null;try{for(const g of (navigator.getGamepads?navigator.getGamepads():[]))if(g&&g.connected){gp=g;break}}catch(e){}
  if(!gp)return;const R=padRead(gp),now=performance.now();
  const ov=[...document.querySelectorAll('.ov')].filter(e=>!e.hidden).pop();
  const press=i=>{const b=R.bt(i),was=PADN.prev[i];PADN.prev[i]=b;return b&&!was};
  const btn=[0,1,3,4,5,9].reduce((o,i)=>(o[i]=press(i),o),{});const oid=ov?ov.id:'';
  if(PADN.ov!==oid){PADN.ov=oid;btn[9]=false;btn[0]=false}if(!ov)return;
  const els=[...ov.querySelectorAll('button:not([disabled]),input,select,.tb')].filter(e=>e.offsetParent!==null);
  let cur=document.activeElement;if(!els.includes(cur))cur=null;
  const foc=e=>{if(!e)return;document.querySelectorAll('.padf').forEach(x=>x.classList.remove('padf'));e.classList.add('padf');if(e.classList.contains('tb')&&!e.hasAttribute('tabindex'))e.setAttribute('tabindex','-1');e.focus({preventScroll:true});e.scrollIntoView({block:'nearest',inline:'nearest'})};
  let dx=Math.abs(R.ax)>.5?Math.sign(R.ax):0,dy=Math.abs(R.ay)>.5?Math.sign(R.ay):0;if(dx&&dy){if(Math.abs(R.ax)>Math.abs(R.ay))dy=0;else dx=0}
  const d=dx||dy?dx+','+dy:'';
  if(d&&(d!==PADN.dir||now>PADN.rep)){PADN.rep=now+(d!==PADN.dir?380:130);
    if(!cur)foc(ov.querySelector('.big:not([disabled])')||els[0]);
    else{const a=cur.getBoundingClientRect(),cx=a.left+a.width/2,cy=a.top+a.height/2;let best=null,bs=1e9;
      for(const e of els){if(e===cur)continue;const r=e.getBoundingClientRect(),vx=r.left+r.width/2-cx,vy=r.top+r.height/2-cy,al=vx*dx+vy*dy;if(al<4)continue;const pe=Math.abs(vx*dy-vy*dx),sc=al+pe*2.4;if(sc<bs){bs=sc;best=e}}
      if(best)foc(best)}}
  PADN.dir=d;if(!d)PADN.rep=0;
  if(btn[0]&&ov.id!=='intro'){if(cur){if(cur.tagName==='INPUT')cur.focus();else cur.click()}else foc(ov.querySelector('.big:not([disabled])')||els[0])}
  if(btn[1]){const back={edit:'eCancel',subsOv:'subBack',pause:'resume',cupOv:'cupQuit'}[ov.id];if(back&&$(back))$(back).click()}
  if(btn[9]){const go={menu:'start',intro:'inGo',ht:'second',end:'again',cupOv:'cupPlay',pause:'resume'}[ov.id];if(go&&$(go)&&!$(go).disabled){padStart=true;$(go).click()}}
  if((btn[4]||btn[5])&&ov.id==='menu'){const tb=[...$('tabs').querySelectorAll('button')],i=tb.findIndex(b=>b.getAttribute('aria-pressed')==='true');const n=tb[(i+(btn[5]?1:-1)+tb.length)%tb.length];if(n)n.click()}
  if(btn[3]&&ov.id==='menu'){set.slot=set.slot?0:1;buildMenu()}
}
setInterval(padMenu,50);
addEventListener('gamepadconnected',e=>{const n=$('padInfo');if(n){n.textContent='Manette connectée : '+((e.gamepad&&e.gamepad.id)||'').replace(/\(.*?\)/g,'').trim().slice(0,40)+' · A valider · B retour · Start coup d’envoi · Y équipe A/B · LB/RB onglets';n.hidden=false;clearTimeout(n._t);n._t=setTimeout(()=>n.hidden=true,7000)}});
addEventListener('gamepaddisconnected',()=>{const n=$('padInfo');if(n){n.textContent='Manette déconnectée';n.hidden=false;clearTimeout(n._t);n._t=setTimeout(()=>n.hidden=true,4000)}});
function readInput(){
  if(G.p2){G.HT=1;readInputOf(1);G.HT=0}
  readInputOf(0);
}
function readInputOf(pl){
  let mx=0,my=0;const h={},two=G.p2,mv=two&&pl===1?MOVE2:MOVE,mp=two&&pl===1?MAP2:MAP;
  for(const c of K){const m=mv[c];if(m&&!(two&&pl===0&&MOVE2[c])){mx+=m[0];my+=m[1]}}
  for(const k in mp)if(mp[k].some(c=>K.has(c))||(pl===0&&TS[k]))h[k]=1;
  if(pl===0){mx+=TS.mx;my+=TS.my}
  try{let gi=-1;for(const gp of (navigator.getGamepads?navigator.getGamepads():[])){
    if(!gp||!gp.connected)continue;gi++;if(two&&gi!==pl)continue;if(!two&&pl!==0)continue;const R=padRead(gp),bt=R.bt;
    mx+=R.ax;my+=R.ay;if(hyp(R.rx,R.ry)>.75)h.fe=1;
    if(bt(0))h.pa=1;if(bt(2))h.sh=1;if(bt(3))h.th=1;if(bt(1))h.lb=1;if(bt(5)||bt(7))h.sp=1;if(bt(4)||bt(6))h.sw=1;if(bt(10)||bt(11))h.fe=1;
    if(bt(9)){if(!padStart&&active()&&G.state!=='intro')togglePause();padStart=true}else padStart=false;
    if(bt(8)){if(!padCam&&active())cycleCam();padCam=true}else padCam=false;
  }}catch(e){}
  const m=hyp(mx,my);if(m>1){mx/=m;my/=m}
  // conversion relative à la caméra -> repère du terrain
  vR.setFromMatrixColumn(camera.matrixWorld,0);vR.y=0;vR.normalize();
  camera.getWorldDirection(vF);vF.y=0;vF.normalize();
  const dx=vR.x*mx-vF.x*my,dy=vR.z*mx-vF.z*my;
  const pb=G.PB||(G.PB=[{},{}]),p={};for(const k in MAP)p[k]=h[k]&&!pb[pl][k];
  pb[pl]=h;G.INS[pl]={mx,my,dx,dy,cx:mx,h,p};
}

/* =========================================================
   14. BOUCLE DE JEU
   ========================================================= */
function update(dt){
  G.t+=dt;readInput();
  if(flashT>0){flashT-=dt;if(flashT<=0&&G.state==='play')showMsg('')}
  if(sayT>0){sayT-=dt;if(sayT<=0)$('say').classList.remove('on')}
  for(const tr of G.tr)tr.t-=dt;
  if(G.state==='intro'){G.introT-=dt;if(G.introT<=0||G.in.p.pa||G.in.p.sh||G.in.p.sw)endIntro();return}
  if(G.so&&G.state==='play'){G.so.wait+=dt;if(G.so.wait>3.2||(G.ball.owner&&G.ball.owner.gk&&G.ball.owner.t!==G.so.turn))soResult(false)}
  const clock=['play','set','stop','cel'].includes(G.state)&&!G.so;
  if(clock){
    G.hel+=dt;
    const m=minute(),base=G.half*45;
    if(m>=base&&!G.add[G.half]&&!G.demo){G.add[G.half]=clamp(1+Math.round(G.stops/5+rnd(2)),1,5);$('add').hidden=false;$('add').textContent='+'+G.add[G.half];com('added',{n:G.add[G.half]+(G.add[G.half]>1?' minutes':' minute')},{p:1});feed('#0f9d58',`Temps additionnel : ${G.add[G.half]} min`)}
    if(G.add[G.half]&&m>=base+G.add[G.half]&&(G.state==='play'||G.state==='set')&&!G.demo){return endHalf()}
    const o=G.ball.owner;if(G.state==='play')G.tm[o?o.t:G.ball.last].st.poss+=dt;
  }
  if(G.state==='replay')return replayStep(dt);
  if(G.state==='cut')return;
  if(G.state==='play'&&!G.demo){human(dt);if(G.p2){G.HT=1;try{human(dt)}finally{G.HT=0}}}
  if(G.state==='set')execSet(dt);
  if(G.state==='play')roles();
  for(const T of G.tm)for(const p of on(T))stepPlayer(p,dt);
  integrate(dt);ballStep(dt);refsStep(dt);
  if(G.state==='play'){
    touchBall();checkOut();
    const ot=G.ball.owner?G.ball.owner.t:-1;
    {const ow=G.ball.owner;if(ow&&ow!==CM.own){CM.own=ow;if(!G.demo&&!ow.gk&&G.t-CM.last>4.2&&Math.random()<.4){const [ax]=att(G.tm[ow.t],ow.x,ow.y);com(ax>86?'pbpBox':ax>58?'pbpAtt':'pbp',{p:ow.name,t:G.tm[ow.t].d.name,nk:G.tm[ow.t].d.nick},{p:0})}}
     if(!G.demo&&G.t-CM.last>30)calmCom()}
    if(ot!==G.lastOT){if(ot===1&&!G.demo&&set.swm==='auto')switchCtl(true);
      if(ot>=0&&G.lastOT>=0)transition(ot);G.lastOT=ot}
    for(const t of [0,1])if(isHumT(t)&&G.C[t]&&G.C[t].off){G.HT=t;switchCtl(true);G.HT=0}
  }else if(G.state==='stop'){
    G.stopT-=dt;if(G.stopT<=0){G.stops++;showMsg('');const f=G.after;G.after=null;G.state='wait';f&&f()}
  }else if(G.state==='cel'){
    G.cel.t-=dt;
    if(G.cel.rec>0){G.cel.rec-=dt;record(dt)}
    if(G.cel.t<=0)startReplay();
  }
  if(G.state==='play'||G.state==='set'||G.state==='stop')record(dt);
}
function startReplay(){
  showMsg('');
  if(G.demo||G.rec.length<30){afterGoal();return}
  G.state='replay';G.rp={i:Math.max(0,G.rec.length-200),t:0,save:null};$('badge').hidden=false;
  if(set.exc==='oui'&&G.lastGoalT!=null&&G.t-G.lastGoalT<12&&Math.random()<.6)sfx('en_goal',{g:.85});
}
function replayStep(dt){
  const r=G.rp;r.t+=dt*30*.6;const i=Math.floor(r.i+r.t);
  if(i>=G.rec.length||G.in.p.pa||G.in.p.sh||G.in.p.sw){$('badge').hidden=true;afterGoal();return}
  playFrame(G.rec[i]);
}
function afterGoal(){
  G.rec=[];for(const p of allOn())p.cel=0;
  const sc=G.cel.team;G.cel=null;setPiece({type:'ko',team:1-sc});
}
function endHalf(){
  whistle(.5,G.half===2?3:2);showMsg('');
  if(G.half===2){return endMatch()}
  G.state='ht';fillStats($('htStats'));$('htS').textContent=`${G.tm[0].d.id} ${G.tm[0].score} – ${G.tm[1].score} ${G.tm[1].d.id}`;$('htG').textContent=scorers();
  $('ht').hidden=false;$('second').focus();com('ht',{},{p:3,then:'cons_ht',thenP:.9});
}
function secondHalf(){
  $('ht').hidden=true;G.half=2;G.hel=0;$('add').hidden=true;G.rec=[];com('sh',{},{p:2});
  G.tm.forEach(T=>{T.dir*=-1;for(const p of T.ps)p.st=Math.min(1,p.st+.3)});
  setPiece({type:'ko',team:1-G.koTeam},true);app.focus({preventScroll:true});
}
function scorers(){return G.goals.map(g=>`${g.name} ${g.min}`).join(' · ')||'Pas de but'}
function fillStats(el){
  const a=G.tm[0].st,b=G.tm[1].st,tp=a.poss+b.poss||1;
  const rows=[['Possession',Math.round(a.poss/tp*100)+'%',Math.round(b.poss/tp*100)+'%'],['Tirs',a.shots,b.shots],['Tirs cadrés',a.sot,b.sot],
    ['Passes réussies',a.passes?Math.round(a.passOK/a.passes*100)+'%':'–',b.passes?Math.round(b.passOK/b.passes*100)+'%':'–'],['Corners',a.corners,b.corners],['Fautes',a.fouls,b.fouls],['Hors-jeu',a.offs,b.offs],['Cartons jaunes',a.yel,b.yel],['Cartons rouges',a.red,b.red]];
  el.innerHTML=`<tr><td>${G.tm[0].d.id}</td><td></td><td>${G.tm[1].d.id}</td></tr>`+rows.map(r=>`<tr><td>${r[1]}</td><td>${r[0]}</td><td>${r[2]}</td></tr>`).join('');
}
function lineup(){ // alignement face à la tribune principale
  G.tm.forEach((T,t)=>on(T).forEach((p,i)=>{const s=t?1:-1;Object.assign(p,{x:L/2+s*(1.6+i*1.05),y:W/2+.4,vx:0,vy:0,fx:0,fy:1})}));
  G.refs.forEach((r,i)=>Object.assign(r,{x:L/2+(i-1)*.9,y:W/2-.1,vx:0,vy:0,fx:0,fy:1}));
}
function endIntro(){$('intro').hidden=true;setPiece({type:'ko',team:G.koTeam},true);G.refs.forEach((r,i)=>{r.x=i?L/2+(i===1?-20:20):L/2-8;r.y=i===1?-1.3:i===2?W+1.3:W/2+12});G.state='set';app.focus({preventScroll:true});com('kickoff',{},{p:3})}
$('inGo').addEventListener('click',()=>{if(G&&G.state==='intro')endIntro()});
/* ——— tirs au but ——— */
function startShootout(){
  G.state='stop';G.so={sc:[0,0],n:[0,0],turn:Math.random()<.5?0:1,wait:0,log:[[],[]]};
  whistle(.6,2);feed('#ffd400','Tirs au but');say('Place aux tirs au but !',1);
  for(const T of G.tm)T.order=on(T).filter(p=>!p.gk).sort((a,c)=>c.at.sh-a.at.sh);
  showMsg('Tirs au but');G.stopT=99;setTimeout(soKick,1800);
}
function soKick(){
  if(!G||!G.so||G.so.over)return;const so=G.so,T=G.tm[so.turn],k=T.order[so.n[so.turn]%T.order.length];so.wait=0;so.done=false;
  setPiece({type:'pk',team:so.turn,kicker:k},true);showMsg(`Tirs au but ${so.sc[0]} - ${so.sc[1]}`,`${T.d.id} · ${k.num} ${k.name}`);
}
function soResult(scored){
  const so=G.so;if(!so||so.done)return;so.done=true;const t=so.turn;so.n[t]++;so.sc[t]+=scored?1:0;so.log[t].push(scored);
  G.state='stop';G.stopT=99;G.after=null;G.ball.owner=null;if(scored){nets[G.ball.x>L/2?1:0].shake=1;crowdTo(.5,1.5)}
  say(scored?pick(['Transformé !','Il ne tremble pas','Dans le filet']):pick(['Arrêté !','Raté !','Le gardien a deviné']),1);
  const [a,b]=so.sc,[na,nb]=so.n,rem=n=>Math.max(0,5-n);
  let win=-1;if(na<=5&&nb<=5){if(a>b+rem(nb))win=0;else if(b>a+rem(na))win=1}if(win<0&&na>=5&&na===nb&&a!==b)win=a>b?0:1;
  showMsg(`${so.log[0].map(x=>x?'●':'○').join(' ')}  |  ${so.log[1].map(x=>x?'●':'○').join(' ')}`,`${G.tm[0].d.id} ${a} - ${b} ${G.tm[1].d.id}`);
  if(win>=0){so.win=win;setTimeout(()=>{if(G.so!==so)return;so.over=true;endMatch()},2000);return}
  so.turn=1-t;setTimeout(soKick,1900);
}
function endMatch(){
  if(G.cupRound&&G.tm[0].score===G.tm[1].score&&!(G.so&&G.so.over)){if(!G.so)startShootout();return}
  if(G.comp&&COMP){const wasFinal=G.comp.final;compRecord();if(wasFinal&&COMP.champ===COMP.user)G.champ=1}
  G.state='end';showMsg('');
  const a=G.tm[0].score,c=G.tm[1].score;
  $('endT').textContent=a>c?'Victoire !':a<c?'Défaite':'Match nul';
  $('endS').textContent=`${G.tm[0].d.id} ${a} – ${c} ${G.tm[1].d.id}`+(G.so?` (t.a.b. ${G.so.sc[0]}-${G.so.sc[1]})`:'');$('endG').textContent=scorers();fillStats($('endStats'));
  if(G.so)$('endT').textContent=G.so.win===0?'Qualifié aux tirs au but !':'Éliminé aux tirs au but';
  $('again').textContent=G.comp?'Suite de la compétition':'Revanche';if(G.champ)$('endT').textContent=`Champion ! ${COMP.label}`;
  $('end').hidden=false;$('again').focus();if(G.champ)com('champ',{t:G.tm[0].d.name,c:COMP.label,nk:G.tm[0].d.nick},{p:5,ex:1});else com('ft',{},{p:5,then:'cons_ft',thenP:1,thenD:3000});
}

/* =========================================================
   15. RENDU : animation des corps, caméras, HUD
   ========================================================= */
const qTmp=new THREE.Quaternion(),vTmp=new THREE.Vector3(),lTmp=new THREE.Vector3();
const KIND=[['Frappe rasante','#3ee07a'],['Frappe enroulée','#ff9f1c'],['Lob','#ff3b5c']];
let lastHud='';
function syncScene(dt){
  const b=G.ball;
  const rp=G.state==='replay';
  for(const T of G.tm)for(const p of T.ps)if(!p.off){if(!rp)p.gkh=b.owner===p&&b.hands;charAnim(p,dt,false);if(set.gfx!=='rapide')headLook(p,dt)}
  for(const r of G.refs)charAnim(r,dt,true);
  {const ct=G.state==='cel'?G.cel.team:-1,ow=b.owner,pr=t=>ow&&ow.t===t&&att(G.tm[t],ow.x,ow.y)[0]>70?.4:0,ch=crowdU.ch.value,k=Math.min(1,dt*2);
   ch.x+=((ct===0?1:ct===1?0:pr(0))-ch.x)*k;ch.y+=((ct===1?1:ct===0?0:pr(1))-ch.y)*k;}
  WX.u.uT.value+=dt;WX.u.uC.value.set(camera.position.x*.55+G.cam.l.x*.45,0,camera.position.z*.55+G.cam.l.z*.45);
  GRADE.uniforms.uT.value=(GRADE.uniforms.uT.value+1.7)%100;crowdU.t.value=G.t;crowdU.x.value+=((G.state==='cel'?1:clamp(.12+(Math.abs(b.x-L/2)>30?.25:0)+(b.kind==='shot'&&!b.owner?.4:0),0,1))-crowdU.x.value)*Math.min(1,dt*2);
  ballMesh.position.copy(W3(b.x,b.h+BR,b.y));
  {const fast=!b.owner&&hyp(b.vx,b.vy)>17&&G.state!=='replay';if(fast)trailPts.unshift(ballMesh.position.clone());else trailPts.splice(Math.max(0,trailPts.length-2));
   if(trailPts.length>TRN)trailPts.length=TRN;for(let i=0;i<TRN;i++){const q=trailPts[Math.min(i,trailPts.length-1)]||ballMesh.position;trailPos.set([q.x,q.y,q.z],i*3);const f=1-i/TRN;trailCol.set([f,f*.95,f*.85],i*3)}
   trailG.attributes.position.needsUpdate=trailG.attributes.color.needsUpdate=true;trail.visible=trailPts.length>2}
  const v=hyp(b.vx,b.vy);
  if(v>.05&&!b.hands){vTmp.set(b.vy,0,-b.vx).normalize();qTmp.setFromAxisAngle(vTmp,v*dt/BR*(G.state==='replay'?.6:1));ballMesh.quaternion.premultiply(qTmp)}
  for(const n of nets){if(n.shake>0){n.shake-=dt;n.back.position.x=n.o*(GD+Math.sin(n.shake*40)*.2*n.shake)}else n.back.position.x=n.o*GD}
  const c=G.ctl,showC=!!c&&!c.off&&!G.demo&&!['replay','cel'].includes(G.state),spCam=G.state==='set'&&G.sp&&['fk','pk','corner'].includes(G.sp.type);
  ring.visible=showC&&!spCam;cone.visible=showC&&!spCam;
  {const c2=G.p2?G.C[1]:null,s2=!!c2&&!c2.off&&!['replay','cel'].includes(G.state);ring2.visible=s2;cone2.visible=s2;
   if(s2){ring2.position.set(c2.x-L/2,.03,c2.y-W/2);cone2.position.set(c2.x-L/2,2.25+Math.sin(G.t*6+1)*.06,c2.y-W/2);cone2.rotation.y-=dt*3}}
  {const def=showC&&G.state==='play'&&!(G.ball.owner&&G.ball.owner.t===0),nx=def?swCand():null;nxRing.visible=!!nx;if(nx){nxRing.position.x=nx.x-L/2;nxRing.position.z=nx.y-W/2}}
  if(showC){ring.position.x=c.x-L/2;ring.position.z=c.y-W/2;cone.position.set(c.x-L/2,2.25+Math.sin(G.t*6)*.06,c.y-W/2);cone.rotation.y+=dt*3}
  // jauge de puissance 3D
  const sp=G.sp,pkH=G.state==='set'&&sp&&sp.type==='pk'&&sp.team===0&&!G.demo;
  const ch=pkH?G.pk.c:G.chg.sh>0?G.chg.sh:G.chg.pa>0?G.chg.pa:G.chg.lb;const who=pkH?sp.taker:G.state==='set'&&sp?sp.taker:c;
  gauge.visible=!!who&&ch>0&&!G.demo;
  if(gauge.visible){
    gauge.position.set(who.x-L/2,2.7,who.y-W/2);gauge.quaternion.copy(camera.quaternion);
    const f=gauge.userData.fill;f.scale.x=Math.max(.02,ch);
    const kind=pkH?['Penalty',ch>.85?'#ff3b5c':'#3ee07a']:G.chg.sh>0?(G.state==='set'?['Coup franc','#ff9f1c']:set.shot==='manuel'?['Tir manuel · '+KIND[shotKind(ch)][0].toLowerCase(),KIND[shotKind(ch)][1]]:KIND[shotKind(ch)]):G.chg.pa>0?[(G.chg.k==='th'?'Profondeur':'Passe')+' · '+{assist:'assistée',semi:'semi',manuel:'manuelle'}[set.pass],'#7cc4ff']:['Centre / passe longue','#7cc4ff'];f.material.color.set(kind[1]);
    $('shot').hidden=false;$('shot').textContent=kind[0];$('shot').style.color=kind[1];
  }else $('shot').hidden=true;
  // visée coup franc / penalty, receveur visé, flèche de passe manuelle
  const pv=G.pv&&G.chg.pa>0&&!G.pv.off?G.pv:null;rxMark.visible=!!pv;if(pv){rxMark.position.copy(W3(pv.x,.04,pv.y));rxMark.scale.setScalar(1+Math.sin(G.t*10)*.08)}
  const manAim=G.chg.pa>0&&set.pass==='manuel'&&c&&G.pvDir;
  aimArrow.visible=(G.state==='set'&&sp&&sp.type==='fk'&&sp.team===0&&!G.demo)||!!manAim;
  if(manAim){aimArrow.position.copy(W3(c.x,0,c.y));aimArrow.rotation.y=Math.atan2(G.pvDir.x,G.pvDir.y);aimArrow.scale.set(1,1,.35+G.chg.pa*1.6)}
  else if(aimArrow.visible){aimArrow.scale.set(1,1,1);aimArrow.position.copy(W3(b.x,0,b.y));aimArrow.rotation.y=Math.atan2(G.aim.x,G.aim.y)}
  pkMark.visible=pkH;
  if(pkH){const T=G.tm[0],gx=T.dir===1?L:0;pkMark.position.copy(W3(gx,G.pk.h,W/2+G.pk.y));pkMark.lookAt(camera.position)}
  camStep(dt);
}
function camStep(dt){
  if(G.state==='intro'){const e=9-G.introT;let fv=38;
    if(e<5.5){const u=e/5.5,x=-14+28*u;G.cam.p.set(x,1.75,4.6);G.cam.l.set(x*.97,1.45,0);fv=34}       // travelling le long des joueurs alignés
    else{const a=(e-5.5)*.22-.4;G.cam.p.set(Math.sin(a)*60,24,Math.cos(a)*52);G.cam.l.set(0,2,0);fv=42} // plan large du stade
    camera.position.copy(G.cam.p);camera.lookAt(G.cam.l);if(camera.fov!==fv){camera.fov=fv;camera.updateProjectionMatrix()}G.cam.fov=fv;return}
  const b=G.ball,cm=G.cam,sp=G.sp,k=1-Math.exp(-dt*2.6);
  let pos=lTmp.set(0,0,0),look=new THREE.Vector3(),fov=30;
  const bx=b.x-L/2,bz=b.y-W/2,portrait=app.clientWidth<app.clientHeight;
  if(G.state==='replay'){
    const side=b.x>L/2?1:-1;pos.set(side*(L/2+6),3.2,bz*.4+10);look.set(bx,b.h*.5+.8,bz);fov=36;
    cm.p.lerp(pos,1-Math.exp(-dt*4));cm.l.lerp(look,1-Math.exp(-dt*6));
  }else if(G.state==='cel'&&G.cel){
    const s=G.cel.scorer;pos.set(s.x-L/2-sgn(s.x-L/2)*7,5,s.y-W/2+(s.y<W/2?10:-10));look.set(s.x-L/2,1.2,s.y-W/2);fov=40;
    cm.p.lerp(pos,k);cm.l.lerp(look,k*1.5);
  }else if(G.state==='set'&&sp&&['fk','pk','corner'].includes(sp.type)&&!G.demo){
    const T=G.tm[sp.team],gx=(T.dir===1?L:0)-L/2,tx=sp.type==='corner'?gx-T.dir*11:gx,dx=tx-bx,dz=-bz,n=hyp(dx,dz)||1;
    pos.set(bx-dx/n*(sp.type==='pk'?6:9),sp.type==='pk'?2.6:3.6,bz-dz/n*(sp.type==='pk'?6:9));look.set(tx,1,0);fov=sp.type==='pk'?40:46;
    cm.p.lerp(pos,1-Math.exp(-dt*5));cm.l.lerp(look,1-Math.exp(-dt*5));
  }else if(camMode===2&&!G.demo){
    const T=G.tm[0],c=G.ctl||b;pos.set(c.x-L/2-T.dir*15,8.5,c.y-W/2);look.set(c.x-L/2+T.dir*12,0,c.y-W/2);fov=55;
    cm.p.lerp(pos,k);cm.l.lerp(look,k*1.4);
  }else{ // caméra télé : fixée en tribune, zoom optique selon la distance
    const cx=clamp(bx,-L/2+14,L/2-14),near=clamp((Math.abs(bx)-(L/2-22))/14,0,1);
    pos.set(cx*.85,19.5,W/2+27.5);look.set(clamp(bx,-L/2+6,L/2-6),0,bz*.85+2);
    const d=pos.distanceTo(look);fov=clamp(1500/d,13,32)*(1-near*.14)*(camMode===1?1.5:1)*(portrait?1.7:1);
    cm.p.lerp(pos,k);cm.l.lerp(look,k*1.4);
  }
  cm.fov+=(fov-cm.fov)*Math.min(1,dt*3);
  camera.position.copy(cm.p);camera.lookAt(cm.l);if(Math.abs(camera.fov-cm.fov)>.01){camera.fov=cm.fov;camera.updateProjectionMatrix()}
}
const rc=$('radar'),rx=rc.getContext('2d');
function drawRadar(){
  const w=rc.width,h=rc.height,p=12,k=(w-2*p)/L;
  rx.clearRect(0,0,w,h);rx.fillStyle='rgba(8,11,16,.82)';rx.fillRect(0,0,w,h);
  rx.strokeStyle='rgba(255,255,255,.4)';rx.lineWidth=2;rx.strokeRect(p,p,L*k,W*k);
  rx.beginPath();rx.moveTo(p+L/2*k,p);rx.lineTo(p+L/2*k,p+W*k);rx.stroke();
  rx.beginPath();rx.arc(p+L/2*k,p+W/2*k,CIRC*k,0,7);rx.stroke();
  for(const sd of [0,1])rx.strokeRect(sd?p+(L-PA_D)*k:p,p+(W/2-PA_H)*k,PA_D*k,PA_H*2*k);
  G.tm.forEach(T=>{for(const q of on(T)){rx.fillStyle=q.gk?T.d.gk:T.d.shirt;rx.strokeStyle='#000';rx.lineWidth=1.5;rx.beginPath();rx.arc(p+q.x*k,p+q.y*k,q===G.ctl?8:6,0,7);rx.fill();rx.stroke()}});
  if(G.ctl&&!G.demo){rx.strokeStyle='#ff5a36';rx.lineWidth=3;rx.beginPath();rx.arc(p+G.ctl.x*k,p+G.ctl.y*k,12,0,7);rx.stroke()}
  if(G.p2&&G.C[1]){const c2=G.C[1];rx.strokeStyle='#38bdf8';rx.lineWidth=3;rx.beginPath();rx.arc(p+c2.x*k,p+c2.y*k,12,0,7);rx.stroke()}
  const b=G.ball;rx.fillStyle='#fff';rx.beginPath();rx.arc(p+clamp(b.x,0,L)*k,p+clamp(b.y,0,W)*k,4.5,0,7);rx.fill();
}
function hud(){
  if(G.demo)return;
  const s=`${G.tm[0].score}|${G.tm[1].score}|${clockText()}`;
  if(s!==lastHud){lastHud=s;const [a,b,c]=s.split('|');$('sA').textContent=a;$('sB').textContent=b;$('clk').textContent=c;drawScreens(G.tm[0].d.id,G.tm[1].d.id,a,b,c)}
  const c=G.ctl;if(c){$('pName').textContent=`${c.num} · ${c.name}${c.yel?' (averti)':''}`;$('pPos').textContent=POSN[c.pos]||c.pos;const st=$('pSt');st.style.width=Math.round(c.st*100)+'%';st.style.background=c.st>.5?'#3ee07a':c.st>.25?'#ff9f1c':'#ff3b5c'}
  setHint();
}
function resize(){const w=app.clientWidth,h=app.clientHeight;renderer.setSize(w,h,false);composer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

/* =========================================================
   16. INTERFACE
   ========================================================= */
function cycleCam(){camMode=(camMode+1)%3;$('bCam').textContent='Caméra : '+CAMS[camMode]}
$('bCam').addEventListener('click',cycleCam);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kitCss=k=>{const st=k.style;let bg=k.shirt;
  if(st==='rayures')bg=`repeating-linear-gradient(90deg,${k.shirt} 0 5px,${k.trim} 5px 9px)`;
  if(st==='cerceaux')bg=`repeating-linear-gradient(0deg,${k.shirt} 0 6px,${k.trim} 6px 11px)`;
  if(st==='moitie')bg=`linear-gradient(90deg,${k.trim} 50%,${k.shirt} 50%)`;
  if(st==='damier')bg=`repeating-conic-gradient(${k.shirt} 0 25%,${k.trim} 0 50%) 0 0/10px 10px`;
  if(st==='bande')bg=`linear-gradient(90deg,${k.shirt} 42%,${k.trim} 42% 58%,${k.shirt} 58%)`;
  return `background:${bg};border-color:${k.trim};--sh:${k.shorts}`};
const saveSet=()=>{try{localStorage.setItem('uf26.set',JSON.stringify(set))}catch(e){}};
function buildMenu(){
  for(const [id,k] of [['slotA',0],['slotB',1]]){const d=teamDef(k?set.b:set.a);
    $(id).innerHTML=`<i class="kit" style="${kitCss(d)}"></i><span><small>${k?'Adversaire':'Ton équipe'}</small><b>${esc(d.name)}</b><small>${esc(d.grp)} · note ${d.ovr} · ${d.form}</small></span>`;
    $(id).setAttribute('aria-pressed',set.slot===k)}
  for(const b of $('tabs').children)b.setAttribute('aria-pressed',b.dataset.c===set.cat);
  const groups=[...new Set(DB.filter(t=>t[2]===set.cat).map(t=>t[3]))];if(set.grp&&!groups.includes(set.grp))set.grp='';
  $('groups').innerHTML=(groups.length>1?['',...groups]:[]).map(g=>`<button data-g="${esc(g)}" aria-pressed="${g===set.grp}">${g?esc(g):'Toutes'}</button>`).join('');
  const q=set.q.trim().toLowerCase(),cur=set.slot?set.b:set.a;
  const list=DB.map((t,i)=>i).filter(i=>{const d=teamDef(i);return q?(d.name.toLowerCase().includes(q)||d.id.toLowerCase().includes(q)):DB[i][2]===set.cat&&(!set.grp||DB[i][3]===set.grp)});
  $('tgrid').innerHTML=list.map(i=>{const d=teamDef(i);return `<button class="tb" data-i="${i}" aria-pressed="${cur===i}"><i style="${kitCss(d)}"></i><span>${esc(d.name)}</span><b>${d.ovr}</b></button>`}).join('')||'<p>Aucune équipe trouvée.</p>';
  $('segForm').innerHTML=['auto',...Object.keys(FORMS)].map(f=>`<button data-v="${f}" aria-pressed="${f===set.form}">${f==='auto'?'Auto':f}</button>`).join('');
  for(const [id,key] of [['segTac','tac'],['segLen','len'],['segDiff','diff'],['segAmb','amb'],['segPass','pass'],['segShot','shot'],['segRel','rel'],['segGfx','gfx'],['segVoice','voice'],['segMode','mode'],['segSw','swm'],['segExc','exc'],['segBody','body'],['segWx','wx'],['segP2','p2'],['segStd','std']])for(const b of $(id).children)b.setAttribute('aria-pressed',String(set[key])===b.dataset.v);
  saveSet();
}
$('slotA').addEventListener('click',()=>{set.slot=0;buildMenu()});$('slotB').addEventListener('click',()=>{set.slot=1;buildMenu()});
$('tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b){set.cat=b.dataset.c;set.grp='';set.q='';$('q').value='';buildMenu()}});
$('groups').addEventListener('click',e=>{const b=e.target.closest('button');if(b){set.grp=b.dataset.g;buildMenu()}});
$('q').addEventListener('input',e=>{set.q=e.target.value;buildMenu()});
$('tgrid').addEventListener('click',e=>{const b=e.target.closest('.tb');if(!b)return;const i=+b.dataset.i;
  if(set.slot===0){set.a=i;if(set.b===i)set.b=(i+1)%DB.length}else{set.b=i;if(set.a===i)set.a=(i+1)%DB.length}
  if(set.slot===0)set.slot=1;buildMenu()});
function applyGfx(){set.gfxUser=1;saveSet();const sz=set.gfx==='rapide'?1024:2048;if(sun.shadow.mapSize.x!==sz){sun.shadow.mapSize.set(sz,sz);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}if(typeof PERF!=='undefined'){PERF.shEvery=set.gfx==='rapide'?2:1;sun.castShadow=!__safe}
  const pr=Math.min(set.gfx==='rapide'?1.25:1.5,devicePixelRatio||1);if(typeof PERF!=='undefined'){PERF.pr=pr;PERF.lowFx=false}renderer.setPixelRatio(pr);resize()}
for(const [id,key,num] of [['segForm','form'],['segTac','tac'],['segLen','len',1],['segDiff','diff'],['segAmb','amb'],['segPass','pass'],['segShot','shot'],['segRel','rel'],['segGfx','gfx'],['segVoice','voice'],['segMode','mode'],['segSw','swm'],['segExc','exc'],['segBody','body'],['segWx','wx'],['segP2','p2'],['segStd','std']])
  $(id).addEventListener('click',e=>{const b=e.target.closest('button');if(b){set[key]=num?+b.dataset.v:b.dataset.v;buildMenu();if(key==='amb')applyAmb(set.amb);if(key==='gfx')applyGfx();if(key==='std')applyStd()}});
// —— mode Édition
let editIdx=0;
let ePlayers=[],eSel=0,pv=null;
const HAIRS=['#1d140c','#3b2412','#0c0c0c','#6b4a2b','#2a1a0e','#c9a15a','#e3cf8f','#8a3b1c','#9a9a9a','#e5e7eb'];
const HSN=['Chauve','Courte','Rasée','Longue','Crête','Tresses','Décolorée'],BEARDN=['Aucune','Légère','Pleine'];
function openEdit(){
  editIdx=set.slot?set.b:set.a;const t=DB[editIdx],d=teamDef(editIdx),R=roster(editIdx);
  $('eName').value=d.name;$('eId').value=d.id;
  ePlayers=R.map(r=>{const lk=looks({...r});return {name:r.name,num:r.num,pos:r.pos,skin:r.skin,hair:r.hair,hs:r.look.hs??lk.hs,beard:r.look.beard??lk.beard,boot:r.look.boot||lk.boot,h:r.look.h||1,w:r.look.w||1}});
  $('ePl').innerHTML=R.map((r,k)=>`<label data-k="${k}"><em>${k<11?esc(r.pos):'Banc'}</em><input type="number" min="1" max="99" value="${r.num}" data-k="${k}" data-f="num" aria-label="Numéro"><input type="text" maxlength="22" value="${esc(r.name)}" data-k="${k}" data-f="name" aria-label="Nom du joueur"></label>`).join('');
  $('menu').hidden=true;$('edit').hidden=false;eSel=0;eSelect(0);$('eName').focus();
}
$('ePl').addEventListener('click',e=>{const l=e.target.closest('label');if(l)eSelect(+l.dataset.k)});
$('ePl').addEventListener('input',e=>{const i=e.target,k=+i.dataset.k;if(isNaN(k))return;ePlayers[k][i.dataset.f]=i.dataset.f==='num'?clamp(+i.value||1,1,99):i.value.trim().slice(0,22);if(k===eSel){eControls();ePreview()}});
function eSelect(k){eSel=k;for(const l of $('ePl').querySelectorAll('label'))l.classList.toggle('sel',+l.dataset.k===k);eControls();ePreview()}
function eControls(){
  const P=ePlayers[eSel],sw=(f,list)=>`<div class="sw">${list.map(c=>`<button data-f="${f}" data-v="${c}" style="background:${c}" aria-pressed="${P[f]===c}" aria-label="${c}"></button>`).join('')}</div>`;
  $('eCtl').innerHTML=`<div class="lk"><b>${esc(P.name)} · n° ${P.num}</b></div>
   <div class="lk"><b>Peau</b>${sw('skin',SKINS)}</div>
   <div class="lk"><b>Coiffure</b><select data-f="hs">${HSN.map((n,i)=>`<option value="${i}"${P.hs===i?' selected':''}>${n}</option>`).join('')}</select></div>
   <div class="lk"><b>Couleur des cheveux</b>${sw('hair',HAIRS)}</div>
   <div class="lk"><b>Barbe</b><select data-f="beard">${BEARDN.map((n,i)=>`<option value="${i}"${P.beard===i?' selected':''}>${n}</option>`).join('')}</select></div>
   <div class="lk"><b>Taille : ${Math.round(180*P.h)} cm</b><input type="range" data-f="h" min="0.92" max="1.08" step="0.01" value="${P.h}"></div>
   <div class="lk"><b>Carrure</b><input type="range" data-f="w" min="0.9" max="1.12" step="0.01" value="${P.w}"></div>
   <div class="lk"><b>Crampons</b>${sw('boot',[...new Set(BOOTS)])}</div>
   <button class="rnd" id="eRnd">Look au hasard</button>`;
}
$('eCtl').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const P=ePlayers[eSel];
  if(b.id==='eRnd'){const R=a=>a[Math.floor(Math.random()*a.length)];Object.assign(P,{skin:R(SKINS),hair:R(HAIRS),hs:Math.floor(Math.random()*7),beard:R([0,0,1,2]),boot:R(BOOTS),h:+rnd(.94,1.06).toFixed(2),w:+rnd(.94,1.08).toFixed(2)})}
  else if(b.dataset.f)P[b.dataset.f]=b.dataset.v;eControls();ePreview()});
$('eCtl').addEventListener('input',e=>{const i=e.target;if(!i.dataset.f)return;const P=ePlayers[eSel];P[i.dataset.f]=+i.value;if(i.type!=='range')eControls();else{const b=i.previousElementSibling;if(i.dataset.f==='h')b.textContent=`Taille : ${Math.round(180*P.h)} cm`}ePreview()});
function ePreview(){ // aperçu 3D du joueur, avec son propre rendu
  try{
    if(!pv){const r=new THREE.WebGLRenderer({canvas:$('ePv'),antialias:true,alpha:true});r.setPixelRatio(Math.min(2,devicePixelRatio||1));r.setSize(240,300,false);r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;
      const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight('#dbeafe','#1f2937',1.6));const dl=new THREE.DirectionalLight('#ffffff',2.2);dl.position.set(2,4,5);sc.add(dl);
      const cam=new THREE.PerspectiveCamera(26,240/300,.1,50);cam.position.set(0,1.2,4.3);cam.lookAt(0,1,0);pv={r,sc,cam,m:null,a:0,t:0};
      const loop=()=>{if(!$('edit').hidden&&pv.m){pv.t+=1/60;pv.a+=.008;pv.m.g.rotation.y=Math.sin(pv.a)*.9;POSE.push(['idle',pv.t%D_('idle'),1]);pose(pv.m);pv.r.render(pv.sc,pv.cam)}requestAnimationFrame(loop)};loop()}
    if(pv.m){pv.sc.remove(pv.m.g)}
    const P=ePlayers[eSel],d=teamDef(editIdx),p={gk:eSel===0,num:P.num,name:P.name,skin:P.skin,hair:P.hair,bald:+P.hs===0,look:{hs:+P.hs,beard:+P.beard,boot:P.boot,h:+P.h,w:+P.w}};
    const m=playerModel(p,{d:{...d,gk:d.gk||'#facc15'}});m.g.traverse(o=>{if(o.material){o.material.envMap=null}});pv.sc.add(m.g);m.g.position.set(0,0,0);pv.m=m;
  }catch(e){console.warn('aperçu',e)}
}
$('bEdit').addEventListener('click',openEdit);
$('eCancel').addEventListener('click',()=>{$('edit').hidden=true;$('menu').hidden=false});
$('eReset').addEventListener('click',()=>{delete EDITS[DB[editIdx][0]];saveEdits();$('edit').hidden=true;$('menu').hidden=false;buildMenu()});
$('eSave').addEventListener('click',()=>{
  const players=ePlayers.map(P=>({name:P.name,num:P.num,skin:P.skin,hair:P.hair,hs:+P.hs,beard:+P.beard,boot:P.boot,h:+P.h,w:+P.w}));
  EDITS[DB[editIdx][0]]={name:$('eName').value.trim().slice(0,28)||DB[editIdx][1],id:($('eId').value.trim().toUpperCase().slice(0,3))||DB[editIdx][0],players};
  saveEdits();$('edit').hidden=true;$('menu').hidden=false;buildMenu();
});
// —— remplacements
let subSel={on:null,off:null};
function openSubs(){
  const T=G.tm[0];subSel={on:null,off:null};
  $('subsNote').textContent=`${T.subs} / 5 changements effectués. Les joueurs fatigués courent moins vite.`;
  $('subOn').innerHTML=T.ps.map((p,k)=>`<button data-k="${k}" ${p.off?'disabled':''}>${p.num} ${esc(p.name)} <i>${esc(p.pos)} · ${Math.round(p.st*100)} %</i></button>`).join('');
  $('subOff').innerHTML=T.bench.map((b,k)=>`<button data-k="${k}" ${b.used||T.subs>=5?'disabled':''}>${b.num} ${esc(b.name)} <i>${esc(b.pos)}${b.used?' · sorti':''}</i></button>`).join('');
  $('subDo').disabled=true;$('pause').hidden=true;$('subsOv').hidden=false;
}
const subPick=(box,key)=>e=>{const b=e.target.closest('button');if(!b||b.disabled)return;subSel[key]=+b.dataset.k;for(const x of $(box).children)x.setAttribute('aria-pressed',x===b);$('subDo').disabled=subSel.on===null||subSel.off===null};
$('subOn').addEventListener('click',subPick('subOn','on'));$('subOff').addEventListener('click',subPick('subOff','off'));
$('subDo').addEventListener('click',()=>{const T=G.tm[0];if(doSub(T,T.ps[subSel.on],subSel.off))openSubs()});
$('subBack').addEventListener('click',()=>{$('subsOv').hidden=true;$('pause').hidden=false});
$('bSubs').addEventListener('click',openSubs);
/* ——— COMPÉTITIONS : CAN, Ligue des champions CAF, Coupe de la Confédération, championnats, coupe à 8 ———
   Phase de groupes / championnat en matchs aller(-retour), puis élimination directe (t.a.b. en cas d'égalité).
   Les autres matchs sont simulés selon le niveau des équipes. Sauvegarde : localStorage 'uf26.comp'. */
const COMPS={coupe:'Coupe (8 équipes)',can:'Coupe d’Afrique des Nations',ldc:'Ligue des champions CAF',cc:'Coupe de la Confédération CAF',lig:'Championnat'};
const isAfrNat=i=>DB[i]&&DB[i][2]==='nat'&&DB[i][3].startsWith('Afrique');
const isAfrClub=i=>DB[i]&&DB[i][2]==='afr';
const rt=i=>teamDef(i).ovr;
const pois=l=>{let k=0,p=Math.exp(-l),s=p;const u=Math.random();while(u>s&&k<9){k++;p*=l/k;s+=p}return k};
function simScore(a,b){const d=(rt(a)-rt(b))/12;return [pois(1.25*Math.exp(d*.55)),pois(1.25*Math.exp(-d*.55))]}
let COMP=null;try{COMP=JSON.parse(localStorage.getItem('uf26.comp')||'null')}catch(e){}
if(COMP&&!(COMP.v===2&&COMP.teams.every(i=>DB[i])))COMP=null;
const saveComp=()=>{try{localStorage.setItem('uf26.comp',JSON.stringify(COMP))}catch(e){}};
function rrRounds(ids,double){ // tournoi toutes rondes (méthode du cercle)
  const t=[...ids];if(t.length%2)t.push(-1);const n=t.length,R=[];
  for(let r=0;r<n-1;r++){const m=[];for(let i=0;i<n/2;i++){let a=t[i],b=t[n-1-i];if(r%2)[a,b]=[b,a];if(a>=0&&b>=0)m.push([a,b])}R.push(m);t.splice(1,0,t.pop())}
  return double?R.concat(R.map(m=>m.map(([a,b])=>[b,a]))):R}
const KON=n=>n>=16?'Huitièmes de finale':n>=8?'Quarts de finale':n>=4?'Demi-finales':'Finale';
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function seedGroups(ids,ng,heads=[]){ // chapeaux par niveau
  const rest=ids.filter(i=>!heads.includes(i)).sort((a,b)=>rt(b)-rt(a)),pots=[],sz=ids.length/ng;
  const all=[...heads,...rest];for(let p=0;p<sz;p++)pots.push(p===0?all.slice(0,ng):shuffle(all.slice(p*ng,(p+1)*ng)));
  return Array.from({length:ng},(_,g)=>pots.map(p=>p[g]))}
function topClubsPerLeague(n){const by={};DB.forEach((t,i)=>{if(t[2]==='afr')(by[t[3]]=by[t[3]]||[]).push(i)});
  return Object.values(by).flatMap(l=>l.sort((a,b)=>rt(b)-rt(a)).slice(0,n))}
function newComp(type){
  const u=set.a,d=DB[u];let teams,groups=null,label=COMPS[type],double=true;
  if(type==='can'){
    if(!isAfrNat(u))return 'La CAN se joue avec une sélection africaine : choisis-en une dans Sélections › Afrique.';
    const hosts=['KEN','TAN','UGA'].map(c=>DB.findIndex(t=>t[0]===c&&t[2]==='nat'));
    const others=DB.map((t,i)=>i).filter(i=>isAfrNat(i)&&!hosts.includes(i)&&i!==u).sort((a,b)=>(rt(b)+rnd(-5,5))-(rt(a)+rnd(-5,5)));
    teams=[...hosts,...(hosts.includes(u)?[]:[u])];for(const i of others){if(teams.length>=24)break;teams.push(i)}
    groups=seedGroups(teams,6,hosts);double=false;label='CAN 2027';
  }else if(type==='ldc'||type==='cc'){
    if(!isAfrClub(u))return 'Les coupes CAF se jouent avec un club africain : choisis-en un dans l’onglet Clubs d’Afrique.';
    const ldc=topClubsPerLeague(2).sort((a,b)=>rt(b)-rt(a)).slice(0,16);
    let pool=type==='ldc'?ldc:DB.map((t,i)=>i).filter(i=>isAfrClub(i)&&!ldc.includes(i)).sort((a,b)=>rt(b)-rt(a)).slice(0,16);
    if(!pool.includes(u))pool[pool.length-1]=u;teams=pool;groups=seedGroups(teams,4);
  }else if(type==='lig'){
    if(d[2]==='nat')return 'Le championnat se joue avec un club : choisis-en un dans Clubs, Clubs d’Afrique ou Ligue Ultra.';
    teams=DB.map((t,i)=>i).filter(i=>DB[i][2]===d[2]&&DB[i][3]===d[3]);label=d[2]==='afr'?`Championnat · ${d[3]}`:`Championnat · ${d[3]}`;
    if(teams.length<3)return 'Ce championnat n’a pas assez d’équipes.';
  }else{ // coupe à 8
    const pool=DB.map((t,i)=>i).filter(i=>i!==u&&DB[i][2]===d[2]);teams=[u,...shuffle(pool).slice(0,7)];
  }
  COMP={v:2,type,label,user:u,teams,groups,rounds:[],ri:0,ko:[],kr:0,stage:'grp',alive:true,done:false,champ:null,log:[]};
  if(type==='coupe'){COMP.stage='ko';const t=shuffle([...teams]);COMP.ko=[[0,2,4,6].map(k=>({a:t[k],b:t[k+1]}))]}
  else{const sets=groups||[teams],R=sets.map(g=>rrRounds(g,double)),n=Math.max(...R.map(r=>r.length));
    for(let r=0;r<n;r++)COMP.rounds.push(R.flatMap((rr,g)=>(rr[r]||[]).map(([a,b])=>({a,b,g}))))}
  saveComp();return null;
}
function table(ids){ // classement
  const S=new Map(ids.map(i=>[i,{i,j:0,g:0,n:0,p:0,bp:0,bc:0,pts:0}]));
  for(const R of COMP.rounds)for(const m of R){if(m.ga==null||!S.has(m.a)||!S.has(m.b))continue;const A=S.get(m.a),B=S.get(m.b);
    A.j++;B.j++;A.bp+=m.ga;A.bc+=m.gb;B.bp+=m.gb;B.bc+=m.ga;if(m.ga>m.gb){A.g++;B.p++;A.pts+=3}else if(m.ga<m.gb){B.g++;A.p++;B.pts+=3}else{A.n++;B.n++;A.pts++;B.pts++}}
  return [...S.values()].sort((x,y)=>y.pts-x.pts||(y.bp-y.bc)-(x.bp-x.bc)||y.bp-x.bp||rt(y.i)-rt(x.i))}
function userFix(){if(!COMP||COMP.done)return null;const R=COMP.stage==='grp'?COMP.rounds[COMP.ri]:COMP.ko[COMP.kr];return R?R.find(m=>m.a===COMP.user||m.b===COMP.user)||null:null}
function simFix(m,ko){const [a,b]=simScore(m.a,m.b);m.ga=a;m.gb=b;if(ko&&a===b)m.pen=Math.random()<.5+(rt(m.a)-rt(m.b))/50?'a':'b';if(ko)m.w=m.ga>m.gb||m.pen==='a'?m.a:m.b}
function compStep(){ // simule le reste de la journée / du tour et avance
  if(COMP.stage==='grp'){
    for(const m of COMP.rounds[COMP.ri])if(m.ga==null)simFix(m,false);
    COMP.ri++;if(COMP.ri<COMP.rounds.length)return;
    if(!COMP.groups){COMP.done=true;COMP.stage='done';COMP.champ=table(COMP.teams)[0].i;return}
    const T=COMP.groups.map(g=>table(g)),q=[];
    if(COMP.type==='can'){const W=T.map(t=>t[0].i),R=T.map(t=>t[1].i),th=T.map(t=>t[2]).sort((x,y)=>y.pts-x.pts||(y.bp-y.bc)-(x.bp-x.bc)||y.bp-x.bp).slice(0,4).map(s=>s.i);
      const pr=[[W[0],th[3]],[R[2],R[3]],[W[1],th[2]],[W[4],R[5]],[W[2],th[1]],[R[0],R[1]],[W[3],th[0]],[W[5],R[4]]];COMP.ko=[pr.map(([a,b])=>({a,b}))]}
    else{COMP.ko=[[[0,1],[2,3],[1,0],[3,2]].map(([g1,g2])=>({a:T[g1][0].i,b:T[g2][1].i}))]}
    COMP.stage='ko';COMP.kr=0;
    const inKo=COMP.ko[0].some(m=>m.a===COMP.user||m.b===COMP.user);if(!inKo)COMP.alive=false;
    return;
  }
  const R=COMP.ko[COMP.kr];for(const m of R)if(m.w==null)simFix(m,true);
  if(!R.some(m=>m.w===COMP.user))COMP.alive=false;
  if(R.length===1){COMP.done=true;COMP.stage='done';COMP.champ=R[0].w;return}
  const w=R.map(m=>m.w),nx=[];for(let i=0;i<w.length;i+=2)nx.push({a:w[i],b:w[i+1]});COMP.ko.push(nx);COMP.kr++;
}
function compFastForward(){let k=0;while(!COMP.done&&k++<200)compStep();saveComp()}
function compRecord(){ // résultat du match joué
  const m=userFix();if(!m)return;const me=m.a===COMP.user,a=G.tm[0].score,b=G.tm[1].score;m.ga=me?a:b;m.gb=me?b:a;
  if(COMP.stage==='ko'){if(a===b&&G.so){const uw=G.so.win===0;m.pen=uw===me?'a':'b'}m.w=m.ga>m.gb||m.pen==='a'?m.a:m.b}
  compStep();if(!COMP.alive)compFastForward();saveComp();
}
function compRoundLabel(){if(!COMP)return '';if(COMP.stage==='grp')return COMP.groups?`Phase de groupes · journée ${COMP.ri+1}/${COMP.rounds.length}`:`Journée ${COMP.ri+1}/${COMP.rounds.length}`;
  return COMP.stage==='ko'?KON(COMP.ko[COMP.kr].length*2):'Terminé'}
function showComp(err){
  ['menu','end','pause','ht'].forEach(i=>$(i).hidden=true);$('cupOv').hidden=false;
  if(err){ovBg('cupOv',COMP_BG[set.mode]);$('cupT').textContent=COMPS[set.mode]||'Compétition';$('cupP').textContent=err;$('cupB').innerHTML='';$('cupPlay').hidden=true;$('cupNew').hidden=true;$('cupQuit').focus();return}
  $('cupPlay').hidden=false;$('cupNew').hidden=false;
  const C=COMP,nm=i=>esc(teamDef(i).name),me=i=>i===C.user?' class="u"':'';
  const tab=(ids,qual,title)=>`<div class="ctab"><h3>${title}</h3><table><tr><th></th><th>Équipe</th><th>J</th><th>G</th><th>N</th><th>P</th><th>Diff</th><th>Pts</th></tr>${table(ids).map((s,k)=>`<tr${me(s.i)}><td class="${k<qual?'q':''}">${k+1}</td><td>${nm(s.i)}</td><td>${s.j}</td><td>${s.g}</td><td>${s.n}</td><td>${s.p}</td><td>${s.bp-s.bc>0?'+':''}${s.bp-s.bc}</td><td><b>${s.pts}</b></td></tr>`).join('')}</table></div>`;
  const res=(m)=>`<div class="m"><span${me(m.a)}>${nm(m.a)}</span> <b>${m.ga??''}${m.ga!=null?' – ':' – '}${m.gb??''}</b> <span${me(m.b)}>${nm(m.b)}</span>${m.pen?' <i>(t.a.b.)</i>':''}</div>`;
  let h='';
  const uf=userFix();
  if(uf){const opp=uf.a===C.user?uf.b:uf.a;h+=`<div class="next">Ton prochain match · ${compRoundLabel()}<br><b>${nm(C.user)}</b> contre <b>${nm(opp)}</b> <span class="mute">(niveau ${rt(opp)})</span></div>`}
  if(C.ko.length){h+='<div class="bracket">'+C.ko.map((R,k)=>`<div><h3>${KON(R.length*2)}</h3>${R.map(m=>`<div class="m"><span class="${m.w==null?(m.a===C.user?'u':''):(m.w===m.a?'w':'l')}${m.a===C.user?' u':''}">${nm(m.a)} ${m.ga??''}</span><br><span class="${m.w==null?(m.b===C.user?'u':''):(m.w===m.b?'w':'l')}${m.b===C.user?' u':''}">${nm(m.b)} ${m.gb??''}</span>${m.pen?' <i>(t.a.b.)</i>':''}</div>`).join('')}</div>`).join('')+'</div>'}
  if(C.groups){const ug=C.groups.findIndex(g=>g.includes(C.user));const order=[ug,...C.groups.map((g,k)=>k).filter(k=>k!==ug)];
    h+='<div class="cgrid">'+order.map(k=>tab(C.groups[k],C.type==='can'?2:2,`Groupe ${'ABCDEF'[k]}`)).join('')+'</div>'}
  else if(C.type==='lig')h+=`<div class="cgrid one">${tab(C.teams,1,C.label)}</div>`;
  const last=C.stage==='grp'&&C.ri>0?C.rounds[C.ri-1]:null;
  if(last)h+=`<div class="ctab"><h3>Résultats de la journée ${C.ri}</h3>${last.map(res).join('')}</div>`;
  $('cupB').innerHTML=h;$('cupB').className='comp';ovBg('cupOv',COMP_BG[C.type]);{const tk=COMP_TR[C.type],u=tk&&hfURL(tk);let im=$('cupTr');if(!im){im=document.createElement('img');im.id='cupTr';im.className='troph';im.alt='';$('cupT').before(im)}im.hidden=!u;if(u)im.src=u;im.classList.toggle('big',!!(C.done&&C.champ===C.user))}
  const champ=C.champ!=null?teamDef(C.champ).name:'';
  $('cupT').textContent=C.done?(C.champ===C.user?`${C.type==='lig'?'Champion':'Vainqueur'} ! ${C.label}`:`${C.label} · ${champ} l’emporte`):`${C.label} · ${compRoundLabel()}`;
  $('cupP').textContent=C.done?(C.champ===C.user?'Le trophée est pour toi, bravo !':!C.alive?`${teamDef(C.user).name} a été éliminé. La compétition a été simulée jusqu’au bout.`:'Saison terminée.'):(uf?'Ton équipe est surlignée en orange.':'Ton équipe ne joue pas cette journée.');
  $('cupPlay').textContent=C.done?'Rejouer cette compétition':uf?'Jouer le match':'Simuler la journée';$('cupPlay').focus();
}
$('cupPlay').addEventListener('click',()=>{
  if(!COMP||COMP.done){const e=newComp(COMP?COMP.type:set.mode);return showComp(e)}
  const m=userFix();if(!m){compStep();saveComp();return showComp()}
  set.a=COMP.user;set.b=m.a===COMP.user?m.b:m.a;$('cupOv').hidden=true;
  play({ko:COMP.stage==='ko',label:`${COMP.label} · ${compRoundLabel()}`,final:COMP.stage==='ko'&&COMP.ko[COMP.kr].length===1});
});
$('cupNew').addEventListener('click',()=>{const e=newComp(set.mode==='amical'?(COMP?COMP.type:'coupe'):set.mode);showComp(e)});
$('cupQuit').addEventListener('click',()=>{$('cupOv').hidden=true;toMenu()});

function play(cm){
  if(!MX.scene)return; // pas encore chargé
  audio();if(AC&&AC.state==='suspended')AC.resume().catch(()=>{});
  ['menu','pause','end','ht'].forEach(i=>$(i).hidden=true);
  ['hud','radar','pinfo','hint'].forEach(i=>$(i).hidden=false);lastHud='';
  newMatch();G.comp=cm&&cm.label?cm:null;G.cupRound=G.comp&&G.comp.ko?G.comp.label:null;if(G.comp){$('inP').textContent=G.comp.label;CM.compIntro=1}app.focus({preventScroll:true});
}
$('start').addEventListener('click',()=>{if(set.mode==='amical')return play();
  if(COMP&&COMP.type===set.mode&&COMP.user===set.a&&!COMP.done)return showComp();showComp(newComp(set.mode))});
$('again').addEventListener('click',()=>{if(G&&G.comp){$('end').hidden=true;showComp()}else play()});$('second').addEventListener('click',secondHalf);
// fonds d'écran générés (Higgsfield) : un dégradé sombre garde le texte lisible
const COMP_BG={can:'ui_can',ldc:'ui_walkout',cc:'ui_walkout',lig:'ui_lig',coupe:'ui_coupe'},COMP_TR={can:'tr_can',ldc:'tr_club',cc:'tr_club',lig:'tr_lig',coupe:'tr_club'};
function ovBg(id,key,grad){const u=key&&(hfURL(key)||hfURL('ui_walkout'));const e=$(id);if(!u||!e)return;e.classList.add('img');
  e.style.background=`${grad||'linear-gradient(180deg,rgba(6,9,13,.55),rgba(6,9,13,.82))'},url(${u}) center/cover`}
function menuBg(){ovBg('menu','ui_menu','linear-gradient(90deg,rgba(6,9,13,.94) 0%,rgba(6,9,13,.82) 38%,rgba(6,9,13,.25) 75%,rgba(6,9,13,.15) 100%)');ovBg('pause','ui_ball');ovBg('ht','ui_tunnel');ovBg('end','ui_coupe','linear-gradient(180deg,rgba(6,9,13,.6),rgba(6,9,13,.86))')}
setTimeout(menuBg,0);
function toMenu(){['pause','subsOv','end','ht','intro','cupOv','hud','radar','pinfo','hint','badge','shot'].forEach(i=>$(i).hidden=true);$('menu').hidden=false;newMatch({demo:true});buildMenu()}
$('toMenu').addEventListener('click',toMenu);$('quit').addEventListener('click',toMenu);
function togglePause(){
  if(G.state==='pause'){G.state=G.pst;$('pause').hidden=true;app.focus({preventScroll:true});if(AC&&AC.state==='suspended')AC.resume().catch(()=>{})}
  else if(!['end','ht','cut'].includes(G.state)){G.pst=G.state;G.state='pause';$('pauseNote').textContent=`${G.tm[0].d.name} ${G.tm[0].score} – ${G.tm[1].score} ${G.tm[1].d.name} · ${clockText()}`;fillStats($('pStats'));$('pause').hidden=false;$('resume').focus()}
}
$('resume').addEventListener('click',togglePause);$('bPause').addEventListener('click',togglePause);
$('bSound').addEventListener('click',()=>{mute=!mute;$('bSound').textContent='Son : '+(mute?'non':'oui');if(master)master.gain.setTargetAtTime(mute?0:1,AC.currentTime,.05);if(mute&&window.speechSynthesis)speechSynthesis.cancel()});
for(const ev of ['pointerdown','keydown'])addEventListener(ev,()=>{audio();if(AC&&AC.state==='suspended')AC.resume().catch(()=>{})},{passive:true});
if(matchMedia('(pointer:coarse)').matches)$('touch').hidden=false;
{
  const st=$('stick'),kn=$('knob');let id=null;
  const upd=e=>{const r=st.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,m=hyp(dx,dy),mx=48,f=m>mx?mx/m:1;
    kn.style.transform=`translate(${dx*f}px,${dy*f}px)`;TS.mx=dx*f/mx;TS.my=dy*f/mx};
  st.addEventListener('pointerdown',e=>{id=e.pointerId;st.setPointerCapture(id);upd(e)});
  st.addEventListener('pointermove',e=>{if(e.pointerId===id)upd(e)});
  const end=e=>{if(e.pointerId!==id)return;id=null;TS.mx=TS.my=0;kn.style.transform=''};
  st.addEventListener('pointerup',end);st.addEventListener('pointercancel',end);
  for(const b of document.querySelectorAll('.pad button')){const k=b.dataset.k,on=v=>{TS[k]=v;b.classList.toggle('on',!!v)};
    b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);on(1)});
    b.addEventListener('pointerup',()=>on(0));b.addEventListener('pointercancel',()=>on(0))}
}

/* =========================================================
   16 bis. DÉFIS, CENTRE D'ENTRAÎNEMENT, NOTES DES JOUEURS, APPELS ET BLOC EN DIRECT
   Ces ajouts enveloppent les fonctions du match sans les réécrire.
   ========================================================= */
try{
const UF={pts:0,st:{},lv:{}};try{Object.assign(UF,JSON.parse(localStorage.getItem('uf26.prog')||'{}'))}catch(e){}
const saveUF=()=>{try{localStorage.setItem('uf26.prog',JSON.stringify(UF))}catch(e){}};
const strong=()=>{const c=DB[set.a][2];return DB.map((t,i)=>i).filter(i=>i!==set.a&&DB[i][2]===c).sort((a,b)=>rt(b)-rt(a))};
const equal=()=>{const r=rt(set.a);return DB.map((t,i)=>i).filter(i=>i!==set.a&&DB[i][2]===DB[set.a][2]).sort((a,b)=>Math.abs(rt(a)-r)-Math.abs(rt(b)-r)).slice(0,6)};
const df=()=>G.tm[0].score-G.tm[1].score;
const DEFIS=[
  {k:'remontada',n:'La remontada',d:'Menés 0-2 à la 60e minute. Renversez le match.',len:14,min:60,sc:[0,2],diff:'pro',s:()=>df()>=2?3:df()===1?2:df()===0?1:0,g:['égaliser','gagner','gagner de deux buts']},
  {k:'forteresse',n:'La forteresse',d:'Vous menez 1-0 à la 70e, à dix contre onze.',len:16,min:70,sc:[1,0],red:1,diff:'pro',s:()=>df()<0?0:df()===0?1:G.tm[1].score?2:3,g:['ne pas perdre','gagner','ne rien encaisser']},
  {k:'or',n:'But en or',d:'Le premier qui marque gagne.',len:8,min:0,diff:'legende',s:()=>df()<=0?0:G.half===1&&minute()<15?3:G.half===1?2:1,g:['marquer en premier','avant la mi-temps','avant la 15e']},
  {k:'geant',n:'David contre Goliath',d:'Affrontez la meilleure équipe de votre catégorie, au niveau Légende.',len:6,min:0,diff:'legende',opp:()=>strong()[0],s:()=>df()>=2?3:df()===1?2:df()===0?1:0,g:['match nul','victoire','deux buts d’écart']},
  {k:'cf',n:'Maître des coups francs',d:'Cinq coups francs, chacun d’un endroit différent.',len:1e5,min:0,diff:'pro',s:()=>G.cf.g>=4?3:G.cf.g===3?2:G.cf.g>=1?1:0,g:['un but','trois buts','quatre buts']},
  {k:'so',n:'Séance de tirs au but',d:'Directement aux tirs au but, contre une équipe de votre niveau.',len:6,min:0,diff:'pro',s:()=>G.so&&G.so.win===0?(G.so.log[0].every(x=>x)?3:G.so.log[0].filter(x=>!x).length<2?2:1):0,g:['gagner','un seul raté','aucun raté']},
  {k:'tiki',n:'Tiki-taka',d:'Une mi-temps pour enchaîner les passes réussies.',len:6,min:0,diff:'pro',s:()=>{const n=G.tm[0].st.passOK;return n>=36?3:n>=26?2:n>=16?1:0},g:['16 passes','26 passes','36 passes']}];
const stars=n=>'★'.repeat(n)+'☆'.repeat(3-n);
const mkOv=(id,html)=>{const o=document.createElement('div');o.className='ov';o.id=id;o.hidden=true;o.innerHTML=html;app.append(o);return o};
const cover=o=>{try{COVER.includes(o)||COVER.push(o)}catch(e){}};
const css=document.createElement('style');css.textContent=`.dgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(250px,100%),1fr));gap:8px;text-align:left;margin:12px 0}
.dcard{background:#1a222d;border-radius:12px;padding:12px 14px;border:2px solid transparent;display:grid;gap:3px;align-content:start;text-align:left}.dcard:hover{border-color:var(--acc)}.dcard b{font:800 21px/1.05 "Barlow Condensed",sans-serif}.dcard span{font-size:14px;color:#c9d3de}.dcard small{color:var(--mute);font-size:12.5px}.dcard i{font-style:normal;color:#ffcf4a;letter-spacing:2px}
.trow{display:grid;grid-template-columns:1fr auto;gap:2px 12px;align-items:center;text-align:left;border-top:1px solid #222c38;padding:9px 2px}.trow small{color:var(--mute)}.trow .bar{height:7px;border-radius:4px;background:#273241;overflow:hidden;grid-column:1}.trow .bar i{display:block;height:100%;background:#3ee07a}.trow button{grid-column:2;grid-row:1/4;padding:9px 14px;border-radius:8px;background:var(--acc);color:#fff;font-weight:600;min-height:44px}.trow button:disabled{background:#26323f;color:var(--mute);cursor:default}
#dHud{position:absolute;left:50%;top:60px;transform:translateX(-50%);background:var(--panel);border-radius:8px;padding:6px 14px;font:700 17px/1.2 "Barlow Condensed",sans-serif;pointer-events:none;white-space:nowrap}#dHud i{font-style:normal;color:#ffcf4a;margin-left:8px}
#endN{font-size:14px;color:#d5dde6;margin:4px auto 12px;max-width:520px}#endN b{color:#ffcf4a}#endN .nt{display:flex;flex-wrap:wrap;gap:4px 12px;justify-content:center;color:var(--mute);margin-top:4px}#endN .pt{color:#ffcf4a;font-weight:600;margin-top:6px}@media(max-width:700px){#dHud{top:104px;font-size:14px}}`;document.head.append(css);
const dHud=document.createElement('div');dHud.id='dHud';dHud.hidden=true;app.insertBefore(dHud,$('menu'));
const defOv=mkOv('defOv','<div class="card wide"><h2>Défis</h2><p id="defP"></p><div class="dgrid" id="defG"></div><button class="big alt" id="defX">Menu</button></div>');
const trOv=mkOv('trOv','<div class="card"><h2>Centre d’entraînement</h2><p id="trP"></p><div id="trG"></div><button class="big alt" id="trX">Menu</button></div>');
const btn=(id,t)=>{const b=document.createElement('button');b.className='big alt';b.id=id;b.textContent=t;$('bEdit').after(b);return b};
btn('bTrain','Entraînement').onclick=()=>{openTrain()};btn('bDefis','Défis').onclick=()=>{openDefis()};

function openDefis(){
  $('defP').textContent=`${teamDef(set.a).name} · ${Object.values(UF.st).reduce((a,b)=>a+b,0)} étoiles sur ${DEFIS.length*3} · ${UF.pts} points d’entraînement`;
  $('defG').innerHTML=DEFIS.map(d=>`<button class="dcard" data-k="${d.k}"><b>${d.n}</b><i>${stars(UF.st[d.k]||0)}</i><span>${d.d}</span><small>★ ${d.g[0]} · ★★ ${d.g[1]} · ★★★ ${d.g[2]}</small></button>`).join('');
  $('menu').hidden=true;defOv.hidden=false;cover(defOv);
}
defOv.addEventListener('click',e=>{const b=e.target.closest('.dcard');if(b)startDefi(DEFIS.find(d=>d.k===b.dataset.k))});
$('defX').onclick=()=>{defOv.hidden=true;$('menu').hidden=false};

function startDefi(d){
  if(!MX.scene)return;const keep={b:set.b,p2:set.p2,mode:set.mode};defOv.hidden=true;
  const e=equal();set.b=d.opp?d.opp():e[Math.floor(Math.random()*e.length)]??set.b;set.p2='non';set.mode='amical';
  try{play()}finally{Object.assign(set,keep);saveSet()}
  G.defi=d;G.len=d.len*60;G.D=DIFF[d.diff];
  if(d.sc){G.tm[0].score=d.sc[0];G.tm[1].score=d.sc[1];d.sc.forEach((n,t)=>{const T=G.tm[t],at=T.ps.filter(p=>p.grp>=2);for(let i=0;i<n;i++)G.goals.push({t,min:`${12+i*19}'`,name:at[i%at.length].name})})}
  if(d.min>=45){G.half=2;G.hel=(d.min-45)/45*(G.len/2);G.tm.forEach(T=>{T.dir*=-1;for(const p of T.ps)p.st=.8})}
  G.koTeam=0;
  if(d.red){const p=G.tm[0].ps.filter(p=>p.grp===2).pop()||G.tm[0].ps[8];p.off=true;p.m.g.visible=false;G.tm[0].st.red=1;$('rA').innerHTML='<u></u>'}
  if(d.k==='cf')G.cf={n:0,g:0,log:[],wait:0};
  $('inT').textContent=d.n;$('inP').textContent=`${d.d} Objectifs : ★ ${d.g[0]}, ★★ ${d.g[1]}, ★★★ ${d.g[2]}.`;
}
// —— coups francs : cinq positions, un seul essai à chaque fois
const CFP=[[21,0],[24,-11],[23,12],[27,5],[19,-16]];
function cfKick(){const g=G,c=g&&g.cf;if(!c)return;const [d,y]=CFP[c.n%5];c.wait=0;c.done=false;const T=g.tm[0];setPiece({type:'fk',team:0,x:T.dir===1?L-d:d,y:W/2+y},true);showMsg(`Coup franc ${c.n+1} sur 5`)}
function cfRes(ok){const g=G,c=g.cf;if(c.done)return;c.done=true;c.n++;c.log.push(ok);if(ok){c.g++;g.tm[0].score=c.g;nets[g.ball.x>L/2?1:0].shake=1;crowdTo(.5,1.5)}
  g.state='stop';g.stopT=99;g.after=null;g.ball.owner=null;showMsg(c.log.map(x=>x?'●':'○').join(' '),ok?'Dans le but !':'Manqué');
  setTimeout(()=>{if(G!==g)return;c.n>=5?endMatch():cfKick()},1700)}

// —— enveloppes des fonctions du match
const o_new=newMatch,o_intro=endIntro,o_goal=goal,o_out=checkOut,o_foul=callFoul,o_half=endHalf,o_end=endMatch,o_upd=update,o_touch=onTouch,o_tac=tackle,o_card=giveCard;
newMatch=function(o={}){o_new(o);dHud.hidden=true;if(o.demo)return;$('bBloc').hidden=false;blocTxt();
  const V=UF.lv[DB[set.a][0]];if(V&&!G.p2){const up=a=>a&&({...a,sp:Math.min(.99,a.sp+(V.sp||0)*.012),sh:Math.min(.99,a.sh+(V.sh||0)*.015),pa:Math.min(.99,a.pa+(V.pa||0)*.015),df:Math.min(.99,a.df+(V.df||0)*.015)});
    for(const p of G.tm[0].ps)p.at=up(p.at);for(const b of G.tm[0].bench)b.at=up(b.at)}};
endIntro=function(){o_intro();if(G.defi){if(G.defi.k==='so')startShootout();else if(G.defi.k==='cf')cfKick()}};
const note=(p,v)=>{if(p&&!G.demo)p.nt=clamp((p.nt??6)+v,3,10)};
goal=function(side){
  if(G.cf)return cfRes(true);if(G.so)return o_goal(side);
  const lpass=G.lastPass;o_goal(side);if(G.demo||!G.cel)return;const s=G.cel.scorer,own=G.goals[G.goals.length-1]?.name.endsWith('(csc)');
  if(s&&!own){note(s,1.1);if(lpass&&lpass.to===s&&lpass.from!==s&&G.t-lpass.t<9){note(lpass.from,.7);feed(G.tm[s.t].d.shirt,`Passe décisive · ${lpass.from.num} ${lpass.from.name}`)}}
  for(const p of on(G.tm[1-G.cel.team]))if(p.grp<=1)note(p,-.3);
  if(G.defi&&G.defi.k==='or'){const g=G;setTimeout(()=>{if(G===g&&g.state!=='end')endMatch()},2900)}
};
checkOut=function(){const c=G.cf,b=G.ball;if(!c)return o_out();if(b.owner||G.state!=='play')return;
  if(b.x<-BR||b.x>L+BR||b.y<-BR||b.y>W+BR)cfRes((b.x<0||b.x>L)&&Math.abs(b.y-W/2)<GW/2&&b.h<GH)};
callFoul=function(f,v,h){if(G.cf)return;note(f,-.15);o_foul(f,v,h)};
giveCard=function(p,c){note(p,c==='red'?-2:-.5);o_card(p,c)};
tackle=function(p,o,pr){o_tac(p,o,pr);if(G.ball.owner===p){note(p,.12);note(o,-.05)}};
onTouch=function(p){const b=G.ball,ps=b.passKid===b.kid?b.passer:null,shot=b.kind==='shot'&&b.last!==p.t&&p.gk,r=o_touch(p);
  if(r&&!G.demo){if(ps&&ps!==p)note(ps,ps.t===p.t?.035:-.05);if(shot)note(p,.35)}return r};
endHalf=function(){if(G.defi&&G.defi.k==='tiki'&&G.half===1){whistle(.5,2);showMsg('');return endMatch()}return o_half()};
let hudT=0;
update=function(dt){o_upd(dt);const g=G;if(!g||g.demo)return;
  if(g.cf&&g.state==='play'){g.cf.wait+=dt;const w=g.ball.owner;if(g.cf.wait>3.6||(w&&w.t===1))cfRes(false)}
  if((hudT-=dt)<=0){hudT=.25;const d=g.defi,sh=!!d&&!['intro','end','replay'].includes(g.state);if(dHud.hidden===sh)dHud.hidden=!sh;if(sh){const n=d.s(),t=(d.k==='tiki'?`${g.tm[0].st.passOK} passes réussies`:d.k==='cf'?`Coups francs : ${g.cf.g} sur ${g.cf.n}`:d.n)+`<i>${stars(n)}</i>`;if(dHud.dataset.t!==t){dHud.dataset.t=t;dHud.innerHTML=t}}}};
endMatch=function(){o_end();if(!G||G.state!=='end'||G.demo||G.paid)return;G.paid=1;dHud.hidden=true;
  let N=$('endN');if(!N){N=document.createElement('div');N.id='endN';$('endStats').after(N)}
  const all=[...G.tm[0].ps,...G.tm[1].ps],best=[...all].sort((a,b)=>(b.nt??6)-(a.nt??6))[0],f=v=>(v??6).toFixed(1).replace('.',',');let gain=0,h='';
  const a=G.tm[0].score,c=G.tm[1].score,d=G.defi;
  if(d){const n=d.s(),old=UF.st[d.k]||0;gain=Math.max(0,n-old)*40+(n?10:4);if(n>old)UF.st[d.k]=n;$('endT').textContent=n?`Défi réussi ${stars(n)}`:'Défi manqué';if(d.k==='cf')$('endS').textContent=`${G.cf.g} sur 5`;$('again').textContent='Réessayer';h+=n<3?`<div>Étoile suivante : ${d.g[n]}.</div>`:''}
  else if(!G.p2){gain=(a>c?30:a===c?15:8)+Math.min(5,a)*3}
  if(!d||(d.k!=='cf'&&d.k!=='so'))h+=`<div>Joueur du match : <b>${esc(best.name)}</b> (${G.tm[best.t].d.id}), ${f(best.nt)}</div><div class="nt">${G.tm[0].ps.map(p=>`<span>${esc(p.name)} ${f(p.nt)}</span>`).join('')}</div>`;
  if(gain){UF.pts+=gain;h+=`<div class="pt">+${gain} points d’entraînement (${UF.pts})</div>`}saveUF();N.innerHTML=h;
};
$('again').addEventListener('click',e=>{if(G&&G.defi){e.stopImmediatePropagation();$('end').hidden=true;startDefi(G.defi)}},true);
for(const id of ['toMenu','quit'])$(id).addEventListener('click',()=>{dHud.hidden=true;$('bBloc').hidden=true});

// —— centre d'entraînement : les points gagnés font progresser l'équipe choisie
const AT=[['sp','Vitesse','Courses plus rapides'],['sh','Tir','Frappes plus précises et plus fortes'],['pa','Passe','Passes plus justes, moins de contrôles ratés'],['df','Défense','Tacles plus souvent réussis']],MAXL=8,price=l=>30+l*20;
function openTrain(){const id=DB[set.a][0],V=UF.lv[id]||(UF.lv[id]={});
  $('trP').textContent=`${teamDef(set.a).name} · ${UF.pts} points. On en gagne à chaque match et dans les défis.`;
  $('trG').innerHTML=AT.map(([k,n,t])=>{const l=V[k]||0,c=price(l);return `<div class="trow"><b>${n} · niveau ${l} sur ${MAXL}</b><small>${t}</small><div class="bar"><i style="width:${l/MAXL*100}%"></i></div><button data-k="${k}" ${l>=MAXL||UF.pts<c?'disabled':''}>${l>=MAXL?'Maximum':c+' points'}</button></div>`}).join('');
  $('menu').hidden=true;trOv.hidden=false;cover(trOv)}
trOv.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b||b.disabled)return;const V=UF.lv[DB[set.a][0]],l=V[b.dataset.k]||0,c=price(l);if(UF.pts<c||l>=MAXL)return;UF.pts-=c;V[b.dataset.k]=l+1;saveUF();openTrain()});
$('trX').onclick=()=>{trOv.hidden=true;$('menu').hidden=false};

// —— en match : bloc défensif en direct (T) et appel de balle (R)
const BL={bas:'bas',equi:'équilibré',haut:'haut'};
{const b=document.createElement('button');b.className='hb';b.id='bBloc';b.hidden=true;b.onclick=()=>{bloc();b.blur()};$('bPause').before(b)}
function blocTxt(){$('bBloc').textContent='Bloc : '+(BL[G.tm[0].tac]||'équilibré')}
function bloc(){if(!G||G.demo)return;const o=['bas','equi','haut'],T=G.tm[0];T.tac=o[(o.indexOf(T.tac)+1)%3];blocTxt();feed(T.d.shirt,`Bloc ${BL[T.tac]}`)}
let callT=-9,callG=null;
function appel(){if(!G||G.demo||G.state!=='play')return;if(callG!==G){callG=G;callT=-9}if(G.t-callT<1.2)return;const c=G.C[0],b=G.ball;if(!c||b.owner!==c)return;callT=G.t;const T=G.tm[0],I=G.INS[0],m=hyp(I.dx,I.dy);
  const q=on(T).filter(q=>q!==c&&!q.gk&&q.grp>=1).map(q=>{const vx=q.x-c.x,vy=q.y-c.y,d=hyp(vx,vy)||1;return {q,s:(q.grp>=2?6:0)-d*.25+(m>.3?(vx*I.dx+vy*I.dy)/d*14:vx*T.dir*.15)}}).sort((a,b)=>b.s-a.s)[0]?.q;
  if(!q)return;const [qx,qy]=att(T,q.x,q.y),[wx,wy]=att(T,clamp(Math.min(qx+20,L-6),10,L-4),clamp(qy+(W/2-qy)*.2,3,W-3));q.run={x:wx,y:wy};q.runT=2.8;react(q,'appeal',.5);feed(T.d.shirt,`Appel · ${q.num} ${q.name}`)}
addEventListener('keydown',e=>{if(e.repeat||!active())return;if(e.code==='KeyT')bloc();if(e.code==='KeyR')appel()});
{const b=document.createElement('button');b.dataset.k='ap';b.textContent='Appel';b.addEventListener('pointerdown',e=>{e.preventDefault();appel()});document.querySelector('.pad').append(b)}
document.querySelector('#menu .keys').insertAdjacentHTML('beforeend','<span><kbd>R</kbd></span><span>Appel de balle : un coéquipier part dans la direction du stick</span><span><kbd>T</kbd></span><span>Changer la hauteur du bloc pendant le match</span>');
}catch(e){console.warn('défis',e)}

/* =========================================================
   16 ter. TÉLÉPHONE : commandes cachées hors match, radar réduit, menu regroupé, plein écran
   ========================================================= */
try{
const TEL=matchMedia('(pointer:coarse)').matches,css2=document.createElement('style');css2.textContent=`
.acts{position:sticky;bottom:-22px;z-index:3;margin:10px -22px -22px;padding:10px 12px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(#0c111800,#0c1118 30%);display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
details.regl{margin:4px 0 8px;border:1px solid #33425a;border-radius:10px;padding:0 10px}details.regl>summary{cursor:pointer;font-weight:600;padding:11px 2px;list-style-position:inside}details.regl[open]>summary{margin-bottom:6px}
#touch.off{display:none!important}
@media(pointer:coarse){
#radar{left:50%;right:auto;top:auto;bottom:max(8px,env(safe-area-inset-bottom));transform:translateX(-50%);width:132px;opacity:.72}
.hud{top:max(6px,env(safe-area-inset-top));left:max(8px,env(safe-area-inset-left));right:max(8px,env(safe-area-inset-right));gap:5px;flex-wrap:nowrap}.sb{font-size:15px}.sb span{padding:6px 7px;gap:4px}.sb b{padding:6px 7px;min-width:24px}.sb em{padding:6px 7px;min-width:42px}.sb s{padding:6px 5px}
.hb{padding:0 9px;min-height:32px;font-size:12px;white-space:nowrap}#bPause{order:9}#bSound{margin-left:auto}#feed{top:46px;right:max(8px,env(safe-area-inset-right));gap:4px}#feed div{font-size:11.5px;padding:3px 7px}
#hint{top:auto!important;left:50%;right:auto!important;bottom:104px;transform:translateX(-50%);max-width:min(330px,42vw);font-size:12px;text-align:center;padding:5px 9px}
#dHud{top:50px;font-size:14px;padding:4px 10px}#msg{top:20%;font-size:clamp(26px,7vw,46px)}#say{font-size:14px;bottom:auto;top:82px;padding:4px 10px;max-width:60vw;overflow:hidden;text-overflow:ellipsis}#badge{top:50px;font-size:16px}#shot{top:50px;font-size:15px}
.touch{height:auto;top:0}.stick{left:max(16px,env(safe-area-inset-left));bottom:max(22px,env(safe-area-inset-bottom));width:124px;height:124px}.knob{left:37px;top:37px}
.pad{right:max(10px,env(safe-area-inset-right));bottom:max(12px,env(safe-area-inset-bottom));display:block;width:236px;height:176px;pointer-events:none}
.pad button{position:absolute;pointer-events:auto;width:52px;height:52px;font-size:12px;background:rgba(9,13,19,.42)}
.pad button[data-k=sh]{width:72px;height:72px;right:0;bottom:44px;font-size:16px}.pad button[data-k=pa]{width:64px;height:64px;right:66px;bottom:0;font-size:15px;background:rgba(62,150,224,.5)}
.pad button[data-k=sp]{right:138px;bottom:0;width:58px;height:58px}.pad button[data-k=th]{right:78px;bottom:70px}.pad button[data-k=lb]{right:26px;bottom:124px}.pad button[data-k=sw]{right:136px;bottom:64px}.pad button[data-k=fe]{right:84px;bottom:126px}.pad button[data-k=ap]{right:142px;bottom:122px}
.ov{padding:8px;place-items:start center}.ov>.card{margin:auto 0;padding:14px 12px;border-radius:12px}.acts{margin:8px -12px -14px;bottom:-14px}.card h1,.card h2{font-size:clamp(24px,7vw,34px)}.card p{font-size:13.5px;margin:4px 0 6px}.big{font-size:17px;padding:12px 18px;margin:0;box-shadow:none}.tgrid{max-height:34vh;grid-template-columns:repeat(auto-fill,minmax(145px,1fr))}.slot{padding:8px;min-height:52px;gap:8px}.slot b{font-size:18px}.slots{gap:6px;margin:8px 0}.vs{padding-top:0;font-size:17px}.opts{gap:8px;margin:4px 0 8px;font-size:13px}.seg button{min-height:38px;padding:6px 9px;font-size:13px}.keys{display:none!important}.score{font-size:clamp(30px,9vw,48px);margin:4px 0}.stats{font-size:13px}.stats td{padding:2px 6px}.subs{gap:6px;font-size:13px}.subs button{font-size:12px;padding:4px 7px;min-height:30px}#inGo{position:sticky;bottom:0}.troph{height:90px}.troph.big{height:130px}.comp{max-height:none}.dcard span{font-size:13px}.eplayers{max-height:none}.erow{margin:4px 0}}
@media(pointer:coarse) and (orientation:portrait){
#radar{left:max(8px,env(safe-area-inset-left));top:calc(88px + env(safe-area-inset-top));bottom:auto;transform:none;width:118px}.hud{flex-wrap:wrap}#bSound{margin-left:0}#feed{top:calc(88px + env(safe-area-inset-top))}#dHud{top:176px}#say{top:210px;max-width:92vw}#msg{top:30%}#hint{bottom:216px;max-width:92vw}#badge,#shot{top:176px}
.stick{width:116px;height:116px;left:12px;bottom:26px}.knob{left:33px;top:33px}.pad{width:226px;right:8px;bottom:18px}.slots{grid-template-columns:1fr 1fr}.slots .vs{display:none}}
@media(pointer:coarse) and (max-height:400px) and (orientation:landscape){#radar{width:116px}.pad{height:168px}}`;document.head.append(css2);
// le menu : réglages repliés, boutons toujours visibles en bas
{const card=document.querySelector('#menu>.card'),o=[...card.querySelectorAll(':scope>.opts')],d=document.createElement('details');d.className='regl';d.innerHTML='<summary>Réglages du match, aides et graphismes</summary>';if(!TEL)d.open=true;o[0].before(d);
  const mode=$('segMode')?.parentElement;if(mode){const r=document.createElement('div');r.className='opts';r.append(mode);d.before(r)}d.append(...o);
  const a=document.createElement('div');a.className='acts';$('start').before(a);a.append($('start'),$('bDefis'),$('bTrain'),$('bEdit'));if(!TEL)a.style.position='static'}
// les commandes tactiles n'apparaissent que pendant le jeu
const TCH=$('touch'),libre=()=>!!G&&!G.demo&&!['intro','end','ht','pause'].includes(G.state)&&![...document.querySelectorAll('.ov')].some(e=>!e.hidden);
setInterval(()=>{const v=TEL&&libre();if(TCH.hidden===v)TCH.hidden=!v;TCH.classList.toggle('off',!v);if(!v){for(const k of ['pa','sh','th','lb','sp','sw','fe'])TS[k]=0;TS.mx=TS.my=0}},150);TCH.classList.add('off');
// les consignes parlent des boutons, pas du clavier, et seulement quand elles servent
if(TEL){const o_h=setHint,N={J:'Passe',K:'Tir',I:'Centre',L:'Prof.','←/→':'joystick',Espace:'Changer'};let av='';
  setHint=function(){o_h();const e=$('hint'),h=e.dataset.h||'',u=G&&(G.state==='set'&&(!G.sp||G.sp.team===0||G.sp.type==='pk')||G.state==='replay'||(G.ball.hands&&G.ball.owner&&G.ball.owner.t===0))&&!G.demo;e.style.display=u?'':'none';if(h!==av){av=h;e.innerHTML=G.state==='replay'?'Touchez <b>Tir</b> pour passer':h.replace(/<b>([^<]*)<\/b>/g,(m,k)=>`<b>${N[k]||k}</b>`)}}}
// plein écran, téléphone couché
if(TEL&&(document.fullscreenEnabled||document.webkitFullscreenEnabled)){const b=document.createElement('button');b.className='big alt';b.textContent='Plein écran';b.onclick=async()=>{const r=document.documentElement;try{await(r.requestFullscreen||r.webkitRequestFullscreen).call(r);await screen.orientation?.lock?.('landscape')}catch(e){}};document.querySelector('.acts').append(b)}
// copie du jeu en fichiers séparés, pour le mettre sur GitHub : un appui du propriétaire suffit
if(window.claude?.use)claude.use('artifact').then(art=>{if(!art)return;const b=document.createElement('button');b.className='big alt';b.id='bGit';b.textContent='Terminer la copie pour GitHub';fetch('copie/q0.txt',{cache:'no-store'}).then(r=>r.ok).catch(()=>false).then(ok=>{if(ok)return;document.querySelector('.acts').append(b);setTimeout(()=>b.onclick(),2500)});
  b.onclick=async()=>{b.disabled=true;b.textContent='Copie en cours, laissez cette page ouverte…';try{const L=[...document.scripts].filter(s=>!s.src),k=L.findIndex(s=>s.id==='hf-sky_jour'),src=JSON.stringify({s:L.slice(k).map(s=>({id:s.id,type:s.type,t:s.textContent})),c:[...document.querySelectorAll('style')].map(s=>s.textContent)}),P=3500000,n=Math.ceil(src.length/P),F={};
    for(let i=0;i<n;i++)F[`copie/q${i}.txt`]={content:src.slice(i*P,(i+1)*P),contentType:'text/plain'};await art.publish(F);b.textContent='Copie terminée'}catch(e){b.disabled=false;b.textContent='Échec : '+(e.code||e.message||'réessayer')}}}).catch(()=>{});
}catch(e){console.warn('téléphone',e)}

/* =========================================================
   17. DÉMARRAGE
   ========================================================= */

/* =========================================================
   16 quater. MATCH EN LIGNE PAR SIMPLE LIEN (version GitHub)
   L'hôte calcule le match ; l'invité envoie ses commandes et reçoit vingt images par seconde.
   Chez l'invité, son équipe est toujours l'équipe 0 : tout l'affichage habituel reste valable.
   ========================================================= */
if(window.LINKROOM)try{
const ON={room:null,role:null,peer:null,me:null,id:0,cfg:null,n:0,ev:[],evn:0,subs:[],pairs:[],q:[],seen:-1,evSeen:0,mut:false,vu:0,old:null,inT:0,inN:-1,rin:null,cnt:{},snt:{}};window.UFON=ON;ON.G=()=>G;ON.pas=n=>{for(let i=0;i<n;i++)if(!["pause","end","ht"].includes(G.state))update(1/60)};
const box=document.createElement('div');box.className='opts online';box.innerHTML='<span>En ligne</span><input id="oNom" maxlength="14" placeholder="Votre pseudo" aria-label="Pseudo" autocomplete="off" style="font:inherit;font-size:16px;width:130px;padding:6px 10px;border-radius:8px;border:1px solid #33425a;background:#0f151d;color:var(--ink)"><button class="hb" id="oCree">Créer un match en ligne</button><span id="oL"></span><span id="oT" role="status"></span>';
document.querySelector('#menu .regl, #menu .card>.opts').before(box);
const oT=t=>$('oT').textContent=t,nom=()=>($('oNom').value.trim()||'Joueur').slice(0,14);try{$('oNom').value=localStorage.getItem('uf26.nom')||''}catch(e){}
$('oNom').addEventListener('change',()=>{try{localStorage.setItem('uf26.nom',$('oNom').value)}catch(e){}if(ON.room)pub({nom:nom()})});
const pub=p=>{try{const r=ON.room?.presence({jeu:'foot',nom:nom(),...p});r?.catch?.(()=>{})}catch(e){}};
const pairs=()=>ON.pairs.filter(p=>!(p.isMe&&p.sameTab)&&p.presence?.jeu==='foot'),duel=()=>ON.role==='host'&&!!ON.peer,inv=()=>ON.role==='guest'&&!!ON.cfg;
let salon=null;const ouvre=()=>salon||=window.LINKROOM('foot').then(r=>{ON.room=r;r.onPeers(e=>{ON.pairs=e.peers;ON.me=e.peers.find(p=>p.isMe)?.peer||null;recu()},()=>{oT('Connexion au salon impossible pour le moment, nouvel essai…')});pub({});return r}).catch(()=>{salon=null;oT('Le mode en ligne demande une connexion à Internet.')});
setTimeout(ouvre,1500);
function liste(){const l=pairs().filter(p=>p.presence.role==='hote'&&!p.presence.adv),k=JSON.stringify(l.map(p=>[p.peer,p.presence.nom,p.presence.eq]))+ON.role;if(liste.k===k)return;liste.k=k;const o=$('oL');o.textContent='';if(ON.role)return;
  for(const p of l.slice(0,5)){const b=document.createElement('button');b.className='hb';b.style.margin='0 6px 0 0';b.textContent=`Rejoindre ${String(p.presence.nom).slice(0,14)} (${DB[p.presence.eq]?.[1]||'match'})`;b.onclick=()=>rejoins(p.peer);o.append(b)}
  if(!l.length)oT('Aucun match ouvert. Envoyez le lien de cette page à un ami.');else oT('')}
$('oCree').onclick=async()=>{if(ON.role){quitte();return}oT('Connexion…');if(!await ouvre())return;ON.role='host';ON.peer=null;pub({role:'hote',eq:set.a,adv:null});$('oCree').textContent='Annuler';oT('En attente d’un adversaire. Envoyez-lui le lien de cette page.');liste()};
async function rejoins(h){if(!await ouvre())return;ON.role='guest';ON.peer=h;ON.cfg=null;ON.vu=performance.now();$('oCree').textContent='Annuler';oT('Connexion au match…');pub({role:'invite',hote:h,eq:set.a});liste()}
const CLE=['a','b','p2','mode','wx','amb','len'];
function garde(){ON.old||=Object.fromEntries(CLE.map(k=>[k,set[k]]))}function rends(){if(ON.old)Object.assign(set,ON.old);ON.old=null}
function quitte(t){const r=ON.role;ON.role=ON.peer=ON.cfg=null;ON.q=[];ON.rin=null;ON.subs=[];rends();pub({role:null,hote:null,eq:null,adv:null,cfg:null,k:null,i:null});$('oCree').textContent='Créer un match en ligne';oT(t||'');liste.k='';liste();for(const [i,x] of [['second','2e mi-temps'],['again','Revanche']]){$(i).textContent=x;$(i).disabled=false}$('bSubs').hidden=false;return r}
for(const i of ['toMenu','quit'])$(i).addEventListener('click',()=>{if(ON.role)quitte()});

/* ——— réception ——— */
function recu(){
  if(!ON.role)liste();const P=ON.peer&&ON.pairs.find(p=>p.peer===ON.peer)?.presence;
  if(ON.role==='host'){
    if(!ON.peer){const g=pairs().find(p=>p.presence.role==='invite'&&p.presence.hote===ON.me);if(g&&MX.scene){ON.peer=g.peer;ON.adv=String(g.presence.nom).slice(0,14);ON.vu=performance.now();ON.eq=DB[g.presence.eq]?g.presence.eq:1;pub({role:'hote',adv:g.peer});garde();oT('');play()}return}
    if(P&&P.hote===ON.me){ON.vu=performance.now();if(P.i&&P.i.n!==ON.inN){ON.inN=P.i.n;ON.inT=ON.vu;ON.rin=P.i}}
  }else if(ON.role==='guest'&&P){
    if(P.adv&&P.adv!==ON.me){quitte('Ce match a déjà deux joueurs.');return}
    if(P.role==='hote')ON.vu=performance.now();
    if(P.cfg&&P.adv===ON.me&&MX.scene&&P.cfg.id!==ON.cfg?.id){ON.cfg=P.cfg;ON.q=[];ON.seen=-1;ON.nsub=0;ON.evSeen=P.k?.e?.at(-1)?.[0]||0;ON.adv=String(P.nom).slice(0,14);garde();Object.assign(set,{a:P.cfg.b,b:P.cfg.a,p2:'non',mode:'amical',wx:P.cfg.wx,amb:P.cfg.amb,len:P.cfg.len});play();oT('');$('second').textContent='En attente de l’autre joueur';$('second').disabled=true;$('again').textContent='Revanche : au choix de l’hôte';$('again').disabled=true;$('bSubs').hidden=true}
    if(inv()&&P.k&&P.k.n!==ON.seen&&P.k.id===ON.cfg.id){ON.seen=P.k.n;applique(P.k)}
  }
}
setInterval(()=>{ // départ de l'autre joueur
  if(!ON.peer||performance.now()-ON.vu<6000){return}
  if(ON.role==='host'){const jeu=G&&!G.demo&&G.p2;if(jeu){G.p2=false;G.tm[1].cpu=true;G.INS[1]={mx:0,my:0,dx:0,dy:0,h:{},p:{}};feed('#ff9f1c','L’autre joueur est parti : l’ordinateur prend le relais')}const o=ON.old;ON.old=null;quitte();ON.old=o;rends()}
  else{quitte('L’hôte a quitté la partie.');toMenu()}},1000);

/* ——— hôte ——— */
const z_play=play;play=function(cm){if(duel()){set.b=ON.eq;set.p2='oui';set.mode='amical'}z_play(duel()?undefined:cm);if(duel()){ON.subs=[];ON.ev=[];ON.cfg={id:1+Date.now()%1e9,a:set.a,b:set.b,wx:WX.kind,amb:set.amb,len:set.len};pub({role:'hote',adv:ON.peer,cfg:ON.cfg});feed('#38bdf8',`Match en ligne contre ${ON.adv}`)}};
const N=20,PL=N*22,TOT=PL+5+21;
function emballe(){const a=new Int16Array(TOT),I=(v,m=100)=>clamp(Math.round((v||0)*m),-32000,32000);let k=0;
  for(const T of G.tm)for(const p of T.ps){a.set([I(p.x),I(p.y),I(p.fx,1e4),I(p.fy,1e4),I(p.vx),I(p.vy),I(p.kA,1e3),I(p.kAD,1e3),I(p.kS,1e3),p.kn?KN.indexOf(p.kn):-1,I(p.sl,1e3),I(p.dive,1e3),I(p.ddir),I(p.head,1e3),I(p.fall,1e3),I(p.fallD||1.5,1e3),(p.thr?1:0)|((G.ball.owner===p&&G.ball.hands)?2:0)|(p.ctH?4:0)|(p.off?8:0),I(p.ct),I(p.feint,1e3),I(p.stun,1e3)],k);k+=N}
  const b=G.ball;a.set([I(b.x),I(b.y),I(b.h),I(b.vx),I(b.vy)],k);k+=5;for(const r of G.refs){a.set([I(r.x),I(r.y),I(r.fx,1e4),I(r.fy,1e4),I(r.vx),I(r.vy),r.up>0?1:0],k);k+=7}
  const u=new Uint8Array(a.buffer);let s='';for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)}
const ix=p=>p?p.t*11+G.tm[p.t].ps.indexOf(p):-1;
function envoi(){
  if(duel()&&G&&!G.demo&&ON.cfg){const sp=G.sp,t=performance.now();ON.ev=ON.ev.filter(e=>t-e.t<2500).slice(-14);
    const k={id:ON.cfg.id,n:++ON.n,s:G.state,f:emballe(),sc:[G.tm[0].score,G.tm[1].score],h:[+G.hel.toFixed(2),G.half,G.add,+(G.introT||0).toFixed(2)],d:G.tm[0].dir,o:ix(G.ball.owner),c:ix(G.C[1]),st:+(G.C[1]?.st??1).toFixed(2),g:{sh:+(G.CHG[1].sh||0).toFixed(2),pa:+(G.CHG[1].pa||0).toFixed(2),lb:+(G.CHG[1].lb||0).toFixed(2),k:G.CHG[1].k||''},r:[G.tm[0].st.red||0,G.tm[1].st.red||0],e:ON.ev.map(e=>e.a),u:ON.subs};
    if(sp&&G.state==='set')k.sp=[sp.type,sp.team,ix(sp.taker),!!sp.indirect,G.aim,G.pk];if(G.cel)k.cl=[G.cel.team,ix(G.cel.scorer)];if(['ht','end','pause'].includes(G.state)){k.t=[G.tm[0].st,G.tm[1].st];k.go=G.goals.map(g=>({name:g.name,min:g.min}))}
    pub({k})}
  else if(inv()&&G&&!G.demo){const I=G.INS[0],cov=['pause','ht','end','intro'].some(i=>!$(i).hidden);pub({role:'invite',hote:ON.peer,i:cov?{n:++ON.n,x:[0,0,0,0],h:'',c:ON.cnt}:{n:++ON.n,x:[I.mx,I.my,I.dx,I.dy].map(v=>+(v||0).toFixed(2)),h:Object.keys(I.h).filter(k=>I.h[k]).join(' '),c:ON.cnt}})}}
setInterval(envoi,50);
const z_read=readInputOf;readInputOf=function(pl){
  if(duel()&&G.p2){if(pl===0){G.p2=false;try{z_read(0)}finally{G.p2=true}return}
    const r=ON.rin,vieux=!r||performance.now()-ON.inT>700,h={},p={};if(r&&!vieux)for(const k of r.h.split(' '))if(k)h[k]=1;
    if(r)for(const k in r.c){if(r.c[k]!==(ON.snt[k]||0)){if((ON.snt[k]||0)<r.c[k]&&!vieux){p[k]=true;h[k]=1}ON.snt[k]=r.c[k]}}
    const x=vieux?[0,0,0,0]:r.x;G.INS[1]={mx:x[0],my:x[1],dx:x[2],dy:x[3],cx:x[0],h,p};return}
  z_read(pl);if(inv()&&pl===0)for(const k in G.INS[0].p)if(G.INS[0].p[k])ON.cnt[k]=(ON.cnt[k]||0)+1};
// ce que l'hôte entend et lit, l'invité aussi
const note2=(k,...a)=>{if(duel()&&G&&!G.demo)ON.ev.push({t:performance.now(),a:[++ON.evn,k,...a]})},muet=()=>inv()&&!ON.mut;
const z_msg=showMsg,z_feed=feed,z_txt=sayTxt,z_spk=speak,z_wh=whistle,z_sfx=sfx,z_th=thud,z_sub=doSub;
showMsg=function(m,s){if(muet()&&G&&!G.demo)return;z_msg(m,s);note2('m',m||'',s||'')};feed=function(c,t){if(muet()&&G&&!G.demo)return;z_feed(c,t);note2('f',c,t)};
sayTxt=function(t,f,w){if(muet()&&G&&!G.demo)return;z_txt(t,f,w);note2('s',t,w||'')};speak=function(t,o={}){if(muet()&&G&&!G.demo)return;z_spk(t,o);note2('v',t,{p:o.p,ex:o.ex,who:o.who,q:o.q})};
whistle=function(l,n){if(muet()&&G&&!G.demo)return;z_wh(l,n);note2('w',l,n??1)};sfx=function(i,o){if(muet()&&G&&!G.demo)return 0;const r=z_sfx(i,o);note2('x',i,o||{});return r};thud=function(p,f){if(muet()&&G&&!G.demo)return;z_th(p,f);note2('t',p,f??650)};
doSub=function(T,p,b){const t=G.tm.indexOf(T),i=T.ps.indexOf(p),r=z_sub(T,p,b);if(r&&duel())ON.subs.push([t,i,b]);return r};
const JOUE={m:z_msg,f:z_feed,s:(t,w)=>z_txt(t,1,w),v:z_spk,w:z_wh,x:z_sfx,t:z_th};

/* ——— invité ——— */
const de=i=>i<0?null:G.tm[1-Math.floor(i/11)].ps[i%11];
function applique(k){const T=G.tm,now=performance.now();ON.mut=true;try{
  let a;try{const s=atob(k.f),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);a=new Int16Array(u.buffer)}catch(e){return}if(a.length!==TOT)return;ON.q.push({t:now,a,o:k.o});if(ON.q.length>12)ON.q.shift();
  T[0].score=k.sc[1]|0;T[1].score=k.sc[0]|0;[G.hel,G.half,G.add,G.introT]=k.h;T[1].dir=k.d;T[0].dir=-k.d;$('add').hidden=!G.add[G.half];$('add').textContent='+'+G.add[G.half];
  G.C[0]=de(k.c);if(G.C[0])G.C[0].st=k.st;Object.assign(G.CHG[0],k.g);if(k.t){T[0].st=k.t[1];T[1].st=k.t[0]}if(k.go)G.goals=k.go;$('rA').innerHTML='<u></u>'.repeat(clamp(k.r[1]|0,0,5));$('rB').innerHTML='<u></u>'.repeat(clamp(k.r[0]|0,0,5));
  for(;ON.nsub<k.u.length;ON.nsub++){const [t,i,b]=k.u[ON.nsub];z_sub(T[1-t],T[1-t].ps[i],b)}
  G.sp=k.sp?{type:String(k.sp[0]),team:1-k.sp[1],taker:de(k.sp[2]),indirect:k.sp[3],t:0}:G.sp;if(k.sp){G.aim=k.sp[4];G.pk=k.sp[5]}
  if(k.cl&&!G.cel)G.cel={team:1-k.cl[0],scorer:de(k.cl[1])||G.tm[0].ps[9],t:9};else if(!k.cl)G.cel=null;
  let s=['intro','set','play','stop','wait','cut','cel','replay','ht','end','pause'].includes(k.s)?k.s:'play';if(s==='cel'&&!G.cel)s='stop';const av=ON.st;ON.st=s;
  if(s!==av){$('badge').hidden=s!=='replay';if(s!=='intro')$('intro').hidden=true;$('ht').hidden=s!=='ht';if(s==='replay')ON.q=ON.q.slice(-1);
    if(s==='ht'){fillStats($('htStats'));$('htS').textContent=`${T[0].d.id} ${T[0].score} – ${T[1].score} ${T[1].d.id}`;$('htG').textContent=scorers()}
    if(s==='end'){G.state='end';endMatch();$('again').textContent='Revanche : au choix de l’hôte'}if(s==='pause')z_msg('Pause','demandée par l’autre joueur');else if(av==='pause')z_msg('')}
  if(!$('pause').hidden&&G.state==='pause')G.pst=s==='pause'?'stop':s;else G.state=s==='pause'?'stop':s;
  for(const e of k.e)if(e[0]>ON.evSeen){ON.evSeen=e[0];JOUE[e[1]]?.(...e.slice(2))}
}finally{ON.mut=false}}
function pose2(){const q=ON.q;if(!q.length)return;const t=performance.now()-110;let i=q.length-1;while(i>0&&q[i].t>t)i--;const A=q[i],B=q[Math.min(i+1,q.length-1)],f=A===B?0:clamp((t-A.t)/(B.t-A.t||1),0,1),a=A.a,b=B.a;
  const V=(k,m,s)=>{const x=a[k],y=b[k];return(Math.abs(y-x)>s?(f<.5?x:y):x+(y-x)*f)/m};
  for(let j=0;j<22;j++){const p=G.tm[j<11?1:0].ps[j%11],k=j*N,c=f<.5?a:b;p.x=V(k,100,500);p.y=V(k+1,100,500);const fx=V(k+2,1e4,4e4),fy=V(k+3,1e4,4e4),n=hyp(fx,fy)||1;p.fx=fx/n;p.fy=fy/n;p.vx=V(k+4,100,2e3);p.vy=V(k+5,100,2e3);p.kA=V(k+6,1e3,250);p.kAD=c[k+7]/1e3;p.kS=c[k+8]/1e3;p.kn=KN[c[k+9]]||null;p.sl=V(k+10,1e3,250);p.dive=V(k+11,1e3,250);p.ddir=c[k+12]/100;p.head=V(k+13,1e3,250);p.fall=V(k+14,1e3,250);p.fallD=c[k+15]/1e3;const g=c[k+16];p.thr=g&1;p.gkh=!!(g&2);p.ctH=!!(g&4);if(!!(g&8)!==!!p.off){p.off=!!(g&8);p.m.g.visible=!p.off}p.ct=V(k+17,100,40);p.feint=V(k+18,1e3,250);p.stun=V(k+19,1e3,250)}
  let k=PL;const l=G.ball;l.x=V(k,100,800);l.y=V(k+1,100,800);l.h=V(k+2,100,500);l.vx=V(k+3,100,8e3);l.vy=V(k+4,100,8e3);l.owner=de((f<.5?A:B).o);l.hands=!!(l.owner&&l.owner.gkh);if(l.owner)l.last=l.owner.t;k+=5;
  for(const r of G.refs){r.x=V(k,100,800);r.y=V(k+1,100,800);const fx=V(k+2,1e4,4e4),fy=V(k+3,1e4,4e4),n=hyp(fx,fy)||1;r.fx=fx/n;r.fy=fy/n;r.vx=V(k+4,100,2e3);r.vy=V(k+5,100,2e3);r.up=b[k+6];k+=7}}
const z_upd=update;update=function(dt){if(!inv()||!G||G.demo)return z_upd(dt);G.t+=dt;readInput();if(flashT>0){flashT-=dt;if(flashT<=0)z_msg('')}if(sayT>0){sayT-=dt;if(sayT<=0)$('say').classList.remove('on')}pose2()};
}catch(e){console.warn('en ligne',e)}
__S('module 3D prêt');await new Promise(r=>setTimeout(r,60));try{await mxLoad()}catch(e){const l=document.getElementById('load');if(l)l.textContent='Impossible de charger les joueurs : '+(e.message||e)+'. Ouvre le fichier dans Chrome, Edge ou Firefox à jour.';throw e}
KN=Object.keys(MX.clips);await stadeLoad();__S('préparation du menu');await new Promise(r=>setTimeout(r,60));
$('load').remove();setTimeout(()=>{try{localStorage.removeItem('uf26boot')}catch(e){}},6000);buildMenu();$('q').value=set.q;$('menu').hidden=false;newMatch({demo:true});
let last=performance.now(),acc=0;const STEP=1/60;
const COVER=['menu','cupOv','end','ht','pause','edit','subsOv'].map(id=>document.getElementById(id)).filter(Boolean),introEl=document.getElementById('intro');
// résolution adaptative : baisse la définition si l'image ralentit, la remonte quand ça va mieux
const PERF={t:0,n:0,pr:Math.min(LITE()?1.25:1.5,devicePixelRatio||1),lowFx:!!__safe,shEvery:LITE()?2:1,fc:0,fps:0,ft:0,fn:0};
function fpsTick(dt){PERF.ft+=dt;PERF.fn++;if(PERF.ft>=1){PERF.fps=Math.round(PERF.fn/PERF.ft);PERF.ft=0;PERF.fn=0;const f=document.getElementById('fpsBox');if(f&&!f.hidden)f.textContent=PERF.fps+' img/s · définition '+Math.round(PERF.pr*100)+' %'+(set.gfx==='rapide'?' · rapide':'')+(sun.castShadow?'':' · sans ombres')+(CROWD.k<1?' · foule réduite':'')+' · calcul '+(PERF.cpu||0).toFixed(1)+' ms'}}
function perfTick(dt){if(G.demo||G.state!=='play')return;PERF.t+=dt;PERF.n++;if(PERF.t<1.5)return;const ms=PERF.t/PERF.n*1000;PERF.t=0;PERF.n=0;
  const cap=Math.min(set.gfx==='rapide'?1.25:1.5,devicePixelRatio||1);
  const floor=Math.min(1,devicePixelRatio||1)*.9;
  if(ms>22&&!PERF.lowFx&&set.gfx!=='rapide'){PERF.lowFx=true}
  else if(ms>22&&PERF.shEvery<3){PERF.shEvery++}
  else if(ms>22&&PERF.pr>floor+.01){PERF.pr=Math.max(floor,PERF.pr-.1);renderer.setPixelRatio(PERF.pr);resize()}
  else if(ms>22&&CROWD.k>.6){CROWD.k=.55;CROWD.kind='';rebuildCrowd()}
  else if(ms>22&&sun.castShadow){sun.castShadow=false}
  else if(ms<14&&PERF.pr<cap){PERF.pr=Math.min(cap,PERF.pr+.1);renderer.setPixelRatio(PERF.pr);resize()}}
function frame(now){
  const dt=Math.min(.1,(now-last)/1000);last=now;acc+=dt;let n=0;
  fpsTick(dt);
  const covered=COVER.some(e=>!e.hidden);
  if(covered){acc=0;ambTick(dt);requestAnimationFrame(frame);return}
  const _c0=performance.now();
  while(acc>=STEP&&n<3){if(!['pause','end','ht'].includes(G.state))update(STEP);acc-=STEP;n++}
  if(n===3)acc=0;
  if(!introEl.hidden){hud();ambTick(dt);requestAnimationFrame(frame);return}
  perfTick(dt);
  syncScene(dt);renderer.shadowMap.needsUpdate=(PERF.fc++%PERF.shEvery)===0;if(set.gfx==='rapide'||PERF.lowFx)renderer.render(scene,camera);else composer.render();PERF.cpu=(PERF.cpu||0)*.95+(performance.now()-_c0)*.05;
  if(!$('radar').hidden)drawRadar();
  hud();ambTick(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
