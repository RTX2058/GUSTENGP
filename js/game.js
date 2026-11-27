
function startGame(A,onReady){
const D=A.track;
const b2a=(s,T)=>{const bin=atob(s),n=bin.length,u=new Uint8Array(n);for(let i=0;i<n;i++)u[i]=bin.charCodeAt(i);return new T(u.buffer)};
const h2f=h=>{const s=(h&0x8000)?-1:1,e=(h>>10)&31,f=h&1023;if(!e)return s*Math.pow(2,-14)*(f/1024);if(e==31)return f?NaN:s*Infinity;return s*Math.pow(2,e-15)*(1+f/1024)};
const MOBILE=matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad/i.test(navigator.userAgent);
const cv=document.getElementById('c');
const R=new THREE.WebGLRenderer({canvas:cv,antialias:!MOBILE,powerPreference:'high-performance'});
const DPR_MAX=Math.min(devicePixelRatio,MOBILE?1.35:2),DPR_MIN=MOBILE?.6:.75;
let DPR=DPR_MAX;R.setPixelRatio(DPR);R.outputEncoding=THREE.sRGBEncoding;
R.shadowMap.enabled=true;R.shadowMap.type=MOBILE?THREE.PCFShadowMap:THREE.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
const S=new THREE.Scene();S.background=new THREE.Color(0x9ec3e6);
const cam=new THREE.PerspectiveCamera(58,1,0.1,40000);
// cahaya alami: langit biru lembut + matahari hangat yang memberi bayangan (hanya area kecil di sekitar motor → ringan)
const amb=new THREE.HemisphereLight(0xd6e6ff,0x5a5446,.68);S.add(amb);
const SUN_DIR=new THREE.Vector3(.85,1.05,.75).normalize();             // matahari sore ±40° → bayangan memanjang
const SH_U=new THREE.Vector3(0,1,0).cross(SUN_DIR).normalize(),SH_V=new THREE.Vector3().crossVectors(SUN_DIR,SH_U).normalize();
const sun=new THREE.DirectionalLight(0xffeccc,1.65);sun.position.copy(SUN_DIR).multiplyScalar(40);S.add(sun);S.add(sun.target);
sun.castShadow=true;sun.shadow.mapSize.set(MOBILE?1024:2048,MOBILE?1024:2048);
{const sc=sun.shadow.camera;sc.left=-5;sc.right=5;sc.top=5;sc.bottom=-5;sc.near=10;sc.far=80;sc.updateProjectionMatrix()}
sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;
const grp=new THREE.Group();S.add(grp);
const loader=new THREE.TextureLoader();
const texs=D.t.map(u=>{const t=loader.load(u);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=MOBILE?4:8;return t});
const layers=[];
D.m.forEach(m=>{
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.BufferAttribute(b2a(m.P,Float32Array),3));
 g.setAttribute('normal',new THREE.BufferAttribute(b2a(m.N,Int8Array),3,true));
 const uh=b2a(m.U,Uint16Array),uf=new Float32Array(uh.length);for(let i=0;i<uh.length;i++)uf[i]=h2f(uh[i]);
 g.setAttribute('uv',new THREE.BufferAttribute(uf,2));
 g.setIndex(new THREE.BufferAttribute(b2a(m.I,m.i32?Uint32Array:Uint16Array),1));
 const isSky=m.name==='skybox';
 const col=m.col?new THREE.Color(m.col[0],m.col[1],m.col[2]):new THREE.Color(0xffffff);
 const o={map:m.tex>=0?texs[m.tex]:null,color:col,side:THREE.DoubleSide};
 let mt;
 if(isSky){mt=new THREE.MeshBasicMaterial({...o,fog:false,depthWrite:false});}
 else{mt=new THREE.MeshStandardMaterial({...o,roughness:Math.min(1,m.rough||.8),metalness:0});if(m.alpha){mt.alphaTest=.5;mt.transparent=false}}
 const mesh=new THREE.Mesh(g,mt);mesh.frustumCulled=isSky?false:true;if(isSky)mesh.renderOrder=-1;else if(!m.alpha&&!/alpha/i.test(m.name))mesh.receiveShadow=true;   // permukaan menerima bayangan
 grp.add(mesh);layers.push({name:m.name,mesh});
});
// figur pembalap yang sudah ada (tidak diubah)
const fp=new THREE.Group();S.add(fp);
{const u={buffer:A.rider};
 const _cib=window.createImageBitmap;try{window.createImageBitmap=undefined}catch(e){}
 new THREE.GLTFLoader().parse(u.buffer,'',gl=>{const m=gl.scene;m.traverse(o=>{if(o.isMesh)o.frustumCulled=false});fp.add(m)},er=>console.warn(er));
 try{window.createImageBitmap=_cib}catch(e){}}
fp.position.set(94.1,0.105,98.9);fp.rotation.y=0.6;

// ===== motor + pembalap, skala 1:1 (1 unit = 1 m, sama dengan mobil di paddock ±4,5 × 1,76 m) =====
const mb=new THREE.Group();S.add(mb);
const BK=makeBike(mb,A.bike,A.rider);
mb.traverse(o=>{if(o.isMesh)o.castShadow=true});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),D2R=Math.PI/180,G9=9.81;
// ===== peta permukaan: ketinggian berlapis (jembatan/atap) + dinding, dibangun sekali saat dimuat =====
const GRID=(function(){
  // permukaan = segitiga asli (tinggi presisi, tanpa interpolasi kotak) · pembatas = segmen tegak; keduanya di hash 4 m
  const CS=4,key=(i,j)=>i*8192+j,skip=/skybox|ALPHAa|alpha_001|Material__118|Material__176/;
  const TS=[],TMAP=new Map(),WS=[],WMAP=new Map();
  const put=(M,id,x0,x1,z0,z1,m)=>{const i0=Math.floor((x0-m)/CS),i1=Math.floor((x1+m)/CS),j0=Math.floor((z0-m)/CS),j1=Math.floor((z1+m)/CS);
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=key(i,j);let a=M.get(k);if(!a)M.set(k,a=[]);a.push(id)}};
  const isFenceUV=(Uv,ia,ib,ic)=>{const cu=((Uv[ia*2]+Uv[ib*2]+Uv[ic*2])/3%1+1)%1,cr=1-((Uv[ia*2+1]+Uv[ib*2+1]+Uv[ic*2+1])/3%1+1)%1;
    return (cu>=.49&&cr>=.17)||cr>=.93};                                  // atlas pagar: kanan = pagar/pembatas, kiri = pohon (tembus)
  const A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),e1=new THREE.Vector3(),e2=new THREE.Vector3(),n=new THREE.Vector3();
  const addWall=()=>{const ylo=Math.min(A.y,B.y,C.y),yhi=Math.max(A.y,B.y,C.y);if(yhi-ylo<.1)return;
    let P1=A,P2=B,best=-1;for(const [U,W] of [[A,B],[B,C],[C,A]]){const d=(W.x-U.x)**2+(W.z-U.z)**2;if(d>best){best=d;P1=U;P2=W}}
    if(best<1e-4)return;const id=WS.length/6;WS.push(P1.x,P1.z,P2.x,P2.z,ylo,yhi);
    put(WMAP,id,Math.min(P1.x,P2.x),Math.max(P1.x,P2.x),Math.min(P1.z,P2.z),Math.max(P1.z,P2.z),.6)};
  const addFloor=()=>{const d=(B.z-C.z)*(A.x-C.x)+(C.x-B.x)*(A.z-C.z);if(Math.abs(d)<1e-7)return;const id=TS.length/12;
    n.normalize();if(n.y<0)n.negate();
    TS.push(A.x,A.y,A.z,B.x,B.y,B.z,C.x,C.y,C.z,n.x,n.y,n.z);
    put(TMAP,id,Math.min(A.x,B.x,C.x),Math.max(A.x,B.x,C.x),Math.min(A.z,B.z,C.z),Math.max(A.z,B.z,C.z),.05)};
  for(const l of layers){const fence=/ALPHAa|alpha_001/.test(l.name);if(skip.test(l.name)&&!fence)continue;
    const g=l.mesh.geometry,P=g.attributes.position.array,I=g.index.array,Uv=g.attributes.uv.array;
    for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;
      A.set(P[a],P[a+1],P[a+2]);B.set(P[b],P[b+1],P[b+2]);C.set(P[c],P[c+1],P[c+2]);
      n.crossVectors(e1.subVectors(B,A),e2.subVectors(C,A));const len=n.length();if(len<1e-9)continue;const ny=Math.abs(n.y)/len;
      if(fence){if(ny<.5&&isFenceUV(Uv,I[t],I[t+1],I[t+2]))addWall();continue}
      if(ny>.7)addFloor();else addWall()}}                       // lereng >45° = dinding
  const TSA=new Float32Array(TS);let WSA=new Float32Array(WS);TS.length=WS.length=0;
  // permukaan tertinggi yang ≤ y+0,5 (jembatan/atap di atas diabaikan); last = indeks segitiga terpilih
  let last=-1;
  function query(x,z,y,tol){const a=TMAP.get(key(Math.floor(x/CS),Math.floor(z/CS)));if(!a)return null;let best=null,bi=-1,lo=null,li=-1;
    for(let q=0;q<a.length;q++){const o=a[q]*12,ax=TSA[o],az=TSA[o+2],bx=TSA[o+3],bz=TSA[o+5],cx=TSA[o+6],cz=TSA[o+8];
      const d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz),w1=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d,w2=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d,w3=1-w1-w2;
      if(w1<-tol||w2<-tol||w3<-tol)continue;const h=w1*TSA[o+1]+w2*TSA[o+4]+w3*TSA[o+7];
      if(h<=y+.5){if(best===null||h>best){best=h;bi=a[q]}}else if(lo===null||h<lo){lo=h;li=a[q]}}
    if(best===null&&lo!==null&&lo<y+1.2&&tol>0){best=lo;bi=li}            // anak tangga kecil di celah sambungan
    last=bi;return best}
  function height(x,z,y){let h=query(x,z,y,1e-4);if(h===null)h=query(x,z,y,.03);return h}
  function normal(x,z,y,out){const h=height(x,z,y);if(h===null||last<0)return out.set(0,1,0);const o=last*12;return out.set(TSA[o+9],TSA[o+10],TSA[o+11])}
  // lingkaran (cx,cz,r) vs pembatas setinggi badan motor [y+.3, y+1.35] → dorongan keluar terdalam (kerb < 30 cm bisa dilindas)
  const res={nx:0,nz:0,d:0};
  function collide(cx,cz,y,r){const a=WMAP.get(key(Math.floor(cx/CS),Math.floor(cz/CS)));res.d=0;if(!a)return res;
    for(let q=0;q<a.length;q++){const o=a[q]*6;if(WSA[o+5]<y+.3||WSA[o+4]>y+1.35)continue;
      const x1=WSA[o],z1=WSA[o+1],dx=WSA[o+2]-x1,dz=WSA[o+3]-z1,L2=dx*dx+dz*dz;
      let t=((cx-x1)*dx+(cz-z1)*dz)/L2;t=t<0?0:t>1?1:t;const qx=cx-(x1+dx*t),qz=cz-(z1+dz*t),d2=qx*qx+qz*qz;
      if(d2>=r*r)continue;const d=Math.sqrt(d2),pen=r-d;if(pen<=res.d)continue;
      let nx,nz;const l=Math.sqrt(L2);
      if(d>1e-5&&t>0&&t<1){nx=qx/d;nz=qz/d}
      else{nx=-dz/l;nz=dx/l;if(nx*qx+nz*qz<0){nx=-nx;nz=-nz}}            // di ujung/sambungan segmen: pakai normal permukaan (tidak memantul miring di sambungan)
      res.d=pen;res.nx=nx;res.nz=nz}
    return res}
  // tambah pembatas baru (menutup celah pit) setelah dimuat
  function addSegs(L){const n0=WSA.length/6,A2=new Float32Array(WSA.length+L.length);A2.set(WSA);A2.set(L,WSA.length);WSA=A2;
    for(let i=0;i<L.length/6;i++){const o=i*6;put(WMAP,n0+i,Math.min(L[o],L[o+2]),Math.max(L[o],L[o+2]),Math.min(L[o+1],L[o+3]),Math.max(L[o+1],L[o+3]),.6)}}
  // sinar kamera (x0,z0)→(x1,z1): fraksi pertama yang mengenai dinding setinggi [ylo,yhi]; 1 = bebas
  function ray(x0,z0,x1,z1,ylo,yhi){let best=1;const seen=new Set(),dx=x1-x0,dz=z1-z0,L=Math.hypot(dx,dz),n=Math.max(1,Math.ceil(L/2));
    for(let k=0;k<=n;k++){const a=WMAP.get(key(Math.floor((x0+dx*k/n)/CS),Math.floor((z0+dz*k/n)/CS)));if(!a)continue;
      for(let q=0;q<a.length;q++){const id=a[q];if(seen.has(id))continue;seen.add(id);const o=id*6;if(WSA[o+5]<ylo||WSA[o+4]>yhi)continue;
        const ex=WSA[o+2]-WSA[o],ez=WSA[o+3]-WSA[o+1],den=dx*ez-dz*ex;if(Math.abs(den)<1e-9)continue;
        const t=((WSA[o]-x0)*ez-(WSA[o+1]-z0)*ex)/den,u=((WSA[o]-x0)*dz-(WSA[o+1]-z0)*dx)/den;if(t>0&&t<best&&u>=0&&u<=1)best=t}}
    return best}
  function near(x,z,r){const a=WMAP.get(key(Math.floor(x/CS),Math.floor(z/CS)))||[],o=[];for(const id of a){const q=id*6,x1=WSA[q],z1=WSA[q+1],x2=WSA[q+2],z2=WSA[q+3],dx=x2-x1,dz=z2-z1,L2=dx*dx+dz*dz;let t=((x-x1)*dx+(z-z1)*dz)/L2;t=Math.max(0,Math.min(1,t));const d=Math.hypot(x-x1-dx*t,z-z1-dz*t);if(d<r)o.push([+d.toFixed(2),+Math.sqrt(L2).toFixed(2),+(Math.atan2(dz,dx)*57.3).toFixed(1),+WSA[q+4].toFixed(2),+WSA[q+5].toFixed(2)])}return o}
  return {height,normal,collide,addSegs,ray,near,nWalls:()=>WSA.length/6,nFloor:TSA.length/12}})();
// ===== keadaan & mesin =====
const ENG={P:78000,M:185,CdA:.29,Crr:.016,aGrip:9.6,brake:9.6,VLIM:250/3.6},GEAR_V=[0,62,102,142,182,222,252].map(k=>k/3.6);
const START={x:207,z:-361.5};
const newSim=()=>({x:START.x,z:START.z,psi:0,y:0,v:0,a:0,aS:0,th:0,br:0,gear:1,shiftT:0,clutch:0,phi:0,phiV:0,tp:0,tpV:0,t:0,steer:0,
  n:new THREE.Vector3(0,1,0),xf:0,vf:0,xr:0,vr:0,dist:0,fd:1,pw:0,pwV:0,rpm:.12,skid:0,bank:0,hit:0,impact:0,scrape:0,stand:0,standOn:0,smoke:0,launchT:0});
const SIM=newSim();
{const a=Math.atan2(START.z+1.56,START.x-5.12);SIM.psi=Math.PI/2-a;   // menghadap searah lintasan
 SIM.y=GRID.height(START.x,START.z,-1.7)??-1.74}
// ===== input: keyboard + tombol sentuh (multi-jari, tanpa delay) =====
const IN={gas:0,brk:0,steer:0,stand:0};
const keys={};
const TB={gas:0,brk:0,steer:0,stand:0};
// --- semua jari/mouse dicatat di satu tempat → tombol tidak bisa "lengket" walau event pointerup hilang (iOS/Android)
const PTR=new Map(),elGas=document.getElementById('bGas'),elBrk=document.getElementById('bBrk'),elStand=document.getElementById('bStand'),
  pad=document.getElementById('steer'),knob=document.getElementById('knob');
let padOrder=0;
function sync(){let g=0,b=0,st=null,ord=-1;
  for(const p of PTR.values()){if(p.ctl==='gas')g=1;else if(p.ctl==='brk')b=1;else if(p.ctl==='pad'&&p.o>ord){ord=p.o;st=p}}   // pad: jari terakhir yang menyentuh menang
  TB.gas=g;TB.brk=b;elGas.classList.toggle('on',!!g);elBrk.classList.toggle('on',!!b);
  if(st){const r=pad.getBoundingClientRect(),R0=window.ROT,cx=R0?r.top+r.height/2:r.left+r.width/2,w=R0?r.height:r.width,px=R0?st.y:st.x;   // diukur dalam koordinat game (bisa diputar 90°)
    const u=clamp((px-cx)/(w*.4),-1,1);
    TB.steer=-Math.sign(u)*Math.pow(Math.abs(u),1.25);knob.style.transform=`translateX(${(u*w*.36).toFixed(1)}px)`;
    pad.classList.toggle('l',u<-.15);pad.classList.toggle('r',u>.15)}
  else if(TB.steer!==0||pad.classList.contains('l')||pad.classList.contains('r')){TB.steer=0;knob.style.transform='';pad.classList.remove('l','r')}}
function release(id){if(PTR.delete(id))sync()}
function releaseAll(){PTR.clear();for(const k in keys)keys[k]=0;sync()}
function bindCtl(el,ctl){
  el.addEventListener('pointerdown',e=>{e.preventDefault();ENGS.init();try{el.setPointerCapture(e.pointerId)}catch(_){}
    PTR.set(e.pointerId,{ctl,x:e.clientX,y:e.clientY,o:++padOrder,type:e.pointerType,btn:e.buttons});sync();
    if(ctl!=='pad'&&navigator.vibrate)navigator.vibrate(6)});
  el.addEventListener('contextmenu',e=>e.preventDefault())}
bindCtl(elGas,'gas');bindCtl(elBrk,'brk');bindCtl(pad,'pad');
// BERDIRI: tekan sekali = berdiri, tekan lagi = duduk (tidak perlu jari ketiga ditahan)
function toggleStand(){TB.stand=TB.stand?0:1;elStand.classList.toggle('on',!!TB.stand);elStand.setAttribute('aria-pressed',TB.stand?'true':'false')}
elStand.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();ENGS.init();toggleStand();if(navigator.vibrate)navigator.vibrate(10)});
elStand.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('pointermove',e=>{const p=PTR.get(e.pointerId);if(!p)return;p.x=e.clientX;p.y=e.clientY;p.btn=e.buttons;if(p.ctl==='pad')sync()},{capture:true,passive:true});
for(const ev of ['pointerup','pointercancel'])addEventListener(ev,e=>release(e.pointerId),{capture:true});
// cek silang dengan daftar sentuhan asli: jari yang sudah tidak ada di layar → dilepas
function touchCheck(e){const T=e.touches;let ch=false;
  for(const [id,p] of PTR){if(p.type!=='touch')continue;let ok=false;
    for(let i=0;i<T.length;i++){if(Math.hypot(T[i].clientX-p.x,T[i].clientY-p.y)<70){ok=true;break}}
    if(!ok){PTR.delete(id);ch=true}}
  if(ch)sync()}
for(const ev of ['touchend','touchcancel'])addEventListener(ev,touchCheck,{capture:true,passive:true});
addEventListener('blur',releaseAll);addEventListener('pagehide',releaseAll);document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseAll()});
addEventListener('keydown',e=>{ENGS.init();const k=e.key.toLowerCase();if(k==='e'&&!e.repeat)toggleStand();keys[k]=1;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault()});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0});
function readInput(){
  // validasi tiap frame: mouse yang tombolnya sudah tidak ditekan → lepas
  for(const [id,p] of PTR)if(p.type==='mouse'&&p.btn===0){PTR.delete(id);sync()}
  let gas=TB.gas,brk=TB.brk,steer=TB.steer;
  if(keys.w||keys.arrowup)gas=1;if(keys.s||keys.arrowdown||keys[' '])brk=1;
  if(keys.a||keys.arrowleft)steer+=1;if(keys.d||keys.arrowright)steer-=1;
  IN.gas=gas;IN.brk=brk;IN.steer=clamp(steer,-1,1);IN.stand=TB.stand}
// ===== jejak ban hitam saat pengereman keras =====
const SKID=(function(){const N=1400,pos=new Float32Array(N*4*3),idx=new Uint32Array(N*6);
  for(let i=0;i<N;i++){const v=i*4;idx.set([v,v+1,v+2,v+1,v+3,v+2],i*6)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));g.setIndex(new THREE.BufferAttribute(idx,1));
  const m=new THREE.MeshBasicMaterial({color:0x070707,transparent:true,opacity:.75,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=2;S.add(mesh);
  let head=0;const last={f:null,r:null},tmpL=new THREE.Vector3();
  function seg(key,p,dir,n,w){const L=last[key];
    if(L){tmpL.crossVectors(n,dir).normalize().multiplyScalar(w/2);const o=head*12;
      const a=[L.p.x+L.s.x,L.p.y+L.s.y,L.p.z+L.s.z],b=[L.p.x-L.s.x,L.p.y-L.s.y,L.p.z-L.s.z],
            c=[p.x+tmpL.x,p.y+tmpL.y,p.z+tmpL.z],d=[p.x-tmpL.x,p.y-tmpL.y,p.z-tmpL.z];
      pos.set(a,o);pos.set(b,o+3);pos.set(c,o+6);pos.set(d,o+9);head=(head+1)%N;g.attributes.position.needsUpdate=true}
    else tmpL.crossVectors(n,dir).normalize().multiplyScalar(w/2);
    last[key]={p:p.clone(),s:tmpL.clone()}}
  return {clear(){pos.fill(0);g.attributes.position.needsUpdate=true;head=0;for(const k in last)last[k]=null},add(key,p,dir,n,w,on){if(!on){last[key]=null;return}const L=last[key];if(L&&L.p.distanceToSquared(p)<.09)return;seg(key,p,dir,n,w)}}})();
// ===== fisika =====
const fwd=new THREE.Vector3(),left=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),tmp=new THREE.Vector3(),fS=new THREE.Vector3();
// kendaraan: pemain & bot memakai fungsi fisika yang SAMA (mesin, gigi, traksi, rebah, tabrakan)
const PL={id:'p',s:SIM,IN,fwd,left,mb,BK,draft:0,hold:false};
function step(dt,V){V=V||PL;const s=V.s,IN=V.IN,fwd=V.fwd,left=V.left,BK=V.BK;s.t+=dt;
  // --- gas / rem / gigi: tenaga besar, traksi ±1g, respons instan
  const launch=s.gear<=2&&s.v<GEAR_V[1]*.55;                           // kopling slip saat start → mesin langsung teriak
  const aMax=Math.min(ENG.aGrip,ENG.P/(ENG.M*Math.max(s.v,4)));
  const aero=.5*1.2*ENG.CdA*s.v*s.v/ENG.M*(1-.32*(V.draft||0)),roll=ENG.Crr*G9,drag=s.v>.02?aero+roll+(s.th<.05?1.1:0):0;
  let thC=IN.gas,brC=IN.brk;if(brC>.5)thC*=.15;if(s.shiftT>0){s.shiftT-=dt;thC*=.08}   // rem mengalahkan gas
  s.clutch=s.shiftT>0?1:Math.max(0,s.clutch-dt*8);
  s.th+=(thC-s.th)*Math.min(1,dt*22);s.br+=(brC-s.br)*Math.min(1,dt*28);
  if(s.gear<6&&s.v>GEAR_V[s.gear]*.94&&s.th>.3){s.gear++;s.shiftT=.09}
  if(s.gear>1&&s.v<GEAR_V[s.gear-1]*.6)s.gear--;
  // gravitasi di tanjakan/turunan (banking)
  fS.copy(fwd).addScaledVector(s.n,-fwd.dot(s.n)).normalize();const aSlope=-G9*fS.y;
  s.a=s.th*aMax-s.br*ENG.brake*(s.v>.3?1:0)-drag+aSlope*(s.v>.3||s.th>.1?1:0);
  s.v=clamp(s.v+s.a*dt,0,ENG.VLIM*(1+.04*(V.draft||0)));if(V.hold){s.v=0;s.a=0}   // ditahan di grid sampai lampu padamif(s.v===0)s.a=Math.max(0,s.a);s.aS+=(s.a-s.aS)*Math.min(1,dt*6);
  const v=s.v;
  s.rpm=v<.3&&s.th<.05?.01:clamp(launch?Math.max(.55*s.th,v/GEAR_V[s.gear]):.25+.75*v/GEAR_V[s.gear],0,1);
  // --- kemudi manual: setang → rebah → laju belok = g·tanφ/v. Tanpa input → lurus.
  const back=IN.steer===0||IN.steer*s.steer<0;                       // lepas / ganti arah → setang kembali cepat, tidak terasa lengket
  s.steer+=(IN.steer-s.steer)*Math.min(1,dt*(back?18:11));
  // berdiri di footstep: transisi halus ±0,45 dtk
  s.stand+=((IN.stand?1:0)-s.stand)*Math.min(1,dt*4.5);
  const maxLean=52*(1-Math.exp(-v/12));
  const fdT=(v<.7&&!IN.gas)?1:0;s.fd+=(fdT-s.fd)*Math.min(1,dt*(fdT?2.4:5));
  const phiT=s.steer*maxLean*(s.pw>2?.25:1)+9*s.fd;
  s.phiV+=(85*(phiT-s.phi)-16.5*s.phiV)*dt;s.phi+=s.phiV*dt;          // rebah terhadap vertikal dunia (+ kiri)
  const phiTurn=s.phi-9*s.fd;
  const yaw=v>2.5?G9*Math.tan(phiTurn*D2R)/v:s.steer*(v<1.2?(IN.gas||s.hit>0?1:0):v*.42);   // pelan/tertahan: bisa diputar di tempat
  s.psi+=yaw*dt;
  fwd.set(Math.cos(s.psi),0,-Math.sin(s.psi));left.crossVectors(up,fwd).normalize();
  // --- gerak + tabrakan pembatas (dipecah per ≤25 cm supaya tidak tembus walau 250 km/jam)
  const travel=v*dt,nSub=Math.max(1,Math.ceil(travel/.25));let imp=0,scr=0;
  for(let q=0;q<nSub;q++){const st=travel/nSub,nx=s.x+fwd.x*st,nz=s.z+fwd.z*st,ny=GRID.height(nx,nz,s.y);
    if(ny!==null&&ny<s.y+.52){s.x=nx;s.z=nz;s.y+=(ny-s.y)*Math.min(1,dt*25)}
    else if(v>.2){s.v*=.4;imp=Math.max(imp,.6)}                         // keluar peta / anak tangga tinggi
    // tiga lingkaran sepanjang motor (ban belakang, tengah, ban depan), r = setengah lebar motor+pembalap
    for(let it=0;it<2;it++)for(let c=0;c<3;c++){const off=c===0?-.6:c===1?0:.62,r=c===1?.36:.3;
      const R2=GRID.collide(s.x+fwd.x*off,s.z+fwd.z*off,s.y,r);if(!R2.d)continue;
      s.x+=R2.nx*(R2.d+.002);s.z+=R2.nz*(R2.d+.002);
      const fn=fwd.x*R2.nx+fwd.z*R2.nz;                                  // <0 → bergerak menuju pembatas
      if(fn<-.02&&s.v>.05){const k=-fn;
        const tx=fwd.x-R2.nx*fn,tz=fwd.z-R2.nz*fn,tl=Math.hypot(tx,tz),dpsi=tl>.05?Math.atan2(Math.sin(Math.atan2(-tz,tx)-s.psi),Math.cos(Math.atan2(-tz,tx)-s.psi)):0;
        if(k>.55&&s.v>7){imp=Math.max(imp,clamp(s.v/25,.5,1));s.v*=.22;s.psi+=dpsi*.35}   // tabrakan keras: terpental, kehilangan laju
        else{s.psi+=dpsi*(k<.8?1:.5);                                     // menyerempet: belok mengikuti pembatas
          s.v*=Math.sqrt(Math.max(0,1-k*k))*(1-.3*k);imp=Math.max(imp,k*clamp(s.v/20,0,1)*.6);scr=Math.max(scr,clamp(s.v/12,0,1))}
        fwd.set(Math.cos(s.psi),0,-Math.sin(s.psi));left.crossVectors(up,fwd).normalize()}
      else if(s.v>2)scr=Math.max(scr,.35*clamp(s.v/12,0,1))}}
  s.dist+=s.v*dt;
  if(imp>.05){s.hit=Math.max(s.hit,imp);s.vf+=.3*imp;s.phiV+=(Math.random()-.5)*60*imp;if(imp>.3)s.impact=Math.max(s.impact||0,imp)}
  s.scrape=scr;
  s.hit=Math.max(0,s.hit-dt*3);
  GRID.normal(s.x,s.z,s.y,tmp);s.n.lerp(tmp,Math.min(1,dt*10)).normalize();
  s.bank=Math.asin(clamp(s.n.dot(left),-1,1))/D2R;
  // --- angkat roda depan otomatis: hanya saat gas penuh, gigi rendah, akselerasi besar
  let pT=(s.th>.85&&s.gear<=2&&s.shiftT<=0&&v<24)?clamp((s.a-6.2)*6,0,18):0;
  // berdiri + gas → standing (roda depan naik & ditahan), memudar di atas ±130 km/jam; lepas gas → turun pelan
  if(s.stand>.5&&v>1.5)pT=Math.max(pT,32*s.stand*clamp(IN.gas*1.15,0,1)*(s.shiftT>0?.93:1)*clamp((v-1.5)/3,0,1)*clamp((36-v)/8,0,1)-(s.br>.2?40:0));
  s.pwV+=(42*(pT-s.pw)-9*s.pwV)*dt;s.pw+=s.pwV*dt;
  if(s.pw<0){if(s.pwV<-6)s.vf+=-s.pwV*D2R*1.3*.5;s.pw=0;s.pwV=0}
  // --- suspensi depan/belakang: dive saat rem, squat saat gas, aspal bergelombang, mendarat
  const air=s.pw>.5,bump=.0015*Math.sin(s.dist*3.7)+.0008*Math.sin(s.dist*9.1);
  s.vf+=(110*((air?-.03:-s.aS*.0045)+(air?0:bump)-s.xf)-9*s.vf)*dt;s.xf=clamp(s.xf+s.vf*dt,-.04,.065);
  s.vr+=(110*(s.aS*.004+bump-s.xr)-9*s.vr)*dt;s.xr=clamp(s.xr+s.vr*dt,-.04,.06);
  // --- tubuh: inersia gas/rem
  const tpT=clamp(-s.aS*1.1+(s.br*v>1?s.br*3:0),-7,7);s.tpV+=(49*(tpT-s.tp)-7*s.tpV)*dt;s.tp+=s.tpV*dt;
  // --- jejak ban: rem keras di atas ±15 km/jam
  // asap ban belakang: hanya saat menggas dari diam (ban spin sebentar), sebanding hentakan gas, hilang saat laju normal
  if((v<.6&&!IN.gas)||V.hold)s.launchT=0;else if(IN.gas&&v<1.2&&s.launchT===0)s.launchT=1e-3;
  if(s.launchT>0){s.launchT+=dt;const k=s.launchT<1.6?clamp(s.th*1.1,0,1)*clamp(1-v/11,0,1)*clamp(1-(s.launchT-.9)/.7,0,1):0;s.smoke=k;if(s.launchT>1.6||v>11)s.launchT=-1}
  else s.smoke=Math.max(0,s.smoke-dt*4);
  s.skid=(s.br>.55&&v>4)?clamp((s.br-.55)/.45,0,1)*clamp((v-4)/5,0,1):0;
  // --- roda
  for(const k in BK.W){const w=BK.W[k];w.rot+=Math.min(v/w.R+(k==='rear'?s.smoke*26:0),48)*dt*(k==='rear'&&s.skid>.6?.15:1);w.grp.rotation.z=w.rot}
}
// lampu rem: glow tambahan
const brakeGlow=(function(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,70,70,1)');g.addColorStop(.3,'rgba(255,20,30,.6)');g.addColorStop(1,'rgba(255,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:.08}));
  sp.position.set(.874,.765,0);sp.scale.set(.3,.22,1);return sp})();
PL.glow=brakeGlow;BK.chassis.add(brakeGlow);
// ===== BOT: motor & pembalap yang sama persis, hanya warna (motor biru, outfit full hitam) =====
const mbB=new THREE.Group();S.add(mbB);mbB.visible=false;
const BKB=makeBike(mbB,A.bike,A.rider,{bot:true});mbB.traverse(o=>{if(o.isMesh)o.castShadow=true});
const BOT={id:'b',s:newSim(),IN:{gas:0,brk:0,steer:0,stand:0},fwd:new THREE.Vector3(1,0,0),left:new THREE.Vector3(0,0,-1),mb:mbB,BK:BKB,draft:0,hold:false,glow:brakeGlow.clone(),active:false};
BOT.glow.material=brakeGlow.material.clone();BKB.chassis.add(BOT.glow);
const bx=new THREE.Vector3(),by=new THREE.Vector3(),bz=new THREE.Vector3(),M4=new THREE.Matrix4(),cp=new THREE.Vector3();
function place(V){V=V||PL;const s=V.s,IN=V.IN,fwd=V.fwd,mb=V.mb,BK=V.BK,brakeGlow=V.glow;
  mb.position.set(s.x,s.y,s.z);
  by.copy(s.n);bx.copy(fwd).negate();bx.addScaledVector(by,-bx.dot(by)).normalize();bz.crossVectors(bx,by).normalize();
  mb.quaternion.setFromRotationMatrix(M4.makeBasis(bx,by,bz));
  BK.root.rotation.x=(s.phi-s.bank)*D2R;                               // rebah relatif permukaan (banking)
  BK.pitch.rotation.z=-s.pw*D2R;                                        // roda depan terangkat
  BK.chassis.rotation.z=(s.xf-s.xr)/1.3;BK.chassis.position.y=-(s.xf+s.xr)/2;
  // lampu rem: langsung mengikuti tombol rem
  const on=IN.brk?1:0,lamp=BK.lamp();
  if(lamp){lamp.emissiveIntensity=on?5.5:.45;lamp.emissive.setHex(on?0xff2a2a:0xff1a2a)}
  brakeGlow.material.opacity=on?1:.08;brakeGlow.scale.set(on?.7:.3,on?.45:.22,1);
  // jejak ban (roda depan & belakang)
  mb.updateMatrixWorld();
  cp.set(.6528,0,0).applyMatrix4(mb.matrixWorld);SKID.add(V.id+'r',cp,fwd,s.n,.14,s.skid>0);
  cp.set(-.6528,0,0).applyMatrix4(mb.matrixWorld);SKID.add(V.id+'f',cp,fwd,s.n,.09,s.skid>.5&&s.pw<.5);
  const tuck=16*clamp((s.v-14)/40,0,1);if(V.far)return;               // bot jauh: pose tidak dihitung (hemat CPU)
  if(BK.pose())BK.pose()({k:clamp((s.phi-s.bank-9*s.fd)/45,-1,1),w:s.pw/46,tp:s.tp+tuck,nod:-tuck*.55,breath:Math.sin(s.t*1.7)*.7,
    yaw:s.steer*.3+Math.sin(s.t*.37)*.04,hroll:-(s.phi-s.bank)*D2R*.4,th:s.th,br:s.br,clutch:s.clutch,fd:s.fd,up:0,gy:.33*Math.tan((s.phi-s.bank)*D2R)})}
// ===== kamera: kejar sinematik + orbit bebas (1 jari / mouse) + zoom (cubit / scroll) sampai wajah =====
const C={pos:new THREE.Vector3(),look:new THREE.Vector3(),init:false,roll:0,wpos:new THREE.Vector3(),wlook:new THREE.Vector3()};
const CU={yaw:0,pitch:.3,zoom:1,idle:99,drag:false};                 // offset kamera dari pemain
const cDes=new THREE.Vector3(),lDes=new THREE.Vector3(),wUp=new THREE.Vector3(0,1,0),headP=new THREE.Vector3(),tgt=new THREE.Vector3();
let headBone=null;
(function(){const pts=new Map();let pinch=0,lastTap=0;const ball=document.getElementById('tball');
  const showBall=(x,y,on)=>{if(!ball)return;const g=window.gXY(x,y);ball.style.transform=`translate(${g.x}px,${g.y}px)`;ball.classList.toggle('on',on)};
  cv.addEventListener('pointerdown',e=>{ENGS.init();if(e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();
    try{cv.setPointerCapture(e.pointerId)}catch(_){}pts.set(e.pointerId,{x:e.clientX,y:e.clientY});CU.drag=true;CU.idle=0;cv.classList.add('drag');
    if(e.pointerType!=='mouse')showBall(e.clientX,e.clientY,true);
    const now=performance.now();if(now-lastTap<380&&pts.size===1){CU.yaw=0;CU.pitch=.3;CU.zoom=1}lastTap=now});   // ketuk 2x = reset
  cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const R0=window.ROT,dx=R0?e.clientY-p.y:e.clientX-p.x,dy=R0?p.x-e.clientX:e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;CU.idle=0;
    if(pts.size===1){const k=e.pointerType==='mouse'?.0065:.0085;CU.yaw-=dx*k;CU.pitch=clamp(CU.pitch+dy*k*.8,-.12,1.35);if(e.pointerType!=='mouse')showBall(e.clientX,e.clientY,true)}
    else if(pts.size===2){const a=[...pts.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(pinch)CU.zoom=clamp(CU.zoom*pinch/d,.17,2.6);pinch=d}});
  const end=e=>{pts.delete(e.pointerId);pinch=0;if(!pts.size){CU.drag=false;cv.classList.remove('drag');showBall(e.clientX,e.clientY,false)}};
  for(const ev of ['pointerup','pointercancel'])cv.addEventListener(ev,end);
  cv.addEventListener('wheel',e=>{e.preventDefault();CU.zoom=clamp(CU.zoom*Math.exp(e.deltaY*.0012),.17,2.6);CU.idle=0},{passive:false});
  cv.addEventListener('contextmenu',e=>e.preventDefault())})();
function camera(dt){const s=SIM,v=s.v,base=mb.position;
  // kembali pelan ke belakang pembalap saat melaju kencang & kamera tidak disentuh 4 dtk
  CU.idle+=dt;if(!CU.drag&&CU.idle>4&&v>8){const k=Math.min(1,dt*1.2);CU.yaw+=(Math.atan2(Math.sin(-CU.yaw),Math.cos(-CU.yaw)))*k;CU.pitch+=(.3-CU.pitch)*k;CU.zoom+=(1-CU.zoom)*k}
  if(!headBone){const r=BK.getRider();if(r)r.traverse(o=>{if(!headBone&&/mixamorigHead$/.test(o.name))headBone=o})}
  const spd=clamp((v-8)/55,0,1),spE=spd*spd*(3-2*spd);
  const dist=(3.4+v*.004)*CU.zoom,close=clamp((1.15-CU.zoom)/.85,0,1);         // close=1 → fokus wajah
  // titik fokus: depan motor saat mengejar → kepala pembalap saat zoom dekat / diputar
  tgt.copy(fwd).multiplyScalar((1.6+v*.02)*(1-close)*(1-clamp(Math.abs(CU.yaw)/.8,0,1))).addScaledVector(wUp,.9);
  if(headBone&&close>0){headBone.getWorldPosition(headP).sub(base);tgt.lerp(headP,close)}
  const yaw=CU.yaw,pt=CU.pitch*(1-.4*close)-.09*spE*(1-close);   // makin kencang → kamera makin rendah (aspal terasa melesat)
  tmp.copy(fwd).multiplyScalar(-Math.cos(pt)).addScaledVector(wUp,Math.sin(pt)).applyAxisAngle(wUp,yaw);
  cDes.copy(tgt).addScaledVector(tmp,dist).addScaledVector(left,-s.steer*.35*(1-close));
  lDes.copy(tgt);
  if(!C.init){C.pos.copy(cDes);C.look.copy(lDes);C.init=true}
  const kp=CU.drag?1-Math.exp(-dt*14):1-Math.exp(-dt*4.5);
  C.pos.lerp(cDes,kp);C.look.lerp(lDes,1-Math.exp(-dt*9));
  C.wpos.copy(base).add(C.pos);C.wlook.copy(base).add(C.look);
  // kamera tidak menembus tembok/pagar: tarik maju sampai sebelum dinding pertama di antara pembalap & kamera
  {const lx=base.x,lz=base.z,ly=base.y+.9,yl=Math.min(ly,C.wpos.y)-.3,yh=Math.max(ly,C.wpos.y)+.3,t=GRID.ray(lx,lz,C.wpos.x,C.wpos.z,yl,yh),L=Math.hypot(C.wpos.x-lx,C.wpos.z-lz);
   const want=t<1?Math.max(.12,t-.3/Math.max(L,.3)):1;C.clip=C.clip===undefined?want:want<C.clip?want:C.clip+(want-C.clip)*Math.min(1,dt*2.5);
   if(C.clip<.999){C.wpos.x=lx+(C.wpos.x-lx)*C.clip;C.wpos.z=lz+(C.wpos.z-lz)*C.clip;C.wpos.y=ly+(C.wpos.y-ly)*Math.max(C.clip,.5)}}
  const gh=GRID.height(C.wpos.x,C.wpos.z,C.wpos.y-1);if(gh!==null&&C.wpos.y<gh+.35)C.wpos.y=gh+.35;
  const shake=(.0004+.011*spE*spE+s.hit*.05)*(1-close)*(v>3||s.hit>0?1:0);   // getaran bertahap: halus → kuat di 200+ km/jam
  cam.position.copy(C.wpos);if(shake)cam.position.add(tmp.set(Math.sin(s.t*29)*shake,Math.sin(s.t*23+1)*shake,Math.sin(s.t*31+2)*shake));
  C.roll+=((-(s.phi-s.bank)*.22*(1-close))*D2R-C.roll)*Math.min(1,dt*3);
  cam.up.copy(wUp).applyAxisAngle(fwd,C.roll);cam.lookAt(C.wlook);
  const f=55+17*spE*(1-close)-8*close;if(Math.abs(f-cam.fov)>.05){cam.fov+=(f-cam.fov)*Math.min(1,dt*3);cam.updateProjectionMatrix()}}
// ===== dashboard: speedometer + RPM (langsung dari simulasi) =====
const DASH=(function(){const ns='http://www.w3.org/2000/svg',svg=document.getElementById('gsvg'),MAXK=260,A0=-225,SW=270;
  const pol=(a,r)=>[100+r*Math.cos(a*Math.PI/180),100+r*Math.sin(a*Math.PI/180)];
  const arc=(a0,a1,r)=>{const [x0,y0]=pol(a0,r),[x1,y1]=pol(a1,r);return `M${x0} ${y0}A${r} ${r} 0 ${a1-a0>180?1:0} 1 ${x1} ${y1}`};
  const el=(t,at)=>{const e=document.createElementNS(ns,t);for(const k in at)e.setAttribute(k,at[k]);svg.appendChild(e);return e};
  el('path',{d:arc(A0,A0+SW,90),stroke:'rgba(255,255,255,.14)','stroke-width':9,fill:'none','stroke-linecap':'round'});
  el('path',{d:arc(A0+SW*.83,A0+SW,90),stroke:'rgba(255,59,78,.35)','stroke-width':9,fill:'none'});          // zona merah RPM
  const rpmArc=el('path',{d:arc(A0,A0+SW,90),stroke:'#2ee6a6','stroke-width':9,fill:'none','stroke-linecap':'round'});
  const RL=2*Math.PI*90*SW/360;rpmArc.setAttribute('stroke-dasharray',`0 ${RL}`);
  for(let k=0;k<=MAXK;k+=10){const a=A0+SW*k/MAXK,big=k%40===0,[x0,y0]=pol(a,big?70:75),[x1,y1]=pol(a,81);
    el('line',{x1:x0,y1:y0,x2:x1,y2:y1,stroke:k>=240?'#ff3b4e':'rgba(255,255,255,.75)','stroke-width':big?2.4:1.2});
    if(big){const [tx,ty]=pol(a,58);const t=el('text',{x:tx,y:ty+4,'text-anchor':'middle','font-size':11,fill:'rgba(255,255,255,.85)','font-weight':700});t.textContent=k}}
  const nd=el('g',{});const ln=document.createElementNS(ns,'path');ln.setAttribute('d','M100 106 L98 100 L100 24 L102 100 Z');ln.setAttribute('fill','#ff3b4e');nd.appendChild(ln);
  el('circle',{cx:100,cy:100,r:5.5,fill:'#ff3b4e'});
  const K=document.getElementById('kmh'),Gr=document.getElementById('gr'),Rp=document.getElementById('rpmv');let t=0,lk=-1,lg='',lr=-1;
  return {update(dt,s){const kmh=s.v*3.6,rpm=Math.round((1500+s.rpm*10500)/100)*100;
    nd.setAttribute('transform',`rotate(${(SW*Math.min(kmh,MAXK)/MAXK+A0+90).toFixed(2)} 100 100)`);
    const shift=s.rpm>.93&&s.gear<6;rpmArc.setAttribute('stroke-dasharray',`${(RL*s.rpm).toFixed(1)} ${RL}`);
    rpmArc.setAttribute('stroke',shift?'#ff3b4e':s.rpm>.75?'#ffd23f':'#2ee6a6');
    t+=dt;if(t>.05){t=0;const k=Math.round(kmh);if(k!==lk){K.textContent=k;lk=k}
      const g=s.v<.3&&!IN.gas?'N':String(s.gear);if(g!==lg){Gr.textContent=g;lg=g}if(rpm!==lr){Rp.textContent=(rpm/1000).toFixed(1);lr=rpm}}}}})();
// ===== suara mesin (dari rekaman test_speed_motor_drag.mp3) =====
// langsam 5,3–12,7 dtk (loop) · gas tipis 13,2–14,7 & 16,0–17,5 dtk · tarikan 18,0–19,9 dtk · RPM tinggi 21,6–22,95 dtk (loop)
const ENGS=(function(){
  let ctx=null,ready=false,NB=null,gScr=null,B={},idleSrc,driveSrc,gIdle,gDrive,gWind,filt,wf,master,sk1,sk2,gSk,lastGear=1,blipT=2.5,launched=false,launchEnd=0,dip=0;
  function sub(buf,t0,t1,xf){                       // potongan loop mulus: ujung disilang-pudar ke awal
    const sr=buf.sampleRate,a=Math.round(t0*sr),b=Math.round(t1*sr),x=Math.round(xf*sr),n=b-a-x;
    const out=ctx.createBuffer(buf.numberOfChannels,n,sr);
    for(let c=0;c<buf.numberOfChannels;c++){const src=buf.getChannelData(c),dst=out.getChannelData(c);
      for(let i=0;i<n;i++)dst[i]=src[a+i];
      for(let i=0;i<x;i++){const k=i/x;dst[i]=src[a+i]*Math.sin(k*Math.PI/2)+src[b-x+i]*Math.cos(k*Math.PI/2)}}
    return out}
  function clip(buf,t0,t1,f){const sr=buf.sampleRate,a=Math.round(t0*sr),n=Math.round((t1-t0)*sr),fn=Math.round(f*sr);
    const out=ctx.createBuffer(buf.numberOfChannels,n,sr);
    for(let c=0;c<buf.numberOfChannels;c++){const src=buf.getChannelData(c),dst=out.getChannelData(c);
      for(let i=0;i<n;i++){let g=1;if(i<fn)g=i/fn;else if(i>n-fn)g=(n-i)/fn;dst[i]=src[a+i]*g}}
    return out}
  function loopSrc(buf,dest){const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;s.connect(dest);s.start();return s}
  function one(buf,gain,rate){const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf;s.playbackRate.value=rate||1;g.gain.value=gain;s.connect(g);g.connect(master);s.start();return s}
  function build(buf){
    B.idle=sub(buf,5.3,12.7,.35);B.drive=sub(buf,21.6,22.95,.25);B.launch=clip(buf,18.0,19.9,.05);
    B.blips=[clip(buf,13.2,14.7,.08),clip(buf,16.0,17.5,.08)];
    // rantai: master → kompresor → penguat → limiter (keras tapi tidak pecah)
    // rantai: master → limiter (tanpa kompresor, supaya perbedaan pelan-keras tetap terasa)
    master=ctx.createGain();master.gain.value=1.4;
    const lim=ctx.createDynamicsCompressor();lim.threshold.value=-1.5;lim.knee.value=1;lim.ratio.value=20;lim.attack.value=.001;lim.release.value=.1;
    const out=ctx.createGain();out.gain.value=1;
    const sc=ctx.createWaveShaper(),cv=new Float32Array(2048);for(let i=0;i<2048;i++){const x=i/1023.5-1;cv[i]=Math.tanh(1.3*x)/Math.tanh(1.3)*.97}
    sc.curve=cv;sc.oversample='2x';                                    // soft-clip: lonjakan letupan dibulatkan, tidak pecah
    master.connect(lim);lim.connect(sc);sc.connect(out);out.connect(ctx.destination);
    gIdle=ctx.createGain();gIdle.gain.value=0;gIdle.connect(master);idleSrc=loopSrc(B.idle,gIdle);
    filt=ctx.createBiquadFilter();filt.type='lowpass';filt.frequency.value=2500;filt.Q.value=.7;
    gDrive=ctx.createGain();gDrive.gain.value=0;gDrive.connect(filt);filt.connect(master);driveSrc=loopSrc(B.drive,gDrive);
    // desir angin: noise putih lewat band-pass, makin kencang makin terdengar
    const nb=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    wf=ctx.createBiquadFilter();wf.type='bandpass';wf.frequency.value=700;wf.Q.value=.6;
    gWind=ctx.createGain();gWind.gain.value=0;gWind.connect(master);wf.connect(gWind);loopSrc(nb,wf);
    // decit ban: noise lewat dua band-pass sempit 2,7 & 3,9 kHz
    sk1=ctx.createBiquadFilter();sk1.type='bandpass';sk1.frequency.value=2700;sk1.Q.value=7;
    sk2=ctx.createBiquadFilter();sk2.type='bandpass';sk2.frequency.value=3900;sk2.Q.value=9;
    gSk=ctx.createGain();gSk.gain.value=0;const skSrc=ctx.createBufferSource();skSrc.buffer=nb;skSrc.loop=true;skSrc.playbackRate.value=.9;
    skSrc.connect(sk1);skSrc.connect(sk2);sk1.connect(gSk);sk2.connect(gSk);gSk.connect(master);skSrc.start();
    // gesekan logam/plastik ke pembatas
    NB=nb;const sf=ctx.createBiquadFilter();sf.type='bandpass';sf.frequency.value=1500;sf.Q.value=1.2;gScr=ctx.createGain();gScr.gain.value=0;
    const scSrc=ctx.createBufferSource();scSrc.buffer=nb;scSrc.loop=true;scSrc.playbackRate.value=.6;scSrc.connect(sf);sf.connect(gScr);gScr.connect(master);scSrc.start();
    ready=true}
  function thud(k){const t=ctx.currentTime,src=ctx.createBufferSource(),lp=ctx.createBiquadFilter(),g=ctx.createGain();
    src.buffer=NB;lp.type='lowpass';lp.frequency.value=900;g.gain.setValueAtTime(.9*k,t);g.gain.exponentialRampToValueAtTime(.001,t+.35);
    src.connect(lp);lp.connect(g);g.connect(master);src.start(t,Math.random());src.stop(t+.4);
    const o=ctx.createOscillator(),go=ctx.createGain();o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(38,t+.25);
    go.gain.setValueAtTime(.8*k,t);go.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(go);go.connect(master);o.start(t);o.stop(t+.32)}
  function beep(f,d){if(!ready)return;const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type='square';o.frequency.value=f;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.22,t+.01);g.gain.setValueAtTime(.22,t+d-.03);g.gain.linearRampToValueAtTime(0,t+d);o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.02)}
  // mesin bot: rekaman yang sama, nada dari RPM bot, keras-pelan dari jarak ke kamera
  let bSrc=null,bG=null,bF=null;
  function bot(dt,s,d){if(!ready)return;const t=ctx.currentTime;
    if(!bSrc){bG=ctx.createGain();bG.gain.value=0;bF=ctx.createBiquadFilter();bF.type='lowpass';bF.frequency.value=2200;bG.connect(bF);bF.connect(master);bSrc=loopSrc(B.drive,bG)}
    if(!s){bG.gain.setTargetAtTime(0,t,.1);return}
    const att=1/(1+Math.pow(d/7,1.6));bSrc.playbackRate.setTargetAtTime((.68+.62*s.rpm)*.97,t,.06);
    bG.gain.setTargetAtTime(att*(.35+.65*s.th)*(.5+.7*s.rpm)*.9,t,.06);bF.frequency.setTargetAtTime(700+3000*att,t,.1)}
  function init(){                                    // audio hanya boleh mulai setelah sentuhan/tombol pertama
    if(ctx){if(ctx.state!=='running')ctx.resume();return}
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}   // iPhone: tetap bunyi walau tombol senyap aktif (iOS 17+)
    ctx=new AC({latencyHint:'interactive'});ctx.resume();
    {const b=ctx.createBuffer(1,1,22050),q=ctx.createBufferSource();q.buffer=b;q.connect(ctx.destination);q.start(0)}   // buka kunci audio iOS
    const p=ctx.decodeAudioData(A.engine.slice(0),build,e=>console.warn('audio',e));if(p&&p.catch)p.catch(()=>{})}
  document.addEventListener('visibilitychange',()=>{if(!ctx)return;document.hidden?ctx.suspend():ctx.resume()});
  addEventListener('pageshow',()=>{if(ctx&&ctx.state!=='running')ctx.resume()});
  for(const ev of ['touchend','pointerdown','keydown'])addEventListener(ev,()=>{if(ctx&&ctx.state!=='running'&&!document.hidden)ctx.resume()},{passive:true});   // pulih setelah interupsi (telepon, dll)
  function pause(on){if(!ctx)return;on?ctx.suspend():ctx.resume()}
  return {init,beep,bot,pause,state:()=>ctx?ctx.state:'none',ready:()=>ready,update(dt,s,IN,GV){
    if(!ready)return;const t=ctx.currentTime,v=s.v;
    // kaki menapak / berhenti → suara langsam; mulai menggas dari diam → tarikan sekali
    if(IN.gas&&v<1.5&&!launched){launched=true;one(B.launch,.75,1);launchEnd=t+1.7}
    if(!IN.gas&&v<.3)launched=false;
    const mv=Math.max(clamp(v/3.5,0,1),s.th*clamp(s.rpm*1.4,0,1));   // gas di tempat juga menaikkan suara mesin
    const dw=mv*(t<launchEnd?clamp(1-(launchEnd-t)/1.7,0,1):1);
    gIdle.gain.setTargetAtTime((1-mv)*(t<launchEnd?.1:.3),t,.08);
    if(v<.5&&!IN.gas&&(s.fd||0)>.5){blipT-=dt;if(blipT<=0){blipT=2.5+Math.random()*4;one(B.blips[Math.random()*2|0],.38,.97+Math.random()*.06)}}
    // RPM tiap gigi: naik saat gas, turun saat oper gigi → tarikan per gigi
    const r=s.rpm,rf=r*(s.th<.1?.93:1);                                  // RPM sama dengan dashboard
    driveSrc.playbackRate.setTargetAtTime(.7+.62*rf,t,s.shiftT>0?.02:.06);
    if(s.gear>lastGear)dip=1;lastGear=s.gear;dip=Math.max(0,dip-dt*7);
    const sp=Math.max(clamp(v/69,0,1),r*.35);                                           // makin kencang & makin tinggi RPM → makin keras
    gDrive.gain.setTargetAtTime(dw*(.45+.55*s.th)*(.55+1.6*Math.pow(sp,1.3))*(.8+.35*r)*(1-.45*dip),t,.05);
    filt.frequency.setTargetAtTime(900+4200*s.th+1800*r,t,.08);           // lepas gas → suara redam
    const wv=clamp((v-12)/58,0,1);gWind.gain.setTargetAtTime(wv*wv*.22,t,.15);
    if(s.impact>0){thud(clamp(s.impact,.2,1));s.impact=0}
    gScr.gain.setTargetAtTime((s.scrape||0)*.32,t,.03);
    gSk.gain.setTargetAtTime(Math.max(s.skid,(s.smoke||0)*.55)*(.45+.5*clamp(v/30,0,1)),t,.025);sk1.frequency.setTargetAtTime(2500+Math.random()*500+v*4,t,.02);sk2.frequency.setTargetAtTime(3700+Math.random()*600,t,.02);wf.frequency.setTargetAtTime(500+v*14,t,.2);
  }}})();
// ===== asap ban belakang saat start (satu draw call, partikel lembut) =====
const SMOKE=(function(){const N=MOBILE?70:120,pos=new Float32Array(N*3),siz=new Float32Array(N),alp=new Float32Array(N),vel=new Float32Array(N*3),age=new Float32Array(N).fill(9),life=new Float32Array(N),a0=new Float32Array(N);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aS',new THREE.BufferAttribute(siz,1).setUsage(THREE.DynamicDrawUsage));g.setAttribute('aA',new THREE.BufferAttribute(alp,1).setUsage(THREE.DynamicDrawUsage));
  const c=document.createElement('canvas');c.width=c.height=64;{const x=c.getContext('2d');for(let i=0;i<14;i++){const px=20+Math.random()*24,py=20+Math.random()*24,r=10+Math.random()*12,gr=x.createRadialGradient(px,py,0,px,py,r);
    gr.addColorStop(0,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64)}}
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{map:{value:new THREE.CanvasTexture(c)},sc:{value:500}},
    vertexShader:'attribute float aS;attribute float aA;varying float vA;uniform float sc;void main(){vA=aA;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=aS*sc/max(.1,-mv.z);gl_Position=projectionMatrix*mv;}',
    fragmentShader:'uniform sampler2D map;varying float vA;void main(){vec4 t=texture2D(map,gl_PointCoord);gl_FragColor=vec4(vec3(.9,.9,.92),min(.72,t.a*vA*3.));}'});
  const pts=new THREE.Points(g,m);pts.frustumCulled=false;pts.renderOrder=3;S.add(pts);
  let head=0,alive=0;const cp=new THREE.Vector3();
  return {update(dt,list){let any=false;for(const V of list){const s=V.s,fwd=V.fwd,left=V.left;if(!(s.smoke>.02)||!V.mb.visible)continue;any=true;
    V.acc=(V.acc||0)+s.smoke*(MOBILE?45:70)*dt;V.mb.updateMatrixWorld();cp.set(.72,.08,0).applyMatrix4(V.mb.matrixWorld);
    while(V.acc>=1){V.acc--;const i=head;head=(head+1)%N;const o=i*3,sp=.2+Math.random()*.9;
      pos[o]=cp.x+(Math.random()-.5)*.25;pos[o+1]=cp.y+Math.random()*.1;pos[o+2]=cp.z+(Math.random()-.5)*.25;
      const sd=(Math.random()-.5)*4.4;vel[o]=-fwd.x*sp+left.x*sd;vel[o+1]=.45+Math.random()*.9;vel[o+2]=-fwd.z*sp+left.z*sd;
      age[i]=0;life[i]=1.4+Math.random()*1.2;a0[i]=(.45+.4*Math.random())*Math.max(.45,s.smoke)}}
    alive=0;for(let i=0;i<N;i++){if(age[i]>=life[i]){if(alp[i]){alp[i]=0}continue}alive++;age[i]+=dt;const f=age[i]/life[i],o=i*3,dr=Math.exp(-dt*1.6);
      vel[o]*=dr;vel[o+2]*=dr;vel[o+1]=vel[o+1]*dr+.25*dt;pos[o]+=vel[o]*dt;pos[o+1]+=vel[o+1]*dt;pos[o+2]+=vel[o+2]*dt;
      siz[i]=.5+2.8*Math.sqrt(f);alp[i]=a0[i]*(f<.12?f/.12:1-f)*(1-f*.3)}
    pts.visible=alive>0;if(alive||any){g.attributes.position.needsUpdate=g.attributes.aS.needsUpdate=g.attributes.aA.needsUpdate=true}
    m.uniforms.sc.value=R.domElement.height/(2*Math.tan(cam.fov*D2R/2))}}})();
// ===== atmosfer kecepatan: garis angin 3D di sekitar motor + garis kecepatan & vignet di layar, bertahap mengikuti laju =====
const SPEEDFX=(function(){const N=MOBILE?46:80,pos=new Float32Array(N*6),P=[];
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));
  const m=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false});const ln=new THREE.LineSegments(g,m);ln.frustumCulled=false;S.add(ln);
  const seed=i=>{const a=Math.random()*Math.PI*2,r=1.2+Math.random()*4.5;return {f:Math.random()*40-8,l:Math.cos(a)*r,u:Math.max(.05,.9+Math.sin(a)*r*.6)}};
  for(let i=0;i<N;i++)P.push(seed(i));
  const sl=document.getElementById('sl'),x=sl?sl.getContext('2d'):null;let W=0,H=0,lines=[],k0=-1;
  for(let i=0;i<(MOBILE?34:54);i++)lines.push({a:Math.random()*Math.PI*2,r:Math.random(),w:.6+Math.random()*1.6,sp:.6+Math.random()*.8});
  return {update(dt,s){const v=s.v,k=clamp((v-14)/50,0,1),kk=k*k*(3-2*k);
    // 3D: titik angin melesat ke belakang relatif motor, panjang garis = jarak tempuh ±1/30 dtk (efek blur gerak)
    m.opacity=.38*kk;ln.visible=kk>.01;
    if(ln.visible){const L=v*.045,b=mb.position;for(let i=0;i<N;i++){const p=P[i];p.f-=v*dt;if(p.f<-9)Object.assign(p,seed(i),{f:30+Math.random()*10});
      const o=i*6,cx=b.x+fwd.x*p.f+left.x*p.l,cz=b.z+fwd.z*p.f+left.z*p.l,cy=b.y+p.u;
      pos[o]=cx;pos[o+1]=cy;pos[o+2]=cz;pos[o+3]=cx-fwd.x*L;pos[o+4]=cy;pos[o+5]=cz-fwd.z*L}g.attributes.position.needsUpdate=true}
    // layar: garis kecepatan dari tepi ke arah tengah + vignet; digambar hanya jika berubah
    if(!x)return;const w=Math.round((window.VW?VW():innerWidth)*.5),h=Math.round((window.VH?VH():innerHeight)*.5);if(w!==W||h!==H){W=sl.width=w;H=sl.height=h;k0=-1}
    if(kk<.01){if(k0!==0){x.clearRect(0,0,W,H);k0=0}return}k0=kk;
    x.clearRect(0,0,W,H);const cx=W/2,cy=H*.46,R0=Math.hypot(W,H)*.5;
    const vg=x.createRadialGradient(cx,cy,R0*.45,cx,cy,R0*1.05);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,`rgba(0,0,0,${(.38*kk).toFixed(3)})`);x.fillStyle=vg;x.fillRect(0,0,W,H);
    x.lineCap='round';
    for(const l of lines){l.r+=dt*l.sp*(1.2+3.5*kk);if(l.r>1){l.r=0;l.a=Math.random()*Math.PI*2;l.w=.6+Math.random()*1.6}
      const r1=R0*(.62+.5*l.r),r2=r1+R0*(.08+.3*kk)*l.sp,ca=Math.cos(l.a),sa=Math.sin(l.a);
      x.strokeStyle=`rgba(255,255,255,${(.38*kk*Math.sin(l.r*Math.PI)).toFixed(3)})`;x.lineWidth=l.w;
      x.beginPath();x.moveTo(cx+ca*r1,cy+sa*r1*.8);x.lineTo(cx+ca*r2,cy+sa*r2*.8);x.stroke()}}}})();
// ===== MODE BALAP: lintasan oval (lingkaran ±420 m), garis start kotak-kotak, lampu start, lap, bot AI =====
const RCT=[2023,2021,2020,2020,2020,2020,2021,2022,2024,2025,2024,2022,2020,2019,2019,2019,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2019,2019,2018,2017,2017,2017,2016,2015,2014,2013,2012,2011,2011,2010,2010,2010,2010,2010,2010,2010,2010,2010,2010,2009,2009,2008,2007,2007,2007,2006,2005,2003,2001,2002,2004,2007,2009,2009,2008,2006,2004,2005,2007,2009,2010,2010,2010,2010,2010,2010,2010,2010,2011,2011,2012,2013,2013,2014,2015,2016,2017,2018,2019,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2019,2019,2018,2018,2017,2017,2017,2017,2018,2018,2019,2019,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2019,2019,2019,2018,2018,2017,2017,2016,2016,2016,2015,2015,2015,2015,2014,2014,2014,2013,2013,2014,2014,2015,2015,2016,2016,2016,2017,2017,2018,2018,2019,2019,2019,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2019,2019,2018,2017,2017,2017,2016,2016,2016,2016,2016,2017,2018,2019,2019,2020,2020,2020,2020,2020,2019,2019,2018,2017,2016,2015,2014,2013,2013,2013,2012,2011,2011,2010,2010,2010,2010,2010,2010,2010,2010,2010,2010,2009,2006,2004,2003,2005,2008,2009,2009,2005,2000,1994,1993,1994,1994,1993,1994,2000,2005,2009,2010,2009,2008,2009,2012,2016,2018,2020,2020,2020,2020,2020,2020,2021,2021,2022,2022,2023,2023,2022,2022,2021,2021,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2019,2019,2019,2018,2018,2017,2017,2016,2016,2015,2014,2013,2013,2012,2012,2012,2012,2012,2013,2013,2014,2015,2015,2016,2016,2016,2017,2017,2018,2018,2019,2019,2019,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2019,2019,2018,2017,2017,2017,2016,2015,2014,2013,2012,2011,2011,2010,2010,2010,2010,2010,2010,2010,2010,2009,2009,2008,2008,2007,2007,2007,2007,2006,2006,2005,2004,2004,2003,2003,2002,2002,2002,2002,2002,2002,2002,2002,2002,2002,2002,2002,2001,2000,1996,1994,1994,1997,2002,2005,2005,2002,1997,1995,1998,2006,2013,2017,2019,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2021,2021,2022,2023,2023,2024,2025,2026,2027,2027,2026,2025,2024,2023,2021,2021,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2019,2019,2019,2018,2018,2017,2017,2016,2016,2016,2015,2015,2014,2013,2013,2012,2012,2012,2013,2013,2014,2015,2015,2016,2016,2016,2017,2017,2018,2018,2019,2019,2019,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2019,2019,2018,2017,2017,2017,2016,2015,2014,2013,2012,2011,2011,2010,2010,2010,2010,2010,2010,2010,2010,2009,2009,2008,2008,2007,2007,2007,2007,2006,2006,2005,2004,2004,2003,2003,2002,2002,2002,2002,2002,2002,2002,2002,2002,2002,2002,2002,2002,2003,2003,2004,2004,2005,2006,2006,2007,2007,2007,2007,2008,2008,2009,2009,2010,2010,2010,2010,2010,2010,2010,2010,2011,2011,2012,2013,2014,2015,2016,2017,2017,2017,2018,2019,2019,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2020,2019,2019,2019,2018,2018,2017,2017,2016,2016,2016,2015,2015,2016,2019,2023,2025,2025];   // jari-jari garis tengah aspal tiap 0,5° (cm di atas 400 m), diukur dari mesh lintasan
const rcAt=th=>{let a=th*360/Math.PI;a=((a%720)+720)%720;const i=Math.floor(a),f=a-i;return 400+(RCT[i]*(1-f)+RCT[(i+1)%720]*f)/100};
const LAPLEN=2*Math.PI*420.1,TH0=Math.atan2(START.z,START.x),TH_L=TH0-14/420;   // arah balap = sudut mengecil
const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
// --- garis start/finish kotak-kotak (tekstur papan catur, menempel di aspal miring)
const STARTLINE=(function(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
  x.fillStyle='#f4f4f4';x.fillRect(0,0,64,64);x.fillStyle='#0b0b0b';x.fillRect(0,0,32,32);x.fillRect(32,32,32,32);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.NearestFilter;t.anisotropy=MOBILE?4:8;t.encoding=THREE.sRGBEncoding;
  const NL=35,NA=3,pos=[],uv=[],idx=[],rc=rcAt(TH_L),SQ=.5;
  for(let j=0;j<NA;j++)for(let i=0;i<NL;i++){const r=rc-8.5+i*.5,al=(j-1)*1.0,th=TH_L-al/r,px=r*Math.cos(th),pz=r*Math.sin(th),h=GRID.height(px,pz,4);
    pos.push(px,(h===null?-1:h)+.012,pz);uv.push((i*.5)/(2*SQ),(al+1)/(2*SQ))}
  for(let j=0;j<NA-1;j++)for(let i=0;i<NL-1;i++){const a=j*NL+i,b=a+1,c2=a+NL,d=c2+1;idx.push(a,c2,b,b,c2,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:t,roughness:.75,metalness:0,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,side:THREE.DoubleSide}));
  m.receiveShadow=true;m.renderOrder=1;S.add(m);return m})();
const latOf=V=>Math.hypot(V.s.x,V.s.z)-rcAt(Math.atan2(V.s.z,V.s.x));                       // + = ke luar, − = ke dalam
const gapOf=(O,V)=>{let d=(O.prog-V.prog)%LAPLEN;if(d>LAPLEN/2)d-=LAPLEN;if(d<-LAPLEN/2)d+=LAPLEN;return d};   // selisih jarak memperhitungkan lap
// --- tutup celah pembatas dalam (jalan masuk pit/infield) dengan tembok beton bergaris merah-putih yang terlihat
(function(){const N=1440,gap=new Uint8Array(N),inner=th=>rcAt(th)-8.45;
  for(let i=0;i<N;i++){const th=i/N*Math.PI*2,r0=rcAt(th)-7.4,r1=rcAt(th)-12.5,c=Math.cos(th),sn=Math.sin(th),h=GRID.height(r0*c,r0*sn,4);if(h===null)continue;
    if(GRID.ray(r0*c,r0*sn,r1*c,r1*sn,h+.3,h+1.35)>=1)gap[i]=1}
  const segs=[],pos=[],uv=[],idx=[];let run=[];
  const flush=()=>{if(!run.length)return;const big=run.length>=2,i0=run[0]-(big?1:0),i1=run[run.length-1]+(big?1:0);
    for(let i=i0;i<i1+1;i++){const t0=i/N*Math.PI*2,t1=(i+1)/N*Math.PI*2,r0=inner(t0),r1=inner(t1),x0=r0*Math.cos(t0),z0=r0*Math.sin(t0),x1=r1*Math.cos(t1),z1=r1*Math.sin(t1);
      const y0=GRID.height(x0,z0,4)??0,y1=GRID.height(x1,z1,4)??0;segs.push(x0,z0,x1,z1,Math.min(y0,y1)-.2,Math.max(y0,y1)+.95);
      if(big){const b=pos.length/3,H=.9,T=.28,nx0=Math.cos(t0)*T,nz0=Math.sin(t0)*T,nx1=Math.cos(t1)*T,nz1=Math.sin(t1)*T,u0=(i-i0)*1.83/1.8,u1=u0+1.83/1.8;
        // sisi jalan (luar), atas, sisi dalam — tembok beton setinggi 90 cm
        pos.push(x0+nx0,y0-.1,z0+nz0, x1+nx1,y1-.1,z1+nz1, x0+nx0*.6,y0+H,z0+nz0*.6, x1+nx1*.6,y1+H,z1+nz1*.6, x0-nx0*.6,y0+H,z0-nz0*.6, x1-nx1*.6,y1+H,z1-nz1*.6, x0-nx0,y0-.1,z0-nz0, x1-nx1,y1-.1,z1-nz1);
        uv.push(u0,0,u1,0,u0,.8,u1,.8,u0,1,u1,1,u0,0,u1,0);
        for(const [a2,b2,c2,d2] of [[0,1,2,3],[2,3,4,5],[4,5,6,7]])idx.push(b+a2,b+c2,b+b2,b+b2,b+c2,b+d2)}}
    run=[]};
  for(let i=0;i<N;i++){if(gap[i])run.push(i);else flush()}flush();
  if(segs.length)GRID.addSegs(segs);
  if(pos.length){const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');x.fillStyle='#b9b9b4';x.fillRect(0,0,256,64);
    for(let k=0;k<4;k++){x.fillStyle=k%2?'#f2f2f2':'#d8262b';x.fillRect(k*64,0,64,14)}x.fillStyle='rgba(0,0,0,.08)';for(let k=0;k<40;k++)x.fillRect(Math.random()*256,14+Math.random()*50,2,2);
    const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:t,roughness:.9,side:THREE.DoubleSide}));m.receiveShadow=true;S.add(m)}
  window.__GAPS={samples:gap.reduce((a,b)=>a+b,0),segs:segs.length/6}})();
function placeOnTrack(V,th,dr){const s=V.s,keep={t:s.t};Object.assign(s,newSim(),keep);const r=rcAt(th)+dr;
  s.x=r*Math.cos(th);s.z=r*Math.sin(th);s.y=GRID.height(s.x,s.z,4)??0;s.psi=Math.atan2(Math.cos(th),Math.sin(th));   // menghadap arah balap
  V.fwd.set(Math.cos(s.psi),0,-Math.sin(s.psi));V.left.crossVectors(up,V.fwd).normalize();GRID.normal(s.x,s.z,s.y,s.n);
  V.th=Math.atan2(s.z,s.x);V.prog=wrapA(TH_L-th)*420.1;V.lap=0;V.lapStart=0;V.best=null;V.finT=null;V.IN.gas=V.IN.brk=V.IN.steer=0;V.ghost=0;V.stuck=0;V.wrong=0;V.off=0}
// --- RESET posisi (seperti NFS Underground 2): kembali ke tengah jalur, menghadap arah balap, lap & waktu tetap
function resetVeh(V,lane){const th=Math.atan2(V.s.z,V.s.x),keep={prog:V.prog,lap:V.lap,lapStart:V.lapStart,best:V.best,finT:V.finT};
  let dr=lane===undefined?0:lane;const O=V===PL?BOT:PL;
  if(BOT.active&&O.mb.visible&&Math.abs(gapOf(O,V))<10&&Math.abs(latOf(O)-dr)<2.2)dr=latOf(O)>dr?dr-3:dr+3;    // jangan muncul di atas motor lawan
  placeOnTrack(V,th,clamp(dr,-6,6));Object.assign(V,keep);V.th=th;V.ghost=2;V.s.fd=0;V.s.v=Math.min(8,V.s.v)}
// --- BOT AI: jalur balap dalam, slipstream, memilih sisi untuk menyalip, menghindar/mengerem bila ada motor di depan, tidak memotong jalur lawan,
//     bertahan wajar, menepi ke luar setelah finish, dan reset otomatis bila nyangkut/salah arah
function aiDrive(V,dt){const s=V.s,IN=V.IN,v=s.v;IN.stand=0;
  if(RACE.phase==='lights'||(RACE.phase==='run'&&RACE.t<V.react)){IN.gas=RACE.phase==='lights'?(RACE.t>2.2?1:0):0;IN.brk=0;IN.steer=0;return}
  const th=Math.atan2(s.z,s.x),lb=latOf(V),O=PL,oS=O.s,lp=latOf(O),g=gapOf(O,V),dv=v-oS.v,oOn=O.ghost<=0;
  const LINE=-4.0;let laneT=LINE,rate=1.8,vT=99,mode='line';
  if(V.finT!==null){laneT=5.2;vT=31;mode='cool'}
  else if(oOn){
    const lpV=V.lpPrev===undefined?0:clamp((lp-V.lpPrev)/Math.max(dt,1e-3),-6,6);V.lpPrev=lp;
    if(g>0&&g<70){                                                     // lawan di depan
      const tCatch=(g-2.2)/Math.max(dv,.05),lpF=clamp(lp+lpV*Math.min(tCatch,1.2),-6.5,6.5),inPath=Math.abs(lpF-V.lane)<1.9||Math.abs(lp-V.lane)<1.6;   // perkiraan posisi lawan saat tersusul
      if(inPath&&((dv>.4&&tCatch<2.6)||g<9)){mode='pass';                // menyalip: pilih sisi yang lega & paling dekat jalur balap
        const cand=[lpF-2.5,lpF+2.5].filter(x=>x>-6.3&&x<6.3);laneT=cand.length?cand.reduce((m,x)=>Math.abs(x-LINE)<Math.abs(m-LINE)?x:m):V.lane;rate=4;
        if(g<4+Math.max(0,dv)*.9&&Math.abs(lp-lb)<1.3){vT=oS.v-1;rate=6}}   // terlalu dekat & belum bisa ke samping → mengerem, jangan menabrak
      else if(g<38&&dv<4&&lp<3.2&&lp>-6.3){laneT=lp;mode="draft"}             // slipstream di belakang lawan (tapi tidak ikut ke pinggir luar)
    }else if(g<=0&&g>-14){                                             // lawan di belakang/samping
      if(Math.abs(g)<3.5&&Math.abs(lp-lb)<2.2){laneT=lb+(lb>=lp?1:-1)*1.2;mode='space';rate=3.5}   // berdampingan: beri jarak
      else if(Math.abs(g)<9&&(LINE-lb)*(lp-lb)>0){laneT=lb;mode='hold'}  // jangan memotong ke depan lawan yang masih dekat
    }}
  laneT=clamp(laneT,-6.3,6.3);V.lane+=clamp(laneT-V.lane,-rate*dt,rate*dt);V.mode=mode;
  // setang: pure pursuit → rebah yang dibutuhkan
  const Ld=9+v*.6,rr=rcAt(th),thT=th-Ld/rr,rT=rcAt(thT)+V.lane,tx=rT*Math.cos(thT)-s.x,tz=rT*Math.sin(thT)-s.z;
  const fc=tx*V.fwd.x+tz*V.fwd.z,sc=tx*V.left.x+tz*V.left.z,al=Math.atan2(sc,fc),k=2*Math.sin(al)/Math.max(1,Math.hypot(tx,tz));
  const maxLean=52*(1-Math.exp(-v/12));
  IN.steer=v>2.5?clamp(Math.atan(v*v*k/G9)/D2R/Math.max(5,maxLean),-1,1):clamp(al*2,-1,1);
  // gas/rem: batas kecepatan tikungan & kecepatan target
  const vLim=Math.min(vT,Math.sqrt(G9*Math.tan(48.8*D2R)*(rr+V.lane)));
  if(v<vLim-.3){IN.gas=1;IN.brk=0}else if(v<vLim+1.5){IN.gas=.35;IN.brk=0}else{IN.gas=0;IN.brk=clamp((v-vLim)/6,.15,1)}
  if(Math.abs(al)>.9&&v>8){IN.gas=0;IN.brk=.6}
  // pemulihan: nyangkut / salah arah / keluar lintasan → reset ke jalur
  const tn=Math.sin(th)*V.fwd.x-Math.cos(th)*V.fwd.z;
  V.stuck=(RACE.phase==='run'&&v<1.5&&IN.gas>0)?(V.stuck||0)+dt:0;V.wrong=(tn<-.2&&RACE.phase==='run')?(V.wrong||0)+dt:0;V.off=Math.abs(lb)>11?(V.off||0)+dt:0;
  if(V.stuck>2||V.wrong>1.5||V.off>1.5){resetVeh(V,LINE);V.lane=LINE}}
// --- slipstream & tabrakan antar motor (badan = kapsul sepanjang motor, bukan titik)
const segPt=(a,b,c,d)=>{const ux=b[0]-a[0],uz=b[1]-a[1],vx=d[0]-c[0],vz=d[1]-c[1],wx=a[0]-c[0],wz=a[1]-c[1],A1=ux*ux+uz*uz,B1=ux*vx+uz*vz,C1=vx*vx+vz*vz,D1=ux*wx+uz*wz,E1=vx*wx+vz*wz,den=A1*C1-B1*B1;
  let sN=den<1e-9?0:clamp((B1*E1-C1*D1)/den,0,1),tN=(B1*sN+E1)/C1;if(tN<0){tN=0;sN=clamp(-D1/A1,0,1)}else if(tN>1){tN=1;sN=clamp((B1-D1)/A1,0,1)}
  return [a[0]+ux*sN,a[1]+uz*sN,c[0]+vx*tN,c[1]+vz*tN]};
function interact(dt){if(!BOT.active)return;const a=PL.s,b=BOT.s;
  for(const [V,O] of [[PL,BOT],[BOT,PL]]){const d=gapOf(O,V),lat=Math.abs(latOf(V)-latOf(O));
    V.draft=(O.ghost<=0&&d>1.5&&d<26&&lat<1.7&&V.s.v>20)?clamp(1-(d-1.5)/24.5,0,1)*(1-lat/1.7):0}
  if(PL.ghost>0||BOT.ghost>0||Math.abs(a.y-b.y)>1.2)return;
  const ends=V=>[[V.s.x-V.fwd.x*.62,V.s.z-V.fwd.z*.62],[V.s.x+V.fwd.x*.7,V.s.z+V.fwd.z*.7]];
  const [pa,pb]=ends(PL),[qa,qb]=ends(BOT),[x1,z1,x2,z2]=segPt(pa,pb,qa,qb),dx=x2-x1,dz=z2-z1,dd=Math.hypot(dx,dz),R2=.66;
  if(dd<R2){const nx=dd>1e-4?dx/dd:-PL.left.x,nz=dd>1e-4?dz/dd:-PL.left.z,pen=(R2-dd)/2;a.x-=nx*pen;a.z-=nz*pen;b.x+=nx*pen;b.z+=nz*pen;
    const fa=PL.fwd.x*nx+PL.fwd.z*nz,fb=BOT.fwd.x*nx+BOT.fwd.z*nz,cl=a.v*fa-b.v*fb;               // laju saling mendekat sepanjang normal
    if(cl>.2){const J=cl*.55,da=J*Math.max(0,fa),db=J*Math.max(0,-fb);a.v=Math.max(0,a.v-da+db*.6);b.v=Math.max(0,b.v-db+da*.6);   // tabrak belakang: yang menabrak melambat, yang ditabrak terdorong
      const k=clamp(cl/10,.1,1);a.hit=Math.max(a.hit,.25+.5*k);b.hit=Math.max(b.hit,.25+.5*k);a.phiV+=(Math.random()-.5)*40*k;b.phiV+=(Math.random()-.5)*40*k;
      if(cl>2.5)a.impact=Math.max(a.impact,.35*k)}
    else{a.scrape=Math.max(a.scrape||0,.5)}}}
const fmt=t=>{if(t===null||t===undefined)return '—';const m=Math.floor(t/60),x=t-m*60;return m+':'+(x<10?'0':'')+x.toFixed(3)};
const TOAST=(function(){const el=document.getElementById('toast');let tm=null,warn=false;
  return {show(t,ms,w){el.textContent=t;el.classList.add('on');el.classList.toggle('warn',!!w);warn=!!w;clearTimeout(tm);if(ms)tm=setTimeout(()=>{el.classList.remove('on','warn');warn=false},ms)},
    hide(){if(warn){el.classList.remove('on','warn');warn=false}},isWarn:()=>warn}})();
const RACE=(function(){const H=id=>document.getElementById(id),lt=[...document.querySelectorAll('#lights .gantry i')],cd=H('cd'),LIG=H('lights'),hL=H('hLap'),hP=H('hPos'),hT=H('hTime'),hB=H('hBest'),FIN=H('fin'),PAU=H('pause');
  const R={mode:'free',phase:'idle',t:0,laps:3,paused:true,hud:0,goT:0,limit:null};
  function setLights(n,green){lt.forEach((e,i)=>{e.classList.toggle('r',!green&&i<n);e.classList.toggle('g',!!green)})}
  R.start=function(mode){R.mode=mode;R.paused=false;R.limit=null;FIN.classList.remove('on');PAU.classList.remove('on');ENGS.pause(false);document.body.classList.add('play');document.body.classList.toggle('race',mode==='race');
    CU.yaw=0;CU.pitch=.3;CU.zoom=1;C.init=false;SKID.clear();if(TB.stand)toggleStand();releaseAll();TOAST.hide();hT.classList.remove('lim');
    if(mode==='race'){placeOnTrack(BOT,TH_L+5/420,-3.2);placeOnTrack(PL,TH_L+10/420,2.6);BOT.active=true;mbB.visible=true;BOT.lane=-3.2;
      BOT.react=.2+Math.random()*.2;PL.hold=BOT.hold=true;R.phase='lights';R.t=0;R.step=0;setLights(0);cd.textContent='';cd.className='';LIG.classList.add('on')}
    else{const s=PL.s;placeOnTrack(PL,TH0,-3.4);s.x=START.x;s.z=START.z;s.psi=Math.PI/2-Math.atan2(START.z+1.56,START.x-5.12);s.y=GRID.height(START.x,START.z,-1.7)??-1.74;
      fwd.set(Math.cos(s.psi),0,-Math.sin(s.psi));left.crossVectors(up,fwd).normalize();BOT.active=false;mbB.visible=false;PL.hold=BOT.hold=false;PL.draft=0;R.phase='free';LIG.classList.remove('on')}};
  R.pause=function(on){if(R.phase==='idle')return;R.paused=on;PAU.classList.toggle('on',on);ENGS.pause(on);releaseAll()};
  R.menu=function(){R.paused=true;FIN.classList.remove('on');PAU.classList.remove('on');LIG.classList.remove('on');document.body.classList.remove('play','race');releaseAll();TOAST.hide();ENGS.pause(false);R.phase='idle';document.getElementById('start').classList.add('on')};
  let rsT=0;R.reset=function(){if(R.phase==='idle'||R.phase==='lights'||performance.now()-rsT<1200)return;rsT=performance.now();resetVeh(PL,0);C.init=false;ENGS.beep(520,.12);TOAST.show('⟲ RESET',900)};
  R.update=function(dt){if(R.paused)return;R.t+=dt;
    if(R.phase==='lights'&&R.hud<=0){R.hud=.25;hP.textContent='P'+position()+'/2';hL.textContent='LAP 1/'+R.laps;hT.textContent=fmt(0);hB.textContent='TERBAIK —'}else R.hud-=dt;
    if(R.phase==='lights'){const n=R.t>=3.8?4:R.t>=2.8?3:R.t>=1.8?2:R.t>=.8?1:0;
      if(n!==R.step){R.step=n;if(n<4){setLights(n);cd.textContent=String(4-n);cd.className='';ENGS.beep(660,.16)}
        else{setLights(3,true);cd.textContent='GO!';cd.className='go';ENGS.beep(1320,.45);R.phase='run';R.t=0;PL.hold=BOT.hold=false;R.goT=0;PL.lapStart=BOT.lapStart=0}}}
    if(R.phase==='run'||R.phase==='done'){R.goT+=dt;if(R.goT>1.2&&LIG.classList.contains('on')&&R.goT<1.4){LIG.classList.remove('on');setLights(0)}
      for(const V of [PL,BOT]){const th=Math.atan2(V.s.z,V.s.x);let dp=-wrapA(th-V.th)*420.1;V.th=th;
        const lim=V.s.v*dt*1.15+.08;dp=clamp(dp,-lim,lim);V.prog+=dp;                 // progres ≤ jarak tempuh nyata (potong lewat infield tidak menguntungkan)
        const lap=Math.floor(V.prog/LAPLEN);if(V.finT===null&&lap>V.lap&&V.prog>0){const lt2=R.t-V.lapStart;V.lap=lap;V.lapStart=R.t;if(V.best===null||lt2<V.best)V.best=lt2;
          if(lap>=R.laps){V.finT=R.t;if(V===PL)finish();else if(PL.finT===null&&R.limit===null){R.limit=30;flash('BOT FINISH · 30 DETIK LAGI')}}
          else if(V===PL)flash('LAP '+(lap+1)+'/'+R.laps+(lap+1===R.laps?' · LAP TERAKHIR':''))}}
      if(R.limit!==null&&PL.finT===null){R.limit-=dt;if(R.limit<=0){R.limit=null;PL.dnf=true;finish()}}
      R.hud-=dt;if(R.hud<=0){R.hud=.1;const pos=position();hL.textContent='LAP '+Math.min(R.laps,Math.max(1,PL.lap+1))+'/'+R.laps;hP.textContent='P'+pos+'/2';
        if(R.limit!==null&&PL.finT===null){hT.textContent='SISA '+Math.max(0,R.limit).toFixed(1)+' dtk';hT.classList.add('lim')}else{hT.textContent=fmt(PL.finT!==null?PL.finT:R.t);hT.classList.remove('lim')}
        hB.textContent='TERBAIK '+fmt(PL.best)}}};
  function position(){const a=PL,b=BOT;if(a.finT!==null&&b.finT!==null)return a.finT<=b.finT?1:2;if(a.finT!==null)return 1;if(b.finT!==null)return 2;return a.prog>=b.prog?1:2}
  let flT=null;function flash(t){cd.textContent=t;cd.className='';cd.style.fontSize='clamp(22px,6.5vmin,42px)';LIG.classList.add('on');lt.forEach(e=>e.parentNode.style.display='none');
    clearTimeout(flT);flT=setTimeout(()=>{LIG.classList.remove('on');cd.style.fontSize='';lt.forEach(e=>e.parentNode.style.display='')},1800);ENGS.beep(990,.12)}
  function finish(){R.phase='done';const dnf=!!PL.dnf;PL.dnf=false;const pos=dnf?2:position();ENGS.beep(880,.2);setTimeout(()=>ENGS.beep(1320,.5),220);
    H('fTitle').textContent=dnf?'WAKTU HABIS':pos===1?'MENANG!':'FINISH';H('fPos').textContent=dnf?'DNF':'P'+pos;
    H('fInfo').innerHTML=(dnf?'Belum menyelesaikan '+R.laps+' lap':'Waktu total <b>'+fmt(PL.finT)+'</b>')+'<br>Lap tercepat <b>'+fmt(PL.best)+'</b>'+(BOT.finT!==null?'<br>Bot AI '+fmt(BOT.finT):'<br>Bot AI belum finish');
    setTimeout(()=>{if(R.phase==='done'&&R.mode==='race')FIN.classList.add('on')},1400)}
  H('fAgain').addEventListener('click',()=>R.start('race'));H('fMenu').addEventListener('click',()=>R.menu());
  H('bMenu').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();R.pause(true)});
  H('bReset').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();R.reset()});
  H('pResume').addEventListener('click',()=>R.pause(false));H('pReset').addEventListener('click',()=>{R.pause(false);R.reset()});
  H('pRestart').addEventListener('click',()=>R.start('race'));H('pMenu').addEventListener('click',()=>R.menu());
  addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='r'&&!e.repeat)R.reset();if(k==='escape'&&R.phase!=='idle')R.pause(!R.paused)});
  return R})();
BOT.prog=PL.prog=0;BOT.th=PL.th=TH0;BOT.lap=PL.lap=0;BOT.finT=PL.finT=null;BOT.best=PL.best=null;BOT.ghost=PL.ghost=0;
// --- pemain: reset otomatis bila nyangkut / keluar lintasan, peringatan SALAH ARAH
function playerWatch(dt){if(RACE.paused||RACE.phase==='idle'||RACE.phase==='lights')return;const s=SIM,th=Math.atan2(s.z,s.x),tn=Math.sin(th)*fwd.x-Math.cos(th)*fwd.z;
  PL.stuck=(s.v<1&&IN.gas&&!IN.brk)?(PL.stuck||0)+dt:0;PL.off=Math.abs(latOf(PL))>14?(PL.off||0)+dt:0;
  if(PL.stuck>3||PL.off>2.5){PL.stuck=PL.off=0;resetVeh(PL,0);C.init=false;TOAST.show('KEMBALI KE LINTASAN',1300)}
  if(RACE.mode==='race'){PL.wrong=(tn<-.35&&s.v>3)?(PL.wrong||0)+dt:Math.max(0,(PL.wrong||0)-dt*2);
    if(PL.wrong>.8){if(!TOAST.isWarn())TOAST.show('⚠ SALAH ARAH',0,true)}else TOAST.hide()}}
// ===== loop =====
function resize(){const w=window.VW?VW():innerWidth,h=window.VH?VH():innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',resize);addEventListener('gamelayout',resize);resize();
const perf={acc:0,n:0,t:0};let t0=performance.now(),frameN=0;
window.__RACE={tick,RACE,PL,BOT,aiDrive,interact,placeOnTrack,rcAt,TH_L,SIM,IN,step,place,camera,R,S,cam,readInput,mb,BK,ENGS,GEAR_V,GRID,DASH,TB,CU,sun,SMOKE,SPEEDFX,PTR,sync,toggleStand};
function loop(t){requestAnimationFrame(loop);const raw=Math.min(.1,(t-t0)/1000);t0=t;tick(raw);
  perfStep(raw);R.render(S,cam)}
function tick(raw){
  readInput();
  if(!RACE.paused){if(BOT.active)aiDrive(BOT,raw||1/60);let dt=raw;while(dt>0){const h=Math.min(dt,1/60);step(h,PL);if(BOT.active)step(h,BOT);interact(h);dt-=h}
    playerWatch(raw);for(const V of [PL,BOT])if(V.ghost>0){V.ghost-=raw;V.mb.visible=(V===PL||BOT.active)&&(V.ghost<=0||Math.floor(V.ghost*10)%2===0)}}
  RACE.update(raw);
  {const na=SIM.v>34;if(na!==tick.na){tick.na=na;elStand.classList.toggle('na',na)}}     // wheelie hanya bisa di bawah ±120 km/jam: tombol diredupkan
  place(PL);
  if(BOT.active){const d=mbB.position.distanceTo(mb.position);BOT.far=d>90;BKB.setLod(mbB.position.distanceTo(cam.position)>16);place(BOT);const near=d<14;if(near!==BOT.near){BOT.near=near;mbB.traverse(o=>{if(o.isMesh)o.castShadow=near})}}
  camera(raw||1/60);
  if(BOT.active){const rd=BKB.getRider();if(rd){cam.getWorldDirection(tmp);const dx=mbB.position.x-cam.position.x,dy=mbB.position.y-cam.position.y,dz=mbB.position.z-cam.position.z;
    rd.visible=(dx*tmp.x+dy*tmp.y+dz*tmp.z)>-2.5&&dx*dx+dz*dz<300*300}}      // pembalap bot (skinned, tanpa culling) hanya digambar bila terlihat
  ENGS.update(raw,SIM,IN,GEAR_V);if(BOT.active)ENGS.bot(raw,BOT.s,mbB.position.distanceTo(cam.position));else ENGS.bot(raw,null,1e9);
  DASH.update(raw,SIM);SMOKE.update(raw||1/60,BOT.active?[PL,BOT]:[PL]);SPEEDFX.update(raw||1/60,SIM);
  // bayangan: diperbarui SETIAP frame setelah fisika (tidak tertinggal saat ngebut) + pusat dikunci ke grid texel (tidak berkedip/berenang)
  {const T=10/sun.shadow.mapSize.x,c=mb.position,pu=Math.round(c.dot(SH_U)/T)*T,pv=Math.round(c.dot(SH_V)/T)*T,pw=c.dot(SUN_DIR);
   sun.target.position.copy(SH_U).multiplyScalar(pu).addScaledVector(SH_V,pv).addScaledVector(SUN_DIR,pw);
   sun.position.copy(sun.target.position).addScaledVector(SUN_DIR,40);sun.target.updateMatrixWorld();sun.updateMatrixWorld()}
  R.shadowMap.needsUpdate=true;frameN++;
}
function perfStep(raw){
  perf.acc+=raw;perf.n++;perf.t+=raw;if(perf.t>2){const a=perf.acc/perf.n;perf.acc=perf.n=perf.t=0;
    if(a>1/48&&DPR>DPR_MIN){DPR=Math.max(DPR_MIN,DPR-.15);R.setPixelRatio(DPR);resize()}            // resolusi dinamis: turun saat berat
    else if(a<1/58&&DPR<DPR_MAX-.01){DPR=Math.min(DPR+.1,DPR_MAX);R.setPixelRatio(DPR);resize()}}
}
readInput();step(1/60,PL);place(PL);camera(1/60);requestAnimationFrame(loop);
if(onReady)onReady({ENGS,R,SIM,RACE});
}

// ===== mulai: tombol "MULAI GAME" membuka audio (kebijakan autoplay Safari/Chrome mobile) =====
function onGameReady(G){const st=document.getElementById('start'),ld=document.getElementById('load');
  if(ld){ld.style.opacity=0;setTimeout(()=>ld.remove(),400)}st.classList.add('on');
  const go=mode=>{G.ENGS.init();st.classList.remove('on');
    const d=document.documentElement;if(matchMedia('(pointer:coarse)').matches&&d.requestFullscreen&&!/iPhone|iPad/.test(navigator.userAgent))
      d.requestFullscreen().then(()=>{try{screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}).catch(()=>{});   // Android: layar penuh + kunci landscape
    try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})}catch(e){}
    setTimeout(()=>G.RACE.start(mode),60)};
  document.getElementById('go').addEventListener('click',()=>go('free'));document.getElementById('goRace').addEventListener('click',()=>go('race'))}
function setProgress(p,msg){const b=document.getElementById('lbar'),m=document.getElementById('lmsg');if(b)b.style.width=(p*100).toFixed(0)+'%';if(m)m.textContent=(msg||'Memuat sirkuit…')+' '+Math.round(p*100)+'%'}
