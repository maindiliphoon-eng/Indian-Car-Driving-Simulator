function radial(stops){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);stops.forEach(s=>q.addColorStop(...s));g.fillStyle=q;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)}
function buildBloom(R,scene,cam){
  const c=new THREE.EffectComposer(R,new THREE.WebGLMultisampleRenderTarget(4,4,{type:THREE.HalfFloatType}));
  c.addPass(new THREE.RenderPass(scene,cam));
  c.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(512,512),.30,.25,1.6));
  const out=new THREE.ShaderPass({uniforms:{tDiffuse:{value:null},exposure:{value:.9}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform sampler2D tDiffuse;uniform float exposure;varying vec2 v;void main(){vec3 x=texture2D(tDiffuse,v).rgb*exposure;x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);gl_FragColor=vec4(pow(x,vec3(1./2.2)),1.);}'});
  c.addPass(out);c.out=out;return c;
}
function buildFx(scene,car){
  const u={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},boost:{value:1},cloud:{value:0},haze:{value:0}};
  const skyM=new THREE.ShaderMaterial({uniforms:u,side:THREE.BackSide,depthWrite:false,depthTest:false,
    vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec3 top,hor;uniform float boost,cloud,haze;varying vec3 p;float h(vec2 q){return fract(sin(dot(q,vec2(12.9,78.2)))*4375.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}void main(){vec3 d=normalize(p);vec3 c=mix(hor,top,pow(clamp(d.y,0.,1.),.45));vec2 q=d.xz/(d.y+.12)*vec2(1.2,3.5);c=mix(c,vec3(.9,.87,.82),cloud*smoothstep(.5,.85,n(q)*.6+n(q*2.7)*.4)*smoothstep(0.,.2,d.y));float sd=max(dot(d,normalize(vec3(.45,.22,.86))),0.);c+=vec3(1.,.62,.3)*haze*(pow(sd,6.)*.35+pow(sd,60.)*.5)*(1.-clamp(d.y,0.,1.));gl_FragColor=vec4(c*boost,1.);\n#include <encodings_fragment>\n}'});
  const geo=new THREE.SphereGeometry(1500,32,16),dome=new THREE.Group(),sky=new THREE.Mesh(geo,skyM);sky.renderOrder=-2;dome.add(sky);
  const sp=[];for(let i=0;i<900;i++){const a=Math.random()*7,h=.08+Math.random()*.9,r=Math.sqrt(1-h*h);sp.push(Math.cos(a)*r*1400,h*1400,Math.sin(a)*r*1400)}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
  const stars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xcfd8ff,size:1.4,sizeAttenuation:false,transparent:true,fog:false,depthWrite:false}));stars.renderOrder=-1;dome.add(stars);scene.add(dome);
  const env=new THREE.Scene();env.add(new THREE.Mesh(geo,skyM));
  const spots=[-.7,.7].map(x=>{const l=new THREE.SpotLight(0xeaf4ff,0,90,.36,.6,2);l.position.set(x,1,2.55);car.add(l,l.target);return l});
  const back=new THREE.PointLight(0xffffff,0,6,2);back.position.set(0,.9,-2.8);car.add(back);
  const smokeTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');for(let i=0;i<70;i++){const a=Math.random()*7,d=Math.random()*36,x=64+Math.cos(a)*d,y=64+Math.sin(a)*d,r=10+Math.random()*16,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.2)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128)}return new THREE.CanvasTexture(c)})();
  let n=0;const smoke=[...Array(160)].map(()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeTex,transparent:true,depthWrite:false,color:0x999999}));s.visible=false;s.userData={t:9,v:new THREE.Vector3()};scene.add(s);return s});
  const set=(list,i,keep)=>(list||[]).forEach(o=>{o.visible=i>0||!!o.userData.keep;o.material.emissiveIntensity=i});
  return{dome,stars,env,u,
    lights(C,s){const q=C.lamps;if(!q)return;
      set(q.head,[0,2.8,4.8][s.mode]);set(q.tail,s.brake?5:s.mode?1.2:0);set(q.stop,s.brake?5:0);set(q.rear,s.mode?.6:0);
      set(q.rev,s.rev?2.5:0);set(q.L,4.2*s.left);set(q.R,4.2*s.right);back.intensity=s.rev?.8:0;
      spots.forEach(l=>{const hi=s.mode>1;l.intensity=[0,2.2,3.2][s.mode]*(s.night?1:.35);l.distance=hi?170:90;l.angle=hi?.28:.42;l.target.position.set(l.position.x*1.4,hi?.3:-.5,hi?70:25)});
    },
    puff(at,k){const s=smoke[n++%160];s.visible=true;s.position.copy(at);s.position.x+=Math.random()*.4-.2;s.position.y=at.y-.15;s.userData.t=0;s.userData.k=k;s.userData.v.set(Math.random()-.5,.3+Math.random()*.7,Math.random()-.5);s.material.rotation=Math.random()*7},
    update(dt){smoke.forEach(s=>{if(!s.visible)return;const d=s.userData;d.t+=dt;s.position.addScaledVector(d.v,dt);d.v.multiplyScalar(1-dt*.6);s.scale.setScalar(.5+d.t*1.8);s.material.opacity=.6*d.k*Math.min(1,d.t*8)*Math.max(0,1-d.t/2.8);if(d.t>2.8)s.visible=false})}
  };
}
function dieselBuffer(c){
  const L=Math.round(c.sampleRate*.15),b=c.createBuffer(1,L,c.sampleRate),d=b.getChannelData(0);let lp=0;
  for(let i=0;i<L;i++){const y=i/L*4|0,t=(i-y*L/4)/c.sampleRate;lp+=(Math.random()*2-1-lp)*.25;d[i]=[1,.85,.95,.8][y]*(Math.sin(364*t)*Math.exp(-t*65)+lp*.55*Math.exp(-t*220))*Math.min(1,t*800)}
  return b;
}


