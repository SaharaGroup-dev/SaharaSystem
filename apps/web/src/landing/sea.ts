/** Warna laut per parfum (rgb 0 sampai 1) dan shader WebGL untuk hero. */
export const scents = ['MATARA', 'MAJES', 'SEVRA'] as const
export type Scent = (typeof scents)[number]
type Rgb = [number, number, number]
type Tone = { top: Rgb; low: Rgb; sun: Rgb; deep: Rgb }
export const tones: Record<Scent, Tone> = {
  MATARA: { top: [0.055, 0.026, 0.016], low: [0.7, 0.36, 0.1], sun: [1, 0.76, 0.4], deep: [0.085, 0.035, 0.012] },
  MAJES: { top: [0.035, 0.008, 0.012], low: [0.46, 0.022, 0.03], sun: [1, 0.27, 0.15], deep: [0.06, 0.008, 0.012] },
  SEVRA: { top: [0.12, 0.055, 0.085], low: [0.72, 0.42, 0.43], sun: [1, 0.83, 0.75], deep: [0.12, 0.05, 0.07] },
}
const vertex = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'
const fragment = `precision highp float;
uniform vec2 r;uniform float t,hz,sx,hasTex,mixT,sr;uniform vec3 cTop,cLow,cSun,cDeep;uniform vec4 bt;uniform vec2 mo;uniform sampler2D ta,tb;
float h1(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float swell(vec2 p){float h=0.,a=.5;vec2 q=p;for(int i=0;i<5;i++){float fi=float(i);q=mat2(.82,.57,-.57,.82)*q*1.72;vec2 w=q+vec2(t*(.42+fi*.16),t*.2);w+=ns(w*.8)*1.3;float s=1.-abs(sin(w.x)*.65+sin(w.y*.8+w.x*.4)*.35);h+=a*s*s;a*=.47;}return h;}
vec3 sky(vec2 q){float y=max(q.y,0.);vec3 c=mix(cLow,cTop,smoothstep(0.,.62,y+abs(q.x)*.12));
float cl=ns(vec2(q.x*2.2+t*.012,y*13.))*.6+ns(vec2(q.x*5.-t*.02,y*30.))*.4;c+=cLow*(smoothstep(.45,.9,cl)*.42)*exp(-y*5.);
float d=length((q-vec2(0.,.13*sr))*vec2(1.,1.04))/sr;c+=cSun*(.95*smoothstep(.215,.2,d)*(.55+.45*smoothstep(-.1,.2,.2-d+q.y*.4)));c+=cSun*(.42*exp(-d*3.4)+.22*exp(-abs(y)*16.)*exp(-abs(q.x)*1.1));return c;}
vec4 bottle(vec2 f){vec2 u=vec2((f.x-bt.x)/bt.z+.5,(f.y-bt.y)/bt.w);if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return vec4(0.);return mix(texture2D(ta,vec2(u.x,1.-u.y)),texture2D(tb,vec2(u.x,1.-u.y)),mixT);}
void main(){vec2 f=gl_FragCoord.xy;vec2 p=(f-vec2(sx*r.x,hz*r.y))/r.y;vec3 c;
if(p.y>=0.){c=sky(p);}
else{vec3 rd=normalize(vec3(p.x,p.y-.012,1.05));float T=.42/(-rd.y);vec2 w=vec2(rd.x,rd.z)*T*3.1;float e=.012+T*.012;
float a0=swell(w),ax=swell(w+vec2(e,0.)),ay=swell(w+vec2(0.,e));float am=.34/(1.+T*.24);vec3 n=normalize(vec3((a0-ax)/e*am,1.6,(a0-ay)/e*am));
vec3 rf=reflect(rd,n);vec2 q=vec2(rf.x/max(rf.z,.15)*1.05,abs(rf.y)/max(rf.z,.15)*1.05);
float fr=.1+.9*pow(1.-max(dot(-rd,n),0.),3.2);
vec3 s=sky(q);c=mix(cDeep*(.7+a0*.9),s,clamp(fr,0.,1.));
float col=exp(-abs(p.x+n.x*.5+mo.x*.04)*(5.+(-p.y)*3.));float gl=smoothstep(.55,1.05,a0)*col;c+=cSun*gl*(1.1+.8*ns(w*3.+t));
c+=cSun*pow(max(dot(rf,normalize(vec3(0.,.16,1.))),0.),140.)*1.3;
if(hasTex>.5){vec2 m=vec2(f.x+n.x*r.y*(.05+(-p.y)*.55),2.*bt.y-f.y+n.z*r.y*.05);vec4 b=bottle(m);float k=b.a*.8*exp(-(bt.y-f.y)/bt.w*1.7)*step(f.y,bt.y+2.);c=mix(c,b.rgb*(.75+.5*a0)+cSun*gl*.35,k);
float sh=exp(-pow((f.x-bt.x)/(bt.z*.46),2.)*2.)*exp(-abs(f.y-bt.y)/(bt.w*.03));c*=1.-.6*sh;}
c=mix(c,s*.9+cLow*.12,smoothstep(9.,42.,T)*.55);}
vec2 g=f/r.y*16.;vec2 gi=floor(g+vec2(0.,-t*.16));float k=h1(gi);vec2 gp=fract(g+vec2(0.,-t*.16))-.5-vec2(sin(t*.4+k*6.),cos(t*.3+k*9.))*.25;c+=cSun*step(.94,k)*smoothstep(.055,.0,length(gp))*(.35+.35*sin(t*1.3+k*40.));
c*=1.-.32*pow(length((f/r-.5)*vec2(1.1,.9)),2.);c=c/(1.+max(max(c.r,c.g),c.b)*.16);c=pow(max(c,0.),vec3(.94));c+=(h1(f+fract(t))-.5)*.022;gl_FragColor=vec4(c,1.);}`
const uniforms = ['r', 't', 'hz', 'sx', 'hasTex', 'mixT', 'sr', 'cTop', 'cLow', 'cSun', 'cDeep', 'bt', 'mo', 'ta', 'tb'] as const

export type View = {
  time: number
  tone: Tone
  /** Botol yang sedang pergi dan yang datang, beserta kemajuan pergantiannya. */
  from: Scent
  to: Scent
  mix: number
  mouse: [number, number]
  bottle: { width: number; height: number; bottom: number }
}
/** Permukaan laut di belakang botol. Tanpa WebGL, gradien dan pantulan CSS tetap tampil. */
export function createSea(canvas: HTMLCanvasElement, photos: Record<Scent, string>, ready: () => void) {
  const gl = canvas.getContext('webgl', {
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  })
  const program = gl?.createProgram()
  if (!gl || !program) return
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const corner = gl.getAttribLocation(program, 'a')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
  const at = Object.fromEntries(uniforms.map((n) => [n, gl.getUniformLocation(program, n)])) as Record<
    (typeof uniforms)[number],
    WebGLUniformLocation | null
  >
  const textures: Partial<Record<Scent, WebGLTexture>> = {}
  let closed = false
  for (const name of scents) {
    const photo = new Image()
    photo.onload = () => {
      if (closed) return
      const square = document.createElement('canvas')
      square.width = square.height = 512
      square.getContext('2d')?.drawImage(photo, 0, 0, 512, 512)
      const texture = gl.createTexture()
      if (!texture) return
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, square)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      textures[name] = texture
      if (scents.every((x) => textures[x])) ready()
    }
    photo.src = photos[name]
  }
  function draw({ time, tone, from, to, mix, mouse, bottle }: View) {
    if (!gl || closed) return
    const width = canvas.clientWidth,
      height = canvas.clientHeight,
      narrow = width < 861
    const scale = Math.min(window.devicePixelRatio || 1, 1.5) * (width > 1500 ? 0.72 : 0.85)
    const w = Math.round(width * scale),
      h = Math.round(height * scale)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
      gl.viewport(0, 0, w, h)
    }
    gl.uniform2f(at.r, w, h)
    gl.uniform1f(at.t, time)
    gl.uniform1f(at.sx, 0.5)
    gl.uniform1f(at.sr, narrow ? 0.74 : 1)
    gl.uniform1f(at.hz, narrow ? 0.4 : 0.42)
    gl.uniform3fv(at.cTop, tone.top)
    gl.uniform3fv(at.cLow, tone.low)
    gl.uniform3fv(at.cSun, tone.sun)
    gl.uniform3fv(at.cDeep, tone.deep)
    gl.uniform4f(
      at.bt,
      w / 2 + mouse[0] * 16 * scale,
      h - bottle.bottom * scale,
      bottle.width * scale,
      bottle.height * scale * 0.957,
    )
    gl.uniform2fv(at.mo, mouse)
    const before = textures[from],
      after = textures[to]
    const full = !!before && !!after && scents.every((x) => textures[x])
    gl.uniform1f(at.hasTex, full ? 1 : 0)
    gl.uniform1f(at.mixT, mix)
    if (full) {
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, before)
      gl.uniform1i(at.ta, 0)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, after)
      gl.uniform1i(at.tb, 1)
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  return {
    draw,
    /** Browser membatasi jumlah konteks WebGL, jadi dilepas saat keluar halaman. */
    close() {
      closed = true
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
