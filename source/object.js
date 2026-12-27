/* The 3D object: one liquid shape that turns into the thing each part of the page is about.
   Plain WebGL, no library. Shapes: orb, pin, letter, bubble, phone, paper, film, box, heart, burger, cap. */
(() => {
'use strict';
const N = 44;
const { sin, cos, tan, abs, max, min, sqrt, exp, PI, hypot, sign, atan2, pow } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---- one mesh for every shape: the skin of a cube, cut into small squares ---- */
const cube = [];
const tris = [];
const ids = new Map();
const vert = (i, j, k) => {
  const key = (i * 97 + j) * 97 + k;
  if (!ids.has(key)) { ids.set(key, cube.length); cube.push([2 * i / N - 1, 2 * j / N - 1, 2 * k / N - 1]); }
  return ids.get(key);
};
const skin = () => {
  for (let axis = 0; axis < 3; axis++) for (const side of [0, N]) for (let u = 0; u < N; u++) for (let v = 0; v < N; v++) {
    const at = (a, b) => { const c = [0, 0, 0]; c[axis] = side; c[(axis + 1) % 3] = a; c[(axis + 2) % 3] = b; return vert(c[0], c[1], c[2]); };
    const a = at(u, v), b = at(u + 1, v), c = at(u + 1, v + 1), d = at(u, v + 1);
    if (side) tris.push(a, b, c, a, c, d); else tris.push(a, c, b, a, d, c);
  }
};

const ball = (c) => { const p = c.map((x) => tan(x * PI / 4)); const l = hypot(p[0], p[1], p[2]); return p.map((x) => x / l); };
const tight = (x) => sign(x) * (1 - pow(1 - abs(x), 1.5));

/* a flat thing with round corners: letter, phone, paper */
const slab = (c, w, h, t, R, e, raw) => {
  const x = raw ? c[0] : tight(c[0]), y = raw ? c[1] : tight(c[1]), z = c[2], m0 = 0.86;
  const front = abs(z) > 0.9999;
  const m = front ? max(abs(x), abs(y)) : 1;
  if (m < 1e-6) return [0, 0, sign(z) * t, 0, 0, sign(z)];
  const qx = front ? x / m : c[0] === 1 || c[0] === -1 ? c[0] : x, qy = front ? y / m : c[1] === 1 || c[1] === -1 ? c[1] : y;
  const px = qx * w, py = qy * h;
  const ix = min(w - R, max(R - w, px)), iy = min(h - R, max(R - h, py));
  let dx = px - ix, dy = py - iy;
  const l = hypot(dx, dy) || 1; dx /= l; dy /= l;
  let b, zz;
  if (front) {
    if (m <= m0) return [(ix + dx * (R - e)) * m / m0, (iy + dy * (R - e)) * m / m0, sign(z) * t, 0, 0, sign(z)];
    b = (m - m0) / (1 - m0) * PI / 4; zz = sign(z) * (t - e + e * cos(b));
  } else {
    const a = abs(z), a0 = 0.45;
    if (a > a0) { b = PI / 4 + (1 - a) / (1 - a0) * PI / 4; zz = sign(z) * (t - e + e * cos(b)); } else { b = PI / 2; zz = z / a0 * (t - e); }
  }
  return [ix + dx * (R - e + e * sin(b)), iy + dy * (R - e + e * sin(b)), zz, dx * sin(b), dy * sin(b), sign(z) * cos(b)];
};

const head = (c) => {
    const [x, y, z] = c, W = 0.98, H = 0.74, T = 0.6, body = (q) => slab(q, W, H, T, 0.42, 0.33, true);
    /* a small lamp on the head */
    if (y === 1) {
      const m = max(abs(x), abs(z)); if (m < 1e-6) return [0, 1.2, 0];
      if (m < 0.5) {
        const s = m / 0.5, a = atan2(z, x); let k, v;
        if (s <= 0.64) { const o = s / 0.64 * 2.65; k = 0.115 * sin(o); v = 1.085 + 0.115 * cos(o); } else if (s < 0.92) { k = 0.038; v = mix(0.985, 0.76, (s - 0.64) / 0.28); } else { k = 0.07; v = 0.742; }
        return [cos(a) * k, v, sin(a) * k];
      }
      const k = (m - 0.5) / 0.5, g = mix(0.08, 1, k); const p = body([x / m * g, 1, z / m * g * mix(0.8, 1, k)]); return [p[0], p[1], p[2]];
    }
    /* two round ears */
    if (x === 1 || x === -1) {
      const m = max(abs(y), abs(z)); if (m < 1e-6) return [x * (W + 0.13), 0, 0];
      if (m < 0.56) {
        const s = m / 0.56, a = atan2(z, y); let k, v;
        if (s <= 0.55) { k = 0.2 * s / 0.55; v = W + 0.13; } else if (s < 0.78) { const o = (s - 0.55) / 0.23 * PI / 2; k = 0.2 + 0.05 * sin(o); v = W + 0.08 + 0.05 * cos(o); } else { k = 0.25; v = mix(W + 0.08, W - 0.01, (s - 0.78) / 0.22); }
        return [x * v, cos(a) * k, sin(a) * k];
      }
      const k = (m - 0.56) / 0.44; const p = body([x, y / m * mix(0.37, 1, k), z / m * mix(0.42, 1, k)]); return [p[0], p[1], p[2]];
    }
    const p = body([tight(x), y === -1 ? -1 : tight(y), z]); return [p[0], p[1], p[2]];
  };
const PIN_Y = 0.34, PIN_R = 0.66;
const shapes = {
  orb: (c) => { const d = ball(c); return [d[0] * 0.98, d[1] * 0.98, d[2] * 0.98, d[0], d[1], d[2]]; },
  pin: (c) => {
    const d = ball(c), L = 1.46, f = Math.acos(PIN_R / L), a = Math.acos(max(-1, min(1, -d[1])));
    const r = a < f ? min(PIN_R / cos(f - a), 1.36) : PIN_R;
    return [d[0] * r, d[1] * r + PIN_Y, d[2] * r * 0.62];
  },
  letter: (c) => slab(c, 1.08, 0.76, 0.13, 0.12, 0.07),
  phone: (c) => slab(c, 0.56, 1.08, 0.09, 0.17, 0.07),
  paper: (c) => slab(c, 0.76, 1.02, 0.07, 0.07, 0.04),
  film: (c) => slab(c, 1.12, 0.7, 0.12, 0.16, 0.08),
  bubble: (c) => {
    const p = slab(c, 1.02, 0.72, 0.26, 0.44, 0.22);
    p[1] += 0.1;
    const w = exp(-pow((p[0] + 0.5) / 0.2, 2)) * step(-0.2, -0.62, p[1]);
    return [p[0] - 0.24 * w, p[1] - 0.46 * w, p[2] * (1 - 0.55 * w)];
  },
  robot: (c) => { const p = head(c); return [p[0] * 0.9, (p[1] - 0.2) * 0.9, p[2] * 0.9]; },
  server: (c) => slab(c, 0.76, 0.96, 0.5, 0.12, 0.09),
  store: (c) => {
    const [x, y, z] = c, R = 0.78, H = 0.86, a = atan2(z, x), m = max(abs(x), abs(z)), up = abs(y) === 1;
    if (up) { const k = m < 0.9 ? m / 0.9 * 0.93 : 0.93 + 0.07 * sin((m - 0.9) / 0.1 * PI / 2) * 0.75; return [cos(a) * R * k, sign(y) * (H - (m < 0.9 ? 0 : 0.02 * (m - 0.9) / 0.1)), sin(a) * R * k]; }
    const v = y * H, cut = 0.045 * (exp(-pow((v - 0.287) / 0.035, 2)) + exp(-pow((v + 0.287) / 0.035, 2)));
    return [cos(a) * (R - cut), v * 0.975, sin(a) * (R - cut)];
  },
  cloud: (c) => {
    const d = ball(c); let far = 0;
    for (const [cx, cy, cz, q] of [[0, 0.02, 0, 0.6], [-0.62, -0.16, 0, 0.4], [0.64, -0.12, 0, 0.44], [-0.34, 0.24, 0.05, 0.42], [0.26, 0.34, 0, 0.5]]) {
      const b = d[0] * cx + d[1] * cy + d[2] * cz, k = b * b - (cx * cx + cy * cy + cz * cz - q * q); if (k > 0) { const t = b + sqrt(k); far = far ? Math.log(exp(far * 8) + exp(t * 8)) / 8 : t; }
    }
    return [d[0] * far, max(d[1] * far, -0.46 - 0.04 * (1 - abs(d[0]))), d[2] * far * 0.95];
  },
  box: (c) => {
    const h = 0.74, r = 0.07, p = c.map((x) => tight(x) * h), i = p.map((x) => min(h - r, max(r - h, x)));
    const d = p.map((x, k) => x - i[k]), l = hypot(d[0], d[1], d[2]) || 1;
    return [i[0] + d[0] / l * r, i[1] + d[1] / l * r, i[2] + d[2] / l * r, d[0] / l, d[1] / l, d[2] / l];
  },
  heart: (c) => {
    const d = ball(c), a = atan2(d[1], d[0]), s = hypot(d[0], d[1]);
    const u = PI / 2 - a, X = 16 * pow(sin(u), 3), Y = 13 * cos(u) - 5 * cos(2 * u) - 2 * cos(3 * u) - cos(4 * u);
    const k = pow(s, 0.72) * 0.062;
    return [X * k, (Y + 1.5) * k, d[2] * 0.5];
  },
  burger: (c) => {
    const d = ball(c), y = d[1], s = hypot(d[0], d[2]) || 1e-6, a = atan2(d[2], d[0]);
    const Y = y > 0 ? pow(y, 0.95) * 0.78 : -pow(-y, 0.8) * 0.56;
    let r = y > 0 ? pow(1 - y * y, 0.5) : pow(1 - pow(-y, 3), 0.42);
    r *= 1.02 - 0.05 * exp(-pow((Y - 0.03) / 0.03, 2)) - 0.05 * exp(-pow((Y + 0.27) / 0.03, 2)) + 0.05 * exp(-pow((Y + 0.05) / 0.045, 2)) * (0.6 + 0.6 * sin(a * 11));
    return [d[0] / s * r, Y - 0.08, d[2] / s * r];
  },
  cap: (c) => {
    const top = c[1] === 1, low = c[1] === -1, w = 0.79, t = 0.04;
    const turn = (x, z) => [(x - z) * 0.7071, (x + z) * 0.7071];
    if (top) { const q = turn(c[0] * w, c[2] * w); return [q[0], 0.36 + t, q[1]]; }
    const m = max(abs(c[0]), abs(c[2])) || 1e-6, a = atan2(c[2], c[0]) + PI / 4, R = 0.53;
    if (low) { const k = m; return [cos(a) * R * k, -0.42 - 0.05 * (1 - k * k), sin(a) * R * k]; }
    const v = (1 - c[1]) / 2, q = turn(c[0] * w, c[2] * w);
    if (v < 0.12) return [q[0], 0.36 + t - 2 * t * v / 0.12, q[1]];
    if (v < 0.55) { const k = (v - 0.12) / 0.43; return [mix(q[0], cos(a) * R, k), 0.36 - t, mix(q[1], sin(a) * R, k)]; }
    const k = (v - 0.55) / 0.45; return [cos(a) * R, mix(0.36 - t, -0.42, k), sin(a) * R];
  },
};
const LOOK = { orb: 0, pin: 1, letter: 2, bubble: 3, phone: 4, paper: 5, film: 6, box: 7, heart: 8, burger: 9, cap: 10, robot: 11, server: 12, store: 13, cloud: 14 };

const bake = (name) => {
  const n = cube.length, o = new Float32Array(n * 6), f = shapes[name];
  let known = true;
  for (let i = 0; i < n; i++) { const p = f(cube[i]); if (p.length < 6) known = false; for (let k = 0; k < p.length; k++) o[i * 6 + k] = p[k]; }
  if (known) return o;
  if (name === 'cloud') for (let q = 0; q < 14; q++) { /* rub the folds away */
    const m = new Float32Array(n * 4);
    for (let i = 0; i < tris.length; i += 3) for (let k = 0; k < 3; k++) { const a = tris[i + k], b = tris[i + (k + 1) % 3] * 6; m[a * 4] += o[b]; m[a * 4 + 1] += o[b + 1]; m[a * 4 + 2] += o[b + 2]; m[a * 4 + 3]++; }
    for (let i = 0; i < n; i++) { const c = m[i * 4 + 3]; for (let k = 0; k < 3; k++) o[i * 6 + k] = m[i * 4 + k] / c; }
  }
  for (let i = 0; i < tris.length; i += 3) {
    const a = tris[i] * 6, b = tris[i + 1] * 6, c = tris[i + 2] * 6;
    const ux = o[b] - o[a], uy = o[b + 1] - o[a + 1], uz = o[b + 2] - o[a + 2], vx = o[c] - o[a], vy = o[c + 1] - o[a + 1], vz = o[c + 2] - o[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const q of [a, b, c]) { o[q + 3] += x; o[q + 4] += y; o[q + 5] += z; }
  }
  for (let i = 0; i < n; i++) { const l = hypot(o[i * 6 + 3], o[i * 6 + 4], o[i * 6 + 5]) || 1; o[i * 6 + 3] /= l; o[i * 6 + 4] /= l; o[i * 6 + 5] /= l; }
  return o;
};

const VS = `
attribute vec3 aP,aN,bP,bN;
uniform mat3 uR;uniform float uT,uTime,uWa,uWb,uAsp;uniform vec3 uTap;uniform vec2 uPtr;uniform float uNear;
varying vec3 vN,vP,vLa,vLb,vO;varying float vT;
const float F=3.6;
vec3 wave(vec3 d,float t){return vec3(
 sin(d.y*2.3+t*.9)+.55*sin(d.z*4.1-t*1.3+d.x*1.6),
 sin(d.z*2.1-t*.7)+.55*sin(d.x*3.7+t*1.1+d.y*2.2),
 sin(d.x*2.6+t*.8)+.55*sin(d.y*4.4+t*.9-d.z*1.9));}
void main(){
 float s=clamp(uT*1.7-(aP.y*.5+.5)*.7,0.,1.);float t=s*s*(3.-2.*s);
 vec3 p=mix(aP,bP,t);vec3 n=normalize(mix(aN,bN,t)+1e-4);
 vLa=aP;vLb=bP;vT=t;vO=normalize(p+1e-4);
 float mid=sin(t*3.14159);
 float w=mix(uWa,uWb,t)+mid*.09;
 vec3 g=wave(vO*1.15,uTime);
 float h=(g.x*vO.x+g.y*vO.y+g.z*vO.z);
 p+=n*h*w;
 n=normalize(n-w*2.1*(g-n*dot(g,n)));
 float a=mid*(p.y*1.1);p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;n.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*n.xz;
 vec3 q=uR*p;vec3 m=uR*n;
 float d=length(q.xy-uPtr);
 q+=m*uNear*.16*exp(-d*d*3.2);
 float k=length(q.xy-uTap.xy);float age=uTap.z;
 q+=m*.09*sin(k*9.-age*11.)*exp(-age*2.6)*exp(-k*1.1)*step(.0001,age);
 vN=m;vP=q;
 gl_Position=vec4(q.x*F/uAsp,q.y*F,-q.z-0.,4.4-q.z);
 gl_Position.z=(-q.z*.2)*gl_Position.w;
}`;

const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vN,vP,vLa,vLb,vO;varying float vT;
uniform float uA,uB,uLight,uTime,uMood;uniform vec2 uLook;
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float fill(float d,float e){return smoothstep(e,-e,d);}
vec3 hex(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
float lamp(vec3 r,vec3 l,vec2 s,float e){vec3 u=normalize(cross(vec3(0.,1.,0.),l));vec3 v=cross(l,u);float k=dot(r,l);if(k<.02)return 0.;
 vec2 q=vec2(dot(r,u),dot(r,v))/k;return smoothstep(s.x+e,s.x-e,abs(q.x))*smoothstep(s.y+e,s.y-e,abs(q.y));}
/* the studio around the object: coloured lamps in a black room, or a white room */
float glow(vec3 r,vec3 l,float k){return pow(max(dot(r,normalize(l)),0.),k);}
vec3 night(vec3 r,float soft){
 vec3 c=mix(vec3(.004,.006,.02),vec3(.012,.02,.06),r.y*.5+.5);
 c+=vec3(.03,.13,1.)*1.7*glow(r,vec3(-.85,.32,.42),2.6);
 c+=vec3(.02,.72,.95)*1.25*glow(r,vec3(-.42,-.78,.46),4.5);
 c+=vec3(1.,.30,.03)*2.1*glow(r,vec3(.90,-.12,.40),4.);
 c+=vec3(1.,.05,.30)*1.5*glow(r,vec3(.50,-.80,.15),3.5);
 c+=vec3(1.,.97,.93)*4.2*lamp(r,normalize(vec3(.42,.80,.55)),vec2(.40,.20),.06+soft);
 c+=vec3(.80,.90,1.)*1.6*lamp(r,normalize(vec3(-.80,.42,.42)),vec2(.05,.95),.035+soft);
 c+=vec3(1.,.86,.72)*1.5*lamp(r,normalize(vec3(.95,.05,.12)),vec2(.045,1.1),.03+soft);
 float back=smoothstep(-.15,-1.,r.z);
 c+=mix(vec3(.04,.30,1.),vec3(1.,.20,.22),smoothstep(-.6,.8,r.x+r.y*-.4))*back*back*1.05;
 return c;}
vec3 day(vec3 r,float soft){
 vec3 c=mix(vec3(.55,.60,.70),vec3(1.05),smoothstep(-.2,.75,r.y));
 c-=vec3(.30)*lamp(r,normalize(vec3(-.9,.1,.5)),vec2(.14,1.6),.12+soft);
 c+=vec3(2.2)*lamp(r,normalize(vec3(.42,.80,.55)),vec2(.40,.20),.05+soft);
 return c;}
vec3 room(vec3 r,float soft,float metal){return mix(night(r,soft),day(r,soft),uLight*(1.-metal*.9));}
struct Mat{vec3 c;float metal;float coat;float glow;vec3 n;};
Mat look(float id,vec3 l0,vec3 n){
 vec3 l=l0;
 Mat m;m.c=vec3(.8);m.metal=0.;m.coat=1.;m.glow=0.;m.n=vec3(0.);
 float e=.006;float face=smoothstep(.25,.5,abs(l.z)*8.);
 if(id<.5){m.c=vec3(1.);m.metal=1.;vec3 q=l*2.1+vec3(0.,uTime*.16,0.);
  m.n=.42*vec3(sin(q.y*2.1+sin(q.z*1.7+uTime*.35)*1.3),sin(q.z*1.9+sin(q.x*2.2-uTime*.3)*1.3),sin(q.x*2.3+sin(q.y*1.6+uTime*.25)*1.3));}
 else if(id<1.5){
  m.c=hex(28.,84.,255.);float r=length(l.xy-vec2(0.,${PIN_Y}));float on=step(.18,abs(l.z));
  float w=fill(r-.335,e)*on;m.c=mix(m.c,vec3(.95),w);m.coat=mix(1.,.5,w);
  m.n+=vec3((l.xy-vec2(0.,${PIN_Y}))*-1.6,0.)*w*smoothstep(.2,.33,r);}
 else if(id<2.5){
  m.c=hex(168.,18.,78.);float y=mix(-.10,.80,abs(l.x)/1.08);float d=(l.y-y)*.78;float on=step(.1,l.z);
  float lid=smoothstep(-.004,.004,d);
  m.c*=1.+on*(.22*lid-.45*exp(-abs(min(d,0.))*22.)*(1.-lid)*.9);
  m.n+=vec3(0.,.16,0.)*lid*on+vec3(l.x*-.12,-.05,0.)*(1.-lid)*on;
  float ys=mix(-.10,-.80,abs(l.x)/1.08);float fo=exp(-abs(l.y-ys)*60.)*step(l.y,-.1)*on;m.c*=1.-.28*fo;
  float s=length(l.xy-vec2(0.,-.07)+.008*vec2(sin(l.y*40.),cos(l.x*37.)));
  float sh=exp(-max(s-.19,0.)*16.)*.5*on;m.c*=1.-sh*step(.19,s);
  float seal=fill(s-.195,e)*on;m.c=mix(m.c,hex(240.,176.,64.),seal);m.metal=seal*.3;
  m.n+=vec3((l.xy-vec2(0.,-.07))*5.,0.)*seal*smoothstep(.13,.19,s);
  vec2 h=(l.xy-vec2(0.,-.085))*8.6;h.y-=sqrt(abs(h.x))*.62;float hd=length(h)-.78;
  m.c=mix(m.c,hex(168.,96.,20.),fill(hd,.05)*seal);}
 else if(id<3.5){
  m.c=hex(76.,240.,182.);float on=step(.05,l.z);float bar=0.;
  for(int i=0;i<7;i++){float k=float(i)-3.;float hh=.10+.25*abs(sin(uTime*2.1+k*1.35))*(1.-abs(k)*.16);
   bar=max(bar,fill(box(l.xy-vec2(k*.205,.10),vec2(.055,hh),.055),e));}
  m.c=mix(m.c,hex(4.,40.,32.),bar*on);m.coat=mix(1.,.35,bar*on);}
 else if(id<4.5){
  m.c=vec3(.045,.05,.06);m.metal=.85;float on=step(.05,l.z);float scr=fill(box(l.xy,vec2(.505,1.025),.13),e)*on;
  vec3 ui=mix(vec3(.004,.012,.04),vec3(.01,.05,.16),l.y*.5+.5);
  ui=mix(ui,hex(255.,176.,32.),fill(length(l.xy-vec2(0.,.56))-.17,e));
  float bar=0.;for(int i=0;i<9;i++){float k=float(i)-4.;float hh=.045+.17*abs(sin(uTime*2.6+k*1.1))*(1.-abs(k)*.13);bar=max(bar,fill(box(l.xy-vec2(k*.092,.02),vec2(.024,hh),.024),e));}
  ui=mix(ui,hex(76.,240.,182.),bar);
  ui=mix(ui,vec3(.55),fill(box(l.xy-vec2(0.,.30),vec2(.20,.022),.022),e));
  ui=mix(ui,hex(255.,59.,59.),fill(length(l.xy-vec2(0.,-.66))-.135,e));
  ui=mix(ui,vec3(1.),fill(box(l.xy-vec2(0.,-.66),vec2(.07,.018),.018),e));
  m.c=mix(m.c,ui,scr);m.metal*=1.-scr;m.glow=scr*.9;m.coat=1.;}
 else if(id<5.5){
  m.c=vec3(.93,.94,.96);m.coat=.3;float on=step(.03,l.z);float ln=0.;
  for(int i=0;i<8;i++){float k=float(i);float w=mod(k,3.)==2.?.34:.52;ln=max(ln,fill(box(l.xy-vec2(-.55+w,.58-k*.185),vec2(w,.028),.028),e));}
  m.c=mix(m.c,vec3(.30,.33,.40),ln*on*.75);
  float hi=fill(box(l.xy-vec2(-.02,.58-3.*.185),vec2(.60,.078),.03),e);
  m.c=mix(m.c,mix(hex(255.,205.,40.),vec3(.08,.07,.02),ln),hi*on);}
 else if(id<6.5){
  m.c=vec3(.035,.04,.05);m.metal=.6;float on=step(.05,l.z);float scr=fill(box(l.xy,vec2(1.03,.61),.10),e)*on;
  vec3 ui=mix(hex(58.,28.,190.),hex(255.,74.,96.),clamp(l.x*.45+l.y*.4+.5,0.,1.));
  vec2 q=l.xy-vec2(.03,.04);float tr=max(-q.x-.17,abs(q.y)*.866+q.x*.5-.13);
  ui=mix(ui,vec3(1.),fill(tr,e));
  float pg=fill(box(l.xy-vec2(0.,-.44),vec2(.86,.022),.022),e);ui=mix(ui,vec3(.75),pg*.55);
  float tt=fract(uTime*.06);pg=fill(box(l.xy-vec2(-.86+.86*tt,-.44),vec2(.86*tt,.022),.022),e);ui=mix(ui,vec3(1.),pg);
  m.c=mix(m.c,ui,scr);m.metal*=1.-scr;m.glow=scr*.55;}
 else if(id<7.5){
  m.c=hex(214.,150.,86.);m.coat=.12;float tp=fill(abs(l.x)-.13,e)*max(step(.7,l.y),max(step(.7,abs(l.z))*step(.38,l.y),0.));
  m.c=mix(m.c,hex(244.,204.,150.),tp);m.coat=mix(m.coat,.8,tp);
  float sl=fill(abs(l.z)-.006,.004)*step(.7,l.y)*(1.-tp);m.c*=1.-.6*sl;
  float on=step(.7,l.z);vec2 q=l.xy-vec2(.36,-.36);
  float ar=max(fill(box(q-vec2(-.09,-.04),vec2(.022,.11),.004),e),fill(max(abs(q.x+.09)-.075+(q.y-.05)*1.1,-(q.y-.05)),e));
  ar=max(ar,max(fill(box(q-vec2(.09,-.04),vec2(.022,.11),.004),e),fill(max(abs(q.x-.09)-.075+(q.y-.05)*1.1,-(q.y-.05)),e)));
  m.c=mix(m.c,hex(92.,54.,24.),ar*on);}
 else if(id<8.5){m.c=hex(255.,36.,88.);}
 else if(id<9.5){
  float y=l.y+.08;float w=.02*sin(atan(l.z,l.x)*11.);m.coat=.35;
  m.c=hex(232.,150.,62.);
  m.c=mix(m.c,hex(96.,176.,44.),step(y,.02+w));m.c=mix(m.c,hex(255.,190.,40.),step(y,-.07+w*.6));
  m.c=mix(m.c,hex(92.,44.,22.),step(y,-.12));m.c=mix(m.c,hex(226.,146.,62.),step(y,-.27));
  if(y>.25){vec2 g=l.xz*6.2;vec2 c=floor(g);vec2 f=fract(g)-.5;float r=fract(sin(dot(c,vec2(12.9,78.2)))*43758.5);
   f+=vec2(r-.5,fract(r*7.)-.5)*.4;f.x*=1.7;m.c=mix(m.c,hex(255.,236.,190.),smoothstep(.17,.13,length(f))*step(.3,r));}}
 else if(id<10.5){
  m.c=hex(44.,58.,168.);m.coat=.6;float on=step(.38,l.y);
  float d=length(l.xz);m.c=mix(m.c,hex(255.,190.,50.),fill(d-.075,.01)*on);
  vec2 q=l.xz;float ln=max(abs(q.x*.7071-q.y*.7071)-.03,-(q.x+q.y));m.c=mix(m.c,hex(255.,190.,50.),fill(ln,.006)*on);
  float rim=fill(abs(l.y-.36)-.034,.004)*step(.9,abs(l.x)+abs(l.z));m.c=mix(m.c,hex(86.,104.,230.),rim);}
 else if(id<11.5){
  l=l/.9+vec3(0.,.2,0.);
  m.c=mix(hex(238.,241.,248.),hex(222.,227.,238.),uLight);m.coat=.9;float on=step(.42,l.z)*step(abs(l.x),.93);
  float vd=box(l.xy-vec2(0.,.0),vec2(.76,.50),.33);float vis=fill(vd,e)*on;
  m.c*=1.-.35*exp(-max(vd,0.)*34.)*on*(1.-vis);
  m.c=mix(m.c,vec3(.006,.007,.013),vis);m.n+=vec3(l.xy*vec2(.5,.7),0.)*vis*smoothstep(-.2,-.02,vd);
  float talk=step(uMood,.5)+step(1.5,uMood)*step(uMood,2.5),hear=step(.5,uMood)*step(uMood,1.5),seek=step(2.5,uMood)*step(uMood,3.5),glad=step(3.5,uMood);
  float bt=fract(uTime*.23);float bl=1.-.93*(smoothstep(.0,.02,bt)-smoothstep(.035,.06,bt));
  vec2 g=vec2(uLook.x*.10+seek*sin(uTime*3.4)*.13,uLook.y*.08);float li=0.;
  for(int i=0;i<2;i++){float sd=float(i)*2.-1.;vec2 q=l.xy-vec2(sd*.30,.09)-g;
   float eye=fill(box(q,vec2(.082,.150*bl),.080*min(1.,bl+.1)),e);
   vec2 u=q-vec2(0.,-.03);float arc=fill(max(abs(length(u)-.12)-.034,-u.y-.01),e);
   li=max(li,mix(eye,arc,glad));}
  float mo=0.;for(int i=0;i<5;i++){float k=float(i)-2.;float hh=.018+.075*talk*abs(sin(uTime*6.3+k*1.7)*sin(uTime*2.1+k));mo=max(mo,fill(box(l.xy-vec2(k*.075,-.265)-g*.5,vec2(.021,hh),.021),e));}
  vec2 w=l.xy-vec2(0.,-.18)-g*.5;float sm=fill(max(abs(length(w)-.13)-.024,w.y+.045),e);
  mo=mix(mo,sm,glad);
  vec3 lite=hex(110.,226.,255.);float gl=exp(-max(vd+.34,0.)*3.)*.0;
  float all=max(li,mo)*vis;m.c=mix(m.c,lite*1.25,all);m.glow=all;m.coat=mix(m.coat,.2,all);
  float ear=step(.985,abs(l.x));float er=length(l.yz);m.c=mix(m.c,hex(36.,92.,255.),ear);
  float ring=fill(abs(er-.12)-.022,e)*step(1.08,abs(l.x));float pu=.5+.5*sin(uTime*5.);
  m.c=mix(m.c,mix(vec3(.75),lite*1.3,hear*pu),ring);m.glow=max(m.glow,ring*hear*pu);
  float st=step(.79,l.y);m.c=mix(m.c,vec3(.32,.34,.40),st);float ba=step(.965,l.y);float bb=.55+.45*sin(uTime*2.6);
  m.c=mix(m.c,hex(255.,122.,36.)*(1.+.5*bb),ba);m.glow=max(m.glow,ba*(.35+.5*bb));}
 else if(id<12.5){
  m.c=hex(38.,42.,54.);m.metal=.35;m.coat=.8;float on=step(.38,l.z);float u=(l.y+.88)/.44;float k=floor(u);float v=(fract(u)-.5)*.44;
  float pn=fill(box(vec2(l.x,v),vec2(.66,.185),.05),e)*on*step(0.,u)*step(u,4.);
  m.c=mix(m.c,hex(20.,23.,32.),pn);m.metal*=1.-pn*.5;
  float sl=0.;for(int i=0;i<6;i++){sl=max(sl,fill(box(vec2(l.x-.02-float(i)*.095,v),vec2(.018,.11),.018),e));}
  m.c=mix(m.c,hex(78.,86.,108.),sl*pn);
  float bk=step(.35,fract(sin(k*7.3+floor(uTime*3.+k*1.7)*3.1)*41.));
  float d1=fill(length(vec2(l.x+.52,v))-.052,e)*pn,d2=fill(length(vec2(l.x+.34,v))-.052,e)*pn;
  m.c=mix(m.c,hex(60.,255.,150.)*1.2,d1);m.glow=max(m.glow,d1);m.c=mix(m.c,hex(60.,150.,255.)*(.25+bk),d2);m.glow=max(m.glow,d2*bk);}
 else if(id<13.5){
  m.c=hex(255.,176.,36.);m.coat=.9;float gr=exp(-pow((abs(l.y)-.28)/.03,2.));m.c*=1.-.45*gr;
  float on=step(length(l.xz),.75)*step(.8,l.y);float r=length(l.xz);m.c*=1.-.22*fill(abs(r-.62)-.012,e)*on;
  float a=atan(l.x,l.z);for(int i=0;i<3;i++){float y=(float(i)-1.)*.565;float d=fill(length(vec2((a-.62)*.76,l.y-y))-.055,e)*step(l.y,.8);m.c=mix(m.c,vec3(1.),d);m.glow=max(m.glow,d*.6);}}
 else{m.c=hex(244.,249.,255.);m.coat=.55;}
 return m;}
vec3 shade(Mat m,vec3 n0,vec3 v){
 vec3 n=normalize(n0+m.n*.6);float nv=max(dot(n,v),0.);vec3 r=reflect(-v,n);
 vec3 key=normalize(vec3(.42,.80,.55));float kd=max(dot(n,key)*.62+.38,0.);kd*=kd;
 float left=pow(max(dot(n,normalize(vec3(-1.,.15,.05))),0.),1.6),right=pow(max(dot(n,normalize(vec3(1.,-.3,.0))),0.),1.6);
 vec3 dark=vec3(.16,.17,.20)+vec3(1.25,1.22,1.18)*kd+vec3(.12,.30,1.2)*left*.8+vec3(1.4,.5,.15)*right*.7;
 vec3 lite=vec3(.60+.24*n.y)+vec3(1.02)*kd;
 vec3 dif=m.c*mix(dark,lite*(.74+.26*smoothstep(.0,.75,nv)),uLight)*(1.-m.metal);
 float fr=pow(1.-nv,5.);float f0=mix(.045,.018,uLight);
 vec3 f=mix(vec3(f0),m.c,m.metal);f+=(1.-f)*fr*mix(mix(.75,.35,uLight),.9,m.metal);
 vec3 sp=room(r,mix(.12,.0,m.coat)+.02*m.metal,m.metal)*f*mix(m.coat,1.,m.metal)*(1.-m.glow*.6);
 sp+=vec3(.75)*uLight*m.coat*(1.-m.metal)*(1.-m.glow)*lamp(r,key,vec2(.40,.20),.05);
 return mix(dif,m.c*1.3,m.glow)+sp;}
void main(){
 vec3 n=normalize(vN);vec3 v=normalize(vec3(-vP.xy,4.4-vP.z));
 vec3 c=vec3(0.);
 if(vT<.999)c+=(1.-vT)*shade(look(uA,vLa,n),n,v);
 if(vT>.001)c+=vT*shade(look(uB,vLb,n),n,v);
 float mid=vT*(1.-vT)*4.;
 Mat liq;liq.c=vec3(.95);liq.metal=1.;liq.coat=1.;liq.glow=0.;liq.n=vec3(0.);
 if(mid>.01)c=mix(c,shade(liq,n,v),mid*.8);
 c=c/(1.+c*mix(.16,.07,uLight));
 gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);
}`;

/* ready(thing) is called when the graphics chip has prepared the drawing program; ready(null) when there is no real graphics chip */
const make = (canvas, opts, ready) => {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.keep, failIfMajorPerformanceCaveat: !opts.any });
  if (!gl) return ready(null);
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  if (!opts.any && info && /llvmpipe|swiftshader|software|basic render/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))) return ready(null);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); canvas.style.display = 'none'; });
  if (!cube.length) skin();
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram(), later = gl.getExtension('KHR_parallel_shader_compile');
  const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
  gl.attachShader(pr, vs); gl.attachShader(pr, fs);
  ['aP', 'aN', 'bP', 'bN'].forEach((a, i) => gl.bindAttribLocation(pr, i, a));
  gl.linkProgram(pr);
  const start = () => {
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { if (opts.say) opts.say(gl.getShaderInfoLog(vs) + gl.getShaderInfoLog(fs) + gl.getProgramInfoLog(pr)); return ready(null); }
  gl.useProgram(pr);
  const U = {}; ['uR', 'uT', 'uTime', 'uWa', 'uWb', 'uAsp', 'uTap', 'uPtr', 'uNear', 'uA', 'uB', 'uLight', 'uMood', 'uLook'].forEach((u) => { U[u] = gl.getUniformLocation(pr, u); });
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(tris), gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 0);
  const store = {};
  const get = (name) => {
    if (!store[name]) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, bake(name), gl.STATIC_DRAW); store[name] = b; }
    return store[name];
  };
  const bind = (name, first) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, get(name));
    for (let k = 0; k < 2; k++) { gl.enableVertexAttribArray(first + k); gl.vertexAttribPointer(first + k, 3, gl.FLOAT, false, 24, k * 12); }
  };
  let a = '', b = '';
  /* some things look better from a little above */
  const TILT = { cap: 0.3, box: 0.16, burger: 0.1, store: 0.16 };
  const draw = (s) => {
    const lean = s.pitch + (TILT[s.a] || 0) * (1 - s.t) + (TILT[s.b] || 0) * s.t;
    const w = canvas.width, h = canvas.height;
    gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (a !== s.a) bind(a = s.a, 0);
    if (b !== s.b) bind(b = s.b, 2);
    const cy = cos(s.yaw), sy = sin(s.yaw), cx = cos(lean), sx = sin(lean), cz = cos(s.roll || 0), sz = sin(s.roll || 0);
    /* roll, then yaw, then pitch */
    const r = [cz, sz, 0, -sz, cz, 0, 0, 0, 1];
    const y = [cy, 0, -sy, 0, 1, 0, sy, 0, cy];
    const x = [1, 0, 0, 0, cx, sx, 0, -sx, cx];
    const mul = (A, B) => { const o = []; for (let c = 0; c < 3; c++) for (let q = 0; q < 3; q++) o.push(A[q] * B[c * 3] + A[q + 3] * B[c * 3 + 1] + A[q + 6] * B[c * 3 + 2]); return o; };
    gl.uniformMatrix3fv(U.uR, false, mul(x, mul(y, r)));
    gl.uniform1f(U.uT, s.t); gl.uniform1f(U.uTime, s.time); gl.uniform1f(U.uLight, s.light); gl.uniform1f(U.uAsp, w / h);
    gl.uniform1f(U.uWa, s.a === 'orb' ? 0.05 : 0); gl.uniform1f(U.uWb, s.b === 'orb' ? 0.05 : 0);
    gl.uniform1f(U.uMood, s.mood || 0); gl.uniform2f(U.uLook, s.lx || 0, s.ly || 0); gl.uniform1f(U.uA, LOOK[s.a]); gl.uniform1f(U.uB, LOOK[s.b]);
    gl.uniform3f(U.uTap, s.tx || 0, s.ty || 0, s.tap || 0); gl.uniform2f(U.uPtr, s.px || 0, s.py || 0); gl.uniform1f(U.uNear, s.near || 0);
    gl.drawElements(gl.TRIANGLES, tris.length, gl.UNSIGNED_SHORT, 0);
  };
  ready({ draw, warm: get });
  };
  const wait = () => { if (later && !gl.getProgramParameter(pr, later.COMPLETION_STATUS_KHR)) setTimeout(wait, 30); else start(); };
  wait();
};
window.Thing = { make, names: Object.keys(shapes) };
})();
