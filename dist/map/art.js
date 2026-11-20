import {PEOPLE,WORLD} from '../simulation/scenarios.js';

// Original, code-drawn pixel art. All coordinates are logical pixels; no external art packs.
const C={ink:'#5b5948',dark:'#4b5243',grass:'#a6b88b',grassLight:'#b8c79b',grassDark:'#96aa7c',stone:'#e1ddc5',stoneShade:'#d3d1b8',wall:'#e9d9b6',wallLight:'#f6e8ca',wallShade:'#b8a889',wallEdge:'#8c836c',wood:'#c39466',woodLight:'#dcaf7d',woodDark:'#976b4e',floor:'#e6c496',floorLight:'#efcfa4',floorShade:'#dcb98d',cream:'#f4ead4',leaf:'#789458',leafLight:'#a2b878',leafDark:'#5b7749',terracotta:'#bc8264',mint:'#b5c5a4',screen:'#4c625c',screenLight:'#a8c5bd',blue:'#9ebec3',purple:'#a595b7',paper:'#faf0d7',shadow:'#afac91'};
function surface(w,h){const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;return {canvas,ctx};}
function painter(ctx){return (x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};}
function random(seed=16){return ()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296;};}

export function createOfficeCanvas(){
  const {canvas,ctx}=surface(WORLD.width,WORLD.height),r=painter(ctx),rand=random(8501);
  r(0,0,WORLD.width,WORLD.height,C.grass);
  for(let i=0;i<2400;i++){const x=Math.floor(rand()*640)*2,y=Math.floor(rand()*400)*2;r(x,y,2,2,rand()>.5?C.grassLight:C.grassDark);}
  function tuft(x,y){r(x,y,2,6,C.leaf);r(x-2,y+2,2,2,C.leaf);r(x+2,y+1,2,2,C.leafLight);}
  for(let i=0;i<160;i++)tuft(Math.floor(rand()*1276),Math.floor(rand()*796));
  function shrub(x,y,w=24){r(x+4,y+18,w-4,6,C.grassDark);r(x+4,y,w-8,4,C.leaf);r(x,y+4,w,14,C.leaf);r(x+2,y+8,w-4,12,C.leafDark);r(x+4,y+3,w-12,9,C.leafLight);r(x+w-8,y+8,4,4,C.leafLight);}
  for(const x of [72,124,312,460,672,816,1028,1152,1200])shrub(x,12,32);
  for(const y of [112,296,480,664]){shrub(12,y,22);shrub(1248,y+24,24);}
  for(const [x,y] of [[92,780],[126,778],[1084,780],[1188,780],[22,212],[1260,440],[242,774],[1036,776]]){
    r(x,y,2,8,C.leafDark);r(x-2,y-3,6,4,'#e4b5a0');r(x,y-5,2,8,'#f4d0ac');
  }
  // Foundation and the cutaway shell.
  r(48,56,1192,708,'#85966f');r(40,48,1200,708,C.wallEdge);r(40,40,1200,712,C.wallShade);
  r(56,72,1168,672,C.floor);
  for(let y=80;y<744;y+=16){
    r(56,y,1168,1,C.floorShade);
    for(let x=56+((y/16)%2)*32;x<1224;x+=64){r(x,y+1,1,15,C.floorShade);r(x+3,y+4,20,1,rand()>.5?C.floorLight:C.floorShade);}
  }
  // Meeting-room tiles and the generous central corridor.
  r(592,72,632,280,'#e3e0d1');
  r(56,352,1168,80,C.stone);r(512,72,64,672,C.stone);
  function tile(x,y,w,h){for(let yy=y;yy<y+h;yy+=16)for(let xx=x;xx<x+w;xx+=16){r(xx,yy,15,15,((xx/16+yy/16)%2)?'#e7e3cd':'#e2dec7');r(xx,yy+14,15,1,'#d8d4bc');}}
  tile(592,72,632,280);tile(56,352,1168,80);tile(512,72,64,672);tile(320,432,192,312);
  // Low interior walls, with actual openings used by the navigation graph.
  function hwall(x,y,w){r(x,y+6,w,8,C.shadow);r(x,y,w,7,C.wallShade);r(x,y,w,3,C.wallLight);r(x,y+6,w,2,C.wallEdge);}
  function vwall(x,y,h){r(x+6,y,5,h,C.shadow);r(x,y,8,h,C.wallShade);r(x,y,3,h,C.wallLight);r(x+6,y,2,h,C.wallEdge);}
  hwall(56,344,208);hwall(312,344,200);
  hwall(592,344,120);hwall(760,344,120);hwall(896,344,136);hwall(1080,344,144);
  hwall(56,432,96);hwall(200,432,104);hwall(320,432,72);hwall(440,432,72);
  hwall(592,432,104);hwall(744,432,480);
  vwall(504,72,280);vwall(584,72,280);vwall(880,72,280);
  vwall(304,440,304);vwall(504,440,304);vwall(584,440,304);
  hwall(40,40,1200);vwall(40,48,696);vwall(1232,48,696);hwall(40,744,480);hwall(568,744,672);
  r(520,744,48,8,C.stone);r(520,752,48,4,C.wallShade);r(516,756,56,4,C.stone);r(514,760,60,3,C.wallShade);
  for(let y=768;y<800;y+=10){r(520,y,48,7,C.stone);r(522,y+6,44,1,C.stoneShade);}
  // Windows, each with a chunky frame and a little reflected light.
  function window(x,w){r(x,40,w,22,C.wallEdge);r(x+3,42,w-6,16,'#a9c7c5');r(x+5,44,w-10,6,'#c8dfd4');r(x+w/2-1,42,2,16,C.wallLight);r(x,60,w,4,C.wallLight);r(x+2,64,w-4,2,C.wallShade);}
  window(112,96);window(328,96);window(648,96);window(984,112);window(1128,64);
  // Pixel-stepped pools of daylight.
  ctx.globalAlpha=.22;
  for(let i=0;i<7;i++)r(118+i*4,76+i*5,80+i*2,5,'#fff4cf');
  for(let i=0;i<6;i++)r(992+i*3,76+i*4,88-i*2,4,'#fff4cf');
  ctx.globalAlpha=1;
  function plant(x,y,large=false){
    const s=large?1.5:1;
    r(x+2*s,y+19*s,16*s,4*s,C.shadow);
    r(x+3*s,y+10*s,12*s,11*s,C.terracotta);r(x+2*s,y+10*s,14*s,3*s,'#d89e79');r(x+6*s,y+13*s,3*s,7*s,'#ce9772');
    r(x+8*s,y-5*s,3*s,17*s,C.leafDark);r(x+1*s,y,9*s,8*s,C.leaf);r(x+10*s,y-3*s,9*s,9*s,C.leafDark);
    r(x+5*s,y-9*s,9*s,9*s,C.leaf);r(x+7*s,y-8*s,5*s,5*s,C.leafLight);r(x,y-1*s,7*s,4*s,C.leafLight);r(x+14*s,y-2*s,4*s,4*s,C.leaf);
  }
  function chair(x,y,color=C.purple){
    r(x+2,y+11,18,9,C.shadow);r(x+9,y+12,3,9,C.dark);r(x+3,y+19,16,2,C.dark);r(x,y,22,5,C.ink);r(x+2,y+1,18,6,color);r(x+3,y+8,16,9,C.ink);r(x+5,y+8,12,6,color);r(x+4,y+8,2,4,'#c3b6ca');
  }
  function desk(x,y,w=72){
    r(x+3,y+28,w,4,C.shadow);r(x+4,y+19,4,12,C.woodDark);r(x+w-8,y+19,4,12,C.woodDark);
    r(x,y,w,27,C.woodDark);r(x+2,y,w-4,22,C.woodLight);r(x+2,y+20,w-4,3,C.wood);r(x+6,y+4,w-12,1,'#e9bf8e');
    r(x+24,y-11,26,17,C.screen);r(x+27,y-9,20,12,C.screenLight);r(x+28,y-8,15,2,'#c7dcd2');r(x+35,y+6,4,4,C.screen);r(x+30,y+10,14,2,C.screen);
    r(x+25,y+15,27,6,C.cream);r(x+28,y+17,21,1,'#c6c9ad');r(x+58,y+15,4,6,C.cream);
    r(x+8,y+9,10,12,C.paper);r(x+10,y+12,6,1,'#bbbca6');r(x+10,y+15,6,1,'#bbbca6');
    chair(x+25,y+33);
  }
  function bookshelf(x,y,w=64){
    r(x+3,y+29,w,4,C.shadow);r(x,y,w,30,C.woodDark);r(x+3,y+3,w-6,23,C.wood);
    const colors=['#8ca690','#d4ae78','#ab9ba9','#9fb8b7','#e1c89c','#b78063'];
    for(let row=0;row<2;row++)for(let i=0;i<Math.floor((w-8)/7);i++){const h=8+(i%3);r(x+5+i*7,y+4+row*12+(10-h),5,h,colors[(i+row*2)%colors.length]);r(x+6+i*7,y+7+row*12,3,1,'#e8d9b8');}
    r(x,y+14,w,2,C.woodDark);r(x,y+28,w,3,C.woodLight);
  }
  function rug(x,y,w,h,color='#b9bf99'){
    r(x-3,y+3,w+6,h,C.shadow);r(x,y,w,h,color);r(x+3,y+3,w-6,h-6,'#d4d4af');r(x+6,y+6,w-12,h-12,color);
    for(let xx=x+5;xx<x+w;xx+=8){r(xx,y-2,2,2,'#d4d4af');r(xx,y+h,2,2,'#d4d4af');}
  }
  // Research lab: six individual work tables, in two rows of three.
  bookshelf(64,80,64);bookshelf(432,80,64);
  r(224,82,104,28,C.wallEdge);r(227,84,98,23,'#e9ebda');r(238,97,12,2,C.leaf);r(250,93,18,2,C.leaf);r(268,89,16,2,C.leaf);r(291,94,21,1,'#becab3');r(291,99,25,1,'#becab3');
  for(const x of [88,232,376])for(const y of [144,256])desk(x,y,88);
  rug(178,209,202,22);plant(64,306,true);plant(472,308);
  // Two separate meeting rooms, each with a conference table.
  function conference(x,y,w){
    for(const xx of [x+16,x+w/2-10,x+w-37]){chair(xx,y-21,'#8da7a3');chair(xx,y+60,'#8da7a3');}
    r(x+3,y+57,w,10,C.shadow);r(x-2,y+3,w+4,57,C.woodDark);r(x,y,w,56,C.woodLight);r(x+2,y+1,w-4,4,'#e7bb88');r(x+2,y+51,w-4,5,C.wood);
    r(x+30,y+11,25,19,C.paper);r(x+33,y+16,16,1,'#b1bba7');r(x+33,y+20,17,1,'#b1bba7');r(x+w-52,y+27,28,17,C.paper);r(x+w-49,y+31,18,1,'#b1bba7');
    r(x+w/2,y+9,8,9,C.screen);r(x+w/2+1,y+9,6,6,C.cream);r(x+w/2+8,y+11,3,4,C.screen);r(x+w-19,y+37,7,7,C.terracotta);r(x+w-18,y+36,5,3,'#f3e3c7');
  }
  conference(648,166,168);conference(976,166,184);
  r(608,91,46,29,C.wallEdge);r(611,94,40,23,C.screenLight);r(622,102,18,2,C.paper);r(629,98,5,11,C.paper);
  r(928,91,46,29,C.wallEdge);r(931,94,40,23,'#d9d9bb');r(938,108,25,2,'#91a47e');r(941,103,8,2,'#91a47e');
  bookshelf(800,85,64);plant(610,307);plant(844,308,true);plant(1188,308,true);plant(1196,92);
  // Reception: one reception desk and one visitor coffee table.
  bookshelf(216,458,64);r(72,462,80,32,C.woodDark);r(74,460,76,28,C.woodLight);r(78,464,68,2,'#e8ba88');r(119,451,19,13,C.screen);r(121,453,15,9,C.screenLight);r(80,471,21,9,C.paper);
  rug(80,623,190,90,'#c1aa95');
  r(76,663,112,22,C.shadow);r(74,650,116,24,C.leafDark);r(78,648,108,20,C.leaf);r(82,653,48,13,C.leafLight);r(134,653,48,13,C.leafLight);r(74,651,7,22,C.leafDark);r(183,651,7,22,C.leafDark);r(80,671,5,7,C.woodDark);r(178,671,5,7,C.woodDark);
  r(216,664,48,25,C.woodDark);r(214,660,52,24,C.woodLight);r(218,662,44,3,'#ebc395');r(226,668,15,8,C.paper);r(247,666,6,6,C.cream);
  // Sleeping cat, drawn as a tiny original sprite.
  r(112,658,29,9,'#b17e54');r(114,656,23,8,'#d8ad7a');r(110,654,10,10,'#e6bf8e');r(110,651,3,5,'#d8ad7a');r(117,651,3,5,'#d8ad7a');r(111,658,2,1,C.woodDark);r(117,658,2,1,C.woodDark);r(134,658,7,3,'#bd8e60');
  chair(229,621);chair(101,491);
  plant(256,706,true);plant(64,566);
  // Break room: a kitchenette and two lunch tables.
  r(336,464,160,31,C.woodDark);r(338,462,156,26,'#d0d1b6');r(338,462,156,5,C.cream);
  r(348,455,23,15,C.screen);r(352,457,15,8,C.screenLight);r(350,470,18,3,C.screen);r(359,469,5,6,C.cream);
  r(446,453,34,17,'#b9c3bb');r(450,456,26,10,'#899c98');r(459,447,3,11,C.screen);r(459,447,9,3,C.screen);
  for(const [x,y] of [[344,536],[426,648]]){chair(x+15,y-22,'#b9ad85');chair(x+15,y+43,'#b9ad85');r(x+2,y+36,62,8,C.shadow);r(x,y+3,64,39,C.woodDark);r(x+2,y,60,38,C.woodLight);r(x+9,y+5,46,2,'#e7bb88');r(x+18,y+16,9,9,C.cream);r(x+39,y+11,10,11,'#b88b70');}
  plant(476,708);r(478,512,20,32,'#a5b3a1');r(480,514,16,7,'#d2d8bc');r(485,525,5,3,C.screen);
  // Open office: ten individual desks, in two rows of five.
  for(const y of [492,628])for(const x of [624,744,864,984,1104])desk(x,y,80);
  bookshelf(600,700,64);bookshelf(1170,700,48);plant(602,470);plant(1192,470,true);plant(1190,688);
  rug(804,566,180,24,'#b7bea1');
  // Corridor details stay clear of all walking paths.
  plant(530,104);plant(542,688);
  r(72,369,24,27,C.woodDark);r(74,368,20,24,'#c6ad84');r(81,368,6,24,'#e1d1ac');r(76,375,6,7,C.paper);
  r(1176,375,24,22,C.woodDark);r(1178,374,20,19,C.woodLight);r(1184,374,6,19,C.cream);r(1178,395,4,5,C.screen);r(1194,395,4,5,C.screen);
  // Welcome mat at the south entrance.
  r(524,713,40,17,'#8d9b7b');r(527,715,34,12,'#bdc7a7');r(536,719,15,2,'#8d9b7b');r(539,722,9,2,'#8d9b7b');
  // Service annex: clear horizontal access from the central corridor.
  r(1232,72,344,672,C.floor);r(1232,352,344,80,C.stone);
  hwall(1232,40,352);vwall(1576,48,696);hwall(1232,744,352);
  hwall(1240,344,56);hwall(1344,344,112);hwall(1504,344,72);
  hwall(1240,432,56);hwall(1344,432,112);hwall(1504,432,72);
  vwall(1400,72,180);vwall(1400,592,152);
  for(const x of [1272,1432]){
    // Four work counters, bringing the office to 26 tables overall.
    r(x,146,112,38,C.woodDark);r(x+2,146,108,32,C.woodLight);
    r(x,650,112,38,C.woodDark);r(x+2,650,108,32,C.woodLight);
    bookshelf(x,90,96);plant(x+84,704);
  }
  // Printer and paper tray.
  r(1292,128,60,34,C.screen);r(1296,132,52,24,C.cream);r(1304,119,34,18,C.paper);r(1304,144,34,7,C.screenLight);
  // Storage boxes, stationery cups, and pantry kettle.
  for(const x of [1440,1474,1508]){r(x,130,28,28,C.wood);r(x+11,130,5,28,C.cream);}
  for(const x of [1288,1316,1344]){r(x,647,14,20,C.purple);r(x+3,637,2,15,C.screen);r(x+8,634,2,18,C.terracotta);}
  r(1460,632,26,28,C.screen);r(1464,628,18,28,C.cream);r(1486,640,8,13,C.screen);r(1510,645,12,14,C.terracotta);
  return canvas;
}

export function createPersonCanvas(id,frame=0){
  const p=PEOPLE[id],{canvas,ctx}=surface(24,32),r=painter(ctx);
  const bob=0;
  r(5,29,15,2,'#71856b55');r(7,25-bob,4,5,'#535246');r(14,25-bob,4,5,'#535246');r(6,29-bob,6,2,'#4d5145');r(14,29-bob,6,2,'#4d5145');
  if(frame===1){r(6,29,6,2,'#535246');r(14,27,6,2,'#4d5145');}
  r(5,15-bob,15,11,p.color);r(7,14-bob,11,11,p.shirt);r(4,17-bob,3,7,p.skin);r(18,17-bob,3,7,p.skin);r(9,14-bob,6,3,'#ead5b7');
  r(6,4-bob,14,12,p.hair);r(8,6-bob,11,10,p.skin);r(5,4-bob,15,5,p.hair);r(7,2-bob,11,3,p.hair);r(5,7-bob,3,6,p.hair);r(18,7-bob,2,4,p.hair);
  if(frame===2){r(10,10-bob,2,1,'#53483f');r(16,10-bob,2,1,'#53483f');}else{r(10,9-bob,2,2,'#53483f');r(16,9-bob,2,2,'#53483f');}
  r(5,25,16,5,C.purple);r(7,29,4,2,C.dark);r(15,29,4,2,C.dark);
  r(13,13-bob,2,1,'#b77c62');r(7,11-bob,2,2,'#e3a28a');
  if(id==='maya'){r(17,3-bob,4,3,'#d8b96c');r(4,5-bob,3,8,p.hair);}
  if(id==='leo'){r(7,9-bob,7,5,'#536156');r(14,9-bob,7,5,'#536156');r(8,10-bob,4,2,p.skin);r(16,10-bob,3,2,p.skin);}
  if(id==='you'){r(9,18-bob,7,1,'#c8b3de');r(9,21-bob,7,1,'#c8b3de');}
  return canvas;
}

export function createRobotCanvas(heading='down',frame=0,handoff=false){
  const {canvas,ctx}=surface(36,36),r=painter(ctx),outline='#596253',body='#f7f0d8',shade='#c8d1ae';
  r(5,31,26,3,'#71856b55');
  r(2,19,6,12,outline);r(28,19,6,12,outline);r(3,20,2,9,'#82917c');r(30,20,2,9,'#82917c');
  if(frame%2){r(3,23,3,2,'#c2c9a8');r(30,26,3,2,'#c2c9a8');}else{r(3,27,3,2,'#c2c9a8');r(30,22,3,2,'#c2c9a8');}
  r(6,10,24,22,outline);r(8,10,20,20,body);r(8,27,20,3,shade);r(6,13,2,13,shade);r(28,13,2,14,shade);
  r(9,handoff?3:7,18,6,outline);r(11,handoff?3:7,14,4,body);r(14,handoff?1:5,8,3,shade);
  r(17,1,2,6,outline);r(18,0,6,3,'#91a56a');r(21,0,4,2,'#b4c68b');
  if(heading==='up'){
    r(10,16,16,8,'#dce0c2');r(13,19,10,2,'#9aaf84');r(16,22,4,2,'#9aaf84');
  }else{
    const left=heading==='left'?8:heading==='right'?14:10;
    r(left,15,12,9,'#4d6458');r(left+2,16,8,1,'#728a71');
    if(frame===3){r(left+2,20,2,1,'#c7e4ad');r(left+8,20,2,1,'#c7e4ad');}
    else{r(left+2,19,2,3,'#c7e4ad');r(left+8,19,2,3,'#c7e4ad');}
    r(left+5,22,2,1,'#a5c58a');
  }
  r(14,27,8,2,'#9ab079');r(13,11,4,1,'#fff9e8');
  return canvas;
}

export function portraitDataUrl(id){return createPersonCanvas(id).toDataURL('image/png');}
