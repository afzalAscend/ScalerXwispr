/* ORYZO voice object — a realistic studio microphone, drawn with raw WebGL2 (no libraries).
 *
 *  - Geometry: one lathe-built mesh (cork coaster base, steel foot, stem, holder cup, satin body,
 *    cream band, LED ring, steel collar, ball grille with diamond wire mesh).
 *  - Shading: physically-flavoured (fresnel + roughness-aware studio environment reflections,
 *    brushed steel, cork speckle, anti-aliased procedural mesh). Lit by a warm key softbox,
 *    cool strip light and an ember rim — all procedural, no textures.
 *  - Floor: contact shadow, warm light pool, glossy mirrored reflection and sound ripples.
 *  - Listening (window.micActive / window.micLevel from voice.js): the LED ring and grille
 *    glow ember from inside, the mic turns to face you and floats, ripples travel across the floor.
 *  - The single canvas glides between .slot elements as you scroll.
 */
(function () {
  const cv = document.getElementById("gl");
  if (!cv) return;
  const gl = cv.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return;                                   // falls back to the SVG poster mic
  document.body.classList.add("webgl");

  const still = matchMedia("(prefers-reduced-motion:reduce)").matches;

  /* ------------------------------------------------------------ geometry */
  const bodyR = y => 0.33 + 0.12 * Math.pow((y - 1.55) / 1.55, 0.8);
  const seg = (m, pts) => ({ m, pts });
  const line = (y0, y1, n, f) => Array.from({ length: n + 1 }, (_, i) => { const y = y0 + (y1 - y0) * i / n; return [f(y), y]; });
  const GC = 3.95, GR = 0.7;                          // grille centre / radius
  const a0 = Math.asin((3.47 - GC) / GR);
  const grille = Array.from({ length: 49 }, (_, i) => { const a = a0 + (Math.PI / 2 - a0) * i / 48; return [GR * Math.cos(a), GC + GR * Math.sin(a)]; });

  const SEGS = [
    seg(0, [[1.5, 0], [1.5, .05], [1.49, .2], [1.43, .26], [1.3, .27], [1.15, .27]]),           // cork side + rim
    seg(0, [[1.15, .27], [.6, .27], [.2, .27]]),                                                // cork top (hidden)
    seg(1, [[1.15, .27], [1.15, .34], [1.08, .4], [.6, .415], [.3, .43], [.14, .47]]),         // steel foot
    seg(1, [[.1, .47], [.1, 1.02]]),                                                            // stem
    seg(1, [[.1, 1.02], [.13, 1.08], [.26, 1.14], [.37, 1.2], [.4, 1.28], [.4, 1.5], [.385, 1.54], [.33, 1.55]]), // holder cup
    seg(2, line(1.55, 2.14, 6, bodyR)),                                                         // body low
    seg(4, [[bodyR(2.14) + .004, 2.14], [bodyR(2.15) + .012, 2.16], [bodyR(2.3) + .012, 2.31], [bodyR(2.32) + .004, 2.33]]), // cream band
    seg(2, line(2.33, 3.1, 8, bodyR)),                                                          // body high
    seg(5, [[bodyR(3.1) + .004, 3.1], [bodyR(3.1) + .014, 3.115], [bodyR(3.1) + .014, 3.175], [bodyR(3.1) + .004, 3.19]]), // LED ring
    seg(1, [[.46, 3.19], [.52, 3.23], [.535, 3.3], [.535, 3.4], [.51, 3.47]]),                 // collar
    seg(3, grille)                                                                              // ball grille
  ];

  function lathe(segs, N) {
    const pos = [], nrm = [], uv = [], mat = [], idx = [];
    for (const { m, pts } of segs) {
      const base = pos.length / 3, n = pts.length, ls = [0];
      for (let j = 1; j < n; j++) ls.push(ls[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
      const nr = [], ny = [];
      for (let j = 0; j < n; j++) {
        const p = pts[Math.max(j - 1, 0)], q = pts[Math.min(j + 1, n - 1)];
        const tx = q[0] - p[0], ty = q[1] - p[1], l = Math.hypot(tx, ty) || 1;
        nr.push(ty / l); ny.push(-tx / l);
      }
      for (let i = 0; i <= N; i++) {
        const ph = i / N * Math.PI * 2, c = Math.cos(ph), s = Math.sin(ph);
        for (let j = 0; j < n; j++) {
          pos.push(pts[j][0] * c, pts[j][1], pts[j][0] * s);
          nrm.push(nr[j] * c, ny[j], nr[j] * s);
          uv.push(i / N, ls[j]); mat.push(m);
        }
      }
      for (let i = 0; i < N; i++) for (let j = 0; j < n - 1; j++) {
        const a = base + i * n + j, b = a + 1, c = a + n, d = c + 1;
        idx.push(a, b, c, c, b, d);
      }
    }
    return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), uv: new Float32Array(uv), mat: new Float32Array(mat), idx: new Uint32Array(idx) };
  }
  const G = lathe(SEGS, 128);

  /* ------------------------------------------------------------ shaders */
  const VS = `#version 300 es
  in vec3 aPos; in vec3 aNrm; in vec2 aUv; in float aMat;
  uniform mat4 uModel, uProj;
  out vec3 vN, vP, vL; out vec2 vUv; flat out float vMat;
  void main(){
    vec4 w = uModel*vec4(aPos,1.);
    vN = mat3(uModel)*aNrm; vP = w.xyz; vL = aPos; vUv = aUv; vMat = aMat;
    gl_Position = uProj*w;
  }`;

  const ENV = `
  const vec3 Lk = normalize(vec3(.55,.72,.55));      // key softbox, upper right
  const vec3 Lr = normalize(vec3(-.45,.5,-.75));     // ember rim, behind left
  vec3 env(vec3 R, float rough){
    float w = mix(.035,.55,rough);
    vec3 c = mix(vec3(.018,.011,.007), vec3(.085,.052,.032), smoothstep(-1.,1.,R.y));
    c += vec3(.55,.27,.12)*smoothstep(.05,-.7,R.y);                               // warm floor bounce
    c += vec3(2.7,2.2,1.7)*smoothstep(1.-w*1.1,1.-w*.18,dot(R,Lk));              // key softbox
    float st = dot(normalize(R.xz+1e-4), normalize(vec2(-.9,.45)));
    c += vec3(.8,.9,1.1)*1.15*smoothstep(.55-w*.5,.93,st)*smoothstep(-.35,.1,R.y)*(1.-smoothstep(.55,.95,R.y)); // left strip
    c += vec3(2.2,.95,.38)*1.3*smoothstep(1.-w*1.4,1.-w*.1,dot(R,Lr));            // ember rim
    return c;
  }`;

  const FS = `#version 300 es
  precision highp float;
  in vec3 vN, vP, vL; in vec2 vUv; flat in float vMat;
  uniform float uTime, uListen, uLevel, uAlpha, uFadeOn;
  out vec4 o;
  ${ENV}
  float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
  float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
  const vec3 EMBER = vec3(1.,.31,.02);
  void main(){
    vec3 N = normalize(vN), V = normalize(-vP);
    if(dot(N,V)<0.) N=-N;
    int m = int(vMat+.5);
    vec3 alb = vec3(.5); float metal=0., rough=.5, emis=0.; vec3 emc=vec3(0.);
    float ao = 1.;
    if(m==0){ // cork
      float n1=vn(vL*14.), n2=vn(vL*42.+7.), n3=vn(vL*90.);
      float speck = smoothstep(.55,.8,n2);
      alb = mix(vec3(.50,.33,.19), vec3(.30,.18,.09), n1*.8+speck*.6);
      alb *= .82+.35*n3; rough=.82;
    } else if(m==1){ metal=1.; alb=vec3(.74,.72,.70); rough=.3; }
    else if(m==2){ alb=vec3(.10,.058,.04); rough=.30; }
    else if(m==4){ alb=vec3(.93,.84,.70); rough=.42; }
    else if(m==5){ alb=vec3(.08,.05,.04); rough=.3; metal=.4; }
    else if(m==3){ metal=1.; alb=vec3(.92,.88,.82); rough=.34; }

    // brushed streaks along the lathe direction
    if(m==1||m==3){ float s=h31(vec3(floor(vUv.y*520.),floor(vUv.x*8.),1.)); rough*= .9+.35*s; }

    vec3 col;
    if(m==3){
      // diamond wire mesh, analytically anti-aliased
      vec2 q = vec2(vUv.x*72.+vUv.y*17.5, vUv.x*72.-vUv.y*17.5);
      vec2 fw = fwidth(q); float f = max(fw.x,fw.y);
      vec2 wd = min(fract(q),1.-fract(q));
      float dist = min(wd.x,wd.y);
      float wr = .13;
      float wire = 1.-smoothstep(wr-f*.6, wr+f*.6, dist);
      wire = mix(wire, .5, smoothstep(.25,.7,f));      // fade to average when too fine
      float cyl = clamp(dist/wr,0.,1.);                  // wire cross-section shading
      vec3 Nw = N;
      vec3 R = reflect(-V,Nw);
      float NV = max(dot(N,V),0.);
      vec3 F0 = alb*.95; vec3 F = F0+(1.-F0)*pow(1.-NV,5.);
      vec3 wireC = env(R,rough)*F*(.55+.45*cyl) + alb*.05*(.6+.4*max(dot(N,Lk),0.));
      float glow = uListen*(.25+uLevel*1.6)*(.8+.2*sin(uTime*9.));
      vec3 inside = vec3(.012,.008,.006) + EMBER*glow*(.55+.45*pow(NV,1.5));
      col = mix(inside, wireC, wire);
    } else {
      vec3 R = reflect(-V,N);
      float NV = max(dot(N,V),0.);
      vec3 F0 = mix(vec3(.04), alb, metal);
      vec3 F = F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-NV,5.);
      vec3 spec = env(R,rough)*F;
      float kd = max(dot(N,Lk),0.), rd = max(dot(N,Lr),0.);
      vec3 irr = vec3(.07,.045,.03)*(.6+.4*N.y) + vec3(1.35,1.0,.72)*kd + vec3(.75,.32,.12)*rd*.8 + vec3(.22,.12,.06)*max(-N.y,0.);
      vec3 diff = alb*(1.-metal)*irr;
      // contact occlusion near the floor
      if(m==0 || vL.y<.6) ao = mix(.55,1.,smoothstep(.0,.55,vL.y));
      col = (diff+spec)*ao;
      if(m==5){
        float pulse = .5+.5*sin(uTime*5.2);
        float e = .10 + uListen*(1.5+uLevel*3.2+pulse*.6);
        col += EMBER*e*1.6;
      }
    }
    // tonemap (ACES fit) + gamma + dither
    col = (col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);
    col = pow(clamp(col,0.,1.),vec3(1./2.2));
    col += (h31(vec3(gl_FragCoord.xy,uTime))-.5)/255.;
    float a = uAlpha*mix(1., clamp(1.-vL.y/2.3,0.,1.), uFadeOn);
    o = vec4(col*a, a);
  }`;

  const FVS = `#version 300 es
  in vec3 aPos; uniform mat4 uModel, uProj; out vec3 vL;
  void main(){ vL=aPos; gl_Position=uProj*uModel*vec4(aPos,1.); }`;
  const FFS = `#version 300 es
  precision highp float;
  in vec3 vL; uniform float uTime, uListen, uLevel; out vec4 o;
  void main(){
    vec2 p = vL.xz; float r = length(p);
    // contact shadow pushed away from the key light + soft ambient occlusion ring
    vec2 sp = p - vec2(-.55,-.55)*.55;
    float sh = .78*exp(-pow(length(sp)/1.55,2.6)) + .35*exp(-pow(r/2.6,2.));
    // warm light pool
    float pool = exp(-pow(length(p-vec2(.5,.5))/3.4,2.));
    vec3 add = vec3(.30,.15,.06)*pool*.42;
    // sound ripples
    float rip = 0.;
    for(int i=0;i<3;i++){
      float ph = fract(uTime*.42 + float(i)/3.);
      float rad = 1.7 + ph*3.6;
      rip += exp(-pow((r-rad)/(.07+.05*ph),2.))*(1.-ph)*(1.-ph);
    }
    add += vec3(1.,.31,.02)*rip*uListen*(.35+uLevel*1.4);
    float edge = 1.-smoothstep(4.2,5.6,r);
    float a = clamp(sh,0.,.85)*edge;
    o = vec4(add*edge, a);                    // premultiplied: additive light + shadow alpha
  }`;

  function prog(vs, fs) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(sh)); return null; }
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p)); return null; }
    return p;
  }
  const P1 = prog(VS, FS), P2 = prog(FVS, FFS);
  if (!P1 || !P2) { document.body.classList.remove("webgl"); return; }
  const U = (p, ...n) => Object.fromEntries(n.map(k => [k, gl.getUniformLocation(p, k)]));
  const u1 = U(P1, "uModel", "uProj", "uTime", "uListen", "uLevel", "uAlpha", "uFadeOn");
  const u2 = U(P2, "uModel", "uProj", "uTime", "uListen", "uLevel");

  function buf(target, data) { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); return b; }
  const vaoMic = gl.createVertexArray(); gl.bindVertexArray(vaoMic);
  [["aPos", G.pos, 3], ["aNrm", G.nrm, 3], ["aUv", G.uv, 2], ["aMat", G.mat, 1]].forEach(([n, d, s]) => {
    buf(gl.ARRAY_BUFFER, d); const l = gl.getAttribLocation(P1, n);
    gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 0, 0);
  });
  buf(gl.ELEMENT_ARRAY_BUFFER, G.idx);
  const vaoFloor = gl.createVertexArray(); gl.bindVertexArray(vaoFloor);
  const FQ = 6; buf(gl.ARRAY_BUFFER, new Float32Array([-FQ, 0, -FQ, FQ, 0, -FQ, -FQ, 0, FQ, FQ, 0, FQ]));
  { const l = gl.getAttribLocation(P2, "aPos"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0); }

  /* ------------------------------------------------------------ math (column-major) */
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  const T = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const S = (x, y, z) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
  const RX = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
  const RY = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
  const FOV = 22 * Math.PI / 180;
  function persp(asp, n, f, H) { const t = 1 / Math.tan(FOV / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); }
  const FLIP = S(1, -1, 1), CY = 2.33;                 // centre of the mic's height

  /* ------------------------------------------------------------ layout / follow slots */
  const POSE = [[0.30, -0.5], [0.24, 0.38], [0.36, -0.72]];  // [tilt x, turn y] per section
  const slots = [...document.querySelectorAll(".slot")];
  let W = 0, H = 0, DPR = 1, D = 1000, proj;
  function size() {
    W = innerWidth; H = innerHeight; DPR = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    D = (H / 2) / Math.tan(FOV / 2);
    proj = persp(W / H, D * .2, D * 4, H);
  }
  addEventListener("resize", size); size();

  const st = { x: W / 2, y: H / 2, s: 60, rx: POSE[0][0], ry: POSE[0][1], listen: 0, level: 0, bob: 0 };
  let mx = 0, my = 0, first = true;
  addEventListener("pointermove", e => { mx = e.clientX / W - .5; my = e.clientY / H - .5; }, { passive: true });
  const root = document.documentElement;
  const t0 = performance.now();

  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  function frame(now) {
    const t = (now - t0) / 1000;
    // pick the slot nearest the viewport centre
    let best = 0, bd = 1e9; const rects = slots.map(s => s.getBoundingClientRect());
    rects.forEach((q, i) => { const d = Math.abs(q.top + q.height / 2 - H / 2); if (d < bd) { bd = d; best = i; } });
    const q = rects[best], k = first || still ? 1 : .11, pose = POSE[Math.min(best, 2)];
    const tx = q.left + q.width / 2, ty = q.top + q.height * .43, ts = Math.max(24, Math.min(q.height * .8 / 5.1, q.width * .9 / 3.1)) * (parseFloat(slots[best].dataset.scale) || 1);
    st.x += (tx - st.x) * k; st.y += (ty - st.y) * k; st.s += (ts - st.s) * k;
    st.rx += (pose[0] - st.rx) * k; st.ry += (pose[1] - st.ry) * k;
    const on = !!window.micActive, lv = window.micLevel || 0;
    st.listen += ((on ? 1 : 0) - st.listen) * (first || still ? 1 : .08);
    st.level += (lv - st.level) * .35;
    first = false;

    const sway = still ? 0 : Math.sin(t * .38) * .38 * (1 - st.listen * .8);
    const ry = st.ry * (1 - st.listen * .65) + sway + mx * .35;
    const rx = st.rx + my * .1 - st.listen * .06;
    const bob = still ? 0 : (Math.sin(t * 1.5) * .05 + st.listen * (Math.sin(t * 6.3) * .03 + st.level * .12)) * st.s;
    const sc = st.s * (1 + st.level * .035);

    // model: pixel space, object centred on its height midpoint
    const M = mul(mul(mul(mul(T(st.x - W / 2, -(st.y - H / 2) + bob, -D), RX(rx)), RY(ry)), S(sc, sc, sc)), T(0, -CY, 0));
    const MR = mul(M, FLIP);

    gl.viewport(0, 0, cv.width, cv.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // 1) floor: shadow, pool, ripples
    gl.useProgram(P2); gl.bindVertexArray(vaoFloor);
    gl.uniformMatrix4fv(u2.uModel, false, M); gl.uniformMatrix4fv(u2.uProj, false, proj);
    gl.uniform1f(u2.uTime, t); gl.uniform1f(u2.uListen, st.listen); gl.uniform1f(u2.uLevel, st.level);
    gl.depthMask(false); gl.disable(gl.CULL_FACE);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.depthMask(true);

    // 2) mirrored reflection (fades with height)
    gl.useProgram(P1); gl.bindVertexArray(vaoMic);
    gl.uniformMatrix4fv(u1.uProj, false, proj);
    gl.uniform1f(u1.uTime, t); gl.uniform1f(u1.uListen, st.listen); gl.uniform1f(u1.uLevel, st.level);
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    gl.frontFace(gl.CW);
    gl.uniformMatrix4fv(u1.uModel, false, MR); gl.uniform1f(u1.uAlpha, .26); gl.uniform1f(u1.uFadeOn, 1);
    gl.depthMask(false);
    gl.drawElements(gl.TRIANGLES, G.idx.length, gl.UNSIGNED_INT, 0);
    gl.depthMask(true);

    // 3) the microphone
    gl.frontFace(gl.CCW);
    gl.uniformMatrix4fv(u1.uModel, false, M); gl.uniform1f(u1.uAlpha, 1); gl.uniform1f(u1.uFadeOn, 0);
    gl.drawElements(gl.TRIANGLES, G.idx.length, gl.UNSIGNED_INT, 0);

    // let CSS light follow the mic head
    root.style.setProperty("--mx", st.x.toFixed(1) + "px");
    root.style.setProperty("--my", (st.y - st.s * 1.1).toFixed(1) + "px");
    root.style.setProperty("--lvl", (st.listen * (.35 + st.level)).toFixed(3));
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__micScene = { state: st };
})();
