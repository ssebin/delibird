import {WORLD,LOCATIONS,PEOPLE} from '../simulation/scenarios.js';
import {createOfficeCanvas,createPersonCanvas,createRobotCanvas} from './art.js';
// Fixed seat coordinates, independent of requests and study condition.
const POSITIONS={erin:{x:240,y:640},maya:{x:269,y:306},nina:{x:125,y:306},sam:{x:413,y:306},leo:{x:738,y:245},ivy:{x:1074,y:245},alex:{x:112,y:512},you:{x:1141,y:678},noah:{x:901,y:678}};
const BACKGROUND_PEOPLE=[['leo',125,194],['alex',269,194],['you',413,194],['maya',661,542],['leo',781,542],['nina',901,542],['sam',1021,542],['ivy',1141,542],['alex',661,678],['nina',781,678],['sam',1021,678],['maya',675,245],['nina',1003,245]];

/** Rendering adapter: PixiJS/WebGL when available, identical Canvas 2D art otherwise. */
export class PixelOfficeMap {
  constructor(host,{onSelect=()=>{},onPan=()=>{}}={}){
    this.host=host;this.onSelect=onSelect;this.onPan=onPan;this.zoom=1;this.selected='you';
    this.cameraFocus={x:WORLD.width/2,y:WORLD.height/2};this.ready=false;
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  async init(){
    this.officeArt=createOfficeCanvas();this.peopleArt={};this.robotArt={};
    for(const id of Object.keys(PEOPLE))this.peopleArt[id]=[0,1,2].map(f=>createPersonCanvas(id,f));
    for(const direction of ['down','up','left','right'])this.robotArt[direction]=[0,1,2,3].map(f=>createRobotCanvas(direction,f));
    this.handoffArt=[0,1].map(f=>createRobotCanvas('down',f,true));
    try{await this.initPixi();}
    catch(error){
      try{this.app?.destroy(true);}catch{}
      this.app=null;this.canvas=document.createElement('canvas');this.context=this.canvas.getContext('2d');
      if(!this.context)throw new Error('Neither WebGL nor Canvas 2D is available');
      this.rendererName='Canvas 2D compatibility';console.info('Delibird uses the Canvas 2D compatibility renderer:',error.message);
    }
    this.canvas.setAttribute('aria-label','Pixel-art office with 26 tables across eight spaces. Delibird follows the corridor route. When zoomed, drag or use arrow keys to pan.');
    this.canvas.setAttribute('role','img');this.canvas.setAttribute('tabindex','0');
    this.host.prepend(this.canvas);this.createLabels();this.installControls();
    this.ready=true;this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(this.host);this.resize();return this;
  }
  async initPixi(){
    const P=window.PIXI;if(!P)throw new Error('The local PixiJS bundle did not load');
    this.P=P;this.app=new P.Application();
    await this.app.init({width:WORLD.width,height:WORLD.height,antialias:false,backgroundAlpha:0,resolution:1,roundPixels:true,preference:'webgl',autoStart:false});
    this.canvas=this.app.canvas;this.rendererName='PixiJS WebGL';this.world=new P.Container();this.app.stage.addChild(this.world);
    const texture=canvas=>{const t=P.Texture.from(canvas);t.source.scaleMode='nearest';return t;};
    this.world.addChild(new P.Sprite(texture(this.officeArt)));
    this.routeGraphics=new P.Graphics();this.world.addChild(this.routeGraphics);this.selectionGraphics=new P.Graphics();this.world.addChild(this.selectionGraphics);
    for(const [id,x,y] of BACKGROUND_PEOPLE){const npc=new P.Sprite(texture(this.peopleArt[id][0]));npc.anchor.set(.5,1);npc.position.set(x,y);this.world.addChild(npc);}
    this.characters={};this.characterTextures={};this.robotTextures={};
    for(const id of Object.keys(PEOPLE)){
      this.characterTextures[id]=this.peopleArt[id].map(texture);const sprite=new P.Sprite(this.characterTextures[id][0]);sprite.anchor.set(.5,1);sprite.position.set(POSITIONS[id].x,POSITIONS[id].y);this.world.addChild(sprite);this.characters[id]=sprite;
    }
    for(const direction of Object.keys(this.robotArt))this.robotTextures[direction]=this.robotArt[direction].map(texture);
    this.handoffTextures=this.handoffArt.map(texture);this.robot=new P.Sprite(this.robotTextures.down[0]);this.robot.anchor.set(.5,.82);this.world.addChild(this.robot);
  }
  createLabels(){
    this.labels=document.createElement('div');this.labels.className='world-labels';this.labels.setAttribute('aria-hidden','true');this.host.append(this.labels);
    this.roomLabels=[['Print & storage',1416,90],['Pantry & stationery',1416,454],['Research lab',280,89],['Meeting A',736,89],['Meeting B',1056,89],['Reception',176,454],['Break room',416,454],['Open office · 10 desks',904,454]].map(([name,x,y])=>{
      const el=document.createElement('span');el.className='room-label';el.textContent=name;this.labels.append(el);return {el,x,y};
    });
    this.nameLabels={};
    for(const [id,pos] of Object.entries(POSITIONS)){
      const el=document.createElement('span');el.className=`person-label ${id==='you'?'is-you':''}`;el.innerHTML=`${PEOPLE[id].shortName}<b></b>`;this.labels.append(el);this.nameLabels[id]={el,x:pos.x,y:pos.y+8};
    }
    this.robotLabel=document.createElement('span');this.robotLabel.className='robot-label';this.robotLabel.textContent='Delibird';this.labels.append(this.robotLabel);
  }
  resize(){
    if(!this.ready)return;
    const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;
    if(this.app)this.app.renderer.resize(w,h);else{this.canvas.width=w;this.canvas.height=h;}
    // Keep the office visible around floating panels; this changes only the camera.
    const style=getComputedStyle(this.host);
    const inset=name=>{const value=style.getPropertyValue(name).trim();
      if(!value)return 0;
      // Resolve viewport units and calc() through the browser's layout engine.
      const probe=document.createElement('div');probe.style.cssText=`position:absolute;width:${value};height:0;visibility:hidden;pointer-events:none`;
      this.host.append(probe);const pixels=probe.getBoundingClientRect().width;probe.remove();return pixels;
    };
    const left=inset('--map-left'),right=inset('--map-right'),top=inset('--map-top'),bottom=inset('--map-bottom');
    const availableW=Math.max(100,w-left-right),availableH=Math.max(100,h-top-bottom);
    this.scale=Math.min(availableW/WORLD.width,availableH/WORLD.height)*this.zoom;
    const focus=this.zoom>1?this.cameraFocus:{x:WORLD.width/2,y:WORLD.height/2};
    const scaledW=WORLD.width*this.scale,scaledH=WORLD.height*this.scale;
    this.offsetX=Math.round(left+(scaledW>availableW?Math.max(availableW-scaledW,Math.min(0,availableW/2-focus.x*this.scale)):(availableW-scaledW)/2));
    this.offsetY=Math.round(top+(scaledH>availableH?Math.max(availableH-scaledH,Math.min(0,availableH/2-focus.y*this.scale)):(availableH-scaledH)/2));
    if(this.app){this.world.scale.set(this.scale);this.world.position.set(this.offsetX,this.offsetY);}
    this.placeLabels();this.paint();
  }
  placeLabels(){
    const place=({el,x,y})=>{el.style.left=`${Math.round(this.offsetX+x*this.scale)}px`;el.style.top=`${Math.round(this.offsetY+y*this.scale)}px`;};
    this.roomLabels.forEach(place);Object.values(this.nameLabels).forEach(place);
    if(this.snapshot)place({el:this.robotLabel,x:this.snapshot.robot.x,y:this.snapshot.robot.y-37});
  }
  installControls(){
    const canvas=this.canvas;
    canvas.addEventListener('pointerdown',e=>{if(this.zoom<=1||e.button!==0)return;this.dragMoved=false;this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,focus:{...this.cameraFocus}};canvas.setPointerCapture(e.pointerId);});
    canvas.addEventListener('pointermove',e=>{
      if(!this.drag||this.drag.id!==e.pointerId)return;
      const dx=e.clientX-this.drag.x,dy=e.clientY-this.drag.y;if(Math.hypot(dx,dy)>4)this.dragMoved=true;
      this.host.classList.toggle('is-dragging',this.dragMoved);
      this.cameraFocus={x:Math.max(0,Math.min(WORLD.width,this.drag.focus.x-dx/this.scale)),y:Math.max(0,Math.min(WORLD.height,this.drag.focus.y-dy/this.scale))};this.resize();
    });
    const end=e=>{if(!this.drag)return;if(this.dragMoved)this.onPan({...this.cameraFocus});this.drag=null;this.host.classList.remove('is-dragging');if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);};
    canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
    canvas.addEventListener('click',e=>{
      if(this.dragMoved){this.dragMoved=false;return;}
      const box=canvas.getBoundingClientRect(),x=(e.clientX-box.left-this.offsetX)/this.scale,y=(e.clientY-box.top-this.offsetY)/this.scale;
      for(const [id,p] of Object.entries(POSITIONS)){if(this.personVisible(id)&&Math.hypot(x-p.x,y-(p.y-13))<27){this.onSelect(id);return;}}
    });
    canvas.addEventListener('keydown',e=>{
      const directions={ArrowLeft:[-70,0],ArrowRight:[70,0],ArrowUp:[0,-70],ArrowDown:[0,70]};
      if(this.zoom>1&&directions[e.key]){e.preventDefault();const [x,y]=directions[e.key];this.cameraFocus.x=Math.max(0,Math.min(WORLD.width,this.cameraFocus.x+x));this.cameraFocus.y=Math.max(0,Math.min(WORLD.height,this.cameraFocus.y+y));this.resize();this.onPan({...this.cameraFocus});}
    });
  }
  setZoom(value){this.zoom=Math.max(1,Math.min(3,value));this.host.classList.toggle('is-zoomed',this.zoom>1);this.resize();return this.zoom;}
  focusLocation(id){if(LOCATIONS[id]){this.cameraFocus={...LOCATIONS[id].position};this.resize();}}
  select(id){this.selected=id;if(this.snapshot)this.update(this.snapshot,this.condition);}
  personVisible(){return true;}
  routeMarks(){
    const marks=[],points=this.snapshot?.remainingPath||[];
    for(let j=1;j<points.length;j++){
      const a=points[j-1],b=points[j],distance=Math.hypot(b.x-a.x,b.y-a.y);
      for(let d=3;d<distance;d+=12){const t=d/distance;marks.push([Math.round(a.x+(b.x-a.x)*t)-2,Math.round(a.y+(b.y-a.y)*t)-2,4,4,0x71835a,.64]);}
    }
    if(this.snapshot?.activeOrderId){const p=LOCATIONS[this.snapshot.activeOrderId].position;marks.push([p.x-9,p.y-4,18,8,0xa6bc80,.45]);}return marks;
  }
  selectionMarks(){
    if(!this.selected||!this.personVisible(this.selected))return [];
    const p=POSITIONS[this.selected],color=this.selected==='you'?0x9475b4:0x6d8557;const marks=[[p.x-17,p.y-2,34,4,color,.5]];
    for(const x of [-20,16])for(const y of [-36,-6])marks.push([p.x+x,p.y+y,4,6,color,.7]);return marks;
  }
  paint(){
    if(!this.snapshot)return;
    const s=this.snapshot,frame=this.reduced?0:Math.floor(s.time*1.4)%2,blink=!this.reduced&&Math.floor(s.time)%13===12?2:0;
    const robotY=Math.round(s.robot.y)-(s.robot.mode==='moving'&&!this.reduced?frame:0);
    if(this.app){
      this.routeGraphics.clear();for(const [x,y,w,h,color,alpha] of this.routeMarks())this.routeGraphics.rect(x,y,w,h).fill({color,alpha});
      this.selectionGraphics.clear();for(const [x,y,w,h,color,alpha] of this.selectionMarks())this.selectionGraphics.rect(x,y,w,h).fill({color,alpha});
      for(const id of Object.keys(PEOPLE)){this.characters[id].visible=this.personVisible(id);this.characters[id].texture=this.characterTextures[id][blink];}
      this.robot.position.set(Math.round(s.robot.x),robotY);this.robot.texture=s.robot.mode==='handoff'?this.handoffTextures[frame]:this.robotTextures[s.robot.heading][frame];this.app.render();
    }else{
      const ctx=this.context;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,this.canvas.width,this.canvas.height);ctx.imageSmoothingEnabled=false;ctx.save();ctx.translate(this.offsetX,this.offsetY);ctx.scale(this.scale,this.scale);ctx.drawImage(this.officeArt,0,0);
      for(const [x,y,w,h,color,alpha] of [...this.routeMarks(),...this.selectionMarks()]){ctx.globalAlpha=alpha;ctx.fillStyle='#'+color.toString(16).padStart(6,'0');ctx.fillRect(x,y,w,h);}ctx.globalAlpha=1;
      for(const [id,x,y] of BACKGROUND_PEOPLE)ctx.drawImage(this.peopleArt[id][0],x-12,y-32);
      for(const [id,p] of Object.entries(POSITIONS))if(this.personVisible(id))ctx.drawImage(this.peopleArt[id][blink],p.x-12,p.y-32);
      const art=s.robot.mode==='handoff'?this.handoffArt[frame]:this.robotArt[s.robot.heading][frame];ctx.drawImage(art,Math.round(s.robot.x)-18,robotY-30);ctx.restore();
    }
  }
  update(snapshot,condition='enhanced'){
    if(!this.ready)return;this.snapshot=snapshot;this.condition=condition;
    for(const [id,{el}] of Object.entries(this.nameLabels)){
      el.hidden=!this.personVisible(id);const rank=snapshot.queue.indexOf(id)+1;
      el.querySelector('b').textContent=condition==='enhanced'?(rank?String(rank):'✓'):'';el.classList.toggle('is-selected',id===this.selected);el.classList.toggle('is-delivered',snapshot.completed.includes(id));
    }
    this.robotLabel.hidden=snapshot.finished;this.robotLabel.textContent=snapshot.robot.mode==='handoff'?'handoff':'Delibird';this.placeLabels();this.paint();
  }
  destroy(){this.observer?.disconnect();if(this.app)this.app.destroy(true,{children:true,texture:true,textureSource:true});else this.canvas?.remove();this.labels?.remove();}
}
