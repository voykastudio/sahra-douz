/* The first picture of the site: a dune at night with the name written in its sand, and the caravan on its crest.
   Hand-written WebGL (1) for sky and sand, a small 2D canvas for the walkers. No library. */
(() => {
  const hero = document.querySelector('.hero'), gl_c = document.getElementById('sand'), walk = document.getElementById('walk');
  if (!hero || !gl_c) return;
  const motion = window.motion;
  const gl = gl_c.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;
  const rtl = document.documentElement.dir === 'rtl';

  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 size; uniform float t, day, wind, side;
uniform sampler2D noise, name, trail;
uniform vec4 box;                       // where the name lies on the ground: x0, z0, 1/width, 1/depth
const float CREST = .42, TOP = -.13;
float n1(vec2 q){ return texture2D(noise, q).r; }
float crest(float x){ return CREST + .020*sin(x*2.1+.6) + .008*sin(x*5.3+1.); }
float ripples(vec2 g){
  float w = n1(g*.11), w2 = n1(g*.37+.3);
  float s = sin(g.y*74. + g.x*9. + w*26. + w2*7.);
  s = .5+.5*s; s = s*s*(3.-2.*s);
  return s*(.35+.65*n1(g*.19+.6));
}
vec2 marks(vec2 g){
  vec2 u = (g - box.xy)*box.zw;
  vec2 a = vec2(0.);
  if (u.x>0. && u.x<1. && u.y>0. && u.y<1.) a = texture2D(name, vec2(u.x, 1.-u.y)).rg*(1.-wind);
  vec2 v = vec2(g.x*.25+.5, (g.y-.8)*.8);
  vec2 b = texture2D(trail, vec2(v.x, 1.-v.y)).rg;
  return max(a, b);
}
float high(vec2 g){
  vec2 m = marks(g);
  float flat_ = 1.-.92*max(m.r, m.g*.75);
  return ripples(g)*.0062*flat_ + n1(g*.55)*.030 + m.g*.021*(1.-m.r) - m.r*.034;
}
float cell(vec2 q){ return fract(sin(dot(q, vec2(12.9898,78.233)))*43758.5453); }
float stars(vec2 q, float k, float cut){
  vec2 c = floor(q*k), f = fract(q*k)-.5; float h = cell(c);
  if (h < cut) return 0.;
  vec2 o = (vec2(cell(c+3.1), cell(c+7.7))-.5)*.6;
  float tw = .7+.3*sin(t*(1.+h*2.)+h*90.);
  return smoothstep(.13, .0, length(f-o))*tw*(h-cut)/(1.-cut);
}
void main(){
  vec2 q = vec2((gl_FragCoord.x-.5*size.x)/size.y, 1.-gl_FragCoord.y/size.y);
  float dawn = smoothstep(.0,.75,day), sun = smoothstep(.35,1.,day);
  float c = crest(q.x);
  vec3 col;
  if (q.y < c) {
    float up = clamp((c-q.y)/CREST, 0., 1.);
    vec3 low = mix(vec3(.300,.420,.540), vec3(.985,.735,.480), dawn), mid = mix(vec3(.135,.235,.375), vec3(.720,.660,.640), dawn), high_ = mix(vec3(.042,.082,.165), vec3(.300,.470,.660), dawn);
    col = mix(low, mid, smoothstep(0.,.42,up)); col = mix(col, high_, smoothstep(.3,1.,up));
    float band = n1(q*.55+vec2(.1,.3))*smoothstep(.55,.0,abs(q.y-.10-q.x*.42*side));
    vec3 s = vec3(.95,.92,.82)*(stars(q,24.,.80)*1.1 + stars(q+4.,52.,.84)*.7) + vec3(.30,.36,.46)*band*band*.42;
    col += s*(1.-dawn)*smoothstep(.0,.25,up);
    vec2 sp = q - vec2(-.10*side, CREST-.01); float sd = length(sp*vec2(1.,1.35));
    col += vec3(1.,.62,.28)*exp(-sd*5.)*dawn*.55 + vec3(1.,.93,.75)*smoothstep(.040,.034,sd+(1.-sun)*.05)*sun;
    // two lines of dunes far away
    for (int i=0;i<2;i++){
      float k = float(i);
      float y = CREST - .052+.022*k + (.030-.008*k)*sin(q.x*(2.6+k*1.7)+1.3+k*2.) + .010*sin(q.x*(7.+k*3.)+k);
      float lit = smoothstep(-.6,.9, cos(q.x*(2.6+k*1.7)+1.3+k*2.)*side);
      vec3 far = mix(mix(vec3(.150,.215,.310), vec3(.225,.290,.370), lit), mix(vec3(.660,.470,.400), vec3(.950,.700,.480), lit), dawn);
      col = mix(col, mix(far, low, .42-.22*k), smoothstep(-.0012,.0012,q.y-y));
    }
  } else {
    float v = q.y - TOP;
    vec2 g = vec2(q.x/v, 1./v);
    float e = .0042;
    float h0 = high(g), hx = high(g+vec2(e,0.)), hz = high(g+vec2(0.,e));
    vec3 n = normalize(vec3(-(hx-h0)/e, 1., -(hz-h0)/e));
    vec3 L = normalize(mix(vec3(-.62*side,.40,.58), vec3(-.28*side,.30,.90), dawn));
    vec3 nn = normalize(n*vec3(1.,.55,1.));
    float d = clamp(dot(nn,L)*1.15+.06,0.,1.);
    float broad = n1(g*.16+.2);
    vec3 shade = mix(vec3(.080,.112,.185), vec3(.470,.262,.170), dawn), lit = mix(vec3(.585,.520,.470), vec3(1.,.765,.475), dawn);
    col = mix(shade, lit, d*(.58+.5*broad));
    vec3 V = normalize(vec3(-q.x*.6,.62,-.78)), H = normalize(L+V);
    float sheen = pow(max(dot(n,H),0.),26.);
    col += mix(vec3(.10,.13,.18), vec3(.34,.20,.08), dawn)*sheen;
    // single grains that catch the light
    vec2 gq = g*vec2(230.,230.); float gr = cell(floor(gq));
    float spark = step(.9935,gr)*smoothstep(.55,.1,length(fract(gq)-.5))*(.35+.65*sin(t*1.3+gr*4000.)*sin(t*.7+gr*900.));
    col += mix(vec3(.62,.72,.9), vec3(1.,.9,.65), dawn)*max(spark,0.)*d*.9;
    col *= .94+.12*cell(floor(g*900.));
    vec2 m = marks(g);
    col *= 1.-mix(.55,.34,dawn)*m.r*m.r;
    col += mix(vec3(.34,.31,.27), vec3(.16,.10,.03), dawn)*m.g*(1.-m.r)*(1.-m.r)*smoothstep(.05,.5,d);
    float edge = smoothstep(.030,.0,q.y-c);
    col += mix(vec3(.13,.15,.17), vec3(.35,.22,.10), dawn)*edge;
    col *= 1.-.30*smoothstep(.80,1.05,q.y)*(1.-dawn);
  }
  col += (cell(gl_FragCoord.xy)-.5)/255.;
  gl_FragColor = vec4(col,1.);
}`;
  const make = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const U = {};
  const setup = () => {
  const prog = gl.createProgram();
  try {
    gl.attachShader(prog, make(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(prog, 0, 'p'); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
  } catch (e) { return false; }              // the painted picture behind the canvas stays
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  for (const n of ['size', 't', 'day', 'wind', 'side', 'noise', 'name', 'trail', 'box']) U[n] = gl.getUniformLocation(prog, n);
  gl.uniform1f(U.side, rtl ? -1 : 1);
  gl.uniform1i(U.noise, 0); gl.uniform1i(U.name, 1); gl.uniform1i(U.trail, 2);
  tex(0, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, grain);
  tex(1); send(1, nameC); tex(2); send(2, trailC);
  return true;
  };

  const tex = (unit, repeat) => {
    const x = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x);
    const w = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  };
  const send = (unit, c) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  };

  // soft noise that repeats, five sizes laid over each other
  const N = 256, grain = new Uint8Array(N * N * 4);
  {
    const a = new Float32Array(N * N);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let o = 0, amp = 1; o < 5; o++, amp *= .5) {
      const m = 4 << o, g = Array.from({ length: m * m }, rnd), s = N / m;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const fx = x / s, fy = y / s, ix = fx | 0, iy = fy | 0;
        let u = fx - ix, v = fy - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
        const x1 = (ix + 1) % m, y1 = (iy + 1) % m;
        a[y * N + x] += amp * ((g[iy * m + ix] * (1 - u) + g[iy * m + x1] * u) * (1 - v) + (g[y1 * m + ix] * (1 - u) + g[y1 * m + x1] * u) * v);
      }
    }
    for (let i = 0; i < N * N; i++) { grain[i * 4] = a[i] / 1.9375 * 255; grain[i * 4 + 3] = 255; }
  }

  // ------------------------------------------------------------ writing in the sand
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); return [c, x]; };
  const [nameC, nameX] = sheet(1024, 1024), [trailC, trailX] = sheet(512, 512);
  if (!setup()) return;
  // red: how deep the finger went; green: the sand it pushed aside
  const press = (x, px, py, r, sy) => {
    x.globalCompositeOperation = 'lighten';
    x.save(); x.translate(px, py); x.scale(1, sy);
    for (const [R, c] of [[r * 2.1, i => `rgb(0,${i},0)`], [r, i => `rgb(${i},0,0)`]]) {
      const g = x.createRadialGradient(0, 0, 0, 0, 0, R);
      for (let k = 0; k <= 6; k++) { const q = k / 6; g.addColorStop(q, c(Math.round(255 * (1 - q * q) * (1 - q * q)))); }
      x.fillStyle = g; x.fillRect(-R, -R, 2 * R, 2 * R);
    }
    x.restore();
  };

  let W, H, scale = 1, box, dabs = [], done = 0;
  const strokes = [...hero.querySelectorAll('.name path')];
  function lay() {
    W = hero.clientWidth; H = gl_c.clientHeight || innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.6) * scale;
    gl_c.width = Math.round(W * dpr); gl_c.height = Math.round(H * dpr);
    walk.width = Math.round(W * Math.min(devicePixelRatio || 1, 2)); walk.height = Math.round(H * .56 * Math.min(devicePixelRatio || 1, 2));
    gl.viewport(0, 0, gl_c.width, gl_c.height);
    gl.uniform2f(U.size, gl_c.width, gl_c.height);
    // the letters stand where the drawn name stands in the page
    const svg = [...hero.querySelectorAll('.name')].find(s => s.getBoundingClientRect().width > 0);
    const b = svg.getBoundingClientRect(), top = gl_c.getBoundingClientRect().top;
    const y0 = b.top - top - b.height * .16, y1 = b.bottom - top + b.height * .16, x0 = b.left - b.width * .06, x1 = b.right + b.width * .06;
    const v = y => y / H + .13, far = 1 / v(y0), near = 1 / v(y1), mid = v((y0 + y1) / 2);
    const gx0 = (x0 - W / 2) / H / mid, gx1 = (x1 - W / 2) / H / mid;
    box = [gx0, near, 1 / (gx1 - gx0), 1 / (far - near)];
    gl.uniform4f(U.box, ...box);
    // every point of the drawn name, carried onto the ground
    const vb = svg.viewBox.baseVal, sb = svg.getBoundingClientRect(), k = sb.width / vb.width;
    dabs = [];
    for (const p of strokes) {
      if (!svg.contains(p)) continue;
      const L = p.getTotalLength(), m = p.getCTM && p.parentNode.transform.baseVal.length ? p.parentNode.transform.baseVal[0].matrix : { e: 0, f: 0 };
      for (let s = 0; s <= L; s += 1.3) {
        const q = p.getPointAtLength(s), sx = sb.left + (q.x + m.e) * k, sy = sb.top - top + (q.y + m.f) * k;
        const z = 1 / v(sy), gx = (sx - W / 2) / H / mid;
        dabs.push([(gx - gx0) * box[2] * 1024, (1 - (z - near) * box[3]) * 1024]);
      }
    }
    dabs.r = 6.6 * k / H / mid * box[2] * 1024; dabs.sy = (box[3] * 1024) / (box[2] * 1024) / mid;
    nameX.globalCompositeOperation = 'source-over'; nameX.fillStyle = '#000'; nameX.fillRect(0, 0, 1024, 1024);
    const upto = done; done = 0; write(!motion.on ? dabs.length : upto);
  }
  function write(to) {
    to = Math.min(dabs.length, to);
    if (to <= done) return;
    for (; done < to; done++) press(nameX, dabs[done][0], dabs[done][1], dabs.r, dabs.sy);
    send(1, nameC);
  }

  // the visitor's own finger
  let last = null, fresh = 0;
  const stage = hero.querySelector('.hero-pin');
  const mark = (e, down) => {
    const r = gl_c.getBoundingClientRect(), y = (e.clientY - r.top) / H, x = (e.clientX - W / 2) / H, v = y + .13;
    if (y < .45) { last = null; return; }
    const p = [(x / v * .25 + .5) * 512, (1 - (1 / v - .8) * .8) * 512];
    const from = down || !last ? p : last, n = Math.max(1, Math.hypot(p[0] - from[0], p[1] - from[1]) / 1.6 | 0);
    for (let i = 1; i <= n; i++) press(trailX, from[0] + (p[0] - from[0]) * i / n, from[1] + (p[1] - from[1]) * i / n, 4.6, 2.2);
    last = p; fresh = 1; send(2, trailC); if (!motion.on) draw(3000);
    stage.classList.add('wrote');
  };
  stage.addEventListener('pointerdown', e => { if (!e.target.closest('a,button')) mark(e, true); });
  stage.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) mark(e, false); }, { passive: true });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) stage.addEventListener(n, () => { last = null; });

  // ------------------------------------------------------------ the caravan, after the first drawing of the notebook
  const X = walk.getContext('2d');
  const curve = pts => {                      // a soft closed line through these points
    const p = new Path2D(), n = pts.length; p.moveTo(...pts[0]);
    for (let i = 0; i < n; i++) {
      const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], d = pts[(i + 2) % n];
      p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
    }
    return p;
  };
  const BODY = curve([[30, -60], [41, -68], [52, -76], [60, -88], [66, -103], [75, -106], [87, -105], [91, -110], [86, -117], [76, -121], [69, -126], [66, -119], [58, -108], [50, -95], [40, -86], [29, -85], [19, -94], [8, -106], [-4, -109], [-15, -103], [-25, -91], [-37, -84], [-48, -77], [-52, -66], [-47, -56], [-34, -52], [-14, -51], [8, -52]]);
  const LOAD = curve([[22, -92], [4, -109], [-18, -102], [-24, -72], [-10, -60], [14, -60], [25, -74]]);
  const LEGS = [[[30, -62, 33, -35, 29, -8], [30, -62, 24, -36, 12, -11], 0], [[24, -62, 15, -37, 4, -13], [25, -62, 38, -38, 41, -10], 1],
    [[-40, -62, -47, -34, -39, -8], [-40, -62, -38, -36, -50, -11], 0], [[-34, -62, -25, -38, -36, -14], [-35, -62, -33, -34, -20, -9], 1]];
  const ROBE = curve([[-8, -56], [0, -59], [8, -56], [12, -38], [14, -8], [12, -2], [-11, -2], [-14, -8], [-11, -36]]);
  function camel(x, y, k, ph, load) {
    X.save(); X.translate(x, y); X.scale(k, k);
    X.lineCap = X.lineJoin = 'round';
    const a = .5 - .5 * Math.cos(ph), back = Math.sin(ph) > 0;
    for (const i of [1, 3, 0, 2]) {
      const [A, B, kind] = LEGS[i], swing = kind ? back : !back, up = swing ? Math.abs(Math.sin(ph)) : 0;
      const L = A.map((q, j) => q + (B[j] - q) * a); L[3] -= up * 3; L[5] -= up * 9; if (swing) L[2] += up * 5;
      X.strokeStyle = i % 2 ? '#0d0907' : '#17100b';
      X.lineWidth = 10.5; X.beginPath(); X.moveTo(L[0], L[1]); X.quadraticCurveTo((L[0] + L[2]) / 2, (L[1] + L[3]) / 2, L[2], L[3]); X.stroke();
      X.lineWidth = 6; X.beginPath(); X.moveTo(L[2], L[3]); X.lineTo(L[4], L[5]); X.lineTo(L[4] + 5, L[5] + 6); X.stroke();
    }
    X.translate(0, Math.sin(ph * 2) * 1.1);
    X.fillStyle = '#17100b'; X.fill(BODY);
    X.strokeStyle = '#17100b'; X.lineWidth = 3.4; X.beginPath(); X.moveTo(-51, -72); X.quadraticCurveTo(-60, -58, -56 + Math.sin(ph) * 3, -42); X.stroke();
    X.fillStyle = load; X.fill(LOAD);
    X.strokeStyle = 'rgba(241,228,196,.55)'; X.lineWidth = 2;
    for (let i = 0; i < 3; i++) { X.beginPath(); X.moveTo(21 - i * 2, -84 + i * 9); X.quadraticCurveTo(0, -77 + i * 9, -21 + i * 1.5, -84 + i * 9); X.stroke(); }
    X.restore();
  }
  function guide(x, y, k, ph) {
    X.save(); X.translate(x, y); X.scale(k, k); X.lineCap = 'round';
    X.strokeStyle = '#17100b'; X.lineWidth = 2.6; X.beginPath(); X.moveTo(17 + Math.sin(ph) * 4, -86); X.lineTo(17 - Math.sin(ph) * 5, 0); X.stroke();
    X.lineWidth = 5; for (const s of [1, -1]) { X.beginPath(); X.moveTo(0, -12); X.lineTo(s * Math.sin(ph) * 9, 0); X.stroke(); }
    X.fillStyle = '#17100b'; X.fill(ROBE);
    X.lineWidth = 4; X.beginPath(); X.moveTo(5, -51); X.lineTo(12, -40); X.lineTo(17, -39); X.stroke();
    X.beginPath(); X.arc(1, -65, 6.4, 0, 7); X.fill();
    X.fillStyle = '#e8d9b6'; X.beginPath(); X.ellipse(.4, -70.4, 8.6, 5.2, 0, 0, 7); X.fill();
    X.restore();
  }
  const crest = x => .42 + .020 * Math.sin(x * 2.1 + .6) + .008 * Math.sin(x * 5.3 + 1);
  function star(x, y, r, a) {
    const g = X.createRadialGradient(x, y, 0, x, y, r * 4);
    for (let i = 0; i < 6; i++) g.addColorStop(i / 6, `rgba(255,240,200,${.42 * a * (1 - i / 6) ** 3})`); g.addColorStop(1, 'rgba(255,240,200,0)');
    X.fillStyle = g; X.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
    X.fillStyle = `rgba(255,246,222,${a})`; X.beginPath();
    for (let i = 0; i < 16; i++) { const q = Math.PI * 2 * i / 16 - Math.PI / 2, R = i % 4 === 0 ? r : i % 2 === 0 ? r * .48 : r * .17; X.lineTo(x + Math.cos(q) * R, y + Math.sin(q) * R); }
    X.fill();
  }
  function caravan(t, p) {
    const d = walk.width / W, dir = rtl ? -1 : 1;
    X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, walk.width, walk.height);
    X.setTransform(d * dir, 0, 0, d, dir < 0 ? walk.width : 0, 0);
    const yOf = x => crest((x - W / 2) / H * dir) * H + 2;
    const k = Math.min(W / 780, H / 1050), step = 112 * k, long = step * 5 + 100 * k;
    const go = ((!motion.on ? Math.min(W * .86, W * .5 + long * .55) : Math.min(W * .86, W * .5 + long * .5) + t * 7 + p * W * .55) + 60) % (W + long + 120) - 60;
    const ph = go / k / 21;
    star(W * .80, H * (W < 700 ? .285 : .16), 15 + Math.sin(t * 1.7) * .8 + (W > 900 ? 6 : 0), 1 - Math.max(0, p - .6) * 2.2);
    const cloth = ['#a23f25', '#8a6a3c', '#3d6596', '#a23f25', '#8a6a3c'];
    X.strokeStyle = '#17100b'; X.lineWidth = 1.3 * k;
    for (let i = 0; i < 5; i++) {
      const x = go - step * (i + .9), a = i ? [x + step - 45 * k, yOf(x + step) - 56 * k] : [go + 10 * k, yOf(go) - 40 * k * .9], b = [x + 78 * k, yOf(x) - 107 * k];
      X.beginPath(); X.moveTo(...a); X.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 14 * k, ...b); X.stroke();
    }
    for (let i = 4; i >= 0; i--) { const x = go - step * (i + .9); camel(x, yOf(x), k, ph + i * 1.9, cloth[i]); }
    guide(go, yOf(go), k * .92, ph * 1.5);
  }

  // ------------------------------------------------------------ time
  let on = true, lost = false, start = 0, prev = 0, slow = 0, frames = 0, held = false;
  const progress = () => { const r = hero.getBoundingClientRect(), far = r.height - H; return far > 10 ? Math.min(1, Math.max(0, -r.top / far)) : 0; };
  function draw(now) {
    const t = now / 1000, p = !motion.on ? 0 : progress();
    gl.uniform1f(U.t, !motion.on ? 3 : t); gl.uniform1f(U.day, p); gl.uniform1f(U.wind, Math.min(1, Math.max(0, p - .35) * 2.4));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    caravan(t, p);
    stage.style.setProperty('--p', p.toFixed(3));
  }
  function tick(now) {
    held = false;
    if (!on || lost || !motion.on || document.hidden) return;
    held = true; requestAnimationFrame(tick);
    const gap = now - prev;
    if (gap < 1000 / 40 && !fresh) return;       // forty pictures a second are enough for a quiet night
    prev = now;
    if (!start) start = now;
    const s = (now - start) / 1000 - .5;
    if (s > 0 && done < dabs.length) { const q = Math.min(1, s / 3.4); write(Math.ceil(dabs.length * (q < .5 ? 2 * q * q : 1 - 2 * (1 - q) * (1 - q)))); }
    if (fresh) {                                  // the wind fills his tracks again
      if (++fresh > 90 && fresh % 6 === 0) { trailX.globalCompositeOperation = 'source-over'; trailX.fillStyle = 'rgba(0,0,0,.05)'; trailX.fillRect(0, 0, 512, 512); send(2, trailC); }
      if (fresh > 900) { trailX.fillStyle = '#000'; trailX.globalCompositeOperation = 'source-over'; trailX.fillRect(0, 0, 512, 512); send(2, trailC); fresh = 0; }
    }
    draw(now);
    if (gap < 400 && ++frames > 25) {             // a phone that cannot keep up gets fewer points to paint
      slow = slow * .9 + gap * .1;
      if (slow > 40 && scale > .45) { scale *= .75; frames = 0; slow = 25; lay(); }
    }
  }
  const wake = () => { if (lost) return; if (!motion.on) draw(3000); else if (!held && on) { held = true; requestAnimationFrame(tick); } };
  new IntersectionObserver(e => { on = e[0].isIntersecting; if (on) wake(); }).observe(hero);
  document.addEventListener('visibilitychange', wake);
  addEventListener('motion', () => {              // switched on: the finger writes the name once more; switched off: one still picture, the name whole
    done = 0; start = 0; frames = 0; if (!lost) { lay(); wake(); }
  });
  let was = 0;
  addEventListener('resize', () => { if (innerWidth === was && Math.abs(innerHeight - H) < 130) return; was = innerWidth; lay(); wake(); });
  gl_c.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; document.documentElement.classList.remove('gl'); });
  gl_c.addEventListener('webglcontextrestored', () => { if (!setup()) return; lost = false; document.documentElement.classList.add('gl'); lay(); wake(); });
  was = innerWidth;
  document.documentElement.classList.add('gl');
  lay(); wake();
})();
