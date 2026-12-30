// pooled point sprites: one draw call per system, nothing allocated per frame
function particles(scene,N,soft){
  const geo=new THREE.BufferGeometry(),A=(name,k)=>{const a=new THREE.BufferAttribute(new Float32Array(N*k),k);a.setUsage(THREE.DynamicDrawUsage);geo.setAttribute(name,a);return a};
  const pos=A('position',3),col=A('tint',3),dat=A('dat',2),vel=new Float32Array(N*3),life=new Float32Array(N),max=new Float32Array(N).fill(1),base=new Float32Array(N*4);
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{scale:{value:600}},
    vertexShader:'#include <common>\n#include <logdepthbuf_pars_vertex>\nattribute vec3 tint;attribute vec2 dat;uniform float scale;varying vec3 c;varying float a;void main(){c=tint;a=dat.y;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=min(dat.x*scale/-mv.z,140.);gl_Position=projectionMatrix*mv;\n#include <logdepthbuf_vertex>\n}',
    fragmentShader:'#include <logdepthbuf_pars_fragment>\nvarying vec3 c;varying float a;void main(){\n#include <logdepthbuf_fragment>\nvec2 q=gl_PointCoord-.5;float r=length(q)*2.;float s='+(soft?'1.-smoothstep(.15,1.,r+.18*sin(q.x*17.)*sin(q.y*13.))':'step(r,1.)')+';if(s*a<.01)discard;gl_FragColor=vec4(c,a*s);}'});
  const pts=new THREE.Points(geo,mat);pts.frustumCulled=false;scene.add(pts);let n=0;
  return{mat,
    emit(x,y,z,vx,vy,vz,rgb,size,grow,alpha,t){const i=n++%N;pos.setXYZ(i,x,y,z);col.setXYZ(i,...rgb);vel.set([vx,vy,vz],i*3);base.set([size,grow,alpha,0],i*4);life[i]=max[i]=t},
    update(dt,gravity){for(let i=0;i<N;i++){if(life[i]<=0){dat.array[i*2+1]=0;continue}life[i]-=dt;const age=max[i]-life[i];vel[i*3+1]-=gravity*dt;
        for(let k=0;k<3;k++)pos.array[i*3+k]+=vel[i*3+k]*dt;dat.array[i*2]=base[i*4]+base[i*4+1]*age;dat.array[i*2+1]=base[i*4+2]*Math.min(1,age*8)*Math.max(0,life[i]/max[i])}
      pos.needsUpdate=col.needsUpdate=dat.needsUpdate=true}};
}
function buildExtras(scene,car,skids){
  const smoke=particles(scene,200,true),grit=particles(scene,150,false),motes=particles(scene,150,false),dirtTracks=buildSkids(scene,[.09,.055,.025]);
  const R=()=>Math.random()-.5,v=new THREE.Vector3();let clock=0,dirt=false,lastGear=1,puff=0;
  return{
    get dirt(){return dirt},
    wheel(i,p,S,k){const surf=sampleWorldSurface(p.x,p.z),sp=Math.abs(S.v),y=surf.height;
      if(!surf.onRoad){dirt=true;skids.stop(i);const amt=Math.max(k,Math.min(1,(sp-3)/25),S.burn&&i>1?1:0);
        if(amt<=0){dirtTracks.stop(i);return}
        if(Math.random()<amt*.45)smoke.emit(p.x+R()*.4,y+.2,p.z+R()*.4,R(),.3+Math.random()*.6,R(),Math.random()<.5?[.54,.45,.35]:[.72,.61,.48],.7,1.3,.5,1.6);
        if(i>1&&Math.random()<amt*.5)grit.emit(p.x,y+.1,p.z,R()*3-Math.sin(S.h)*3,1.5+Math.random()*3,R()*3-Math.cos(S.h)*3,[.33,.24,.15],.07,0,1,.8);
        if(k>.05||sp>3)dirtTracks.add(i,p.x,p.z,S.h,Math.max(.3,k))}
      else{dirtTracks.stop(i);if(k<.05){skids.stop(i);return}
        skids.add(i,p.x,p.z,S.h,k);if(Math.random()<k*.55)smoke.emit(p.x+R()*.3,y+.2,p.z+R()*.3,R()*1.2,.4+Math.random()*.7,R()*1.2,[.85,.86,.89],.5,1.1,.3*k,1.5)}},
    update(dt,S,load,night,cam,height){clock+=dt;
      if((load&&Math.abs(S.v)<8||S.gear!=lastGear)&&clock-puff>.09){puff=clock;car.localToWorld(v.set(-.6,.42,-2.4));smoke.emit(v.x,v.y,v.z,-Math.sin(S.h),.4,-Math.cos(S.h),[.16,.16,.17],.2,.8,.3,.9)}lastGear=S.gear;
      if(night&&Math.random()<.6)motes.emit(cam.position.x+R()*30,cam.position.y+R()*5,cam.position.z+R()*30,R()*.3,R()*.1,R()*.3,[.75,.65,.5],.025,0,.5,3);
      for(const q of[smoke,grit,motes])q.mat.uniforms.scale.value=height*.9;
      smoke.update(dt,0);grit.update(dt,9.8);motes.update(dt,0);dirt=false}
  };
}
// two-storey house with a named gate, opposite the fuel station
function buildHouse(scene){
  const add=(w,h,d,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.matrixAutoUpdate=false;o.updateMatrix();scene.add(o);return o};
  const wall=mat(0xe3d3ae,0,.9),trim=mat(0xa65a3a,0,.8),stone=mat(0x8d8578,0,.9),metal=mat(0x2b2d31,.7,.35),dark=mat(0x14232c,.6,.1),glow=mat(0x1a2530,.3,.2,{emissive:0xffb652,emissiveIntensity:0}),rail=mat(0x9fc0cc,.3,.1,{transparent:true,opacity:.3});
  glow.userData.lamp=true;
  add(8,7,14,wall,-44,3.5,410);for(const y of[3.5,7.05])add(8.3,.28,14.3,trim,-44,y,410);add(8,.8,.25,wall,-44,7.6,403.1);add(8,.8,.25,wall,-44,7.6,416.9);add(.25,.8,14,wall,-40.1,7.6,410);
  for(const y of[1.8,5.3])for(const z of[405.2,414.8]){add(.1,1.7,2.3,trim,-39.98,y,z);add(.14,1.45,2,glow,-39.96,y,z);add(.18,1.45,.08,metal,-39.95,y,z)}
  add(.14,2.5,1.5,trim,-39.95,1.25,410);add(.14,2.2,1.8,dark,-39.95,4.7,410);
  add(3,.25,14,wall,-38.5,3.55,410);for(const z of[403.4,408,412,416.6])add(.3,3.45,.3,wall,-37.2,1.72,z);
  add(.05,.9,14,rail,-37.05,4.15,410);add(.1,.08,14,metal,-37.05,4.62,410);
  add(.3,1.8,36,stone,-50,.9,410);for(const z of[392,428])add(26,1.8,.3,stone,-37,.9,z);for(const z of[398.5,421.5])add(.3,1.8,13,stone,-24,.9,z);
  for(const z of[404.7,415.3])add(.8,5.2,.8,trim,-24,2.6,z);add(.6,1.5,11.4,wall,-24,5,410);
  const t=sign(1600,240,'#1d1a17',[['Manju Devi Bug',800,125,150,'center','#f2d590']],true),face=new THREE.MeshBasicMaterial({map:t});
  for(const[x,y,w]of[[-23.68,5,8.6],[-36.99,3.55,4.6]]){const o=new THREE.Mesh(new THREE.PlaneGeometry(w,w*.15),face);o.position.set(x,y,410);o.rotation.y=Math.PI/2;scene.add(o)}
  return night=>glow.emissiveIntensity=night?.9:0;
}
