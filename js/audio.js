const Sound=(()=>{let c,n={},vol=.8,muted=false;
  const set=(p,v,t=.04)=>{if(Number.isFinite(v))p.setTargetAtTime(v,c.currentTime,t)};
  const node=(kind,o={})=>{const x=c['create'+kind]();for(const k in o){if(x[k]&&x[k].value!==undefined)x[k].value=o[k];else x[k]=o[k]}return x};
  const chain=(...a)=>{a.reduce((p,q)=>(p.connect(q),q));return a[0]};
  const drive=k=>{const curve=new Float32Array(512);for(let i=0;i<512;i++){const x=i/255.5-1;curve[i]=Math.tanh(k*x)}return node('WaveShaper',{curve})};
  function build(){
    c=new(window.AudioContext||window.webkitAudioContext)();
    n.cab=node('BiquadFilter',{type:'lowpass',frequency:18000});n.master=node('Gain',{gain:vol});
    chain(n.cab,node('DynamicsCompressor',{threshold:-14,ratio:6}),n.master,c.destination);
    const buf=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const noise=()=>{const s=node('BufferSource',{buffer:buf,loop:true});s.start();return s};
    const osc=(type,frequency)=>{const o=node('Oscillator',{type,frequency});o.start();return o};
    const band=(src,type,frequency,Q=1)=>{const f=node('BiquadFilter',{type,frequency,Q}),g=node('Gain',{gain:0});chain(src,f,g,n.cab);return{f:f.frequency,g:g.gain}};
    // engine: firing frequency, its harmonics, then saturation and a load-dependent low-pass
    const sum=node('Gain',{gain:.5});n.osc=[['sawtooth',1,.6],['triangle',1,.8],['sawtooth',2,.5],['square',4,.12]].map(([t,m,a])=>{const o=osc(t,27*m),g=node('Gain',{gain:a});chain(o,g,sum);return[o.frequency,m]});
    const lp=node('BiquadFilter',{type:'lowpass',frequency:300,Q:2}),eg=node('Gain',{gain:0});chain(sum,drive(2.5),lp,eg,n.cab);n.lp=lp.frequency;n.eng=eg.gain;
    // injector clatter: band-passed noise pulsed at the firing rate
    const pulse=node('Gain',{gain:.5}),depth=node('Gain',{gain:.5}),lfo=osc('square',27);chain(lfo,depth);depth.connect(pulse.gain);chain(noise(),pulse);
    n.knock=band(pulse,'bandpass',1300,2.5);n.lfo=lfo.frequency;
    n.whistle=osc('sine',1850);const wg=node('Gain',{gain:0});chain(n.whistle,wg,n.cab);n.wg=wg.gain;
    n.hiss=band(noise(),'bandpass',2600,6);n.skid=band(noise(),'bandpass',1000,7);n.skid2=band(noise(),'bandpass',760,9);
    n.dirt=band(noise(),'lowpass',600);n.wind=band(noise(),'bandpass',420,.6);
    // twin-diaphragm horn
    const mix=node('Gain',{gain:.35}),hg=node('Gain',{gain:0});for(const f of[400,398.5,500,501.8])chain(osc('sawtooth',f),mix);
    chain(mix,drive(2),node('BiquadFilter',{type:'highpass',frequency:220}),node('BiquadFilter',{type:'peaking',frequency:1900,Q:1,gain:11}),hg,n.cab);n.horn=hg.gain;
  }
  return{
    unlock(){if(!c)build();if(c.state!=='running')c.resume()},
    pause(p){if(c)p?c.suspend():c.resume()},
    volume(v){vol=v;if(c)set(n.master.gain,muted?0:vol)},
    mute(){muted=!muted;this.volume(vol);return muted},
    horn(on){if(c)set(n.horn,on?.5:0,on?.004:.022)},
    beep(f,a=.08,len=.03){if(!c)return;const o=node('Oscillator',{type:'square',frequency:f}),g=node('Gain',{gain:a}),t=c.currentTime;g.gain.exponentialRampToValueAtTime(.001,t+len);chain(o,g,n.cab);o.start();o.stop(t+len+.01)},
    update(s){if(!c)return;const f0=s.rpm/30,load=s.load?1:0,cut=s.shift>.2?.5:1,boost=load&&s.rpm>1600?Math.min(1,(s.rpm-1600)/2000):0;
      n.osc.forEach(([p,m])=>set(p,f0*m*(cut<1?.92:1)));set(n.lfo,f0);set(n.lp,260+load*420+s.rpm*.07);set(n.eng,(.32+load*.28)*cut,.03);
      set(n.knock.g,.16*Math.max(.15,1-(s.rpm-900)/1800));
      set(n.whistle.frequency,1850+boost*2250,.3);set(n.wg,boost*.025*cut,boost?.25:.12);set(n.hiss.g,boost*.05,.2);
      set(n.skid.g,s.dirt?0:s.slip*.5);set(n.skid2.g,s.dirt?0:s.slip*.3);set(n.skid.f,950+s.slip*450);
      set(n.dirt.g,s.dirt?Math.min(.6,s.speed/40+s.slip*.3):0);set(n.dirt.f,300+Math.random()*500,.02);
      set(n.wind.g,Math.max(0,Math.min(.3,(s.speed*3.6-90)/350)));set(n.cab.frequency,s.cockpit?1900:18000,.1)}
  };
})();
