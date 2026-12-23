// Opérations d'ORION. k : type, or/ar/br : temps en secondes (ou éliminations pour « purge »).
export default {
  color: 0x39d0ff, strikeS: 'Orbital', strike: 'Frappe orbitale', boss: 'Marcheur', who: ['Kade', 'Juno', 'Sol'],
  say: { zone: 'Position tenue. La suivante s’allume.', cible: 'Un officier de moins. J’ai la trace du suivant.', vue: 'C’est lui. Garde rapprochée autour.', retour: 'Colis en main. Ils arrivent tous sur toi, reviens au point de départ !', encore: 'Un autre marcheur se pose !', garde: 'Un garde du Prélat te cherche. Reste mobile.', frappe: 'Coordonnées reçues, tir orbital en route.' },
  maps: { colonie: 'Nouvelle-Kepler', desert: 'Désert de cristaux', temple: 'Temple khar', station: 'Station Égide' },
  img: { colonie: 'img/op_colonie.webp', desert: 'img/op_desert.webp', temple: 'img/op_temple.webp', station: 'img/op_station.webp' },
  ops: [
    { id: 'nettoyage', n: 'Nettoyage', d: 'Deux minutes et demie pour repousser le plus de Khars possible.', map: 'colonie', k: 'purge', t: 150, or: 30, ar: 20, br: 10 },
    { id: 'balises', n: 'Trois balises', d: 'Prenez trois positions l’une après l’autre et tenez chacune vingt secondes.', map: 'colonie', k: 'zones', or: 170, ar: 240, br: 360 },
    { id: 'speeder', n: 'Course des dunes', d: 'Neuf balises à passer en speeder à travers le désert.', map: 'desert', k: 'course', veh: 'moto', n2: 9 },
    { id: 'chasseurs', n: 'Chasse aux officiers', d: 'Trois officiers khars et leur garde. Le balayage aide à les trouver.', map: 'desert', k: 'chasse', or: 220, ar: 310, br: 480 },
    { id: 'relique', n: 'La relique', d: 'Prenez la relique dans le temple et rapportez-la, tout le temple derrière vous.', map: 'temple', k: 'extraction', or: 110, ar: 160, br: 270 },
    { id: 'loup', n: 'Loup solitaire', d: 'Sans escouade. Vingt éliminations, puis un garde du Prélat vous traque.', map: 'temple', k: 'loup', solo: 1, n2: 20, or: 170, ar: 240, br: 380 },
    { id: 'largage', n: 'Largage d’urgence', d: 'Quatre caisses tombées dans la station. Ouvrez-les avant l’ennemi.', map: 'station', k: 'largage', or: 130, ar: 190, br: 300 },
    { id: 'marcheurs', n: 'Double marcheur', d: 'Deux marcheurs khars, l’un après l’autre. Prenez du lourd.', map: 'desert', k: 'blinde', n2: 2, or: 200, ar: 290, br: 450 },
  ] };
