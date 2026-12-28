// Modela roupas como campos de distância e exporta malhas compactas (base64 em .json)
import { MeshoptSimplifier } from 'meshoptimizer';
import fs from 'fs';
await MeshoptSimplifier.ready;
const {abs,sin,cos,max,min,sqrt,hypot,atan2,PI,floor,exp,pow}=Math;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, mix=(a,b,t)=>a+(b-a)*t;
const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const smin=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*h*k/6};
const smax=(a,b,k)=>-smin(-a,-b,k);
// ruído
const hash=(x,y,z)=>{let h=(x*374761393+y*668265263+z*2147483647)|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967295};
const noise=(x,y,z)=>{const X=floor(x),Y=floor(y),Z=floor(z);let u=x-X,v=y-Y,w=z-Z;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
 const g=(i,j,k)=>hash(X+i,Y+j,Z+k);
 return mix(mix(mix(g(0,0,0),g(1,0,0),u),mix(g(0,1,0),g(1,1,0),u),v),mix(mix(g(0,0,1),g(1,0,1),u),mix(g(0,1,1),g(1,1,1),u),v),w)*2-1};
const ridge=x=>{const r=1-abs(x);return r*r};
// perfil suave por pontos [y,valor]
const prof=pts=>{const n=pts.length;return y=>{if(y<=pts[0][0])return pts[0][1];if(y>=pts[n-1][0])return pts[n-1][1];
 let i=0;while(y>pts[i+1][0])i++;const [y0,a]=pts[i],[y1,b]=pts[i+1];const h=y1-y0,t=(y-y0)/h;
 const sl=j=>{if(j<=0||j>=n-1)return 0;const d0=(pts[j][1]-pts[j-1][1])/(pts[j][0]-pts[j-1][0]),d1=(pts[j+1][1]-pts[j][1])/(pts[j+1][0]-pts[j][0]);return d0*d1<=0?0:2*d0*d1/(d0+d1)};
 const m0=i===0?(b-a)/h:sl(i),m1=i+1===n-1?(b-a)/h:sl(i+1);const t2=t*t,t3=t2*t;
 return (2*t3-3*t2+1)*a+(t3-2*t2+t)*h*m0+(-2*t3+3*t2)*b+(t3-t2)*h*m1}};
const superE=(x,z,w,d,n)=>{const ax=abs(x)/w+1e-6,az=abs(z)/d+1e-6;const k=pow(pow(ax,n)+pow(az,n),1/n);
 const kk=pow(k,1-n);const gx=kk*pow(ax,n-1)/w,gz=kk*pow(az,n-1)/d;return (k-1)/hypot(gx,gz)};
const tronco=(W,D,n=2.35)=>(x,y,z)=>{const w=W(y),d=D(y),e=.01;const s=(W(y+e)-W(y-e))/(2*e);return superE(x,z,w,d,n)/sqrt(1+min(s*s,9)*.8)};
// manga: segmento com raio variável e seção elíptica
const seg=(p,a,b,ra,rb,flat=1)=>{const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],L2=bx*bx+by*by+bz*bz,px=p[0]-a[0],py=p[1]-a[1],pz=p[2]-a[2];
 const tt=(px*bx+py*by+pz*bz)/L2,t=clamp(tt,-.05,1.4);const qx=px-bx*t,qy=py-by*t,qz=(pz-bz*t)/flat;return [(hypot(qx,qy,qz)-mix(ra,rb,t))*(flat<1?.9:1),tt*sqrt(L2),sqrt(L2)]};
const cap=(p,a,b,r)=>{const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=p[0]-a[0],py=p[1]-a[1],pz=p[2]-a[2];const t=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz));return hypot(px-bx*t,py-by*t,pz-bz*t)-r};
const poly=(p,pts,r)=>{let d=9;for(let i=0;i<pts.length-1;i++)d=min(d,cap(p,pts[i],pts[i+1],r));return d};
const curva=(pts,n=14)=>{const o=[];for(let i=0;i<pts.length-1;i++){const p0=pts[max(i-1,0)],p1=pts[i],p2=pts[i+1],p3=pts[min(i+2,pts.length-1)];for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;o.push([0,1,2].map(c=>.5*(2*p1[c]+(p2[c]-p0[c])*t+(2*p0[c]-5*p1[c]+4*p2[c]-p3[c])*t2+(3*p1[c]-p0[c]-3*p2[c]+p3[c])*t3)))}}o.push(pts.at(-1));return o};
// faixa em relevo com pesponto; c = distância da borda para dentro
const barra=(c,larg,alt=.006)=>alt*ss(larg+.012,larg-.004,c)-.0045*exp(-pow((c-larg-.004)/.006,2));
// dobras de caimento: linhas ao longo de uma direção
const dobra=(p,dx,dy,f,seed,warp=1.2)=>{const u=p[0]*dy-p[1]*dx,v=p[0]*dx+p[1]*dy;const n=noise(u*f*.4+seed,v*f*.32,p[2]*2.2+seed)*warp;const g=noise(u*2.1+seed*2,v*2.3+seed,p[2]*2);return (ridge(clamp(noise(u*f*.8+n*1.9+seed*3,v*f*.24+seed,p[2]*2.4+seed*7)*1.05,-1,1))-.33)*ss(-.55,.45,g)};
const T=.027;

function camisaBase(o){
 const body=tronco(prof(o.W),prof(o.D),o.n||2.4);
 return p=>{const [x,y,z]=p,ax=abs(x),q=[ax,y,z];
  let s=body(x,y,z),c=9,cm=9;
  if(o.manga){const M=o.manga;let r=seg(q,M.pts[0],M.pts[1],M.r[0],M.r[1],M.flat);let d=r[0];
   if(M.pts[2]){const r2=seg(q,M.pts[1],M.pts[2],M.r[1],M.r[2],M.flat);d=smin(max(d,r[1]-r[2]-.05),max(r2[0],-r2[1]-.05),.05);r=r2;}
   // só vale para fora do ombro
   d=max(d,-(ax-M.dentro));cm=ax>M.lim?r[2]-r[1]:9;
   const costura=.004*exp(-pow((ax-M.pts[0][0]-.02+(y-M.pts[0][1])*.12)/.007,2))*ss(.02,-.02,s-.05);
   const wr=M.dob*(dobra([ax+z*.4,y,z],M.pts[1][0]-M.pts[0][0],M.pts[1][1]-M.pts[0][1],7,3+(x>0?0:5))*.6+ridge(noise(ax*5,y*9+(x>0?2:9),z*6))*.55-.25);
   const lonj=ss(.0,.1,cm);d-=wr*lonj;if(cm<.35)d-=barra(cm,M.punho||.035,M.punhoAlt||.005);
   s=smin(s,d,o.k||.07);s+=costura;}
  return [s,cm];}
}
const pecas={};
// ---------- camiseta oversized
{
 const b=camisaBase({W:[[-.75,.44],[-.2,.43],[.3,.425],[.47,.42],[.56,.36],[.645,.17],[.70,.13],[.9,.12]],D:[[-.75,.2],[0,.2],[.35,.205],[.5,.17],[.6,.12],[.7,.1],[.9,.1]],
  manga:{pts:[[.36,.47,0],[.66,.13,.01]],r:[.15,.165],flat:.72,dentro:.27,lim:.485,dob:.013,punho:.035}});
 pecas.camiseta={box:[[-.92,-.8,-.32],[.92,.75,.32]],tris:15000,f:p=>{let [x,y,z]=p;let [s,cm]=b(p);
  const neck=(z>0?mix(.60,.535,ss(0,.08,z)):.625)+3.1*x*x;const cn=neck-y,ch=y+.70+.015*sin(x*5);
  const corpo=ss(.03,.2,cm<9?1:1);
  s-=.017*dobra(p,.25*(x>0?1:-1),-1,5.2,z>0?1:6)*ss(.62,.35,y)+.012*dobra(p,.8*(x>0?-1:1),-1,6,z>0?2:8)*ss(.5,.1,y)*ss(-.72,-.4,y)+.006*noise(x*4,y*4,z*4);
  s-=barra(ch,.04,.004);if(cn<.12)s-=barra(cn,.032,.007);
  let sh=smax(s,-(s+T),.004);return max(sh,-ch,-cn,-cm)}};
}
// ---------- regata cropped
{
 const W=prof([[-.4,.33],[-.1,.32],[.2,.345],[.4,.35],[.55,.3],[.66,.24],[.72,.22]]),D=prof([[-.4,.17],[0,.17],[.25,.205],[.45,.17],[.6,.1],[.7,.075]]);const b=tronco(W,D,2.3);
 pecas.regata={box:[[-.5,-.45,-.3],[.5,.8,.3]],tris:11000,f:p=>{const [x,y,z]=p,ax=abs(x);let s=b(x,y,z);
  const neck=(z>0?.36:.47)+5.2*x*x+9*x*x*x*x;const cn=neck-y,ch=y+.34;
  const cv=hypot((ax-.41)/.17,(y-.60)/.29)-1;const ca=cv*.19;
  s-=.013*dobra(p,.5*(x>0?-1:1),-1,6,z>0?1:5)*ss(.3,-.1,y)+.008*dobra(p,1,.1,5,9)*ss(-.3,.1,y)*ss(.3,.1,y)+.004*noise(x*5,y*5,z*5);
  s-=barra(ch,.03,.004);if(cn<.1)s-=barra(cn,.022,.006);if(ca<.1)s-=barra(ca,.02,.006);
  return max(smax(s,-(s+T),.004),-ch,-cn,-ca,y-.695)}};
}
// ---------- moletom com capuz
{
 const b=camisaBase({W:[[-.8,.36],[-.66,.41],[-.5,.45],[0,.45],[.35,.44],[.48,.42],[.58,.35],[.68,.19],[.74,.15],[.9,.13]],D:[[-.8,.19],[-.66,.21],[-.5,.235],[0,.235],[.35,.23],[.5,.19],[.62,.14],[.72,.13],[.9,.12]],k:.08,
  manga:{pts:[[.36,.45,0],[.64,-.03,.0],[.70,-.52,.09]],r:[.155,.135,.10],flat:.86,dentro:.27,lim:.53,dob:.026,punho:.09,punhoAlt:-.012}});
 const cord=curva([[.055,.60,.155],[.07,.50,.235],[.075,.38,.262],[.08,.24,.268]]),cord2=curva([[-.055,.60,.155],[-.065,.50,.235],[-.075,.36,.262],[-.07,.16,.268]]);
 pecas.moletom={box:[[-.92,-.85,-.42],[.92,1.12,.42]],tris:24000,f:p=>{const [x,y,z]=p,ax=abs(x);let [s,cm]=b(p);
  const ch=y+.78;
  // capuz
  const hy=y-.80,hz=z+.05;let h=(hypot(x/.215,hy/.27,hz/.225)-1)*.215;h-=.012*dobra(p,.2,-1,5,4)+.01*noise(x*6,y*6,z*6);h-=.004*exp(-pow(x/.007,2));
  const ab=(hypot(x/.135,(y-.80-.05*0)/.225,(z-.2)/.21)-1)*.135; // abertura
  s-=.02*dobra(p,.3*(x>0?1:-1),-1,4.4,z>0?1:6)*ss(.62,.3,y)*ss(-.68,-.45,y)+.02*ridge(noise(x*2.6,y*7,z*3+4))*ss(-.35,-.62,y)*ss(-.7,-.62,y)+.007*noise(x*4,y*4,z*4);
  if(z>0){const px=.27-.10*ss(-.38,-.12,y)*1;const d=max(ax-px,abs(y+.33)-.2);s-=.013*ss(.008,-.008,d)-.005*exp(-pow((d+.022)/.005,2))*ss(.0,-.01,d)}
  s-=barra(ch,.10,-.012);
  s=smin(smax(s,y-.72,.06),h,.07);
  const cb=-ab;if(ab<.1&&z>0&&y>.52)s-=barra(ab,.03,.007);
  let sh=max(smax(s,-(s+T*1.25),.005),-ch,-cm,-ab);
  sh=min(sh,poly(p,cord,.0095),poly(p,cord2,.0095),cap(p,cord.at(-1),[.081,.205,.268],.013),cap(p,cord2.at(-1),[-.07,.125,.268],.013));
  return sh}};
}
// ---------- jaqueta bomber
{
 const b=camisaBase({W:[[-.7,.33],[-.6,.36],[-.46,.45],[0,.46],[.35,.45],[.48,.43],[.58,.35],[.67,.17],[.74,.145],[.9,.14]],D:[[-.7,.19],[-.6,.2],[-.46,.25],[0,.245],[.35,.235],[.5,.19],[.62,.13],[.7,.125],[.9,.12]],k:.08,
  manga:{pts:[[.36,.45,0],[.66,-.02,.0],[.73,-.50,.09]],r:[.165,.15,.105],flat:.88,dentro:.27,lim:.54,dob:.03,punho:.085,punhoAlt:-.014}});
 pecas.jaqueta={box:[[-.96,-.72,-.36],[.96,.86,.36]],tris:22000,f:p=>{const [x,y,z]=p,ax=abs(x);let [s,cm]=b(p);const ch=y+.66;
  const cn=(z>0?mix(.76,.71,ss(0,.1,z)):.775)-y;
  s-=.024*dobra(p,.3*(x>0?1:-1),-1,4.2,z>0?2:7)*ss(.6,.3,y)*ss(-.56,-.3,y)+.026*ridge(noise(x*2.4,y*6.5,z*3+2))*ss(-.2,-.5,y)*ss(-.56,-.48,y)+.007*noise(x*4,y*4,z*4);
  if(z>0){s-=.012*ss(.05,.035,ax)-.011*exp(-pow(x/.007,2))+.004*exp(-pow((ax-.02)/.005,2));
   const u=(ax-.30)*.87+(y+.2)*.5,v=-(ax-.30)*.5+(y+.2)*.87;const pk=max(abs(u)-.018,abs(v)-.12);s-=.009*ss(.004,-.004,pk)}
  s-=barra(ch,.095,-.012);s-=ss(.10,.09,cn)*(-.004)+(-.005)*exp(-pow((cn-.095)/.007,2));
  let sh=max(smax(s,-(s+T*1.2),.005),-ch,-cm,-cn);
  if(z>0&&y>.2)sh=min(sh,cap(p,[.0,.655,.158],[.004,.60,.182],.011));
  return sh}};
}
// ---------- vestido midi de alças
{
 const W=prof([[-1.25,.62],[-.9,.53],[-.4,.38],[0,.255],[.12,.232],[.25,.25],[.42,.30],[.6,.31]]),D=prof([[-1.25,.50],[-.9,.42],[-.4,.29],[0,.18],[.12,.165],[.25,.18],[.40,.215],[.6,.2]]);const b=tronco(W,D,2.1);
 const al=[1,-1].map(s=>curva([[.165*s,.44,.165],[.178*s,.58,.12],[.18*s,.70,.02],[.17*s,.60,-.10],[.155*s,.44,-.17],[.15*s,.33,-.185]]));
 pecas.vestido={box:[[-.8,-1.3,-.68],[.8,.78,.68]],tris:22000,f:p=>{const [x,y,z]=p,ax=abs(x);let s=b(x,y,z);
  const th=atan2(z/.8,x),A=.066*pow(ss(.10,-1.1,y),1.1);
  const w=noise(cos(th)*1.6,y*.6,sin(th)*1.6)*1.5;
  s-=A*(cos(th*9+w*1.6+.5)*.65+cos(th*15-w*2.2+1)*.32)+.05*A*noise(x*8,y*3,z*8);
  s-=.009*dobra(p,x>0?.4:-.4,1,8,3)*ss(.0,.14,y)*ss(.42,.2,y)+.006*ridge(noise(th*7,y*3,2))*ss(-.12,.08,y)*ss(.12,.09,y);
  // cintura
  s-=.008*ss(.03,.022,abs(y-.115))-.004*exp(-pow((abs(y-.115)-.032)/.006,2));
  // busto
  if(z>0){const bx=hypot((ax-.125)/.13,(y-.33)/.13);s-=.03*ss(1.1,0,bx)+.004*exp(-pow((ax-.125-(y-.2)*.05)/.006,2))*ss(.3,.18,y)*ss(.14,.18,y)}
  const top=mix(.36,.42+.05*exp(-pow((ax-.16)/.07,2))-.05*exp(-pow(x/.09,2)),ss(-.09,.09,z))-y;
  const ch=y+1.2+.02*sin(th*3);s-=barra(ch,.03,.004);if(top<.1)s-=barra(top,.018,.005);
  let sh=max(smax(s,-(s+T*(.9+.8*ss(-.1,-.9,y))),.004),-ch,-top);
  for(const a of al)sh=min(sh,poly(p,a,.0115));return sh}};
}
// ---------- saia plissada
{
 const W=prof([[-.95,.60],[-.5,.49],[0,.36],[.22,.27],[.4,.262]]),D=prof([[-.95,.46],[-.5,.36],[0,.255],[.22,.19],[.4,.185]]);const b=tronco(W,D,2.1);
 pecas.saia={box:[[-.75,-1,-.6],[.75,.42,.6]],tris:18000,f:p=>{const [x,y,z]=p;let s=b(x,y,z);const th=atan2(z/.8,x);
  const A=.031*ss(.24,-.5,y);const u=th*12/PI+noise(x*1.5,y*.8,z*1.5)*.18;const f=u-floor(u);const pl=f<.76?.5-.5*cos(PI*f/.76):.5+.5*cos(PI*(f-.76)/.24);
  s-=A*(pl*2-1)+.012*ss(.2,-.9,y)*cos(th*4+1);
  s-=.009*ss(.245,.255,y)-.004*exp(-pow((y-.245)/.006,2));const ch=y+.9;s-=barra(ch,.022,.003);
  return max(smax(s,-(s+T*(1+1.1*ss(.1,-.5,y))),.004),-ch,y-.36)}};
}
// ---------- calça wide leg / bermuda
const calca=(hem,larg,seed,ox)=>{const W=prof([[-.2,.27],[0,.355],[.12,.378],[.34,.335],[.5,.30],[.62,.292]]),D=prof([[-.2,.15],[0,.215],[.12,.235],[.3,.21],[.5,.18],[.62,.172]]);const b=tronco(W,D,2.3);
 return p=>{const [x,y,z]=p,ax=abs(x),q=[ax,y,z];let s=max(b(x,y,z),-(y+.02));
  const t=clamp((.1-y)/1.4);const cx=mix(.196,ox,t),up=1-.3*ss(.0,.26,y),rx=mix(.19,larg,t)*up,rz=mix(.222,larg*.92,t)*up;let l=max(superE(ax-cx,z-.0,rx,rz,2.2),y-.26);
  l-=.018*dobra([x,y,z],.05*(x>0?1:-1),-1,6,seed+(x>0?0:4)+(z>0?0:9))*ss(.05,-.4,y)+.022*ridge(noise(ax*3+seed,y*5.5,z*3+(x>0?1:5)))*ss(-.25,.02,y)*ss(.25,.05,y);
  l-=.006*exp(-pow((ax-cx)/.012,2))*ss(.1,-.2,y);
  s=smin(s,l,.05);
  s-=.012*dobra([x,y,z],x>0?.8:-.8,.6,6,seed+2)*ss(.45,.2,y)*ss(-.1,.1,y)+.005*noise(x*4,y*4,z*4);
  // cós, vista e bolsos
  s-=.008*ss(.522,.532,y)-.004*exp(-pow((y-.522)/.006,2));
  if(z>0){s+=.005*exp(-pow((x-.0)/.006,2))*ss(.12,.2,y)*ss(.53,.51,y);const jd=hypot(x+.0,(y-.24)*.45)-.055;s+=.0035*exp(-pow(jd/.005,2))*(x>0?1:0)*ss(.15,.2,y)*ss(.53,.51,y);
   const u=(ax-.215)*.93+(y-.42)*.36;s+=.007*exp(-pow(u/.007,2))*ss(.27,.30,y)*ss(.53,.51,y);}
  const ch=y-hem;s-=barra(ch,.035,.004);
  let sh=max(smax(s,-(s+T),.004),-ch,y-.6);
  if(z>0&&y>.4)sh=min(sh,(hypot(x-.012,y-.563,(z-.187)*1.6)-.017));
  return sh}};
pecas.calca={box:[[-.7,-1.35,-.36],[.7,.68,.36]],tris:20000,f:calca(-1.28,.235,1,.29)};
pecas.bermuda={box:[[-.6,-.5,-.36],[.6,.68,.36]],tris:14000,f:calca(-.42,.31,5,.30)};
// ---------- bolsa tote
{
 const al=[1,-1].map(s=>curva([[-.2,.18,.125*s],[-.2,.36,.12*s],[-.17,.62,.085*s],[0,.76,.06*s],[.17,.62,.085*s],[.2,.36,.12*s],[.2,.18,.125*s]]));
 pecas.bolsa={box:[[-.55,-.55,-.28],[.55,.85,.28]],tris:13000,f:p=>{const [x,y,z]=p;const w=mix(.40,.44,ss(-.45,.35,y)),d=mix(.135,.115,ss(-.45,.35,y));
  const r=.05;const qx=max(abs(x)-w+r,0),qy=max(-(y+.45)+r,0),qz=max(abs(z)-d+r,0);let s=hypot(qx,qy,qz)-r+min(max(abs(x)-w+r,abs(z)-d+r,-(y+.45)+r),0);
  s-=.012*dobra(p,.4*(x>0?1:-1),-1,4,z>0?1:7)*ss(-.42,-.1,y)+.01*noise(x*3,y*3,z*2+1)+.004*exp(-pow((abs(x)-w+.03)/.006,2));
  const ct=.36-y;s-=barra(ct,.045,.005);
  let sh=max(smax(s,-(s+T*1.2),.004),-ct);
  for(const a of al){let m=9;for(let i=0;i<a.length-1;i++){const q=[x,y,z],A=a[i],B=a[i+1];const bx=B[0]-A[0],by=B[1]-A[1],bz=B[2]-A[2];const t=clamp(((x-A[0])*bx+(y-A[1])*by+(z-A[2])*bz)/(bx*bx+by*by+bz*bz));const ex=x-A[0]-bx*t,ey=y-A[1]-by*t,ez=z-A[2]-bz*t;const L=hypot(bx,by);const lat=abs(ex*by/L-ey*bx/L),nor=hypot(ez,(ex*bx+ey*by)/L);m=min(m,hypot(max(lat-.022,0),nor)-.009)}sh=min(sh,m)}
  return sh}};
}

function malha(nome,{box,f,tris}){
 const h=.0115,[a,b]=box,N=[0,1,2].map(i=>Math.ceil((b[i]-a[i])/h)+1),[nx,ny,nz]=N;const v=new Float32Array(nx*ny*nz);
 const id=(i,j,k)=>i+nx*(j+ny*k);
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)v[id(i,j,k)]=f([a[0]+i*h,a[1]+j*h,a[2]+k*h]);
 const vi=new Int32Array(nx*ny*nz).fill(-1),pos=[];
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let sx=0,sy=0,sz=0,c=0;const g=[];for(let q=0;q<8;q++)g[q]=v[id(i+(q&1),j+(q>>1&1),k+(q>>2&1))];
  let neg=0;for(const e of g)if(e<0)neg++;if(neg===0||neg===8)continue;
  for(let q=0;q<8;q++)for(const ax of[1,2,4]){if(q&ax)continue;const r=q|ax;if((g[q]<0)===(g[r]<0))continue;const t=g[q]/(g[q]-g[r]);sx+=(q&1)+(ax===1?t:0);sy+=(q>>1&1)+(ax===2?t:0);sz+=(q>>2&1)+(ax===4?t:0);c++}
  vi[id(i,j,k)]=pos.length/3;pos.push(a[0]+(i+sx/c)*h,a[1]+(j+sy/c)*h,a[2]+(k+sz/c)*h)}
 const ind=[];const quad=(p,q,r,s,fl)=>{if(p<0||q<0||r<0||s<0)return;fl?ind.push(p,q,r,p,r,s):ind.push(p,r,q,p,s,r)};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const o=v[id(i,j,k)]<0;
  if(o!==(v[id(i+1,j,k)]<0))quad(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],o);
  if(o!==(v[id(i,j+1,k)]<0))quad(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],o);
  if(o!==(v[id(i,j,k+1)]<0))quad(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],o);}
 const e=.004,grad=p=>{const g=[0,1,2].map(i=>{const q=[...p],r=[...p];q[i]+=e;r[i]-=e;return f(q)-f(r)});const l=hypot(...g)||1;return g.map(x=>x/l)};
 const P=new Float32Array(pos),I=new Uint32Array(ind),NN=new Float32Array(P.length);
 for(let i=0;i<P.length;i+=3){const p=[P[i],P[i+1],P[i+2]];const g=grad(p);NN.set(g,i)}
 const [si]=MeshoptSimplifier.simplifyWithAttributes(I,P,3,NN,3,[.35,.35,.35],null,tris*3,.02,[]);
 const map=new Map(),out=[],oi=new Uint16Array(si.length);for(let i=0;i<si.length;i++){let m=map.get(si[i]);if(m===undefined){m=out.length;map.set(si[i],m);out.push(si[i])}oi[i]=m}
 const nv=out.length;if(nv>65535)throw nome;
 const buf=Buffer.alloc(32+nv*12+((oi.length*2+3)&~3));buf.writeUInt32LE(nv,0);buf.writeUInt32LE(oi.length,4);for(let i=0;i<3;i++){buf.writeFloatLE(a[i],8+i*4);buf.writeFloatLE(b[i],20+i*4)}
 let o=32;const smooth=1;
 out.forEach((id0,m)=>{const p=[P[id0*3],P[id0*3+1],P[id0*3+2]],n=grad(p);let oc=0,w=0;for(const [d,k] of[[.03,1],[.07,.8],[.14,.6],[.26,.45]]){const q=f(p.map((c,i)=>c+n[i]*d));oc+=k*clamp((d-q)/d,0,1);w+=k}
  // cavidade interna: raio para fora
  const ao=clamp(1-oc/w*1.05,.06,1);const at=o+m*12;for(let i=0;i<3;i++)buf.writeUInt16LE(Math.round(clamp((p[i]-a[i])/(b[i]-a[i]))*65535),at+i*2);for(let i=0;i<3;i++)buf.writeInt8(Math.round(n[i]*127),at+6+i);buf.writeUInt8(Math.round(ao*255),at+9)});
 Buffer.from(oi.buffer).copy(buf,32+nv*12);const pasta=new URL('../prototipo/pecas/',import.meta.url);fs.mkdirSync(pasta,{recursive:true});fs.writeFileSync(new URL(nome+'.json',pasta),JSON.stringify([buf.toString('base64')]));
 console.log(nome,'bruto',P.length/3,'final',nv,'tri',oi.length/3,(buf.length/1024|0)+'KB');
}
const so=process.argv.slice(2);for(const [n,o] of Object.entries(pecas))if(!so.length||so.includes(n))malha(n,o);
