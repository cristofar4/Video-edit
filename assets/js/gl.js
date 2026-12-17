/* KINORA hero film engine.
   Plays the scene videos on a WebGL canvas with a film burn transition between scenes,
   a magnifying lens that follows the pointer, chromatic fringing, vignette and grain.
   Returns null when WebGL is not available, so the page falls back to plain video. */
(function () {
  "use strict";

  var VERT = "attribute vec2 p;varying vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}";

  var FRAG = [
    "precision highp float;",
    "varying vec2 vUv;",
    "uniform sampler2D uA, uB;",
    "uniform vec2 uRes, uSizeA, uSizeB, uMouse;",
    "uniform float uMix, uTime, uZoom, uAberr, uLens, uLensR, uSeed, uFade, uBurn, uVig;",
    "float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);",
    "  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}",
    "float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p*=2.03;a*=.5;}return v;}",
    "vec2 cover(vec2 uv, vec2 size){",
    "  float rs=uRes.x/uRes.y, ri=size.x/max(size.y,1.);",
    "  vec2 s= rs>ri ? vec2(1., ri/rs) : vec2(rs/ri, 1.);",
    "  return (uv-.5)*s+.5;}",
    "vec3 grab(sampler2D t, vec2 uv, vec2 size, vec2 d){",
    "  vec3 c;",
    "  c.r=texture2D(t, cover(uv+d,size)).r;",
    "  c.g=texture2D(t, cover(uv,size)).g;",
    "  c.b=texture2D(t, cover(uv-d,size)).b;",
    "  return c;}",
    "void main(){",
    "  vec2 px=vUv*uRes;",
    "  float d=distance(px,uMouse);",
    "  float r=uLensR;",
    "  float inside=1.-smoothstep(r*.94,r,d);",
    "  float bulge=(1.-pow(clamp(d/r,0.,1.),2.))*inside*uLens;",
    "  vec2 lp=uMouse+(px-uMouse)*(1.-.24*bulge);",
    "  vec2 uv=lp/uRes;",
    "  uv=(uv-.5)/uZoom+.5;",
    "  float rim=smoothstep(r*.55,r*.97,d)*inside*uLens;",
    "  vec2 dir=(uv-.5)*uAberr+normalize(px-uMouse+.0001)/uRes*rim*7.;",
    "  vec3 a=grab(uA,uv,uSizeA,dir);",
    "  vec3 b=grab(uB,uv,uSizeB,dir);",
    "  float n=fbm(vUv*vec2(uRes.x/uRes.y,1.)*2.4+uSeed);",
    "  float w=.075;",
    "  float t=uMix*(1.+2.*w)-w;",
    "  float k=smoothstep(t-w,t+w,n);",
    "  vec3 col=mix(b,a,k);",
    "  float edge=1.-abs(k*2.-1.);",
    "  float on=uBurn*step(.0005,uMix)*step(uMix,.9995);",
    "  vec3 hot=mix(vec3(1.,.36,.08),vec3(1.,.86,.62),edge*edge);",
    "  col+=hot*pow(edge,1.6)*1.9*on;",
    "  col*=1.-.35*smoothstep(.0,.06,t-n)*smoothstep(.16,.06,t-n)*on;",
    "  vec2 q=(vUv-.5)*vec2(uRes.x/uRes.y,1.);",
    "  float vig=smoothstep(1.25,.3,length(q)*1.05);",
    "  col*=mix(1.-uVig,1.,vig);",
    "  col+=vec3(1.)*smoothstep(r*.975,r*.99,d)*(1.-smoothstep(r*.99,r,d))*uLens*.18;",
    "  float g=hash(px*.5+fract(uTime*3.17)*91.7)-.5;",
    "  col+=g*.055;",
    "  gl_FragColor=vec4(col*uFade,1.);",
    "}"
  ].join("\n");

  function KinoraGL(canvas) {
    var gl = null;
    try {
      gl = canvas.getContext("webgl", { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: "high-performance" }) ||
           canvas.getContext("experimental-webgl");
    } catch (e) { gl = null; }
    if (!gl) return null;

    function shader(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { return null; }
      return s;
    }
    var vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return null;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    var U = {};
    ["uA", "uB", "uRes", "uSizeA", "uSizeB", "uMouse", "uMix", "uTime", "uZoom", "uAberr", "uLens", "uLensR", "uSeed", "uFade", "uBurn", "uVig"].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

    function makeTex(unit) {
      var t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([5, 5, 6]));
      return { tex: t, unit: unit, src: null, el: null, stamp: -2, w: 16, h: 9 };
    }
    var slotA = makeTex(0), slotB = makeTex(1);
    gl.uniform1i(U.uA, 0);
    gl.uniform1i(U.uB, 1);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

    var api = {
      ok: true,
      state: { mix: 0, zoom: 1, aberr: .0016, lens: 0, lensTarget: 0, mouse: [-9999, -9999], mouseTarget: [-9999, -9999], fade: 1, seed: 0, burn: 1, vig: .55 },
      a: null, b: null,
      onLost: null
    };
    var st = api.state;
    var dpr = 1, W = 1, H = 1, running = false, raf = 0, t0 = performance.now();

    function upload(slot, src) {
      if (!src) return;
      var v = src.video, el = null, stamp = -1;
      if (v && v.readyState >= 2 && v.videoWidth) { el = v; stamp = v.currentTime; }
      else if (src.img && src.img.complete && src.img.naturalWidth) { el = src.img; stamp = -1; }
      if (!el) return;
      if (slot.src === src && slot.el === el && slot.stamp === stamp) return;
      gl.activeTexture(gl.TEXTURE0 + slot.unit);
      gl.bindTexture(gl.TEXTURE_2D, slot.tex);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, el);
      } catch (e) { return; }
      slot.src = src; slot.el = el; slot.stamp = stamp;
      slot.w = el.videoWidth || el.naturalWidth || 16;
      slot.h = el.videoHeight || el.naturalHeight || 9;
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      var w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (w !== W || h !== H) { W = canvas.width = w; H = canvas.height = h; gl.viewport(0, 0, W, H); }
    }

    function draw(now) {
      resize();
      st.lens += (st.lensTarget - st.lens) * .09;
      st.mouse[0] += (st.mouseTarget[0] - st.mouse[0]) * .16;
      st.mouse[1] += (st.mouseTarget[1] - st.mouse[1]) * .16;
      upload(slotA, api.a);
      if (st.mix > 0.0005 && api.b) upload(slotB, api.b);
      gl.uniform2f(U.uRes, W, H);
      gl.uniform2f(U.uSizeA, slotA.w, slotA.h);
      gl.uniform2f(U.uSizeB, slotB.w, slotB.h);
      gl.uniform2f(U.uMouse, st.mouse[0] * dpr, (H / dpr - st.mouse[1]) * dpr);
      gl.uniform1f(U.uMix, st.mix);
      gl.uniform1f(U.uTime, (now - t0) / 1000);
      gl.uniform1f(U.uZoom, st.zoom);
      gl.uniform1f(U.uAberr, st.aberr);
      gl.uniform1f(U.uLens, st.lens);
      gl.uniform1f(U.uLensR, 160 * dpr);
      gl.uniform1f(U.uSeed, st.seed);
      gl.uniform1f(U.uFade, st.fade);
      gl.uniform1f(U.uBurn, st.burn);
      gl.uniform1f(U.uVig, st.vig);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    function loop(now) {
      if (!running) return;
      draw(now);
      raf = requestAnimationFrame(loop);
    }

    api.start = function () { if (running) return; running = true; raf = requestAnimationFrame(loop); };
    api.stop = function () { running = false; cancelAnimationFrame(raf); };
    api.render = function () { draw(performance.now()); };
    api.swap = function () { api.a = api.b; api.b = null; st.mix = 0; slotA.src = null; slotA.stamp = -2; };

    canvas.addEventListener("webglcontextlost", function (e) {
      e.preventDefault();
      api.ok = false;
      api.stop();
      if (typeof api.onLost === "function") api.onLost();
    });
    return api;
  }

  window.KinoraGL = KinoraGL;
})();
