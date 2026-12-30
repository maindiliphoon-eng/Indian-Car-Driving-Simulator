// DilipPetroleum station, highway board, dhaba, desert trees and roadside signs
function sign(w,h,bg,lines,border){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,w,h);
  if(border){g.strokeStyle='#fff';g.lineWidth=14;g.strokeRect(28,28,w-56,h-56)}g.fillStyle='#fff';g.textBaseline='middle';
  for(const[t,x,y,px,al,col]of lines){g.font='bold '+px+'px "Highway Gothic",Overpass,Arial,sans-serif';g.textAlign=al||'center';g.fillStyle=col||'#fff';g.fillText(t,x,y)}
  const t=new THREE.CanvasTexture(c);t.anisotropy=16;t.encoding=THREE.sRGBEncoding;return t}
function buildLandmarks({scene,add,std,B}){
  const signs=[],face=(t,w,h,x,y,z,ry)=>{const m=mat(0xffffff,0,.6,{map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.2});signs.push(m);const o=add(new THREE.PlaneGeometry(w,h),m,x,y,z);o.rotation.y=ry;return o};
  const cyl=(r,h,m,x,y,z)=>add(new THREE.CylinderGeometry(r,r,h,12),m,x,y,z);
  const white=std(0xd8d8d2),blue=std(0x0d3274),red=std(0xa51f16),amber=std(0xe39a1c),black=std(0x141414),steel=mat(0x8a9096,.8,.35),glass=mat(0x0c1a24,.6,.08),concrete=std(0x77736b);
  // forecourt: concrete slabs, joints, arrows, bays
  const fc=document.createElement('canvas');fc.width=1024;fc.height=1536;const g=fc.getContext('2d');g.fillStyle='#8b877e';g.fillRect(0,0,1024,1536);
  for(let i=0;i<30000;i++){g.fillStyle=Math.random()<.5?'#817d75':'#959188';g.fillRect(Math.random()*1024,Math.random()*1536,3,3)}
  g.strokeStyle='#55524c';g.lineWidth=3;for(let x=0;x<=1024;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,1536);g.stroke()}for(let y=0;y<=1536;y+=64){g.beginPath();g.moveTo(0,y);g.lineTo(1024,y);g.stroke()}
  g.fillStyle='#fff';g.font='bold 56px sans-serif';g.textAlign='center';g.fillText('IN \u2191',420,200);g.fillText('OUT \u2191',420,1400);for(let i=0;i<6;i++)g.fillRect(720,300+i*90,220,8);
  const ft=new THREE.CanvasTexture(fc);ft.anisotropy=16;ft.encoding=THREE.sRGBEncoding;
  const floor=add(new THREE.PlaneGeometry(66,100),std(0xffffff,{map:ft}),42,.004,410);floor.rotation.set(-Math.PI/2,0,Math.PI);
  // canopy with branded fascia
  add(B(22,.7,16),white,42,5.9,410);
  const brand=sign(2048,160,'#0d3274',[['DilipPetroleum',1024,82,120]]);
  face(brand,16,1.25,30.9,5.9,410,-Math.PI/2);face(brand,21,1.3,42,5.9,401.9,Math.PI);face(brand,21,1.3,42,5.9,418.1,0);
  add(B(22.1,.15,16.1),red,42,5.45,410);add(B(22.1,.12,16.1),amber,42,6.32,410);
  const down=mat(0x333333,0,.5,{emissive:0xffe6bd,emissiveIntensity:0});down.userData.lamp=true;
  for(const x of[35,40,45,49])for(const z of[405,410,415])add(B(.8,.06,.8),down,x,5.35,z);
  for(const x of[35,45]){
    add(B(1.6,.18,9),concrete,x,.09,410);for(let i=0;i<12;i++)add(B(1.68,.2,.36),i%2?black:amber,x,.09,405.9+i*.75);
    for(const z of[406.5,413.5])add(B(.4,5.4,.4),white,x,2.8,z);
    for(const z of[404.8,415.2])cyl(.12,.9,amber,x,.55,z);
    for(const z of[408.5,411.5]){add(B(.8,1.8,.6),white,x,1.05,z);add(B(.84,.35,.64),red,x,2,z);
      for(const s of[-1,1]){face(sign(256,128,'#04140a',[['128.40 L',128,64,54,'center','#6f9']]),.6,.3,x+s*.41,1.55,z,s*Math.PI/2);
        add(B(.04,.16,.14),std(0x1b8a3a),x+s*.42,1.15,z-.15);add(B(.04,.16,.14),red,x+s*.42,1.15,z+.15);cyl(.035,.9,black,x+s*.46,.8,z+.25)}}
  }
  [32.5,37.5,42.5,47.5].forEach((x,i)=>{const t=sign(128,128,'#a51f16',[[String(i+1),64,68,90]]);face(t,.8,.8,x,4.6,402,Math.PI);face(t,.8,.8,x,4.6,418,0)});
  add(B(.6,1.3,.5),blue,54,.65,430);face(sign(256,128,'#fff',[['AIR  N\u2082',128,64,50,'center','#0d3274']]),.55,.3,53.68,1,430,-Math.PI/2);
  // office and totem
  add(B(10,4,18),std(0xc9bfa6),66,2,410);for(const z of[404,408,416])add(B(.08,2.2,3.2),glass,60.96,1.4,z);add(B(.1,2.5,1.4),steel,60.95,1.25,412);add(B(.5,.7,1.1),white,60.7,3,418);
  face(sign(1024,128,'#a51f16',[['DilipPetroleum Office',512,66,80]]),11,1.3,60.9,3.4,409,-Math.PI/2);
  add(B(2.6,8,.4),blue,18,4,366);
  const totem=sign(512,1400,'#0d3274',[['Dilip',256,120,130],['Petroleum',256,250,92],['PETROL',256,520,84],['\u20b9 --.--',256,640,80,'center','#ffc43d'],['DIESEL',256,830,84],['\u20b9 --.--',256,950,80,'center','#ffc43d'],['XP95 / POWER',256,1140,60],['\u20b9 --.--',256,1260,80,'center','#ffc43d']]);
  face(totem,2.5,7,18,4.3,365.78,Math.PI);face(totem,2.5,7,18,4.3,366.22,0);
  // NHAI gantry: truss plus one board face for each direction
  for(const x of[-11.8,11.8])add(B(.45,9,.45),steel,x,4.5,560);
  for(const y of[5.2,9])add(B(23.6,.18,.18),steel,0,y,560);for(let i=0;i<20;i++)add(B(.1,3.9,.1),steel,-11.2+i*1.18,7.1,560).rotation.z=i%2?.3:-.3;
  const rows=[['Barmer','49 km',140],['Chohtan','67 km',300],['KK Hotel','7 km',460]].flatMap(([a,d,y])=>[[a,130,y,120,'left'],[d,1720,y,120,'right'],['\u2191',1860,y,140]]);
  face(sign(2048,600,'#006B3F',rows,true),13,3.8,0,7.1,559.75,Math.PI);
  face(sign(2048,600,'#006B3F',[['Follow @thebh_nexon',1024,305,170]],true),13,3.8,0,7.1,560.25,0);
  // roadside placement helper along the loop
  const at=(s,off)=>{const p=ROAD.find(q=>q.s>=s%LAP)||ROAD[0],x=p.x+p.tz*off,z=p.z-p.tx*off;return{p,x,z,y:sampleWorldSurface(x,z).height,ry:Math.atan2(p.tx,p.tz)}};
  const km=std(0xe9b417);for(let s=1000;s<LAP;s+=1000){const q=at(s,9.6);add(B(.5,.55,.25),white,q.x,q.y+.28,q.z).rotation.y=q.ry;add(B(.52,.25,.27),km,q.x,q.y+.68,q.z).rotation.y=q.ry}
  const chev=sign(256,128,'#111',[['\u276f\u276f\u276f',128,68,100,'center','#ffc400']]),chevBack=chev.clone();chevBack.needsUpdate=true;
  for(let i=0;i<ROAD.length;i+=8){const p=ROAD[i],q=ROAD[(i+8)%ROAD.length],turn=p.tz*q.tx-p.tx*q.tz;if(Math.abs(turn)<.07)continue;const e=at(p.s,turn>0?-12.2:12.2);face(chev,1.6,.8,e.x,e.y+1.5,e.z,e.ry+Math.PI).scale.x=turn>0?1:-1}
  const hotel=at(7500,30);add(B(9,3.2,14),std(0xb96f45),hotel.x,hotel.y+1.6,hotel.z).rotation.y=hotel.ry;add(B(12,.25,16),red,hotel.x,hotel.y+3.4,hotel.z).rotation.y=hotel.ry;
  const hb=at(7490,13.5);face(sign(1024,256,'#a51f16',[['KK Hotel',512,100,130],['Dhaba \u00b7 Chai',512,205,60]],true),5,1.25,hb.x,hb.y+3,hb.z,hb.ry+Math.PI);
  // khejri trees and dry grass
  const bark=std(0x4a3625),leaf=std(0x55603a,{flatShading:true}),n=260,tr=new THREE.InstancedMesh(new THREE.CylinderGeometry(.14,.24,2.6,6),bark,n),cr=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.5,1),leaf,n*3),grass=new THREE.InstancedMesh(new THREE.ConeGeometry(.3,.5,7,1,true),std(0xa38b52,{side:2}),1500),d=new THREE.Object3D();
  const spot=(min,max)=>{for(;;){const q=at(Math.random()*LAP,(Math.random()<.5?-1:1)*(min+Math.random()*max));if(!inPad(q.x,q.z,15)&&nearest(q.x,q.z).dist>min-2)return q}};
  const put=(im,i,x,y,z,sx,sy)=>{d.position.set(x,y,z);d.scale.set(sx,sy,sx);d.rotation.y=i;d.updateMatrix();im.setMatrixAt(i,d.matrix)};
  for(let i=0;i<n;i++){const q=spot(20,90),s=.7+Math.random()*.7;put(tr,i,q.x,q.y+1.2*s,q.z,s,s);for(let k=0;k<3;k++)put(cr,i*3+k,q.x+Math.sin(k*2.1)*1.1*s,q.y+(2.8+k*.25)*s,q.z+Math.cos(k*2.1)*1.1*s,s,s*.55)}
  for(let i=0;i<1500;i++){const q=spot(14,60);put(grass,i,q.x,q.y+.2,q.z,.5+Math.random(),.6+Math.random())}
  [tr,cr,grass].forEach(im=>scene.add(im));
  return{signs,down};
}
