// Overview orientation follows the whole-floor diagram. The photographed D wing
// is rotated to align its D201/D202 end with the south connector.
export const WORLD = Object.freeze({width:1520,height:880,tableCount:26,openOfficeDesks:10});
export const HALLS = [
  [68,694,1384,52], [333,112,54,608], [1133,112,54,608],
  [60,152,300,28], [60,439,300,28], [1160,152,300,28], [1160,439,300,28],
  [708,110,64,610], [708,110,244,42], [708,262,244,32],
  [533,620,207,48], [740,620,247,48]
];

// Rooms share the same drawing and navigation coordinates. Door centers are
// illustrative where the reference lacks a doorway; the robot stops in the hall.
export const ROOMS = [
  ['A252-1',60,104,62,48,'office'],['A253-2',122,104,60,48,'office'],['A255',182,104,76,48,'office'],['A257',258,104,75,48,'office'],
  ['A252',60,180,75,60,'lab'],['A251',135,180,105,60,'lab'],['A248',240,180,93,60,'meeting'],
  ['A230',60,326,110,113,'lab'],['A232',170,326,52,113,'office'],['A233',222,326,53,113,'office'],['A234',275,326,58,113,'office'],
  ['A228',60,467,110,112,'lecture'],['A227',170,467,62,112,'office'],['A226',232,467,52,112,'office'],['A225',284,467,49,112,'office'],
  ...Array.from({length:11},(_,i)=>['A'+(247-i),387,104+i*39,62,39,'office']),
  ['A219',387,624,125,70,'lab'],['A222',512,668,112,26,'meeting'],
  ['A215',350,746,176,55,'lecture'],['A213',526,746,176,55,'lecture'],['A205',702,746,431,93,'lecture'],
  ['S201–S207',68,746,238,55,'office'],['South stairs',210,633,123,61,'core'],
  ['A291',1187,104,99,48,'lab'],['A290',1286,104,60,48,'office'],['A289',1346,104,54,48,'office'],['A288',1400,104,60,48,'office'],
  ['A283',1187,180,103,60,'lecture'],['A285',1290,180,56,60,'office'],['A286',1346,180,56,60,'office'],['A287',1402,180,58,60,'office'],
  ['A269',1187,326,57,113,'office'],['A268',1244,326,60,113,'office'],['A266',1304,326,82,113,'meeting'],['A265',1386,326,74,113,'office'],
  ['A260',1187,467,61,112,'office'],['A261',1248,467,62,112,'office'],['A262',1310,467,62,112,'office'],['A263',1372,467,88,112,'meeting'],
  ...Array.from({length:11},(_,i)=>['A'+(282-i),1071,104+i*39,62,39,'office']),
  ['A201',987,624,72,70,'office'],['A202',1059,624,74,70,'office'],['A203',1187,633,93,61,'meeting'],
  ['North stairs',1280,633,172,61,'core'],['N201–N209',1187,746,265,55,'office'],
  ['Stairs / lifts',598,110,110,118,'core'],['Restrooms',772,152,180,28,'core'],
  ['D205',772,180,90,82,'study'],['D206',862,180,90,82,'study'],
  ['Mahogany · D207',772,294,229,230,'cafe'],
  ['Stairs / lifts',772,524,174,96,'core'],
  ['D202',616,524,92,96,'meeting'],['D201',616,668,92,26,'office']
];

const point = ([x,y]) => ({x,y});
const root = [740,720];
const west = [root,[360,720]];
const east = [root,[1160,720]];
const d = [root];
const location = (id,name,entry) => ({id,name,entry:entry.map(point),position:point(entry.at(-1))});

export const STUDY_ROOMS = ['D205','D206'];
export const DEFAULT_STUDY_ROOM = 'D206';
export const LOCATIONS = Object.fromEntries([
  location('home','East corridor',[...east,[1160,610]]),
  location('printer','Print pickup · A219',[...west,[470,720]]),
  location('storage','Supplies · A201',[...east,[1024,720]]),
  location('stationery','Pickup counter · D202',[...d,[740,574]]),
  location('pantry','Mahogany · D207',[...d,[740,412]]),
  location('maya','A230 · Research lab',[...west,[360,453],[124,453]]),
  location('nina','A251 · Lab',[...west,[360,166],[190,166]]),
  location('sam','A263 · Meeting room',[...east,[1160,453],[1416,453]]),
  location('leo','A266 · Meeting room',[...east,[1160,453],[1345,453]]),
  location('noah','D202 · Meeting room',[...d,[740,551]]),
  location('ivy','A248 · Meeting room',[...west,[360,166],[294,166]]),
  location('alex','A215 · Lecture room',[...west,[440,720]]),
  location('erin','A213 · Lecture room',[...d,[585,720]]),
  location('D205','D205',[...d,[740,278],[817,278]]),
  location('D206','D206',[...d,[740,278],[907,278]])
].map(place=>[place.id,place]));
LOCATIONS.you=LOCATIONS[DEFAULT_STUDY_ROOM];

export const SEATS = {
  maya:{x:124,y:422},nina:{x:190,y:218},sam:{x:1416,y:507},leo:{x:1345,y:407},
  noah:{x:665,y:582},ivy:{x:294,y:218},alex:{x:440,y:778},erin:{x:585,y:778},
  D205:{x:817,y:239},D206:{x:907,y:239}
};
