/* Monsterdle 3D dice: a real d20 for every dice skin. It tumbles, bounces and lands with the rolled number facing the player. */
(function(){
"use strict";
const T3=window.THREE;
if(!T3){window.D3={ok:false};return}
let renderer,canvas;
try{
 canvas=document.createElement("canvas");canvas.className="d3c";
 renderer=new T3.WebGLRenderer({canvas,alpha:true,antialias:true});
 if(!renderer.getContext())throw 0;
}catch(e){window.D3={ok:false};return}
renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
renderer.setClearColor(0x000000,0);
const scene=new T3.Scene(),cam=new T3.OrthographicCamera(-150,150,150,-150,-2000,2000);cam.position.set(0,0,1000);
scene.add(new T3.HemisphereLight(0xfff4e0,0x3a2a22,1.15));
const key=new T3.DirectionalLight(0xffffff,1.9);key.position.set(-0.55,0.9,0.85);scene.add(key);
const rim=new T3.DirectionalLight(0xffd7a0,0.7);rim.position.set(0.7,-0.45,0.5);scene.add(rim);
scene.add(new T3.AmbientLight(0xffffff,0.25));
// soft studio reflections so metal dice (gold, platinum, quicksilver) shine instead of looking black
try{const es=new T3.Scene(),sg=new T3.SphereGeometry(10,32,16),cols=[],P2=sg.attributes.position;
 for(let i=0;i<P2.count;i++){const y=P2.getY(i)/10,c=new T3.Color();if(y>.55)c.setRGB(1.6,1.5,1.35);else if(y>.1)c.setRGB(.85,.78,.7);else if(y>-.25)c.setRGB(.42,.36,.32);else c.setRGB(.12,.1,.09);
  const x=P2.getX(i)/10;if(x<-.6&&y>-.2&&y<.5)c.setRGB(1.9,1.75,1.55);cols.push(c.r,c.g,c.b)}
 sg.setAttribute("color",new T3.Float32BufferAttribute(cols,3));es.add(new T3.Mesh(sg,new T3.MeshBasicMaterial({vertexColors:true,side:T3.BackSide})));
 const pm=new T3.PMREMGenerator(renderer);scene.environment=pm.fromScene(es,.04).texture;pm.dispose()}catch(e){}

/* ---- geometry: icosahedron, one triangle cell per face in a 5x4 texture atlas ---- */
const geo=new T3.IcosahedronGeometry(1,0);
const P=geo.attributes.position,N=20,FACE=[];
for(let f=0;f<N;f++){
 const a=new T3.Vector3().fromBufferAttribute(P,3*f),b=new T3.Vector3().fromBufferAttribute(P,3*f+1),c=new T3.Vector3().fromBufferAttribute(P,3*f+2);
 const cen=a.clone().add(b).add(c).divideScalar(3),n=cen.clone().normalize();
 FACE.push({a,b,c,cen,n});
}
// numbers: opposite faces add up to 21, like a real d20
const num=new Array(N).fill(0);let next=1;
for(let f=0;f<N;f++){if(num[f])continue;let o=-1,best=2;for(let g=0;g<N;g++){if(g===f||num[g])continue;const d=FACE[f].n.dot(FACE[g].n);if(d<best){best=d;o=g}}num[f]=next;num[o]=21-next;next++}
const faceOf={};num.forEach((v,f)=>faceOf[v]=f);
const CW=256,COLS=5,ROWS=4,AW=CW*COLS,AH=CW*ROWS;
const TRI=[[0.5,0.94],[0.05,0.13],[0.95,0.13]];// apex, bottom-left, bottom-right (local cell coords, y up)
const uv=new Float32Array(N*6);
for(let f=0;f<N;f++){const col=f%COLS,row=Math.floor(f/COLS);for(let k=0;k<3;k++){uv[f*6+k*2]=(col+TRI[k][0])/COLS;uv[f*6+k*2+1]=1-(row+1-TRI[k][1])/ROWS}}
geo.setAttribute("uv",new T3.BufferAttribute(uv,2));
const edges=new T3.LineSegments(new T3.EdgesGeometry(geo),new T3.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.55}));

/* ---- skins ---- */
const SK={
 classic:{body:"#8b2e2e",num:"#f6efe0",edge:"#f1d9b0",rough:.42,metal:.08},
 bone:{body:"#ece2c8",num:"#3b2f1a",edge:"#7a6644",rough:.75,metal:0,pat:"speckle"},
 emerald:{body:"#0b6e42",num:"#effff6",edge:"#a8f0c8",rough:.18,metal:.15,pat:"facet"},
 sapphire:{body:"#1b4a96",num:"#eef4ff",edge:"#b9d3ff",rough:.18,metal:.15,pat:"facet"},
 frost:{body:"#bfe2f6",num:"#123e5c",edge:"#ffffff",rough:.2,metal:.05,pat:"frost"},
 ember:{body:"#5a1606",num:"#ffd9a8",edge:"#f97316",rough:.55,metal:.1,glow:"#ff7a1a",pat:"cracks"},
 scale:{body:"#191413",num:"#ff9a3c",edge:"#ff6a1a",rough:.5,metal:.25,glow:"#ff6a10",pat:"scales"},
 phylactery:{body:"#24104a",num:"#d6ffb0",edge:"#a855f7",rough:.35,metal:.2,glow:"#a3e635",pat:"runes"},
 ooze:{body:"#79c040",num:"#1f4d0b",edge:"#e2ffb0",rough:.12,metal:0,opacity:.82,pat:"bubbles"},
 mimic:{body:"#2a2116",num:"#ffb347",edge:"#c8a165",rough:.45,metal:.55,glow:"#ff9a2a",pat:"gears"},
 hydra:{body:"#0c2c1e",num:"#ffc247",edge:"#2fae66",rough:.4,metal:.25,glow:"#ffc247",pat:"scales"},
 obsidian:{body:"#0f141d",num:"#ff8a8a",edge:"#9ca3af",rough:.08,metal:.35,glow:"#f87171",pat:"facet"},
 gilded:{body:"#e8b923",num:"#422006",edge:"#7a4a05",rough:.28,metal:.75},
 swift:{body:"#c7d0db",num:"#0f172a",edge:"#3f4b5c",rough:.12,metal:.85},
 cosmic:{body:"#1b1846",num:"#fde68a",edge:"#e879f9",rough:.3,metal:.2,glow:"#fde68a",pat:"stars"},
 platinum:{body:"#e6e8ec",num:"#0f172a",edge:"#5d6b80",rough:.18,metal:.8}
};
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
function triPath(x,col,row,inset){const p=TRI.map(([u,v])=>[col*CW+u*CW,row*CW+(1-v)*CW]);const cx=(p[0][0]+p[1][0]+p[2][0])/3,cy=(p[0][1]+p[1][1]+p[2][1])/3;x.beginPath();p.forEach(([px,py],i)=>{const qx=cx+(px-cx)*(1-inset),qy=cy+(py-cy)*(1-inset);i?x.lineTo(qx,qy):x.moveTo(qx,qy)});x.closePath();return{cx,cy}}
function shade(hex,k){const c=new T3.Color(hex);if(k>0)c.lerp(new T3.Color(1,1,1),k);else c.multiplyScalar(1+k);return"#"+c.getHexString()}
function pattern(x,s,col,row,cx,cy,glow){
 const X=col*CW,Y=row*CW;x.save();triPath(x,col,row,0);x.clip();
 const p=s.pat;
 if(p==="scales"&&!glow){x.strokeStyle=shade(s.body,.18);x.lineWidth=3;for(let yy=Y;yy<Y+CW;yy+=22)for(let xx=X+((yy/22)%2?11:0);xx<X+CW;xx+=22){x.beginPath();x.arc(xx,yy,13,0,Math.PI);x.stroke()}}
 if(p==="speckle"&&!glow){x.fillStyle="rgba(60,40,20,.25)";for(let i=0;i<40;i++){x.beginPath();x.arc(X+rnd()*CW,Y+rnd()*CW,1+rnd()*2.2,0,7);x.fill()}}
 if(p==="facet"&&!glow){const g=x.createLinearGradient(X,Y,X+CW,Y+CW);g.addColorStop(0,"rgba(255,255,255,.22)");g.addColorStop(.5,"rgba(255,255,255,0)");g.addColorStop(1,"rgba(0,0,0,.18)");x.fillStyle=g;x.fillRect(X,Y,CW,CW)}
 if(p==="frost"&&!glow){x.strokeStyle="rgba(255,255,255,.75)";x.lineWidth=2;for(let i=0;i<6;i++){const ax=X+rnd()*CW,ay=Y+rnd()*CW;for(let k=0;k<6;k++){const an=k*Math.PI/3;x.beginPath();x.moveTo(ax,ay);x.lineTo(ax+Math.cos(an)*14,ay+Math.sin(an)*14);x.stroke()}}}
 if(p==="cracks"){x.strokeStyle=glow?s.glow:"#2a0a02";x.lineWidth=glow?3:4;for(let i=0;i<4;i++){let ax=cx+(rnd()-.5)*120,ay=cy+(rnd()-.5)*110;x.beginPath();x.moveTo(ax,ay);for(let k=0;k<5;k++){ax+=(rnd()-.5)*50;ay+=(rnd()-.5)*50;x.lineTo(ax,ay)}x.stroke()}}
 if(p==="runes"){x.strokeStyle=glow?s.glow:shade(s.body,.25);x.lineWidth=glow?2.5:2;x.globalAlpha=glow?.55:.8;const rr=88;for(let k=0;k<6;k++){const an=k*Math.PI/3+.3,rx=cx+Math.cos(an)*rr*.62,ry=cy+Math.sin(an)*rr*.5;x.beginPath();x.moveTo(rx-6,ry-8);x.lineTo(rx,ry+8);x.lineTo(rx+6,ry-8);x.moveTo(rx-6,ry);x.lineTo(rx+6,ry);x.stroke()}x.globalAlpha=1}
 if(p==="stars"){x.fillStyle=glow?"#fff6d0":"#ffffff";for(let i=0;i<26;i++){x.globalAlpha=glow?.6:.85;x.beginPath();x.arc(X+rnd()*CW,Y+rnd()*CW,glow?1.6:.6+rnd()*1.6,0,7);x.fill()}x.globalAlpha=1}
 if(p==="bubbles"&&!glow){x.strokeStyle="rgba(255,255,255,.55)";x.lineWidth=2;for(let i=0;i<9;i++){x.beginPath();x.arc(X+rnd()*CW,Y+rnd()*CW,3+rnd()*9,0,7);x.stroke()}}
 if(p==="gears"){if(!glow){x.strokeStyle=shade(s.edge,-.25);x.lineWidth=3;[[cx-62,cy+38,24],[cx+60,cy+40,20],[cx,cy-66,16]].forEach(([gx,gy,gr])=>{x.beginPath();x.arc(gx,gy,gr,0,7);x.stroke();for(let k=0;k<10;k++){const an=k*Math.PI/5;x.beginPath();x.moveTo(gx+Math.cos(an)*gr,gy+Math.sin(an)*gr);x.lineTo(gx+Math.cos(an)*(gr+6),gy+Math.sin(an)*(gr+6));x.stroke()}});x.fillStyle=shade(s.edge,-.1);[[cx-80,cy+60],[cx+80,cy+60],[cx,cy-88]].forEach(([rx,ry])=>{x.beginPath();x.arc(rx,ry,4,0,7);x.fill()})}
  // glowing mimic eyes on a few faces
  if((col+row*COLS)%3===0){x.fillStyle=glow?"#ff8a1a":"#3a1a05";[[cx-44,cy-34],[cx+44,cy-34]].forEach(([ex,ey])=>{x.beginPath();x.ellipse(ex,ey,11,7,0,0,7);x.fill();if(!glow){x.fillStyle="#ff9a2a";x.beginPath();x.ellipse(ex,ey,8,5,0,0,7);x.fill();x.fillStyle="#1a0a00";x.beginPath();x.ellipse(ex,ey,2,5,0,0,7);x.fill();x.fillStyle="#3a1a05"}})}}
 x.restore();
}
function atlas(id,glow){
 const s=SK[id]||SK.classic,c=document.createElement("canvas");c.width=AW;c.height=AH;const x=c.getContext("2d");seed=11+id.length*97;
 x.fillStyle=glow?"#000":s.body;x.fillRect(0,0,AW,AH);
 for(let f=0;f<N;f++){
  const col=f%COLS,row=Math.floor(f/COLS);
  if(!glow){const t=triPath(x,col,row,0);const g=x.createRadialGradient(t.cx-30,t.cy-40,10,t.cx,t.cy,150);g.addColorStop(0,shade(s.body,.12));g.addColorStop(1,shade(s.body,-.14));x.fillStyle=g;x.fill()}
  const {cx,cy}=triPath(x,col,row,0);
  if(s.pat)pattern(x,s,col,row,cx,cy,glow);
  // bevelled rim
  triPath(x,col,row,.02);x.lineWidth=glow?6:12;x.strokeStyle=glow?(s.glow||"#000"):s.edge;if(glow&&!s.glow){}else x.stroke();
  if(!glow){triPath(x,col,row,.09);x.lineWidth=2;x.strokeStyle=shade(s.body,-.35);x.stroke()}
  // the number
  const v=num[f],tx=String(v),fs=v>9?78:92,ny=cy+4;
  x.font=`bold ${fs}px Georgia,"Times New Roman",serif`;x.textAlign="center";x.textBaseline="middle";
  if(glow){if(s.glow){x.fillStyle=s.glow;x.shadowColor=s.glow;x.shadowBlur=18;x.fillText(tx,cx,ny);x.shadowBlur=0}}
  else{x.fillStyle="rgba(0,0,0,.35)";x.fillText(tx,cx+2,ny+3);x.fillStyle=s.num;x.fillText(tx,cx,ny)}
  if(v===6||v===9){x.fillRect(cx-18,ny+fs*.42,36,6)}
 }
 const t=new T3.CanvasTexture(c);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=4;return t;
}
const cache={};
function material(id){
 if(cache[id])return cache[id];
 const s=SK[id]||SK.classic;
 const m=new T3.MeshStandardMaterial({map:atlas(id,false),roughness:s.rough,metalness:s.metal,flatShading:true,transparent:!!s.opacity,opacity:s.opacity||1});
 m.envMapIntensity=s.metal>.5?1.15:.55;
 if(s.glow){m.emissiveMap=atlas(id,true);m.emissive=new T3.Color(0xffffff);m.emissiveIntensity=.9}
 return cache[id]={m,s};
}
const mesh=new T3.Mesh(geo);mesh.add(edges);scene.add(mesh);

/* ---- orientation that shows number v upright to the camera ---- */
const TILT=new T3.Quaternion().setFromEuler(new T3.Euler(-0.26,0,0));
function faceUp(v,yaw){
 const F=FACE[faceOf[v]],z=F.n.clone(),y=F.a.clone().sub(F.cen);y.sub(z.clone().multiplyScalar(y.dot(z))).normalize();const x=y.clone().cross(z);
 const m=new T3.Matrix4().makeBasis(x,y,z).transpose();const q=new T3.Quaternion().setFromRotationMatrix(m);
 return new T3.Quaternion().setFromAxisAngle(new T3.Vector3(0,0,1),yaw||0).multiply(TILT).multiply(q);
}
function spanX(q){let lo=1e9,hi=-1e9;const v=new T3.Vector3();for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyQuaternion(q);lo=Math.min(lo,v.x);hi=Math.max(hi,v.x)}return hi-lo}

/* ---- state and loop ---- */
let W=300,H=300,host=null,raf=0,st=null,glowBase=.9,fx=[];
const ease=t=>1-Math.pow(1-t,3);
function size(w,h,cssW,cssH){W=w;H=h;cam.left=-w/2;cam.right=w/2;cam.top=h/2;cam.bottom=-h/2;cam.updateProjectionMatrix();renderer.setSize(cssW,cssH,false);canvas.style.width=cssW+"px";canvas.style.height=cssH+"px"}
function place(px,py,pw){// frame pixel position and on-screen width of the die
 st.tx=px-W/2;st.ty=H/2-py;st.tw=pw}
function frame(now){
 raf=0;if(!st)return;
 const t=Math.min(1,(now-st.t0)/st.T);
 let x=st.tx,y=st.ty,sx=1,sy=1,q;
 if(st.mode==="throw"){
  const e=ease(t);q=st.qEnd.clone().multiply(new T3.Quaternion().setFromAxisAngle(st.axis,st.turns*Math.pow(1-e,1.6)));
  let off=0;if(t<.56){const k=t/.56;off=H*.85*(1-k*k)}else if(t<.8){const k=(t-.56)/.24;off=H*.13*Math.sin(Math.PI*k)}else if(t<.94){const k=(t-.8)/.14;off=H*.035*Math.sin(Math.PI*k)}
  const hit=Math.max(0,1-Math.abs(t-.56)/.05)+.6*Math.max(0,1-Math.abs(t-.8)/.04);sx=1+.07*hit;sy=1-.1*hit;
  y+=off;x-=W*.2*(1-e);
  if(t>=1){st.mode="rest";st.t1=now}
 }else if(st.mode==="idle"){q=st.qEnd.clone().multiply(new T3.Quaternion().setFromAxisAngle(new T3.Vector3(0,1,0),Math.sin((now-st.t0)/900)*.35));y+=Math.sin((now-st.t0)/700)*4}
 else{q=st.qEnd;y+=Math.sin((now-st.t1)/650)*2.5}
 // smooth tracking when the die is moved (backdrop animations)
 const kf=st.mode==="throw"?1:.25;st.cx+=(x-st.cx)*kf;st.cy+=(y-st.cy)*kf;st.cw+=(st.tw-st.cw)*kf;
 const s=st.cw/st.span;
 // effects
 let em=glowBase,sh=0,spin=0,hop=0;for(let i=fx.length-1;i>=0;i--){const f=fx[i],k=(now-f.t0)/f.d;if(k>=1){fx.splice(i,1);continue}
  if(f.k==="pulse")em+=f.a*Math.sin(Math.PI*k);
  if(f.k==="flash"){em+=f.a*(1-k);const b=1+.08*Math.sin(Math.PI*k);sx*=b;sy*=b}
  if(f.k==="chomp"){const w=Math.sin(k*Math.PI*6)*(1-k);sy*=1-.12*w;sx*=1+.06*w}
  if(f.k==="shake"){sh+=Math.sin(k*60)*6*(1-k)}
  if(f.k==="spin"){const e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;spin+=e*Math.PI*2*f.a}
  if(f.k==="hop"){hop+=Math.sin(Math.PI*k)*H*.14*f.a;const b=1+.05*Math.sin(Math.PI*k);sx*=b;sy*=b}}
 if(spin)q=new T3.Quaternion().setFromAxisAngle(new T3.Vector3(0,1,0),spin).multiply(q);
 mesh.position.set(st.cx+sh,st.cy+hop,0);
 mesh.scale.set(s*sx,s*sy,s);mesh.quaternion.copy(q);
 if(st.mat.m.emissiveMap)st.mat.m.emissiveIntensity=Math.max(0,em);
 renderer.render(scene,cam);
 if(host&&host.isConnected&&!host.closest("#roll").hidden)raf=requestAnimationFrame(frame);else st=null;
}
function start(){if(!raf)raf=requestAnimationFrame(frame)}
function attach(el){host=el;if(canvas.parentNode!==el)el.appendChild(canvas)}
window.D3={ok:true,canvas,
 attach,size,
 skin(id){const m=material(id);mesh.material=m.m;edges.material.color.set(m.s.edge);edges.material.opacity=m.s.metal>.5?.35:.55;glowBase=m.s.glow?.9:0;return m},
 // throw the die so it lands showing v; frame position px,py and on-screen width pw (in frame pixels)
 roll(v,T,px,py,pw,id){const m=this.skin(id);const yaw=(Math.random()-.5)*.3,qEnd=faceUp(v,yaw);const axis=new T3.Vector3(Math.random()-.5,Math.random()-.5,Math.random()*.3).normalize();
  st={mode:"throw",t0:performance.now(),T,qEnd,axis,turns:5*Math.PI+Math.random()*2*Math.PI,mat:m,span:spanX(qEnd),tx:0,ty:0,tw:pw,cx:0,cy:0,cw:pw};place(px,py,pw);st.cx=st.tx;st.cy=st.ty;fx=[];start()},
 idle(v,px,py,pw,id){const m=this.skin(id);const qEnd=faceUp(v,0);st={mode:"idle",t0:performance.now(),T:1,qEnd,mat:m,span:spanX(qEnd),tw:pw,cx:0,cy:0,cw:pw};place(px,py,pw);st.cx=st.tx;st.cy=st.ty;fx=[];start()},
 move(px,py,pw){if(st)place(px,py,pw)},
 fx(k,a,d){fx.push({k,a:a||1,d:d||700,t0:performance.now()});start()},
 dim(){glowBase=0;if(st&&st.mat.m.emissiveMap)st.mat.m.emissiveIntensity=0},
 stop(){st=null}
};
})();
