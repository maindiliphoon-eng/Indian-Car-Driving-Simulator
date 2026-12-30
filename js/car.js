// Model: "2025 Toyota Fortuner Sigma 4 Neo Drive" by Ddiaz Design, CC-BY-NC-SA-4.0
const mat=(c,m=0,r=.6,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,metalness:m,roughness:r},o));
function box(p,w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o}
const V=()=>new THREE.Vector3();
function buildCar(onReady,onText){
  const car=new THREE.Group(),body=new THREE.Group(),inner=new THREE.Group();car.add(body);body.add(inner);
  body.position.y=.6;inner.position.y=-.6;
  const C={car,body,wheels:[],interior:[],radius:.4,rim:null,axis:new THREE.Vector3(0,-.34,.94).normalize()};
  C.cv=document.createElement('canvas');C.cv.width=600;C.cv.height=200;C.tex=new THREE.CanvasTexture(C.cv);C.tex.encoding=THREE.sRGBEncoding;
  const dash=new THREE.Mesh(new THREE.PlaneGeometry(.3,.1),new THREE.MeshBasicMaterial({map:C.tex,toneMapped:false}));
  dash.position.set(-.375,1.22,.675);dash.rotation.y=Math.PI;inner.add(dash);
  const blob=new THREE.Mesh(new THREE.PlaneGeometry(3,6.2),new THREE.MeshBasicMaterial({map:radial([[0,'rgba(0,0,0,.75)'],[.55,'rgba(0,0,0,.45)'],[1,'rgba(0,0,0,0)']]),transparent:true,depthWrite:false}));
  blob.rotation.x=-Math.PI/2;blob.position.y=.006;car.add(blob);
  new THREE.GLTFLoader().load('car.glb',g=>{
    const m=g.scene;
    car.position.set(0,0,0);car.rotation.set(0,0,0);body.rotation.set(0,0,0);body.position.y=.6;car.updateMatrixWorld(true);let b=new THREE.Box3().setFromObject(m);
    const s=4.8/b.getSize(V()).z,c=b.getCenter(V());m.scale.setScalar(s);m.position.set(-c.x*s,-b.min.y*s,-c.z*s);m.updateMatrixWorld(true);
    inner.add(m);car.updateMatrixWorld(true);
    {const low=new THREE.Box3();m.traverse(o=>{if(o.isMesh&&/^Tire/.test(o.material.name))low.expandByObject(o)});m.position.y-=low.min.y;car.updateMatrixWorld(true)}
    const meshes=[];m.traverse(o=>{if(o.isMesh)meshes.push(o)});
    const info=meshes.map(o=>{const bb=new THREE.Box3().setFromObject(o);return{o,bb,c:bb.getCenter(V()),n:o.name+' '+o.parent.name}});
    const quad=p=>(p.z>0?0:2)+(p.x>0?0:1);
    const tyres=[0,1,2,3].map(()=>new THREE.Box3());
    info.forEach(i=>{if(/^Tire/.test(i.o.material.name))tyres[quad(i.c)].union(i.bb)});
    C.wheels=tyres.map((t,n)=>{
      const p=t.getCenter(V());p.y-=t.min.y;const steer=new THREE.Group(),spin=new THREE.Group();steer.position.copy(p);steer.add(spin);car.add(steer);
      WHEELS[n][0]=p.x;WHEELS[n][1]=p.z;C.radius=t.getSize(V()).y/2;
      return{steer,spin,y:p.y};
    });
    car.updateMatrixWorld(true);
    const spinning=new Set();
    info.forEach(i=>{const w=C.wheels[quad(i.c)];
      if(/polySurface/.test(i.n)&&Math.abs(i.c.x)>.5&&i.c.distanceTo(w.steer.position)<.35){w.spin.attach(i.o);spinning.add(i.o)}});
    // split the steering wheel from the instrument cluster, which share one group
    const centre=new THREE.Vector3(-.375,1.2,.47),rim=new THREE.Group();rim.position.copy(centre);inner.add(rim);C.rim=rim;
    info.filter(i=>/STEERING_SPEEDO/.test(i.n)).forEach(({o})=>{
      const geo=o.geometry,pos=geo.attributes.position,ix=geo.index.array,turn=[],stay=[],p=V(),t=V();
      for(let k=0;k<ix.length;k+=3){t.set(0,0,0);for(let e=0;e<3;e++)t.add(p.fromBufferAttribute(pos,ix[k+e]).applyMatrix4(o.matrixWorld));t.divideScalar(3);
        const d=t.sub(centre),a=d.dot(C.axis),rad=Math.sqrt(Math.max(0,d.lengthSq()-a*a));
        (d.z+centre.z<.58&&rad<.21?turn:stay).push(ix[k],ix[k+1],ix[k+2])}
      if(!turn.length)return;
      const part=list=>{const ng=new THREE.BufferGeometry();for(const n in geo.attributes)ng.setAttribute(n,geo.attributes[n]);ng.setIndex(list);return ng};
      const w=new THREE.Mesh(part(turn),o.material);o.matrixWorld.decompose(w.position,w.quaternion,w.scale);
      o.geometry=part(stay);car.add(w);car.updateMatrixWorld(true);rim.attach(w);
    });
    info.forEach(i=>{if(/_IN_/.test(i.n))C.interior.push(i.o)});
    m.traverse(o=>{if(o.isMesh){const a=o.material;if(a.map)a.map.anisotropy=8;
      if(a.name=='Ext_CarPaint'&&'clearcoat' in a){a.clearcoat=1;a.clearcoatRoughness=.06}}});const q=C.lamps={head:[],tail:[],stop:[],rear:[],rev:[],L:[],R:[]};
    const own=(o,col,list)=>{const a=o.material=o.material.clone();if(col){a.userData.lamp=true;a.emissive.set(col);if(col==0xff0a14)a.emissive.multiplyScalar(1.3);a.emissiveMap=a.emissiveMap||a.map;a.emissiveIntensity=0}list&&list.push(o);return a};
    // split a mesh into two by triangle centre in car space
    const split=(o,test)=>{const geo=o.geometry,p=geo.attributes.position,ix=geo.index.array,parts=[[],[]],v=V(),t=V();
      for(let k=0;k<ix.length;k+=3){t.set(0,0,0);for(let e=0;e<3;e++)t.add(v.fromBufferAttribute(p,ix[k+e]).applyMatrix4(o.matrixWorld));t.divideScalar(3);parts[test(t)?0:1].push(ix[k],ix[k+1],ix[k+2])}
      const out=parts.map(list=>{const g=new THREE.BufferGeometry();for(const n in geo.attributes)g.setAttribute(n,geo.attributes[n]);g.setIndex(list);const w=new THREE.Mesh(g,o.material);w.position.copy(o.position);w.quaternion.copy(o.quaternion);w.scale.copy(o.scale);o.parent.add(w);return w});
      o.visible=false;car.updateMatrixWorld(true);return out};
    info.forEach(({o,n})=>{const name=o.material.name;
      if(name=='Light_Glass'||name=='Red_Glass'){const a=own(o);a.transparent=true;a.depthWrite=false;a.opacity=name=='Red_Glass'?.35:.2;a.roughness=.05;a.transmission=0;if(name=='Light_Glass'){a.color.set(0xdde8f0);a.map=null}if('clearcoat' in a)a.clearcoat=1}
      else if(name=='Windows'){const a=own(o);a.color.set(0x070b0f);a.transparent=true;a.opacity=.6;a.depthWrite=false;a.roughness=.05}
      else if(name=='In_Light')own(o).emissiveIntensity=.08;
      else if(name=='In_Decals')own(o).emissiveIntensity=.4;
      else if(/L_DOOR_INDICATOR/.test(n))own(o,0xff8c00,q.L);
      else if(/R_DOOR_INDICATOR/.test(n))own(o,0xff8c00,q.R);
      else if(/FOG_INDICATOR|BOOTLIGHT_INDICATOR/.test(n)){const[a,b]=split(o,t=>t.x>0);own(a,0xff8c00,q.L);own(b,0xff8c00,q.R)}
      else if(/TAILIGHT_GLOW|BOOTLIGHT_MESH/.test(n))own(o,0xff0a14,q.tail);
      else if(/BREAKLIGHT/.test(n))own(o,0xff0a14,q.stop);
      else if(/FOG_REAR_REFLECTOR/.test(n))own(o,0xff0a14,q.rear);
      else if(name=='Ext_light'||name=='TOYOTA_FORTUNER_EX_TAILLIGHTBULB_MAT'){const[a,b]=split(o,t=>t.z>0);own(a,0xeaf4ff,q.head);a.userData.keep=true;own(b,0xff0a14,q.tail);b.userData.keep=true}
    });
    for(const x of[-.55,.55]){const w=box(inner,.14,.045,.02,mat(0x999999,0,.3,{emissive:0xffffff,emissiveIntensity:0}),x,.82,-2.36);w.userData.keep=true;q.rev.push(w)}
    C.wheels.forEach(w=>{const sh=new THREE.Mesh(new THREE.PlaneGeometry(.5,.75),blob.material);sh.rotation.x=-Math.PI/2;sh.position.set(w.steer.position.x,-.0+.008,w.steer.position.z);car.add(sh)});
    // plain alpha glass: no transmission
    const glass=(o,op)=>new THREE.MeshStandardMaterial({name:o,color:0x0b1118,roughness:.08,metalness:.1,envMapIntensity:.45,transparent:true,opacity:op,depthWrite:false,side:THREE.FrontSide});
    C.glass=glass('Windows',.22);const inner2=glass('Glass_Int',.08);C.domeLights=[];
    m.traverse(o=>{if(!o.isMesh)return;let a=o.material;
      if(a.name=='Windows')o.material=C.glass;else if(a.name=='Glass_Int')o.material=inner2;a=o.material;
      if('transmission' in a)a.transmission=0;if(a.userData.lamp)return;
      a.envMapIntensity=Math.min(a.envMapIntensity,/^Ext_(CarPaint|Chrome|MetG|Plastic_S)$/.test(a.name)?.65:.8);
      if(a.name=='Ext_CarPaint'){a.color.set(0x0a0c10);a.map=null;a.metalness=.45;a.roughness=.12;a.emissive.set(0);a.emissiveIntensity=0;if('clearcoat' in a){a.clearcoat=.6;a.clearcoatRoughness=.12}}
      else if(a.name=='In_Light'){a.emissiveIntensity=0;C.domeLights.push(a)}
      else if(a.emissive)a.emissiveIntensity=Math.min(a.emissiveIntensity,.5);a.needsUpdate=true});
    onReady(C);
  },e=>onText('Loading car '+Math.round(e.loaded/8e5)+'%'),e=>onText('Car failed to load: '+e.message));
  return C;
}
