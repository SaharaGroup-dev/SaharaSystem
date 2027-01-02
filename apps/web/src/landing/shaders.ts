/** Sumber shader web utama. Rumusnya dari rancangan pemilik, jadi tidak dirapikan ulang. */
export const vertex = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'

/** Laut yang sama dengan dua cahaya. `e` 0 senja keemasan (ARASS & Co), 1 pagi gading (XANARA). */
export const ocean = `precision highp float;
uniform vec2 r;uniform float t,hz,cx,hasTex,sr,e,da,db;uniform vec3 cTop,cLow,cSun,cDeep;uniform vec4 bt;uniform vec2 mo;uniform sampler2D ta,tb;
float h1(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
const mat2 M=mat2(.8,.6,-.6,.8);
float fb(vec2 p){float s=ns(p)*.5;p=M*p*2.03+3.1;s+=ns(p)*.26;p=M*p*2.07+1.7;s+=ns(p)*.14;p=M*p*2.01;return s+ns(p)*.10;}
float swell(vec2 p){float h=0.,a=.5;vec2 q=p;for(int i=0;i<5;i++){float fi=float(i);q=mat2(.82,.57,-.57,.82)*q*1.72;vec2 w=q+vec2(t*(.42+fi*.16),t*.2);w+=ns(w*.8)*1.3;float s=1.-abs(sin(w.x)*.65+sin(w.y*.8+w.x*.4)*.35);h+=a*s*s;a*=.47;}return h;}
vec3 sky(vec2 q){float y=max(q.y,0.);vec3 c=mix(cLow,cTop,smoothstep(0.,.60,y+abs(q.x)*.12));
float cl=fb(vec2(q.x*1.9+t*.006+q.y,y*12.));c+=cLow*smoothstep(.40,.95,cl)*mix(.5,.16,e)*exp(-y*5.);
float d=length((q-vec2(0.,.13*sr))*vec2(1.,1.04))/sr;return c+cSun*(.95*smoothstep(mix(.215,.30,e),.2-.10*e,d)*(.55+.45*smoothstep(-.1,.2,.2-d+q.y*.4))*(1.-.45*e)+.42*exp(-d*3.4)+.22*exp(-abs(y)*16.)*exp(-abs(q.x)*1.1));}
vec4 bottle(vec2 f){vec2 u=vec2((f.x-bt.x)/bt.z+.5,(f.y-bt.y)/bt.w);if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return vec4(0.);u.y=1.-u.y;vec4 a=texture2D(ta,u)*da,b=texture2D(tb,u)*db;return b+a*(1.-b.a);}
vec3 laut(vec2 p,vec2 f){vec3 rd=normalize(vec3(p.x,p.y-.012,1.05));float T=.42/(-rd.y);vec2 w=vec2(rd.x,rd.z)*T*3.1;float d=.012+T*.012;
float a0=swell(w),ax=swell(w+vec2(d,0.)),ay=swell(w+vec2(0.,d));float am=.27/(1.+T*.24);vec3 n=normalize(vec3((a0-ax)/d*am,1.6,(a0-ay)/d*am));
vec3 rf=reflect(rd,n);vec2 q=vec2(rf.x/max(rf.z,.15)*1.05,abs(rf.y)/max(rf.z,.15)*1.05);
float fr=.1+.9*pow(1.-max(dot(-rd,n),0.),3.2);
vec3 s=sky(q),c=mix(cDeep*(.7+a0*.9),s,clamp(fr,0.,1.));
float col=exp(-abs(p.x+n.x*.5+mo.x*.04)*(5.+(-p.y)*3.));float gl=smoothstep(.55,1.05,a0)*col;c+=cSun*gl*(1.1+.8*ns(w*3.+t));
c+=cSun*pow(max(dot(rf,normalize(vec3(0.,.16,1.))),0.),140.)*1.3;
if(hasTex>.5){vec2 m=vec2(f.x+n.x*r.y*(.05+(-p.y)*.55),2.*bt.y-f.y+n.z*r.y*.05);vec4 b=bottle(m);float k=.8*exp(-max(bt.y-f.y,0.)/bt.w*1.7)*step(f.y,bt.y+2.);c=c*(1.-b.a*k)+(b.rgb*(.75+.5*a0)+cSun*gl*.35*b.a)*k;
float sh=exp(-pow((f.x-bt.x)/(bt.z*.46),2.)*2.)*exp(-abs(f.y-bt.y)/(bt.w*.03));c*=1.-.6*max(da,db)*sh;}
return mix(c,s*.9+cLow*.12,smoothstep(9.,42.,T)*.55);}
void main(){vec2 f=gl_FragCoord.xy,g0=f/r;vec2 p=vec2((f.x-cx*r.x)/r.y,g0.y-hz);vec3 c=p.y>=0.?sky(p):laut(p,f);
c*=1.-.32*(1.-.7*e)*pow(length((f/r-.5)*vec2(1.1,.9)),2.);c=mix(c,vec3(.97,.92,.85),e*.46*smoothstep(.34,.0,g0.y));
/* puncak cahaya melembut ke putih hangat, tidak bergeser ke hijau */
float mx=max(max(c.r,c.g),c.b);if(mx>1.){float w=clamp((mx-1.)*.42,0.,.75);c=mix(c/mx,vec3(1.,.965,.88),w)*(1.+min(mx-1.,1.)*.12);}c=c/(1.+max(max(c.r,c.g),c.b)*.16);c=pow(max(c,0.),vec3(.94));c+=(h1(f+fract(t))-.5)*.02;gl_FragColor=vec4(c,1.);}`

const noise = `
float h1(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.5+ns(p*2.1+7.)*.27+ns(p*4.3+3.)*.15+ns(p*8.7)*.08;}`

/** Gurun untuk kisah Bunda Ara. Memakai peta arah permukaan, jarak, dan bayangan di gurun.webp. */
export const desert = `precision highp float;
uniform vec2 r,c;uniform float t,p,sx,hz,sk;uniform sampler2D g;${noise}
vec2 U(vec2 q){return clamp(q,vec2(.002),vec2(.998));}
float ch(vec2 q,float a,float b){q=U(q);return texture2D(g,vec2((q.x+a)*.5,(q.y+b)*.5)).r;}
void main(){vec2 f=gl_FragCoord.xy/r;f.y=1.-f.y;float as=r.x/r.y;
/* bingkai: horizon di hz, mendekat pelan mengikuti cerita */
float zm=sk*(1.-.10*p);vec2 q=vec2(c.x+(f.x-.5)*as*.5*zm+.035*p,.468+(f.y-hz)*zm);
float D=ch(q,1.-1.,1.);bool langit=D>.968||q.y<.40;
vec2 S=vec2((f.x-sx)*as,hz-f.y);
float sj=hz/.52,naik=(-.13+.27*p)*sj;float d=length(S-vec2(0.,naik));
float fajar=smoothstep(.12,.62,p),siang=smoothstep(.5,1.,p),malam=1.-smoothstep(.05,.5,p);
vec3 ufuk=mix(mix(vec3(.20,.125,.135),vec3(.74,.27,.10),fajar),vec3(1.,.66,.34),siang);
vec3 atas=mix(mix(vec3(.034,.026,.050),vec3(.085,.040,.055),fajar),vec3(.30,.20,.17),siang);
vec3 sun=mix(vec3(.9,.34,.12),vec3(1.25,.86,.52),siang)*smoothstep(.08,.5,p);
float y=max(S.y,0.);vec3 lg=mix(ufuk,atas,smoothstep(0.,.62,y+abs(S.x)*.10));
float aw=fb(vec2(S.x*1.6+t*.006,y*9.+S.x*.6));lg+=ufuk*smoothstep(.46,.82,aw)*.34*exp(-y*3.2)*(1.-malam*.6);
lg+=sun*(.62*exp(-d*4.2)+.30*exp(-d*1.5)*exp(-y*3.));
/* bintang dan kabut galaksi */
if(malam>.01&&langit){float gx=S.x*.5+S.y*.86-.18;float ga=exp(-gx*gx*22.)*fb(S*5.+3.);lg+=vec3(.20,.14,.15)*ga*ga*malam*1.5;
for(int k=0;k<3;k++){float s=70.+float(k)*55.;vec2 b=S*s,bi=floor(b);float e=h1(bi+float(k)*17.);if(e>.955-ga*.05){vec2 o=fract(b)-.5-.6*(vec2(h1(bi+3.),h1(bi+9.))-.5);lg+=mix(vec3(1.,.84,.66),vec3(.86,.9,1.),h1(bi+5.))*smoothstep(.17,.0,length(o))*(.35+.95*h1(bi+1.))*(.72+.28*sin(t*(.8+2.*e)+e*90.))*malam*smoothstep(-.02,.16,S.y);}}}
vec3 o=lg;
if(langit){float dd=d/sj;o+=sun*(smoothstep(.074,.060,dd)*(1.15+.25*siang)+.50*exp(-max(dd-.06,0.)*17.)*(.5+.5*siang));}
else{float nx=ch(q,0.,0.)*2.-1.,nz=ch(q,1.,0.)*2.-1.,bm=ch(q,1.,1.)-.2;float ny=sqrt(max(0.,1.-nx*nx-nz*nz));vec3 n=vec3(nx,ny,nz);
float jauh=D/.94;
float el=-.03+.40*p;vec3 L=normalize(vec3(-.66,max(el,.02),.75));
float sh=smoothstep(-.03,.07,el-bm)*smoothstep(-.02,.05,el);
vec3 M=normalize(vec3(-.66,.36,.75));float sm=smoothstep(-.03,.09,.36-bm);
vec3 al=vec3(.90,.58,.34)*(.90+.2*ns(q*vec2(900.,700.)));
o=al*(sun*2.0*max(dot(n,L),0.)*sh+atas*(1.1+.9*ny)+ufuk*.20*max(-nz*.4+.6,0.)+vec3(.62,.50,.56)*max(dot(n,M),0.)*sm*malam*1.35);
/* kilau butir pasir */
o+=sun*sh*step(.985,h1(floor(q*vec2(1500.,900.))))*.22*(1.-jauh)*(.5+.5*sin(t*1.7+q.x*400.));
float kb=pow(clamp((jauh-.42)/.58,0.,1.),1.7)*.86;o=mix(o,ufuk*.94+sun*.22*exp(-d*2.2),kb);}
/* pasir tertiup dari punggung bukit */
float pl=0.;for(int k=1;k<6;k++){float s=float(k);float e=ch(q+vec2(-.011*s,.0022*s),0.,1.);pl+=step(e+.07,D)*(1.-e)*exp(-s*.42);}
float an=ns(vec2(q.x*26.-t*1.1,q.y*150.))*.6+ns(vec2(q.x*70.-t*2.1,q.y*300.))*.4;
o+=(sun*.42+ufuk*.26+atas*.3)*min(pl,1.1)*smoothstep(.34,.86,an)*(langit?.55:.8);
/* lapisan pasir rendah yang mengalir */
if(!langit){float a2=ns(vec2(q.x*9.-t*.42,q.y*52.-t*.04))*.6+ns(vec2(q.x*24.-t*.9,q.y*130.))*.4;o+=(sun*.20+ufuk*.07)*smoothstep(.52,.95,a2)*smoothstep(.45,.9,1.-D*.4);}
/* butir emas melayang */
vec2 b=vec2(f.x*as,f.y)*15.+vec2(-t*.34,t*.05+sin(t*.2)*.3);vec2 bi=floor(b);float k=h1(bi);vec2 bp=fract(b)-.5-vec2(sin(t*.5+k*6.),cos(t*.4+k*9.))*.25;
o+=(sun*.7+vec3(.16,.11,.07))*step(.93,k)*smoothstep(.05,0.,length(bp))*(.4+.4*sin(t*1.1+k*40.));
o=o/(1.+max(max(o.r,o.g),o.b)*.22);o=pow(max(o,0.),vec3(.86));o+=(h1(gl_FragCoord.xy+fract(t))-.5)*.020;gl_FragColor=vec4(o,1.);}`

/** Meja batu dengan tujuh produk untuk penutup. */
export const table = `precision highp float;
uniform vec2 r;uniform float t,S,lx,cx;uniform vec4 R[7];uniform vec4 O[7];uniform sampler2D a;${noise}
const float CY=1.9,CD=7.5,ZF=-.92,ZB=2.5,ZW=3.6;
vec4 ambil(int i,vec4 k,vec4 o,vec3 q,float b){vec2 u=vec2((q.x-o.x)/o.z+.5,1.-q.y/o.w);if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return vec4(0.);return texture2D(a,k.xy+u*k.zw,b);}
vec3 L(){return vec3(lx,2.75,1.75);}
vec3 dinding(vec3 q){vec2 e=q.xy-vec2(lx*.86,2.25);float n=fb(q.xy*vec2(.8,1.3)+4.);
vec3 c=vec3(.215,.118,.078)*(.88+.24*n)+vec3(.40,.215,.115)*exp(-dot(e*vec2(.34,.50),e*vec2(.34,.50)))*(.84+.3*n);c*=1.-.42*smoothstep(2.6,5.6,q.y);return c;}
void main(){vec2 p=gl_FragCoord.xy;p.x-=.5*r.x;
/* kamera tetap, garis tegak tetap tegak. S = piksel per satuan di z=0 */
float F=S*CD;vec3 ro=vec3(cx,CY,-CD),rd=vec3(p.x,p.y-(.62*S+S*CY),F)/F;
vec3 l=L(),hangat=vec3(1.,.80,.56);vec3 c;
float tt=rd.y<-1e-4?-CY/rd.y:1e5;vec3 P=ro+rd*tt;
if(P.z>=ZF&&P.z<=ZB){
 float v=fb(P.xz*vec2(1.3,2.)+fb(P.xz*2.4)*1.6);float urat=smoothstep(.030,0.,abs(v-.5))*.5+smoothstep(.012,0.,abs(fb(P.xz*3.1+9.)-.47))*.25;
 vec3 bt=vec3(.125,.066,.046)*(.7+.7*v)+vec3(.32,.20,.11)*urat*.5;
 vec3 dl=l-P;float jr=dot(dl,dl);float ter=dl.y/sqrt(jr)*7.5/(1.+jr);
 vec3 by=vec3(1.);float ao=1.;vec3 rf=vec3(0.);float ra=0.;vec3 rr=vec3(rd.x,-rd.y,rd.z);
 for(int i=0;i<7;i++){vec4 o=O[i],k=R[i];
  float s=(o.y-P.z)/(l.z-P.z);if(s>0.&&s<1.){vec3 q=mix(P,l,s);vec4 m=ambil(i,k,o,q,1.2+s*6.5);by*=1.-m.a*.90+m.rgb*.22;}
  vec2 e=vec2((P.x-o.x)/(o.z*.56),(P.z-o.y)/.17);ao*=1.-.80*exp(-dot(e,e)*1.25);
  float h=(o.y-P.z)/rr.z;if(h>0.){vec3 q=P+rr*h;float b=.6+q.y*4.6;vec4 m=ambil(i,k,o,q,b);float w=exp(-q.y*1.5);rf=mix(rf,m.rgb/max(m.a,.02)*(.35+.65*exp(-pow((o.x-lx)*.55,2.))),m.a*w*(1.-0.*ra));ra=max(ra,m.a*w);}
 }
 float fr=.16+.55*pow(1.-clamp(-rd.y/length(rd),0.,1.),3.5);
 vec3 w=dinding(P+rr*((ZW-P.z)/rr.z));
 c=bt*(vec3(.92,.72,.60)+hangat*ter*2.2*by)*ao;
 c+=mix(w*.85*mix(vec3(1.),by,.45),rf,clamp(ra,0.,1.))*fr*(.45+.55*ao);
 c+=hangat*urat*ter*.10*by;
 c*=smoothstep(ZB,ZB-.35,P.z)*.35+.65;
 c+=hangat*.16*smoothstep(ZF+.030,ZF,P.z)*(.25+1.2*exp(-pow((P.x-lx)*.42,2.)));
}else if(P.z<ZF){vec3 q=ro+rd*((ZF-ro.z)/rd.z);float y=-q.y;
 if(y<.17){float v=fb(vec2(q.x*1.6,y*5.)+2.);c=(vec3(.120,.064,.045)*(.7+.7*v)+vec3(.13,.070,.036)*exp(-pow((q.x-lx)*.36,2.)))*(1.-y*3.6)+hangat*.30*smoothstep(.014,0.,y)*(.2+exp(-pow((q.x-lx)*.42,2.)));}
 else c=vec3(.060,.030,.022)*exp(-(y-.17)*6.)+vec3(.0125,.0038,.0046)*(1.-exp(-(y-.17)*7.));
}else c=dinding(ro+rd*((ZW-ro.z)/rd.z));
/* produk: yang belakang dulu */
for(int i=6;i>=0;i--){vec4 o=O[i],k=R[i];float h=(o.y-ro.z)/rd.z;vec3 q=ro+rd*h;if(q.y<-.01||abs(q.x-o.x)>o.z*.52||q.y>o.w*1.01)continue;
 vec4 m=ambil(i,k,o,q,-.35);if(m.a<.004)continue;
 float u=(q.x-o.x)/o.z*2.,jx=lx-o.x,kc=i<3?1.:.55;vec4 lb=ambil(i,k,o,q,4.2);
 float dk=exp(-jx*jx*.20);
 vec3 lt=i<3?vec3(.86,.78,.70)+vec3(.36,.31,.25)*dk:vec3(.885,.875,.855)+vec3(.125,.120,.110)*dk;lt*=1.+(i<3?.22:.09)*u*clamp(jx*.7,-1.,1.);lt*=.88+.12*smoothstep(0.,.5,q.y/o.w);
 
 vec3 pc=m.rgb*lt;
 float s0=clamp(jx*.42,-.80,.80),e=(u-s0)/(i<3?.085:.12);float garis=exp(-e*e)*smoothstep(.0,.10,q.y/o.w)*smoothstep(1.,.93,q.y/o.w)*(.35+.65*dk);
 pc+=(i<3?hangat:vec3(1.,.95,.88))*garis*(.05+.30*kc*(.35+dot(m.rgb,vec3(.33))*.8))*(i<3?1.:.35)*m.a;
 float tepi=clamp(m.a-lb.a,0.,1.);float arah=.35+.65*smoothstep(-.9,.9,u*sign(jx)*min(abs(jx)*2.,1.));
 pc+=hangat*tepi*tepi*arah*(.35+.95*dk)*(i<3?1.15:.75);
 pc*=1.-.45*exp(-q.y*16.)*m.a;
 c=c*(1.-m.a)+pc;}
c=c/(1.+max(max(c.r,c.g),c.b)*.10);c=pow(max(c,0.),vec3(.94));c+=(h1(gl_FragCoord.xy+fract(t))-.5)*.012;gl_FragColor=vec4(c,1.);}`
