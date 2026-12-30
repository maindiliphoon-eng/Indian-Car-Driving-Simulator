// continuous skid ribbons: one shared triangle buffer, soft edges by vertex alpha
function buildSkids(scene,rgb=[.015,.015,.018]){
  const MAX=3000,pos=new Float32Array(MAX*18),col=new Float32Array(MAX*24),g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,4));
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,side:2}));m.frustumCulled=false;scene.add(m);
  const last=[];let n=0;
  return{stop:i=>last[i]=null,
    add(i,x,z,h,k){const y=sampleWorldSurface(x,z).height+.032,o=last[i];
      if(o&&Math.hypot(x-o.x,z-o.z)<.2)return;
      const a=o?Math.atan2(x-o.x,z-o.z):h,lx=Math.cos(a)*.12,lz=-Math.sin(a)*.12,cur={x,z,l:[x+lx,y,z+lz],r:[x-lx,y,z-lz],a:o?Math.min(.7,.2+k*.5):0};
      if(o&&Math.hypot(x-o.x,z-o.z)<2){const q=n++%MAX;[[o.l,o.a],[o.r,o.a],[cur.l,cur.a],[cur.l,cur.a],[o.r,o.a],[cur.r,cur.a]].forEach(([v,al],j)=>{pos.set(v,q*18+j*3);col.set([...rgb,al],q*24+j*4)});g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true}
      last[i]=cur}};
}
