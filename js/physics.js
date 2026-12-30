const WHEELS=[[.77,1.39],[-.77,1.39],[.77,-1.36],[-.77,-1.36]]; // x (+ left), z
const GEARS=[4.2,2.4,1.7,1.3,1,0.8],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function newState(){return{x:2,z:60,h:0,v:0,u:0,r:0,rg:1,steer:0,gear:1,rpm:800,y:0,vy:0,pitch:0,vp:0,roll:0,vr:0,susp:[0,0,0,0],bump:[0,0,0,0],fuel:100,shift:0,burn:false,skid:[0,0,0,0]}}
const ANG=[[0,32],[40,32],[80,12],[140,6],[200,3.2],[400,3.2]];
function maxSteer(kmh){const k=ANG.findIndex(p=>p[0]>kmh),[a,b]=ANG[k-1],[c,d]=ANG[k];return(b+(d-b)*(kmh-a)/(c-a))*Math.PI/180}
const tyre=a=>Math.sin(1.4*Math.atan(8*a)); // simplified Pacejka curve
function step(s,i,dt,wet){
  const m=2200,L=2.75,half=L/2,Iz=4200,D=m*9.81/2*(wet?.7:1);
  s.burn=!!(i.up&&i.down&&Math.abs(s.v)<3&&s.fuel>0);
  let drive=0,brake=0;
  if(s.burn){s.gear=1}
  else{
    if(i.up){if(s.v<-.5)brake=1;else{if(s.gear<1)s.gear=1;drive=1}}
    if(i.down){if(s.v>.5){brake=1;drive=0}else{s.gear=-1;drive=1}}
  }
  const ratio=(s.gear<0?3.8:GEARS[s.gear-1])*3.9;
  s.rpm=s.burn?4200:clamp(Math.abs(s.v)/.37*ratio*9.55,drive?1500:800,4400);
  s.shift=Math.max(0,s.shift-dt);
  if(s.gear>0&&!s.shift&&!s.burn){if(s.rpm>3200&&s.gear<6){s.gear++;s.shift=.4}else if(s.rpm<1400&&s.gear>1){s.gear--;s.shift=.4}}
  const V=Math.abs(s.v),turn=(i.left?1:0)-(i.right?1:0),sliding=Math.abs(s.u)>Math.max(2,V*.12);
  const max=i.hand||sliding?.55:maxSteer(V*3.6), self=!turn&&sliding?clamp(Math.atan2(s.u,V)*.8,-.55,.55):0;
  const rate=turn?clamp(7-V*.08,3,7):10; // exponential approach: no overshoot
  s.steer+=(turn*max+self-s.steer)*(1-Math.exp(-dt*rate));
  // the tyres only get the angle their grip can use, so normal cornering never skids
  const grip=Math.atan((i.esc===false?9:6)*L/Math.max(V*V,1)), eff=i.hand||sliding?s.steer:s.steer*Math.min(1,grip/max);
  s.rg+=((i.hand?.55:1)-s.rg)*Math.min(1,dt*(i.hand?8:2)); // rear grip fades and returns smoothly
  const old=s.v,px=s.x;
  if(s.burn){ // front brakes hold; steering pivots the body about the front axle
    s.v*=Math.max(0,1-dt*8); s.u=0;
    s.r+=(((i.right?1:0)-(i.left?1:0))*1.4-s.r)*Math.min(1,dt*2);
    const fx=s.x+Math.sin(s.h)*half,fz=s.z+Math.cos(s.h)*half;
    s.h-=s.r*dt; // left input turns the nose left
    s.x=fx-Math.sin(s.h)*half; s.z=fz-Math.cos(s.h)*half;
  }else{
    const dir=s.gear<0?-1:1,top=s.gear<0?30/3.6:212/3.6;
    let f=0;
    if(drive&&s.fuel>0&&V<top)f=dir*Math.min(500*ratio*.88/.37,180000/Math.max(V,8),m*7);
    const res=(V>.05?Math.sign(s.v)*(m*.15+.55*s.v*s.v):0)+Math.sign(s.v)*(brake*m*9*(wet?.7:1)+(i.hand?m*(V<3?6:1):0));
    const sg=s.v<0?-1:1;
    const af=Math.atan2(s.u+half*s.r,Math.max(V,3))-eff*sg, ar=Math.atan2(s.u-half*s.r,Math.max(V,3));
    const Ff=-D*tyre(af), Fr=-D*1.08*s.rg*tyre(ar);
    s.v+=((f-res-Ff*Math.sin(s.steer)*sg)/m+s.u*s.r)*dt;
    if(old*s.v<0||(!f&&Math.abs(s.v)<.08))s.v=0;
    s.v=clamp(s.v,-30/3.6,212/3.6);
    const k=clamp((V-1)/4,0,1), rk=s.v*Math.tan(eff)/L; // blend to rolling motion at parking speeds
    s.u+=((Ff*Math.cos(s.steer)+Fr)/m-s.v*s.r)*dt*k; s.r+=(half*Ff*Math.cos(s.steer)-half*Fr)/Iz*dt*k;
    if(!i.hand)s.r+=(rk-s.r)*Math.min(1,dt*(sliding?3:i.esc===false?.5:clamp(V*.15,0,6))); // stability assist after a drift
    s.r=clamp(s.r*k+rk*(1-k),-1.8,1.8); s.u*=k<1?.9+.1*k:1;
    if(Math.abs(Math.atan2(s.u,V))>.6&&s.u*s.r<0)s.r*=1-dt*5; // catch the slide before a spin
    s.h+=s.r*dt;
    s.x+=(Math.sin(s.h)*s.v+Math.cos(s.h)*s.u)*dt; s.z+=(Math.cos(s.h)*s.v-Math.sin(s.h)*s.u)*dt;
    const sl=a=>V>5?clamp((Math.abs(a)-.14)/.25,0,1):0;
    s.skid=[sl(af),sl(af),sl(ar),sl(ar)];
  }
  if(s.burn)s.skid=[0,0,1,1];
  // slope gravity, ground plane under the four wheels, and curved guardrails
  const sn=Math.sin(s.h),cs=Math.cos(s.h),g=WHEELS.map(([x,z])=>sampleWorldSurface(s.x+sn*z+cs*x,s.z+cs*z-sn*x).height);
  const grade=(g[0]+g[1]-g[2]-g[3])/2/2.75;
  if(Math.abs(s.v)>.3||drive)s.v-=9.81*grade*dt;
  const k2=s.gy===undefined?1:Math.min(1,dt*20),ease=(key,v)=>s[key]=(s[key]||0)+(v-(s[key]||0))*k2;
  ease('gy',(g[0]+g[1]+g[2]+g[3])/4);ease('gp',-Math.atan(grade));ease('gr',Math.atan((g[0]+g[2]-g[1]-g[3])/2/1.54));
  s.hit=0;let touch=false;const n=sampleWorldSurface(s.x,s.z).n;s.d=n.d;s.s=n.s;
  const nx=n.tz,nz=-n.tx,side=Math.sign(s.pd===undefined?n.d:s.pd)||1;
  const ext=Math.abs(sn*nx+cs*nz)*2.4+Math.abs(cs*nx-sn*nz)+.1,w=(Math.abs(s.pd||0)<11?side:-side)*11,from=Math.sign((s.pd===undefined?n.d:s.pd)-w)||1;
  if(Math.abs(n.d-w)<ext&&railAt(s.x,s.z,Math.sign(w))){
    const push=w+from*ext-n.d,vn=-from*((sn*s.v+cs*s.u)*nx+(cs*s.v-sn*s.u)*nz);
    s.x+=nx*push;s.z+=nz*push;s.d=w+from*ext;touch=true;
    if(vn>0){const dot=sn*n.tx+cs*n.tz,target=Math.atan2(n.tx,n.tz)+(dot<0?Math.PI:0),dh=Math.atan2(Math.sin(s.h-target),Math.cos(s.h-target));
      if(!s.touch){s.hit=vn;s.v*=Math.abs(dh)>.8?.2:1-Math.min(.3,vn*.015)}
      s.h-=dh*Math.min(1,dt*14);s.u=0;s.r=0}
    s.v*=1-dt*.25;
  }
  s.pd=s.d;
  // solid props: three circles along the body against boxes
  for(const[x0,x1,z0,z1]of BOXES)for(const o of[-1.5,0,1.5]){
    const cx=s.x+Math.sin(s.h)*o,cz=s.z+Math.cos(s.h)*o,dx=cx-clamp(cx,x0,x1),dz=cz-clamp(cz,z0,z1),d=Math.hypot(dx,dz);
    if(d>0&&d<.98){s.x+=dx/d*(.98-d);s.z+=dz/d*(.98-d);const into=-(Math.sin(s.h)*dx+Math.cos(s.h)*dz)/d*s.v;if(into>.5){s.hit=into;s.v*=.3;s.u=0;s.r=0}}
  }
  s.touch=touch;
  const a=(s.v-old)/dt;
  let F=0,Tp=-m*a*.5,Tr=m*(s.burn?0:s.v*s.r)*.45;
  WHEELS.forEach(([x,z],n)=>{
    const b=(Math.abs(s.d||0)>10?.012:0)*Math.sin((s.x+x)*2.1+(s.z+z)*1.7)*Math.min(1,V/3);
    const c=b-(s.y+x*s.roll-z*s.pitch),cv=(b-s.bump[n])/dt-(s.vy+x*s.vr-z*s.vp),k=55000*c+9000*cv;
    s.bump[n]=b;s.susp[n]=c;F+=k;Tr+=x*k;Tp-=z*k;
  });
  s.vy+=F/m*dt;s.y+=s.vy*dt;s.vp+=Tp/4200*dt;s.pitch+=s.vp*dt;s.vr+=Tr/1600*dt;s.roll+=s.vr*dt;
  if(Math.abs(s.roll)>.061){s.roll=Math.sign(s.roll)*.061;s.vr=0}
  if(Math.abs(s.pitch)>.05){s.pitch=Math.sign(s.pitch)*.05;s.vp=0}
  s.fuel=Math.max(0,s.fuel-(drive||s.burn?.03:.003)*dt);
}
if(typeof module!=='undefined')module.exports={newState,step};
