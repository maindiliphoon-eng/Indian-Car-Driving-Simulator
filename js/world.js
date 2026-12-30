function tex(n,fn,rx,ry,srgb){const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),im=g.createImageData(n,n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const v=fn(x,y),i=(y*n+x)*4;im.data.set([v[0],v[1],v[2],255],i)}g.putImageData(im,0,0);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=16;if(srgb)t.encoding=THREE.sRGBEncoding;return t}
function buildWorld(scene){
  const N=1024,H=new Float32Array(N*N).map(()=>Math.random()),at=(x,y)=>H[((y+N)%N)*N+(x+N)%N];
  const coarse=(x,y)=>at(x>>4,y>>4)*.6+at(x>>2,y>>2)*.4;
  const add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);scene.add(o);return o};
  const std=(c,o={})=>mat(c,0,.95,o),B=(w,h,d)=>new THREE.BoxGeometry(w,h,d),white=std(0xc9c9c0);
  const many=(g,m,n,place)=>{const im=new THREE.InstancedMesh(g,m,n),d=new THREE.Object3D();d.rotation.order='YXZ';for(let i=0;i<n;i++){d.scale.set(1,1,1);d.rotation.set(0,0,0);place(d,i);d.updateMatrix();im.setMatrixAt(i,d.matrix)}scene.add(im);return im};
  // sand computed from world position, so it never tiles
  const sand=std(0xffffff);sand.userData.key='sand';
  sand.onBeforeCompile=s=>{s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader='varying vec3 wp;\nfloat hs(vec2 p){return fract(sin(dot(mod(p,289.),vec2(12.99,78.23)))*43758.55);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}\n'+s.fragmentShader.replace('#include <map_fragment>','vec2 q=mat2(.8,.6,-.6,.8)*wp.xz*.13;float big=ns(q*.21+ns(q*.5)*2.)*.65+ns(q*.93)*.35;float grain=mix(ns(wp.xz*4.3)-.5,0.,smoothstep(15.,80.,length(wp-cameraPosition)));diffuseColor.rgb*=mix(vec3(.19,.13,.08),vec3(.40,.30,.18),big)*(1.+grain*.35+(ns(wp.xz*.71)-.5)*.18);')};
  for(let cx=0;cx<6;cx++)for(let cz=0;cz<8;cz++){const tg=new THREE.PlaneGeometry(600,550,75,69);tg.rotateX(-Math.PI/2);tg.translate(930-1800+300+cx*600,0,800-2200+275+cz*550); // tiles, so off-screen ones are skipped
    const tp=tg.attributes.position;for(let i=0;i<tp.count;i++)tp.setY(i,terrainH(tp.getX(i),tp.getZ(i)));tg.computeVertexNormals();add(tg,sand,0,0,0)}
  const rm=mat(0xffffff,0,1,{map:tex(N,(x,y)=>{const v=34+at(x,y)*22+coarse(x,y)*10;return[v,v,v+3]},1,1,true),
    normalMap:tex(N,(x,y)=>[128+(at(x-1,y)-at(x+1,y))*60,128+(at(x,y-1)-at(x,y+1))*60,255],1,1),
    roughnessMap:tex(N,(x,y)=>{const v=180+coarse(x,y)*70;return[v,v,v]},1,1)});
  // ribbon following the spline; cols = [sideways offset, height offset]
  const ribbon=(cols,m,skip)=>{const pos=[],uv=[],ix=[],n=cols.length,L=ROAD.length;
    for(let i=0;i<=L;i++){const p=ROAD[i%L],s=i<L?p.s:LAP;for(const[d,y]of cols){pos.push(p.x+p.tz*d,p.y+y,p.z-p.tx*d);uv.push(d/4,s/4)}}
    for(let i=0;i<L;i++){if(skip&&skip(ROAD[i],i))continue;for(let c=0;c<n-1;c++){const a=i*n+c,b=a+n;ix.push(a,b,a+1,b,b+1,a+1)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return add(g,m,0,0,0)};
  const road=ribbon([[-8,0],[8,0]],rm),shoulder=std(0x3b342a,{side:2});
  ribbon([[-16,-1.2],[-10,-.05],[-8,0]],shoulder);ribbon([[8,0],[10,-.05],[16,-1.2]],shoulder);
  const paint=c=>mat(c,0,.7,{polygonOffset:true,polygonOffsetFactor:-2});
  for(const d of[-7.7,7.7])ribbon([[d-.1,.012],[d+.1,.012]],paint(0xd8d8d0));for(const d of[-.2,.2])ribbon([[d-.07,.012],[d+.07,.012]],paint(0xd9a400));
  for(const d of[-4,4])ribbon([[d-.08,.012],[d+.08,.012]],paint(0xd8d8d0),(p,i)=>i%3>0);
  const steel=mat(0x777d82,.8,.35,{side:2});
  for(const side of[-1,1]){ribbon([[11,.48],[10.92,.57],[11,.66],[10.92,.75],[11,.84]].map(([d,y])=>[d*side,y]),steel,p=>!railAt(p.x,p.z,side));
    const posts=ROAD.filter(p=>railAt(p.x,p.z,side));many(B(.1,.9,.1),steel,posts.length,(d,i)=>{const p=posts[i];d.position.set(p.x+p.tz*11.08*side,p.y+.4,p.z-p.tx*11.08*side)})}
  const studs=ROAD.filter((p,i)=>i%3==1);for(const[off,c]of[[-7.4,0xd8d8d0],[7.4,0xd8d8d0],[0,0xe0a000]])many(B(.12,.035,.1),mat(c,.3,.3,{emissive:c,emissiveIntensity:.5}),studs.length,(d,i)=>{const p=studs[i];d.position.set(p.x+p.tz*off,p.y+.02,p.z-p.tx*off)});
  many(B(.1,.85,.1),steel,Math.floor(ROAD.length),(o,i)=>{const p=ROAD[i],d=i%2?11.08:-11.08;if(!railAt(p.x,p.z,Math.sign(d)))o.scale.set(0,0,0);o.position.set(p.x+p.tz*d,p.y+.42,p.z-p.tx*d)});
  const spots2=[];for(let i=0;i<ROAD.length;i+=20){const p=ROAD[i],side=i%40?1:-1;if(railAt(p.x,p.z,side))spots2.push([p,side])}
  const put=(d,p,side,off,y)=>{d.position.set(p.x+p.tz*off*side,p.y+y,p.z-p.tx*off*side);d.rotation.y=Math.atan2(p.tx,p.tz)};
  many(B(.15,7,.15),mat(0x50555a,.7,.4),spots2.length,(d,i)=>put(d,...spots2[i],11.6,3.5));
  const lamps=mat(0x222222,0,.5,{emissive:0xffd9a0,emissiveIntensity:0});lamps.userData.lamp=true;
  many(B(1.2,.15,.4),lamps,spots2.length,(d,i)=>put(d,...spots2[i],11,7));
  const pm=new THREE.MeshBasicMaterial({map:radial([[0,'#2a2114'],[1,'#000']]),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
  const fg=new THREE.PlaneGeometry(14,30);fg.rotateX(-Math.PI/2);
  const pools=many(fg,pm,spots2.length,(d,i)=>{const[p,side]=spots2[i];put(d,p,side,5,.08);const q=ROAD[(i*20+2)%ROAD.length];d.rotation.x=-Math.atan((q.y-p.y)/8)});
  const tar=std(0x2a2b2e),sk=PADS[1];add(B(sk[1]-sk[0],.1,sk[3]-sk[2]),tar,(sk[0]+sk[1])/2,-.05,(sk[2]+sk[3])/2);
  const marks=optional('station and signs',()=>buildLandmarks({scene,add,std,B}),{signs:[],down:{}});
  const rock=new THREE.DodecahedronGeometry(1,1),rp=rock.attributes.position;
  for(let i=0;i<rp.count;i++){const x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i),k=.75+.45*Math.abs(Math.sin(x*5.1+y*7.3+z*3.7));rp.setXYZ(i,x*k,y*k,z*k)}rock.computeVertexNormals();
  const off=()=>{for(;;){const p=ROAD[Math.random()*ROAD.length|0],d=(Math.random()<.5?-1:1)*(24+Math.random()*110),x=p.x+p.tz*d,z=p.z-p.tx*d,n=nearest(x,z);if(n.dist>22&&!inPad(x,z,10))return[x,terrainH(x,z,n),z]}};
  for(const c of[0x6e5a45,0x4f463c])many(rock,std(c,{flatShading:true}),170,d=>{const s=.15+Math.random()**3*1.3;const[x,y,z]=off();d.position.set(x,y+s*.15,z);d.scale.set(s,s*.55,s*.8);d.rotation.y=Math.random()*7});
  const tc=document.createElement('canvas');tc.width=tc.height=128;const t=tc.getContext('2d');t.strokeStyle='#fff';
  for(let i=0;i<150;i++){const x=64+(Math.random()-.5)*30,a=(Math.random()-.5)*2.4,l=30+Math.random()*70;t.lineWidth=1+Math.random()*2;t.beginPath();t.moveTo(x,128);t.quadraticCurveTo(x+Math.sin(a)*l*.3,128-l*.6,x+Math.sin(a)*l*.8,128-Math.cos(a)*l);t.stroke()}
  const scrub=std(0x6b6248,{map:new THREE.CanvasTexture(tc),alphaTest:.4,side:THREE.DoubleSide}),card=new THREE.PlaneGeometry(1.6,1.1);card.translate(0,.5,0);
  const spots=[...Array(450)].map(()=>[off(),.5+Math.random()*.8]);
  for(const turn of[0,1.57])many(card,scrub,450,(d,i)=>{const[[x,y,z],s]=spots[i];d.position.set(x,y-.1,z);d.scale.setScalar(s);d.rotation.y=turn+i});
  const hill=std(0x3a332b);
  const hg=new THREE.CylinderGeometry(2400,2900,1,180,6,true);const hp=hg.attributes.position;
  for(let i=0;i<hp.count;i++){const x=hp.getX(i),z=hp.getZ(i),t=hp.getY(i)+.5,a=Math.atan2(x,z),k=1-t*.18;hp.setXYZ(i,x*k,t*(170+70*Math.sin(a*7)+35*Math.sin(a*19)+15*Math.sin(a*43)),z*k)}
  hg.computeVertexNormals();hill.side=2;add(hg,hill,930,-2,800);
  const street=[0,1].map(()=>{const l=new THREE.PointLight(0xffd8a0,0,35,2);scene.add(l);return l});
  const lampPos=spots2.map(([p,side])=>[p.x+p.tz*10*side,p.y+6.8,p.z-p.tx*10*side]);
  return{road,lamps,pools,street,sand,lampPos,signs:marks.signs,down:marks.down};
}
