/* Longbreath: a hand-written glass renderer.
   1. The profile of the vessel is a polyline made on the CPU.
   2. A small pass turns it into a 2D distance field.
   3. The main pass marches rays through the turned solid, bending them at every surface. */
'use strict';
const VS = `#version 300 es
in vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
const FS_SDF = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform vec2 P[131];
void main(){vec2 p=vec2(v.x*1.8,mix(-3.6,.4,v.y));float d=1e9;bool in_=false;
for(int i=0;i<130;i++){vec2 a=P[i],b=P[i+1],e=b-a,w=p-a;vec2 q=w-e*clamp(dot(w,e)/max(dot(e,e),1e-9),0.,1.);d=min(d,dot(q,q));
if((a.y>p.y)!=(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)in_=!in_;}
o=vec4(sqrt(d)*(in_?-1.:1.),0.,0.,1.);}`;
const FS = `#version 300 es
precision highp float;precision highp sampler2D;
in vec2 v;out vec4 o;
uniform sampler2D uS,uW,uA,uB,uP;
uniform vec2 uRes,uImg,uJit;uniform float uT,uH,uCy,uX,uSway,uHeat,uDay,uFloor,uPipe,uRot,uRib,uTw,uL,uR,uIn,uOut,uK,uPulse,uMark,uMarkOn,uRing,uZ,uPl;
uniform vec3 uAbs,uTint;
const float F=.27,WZ=2.3;
float asp,D,lodR=0.;vec3 ro0;
float dayAt(vec2 uv){return smoothstep(0.,.32,uDay*1.34-(uv.x*.62+(1.-uv.y)*.38));}
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 loc(vec3 p){float t=clamp(-p.y*.5,0.,1.6);p.x-=uX+uSway*t*t;p.z-=uZ;return p;}
float glass(vec3 p){p=loc(p);float r=length(p.xz);vec2 q=vec2(r,p.y),c=clamp(q,vec2(0.,-3.58),vec2(1.79,.39));
float d=texture(uS,vec2(c.x/1.8,(c.y+3.6)/4.)).r+length(q-c);
if(uRib>.001||uRing>.001){float a=atan(p.z,p.x)+uRot;float m=smoothstep(.1,.4,r)*smoothstep(0.,-.35,p.y);
d-=uRib*.0155*m*cos(a*10.+p.y*uTw*2.3);d-=uRing*.012*cos(a*2.)*m;}
return d;}
float pipe(vec3 p){p=loc(p);vec2 q=vec2(length(p.xz)-.105,uPipe-p.y);return min(max(q.x,q.y),0.)+length(max(q,0.));}
vec3 gn(vec3 p){const vec2 e=vec2(.017,-.017);return normalize(e.xyy*glass(p+e.xyy)+e.yyx*glass(p+e.yyx)+e.yxy*glass(p+e.yxy)+e.xxx*glass(p+e.xxx));}
vec3 bb(float t){t=clamp(t,0.,1.1);return vec3(3.6*pow(t,1.7),2.35*pow(t,3.6),1.25*pow(t,7.5));}
vec2 cover(vec2 uv){float ia=uImg.x/uImg.y;vec2 s=asp>ia?vec2(1.,ia/asp):vec2(asp/ia,1.);return vec2(.5)+(uv-.5)*s+vec2(0.,asp>ia?-(1.-s.y)*.42:0.);}
vec3 photo(vec2 uv,float l){vec2 c=cover(uv);c=1.-abs(1.-mod(c,2.));c.y=1.-c.y;return mix(textureLod(uA,c,l).rgb,textureLod(uB,c,l).rgb,uK);}
/* light from the window (day) and the furnace (hot) */
vec3 env(vec3 d){float a=atan(d.x,d.z),h=d.y;float w=smoothstep(-1.5,-1.42,a)*smoothstep(-.42,-.5,a)*smoothstep(-.28,-.22,h)*smoothstep(.84,.78,h);
float b=smoothstep(.0,.05,abs(fract((a+1.46)/.5)-.5)*2.-.0)*1.;b=step(.07,abs(fract((a+1.46)/.5+.5)-.5))*step(.05,abs(fract((h+.25)/.52+.5)-.5));
float w2=smoothstep(.9,1.,a)*smoothstep(1.5,1.4,a)*smoothstep(-.5,-.3,h)*smoothstep(.8,.5,h);
vec3 day=vec3(.62,.66,.68)*(.75+.35*h)+w*b*vec3(8.,8.1,8.3)+w2*vec3(3.4,3.3,3.1);
float f=exp(-6.*length(vec2(a-1.1,h+.15)));vec3 hot=vec3(.018,.012,.012)+f*vec3(3.,.8,.12)+w*b*vec3(.1,.13,.2);
return mix(hot,day,uDay);}
vec3 wall(vec2 uv,vec3 hp,float l){float ink=textureLod(uW,uv,l).r;vec3 dayC=mix(vec3(.925,.935,.925),vec3(.043,.06,.085),ink);
float g=dot(uv-vec2(.2,.9),vec2(.6,.5));dayC*=.9+.12*smoothstep(-.1,.02,sin(uv.x*9.+uv.y*4.2+.4)*.5+.28-abs(g))*smoothstep(.75,.2,abs(g));
dayC+=uTint*.10*(1.-ink)*exp(-2.2*length((hp.xy-vec2(uX+.9,uFloor+.7))*vec2(.8,1.)))*(1.-uIn);
vec3 c=vec3(uX+uSway,-uL*.55,0.);float dd=length(hp-c);float li=uHeat*(1.+.05*sin(uT*9.)+.04*sin(uT*23.))/(1.+pow(dd*.62,3.));
float br=.75+.25*noise(uv*vec2(asp,1.)*160.);
vec3 hotC=mix(vec3(.30,.075,.018)*br*li,vec3(1.55,.80,.40)*(li*.85+.16),ink)+mix(vec3(.034,.022,.022),vec3(.05,.035,.03),ink);
hotC+=uPulse*vec3(.55,.16,.03)*(.5+ink*.8)*(.6+.4*noise(vec2(uv.x*3.,uT*4.)));
return mix(hotC,dayC*mix(vec3(1.25,.72,.45),vec3(1.),smoothstep(.0,1.,dayAt(uv))),dayAt(uv));}
vec3 ground(vec3 h,vec3 base,float amt){vec2 q=h.xz-vec2(uX,uZ);float r=length(q*vec2(1.,1.));float br=max(uR*.62,.16);
float con=smoothstep(br*1.5,br*.55,r);vec2 s=q-vec2(.75,.35)*uL*.42;s=vec2(dot(s,vec2(.906,.423)),dot(s,vec2(-.423,.906)));
float sh=exp(-dot(s*vec2(.8/uL*1.6,1.1/max(uR,.2)),s*vec2(.8/uL*1.6,1.1/max(uR,.2))));
float ca=exp(-pow(abs(s.y)/(uR*.42),2.)-pow((s.x+uL*.05)/(uL*.42),2.))*(.75+.5*noise(s*9.));
vec3 c=base*(1.-.5*con*amt);c*=mix(vec3(1.),mix(vec3(.7),uTint*1.0,.72),sh*amt*.8);c+=base*mix(vec3(1.),uTint,.55)*ca*amt*.5;return c;}
vec3 back(vec3 p,vec3 d,bool direct,vec2 suv){
float room=direct?smoothstep(0.,.10,uOut*1.65-length((suv-vec2(.5+uX/(2.*uH*asp),.5+(-uL*.5-uCy)/(2.*uH)))*vec2(asp,1.)/max(asp,1.)*1.25)-.0):uIn;vec2 uv=suv;vec3 hp=p;bool fl=false;vec3 fh=vec3(0.);
if(d.y<-.0001){float t=(uFloor-p.y)/d.y;fh=p+d*t;fl=t>0.&&fh.z>-WZ&&fh.z<D;}
if(d.z>-.02){vec3 e=env(d);if(room>.5)e=mix(e,photo(vec2(.5+d.x*.5,.5+d.y*.5),5.)*1.1,.45);if(!fl)return e;}
else{float t=(-WZ-p.z)/d.z;hp=p+d*t;uv=(hp.xy-vec2(0.,uCy))/((D+WZ)*F*vec2(asp,1.))*.5+.5;}
if(direct)uv=suv;
vec3 a=vec3(0.),b=vec3(0.);
if(room<.999){if(fl){float wy=((uFloor-uCy)/((D+WZ)*F))*.5+.5;vec3 base=mix(vec3(.02,.013,.012)+vec3(.8,.2,.04)*uHeat*.35/(1.+dot(fh.xz,fh.xz)),vec3(.86,.872,.862)*(1.-.10*smoothstep(-.6,-WZ,fh.z)),dayAt(uv));a=ground(fh,base,uDay);}else a=wall(uv,hp,direct?0.:lodR);
/* the plate: the wall with every other vase already standing in front of it */
if(uPl>0.){vec2 pu=uv;if(!direct&&fl)pu=vec2(fh.x,fh.y-uCy)/((D-fh.z)*F*vec2(asp,1.))*.5+.5;vec3 q=textureLod(uP,pu,direct?0.:lodR).rgb;if(fl)q=ground(fh,q,uDay);a=mix(a,q,smoothstep(0.,.25,uPl*1.25-pu.x));}}
if(room>.001){vec2 u=uv;if(!direct&&fl){vec2 pr=vec2(fh.x,fh.y-uCy)/((D-fh.z)*F*vec2(asp,1.));u=pr*.5+.5;}
b=photo(u,direct?0.:lodR);if(fl)b=ground(fh,b,.9);}
return mix(a,b,room);}
void main(){asp=uRes.x/uRes.y;D=uH/F;vec2 n=(v+uJit/uRes)*2.-1.;ro0=vec3(0.,uCy,D);vec3 rd=normalize(vec3(n.x*asp*F,n.y*F,-1.)),p=ro0,d=rd;
float s=1.,len=0.,mn=9.,tr=0.;int ev=0;vec3 att=vec3(1.),acc=vec3(0.),em=vec3(0.);bool pi=false,hit=false;
p+=d*max(0.,D-2.4);
for(int i=0;i<150;i++){float g=glass(p)*s;float q=s>0.?pipe(p):9.;
if(s>0.&&ev==0)mn=min(mn,g);
if(q<.003&&q<g){pi=true;break;}
if(g<.0016){hit=true;ev++;vec3 N=gn(p)*s;float c=clamp(-dot(N,d),0.,1.);vec3 r=reflect(d,N);
if(s>0.){float fr=.04+.96*pow(1.-c,5.);acc+=att*env(r)*fr*(ev==1?1.:.55);att*=1.-fr;d=refract(d,N,1./1.5);s=-1.;p-=N*.0045;}
else{vec3 t=refract(d,N,1.5);if(dot(t,t)<.01){d=r;p+=N*.0045;}else{d=t;s=1.;p-=N*.0045;}}
if(ev>8)break;len=0.;continue;}
float st=min(g*.86,q);st=max(st,.0012);p+=d*st;tr+=st;
if(s<0.){vec3 lp=loc(p);float T=uHeat*(1.02-.16*length(lp.xz)+.10*noise(vec2(atan(lp.z,lp.x)*1.5+uRot,lp.y*3.+uT*.15))-.05);
vec3 A=mix(uAbs,vec3(.6,2.,4.),smoothstep(.12,.5,uHeat));att*=exp(-A*st);em+=att*bb(T)*st*5.2;att*=exp(-st*7.*smoothstep(.25,.8,uHeat));}
if(s>0.&&(p.z<-2.4||abs(p.x-uX)>2.6+abs(uSway)*2.||p.y<-3.9||p.y>3.5))break;}
vec3 col;
if(pi){vec3 lp=loc(p);vec2 m=normalize(lp.xz);vec3 N=lp.y<uPipe+.004?vec3(0,-1,0):vec3(m.x,0.,m.y);vec3 e=env(reflect(d,N))*vec3(.62,.63,.65);float h=exp(-(lp.y-uPipe)*2.6)*uHeat;col=acc+att*(e+vec3(.02)+bb(h*.62)*.7)+(1.-exp(-em));}
else{vec3 b;if(hit){lodR=clamp(float(ev)*.35+uRib*.9,0.,3.);b=back(p,d,false,v);
/* a little dispersion at the rims */
if(uDay>.3&&ev>1){vec3 d2=normalize(d+vec3(.012*sign(d.x-rd.x),0.,0.));vec3 b2=back(p,d2,false,v);b=vec3(b.r,mix(b.g,b2.g,.5),b2.b);}}
else b=back(ro0,rd,true,v);
col=acc+att*b+(1.-exp(-em));}
if(!hit)col+=vec3(1.,.36,.07)*uHeat*(.42*exp(-mn*5.5)+.16*exp(-mn*1.5));
if(uMarkOn>.01&&hit){float y=uCy+n.y*uH;col+=uMarkOn*vec3(.8)*smoothstep(.012,.004,abs(y-uMark));}
col+=(hash(gl_FragCoord.xy+fract(uT))-.5)/255.;
o=vec4(pow(clamp(col,0.,1.),vec3(1.)),1.);}`;

class Glass {
  constructor(cv) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no webgl2');
    this.build(); this.k = 1; this.u = {};
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    cv.addEventListener('webglcontextrestored', () => { this.lost = false; this.build(); this.onrestore && this.onrestore(); });
  }
  build() {
    const gl = this.gl, mk = (f) => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); const loc = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); loc[a] = gl.getUniformLocation(p, a); } return { p, loc }; };
    this.ps = mk(FS_SDF); this.pm = mk(FS); this.pc = mk(`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D t;void main(){o=vec4(texture(t,v).rgb,1.);}`); this.acc = null; this.n = 0; this.pt = null; this.pk = 0;
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); return t; };
    this.newTex = tex; this.sdf = this.vessel();
    this.fb = gl.createFramebuffer();
    this.T = { W: tex(), A: tex(), B: tex() };
    for (const k in this.T) { gl.bindTexture(gl.TEXTURE_2D, this.T[k]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); }
  }
  tex(k, src, flip) { const gl = this.gl; if (this.lost) return; gl.bindTexture(gl.TEXTURE_2D, this.T[k]); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !!flip); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }
  swap() { const t = this.T.A; this.T.A = this.T.B; this.T.B = t; }
  vessel() { const gl = this.gl, t = this.newTex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 270, 600, 0, gl.RGBA, gl.HALF_FLOAT, null); return t; }
  shape(pts, to = this.sdf) { const gl = this.gl; if (this.lost) return; gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, to, 0); gl.viewport(0, 0, 270, 600); gl.useProgram(this.ps.p); gl.uniform2fv(this.ps.loc.P, pts); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  target(w, h) { const gl = this.gl; if (this.acc && this.aw === w && this.ah === h) return; if (this.acc) { gl.deleteTexture(this.acc); gl.deleteFramebuffer(this.af); } this.acc = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.acc); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(x => gl.texParameteri(gl.TEXTURE_2D, x, gl.LINEAR)); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(x => gl.texParameteri(gl.TEXTURE_2D, x, gl.CLAMP_TO_EDGE)); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); this.af = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.af); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.acc, 0); this.aw = w; this.ah = h; this.n = 0; }
  size(w, h) { w = Math.round(w); h = Math.round(h); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } }
  /* one pass of the main shader into any framebuffer */
  pass(u, fb, w, h, sdf, plate, j) {
    const gl = this.gl, L = this.pm.loc; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.useProgram(this.pm.p);
    [sdf, this.T.W, this.T.A, this.T.B, plate || this.T.W].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.activeTexture(gl.TEXTURE0);
    ['uS', 'uW', 'uA', 'uB', 'uP'].forEach((n, i) => gl.uniform1i(L[n], i)); gl.uniform2f(L.uRes, w, h); gl.uniform2f(L.uImg, 16, 9); gl.uniform2f(L.uJit, j[0], j[1]);
    for (const k in u) { const x = u[k]; x.length ? gl.uniform3fv(L[k], x) : gl.uniform1f(L[k], x); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  blend(k) { const gl = this.gl; if (k > 1) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 / k); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); } else gl.disable(gl.BLEND); }
  copy(t, fb, w, h) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.useProgram(this.pc.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(this.pc.loc.t, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  jit(k) { const hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }; return k > 1 ? [hal(k, 2) - .5, hal(k, 3) - .5] : [0, 0]; }
  /* the other vases: painted back to front, each one bending what stands behind it, then averaged over a few frames */
  plate(w, h, base, items) {
    const gl = this.gl; if (this.lost) return; w = Math.round(w); h = Math.round(h);
    if (!this.pt || this.pw !== w || this.ph !== h) { if (this.pt) this.pt.forEach(x => { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); }); this.pt = [0, 1, 2].map(() => { const t = this.newTex(), f = gl.createFramebuffer(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f }; }); this.pw = w; this.ph = h; this.pk = 0; }
    const [out, a, b] = this.pt, j = this.jit(++this.pk); gl.disable(gl.BLEND); this.pass(base, a.f, w, h, this.sdf, null, j);
    for (const it of items) { const x0 = Math.max(0, Math.floor(it.box[0] * w)), x1 = Math.min(w, Math.ceil(it.box[1] * w)); if (x1 <= x0) continue; gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, 0, x1 - x0, h); this.pass(it.u, b.f, w, h, it.tex, a.t, j); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, b.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, a.f); gl.blitFramebuffer(x0, 0, x1, h, x0, 0, x1, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
    this.blend(this.pk); this.copy(a.t, out.f, w, h); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, out.t); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); this.n = 0;
  }
  draw(u, keep) {
    const gl = this.gl; if (this.lost) return; const w = this.cv.width, h = this.cv.height; this.target(w, h); if (!keep) this.n = 0; this.n++;
    this.blend(this.n); this.pass(u, this.af, w, h, this.sdf, this.pt && this.pt[0].t, this.jit(this.n)); gl.disable(gl.BLEND); this.copy(this.acc, null, w, h);
  }
}

/* ---------- the form of a vessel ---------- */
const NM = 16, M = 64;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const newForm = () => ({ air: 0, len: .95, m: Array(NM).fill(1), flat: 0, colour: 'cobalt', rib: 0, tw: 0 });
const mAt = (m, s) => { const x = clamp(s, 0, 1) * (NM - 1), i = Math.min(NM - 2, Math.floor(x)), f = x - i, p = j => m[clamp(j, 0, NM - 1)]; const a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2); return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };
const wallR = (F, s) => { const R = .36 + .62 * F.air; return clamp((.19 + (R - .19) * ss(.04, .52, s)) * mAt(F.m, s), .15, 1.4); };
const sd = i => { const u = i / M; return .45 * (1 - Math.pow(1 - u, 3)) + .55 * Math.sin(u * Math.PI / 2) ; };
function profile(F) {
  const out = new Float32Array(262), L = F.len, th = mix(.3, .062, ss(0, .75, F.air)), c = mix(.5, .88, F.flat), q = mix(2, 3.4, F.flat), cap = u => Math.pow(Math.max(0, 1 - Math.pow(clamp(u, 0, 1), q)), 1 / q);
  const base = th * 1.35 + .035, sb = mix(.14, 1 - base / L, ss(0, .22, F.air)); let k = 0, rmax = 0;
  for (let i = 0; i <= M; i++) { const s = sd(i), r = wallR(F, s) * (s > c ? cap((s - c) / (1 - c)) : 1); rmax = Math.max(rmax, r); out[k++] = i === M ? 0 : r; out[k++] = -L * s; }
  const c2 = c * sb; for (let i = M; i >= 0; i--) { const s = sd(i) * sb, r = Math.max(.085, wallR(F, s) - th) * (s > c2 ? cap((s - c2) / (sb - c2)) : 1); out[k++] = i === M ? 0 : r; out[k++] = -L * s; }
  out[k++] = out[0]; out[k++] = out[1]; return { pts: out, rmax, th };
}
