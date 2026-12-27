/* The Source on Monitor C: the stone cut out of the room picture, lit from inside
   by a WebGL shader. Brightness, pulse, gold filaments and dark threads all follow
   the reading (0..1). Falls back to the still image where WebGL is unavailable. */
const SourceCrystal = (() => {
  const STONE = 'assets/source-stone.webp?v=1';
  const GLOW = 'assets/source-glow.jpg?v=1';

  const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FRAG = `
precision highp float;
uniform sampler2D uStone, uGlow;
uniform vec2 uRes;
uniform float uT, uBT, uE, uPulse, uAspect, uFlash;
uniform vec3 uSpark;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= .5; } return v; }
float ridge(vec2 p){ return 1. - abs(fbm(p) * 2. - 1.); }

// twinkling points on a grid
float sparks(vec2 p, float scale, float t){
  vec2 g = p * scale, i = floor(g), f = fract(g) - .5;
  float h = hash(i);
  vec2 o = (vec2(hash(i + 3.1), hash(i + 7.7)) - .5) * .7;
  float d = length(f - o);
  float tw = .5 + .5 * sin(t * (1. + 3. * h) + h * 40.);
  return step(.72, h) * tw * smoothstep(.09, 0., d);
}

// soft round nodes of light, slowly swelling
float nodes(vec2 p, float scale, float t){
  vec2 g = p * scale, i = floor(g), f = fract(g) - .5;
  float h = hash(i + 1.7);
  vec2 o = (vec2(hash(i + 5.3), hash(i + 9.1)) - .5) * .6;
  float d = length(f - o);
  float tw = .35 + .65 * (.5 + .5 * sin(t * (.4 + 1.2 * h) + h * 30.));
  return step(.45, h) * tw * (exp(-d * d * 90.) + .25 * exp(-d * d * 14.));
}

// a spark climbing the stone from its base to its tip; k = how far (0..1), below 0 = none.
// The path wanders across the wide body and closes on the tip (measured on the picture).
vec2 sparkAt(float k, float W, float H, float baseY, float seed){
  float body = 1. - smoothstep(.62, .96, k);
  float x = .5 + (.27 * sin(k * 8. + seed) + .07 * sin(k * 21. + seed * 2.3)) * body + .07 * smoothstep(.8, 1., k);
  return vec2((x - .5) * W, baseY + (.07 + .895 * k) * H);
}
float sparkGlow(vec2 p, float k, float W, float H, float baseY, float seed){
  if (k < 0.) return 0.;
  // the head: a small hard point with a little halo; behind it a thin tail that dies away
  float d = length(p - sparkAt(k, W, H, baseY, seed));
  float g = exp(-d * d * 9000.) * 2.4 + exp(-d * d * 800.) * .5;
  for (int i = 1; i < 12; i++) {
    float kk = k - float(i) * .012;
    if (kk < 0.) break;
    d = length(p - sparkAt(kk, W, H, baseY, seed));
    g += exp(-d * d * 20000.) * .9 / (1. + float(i) * .45);
  }
  return g * smoothstep(0., .05, k) * (1. - smoothstep(.94, 1., k));
}

// colour of the light by health: ember red-brown, amber, blue, violet, white
vec3 healthColor(float e){
  vec3 c0 = vec3(.50, .13, .06), c1 = vec3(1., .70, .22), cm = vec3(.16, .46, .50), c2 = vec3(.36, .64, 1.), c3 = vec3(.66, .48, 1.), c4 = vec3(.96, .97, 1.);
  vec3 c = mix(c0, c1, smoothstep(.05, .30, e));
  c = mix(c, cm, smoothstep(.30, .41, e));
  c = mix(c, c2, smoothstep(.41, .55, e));
  c = mix(c, c3, smoothstep(.55, .78, e));
  return mix(c, c4, smoothstep(.76, .90, e));
}

void main(){
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y;      // y up, screen height = 1
  float H = .64, W = H * uAspect, baseY = -.36;
  vec2 uv = vec2(p.x / W + .5, (p.y - baseY) / H);      // stone: x 0..1, y 0 base .. 1 tip
  vec2 guv = vec2((uv.x - .5) / 3. + .5, (uv.y + .25) / 1.5);
  vec3 G = (guv.x > 0. && guv.x < 1. && guv.y > 0. && guv.y < 1.) ? texture2D(uGlow, guv).rgb : vec3(0.);

  float e = uE;                                           // 0 weak .. 1 radiant
  float pulse = uPulse;                                   // 0..1 breathing
  float lit = .16 + .84 * pow(clamp((e - .30) / .65, 0., .6154), 1.5);  // how strongly it glows: a long even climb to 70%
  lit += .435 * clamp((e - .70) / .20, 0., 1.) + .55 * clamp((e - .90) / .10, 0., 1.);   // full at 90%, more above
  float E = lit * (.62 + .38 * pulse) + .32 * uFlash;         // a spark reaching the tip lights the whole stone for a moment
  float t = uT;
  float bt = uBT;                                         // background clock: runs faster as the pulse quickens

  vec3 ice = vec3(.55, .78, 1.), white = vec3(.92, .97, 1.), violet = vec3(.62, .58, 1.), gold = vec3(1., .62, .24);
  float drift = .5 + .5 * sin(t * .23 + p.y * 2.5 + fbm(p * 2. + t * .05) * 3.);
  vec3 hue = healthColor(e);
  vec3 light = mix(hue, mix(hue, white, .55), drift * (.3 + .5 * e));
  ice = mix(hue, ice, .25);

  // --- the room: darkness, haze, light thrown by the stone
  vec3 col = vec3(.012, .014, .022);
  float haze = fbm(p * 3. + vec2(t * .03, -t * .02));
  col += light * (G.b * G.b * 1.1 + G.g * .55) * (.14 + 1.0 * E) * (.75 + .5 * haze);

  // --- gold filaments reaching out on both sides
  float gold_amt = 1.15 * pow(clamp((e - .30) / .70, 0., 1.), 1.545);   // nothing below 30%
  float ax = abs(p.x);
  float wing = exp(-(pow(ax - .30 - .10 * e, 2.) * 16. + pow(p.y - .02 - .55 * (ax - .18), 2.) * 9.));
  // fine threads streaming away from the stone: stretched along the way out, thin across it
  vec2 o = vec2(ax - .06, p.y + .05);
  float ang = atan(o.y, o.x), rad = length(o);
  vec2 q = vec2(ang * 2.6 + .25 * sin(rad * 7. - bt * .25), rad * 1.3 - bt * .02);
  q += .55 * vec2(fbm(q * 2. + 4. + bt * .03), fbm(q * 2. + 9.));
  float n1 = fbm(q * vec2(3.2, 1.2)), n2 = fbm(q * vec2(7., 2.2) + 5.), n3 = fbm(q * vec2(13., 3.5) + 11.);
  float fil = smoothstep(.022, 0., abs(n1 - .5)) + .8 * smoothstep(.016, 0., abs(n2 - .5)) + .6 * smoothstep(.012, 0., abs(n3 - .47));
  float knots = nodes(p, 9., bt) * 1.6 + nodes(p + 2.3, 17., bt * 1.4);
  float bloom = wing * wing * (.12 + .25 * fbm(p * 5. + bt * .06));
  col += gold * ((fil * 1.3 + knots) * wing + bloom) * gold_amt * (.65 + .6 * pulse);

  // --- sparks in the air
  float sp = sparks(p, 22., bt) + sparks(p + 3.7, 37., bt * 1.3) * .7;
  col += mix(gold, ice, step(.5, hash(floor(p * 22.)))) * sp * (.9 * gold_amt) * smoothstep(.75, .1, length(p * vec2(.8, 1.)));

  // --- floor: rings of light and the reflection
  float fy = baseY + .015 - p.y;
  if (fy > 0.) {
    vec2 ruv = vec2(uv.x + .02 * (noise(vec2(p.y * 40., t * .4)) - .5), fy / H * 1.6);
    vec4 r = (ruv.x > 0. && ruv.x < 1. && ruv.y < 1.) ? texture2D(uStone, ruv) : vec4(0.);
    col += r.rgb * r.a * light * (.05 + .5 * E) * exp(-fy * 9.);
  }
  vec2 fp = vec2(p.x, (p.y - baseY) * 3.4);
  float rr = length(fp) + .02 * fbm(fp * 4. + t * .1);
  float rings = smoothstep(.006, 0., abs(rr - .23 - .01 * pulse)) + .7 * smoothstep(.005, 0., abs(rr - .36 + .015 * pulse));
  col += ice * rings * (.03 + .9 * E) * smoothstep(.25, -.2, p.y - baseY);

  // --- the stone itself, lit from inside
  vec4 s = (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) ? texture2D(uStone, uv) : vec4(0.);
  if (s.a > .003) {
    float lum = dot(s.rgb, vec3(.3, .59, .11));
    float veins = smoothstep(.62, .95, lum);
    float flowA = fbm(vec2(uv.x * 3., uv.y * 5. - t * .16));
    float flowB = fbm(vec2(uv.x * 6. + 3., uv.y * 9. + t * .09));
    float flow = smoothstep(.25, .8, flowA * flowB * 2.6);
    float core = exp(-(pow(uv.x - .5, 2.) * 9. + pow(uv.y - .42, 2.) * 3.2));
    float band = pow(.5 + .5 * sin(uv.y * 9. - t * 1.3 + flowA * 6.), 6.);

    vec3 grey = vec3(lum);
    vec3 stone = grey * mix(vec3(.55, .58, .64), hue, .6) * (.24 + .6 * E);
    vec3 glow = light * (core * (.35 + 1.5 * flow) + veins * (.5 + 1.4 * flow + 1.2 * band)) * (.10 + pow(E, 1.15)) * 1.25;
    vec3 inner = stone + glow;
    // warm glints deep inside when it is well
    inner += gold * pow(flowB, 5.) * veins * min(lit, 1.) * min(lit, 1.) * 1.6;

    // dark threads that creep in as the reading falls
    float th = pow(ridge(vec2(uv.x * 4. + .3 * flowA, uv.y * 7. + t * .03)), 9.) + .6 * pow(ridge(vec2(uv.x * 9., uv.y * 13. - t * .02) + 7.), 12.);
    float murk = smoothstep(.35, .75, fbm(vec2(uv.x * 2.5, uv.y * 3.5 + t * .02) + 30.));
    float ill = pow(1. - e, 1.4);
    inner *= 1. - ill * clamp(th * 1.5 + murk * .4, 0., 1.) * .85;
    inner = mix(inner, inner * vec3(.7, .5, .45), ill * murk * .6);

    // bright rim where the faces meet the dark
    inner += light * smoothstep(.95, .35, G.r) * s.a * (.1 + .9 * E) * .7;
    col = mix(col, inner, s.a);
  }

  // --- a minute of calm arriving: sparks climbing the stone
  float sg = sparkGlow(p, uSpark.x, W, H, baseY, 1.3) + sparkGlow(p, uSpark.y, W, H, baseY, 4.1) + sparkGlow(p, uSpark.z, W, H, baseY, 7.6);
  col += mix(white, gold, .4) * sg * (.25 + .75 * s.a) * 1.8 * (.85 + .15 * sin(uT * 47.));

  // --- it is a relayed picture: faint scanlines, soft corners
  col = 1. - exp(-col * 1.35);
  col *= .94 + .06 * sin(gl_FragCoord.y * 3.14159);
  vec2 v = gl_FragCoord.xy / uRes - .5;
  col *= smoothstep(.78, .32, length(v * vec2(1., 1.15)));
  gl_FragColor = vec4(col, 1.);
}`;

  let canvas = null, gl = null, uni = null, raf = 0, visible = false;
  let failed = false, texReady = 0, aspect = 536 / 1436;
  let target = 0.5, cur = null, phase = 0, last = 0, breathing = false, breathStart = 0, lift = 0, bgTime = 0;
  let quality = 1, slow = 0, fast = 0;   // render scale, lowered on slow devices
  const SPARK_MS = 2400;                 // a spark takes this long from base to tip
  const sparkSlots = [0, 0, 0];          // start time of each spark in flight (0 = free)
  let flash = 0, slotEl = null;

  // reading (0..1) -> health: 0-20% ember red, 20-40% amber, 40-60% blue, 60-80% violet, 80%+ white
  const energy = c => Math.max(0.14, Math.min(1, c));   // never darker than the 14% look

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  function loadTex(unit, url, onSize) {
    const tex = gl.createTexture(), img = new Image();
    img.onload = () => {
      if (!gl) return;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (onSize) onSize(img.naturalWidth, img.naturalHeight);
      texReady++;
      if (canvas) canvas.classList.toggle('is-ready', texReady >= 2);
    };
    img.onerror = fail;
    img.src = url;
  }

  function fail() {
    failed = true;
    cancelAnimationFrame(raf); raf = 0;
    const slot = canvas && canvas.parentNode;
    gl = null;
    if (slot) showStill(slot);
  }

  function showStill(slot) {
    slot.classList.add('no-gl');
    slot.innerHTML = `<img src="${STONE}" alt="">`;
  }

  function init() {
    canvas = document.createElement('canvas');
    canvas.className = 'source-crystal-canvas';
    try {
      gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
      if (!gl) throw new Error('no webgl');
      const prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(prog, 'a');
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      uni = {};
      ['uStone', 'uGlow', 'uRes', 'uT', 'uBT', 'uE', 'uPulse', 'uAspect', 'uSpark', 'uFlash'].forEach(n => { uni[n] = gl.getUniformLocation(prog, n); });
      gl.uniform1i(uni.uStone, 0);
      gl.uniform1i(uni.uGlow, 1);
      loadTex(0, STONE, (w, h) => { aspect = w / h; });
      loadTex(1, GLOW);
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fail(); });
    } catch (err) {
      gl = null; failed = true;
      return;
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        visible = entries[0].isIntersecting;
        if (visible) start();
      }).observe(canvas);
    } else {
      visible = true;
    }
  }

  function start() {
    if (!raf && gl) { last = 0; raf = requestAnimationFrame(frame); }
  }

  function frame(now) {
    raf = 0;
    if (!gl || !canvas.isConnected || !visible) return;
    const raw = last ? (now - last) / 1000 : 0;
    const dt = Math.min(0.1, raw);
    last = now;

    // keep it smooth: drop the drawing resolution when frames run long
    if (raw > 0.034 && raw < 0.25) { slow++; fast = 0; } else if (raw > 0 && raw <= 0.034) { fast++; slow = Math.max(0, slow - 1); }
    if (slow > 12 && quality > 0.45) { quality *= 0.8; slow = 0; }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5) * quality;
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; }

    // the reading eases to its new value, so a minute of calm is seen to lift it
    cur += (target - cur) * Math.min(1, dt * 0.6);
    lift += ((breathing ? 0.07 : 0) - lift) * Math.min(1, dt * 0.25);
    const e = energy(cur + lift);

    bgTime += dt * 8 / (8 - 5.8 * e);                     // background speed follows the pulse rate
    let pulse;
    if (breathing) {
      // follow the guided breath: in for 4 s, out for 6 s
      const b = ((now - breathStart) / 1000) % 10;
      pulse = b < 4 ? 0.5 - 0.5 * Math.cos(Math.PI * b / 4) : 0.5 + 0.5 * Math.cos(Math.PI * (b - 4) / 6);
    } else {
      phase += dt * (2 * Math.PI) / (8 - 5.8 * e);       // slow when weak, steadier when well
      pulse = 0.5 + 0.5 * Math.sin(phase);
    }

    // sparks in flight; one that reaches the tip lights the stone for a moment
    const sp = [-1, -1, -1];
    for (let i = 0; i < 3; i++) {
      if (!sparkSlots[i]) continue;
      const k = (now - sparkSlots[i]) / SPARK_MS;
      if (k >= 1) { sparkSlots[i] = 0; flash = 1; } else if (k >= 0) sp[i] = k;
    }
    flash *= Math.exp(-dt / 0.7);

    if (texReady >= 2 && w && h) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uni.uRes, canvas.width, canvas.height);
      gl.uniform1f(uni.uT, now / 1000);
      gl.uniform1f(uni.uBT, bgTime);
      gl.uniform1f(uni.uE, e);
      gl.uniform1f(uni.uPulse, pulse);
      gl.uniform1f(uni.uAspect, aspect);
      gl.uniform3f(uni.uSpark, sp[0], sp[1], sp[2]);
      gl.uniform1f(uni.uFlash, flash);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    raf = requestAnimationFrame(frame);
  }

  /* Put the Source into `slot` showing reading c (0..1). Safe to call on every repaint.
     `instant` skips the slow easing (debug slider). */
  function mount(slot, c, instant) {
    if (!slot) return;
    slotEl = slot;
    target = c;
    if (cur === null || instant) cur = c;
    if (!canvas && !failed) init();
    if (failed || !gl) { showStill(slot); slot.style.setProperty('--c', c.toFixed(2)); return; }
    slot.appendChild(canvas);
    start();
  }

  function setBreathing(on) {
    breathing = !!on;
    if (on) breathStart = performance.now();
  }

  /* A minute of calm has been added: n sparks (1 to 3) climb the stone, 0.6 s apart.
     Does nothing while the Source is not on screen. */
  function spark(n) {
    n = Math.max(1, Math.min(3, n || 1));
    if (failed || !gl) {
      // no WebGL: a dot of light climbing the still image
      if (!slotEl || !slotEl.isConnected || !slotEl.clientWidth) return;
      for (let i = 0; i < n; i++) {
        const dot = document.createElement('div');
        dot.className = 'source-spark';
        dot.style.animationDelay = (i * 0.6) + 's';
        dot.addEventListener('animationend', () => dot.remove());
        slotEl.appendChild(dot);
      }
      return;
    }
    if (!canvas || !canvas.isConnected || !canvas.clientWidth) return;
    let t = performance.now();
    sparkSlots.forEach(s => { if (s) t = Math.max(t, s + 600); });
    for (let i = 0; i < 3 && n > 0; i++) {
      if (!sparkSlots[i]) { sparkSlots[i] = t; t += 600; n--; }
    }
    start();
  }

  return { mount, setBreathing, spark };
})();
