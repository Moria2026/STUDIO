// מנוע אור: path tracer ב-WebGL2. אותו shader מצייר את התמונות ומחשב את מקדם אור היום בחיישנים.
// האוויר הוא איחוד של גופים קמורים; כל מה שמחוץ להם הוא אדמה או בטון. גופים בתוך האוויר הם "obstacles".
(function (root) {
  'use strict';
  const DL = root.DL || (root.DL = {});
  const MAXR = 48, MAXO = 72, MAXP = 8;

  const VS = `#version 300 es
  void main(){ vec2 v = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(v*2.0-1.0, 0.0, 1.0); }`;

  const FS = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2D;
  out vec4 outColor;

  uniform vec4 uRa[${MAXR}], uRb[${MAXR}], uRc[${MAXR}];
  uniform vec4 uOa[${MAXO}], uOb[${MAXO}], uOc[${MAXO}];
  uniform vec4 uPort[${MAXP}]; uniform float uPortShape[${MAXP}];
  uniform int uNR, uNO, uNP;
  uniform vec4 uGrid, uGridN;              // x0,y0,s,- | nx,ny,r,on
  uniform vec4 uCanopy;                    // shape, T, h, frame
  uniform float uGround;
  uniform vec4 uLamp[8]; uniform int uNL; uniform float uLampLe;     // fibre exits: disks facing down
  uniform vec3 uAlbedo;                    // wall, floor, ceil
  uniform int uSky;                        // 0 overcast, 1 uniform, 2 clear + sun, 3 sun alone
  uniform vec3 uSun;
  uniform int uMode;                       // 0 image, 1 sensors
  uniform vec3 uEye, uFwd, uRight, uUp; uniform vec2 uRes;
  uniform vec4 uCut;                       // axis (0 none, 1 y, 2 x), value
  uniform float uExposure, uAux; uniform int uFalse, uFrame, uBounces, uSpp;
  uniform sampler2D uSensP, uSensN, uPrev;

  const float PI = 3.14159265, EPS = 0.002, SUN_E = 6.0;
  const float SUN_COS = 0.99619;           // 5 deg, for reflections only

  uint seed;
  float rnd(){ seed = seed*747796405u + 2891336453u; uint w = ((seed>>((seed>>28u)+4u))^seed)*277803737u;
    return float((w>>22u)^w) / 4294967296.0; }

  // ---------- air regions ----------
  bool inRegion(int i, vec3 p){
    vec4 a = uRa[i], b = uRb[i]; int t = int(a.w);
    if (t == 0) return all(greaterThanEqual(p, a.xyz)) && all(lessThanEqual(p, b.xyz));
    if (t == 1) { if (p.z < a.z || p.z > b.z) return false;
      float r = mix(b.x, b.y, (p.z - a.z)/(b.z - a.z)); return length(p.xy - a.xy) <= r; }
    if (t == 2) return p.y >= b.x && p.y <= b.y && length(p.xz - a.xy) <= a.z;
    if (p.z < a.z || p.z > b.z) return false;               // grid of round holes
    vec4 c = uRc[i]; vec2 cell = floor((p.xy - a.xy)/c.x);
    if (cell.x < 0.0 || cell.y < 0.0 || cell.x >= b.x || cell.y >= b.y) return false;
    return length(p.xy - a.xy - (cell+0.5)*c.x) <= c.y;
  }
  int findRegion(vec3 p){ for (int i = 0; i < uNR; i++) if (inRegion(i, p)) return i; return -1; }

  // smallest positive exit of a circle of radius r around the origin, 2D ray
  float circleExit(vec2 o, vec2 d, float r){
    float a = dot(d,d); if (a < 1e-9) return 1e9;
    float b = dot(o,d), c = dot(o,o) - r*r, h = b*b - a*c;
    return h < 0.0 ? 0.0 : (-b + sqrt(h))/a;
  }
  float planeExit(float o, float d, float lo, float hi){ return abs(d) < 1e-9 ? 1e9 : ((d > 0.0 ? hi : lo) - o)/d; }

  float exitRegion(int i, vec3 o, vec3 d, out vec3 n){
    vec4 a = uRa[i], b = uRb[i]; int t = int(a.w);
    if (t == 0) {
      float tx = planeExit(o.x,d.x,a.x,b.x), ty = planeExit(o.y,d.y,a.y,b.y), tz = planeExit(o.z,d.z,a.z,b.z);
      if (tx < ty && tx < tz) { n = vec3(-sign(d.x),0.0,0.0); return tx; }
      if (ty < tz) { n = vec3(0.0,-sign(d.y),0.0); return ty; }
      n = vec3(0.0,0.0,-sign(d.z)); return tz;
    }
    if (t == 2) {
      float tc = circleExit(o.xz - a.xy, d.xz, a.z), ty = planeExit(o.y,d.y,b.x,b.y);
      if (ty < tc) { n = vec3(0.0,-sign(d.y),0.0); return ty; }
      vec2 q = (o.xz + d.xz*tc) - a.xy; n = -normalize(vec3(q.x, 0.0, q.y)); return tc;
    }
    float tz = planeExit(o.z,d.z,a.z,b.z);
    vec2 centre; float tc; float k = 0.0, r0;
    if (t == 1) {
      centre = a.xy; k = (b.y - b.x)/(b.z - a.z); r0 = b.x + k*(o.z - a.z);
      vec2 q = o.xy - centre;
      float A = dot(d.xy,d.xy) - k*k*d.z*d.z, B = dot(q,d.xy) - r0*k*d.z, C = dot(q,q) - r0*r0;
      tc = 1e9;
      if (abs(A) < 1e-9) { if (abs(B) > 1e-9) { float s = -C/(2.0*B); if (s > 0.0) tc = s; } }
      else { float h = B*B - A*C; if (h >= 0.0) { h = sqrt(h);
          float s1 = (-B - h)/A, s2 = (-B + h)/A;
          if (s1 > 1e-5) tc = s1; if (s2 > 1e-5) tc = min(tc, s2); } }
    } else {
      vec4 c = uRc[i]; vec2 cell = floor((o.xy - a.xy)/c.x); centre = a.xy + (cell+0.5)*c.x;
      tc = circleExit(o.xy - centre, d.xy, c.y);
    }
    if (tz < tc) { n = vec3(0.0,0.0,-sign(d.z)); return tz; }
    vec3 q = o + d*tc; vec2 rad = normalize(q.xy - centre); n = -normalize(vec3(rad, -k)); return tc;
  }

  // ---------- obstacles ----------
  struct Hit { float t; vec3 n; int kind; int mat; vec3 color; float param; float rough; };
  // kind: 0 surface, 1 sky, 2 nothing.  mat: 0 diffuse, 1 mirror, 2 glass, 3 perforated (4 = mirrored box)

  void obstacle(int i, vec3 o, vec3 d, inout Hit h){
    vec4 a = uOa[i], b = uOb[i], c = uOc[i];
    if (a.w > 0.5) {                                           // conical mesh shell
      float k = (b.y - b.x)/(b.z - a.z), r0 = b.x + k*(o.z - a.z);
      vec2 q = o.xy - a.xy;
      float A = dot(d.xy,d.xy) - k*k*d.z*d.z, B = dot(q,d.xy) - r0*k*d.z, C = dot(q,q) - r0*r0;
      float D = B*B - A*C; if (abs(A) < 1e-9 || D < 0.0) return;
      D = sqrt(D);
      for (int j = 0; j < 2; j++) {
        float t = (-B + (j == 0 ? -D : D))/A, z = o.z + d.z*t;
        if (t > 1e-4 && t < h.t && z >= a.z && z <= b.z) {
          vec3 p = o + d*t; vec3 n = normalize(vec3(normalize(p.xy - a.xy), -k));
          h.t = t; h.n = dot(n,d) > 0.0 ? -n : n; h.mat = 1; h.param = b.w; h.color = vec3(c.x); h.rough = c.y; h.kind = 0;
        }
      }
      return;
    }
    float m = c.w < 0.5 || c.w > 3.5 ? b.w : 0.0;              // sheared box (escalators, mirrors)
    vec3 os = vec3(o.xy, o.z - m*(o.y - a.y)), ds = vec3(d.xy, d.z - m*d.y);
    vec3 inv = 1.0/ds, t0 = (a.xyz - os)*inv, t1 = (b.xyz - os)*inv, lo = min(t0,t1), hi = max(t0,t1);
    float tn = max(max(lo.x,lo.y),lo.z), tf = min(min(hi.x,hi.y),hi.z);
    if (tn > tf || tn <= 1e-4 || tn >= h.t) return;
    vec3 n = lo.x > lo.y && lo.x > lo.z ? vec3(-sign(ds.x),0.0,0.0) : lo.y > lo.z ? vec3(0.0,-sign(ds.y),0.0) : normalize(vec3(0.0, m*sign(ds.z), -sign(ds.z)));
    h.t = tn; h.n = n; h.mat = int(c.w); h.color = c.rgb; h.param = b.w; h.kind = 0;
    if (h.mat == 4) { h.mat = 1; h.param = 0.0; h.rough = 0.01; }
  }

  Hit trace(vec3 o, vec3 d){
    Hit h = Hit(1e9, vec3(0.0,0.0,1.0), 2, 0, vec3(0.0), 0.0, 0.0);
    for (int i = 0; i < uNO; i++) obstacle(i, o, d, h);
    int cur = findRegion(o);
    if (cur < 0) { if (o.z > uGround) { h.kind = 1; h.t = 0.0; } return h; }
    float done = 0.0; vec3 p = o;
    for (int step = 0; step < 24; step++) {
      vec3 n; float t = max(exitRegion(cur, p, d, n), 0.0);
      float total = done + t;
      if (total >= h.t) return h;
      vec3 q = p + d*(t + EPS);
      if (q.z > uGround) { h.t = total; h.kind = 1; return h; }
      int nxt = -1;
      for (int i = 0; i < uNR; i++) if (i != cur && inRegion(i, q)) { nxt = i; break; }
      if (nxt < 0) {
        float mirror = uRc[cur].w;
        h.t = total; h.n = n; h.kind = 0; h.color = vec3(-1.0);
        h.mat = (mirror > 0.0 && abs(n.z) < 0.9) ? 1 : 0;
        h.param = 0.0; if (h.mat == 1) { h.color = vec3(mirror); h.rough = 0.0; }
        return h;
      }
      cur = nxt; p = q; done = total + EPS;
    }
    return h;
  }

  // ---------- sky and aperture ----------
  vec3 skyL(vec3 d){
    float up = max(d.z, 0.0);
    if (uSky == 3) return vec3(0.0);
    if (uSky == 0) return vec3(9.0/(7.0*PI) * (1.0 + 2.0*up)/3.0);
    if (uSky == 1) return vec3(1.0/PI);
    return 1.2/PI * mix(vec3(1.05,1.05,1.05), vec3(0.6,0.8,1.3), up);
  }
  // glass and frames where the ray o + s*d crosses street level
  float aperture(vec3 o, vec3 d){
    if (uCanopy.x < -0.5) return 1.0;
    if (d.z <= 1e-4) return 0.0;
    vec3 p = o + d*((uGround - o.z)/d.z);
    vec4 r = uPort[0];
    for (int i = 1; i < uNP; i++) if (all(lessThanEqual(abs(p.xy - uPort[i].xy), uPort[i].zw))) r = uPort[i];
    vec2 u = (p.xy - r.xy)/r.zw; float ht = uCanopy.z;
    vec3 n = vec3(0.0,0.0,1.0);
    if (uCanopy.x > 2.5) n = normalize(vec3(sign(u.x)*ht/r.z, 0.0, 1.0));
    else if (uCanopy.x > 1.5) n = abs(u.x) > abs(u.y) ? normalize(vec3(sign(u.x)*ht/r.z, 0.0, 1.0)) : normalize(vec3(0.0, sign(u.y)*ht/r.w, 1.0));
    else if (uCanopy.x > 0.5) n = normalize(vec3(2.0*ht*u.x/r.z, 0.0, 1.0));
    float T = uCanopy.y * (1.0 - pow(1.0 - min(abs(dot(n,d)),1.0), 5.0));
    if (uCanopy.w > 0.01) { vec2 f = mod(p.xy - r.xy, uCanopy.w); if (f.x < 0.09 || f.y < 0.09) T *= 0.1; }
    return T;
  }

  // point on the openings at street level; returns total area
  float samplePortal(out vec3 q){
    if (uGridN.w > 0.5) {
      vec2 cell = min(floor(vec2(rnd(),rnd())*uGridN.xy), uGridN.xy - 1.0);
      float r = uGridN.z*sqrt(rnd()), a = 2.0*PI*rnd();
      q = vec3(uGrid.xy + (cell+0.5)*uGrid.z + r*vec2(cos(a),sin(a)), uGround);
      return uGridN.x*uGridN.y*PI*uGridN.z*uGridN.z;
    }
    float total = 0.0;
    for (int i = 0; i < uNP; i++) total += (uPortShape[i] < 0.5 ? 4.0 : PI) * uPort[i].z*uPort[i].w;
    float pickA = rnd()*total; int k = 0;
    for (int i = 0; i < uNP; i++) { float a = (uPortShape[i] < 0.5 ? 4.0 : PI)*uPort[i].z*uPort[i].w; k = i; if (pickA < a) break; pickA -= a; }
    vec4 r = uPort[k];
    if (uPortShape[k] < 0.5) q = vec3(r.xy + (2.0*vec2(rnd(),rnd()) - 1.0)*r.zw, uGround);
    else { float rr = r.z*sqrt(rnd()), a = 2.0*PI*rnd(); q = vec3(r.xy + rr*vec2(cos(a),sin(a)), uGround); }
    return total;
  }

  vec3 cosineDir(vec3 n){
    float a = 2.0*PI*rnd(), r2 = rnd(), r = sqrt(r2);
    vec3 t = normalize(cross(abs(n.z) < 0.9 ? vec3(0.0,0.0,1.0) : vec3(1.0,0.0,0.0), n)), b = cross(n, t);
    return t*(r*cos(a)) + b*(r*sin(a)) + n*sqrt(1.0 - r2);
  }

  vec3 albedoOf(Hit h, vec3 p){
    if (h.color.x >= 0.0) return h.color;
    if (h.n.z > 0.7) return uAlbedo.y * (p.z < 35.6 ? vec3(0.55) : vec3(1.06, 0.99, 0.92));
    if (h.n.z < -0.7) return vec3(uAlbedo.z);
    return uAlbedo.x * vec3(1.02, 1.0, 0.97);
  }

  // Radiance along a ray; if start is true, (o, n0) is a sensor with albedo 1.
  // Each iteration traces exactly one ray (a path ray or a shadow ray), so the intersection code is compiled once.
  vec3 radiance(vec3 o, vec3 d, vec3 n0, bool start, bool white, out float first, out vec3 reading){
    vec3 L = vec3(0.0), thr = vec3(1.0); bool spec = true, alive = true; int diffuse = 0, b = 0;
    first = 0.0; reading = vec3(0.0);
    int pending = 0;                       // bit 1: ray to an opening, bit 2: ray to the sun, bit 4: ray to a lamp
    vec3 ld = vec3(0.0), lc = vec3(0.0); float ldist = 0.0;
    float gain = uMode == 1 ? 1.0 : (uSky == 2 && uSun.z > 0.0 ? SUN_E : 0.0);   // fibres carry direct sun only
    vec3 qo = vec3(0.0), qd = vec3(0.0), qc = vec3(0.0); float tr = 1.0; int hops = 0; bool fresh = true;
    vec3 so = vec3(0.0), pd = vec3(0.0), pc = vec3(0.0), sc = vec3(0.0);
    for (int it = 0; it < 48; it++) {
      bool isShadow = pending != 0;
      if (isShadow && fresh) {
        qo = so; qd = (pending & 1) != 0 ? pd : (pending & 2) != 0 ? uSun : ld; qc = (pending & 1) != 0 ? pc : (pending & 2) != 0 ? sc : lc; tr = 1.0; hops = 0; fresh = false;
      }
      if (!isShadow && !alive) break;
      bool virtualHit = !isShadow && start && b == 0;
      Hit h;
      if (!virtualHit) h = trace(isShadow ? qo : o, isShadow ? qd : d);

      if (isShadow) {                      // through glass and mesh, never via mirrors
        bool over = true;
        bool lamp = (pending & 3) == 0;
        if (lamp && h.kind == 0 && h.t >= ldist - 0.02) L += qc * tr;
        else if (!lamp && h.kind == 1) L += qc * tr * aperture(qo, qd);
        else if (h.kind == 0 && h.mat != 0 && hops < 3) { tr *= h.param; hops++; qo += qd*(h.t + 0.07); if (lamp) ldist -= h.t + 0.07; over = tr < 0.01; }
        if (over) { pending &= (pending & 1) != 0 ? 6 : (pending & 2) != 0 ? 4 : 0; fresh = true; }
        continue;
      }

      vec3 p, n, a;
      if (virtualHit) { p = o; n = n0; a = vec3(1.0); b++; }
      else {
        if (h.kind == 2) { alive = false; continue; }
        if (spec && uNL > 0 && d.z > 1e-4) {              // a lamp seen directly or in a mirror
          bool seen = false;
          for (int i = 0; i < uNL; i++) {
            float t = (uLamp[i].z - o.z)/d.z;
            if (t > 0.0 && t < h.t && length(o.xy + d.xy*t - uLamp[i].xy) <= uLamp[i].w) seen = true;
          }
          if (seen) { L += thr * uLampLe * gain; alive = false; continue; }
        }
        if (h.kind == 1) {
          if (spec) {
            float T = aperture(o, d);
            L += thr * T * skyL(d);
            if (uSky >= 2 && b > 0 && dot(d, uSun) > SUN_COS) L += thr * T * SUN_E/(2.0*PI*(1.0 - SUN_COS));
          }
          alive = false; continue;
        }
        p = o + d*h.t; n = h.n; b++;
        if (h.mat == 1) {                                  // mirror or reflective mesh
          if (rnd() < h.param) { o = p + d*0.01; continue; }
          thr *= h.color;
          vec3 j = vec3(rnd(),rnd(),rnd())*2.0 - 1.0;
          d = normalize(reflect(d, n) + h.rough*j);
          if (dot(d, n) <= 0.0) d = reflect(d, n);
          o = p + n*EPS; spec = true; continue;
        }
        if (h.mat == 2) { thr *= h.param; o = p + d*0.07; continue; }
        if (h.mat == 3 && rnd() < h.param) { o = p + d*0.07; continue; }
        a = albedoOf(h, p);
        if (diffuse == 0) {
          first = 1.0;
          reading = a * (0.55 + 0.45*abs(dot(n, normalize(vec3(0.3,-0.5,0.8)))));
          if (white) a = vec3(1.0);
        }
      }
      vec3 po = p + n*EPS*2.0;
      so = po; fresh = true;
      // next event estimation: sky through the openings, and the sun
      vec3 q; float A = samplePortal(q);
      if (A > 0.0) {
        vec3 w = q - po; float d2 = dot(w,w); w /= sqrt(d2);
        float c = dot(n, w);
        if (c > 0.0 && w.z > 0.0) { pending |= 1; pd = w; pc = thr * a/PI * min(skyL(w) * c * w.z * A / max(d2, 0.4), vec3(12.0)); }
      }
      if (uSky >= 2 && uSun.z > 0.0 && dot(n, uSun) > 0.0) { pending |= 2; sc = thr * a/PI * SUN_E * dot(n, uSun); }
      if (uNL > 0 && gain > 0.0) {
        int k = min(int(rnd()*float(uNL)), uNL - 1);
        float rr = uLamp[k].w*sqrt(rnd()), an = 2.0*PI*rnd();
        vec3 w = uLamp[k].xyz + vec3(rr*cos(an), rr*sin(an), 0.0) - po; float d2 = dot(w,w), len = sqrt(d2); w /= len;
        float c = dot(n, w), area = float(uNL)*PI*uLamp[k].w*uLamp[k].w;
        if (c > 0.0 && w.z > 0.0) { pending |= 4; ld = w; ldist = len; lc = thr * a/PI * min(uLampLe * gain * c * w.z * area / max(d2, 0.4), 12.0); }
      }
      spec = false; diffuse++;
      thr *= a;
      float m = max(thr.x, max(thr.y, thr.z));
      if (diffuse >= uBounces || m < 0.01) { alive = false; continue; }
      if (diffuse > 2) { float s = clamp(m*1.5, 0.05, 1.0); if (rnd() > s) { alive = false; continue; } thr /= s; }
      d = cosineDir(n); o = po;
    }
    return L;
  }

  vec3 toRadiance(vec3 c){ return -log(1.0 - min(pow(c, vec3(2.2)), vec3(0.995))) / uExposure; }

  vec3 soil(vec3 p){
    bool shell = abs(p.x) <= 13.15 && p.z <= 58.55 && p.z >= 31.9 && p.y >= -1.0 && p.y <= 151.0;
    if (shell) return vec3(0.30, 0.27, 0.27);
    float band = fract(p.z*0.35 + 0.15*sin(p.x*0.3 + p.y*0.3));
    return mix(vec3(0.80,0.72,0.63), vec3(0.74,0.65,0.56), step(0.5, band));
  }

  vec3 falseColor(float v){
    float t = sqrt(clamp(v, 0.0, 0.25)/0.25);
    vec3 c0 = vec3(34.0,24.0,18.0), c1 = vec3(84.0,59.0,43.0), c2 = vec3(182.0,123.0,91.0), c3 = vec3(207.0,181.0,155.0), c4 = vec3(255.0,250.0,225.0);
    vec3 c = t < 0.18 ? mix(c0,c1,t/0.18) : t < 0.4 ? mix(c1,c2,(t-0.18)/0.22) : t < 0.7 ? mix(c2,c3,(t-0.4)/0.3) : mix(c3,c4,(t-0.7)/0.3);
    return c/255.0;
  }

  void main(){
    seed = uint(gl_FragCoord.x)*1973u + uint(gl_FragCoord.y)*9277u + uint(uFrame)*26699u + 1u;
    rnd();
    vec4 prev = texelFetch(uPrev, ivec2(gl_FragCoord.xy), 0);
    float first = 0.0; vec3 reading = vec3(0.0), col = vec3(0.0), o = vec3(0.0), d = vec3(0.0), sn = vec3(0.0); bool done = false;
    bool sensor = uMode == 1;
    if (sensor) {                                           // irradiance as daylight factor
      o = texelFetch(uSensP, ivec2(gl_FragCoord.xy), 0).xyz; sn = texelFetch(uSensN, ivec2(gl_FragCoord.xy), 0).xyz;
    } else {
    vec2 jitter = vec2(rnd(), rnd()) - 0.5;
    vec2 uv = ((gl_FragCoord.xy + jitter)/uRes)*2.0 - 1.0;
    d = normalize(uFwd + uv.x*uRight + uv.y*uUp); o = uEye;
    if (uCut.x > 0.5) {                                     // section view: drop everything in front of the cut
      int ax = uCut.x < 1.5 ? 1 : 0;
      float sgn = ax == 1 ? 1.0 : -1.0;                    // y cut keeps y > value, x cut keeps x < value
      float t = (uCut.y - o[ax])/d[ax];
      vec3 paper = toRadiance(vec3(0.985, 0.978, 0.965));
      if (sgn*(o[ax] - uCut.y) < 0.0) {
        if (abs(d[ax]) < 1e-6 || t < 0.0) { col = paper; done = true; }
        else o += d*(t + 0.002);
      }
      if (!done && uCut.z > 0.5) {                          // ground hidden: the station stands free
        bool air = findRegion(o) >= 0;
        bool shell = abs(o.x) <= 13.15 && o.z >= 31.9 && o.z <= 58.53 && o.y >= -1.0 && o.y <= 151.0;
        if (!air && shell) { col = toRadiance(soil(o)); done = true; }       // the cut frame and slabs
        else if (!(air && (shell || o.z > 58.53))) {
          // enter the hall; walls and roof that face the camera are left out (the light still counts them)
          vec3 inv = 1.0/d, t0 = (vec3(-12.14, 0.01, 33.39) - o)*inv, t1 = (vec3(12.14, 149.99, 57.52) - o)*inv;
          vec3 lo = min(t0, t1), hi = max(t0, t1);
          float tn = max(max(max(lo.x, lo.y), lo.z), 0.0), tf = min(min(hi.x, hi.y), hi.z);
          if (tn >= tf) { col = paper; done = true; }
          else {
            o += d*(tn + 0.003);
            if (findRegion(o) < 0) { col = toRadiance(soil(o)); done = true; }
          }
        }
      } else if (!done && o.z >= uGround) {                 // above the street
        if (d.z >= 0.0) { col = paper; done = true; }
        else {
          vec3 g = o + d*((uGround - o.z)/d.z);
          if (findRegion(g - vec3(0.0,0.0,0.01)) >= 0) o = g - vec3(0.0,0.0,0.01);
          else { col = abs(g.x) < 45.0 && g.y > -20.0 && g.y < 170.0 ? toRadiance(vec3(0.91,0.9,0.87)) : paper; done = true; }
        }
      } else if (!done && findRegion(o) < 0) { col = o.z < 22.0 || abs(o.x) > 45.0 || o.y < -20.0 || o.y > 170.0 ? paper : toRadiance(soil(o)); done = true; }
    }
    }
    if (!done) {
      int n = sensor ? uSpp : 1;
      vec3 sum = vec3(0.0);
      for (int i = 0; i < n; i++) sum += radiance(o, d, sn, sensor, uFalse == 1, first, reading);
      col = sum/float(n);
      if (sensor) col *= PI;
      else if (uFalse == 1 && first > 0.5) col = toRadiance(falseColor(col.g*PI));
      else {
        col = min(col, vec3(60.0/uExposure));
        col += reading * uAux / uExposure;                  // reading light for the model, not daylight
      }
    }    outColor = prev + vec4(col, 1.0);
  }`;

  const SHOW = `#version 300 es
  precision highp float; precision highp sampler2D;
  uniform sampler2D uTex; uniform float uExposure; out vec4 outColor;
  uniform int uMap;                        // 0 picture, 1 grey picture, 2 luminance in false colour
  uniform float uScale, uMax; uniform vec3 uRamp[10];
  void main(){ vec4 s = texelFetch(uTex, ivec2(gl_FragCoord.xy), 0);
    vec3 c = s.rgb/max(s.a, 1.0);
    float y = dot(c, vec3(0.2126, 0.7152, 0.0722));
    if (uMap == 2) {                       // three decades below the top of the legend, logarithmic
      float t = (log(max(y*uScale, 1e-6)/uMax)/log(10.0) + 3.0)/3.0;
      outColor = vec4(uRamp[int(clamp(floor(t*10.0), 0.0, 9.0))], 1.0); return;
    }
    if (uMap == 1) c = vec3(y);
    outColor = vec4(pow(1.0 - exp(-c*uExposure), vec3(1.0/2.2)), 1.0); }`;

  function create() {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null;

    const program = fs => {
      const prog = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
        const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
        gl.attachShader(prog, sh);
      }
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      const cache = {};
      return { prog, u: n => (n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(prog, n))) };
    };
    const main = program(FS), show = program(SHOW);
    gl.bindVertexArray(gl.createVertexArray());

    const texture = (w, h, data) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, data || null);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
      return t;
    };
    // ping-pong accumulation buffer
    const buffer = (w, h) => {
      const pair = [0, 1].map(() => {
        const tex = texture(w, h), fb = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        return { tex, fb };
      });
      const b = { w, h, pair, at: 0, frames: 0,
        reset() { b.frames = 0; for (const s of pair) { gl.bindFramebuffer(gl.FRAMEBUFFER, s.fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } },
        free() { for (const s of pair) { gl.deleteTexture(s.tex); gl.deleteFramebuffer(s.fb); } } };
      b.reset();
      return b;
    };

    // scene -> uniform arrays
    function pack(sc) {
      if (sc.regions.length > MAXR || sc.obstacles.length > MAXO || sc.portals.length > MAXP) throw new Error('scene too large');
      const Ra = new Float32Array(MAXR * 4), Rb = new Float32Array(MAXR * 4), Rc = new Float32Array(MAXR * 4);
      sc.regions.forEach((r, i) => {
        const k = i * 4;
        if (r.type === 'box') { Ra.set([...r.min, 0], k); Rb.set([...r.max, 0], k); Rc[k + 3] = r.mirror || 0; }
        else if (r.type === 'cone') { Ra.set([r.x, r.y, r.z0, 1], k); Rb.set([r.r0, r.r1, r.z1, 0], k); Rc[k + 3] = r.mirror || 0; }
        else if (r.type === 'tube') { Ra.set([r.x, r.z, r.r, 2], k); Rb.set([r.y0, r.y1, 0, 0], k); }
        else { Ra.set([r.x0, r.y0, r.z0, 3], k); Rb.set([r.nx, r.ny, r.z1, 0], k); Rc.set([r.s, r.r, 0, 0], k); }
      });
      const Oa = new Float32Array(MAXO * 4), Ob = new Float32Array(MAXO * 4), Oc = new Float32Array(MAXO * 4);
      sc.obstacles.forEach((o, i) => {
        const k = i * 4;
        if (o.type === 'mesh') { Oa.set([o.x, o.y, o.z0, 1], k); Ob.set([o.r0, o.r1, o.z1, o.open], k); Oc.set([o.rho, o.rough, 0, 1], k); }
        else {
          const mat = o.mat === 'glass' ? 2 : o.mat === 'perforated' ? 3 : o.mat === 'mirror' ? 4 : 0;
          Oa.set([...o.min, 0], k); Ob.set([...o.max, mat === 2 || mat === 3 ? o.param : o.slope || 0], k); Oc.set([...(o.color || [0, 0, 0]), mat], k);
        }
      });
      const P = new Float32Array(MAXP * 4), PS = new Float32Array(MAXP);
      sc.portals.forEach((p, i) => { P.set([p.cx, p.cy, p.hx, p.hy], i * 4); PS[i] = p.shape === 'disk' ? 1 : 0; });
      const g = sc.grid, c = sc.canopy, lamps = sc.lamps || [];
      const Lm = new Float32Array(32);
      lamps.forEach((l, i) => Lm.set([l.x, l.y, l.z, l.r], i * 4));
      return { Ra, Rb, Rc, Oa, Ob, Oc, P, PS, nr: sc.regions.length, no: sc.obstacles.length, np: sc.portals.length,
        grid: g ? [g.x0, g.y0, g.s, 0] : [0, 0, 1, 0], gridN: g ? [g.nx, g.ny, g.r, 1] : [0, 0, 0, 0],
        canopy: [c.shape, c.T, c.h, c.frame], Lm, nl: lamps.length, lampL: sc.lampL || 0, ground: sc.ground, albedo: [sc.albedo.wall, sc.albedo.floor, sc.albedo.ceil] };
    }

    function step(buf, packed, o) {
      const u = main.u, src = buf.pair[buf.at], dst = buf.pair[1 - buf.at];
      gl.useProgram(main.prog);
      gl.uniform4fv(u('uRa'), packed.Ra); gl.uniform4fv(u('uRb'), packed.Rb); gl.uniform4fv(u('uRc'), packed.Rc);
      gl.uniform4fv(u('uOa'), packed.Oa); gl.uniform4fv(u('uOb'), packed.Ob); gl.uniform4fv(u('uOc'), packed.Oc);
      gl.uniform4fv(u('uPort'), packed.P); gl.uniform1fv(u('uPortShape'), packed.PS);
      gl.uniform1i(u('uNR'), packed.nr); gl.uniform1i(u('uNO'), packed.no); gl.uniform1i(u('uNP'), packed.np);
      gl.uniform4fv(u('uGrid'), packed.grid); gl.uniform4fv(u('uGridN'), packed.gridN);
      gl.uniform4fv(u('uCanopy'), packed.canopy); gl.uniform1f(u('uGround'), packed.ground); gl.uniform3fv(u('uAlbedo'), packed.albedo);
      gl.uniform4fv(u('uLamp'), packed.Lm); gl.uniform1i(u('uNL'), packed.nl); gl.uniform1f(u('uLampLe'), packed.lampL);
      gl.uniform1i(u('uSky'), o.sky); gl.uniform3fv(u('uSun'), o.sun || [0, 0, 1]);
      gl.uniform1i(u('uMode'), o.mode); gl.uniform1i(u('uFrame'), buf.frames + 1);
      gl.uniform1i(u('uBounces'), o.bounces); gl.uniform1i(u('uSpp'), o.spp || 1);
      gl.uniform1f(u('uExposure'), o.exposure || 1); gl.uniform1f(u('uAux'), o.aux || 0); gl.uniform1i(u('uFalse'), o.falseColor ? 1 : 0);
      if (o.camera) {
        gl.uniform3fv(u('uEye'), o.camera.eye); gl.uniform3fv(u('uFwd'), o.camera.fwd);
        gl.uniform3fv(u('uRight'), o.camera.right); gl.uniform3fv(u('uUp'), o.camera.up);
      }
      gl.uniform4f(u('uCut'), o.cut ? o.cut.axis : 0, o.cut ? o.cut.value : 0, o.cut && o.cut.hideGround ? 1 : 0, 0);
      gl.uniform2f(u('uRes'), buf.w, buf.h);
      const bind = (unit, name, tex) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u(name), unit); };
      bind(0, 'uPrev', src.tex);
      if (o.sensors) { bind(1, 'uSensP', o.sensors.p); bind(2, 'uSensN', o.sensors.n); }
      else { bind(1, 'uSensP', src.tex); bind(2, 'uSensN', src.tex); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
      gl.viewport(0, 0, buf.w, buf.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      buf.at = 1 - buf.at; buf.frames++;
    }

    function present(buf, exposure, map) {
      if (canvas.width !== buf.w || canvas.height !== buf.h) { canvas.width = buf.w; canvas.height = buf.h; }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(show.prog);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, buf.pair[buf.at].tex);
      gl.uniform1i(show.u('uTex'), 0); gl.uniform1f(show.u('uExposure'), exposure);
      gl.uniform1i(show.u('uMap'), map ? map.mode : 0);
      if (map && map.mode === 2) {
        gl.uniform1f(show.u('uScale'), map.scale); gl.uniform1f(show.u('uMax'), map.max);
        gl.uniform3fv(show.u('uRamp[0]'), DL.colors.ramp.flatMap(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)));
      }
      gl.viewport(0, 0, buf.w, buf.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return canvas;
    }

    // sensor set -> textures and a matching accumulation buffer
    function sensorSet(list) {
      const w = 32, h = Math.ceil(list.length / w);
      const P = new Float32Array(w * h * 4), N = new Float32Array(w * h * 4);
      list.forEach((s, i) => { P.set([...s.p, 0], i * 4); N.set([...s.n, 0], i * 4); });
      for (let i = list.length; i < w * h; i++) { P.set([0, 0, 0, 0], i * 4); N.set([0, 0, 1, 0], i * 4); }
      const set = { list, p: texture(w, h, P), n: texture(w, h, N), buf: buffer(w, h),
        read() {
          const out = new Float32Array(w * h * 4);
          gl.bindFramebuffer(gl.FRAMEBUFFER, set.buf.pair[set.buf.at].fb);
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, out);
          return list.map((s, i) => out[i * 4 + 1] / Math.max(1, out[i * 4 + 3]));
        },
        free() { gl.deleteTexture(set.p); gl.deleteTexture(set.n); set.buf.free(); } };
      return set;
    }

    return { canvas, gl, pack, buffer, step, present, sensorSet, lost: () => gl.isContextLost() };
  }

  DL.tracer = { create };
})(window);
