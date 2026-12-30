const $=id=>document.getElementById(id);
const R=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',logarithmicDepthBuffer:true});document.body.prepend(R.domElement);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(55,1,.25,3000);
const hemi=new THREE.HemisphereLight(0xcfe6ff,0x8a7452,.8),sun=new THREE.DirectionalLight(0xfff1d6,1);
scene.add(hemi,sun,sun.target);
const sc=sun.shadow.camera;sc.left=sc.bottom=-12;sc.right=sc.top=12;
const world=buildWorld(scene);const pm=new THREE.PMREMGenerator(R);
const C=buildCar(()=>{$('go').disabled=false;$('go').textContent='Start driving';apply()},t=>$('go').textContent=t);scene.add(C.car);
const fx=buildFx(scene,C.car),skids=optional('skid marks',()=>buildSkids(scene),{add(){},stop(){}});
const camV=new THREE.Vector3(),camW=new THREE.Vector3(),wp=[0,1,2,3].map(()=>new THREE.Vector3());
const house=optional('house',()=>buildHouse(scene),()=>{}),extras=optional('particles',()=>buildExtras(scene,C.car,skids),{wheel(){},update(){},dirt:false});
let fancy=false;
const bloom=buildBloom(R,scene,cam);scene.fog=new THREE.FogExp2(0,.0015);
const PRE={Day:[0x4f7db8,0xd6c3a2,.65,1.3,0xf2f0ea],Evening:[0x33466e,0xe8955a,.55,.85,0xffa860],Night:[0x03050c,0x151e33,.3,.18,0x8fa8d8]};
let hq=false,errors=0,canFuel=false,pumpT=0,scrape=0,mix=1,esc=true,sigL=false,sigR=false,lastGear=1;
const rg=new THREE.BufferGeometry(),rp=new Float32Array(3000);for(let i=0;i<3000;i+=3){rp[i]=Math.random()*40-20;rp[i+1]=Math.random()*15;rp[i+2]=Math.random()*40-20}
rg.setAttribute('position',new THREE.BufferAttribute(rp,3));const rain=new THREE.Points(rg,new THREE.PointsMaterial({color:0xaaccee,size:.08}));scene.add(rain);
let S=newState(),run=false,view=0,lamp=0,yaw=0,pit=.25,dist=8,zoom=1,odo=0,spinA=0,hazard=false,flashT=0,flashOn=false;const last4=[null,null,null,null];
const keys={Accelerate:'KeyW',Reverse:'KeyS',Left:'KeyA',Right:'KeyD',Handbrake:'Space',Camera:'KeyC',Reset:'KeyR',Headlights:'KeyL',Map:'KeyM',Hazard:'KeyH',SignalLeft:'KeyQ',SignalRight:'KeyE',ESC:'KeyX',Time:'KeyT',Horn:'KeyF'};
try{Object.assign(keys,JSON.parse(localStorage.getItem('keys')))}catch(e){}
const alt={Accelerate:'ArrowUp',Reverse:'ArrowDown',Left:'ArrowLeft',Right:'ArrowRight'},down={};let rebind=null;
function drawKeys(){$('keys').innerHTML='';for(const k in keys){const b=document.createElement('button');b.textContent=keys[k];b.onclick=()=>{rebind=k;b.textContent='press a key'};$('keys').append(k,b)}}drawKeys();
let au;
function audio(){
  if(au)return au.c.resume();
  const c=new AudioContext(),master=c.createGain();master.connect(c.destination);const gain=(src,f)=>{const g=c.createGain(),l=c.createBiquadFilter();l.frequency.value=f;g.gain.value=0;src.connect(l).connect(g).connect(master);src.start();return{g:g.gain,f:l.frequency,s:src,l}};
  const b=c.createBuffer(1,c.sampleRate*2,c.sampleRate);b.getChannelData(0).forEach((_,i,d)=>d[i]=Math.random()*2-1);
  const noise=()=>{const n=c.createBufferSource();n.buffer=b;n.loop=true;return n};
  const die=c.createBufferSource();die.buffer=dieselBuffer(c);die.loop=true;
  const whine=c.createOscillator();
  au={c,scrape:gain(noise(),1800),turbo:gain(whine,6000),eng:gain(die,700),wind:gain(noise(),600),skid:gain(noise(),2500),amb:gain(noise(),150)};au.skid.l.type='bandpass';au.skid.l.Q.value=9;
  const eq=c.createBiquadFilter(),lp=c.createBiquadFilter(),lim=c.createDynamicsCompressor(),hg=c.createGain(),vol=c.createGain();
  eq.type='peaking';eq.frequency.value=1900;eq.Q.value=.9;eq.gain.value=10;lim.threshold.value=-10;lim.ratio.value=16;hg.gain.value=0;
  hg.connect(eq).connect(lp).connect(lim).connect(vol).connect(master);
  for(const[f,type,a]of[[405,'sawtooth',.2],[405.8,'square',.07],[507,'sawtooth',.18],[508.2,'square',.06]]){const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f;g.gain.value=a;o.connect(g).connect(hg);o.start()}
  Object.assign(au,{master,horn:hg.gain,hornLp:lp.frequency,hornVol:vol.gain});volumes();
}
function volumes(){Sound.volume($('vm').value/100)}
function horn(on){Sound.horn(on)}
let toastT;function toast(t){$('info').textContent=t;$('info').style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>$('info').style.opacity=0,2200)}
function menu(open){Sound.pause(open);if(open)horn(false);else yaw=0;run=!open;$('menu').style.display=open?'flex':'none';$('go').textContent='Resume';for(const k in down)down[k]=0;if(au)open?setTimeout(()=>{if(!run)au.c.suspend()},120):au.c.resume()}
$('go').onpointerdown=()=>optional('sound',()=>Sound.unlock());
$('go').onclick=()=>{optional('sound',()=>{Sound.unlock();volumes()});apply();menu(false);document.activeElement.blur()};
function apply(){
  const q=$('gfx').selectedIndex,t=$('time').value,w=$('wx').value;
  const px=Math.min(devicePixelRatio||1,[.85,1,1.25][q]);fancy=q>1;R.toneMapping=fancy?THREE.NoToneMapping:THREE.ACESFilmicToneMapping;R.outputEncoding=fancy?THREE.LinearEncoding:THREE.sRGBEncoding;R.toneMappingExposure=.9;R.setPixelRatio(px);R.setSize(innerWidth,innerHeight);bloom.setPixelRatio(px*.5);bloom.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();scene.traverse(o=>{if(o.material)o.material.needsUpdate=true});
  limitGlow();rain.visible=w=='Rain';world.road.material.roughness=w=='Rain'?.35:1;if(t=='Night'&&!lamp)lamp=1;mix=0;
}
function ambience(dt){
  if(mix>=1)return;mix=Math.min(1,mix+dt/1.5);const t=$('time').value,p=PRE[t],n=t=='Night',k=mix<1?Math.min(1,dt*3):1,dull=$('wx').value!='Clear';
  const ease=(o,key,v)=>o[key]+=(v-o[key])*k;
  fx.u.top.value.lerp(new THREE.Color(p[0]),k);fx.u.hor.value.lerp(new THREE.Color(p[1]),k);scene.fog.color.copy(fx.u.hor.value);
  fx.u.haze.value=n?0:t=='Day'?.55:1;ease(hemi,'intensity',p[2]);ease(sun,'intensity',p[3]*(dull?.6:1));sun.color.lerp(new THREE.Color(p[4]),k);hemi.color.set(n?0x8fa3cc:0xdfe6ee);hemi.groundColor.set(0x4a443c);
  fx.stars.visible=n;house(n);fx.u.cloud.value=n?0:.6;world.signs.forEach(m=>m.emissiveIntensity=n?.75:.2);world.down.emissiveIntensity=n?1:0;fx.u.cloud.value=n?0:t=='Day'?.55:.3;world.sand.color.set(n?0x6d7078:t=='Evening'?0xc49a80:0xffffff);if(C.domeLights)C.domeLights.forEach(a=>a.emissiveIntensity=n?.12:0);world.pools.visible=n;world.street.forEach(l=>l.intensity=n?1.2:0);world.lamps.emissiveIntensity=n?2.5:0;
  if(mix>=1){fx.u.boost.value=n?2:1;const e=pm.fromScene(fx.env,0,1,2000);fx.u.boost.value=1;if(world.env)world.env.dispose();world.env=e;scene.environment=e.texture}
}
for(const id of['gfx','time','wx'])$(id).onchange=apply;onresize=apply;apply();
$('vm').oninput=$('vh').oninput=volumes;$('esc').onchange=()=>esc=$('esc').checked;
onkeydown=e=>{
  if(e.code=='Tab'){e.preventDefault();return $('help').classList.toggle('show')}
  if(rebind){keys[rebind]=e.code;rebind=null;try{localStorage.setItem('keys',JSON.stringify(keys))}catch(x){}return drawKeys()}
  if(e.code=='Escape')return menu(run);
  if(!run)return;e.preventDefault();Sound.unlock();
  if(e.code=='KeyN')toast(Sound.mute()?'Sound muted':'Sound on');down[e.code]=1;if(e.repeat)return;
  if(e.code==keys.Horn)horn(true);
  if(e.code==keys.Camera){view=(view+1)%3;yaw=0;pit=view?0:.25}
  if(e.code==keys.Reset)S=newState();
  if(e.code==keys.Headlights)lamp=(lamp+1)%3;
  if(e.code==keys.Hazard){hazard=!hazard;flashT=0}
  if(e.code==keys.SignalLeft){sigL=!sigL;sigR=false;flashT=0}
  if(e.code==keys.SignalRight&&!canFuel){sigR=!sigR;sigL=false;flashT=0}
  if(e.code==keys.ESC){esc=!esc;$('esc').checked=esc}
  if(e.code==keys.Time){const s=$('time');s.selectedIndex=(s.selectedIndex+1)%3;apply()}
  setTimeout(()=>{const n={[keys.Headlights]:'Headlights '+['off','low','high'][lamp],[keys.Camera]:['Chase','Hood','Cockpit'][view]+' camera',[keys.Time]:$('time').value,[keys.ESC]:'ESC '+(esc?'on':'off'),[keys.Hazard]:'Hazards '+(hazard?'on':'off')}[e.code];if(n)toast(n)});
  if(e.code==keys.Map)$('map').classList.toggle('big');
};
onkeyup=e=>{down[e.code]=0;if(e.code==keys.Horn)horn(false)};onblur=()=>{horn(false);for(const k in down)down[k]=0};
onmousemove=e=>{if(run&&e.buttons){yaw-=e.movementX*.005;pit=Math.max(view?-.5:.08,Math.min(view?.5:1.2,pit+e.movementY*.004))}};
onwheel=e=>{if($('map').matches(':hover'))zoom=Math.max(.3,Math.min(4,zoom*(e.deltaY>0?.85:1.18)));else dist=Math.max(5,Math.min(20,dist+e.deltaY*.01))};
const held=k=>!!(down[keys[k]]||down[alt[k]]);
function drawMap(){
  const c=$('map'),big=c.classList.contains('big'),size=big?Math.min(innerWidth,innerHeight)*.85|0:220;
  if(c.width!=size)c.width=c.height=size;
  const g=c.getContext('2d'),k=zoom*(big?.25:.45);g.fillStyle='#14202acc';g.fillRect(0,0,size,size);
  g.save();g.translate(size/2,size/2);g.rotate(S.h);g.scale(-k,-k);g.translate(-S.x,-S.z);
  g.strokeStyle='#dbe7ee';g.lineWidth=18;g.beginPath();ROAD.forEach((p,i)=>g[i?'lineTo':'moveTo'](p.x,p.z));g.closePath();g.stroke();
  PADS.forEach(([x0,x1,z0,z1],i)=>{g.fillStyle=['#3ce89a','#f0a84a','#6fb7ff'][i];g.fillRect(x0,z0,x1-x0,z1-z0)});
  g.save();g.translate(-32,410);g.scale(-1,-1);g.rotate(0);g.fillStyle='#fff';g.font='bold 30px sans-serif';g.textAlign='center';g.fillText('\u2302 Home',0,-30);g.restore();
  g.restore();g.fillStyle='#fff';g.beginPath();g.moveTo(size/2,size/2-11);g.lineTo(size/2+7,size/2+9);g.lineTo(size/2-7,size/2+9);g.fill();
  g.font='13px sans-serif';g.textAlign='center';const zone=inPad(S.x,S.z)?(S.x>0?'Fuel station':S.z<500?'Home':'Skid pad'):'Highway loop';
  $('zone').textContent=zone+' \u00b7 '+((S.s||0)/1000).toFixed(2)+' / '+(LAP/1000).toFixed(1)+' km';
}
function dial(g,w,h,kmh,gear){
  g.clearRect(0,0,w,h);const k=w/600;g.save();g.scale(k,k);
  const cx=300,cy=250,r=230,ang=v=>Math.PI*(.72+v/5000*1.28);
  g.fillStyle='#10141acc';g.beginPath();g.arc(cx,cy,r+12,0,7);g.fill();
  const arc=(a,b,c,wd,rr)=>{g.strokeStyle=c;g.lineWidth=wd;g.beginPath();g.arc(cx,cy,rr,ang(a),ang(b));g.stroke()};
  arc(0,5000,'#dfe4e8',4,r);arc(4000,5000,'#d5304a',14,r-8);
  g.fillStyle='#fff';g.font='28px sans-serif';g.textAlign='center';g.textBaseline='middle';
  for(let i=0;i<=20;i++){const a=ang(i*250),L=i%4?10:24;g.strokeStyle='#fff';g.lineWidth=i%4?2:4;g.beginPath();g.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);g.lineTo(cx+Math.cos(a)*(r-L),cy+Math.sin(a)*(r-L));g.stroke();
    if(!(i%4))g.fillText(i/4,cx+Math.cos(a)*(r-50),cy+Math.sin(a)*(r-50))}
  const a=ang(S.rpm);g.lineWidth=8;g.beginPath();g.moveTo(cx+Math.cos(a)*60,cy+Math.sin(a)*60);g.lineTo(cx+Math.cos(a)*(r-8),cy+Math.sin(a)*(r-8));g.stroke();
  g.lineWidth=7;g.strokeStyle='#3ce89a';g.beginPath();g.arc(cx,cy,46,0,7);g.stroke();g.fillStyle='#3ce89a';g.font='bold 54px sans-serif';g.fillText(gear,cx,cy+3);
  g.fillStyle='#aab';g.font='22px sans-serif';g.fillText('ABS',150,250);g.fillText('TCR',150,278);g.fillText('km/h',490,300);
  g.fillStyle='#fff';g.font='italic bold 130px sans-serif';g.textAlign='right';g.fillText(kmh,485,395);
  g.font='26px sans-serif';g.textAlign='center';g.fillText((odo/1000).toFixed(2)+' km',cx,455);
  const on=flashOn;g.font='bold 44px sans-serif';g.fillStyle=on&&(hazard||sigL)?'#ff9d00':'#444';g.fillText('\u25c0',150,170);g.fillStyle=on&&(hazard||sigR)?'#ff9d00':'#444';g.fillText('\u25b6',450,170);
  g.font='22px sans-serif';g.fillStyle='#8cf';g.fillText(['','LOW BEAM','HIGH BEAM'][lamp],cx,160);g.fillStyle=Math.max(...S.skid)>.05?'#ffcc33':'#aab';g.fillText(Math.max(...S.skid)>.05?'DRIFT':esc?'ESC ON':'ESC OFF',cx,190);g.restore();
}
function limitGlow(){scene.traverse(o=>{const a=o.material;if(!a||!a.isMeshStandardMaterial||a.userData.lamp||a.userData.limited)return;
  a.userData.limited=true;const prev=a.onBeforeCompile,key=(a.userData.key||'')+'lim';
  a.onBeforeCompile=(s,r)=>{prev.call(a,s,r);s.fragmentShader=s.fragmentShader.replace('#include <tonemapping_fragment>','gl_FragColor.rgb=min(gl_FragColor.rgb,vec3(1.2));\n#include <tonemapping_fragment>')};
  a.customProgramCacheKey=()=>key;a.needsUpdate=true})}
let last=performance.now(),acc=0,frame=0;
function frameStep(now){
  const dt=Math.max(0,Math.min(.25,(now-last)/1000));last=now;
  if(run){
    const input={up:held('Accelerate'),down:held('Reverse'),left:held('Left'),right:held('Right'),hand:held('Handbrake'),esc};
    for(acc+=dt;acc>1/120;acc-=1/120){step(S,input,1/120,$('wx').value=='Rain');odo+=Math.hypot(S.v,S.u)/120}
    spinA=Math.max(-.45,Math.min(.45,S.v*dt/C.radius));
    C.wheels.forEach((w,i)=>{w.spin.rotation.x+=spinA;w.steer.rotation.y=i<2?S.steer:0;w.steer.position.y=w.y;
      if(S.burn&&i>1)w.spin.rotation.x+=.4;
      const k=S.skid[i],p=w.steer.getWorldPosition(wp[i]);
      extras.wheel(i,p,S,k);
    });
    const load=input.up||input.down;
    Sound.update({rpm:S.rpm,load,shift:S.shift,slip:Math.max(...S.skid),speed:Math.abs(S.v),dirt:extras.dirt,cockpit:view==2});
    extras.update(dt,S,load,$('time').value=='Night',cam,innerHeight*R.getPixelRatio());
    const braking=input.hand||(input.down&&S.v>.5)||(input.up&&S.v<-.5);
    if(au){const k=Math.abs(S.v);au.eng.s.playbackRate.value=.8+(S.rpm-800)/2600;au.eng.f.value=380+S.rpm*.18;au.eng.g.value=(input.up||input.down?.55:.3)*(S.shift>.25?.6:1);au.wind.g.value=Math.min(.2,k/300);const sk=Math.max(...S.skid);au.skid.g.value=sk*.5;au.skid.f.value=750+sk*500+Math.random()*80;au.turbo.s.frequency.value=1500+S.rpm*.55;au.turbo.g.value=input.up?.012*Math.min(1,S.rpm/2500):0;au.wind.g.value=Math.min(.25,Math.max(0,k*3.6-100)/450);
      if(S.gear!=lastGear){lastGear=S.gear;const o=au.c.createOscillator(),g=au.c.createGain(),t=au.c.currentTime;o.frequency.value=70;g.gain.setValueAtTime(.25,t);g.gain.exponentialRampToValueAtTime(.001,t+.12);o.connect(g).connect(au.c.destination);o.start();o.stop(t+.13)}
      au.amb.g.value=$('wx').value=='Rain'?.25:.04}
  }
  flashT+=dt;const ph=flashT*1.35%1,haz=hazard||sigL||sigR?Math.max(0,Math.min(1,ph*25,(.5-ph)*25)):0;
  if((hazard||sigL||sigR)&&(haz>.5)!=flashOn){flashOn=haz>.5;if(run)Sound.beep(flashOn?1900:1300);if(au&&run){const o=au.c.createOscillator(),g=au.c.createGain(),t=au.c.currentTime;o.type='square';o.frequency.value=flashOn?1900:1300;g.gain.setValueAtTime(.06,t);g.gain.exponentialRampToValueAtTime(.001,t+.025);o.connect(g).connect(au.c.destination);o.start();o.stop(t+.03)}}
  if(C.glass)C.glass.opacity=view==2?.1:.22;
  if(S.hit>.5||S.touch&&Math.abs(S.v)>3)scrape=Math.min(1,.25+S.hit*.1);scrape*=Math.exp(-dt*7);if(au){au.scrape.g.value=scrape*.5;}
  canFuel=run&&Math.abs(S.v)<1&&S.z>403&&S.z<417&&[35,45].some(x=>Math.abs(S.x-x)<5.5);
  const pumping=canFuel&&down.KeyE&&S.fuel<100;if(pumping){S.fuel=Math.min(100,S.fuel+dt*12);pumpT+=dt;if(au&&pumpT>.12){pumpT=0;const o=au.c.createOscillator(),g=au.c.createGain(),t=au.c.currentTime;o.frequency.value=110;g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+.1);o.connect(g).connect(au.master);o.start();o.stop(t+.11)}}
  $('prompt').style.display=canFuel?'block':'none';if(canFuel)$('prompt').textContent=(S.fuel<100?'Hold E to Refuel · ':'Tank full · ')+Math.floor(S.fuel)+'%';
  ambience(dt);if(frame%20==0){let a=1e12,b=1e12,p,q;for(const l of world.lampPos){const d=(l[0]-S.x)**2+(l[2]-S.z)**2;if(d<a){b=a;q=p;a=d;p=l}else if(d<b){b=d;q=l}}if(p)world.street[0].position.set(...p);if(q)world.street[1].position.set(...q)}
  C.car.position.set(S.x,(S.gy||0)+.02,S.z);C.car.rotation.set(S.gp||0,S.h,S.gr||0,'YXZ');C.body.position.y=.6+S.y;C.body.rotation.set(S.pitch,0,S.roll);if(C.rim)C.rim.quaternion.setFromAxisAngle(C.axis,-S.steer*7);
  const low=view==0&&$('gfx').selectedIndex==0;C.interior.forEach(o=>o.visible=!low);
  const braking=held('Handbrake')||held('Reverse')&&S.v>.5||held('Accelerate')&&S.v<-.5;
  fx.lights(C,{mode:lamp,brake:braking,rev:S.gear<0,left:hazard||sigL?haz:0,right:hazard||sigR?haz:0,night:$('time').value=='Night'});fx.dome.position.set(S.x,S.gy||0,S.z);
  sun.position.set(S.x+20,(S.gy||0)+($('time').value=='Evening'?10:40),S.z+10);sun.target.position.set(S.x,S.gy||0,S.z);
  rain.position.set(S.x,S.gy||0,S.z);if(rain.visible){for(let i=1;i<3000;i+=3)rp[i]=(rp[i]-dt*18+15)%15;rg.attributes.position.needsUpdate=true}
  C.car.updateMatrixWorld();
  if(view){
    const o=view==1?[0,.98,.75]:[-.375,.93,-.28];
    cam.position.copy(C.body.localToWorld(camV.set(...o)));
    cam.lookAt(C.body.localToWorld(camW.set(o[0]+Math.sin(yaw)*5,o[1]-(view==1?.6:.5)-pit*5,o[2]+Math.cos(yaw)*5)));
  }else{
    const a=S.h+yaw-S.r*.12,d=dist*Math.cos(pit);
    cam.position.lerp(camV.set(S.x-Math.sin(a)*d,Math.max(sampleWorldSurface(S.x-Math.sin(a)*d,S.z-Math.cos(a)*d).height+.8,(S.gy||0)+1+dist*Math.sin(pit)),S.z-Math.cos(a)*d),1-Math.exp(-dt*(8+Math.abs(S.v))));
    cam.lookAt(S.x,(S.gy||0)+1.2,S.z);
  }
  const fov=55+Math.min(11,Math.abs(S.v)*.19);if(Math.abs(cam.fov-fov)>.1){cam.fov=fov;cam.updateProjectionMatrix()}
  const kmh=Math.round(Math.hypot(S.v,S.u)*3.6),gear=S.gear<0?'R':kmh==0&&held('Handbrake')?'P':'D'+S.gear,time=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
  if(au)au.hornLp.value=view==2?2200:9000;if(!run)yaw+=dt*.12;if(frame%30==0)$('fps').textContent=Math.round(1/Math.max(dt,.001))+' FPS';
  $('dial').style.display=view==2?'none':'block';
  if(frame++%3==0){
    const sh=S.gear<0?'R':kmh==0&&held('Handbrake')?'P':S.gear;
    if(view==2){const g=C.cv.getContext('2d');g.fillStyle='#05090d';g.fillRect(0,0,600,200);dial(g,230,200,kmh,sh);
      g.fillStyle='#fff';g.textAlign='right';g.font='italic bold 90px sans-serif';g.fillText(kmh,560,110);g.font='28px sans-serif';g.fillText('km/h  '+time,560,155);C.tex.needsUpdate=true}
    else dial($('dial').getContext('2d'),600,520,kmh,sh);
    drawMap();
  }

  if(fancy)bloom.render();else R.render(scene,cam);
}
// one bad frame must never stop the loop
R.setAnimationLoop(now=>{try{frameStep(now);if(!Number.isFinite(S.x+S.z+S.v+S.h))S=newState()}catch(e){if(errors++<3){console.error(e);showError(e.message+' | '+(e.stack||'').split('\n')[1])}}});
