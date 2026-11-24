import {PEOPLE,WORLD} from '../simulation/scenarios.js';
import {HALLS,ROOMS} from '../simulation/floor.js';

// Original, code-drawn pixel art. All coordinates are logical pixels; no external art packs.
const C={ink:'#5b5948',dark:'#4b5243',grass:'#a6b88b',grassLight:'#b8c79b',grassDark:'#96aa7c',stone:'#e1ddc5',stoneShade:'#d3d1b8',wall:'#e9d9b6',wallLight:'#f6e8ca',wallShade:'#b8a889',wallEdge:'#8c836c',wood:'#c39466',woodLight:'#dcaf7d',woodDark:'#976b4e',floor:'#e6c496',floorLight:'#efcfa4',floorShade:'#dcb98d',cream:'#f4ead4',leaf:'#789458',leafLight:'#a2b878',leafDark:'#5b7749',terracotta:'#bc8264',mint:'#b5c5a4',screen:'#4c625c',screenLight:'#a8c5bd',blue:'#9ebec3',purple:'#a595b7',paper:'#faf0d7',shadow:'#afac91'};
function surface(w,h){const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;return {canvas,ctx};}
function painter(ctx){return (x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};}
export function createOfficeCanvas(){
  const {canvas,ctx}=surface(WORLD.width,WORLD.height),r=painter(ctx);

  function floor(x,y,w,h,color,grout){
    r(x,y,w,h,color);
    for(let j=4;j<h;j+=16)r(x,y+j,w,1,grout);
    for(let j=4;j<w;j+=24)r(x+j,y,1,h,grout);
  }
  for(const [x,y,w,h] of HALLS)r(x-3,y-3,w+6,h+9,C.wallEdge);
  for(const [x,y,w,h] of HALLS)floor(x,y,w,h,C.stone,C.stoneShade);

  const colors={office:'#e8c69e',lab:'#c4cfb4',meeting:'#e3c9a4',lecture:'#d9b79c',study:'#e7d6bd',cafe:'#ddb48b',core:'#b4bbb1'};
  for(const [,x,y,w,h,kind] of ROOMS){
    r(x,y,w,h,C.wallEdge);
    const fill=colors[kind];
    floor(x+3,y+6,w-6,h-9,fill,kind==='core'?'#aab2a7':'#0000000c');
    r(x+2,y+2,w-4,4,C.wallLight);
    if(kind==='core')for(let i=12;i<h-5;i+=8)r(x+10,y+i,w-20,2,C.wallShade);
  }

  function table(x,y,w=26,h=12,accent=C.purple){
    r(x-1,y+3,w+2,h,C.shadow);r(x,y,w,h,C.woodDark);
    r(x+2,y+1,w-4,h-4,C.woodLight);r(x+3,y+2,7,3,C.paper);
    r(x+w-10,y+2,6,3,C.screen);
    r(x+w/2-4,y+h,8,7,accent);
  }
  // A ten-seat shared workroom, six café tables, and ten other tables/counters.
  for(const y of [766,804])for(const x of [746,818,890,962,1034])table(x,y,39,15,C.mint);
  for(const y of [366,419,472])for(const x of [812,923])table(x,y,43,19,C.terracotta);
  for(const [x,y,w] of [[789,312,135],[790,208,54],[880,208,54],[628,563,56],
    [84,392,62],[146,194,58],[1201,654,58],[1310,379,67],[1382,485,66],[396,755,88]])table(x,y,w);
  for(const [x,y,w,h] of [[803,259,28,5],[893,259,28,5],[770,398,5,25],[705,562,5,24],
    [111,436,26,5],[177,177,26,5],[1217,691,26,5],[1332,436,26,5],[1403,464,26,5],
    [457,691,26,5],[1011,691,26,5],[427,744,26,5],[572,744,26,5]]){
    r(x,y,w,h,C.stone);r(x,y,w,h>5?2:h,C.woodLight);
  }
  for(const [x,y] of [[783,307],[976,503],[78,342],[1438,553],[695,640],[758,303],[90,709],[1431,708]]){
    r(x,y+7,10,8,C.terracotta);r(x-2,y,14,8,C.leafDark);r(x,y-4,9,9,C.leafLight);
  }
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
