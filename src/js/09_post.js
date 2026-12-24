/* ============================================================
 * Post: a WebGL layer over the 2D game canvas - lens grade, bloom, and an
 * optional game-specific distortion (water, heat). Turns itself off on slow phones.
 * Post.init({glsl: 'vec2 warp(vec2 uv){..} vec3 light(vec2 uv, vec3 c){..}', bloom, sat, vig, uniforms(gl, set)})
 * ============================================================ */
const Post = {
  on: false, slow: 0, n: 0,
  init(src, o = {}) {
    try {
      if (localStorage.getItem('post_off') === '1') return false;
      const c = document.createElement('canvas'), gl = c.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
      if (!gl) return false;
      const dbg = gl.getExtension('WEBGL_debug_renderer_info'), who = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '';
      if (/swiftshader|llvmpipe|software/i.test(who) && !o.force) return false;
      this.src = src; this.c = c; this.gl = gl; this.o = o;
      c.id = 'post'; c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;display:block'; src.parentNode.insertBefore(c, src.nextSibling);
      const V = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}', H = 'precision highp float;varying vec2 v;uniform sampler2D T,B;uniform vec2 R;uniform float t,sat,vig,blm,gr;uniform vec4 P[8];\n';
      const mk = f => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, H + f]].forEach(([k, s]) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); const u = {}; return { p, u: n => u[n] || (u[n] = gl.getUniformLocation(p, n)) }; };
      this.main = mk((o.glsl || 'vec2 warp(vec2 u){return u;}vec3 light(vec2 u,vec3 c){return c;}') + 'void main(){vec2 u=warp(v);vec3 c=texture2D(T,u).rgb;c+=texture2D(B,u).rgb*blm;c=light(v,c);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c=mix(c,c*c*(3.-2.*c),.22);vec2 q=v-.5;c*=1.-vig*dot(q,q)*1.6;c+=(fract(sin(dot(gl_FragCoord.xy+fract(t)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*gr;gl_FragColor=vec4(c,1.);}');
      this.down = mk('void main(){vec2 e=R;vec3 c=(texture2D(T,v+e*vec2(-1,-1)).rgb+texture2D(T,v+e*vec2(1,-1)).rgb+texture2D(T,v+e*vec2(-1,1)).rgb+texture2D(T,v+e).rgb)*.25;float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(sat,1.,m),1.);}');
      this.blur = mk('void main(){vec3 c=texture2D(T,v).rgb*.2;for(int i=1;i<5;i++){float w=i==1?.16:i==2?.12:i==3?.08:.04;c+=(texture2D(T,v+R*float(i)*1.5).rgb+texture2D(T,v-R*float(i)*1.5).rgb)*w;}gl_FragColor=vec4(c,1.);}');
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, x]) => gl.texParameteri(gl.TEXTURE_2D, k, x)); return t; };
      this.t0 = tex(); this.b = [0, 1].map(() => { const t = tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 128, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f }; });
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); this.P = new Float32Array(32);
      c.addEventListener('webglcontextlost', () => this.off()); this.on = true; return true;
    } catch (e) { console.warn('post off', e); this.off(); return false; }
  },
  off() { this.on = false; if (this.c) this.c.style.display = 'none'; },
  /** After the 2D frame is drawn. time in s, dt = real frame time (for the slow-phone check). */
  frame(time, dt) {
    if (!this.on) return; const gl = this.gl, s = this.src, o = this.o; if (!s.width || !s.height) return;
    if (this.n++ > 90 && dt > 0 && dt < .25) { this.slow = this.slow * .985 + (dt > 1 / 34 ? .015 : 0); if (this.slow > .62) { try { localStorage.setItem('post_off', '1'); } catch (e) { } this.off(); return; } }
    if (this.c.width !== s.width || this.c.height !== s.height) { this.c.width = s.width; this.c.height = s.height; }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.t0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s);
    const pass = (pr, fb, w, h, t, rx, ry) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.useProgram(pr.p); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(pr.u('T'), 0); gl.uniform2f(pr.u('R'), rx, ry); };
    pass(this.down, this.b[0].f, 128, 256, this.t0, 1 / 256, 1 / 512); gl.uniform1f(this.down.u('sat'), o.thr == null ? .62 : o.thr); gl.drawArrays(gl.TRIANGLES, 0, 3);
    pass(this.blur, this.b[1].f, 128, 256, this.b[0].t, 1 / 128, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    pass(this.blur, this.b[0].f, 128, 256, this.b[1].t, 0, 1 / 256); gl.drawArrays(gl.TRIANGLES, 0, 3);
    pass(this.main, null, s.width, s.height, this.t0, s.width, s.height); const u = this.main.u;
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.b[0].t); gl.uniform1i(u('B'), 1); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1f(u('t'), time); gl.uniform1f(u('sat'), o.sat || 1.08); gl.uniform1f(u('vig'), o.vig == null ? .35 : o.vig); gl.uniform1f(u('blm'), o.bloom == null ? .45 : o.bloom); gl.uniform1f(u('gr'), o.grain == null ? .012 : o.grain);
    if (o.params) o.params(this.P); gl.uniform4fv(u('P'), this.P); gl.drawArrays(gl.TRIANGLES, 0, 3);
  },
};
