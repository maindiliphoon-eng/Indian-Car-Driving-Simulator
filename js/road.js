// one shared road/terrain description for meshes, physics, map and effects
const CP=[[0,0,0],[0,600,0],[0,1300,2],[150,1900,18],[700,2250,30],[1400,2200,12],[1900,1700,0],[2000,900,0],[1850,200,20],[1350,-450,34],[650,-600,14],[0,-450,0]];
const PADS=[[9,75,360,460],[-130,-9,650,790],[-52,-9,390,430]]; // fuel station, skid pad: x0,x1,z0,z1
const BOXES=[[-48.2,-39.8,402.8,417.2],[-50.5,-49.5,392,428],[-50,-24,391.5,392.5],[-50,-24,427.5,428.5],[-24.5,-23.5,392,405],[-24.5,-23.5,415,428],[34.2,35.8,404.8,415.2],[44.2,45.8,404.8,415.2],[61,71,401,419],[16.7,19.3,365.6,366.4],[53.7,54.3,429.6,430.4],[-12.1,-11.5,559.7,560.3],[11.5,12.1,559.7,560.3]]; // solid props
const ROAD=[],GRID=new Map();
(()=>{const n=CP.length;let len=0;
  for(let i=0;i<n;i++)for(let k=0;k<160;k++){const t=k/160,w=[(1-t)**3,3*t**3-6*t*t+4,-3*t**3+3*t*t+3*t+1,t**3],p=[0,1,2].map(a=>w.reduce((s,v,j)=>s+v*CP[(i+j+n-1)%n][a],0)/6),last=ROAD[ROAD.length-1];
    const d=last?Math.hypot(p[0]-last.x,p[1]-last.z):0;if(last&&d<4)continue;len+=d;ROAD.push({x:p[0],z:p[1],y:p[2],s:len})}
  ROAD.forEach((p,i)=>{const q=ROAD[(i+1)%ROAD.length],l=Math.hypot(q.x-p.x,q.z-p.z);p.l=l;p.tx=(q.x-p.x)/l;p.tz=(q.z-p.z)/l;
    const key=Math.floor(p.x/80)+','+Math.floor(p.z/80);(GRID.get(key)||GRID.set(key,[]).get(key)).push(i)});
})();
const LAP=ROAD[ROAD.length-1].s+ROAD[ROAD.length-1].l;
function nearest(x,z){const cx=Math.floor(x/80),cz=Math.floor(z/80);let best=null,bd=1e12;
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(const i of GRID.get((cx+a)+','+(cz+b))||[]){const p=ROAD[i],t=Math.max(0,Math.min(p.l,(x-p.x)*p.tx+(z-p.z)*p.tz)),qx=p.x+p.tx*t,qz=p.z+p.tz*t,d=(x-qx)**2+(z-qz)**2;
    if(d<bd){bd=d;best={d:(x-qx)*p.tz-(z-qz)*p.tx,dist:Math.sqrt(d),h:p.y+(ROAD[(i+1)%ROAD.length].y-p.y)*t/p.l,tx:p.tx,tz:p.tz,s:p.s+t}}}
  return best||{d:999,dist:999,h:0,tx:0,tz:1,s:0}}
const inPad=(x,z,m=0)=>PADS.some(p=>x>p[0]-m&&x<p[1]+m&&z>p[2]-m&&z<p[3]+m);
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const terrainH=(x,z,n=nearest(x,z))=>inPad(x,z,8)?-.08:-.9+n.h*(1-smooth((n.dist-20)/130));
function sampleWorldSurface(x,z){const n=nearest(x,z),a=n.dist;let h;
  if(a<=10)h=n.h-(a>8?.05*(a-8)/2:0);else if(inPad(x,z))h=0;else if(a<16)h=Math.max(n.h-.05-1.15*(a-10)/6,terrainH(x,z,n));else h=terrainH(x,z,n);
  return{height:h,onRoad:a<=8||inPad(x,z),guardrailDist:11-a,n}}
const railAt=(x,z,side)=>!inPad(side>0?12:-12,z,4)||Math.abs(x)>40;
if(typeof module!=='undefined')Object.assign(global,{BOXES,ROAD,LAP,sampleWorldSurface,railAt});
