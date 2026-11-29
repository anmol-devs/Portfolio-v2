const CANVAS_OVERHANG = 14;
const DROPLET_POSITIONS = [0.3, 0.5, 0.72] as const;
const UNIFORM_NAMES = ["uRes", "uDpr", "uTime", "uPill", "uBlob", "uSy", "uRip", "uMouse", "uDark", "uAmb"] as const;

type UniformName = (typeof UNIFORM_NAMES)[number];

type GLScene = {
  gl: WebGLRenderingContext;
  uniforms: Record<UniformName, WebGLUniformLocation | null>;
};

type Spring = { x: number; v: number };
type Satellite = { x: number; y: number; vx: number; vy: number; r: number; k: number };
type Ripple = { x: number; y: number; age: number; amp: number };

type LiquidState = {
  a: Spring;
  b: Spring;
  sy: { s: number; v: number };
  lead: 0 | 1;
  lagFrom: number;
  sats: Satellite[];
  rips: Ripple[];
  t: { x: number; cy: number; q: number; r: number };
  q: number;
  mouse: { x: number; y: number; s: number; on: boolean };
  moving: boolean;
  split: boolean;
  ready: boolean;
  w: number;
  h: number;
  visible: boolean;
  raf: number;
  last: number;
  time: number;
  dpr: number;
  glc: GLScene | null;
};

const VERTEX_SHADER = `attribute vec2 a;
void main(){gl_Position=vec4(a,0.,1.);}
`;

const FRAGMENT_SHADER = `precision highp float;
uniform vec2 uRes;uniform float uDpr;uniform float uTime;uniform vec4 uPill;
uniform vec4 uBlob[6];uniform float uSy[6];uniform vec4 uRip[6];uniform vec3 uMouse;uniform float uDark;uniform float uAmb;
float sdRB(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float sdCap(vec2 p,vec4 B,float sy){p-=B.xy;p.y/=sy;p.x=max(abs(p.x)-B.z,0.);return(length(p)-B.w)*min(1.,sy);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float dropD(vec2 p){float d=1e4;for(int i=0;i<6;i++){if(uBlob[i].w>.5){d=smin(d,sdCap(p,uBlob[i],uSy[i]),13.);}}return d;}
float pillD(vec2 p){vec2 h=uPill.zw*.5;return sdRB(p-uPill.xy-h,h,h.y);}
float lens(float d,float w){float t=clamp(-d/w,0.,1.);return sqrt(1.-(1.-t)*(1.-t));}
float waves(vec2 p){float w=0.;
 for(int i=0;i<6;i++){vec4 R=uRip[i];if(R.w>0.){float x=length(p-R.xy)-R.z*240.;w+=R.w*exp(-R.z*1.7)*sin(x*.3)*exp(-x*x/700.);}}
 vec2 m=p-uMouse.xy;w+=uMouse.z*3.6*exp(-dot(m,m)/1000.);
 w+=uAmb*(sin(p.x*.05+uTime*1.2)*.45+sin(p.x*.13-uTime*.85+p.y*.2)*.25);return w;}
float H(vec2 p){float dp=pillD(p);return lens(dp,uPill.w*.36)*2.4+lens(dropD(p),11.)*7.5+waves(p)*smoothstep(0.,7.,-dp);}
float caus(vec2 p,float t){vec2 q=p;float c=0.;for(int i=0;i<3;i++){q+=vec2(sin(q.y*1.1+t),cos(q.x*1.3-t*.7))*.6;c+=1./(1.+16.*abs(sin(q.x)*sin(q.y)));}return c/3.;}
void main(){
 vec2 p=vec2(gl_FragCoord.x,uRes.y*uDpr-gl_FragCoord.y)/uDpr;
 float dp=pillD(p);float dd=dropD(p);
 float h0=H(p);vec3 n=normalize(vec3(h0-H(p+vec2(1.,0.)),h0-H(p+vec2(0.,1.)),1.));
 vec3 V=vec3(0.,0.,1.);
 float spec=pow(max(dot(reflect(-normalize(vec3(-.45,-.8,.85)),n),V),0.),70.);
 float spec2=pow(max(dot(reflect(-normalize(vec3(.6,.75,.7)),n),V),0.),22.)*.3;
 float fres=clamp((1.-n.z)*4.,0.,1.);
 vec3 irid=.5+.5*cos(6.2831*(vec3(0.,.33,.67)+fres*.85+p.x*.0028+uTime*.035));
 float pm=smoothstep(1.,-1.,dp);float dm=smoothstep(1.,-1.,dd)*smoothstep(1.,-2.,dp);
 float sh=smoothstep(9.,-9.,dropD(p-vec2(0.,5.)))*(1.-dm)*pm*(.11+.07*uDark);
 vec3 c=vec3(0.,.14,.36)*sh;float a=sh;
 float pa=clamp(pm*(fres*.5+spec*.9+spec2),0.,1.);
 c=mix(vec3(1.),irid,.5*fres)*pa+c*(1.-pa);a=pa+a*(1.-pa);
 float th=lens(dd,11.);
 float cs=caus((p+n.xy*th*18.)*.085,uTime*.9);
 vec3 tint=mix(vec3(.80,.95,1.),vec3(.55,.82,1.),uDark);
 float rim=dm*(1.-smoothstep(0.,8.,-dd));
 float cres=dm*smoothstep(.12,.55,dot(n.xy,normalize(vec2(.55,.85))))*smoothstep(0.,3.,-dd);
 float body=.5+.5*clamp(-n.y*3.,-1.,1.);
 float da=dm*(.22+.12*body)*(1.-.45*uDark);vec3 dc=mix(tint,vec3(1.),body*.22);
 float la=rim*.22;vec3 lc=mix(vec3(0.,.42,.78),vec3(.1,.55,.95),uDark);dc=lc*la+dc*da*(1.-la);da=la+da*(1.-la);
 la=clamp(cres*.7+smoothstep(.6,1.,cs)*.28*th*dm,0.,1.);dc=vec3(1.)*la+dc*(1.-la);da=la+da*(1.-la);
 la=clamp(dm*(spec*1.2+spec2*.5),0.,1.);dc=vec3(1.)*la+dc*(1.-la);da=la+da*(1.-la);
 la=dm*smoothstep(-2.,0.,dd)*.4;dc=mix(vec3(1.),irid,.35)*la+dc*(1.-la);da=la+da*(1.-la);
 c=dc+c*(1.-da);a=da+a*(1.-da);
 gl_FragColor=vec4(c,a);
}
`;

function makeState(): LiquidState {
  return {
    a: { x: 0, v: 0 },
    b: { x: 0, v: 0 },
    sy: { s: 1, v: 0 },
    lead: 0,
    lagFrom: 0,
    sats: [],
    rips: [],
    t: { x: 0, cy: 0, q: 0, r: 21 },
    q: 0,
    mouse: { x: 0, y: 0, s: 0, on: false },
    moving: false,
    split: false,
    ready: false,
    w: 0,
    h: 0,
    visible: true,
    raf: 0,
    last: 0,
    time: 0,
    dpr: 1,
    glc: null,
  };
}

function createGL(canvas: HTMLCanvasElement): GLScene | null {
  let gl: WebGLRenderingContext | null = null;

  try {
    gl = canvas.getContext("webgl", {
      premultipliedAlpha: true,
      alpha: true,
      antialias: false,
    }) as WebGLRenderingContext | null;
  } catch {
    return null;
  }

  if (!gl) return null;

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  };

  const vertex = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vertex || !fragment) return null;

  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

  const attribute = gl.getAttribLocation(program, "a");
  if (attribute < 0) return null;
  gl.enableVertexAttribArray(attribute);
  gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);

  const uniforms = {} as Record<UniformName, WebGLUniformLocation | null>;
  for (const name of UNIFORM_NAMES) uniforms[name] = gl.getUniformLocation(program, name);

  return { gl, uniforms };
}

export class LiquidGlassEngine {
  private readonly state = makeState();
  private readonly springs: [Spring, Spring] = [this.state.a, this.state.b];
  private readonly blobData = new Float32Array(24);
  private readonly squashData = new Float32Array(6);
  private readonly rippleData = new Float32Array(24);
  private readonly visibilityHandler: () => void;
  private readonly contextLostHandler: (event: Event) => void;
  private intersectionObserver: IntersectionObserver | null = null;

  constructor(
    private readonly nav: HTMLElement,
    private readonly canvas: HTMLCanvasElement,
    private readonly fallback: HTMLElement,
  ) {
    this.state.glc = createGL(canvas);
    this.nav.dataset.gl = this.state.glc ? "on" : "off";

    this.visibilityHandler = () => {
      this.state.visible = document.visibilityState === "visible";
      if (this.state.visible) this.start();
    };

    this.contextLostHandler = (event) => {
      event.preventDefault();
      this.state.glc = null;
      this.nav.dataset.gl = "off";
    };

    this.canvas.addEventListener("webglcontextlost", this.contextLostHandler);
    document.addEventListener("visibilitychange", this.visibilityHandler);

    if (typeof IntersectionObserver !== "undefined") {
      this.intersectionObserver = new IntersectionObserver(([entry]) => {
        this.state.visible = Boolean(entry?.isIntersecting);
        if (this.state.visible) this.start();
      });
      this.intersectionObserver.observe(nav);
    }

    this.start();
  }

  measureActive(nav: HTMLElement, item: HTMLElement | null) {
    if (!item?.offsetWidth || !nav.offsetWidth || !nav.offsetHeight) return;

    const state = this.state;
    state.w = nav.offsetWidth;
    state.h = nav.offsetHeight;
    state.t.r = item.offsetHeight / 2;
    state.t.q = Math.max(0, item.offsetWidth / 2 - state.t.r);
    state.t.cy = CANVAS_OVERHANG + item.offsetTop + item.offsetHeight / 2;

    const center = CANVAS_OVERHANG + item.offsetLeft + item.offsetWidth / 2;
    if (state.ready) {
      if (Math.abs(center - state.t.x) > 0.5) {
        state.lead = Math.abs(center - state.a.x) <= Math.abs(center - state.b.x) ? 0 : 1;
        state.lagFrom = performance.now() + 70;
        state.moving = true;
        state.split = false;
      }
    } else {
      state.a.x = center;
      state.b.x = center;
      state.q = state.t.q;
      state.ready = true;
    }

    state.t.x = center;
    this.resizeCanvas();
    this.start();
  }

  pointerMove(clientX: number, clientY: number, rect: DOMRect) {
    const state = this.state;
    state.mouse.x = clientX - rect.left + CANVAS_OVERHANG;
    state.mouse.y = clientY - rect.top + CANVAS_OVERHANG;
    state.mouse.on = true;
    this.start();
  }

  pointerLeave() {
    this.state.mouse.on = false;
    this.start();
  }

  rippleAt(clientX: number, clientY: number, rect: DOMRect, amplitude: number) {
    this.addRipple(clientX - rect.left + CANVAS_OVERHANG, clientY - rect.top + CANVAS_OVERHANG, amplitude);
  }

  rippleAtElement(element: HTMLElement, amplitude: number) {
    const rect = this.nav.getBoundingClientRect();
    const icon = element.getBoundingClientRect();
    this.addRipple(icon.left + icon.width / 2 - rect.left + CANVAS_OVERHANG, icon.top + icon.height / 2 - rect.top + CANVAS_OVERHANG, amplitude);
  }

  destroy() {
    if (this.state.raf) cancelAnimationFrame(this.state.raf);
    this.state.raf = 0;
    this.intersectionObserver?.disconnect();
    this.canvas.removeEventListener("webglcontextlost", this.contextLostHandler);
    document.removeEventListener("visibilitychange", this.visibilityHandler);
  }

  private addRipple(x: number, y: number, amplitude: number) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    this.state.rips.push({ x, y, age: 0, amp: amplitude });
    this.start();
  }

  private resizeCanvas() {
    const state = this.state;
    if (!state.w || !state.h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.dpr = dpr;
    const width = state.w + CANVAS_OVERHANG * 2;
    const height = state.h + CANVAS_OVERHANG * 2;

    if (this.canvas.width !== Math.round(width * dpr) || this.canvas.height !== Math.round(height * dpr)) {
      this.canvas.width = Math.round(width * dpr);
      this.canvas.height = Math.round(height * dpr);
      this.canvas.style.width = `${width}px`;
      this.canvas.style.height = `${height}px`;
    }
  }

  private start() {
    if (typeof requestAnimationFrame === "undefined" || this.state.raf) return;
    this.state.last = performance.now();

    const tick = (now: number) => {
      const state = this.state;
      const dt = Math.min((now - state.last) / 1000, 1 / 30);
      state.last = now;
      this.simulate(dt, now);
      this.render();

      const active = state.moving || state.rips.length > 0 || state.sats.length > 0 || state.mouse.s > 0.01;
      if (state.visible && active) {
        state.raf = requestAnimationFrame(tick);
      } else {
        state.raf = 0;
      }
    };

    this.state.raf = requestAnimationFrame(tick);
  }

  private simulate(dt: number, now: number) {
    const state = this.state;
    const target = state.t;
    state.time += dt;
    state.q += (target.q - state.q) * Math.min(1, dt * 12);

    const springs = this.springs;
    let resting = true;

    for (let index = 0; index < springs.length; index += 1) {
      const spring = springs[index];
      const isLead = index === state.lead;
      const stiffness = isLead ? 210 : 72;
      const damping = isLead ? 25 : 13;
      const delay = !isLead && now < state.lagFrom ? 0.08 : 1;

      spring.v += (stiffness * (target.x - spring.x) - damping * spring.v) * dt * delay;
      spring.x += spring.v * dt;

      const minX = CANVAS_OVERHANG + 6 + state.q + target.r - 3;
      const maxX = CANVAS_OVERHANG + state.w - 6 - state.q - target.r + 3;
      if (spring.x < minX || spring.x > maxX) {
        state.sy.v -= Math.min(Math.abs(spring.v), 900) * 0.0016;
        spring.x = Math.max(minX, Math.min(maxX, spring.x));
        spring.v *= -0.25;
      }

      if (Math.abs(target.x - spring.x) > 0.3 || Math.abs(spring.v) > 3) resting = false;
    }

    const lead = springs[state.lead];
    const squash = 1 - 0.2 * Math.min(Math.abs(lead.v) / 1500, 1);
    state.sy.v += (280 * (squash - state.sy.s) - 9 * state.sy.v) * dt;
    state.sy.s += state.sy.v * dt;
    if (Math.abs(state.sy.s - 1) > 0.002 || Math.abs(state.sy.v) > 0.02) resting = false;

    const separation = Math.abs(state.a.x - state.b.x);
    const mergeRadius = target.r * (1 - 0.3 * Math.min(separation / (2 * (target.q + target.r) || 1), 1));

    if (!state.split && state.moving && separation - 2 * state.q - 2 * mergeRadius > -6) {
      state.split = true;
      const from = springs[1 - state.lead];
      const to = springs[state.lead];

      for (let index = 0; index < DROPLET_POSITIONS.length; index += 1) {
        const position = DROPLET_POSITIONS[index];
        state.sats.push({
          x: from.x + (to.x - from.x) * position + (Math.random() - 0.5) * 6,
          y: target.cy + (Math.random() - 0.5) * 10,
          vx: (from.v + to.v) * 0.45,
          vy: (Math.random() - 0.5) * 60,
          r: 5 + Math.random() * 3 - index * 0.5,
          k: 70 + Math.random() * 90,
        });
      }
    }

    let satelliteCount = 0;
    for (const satellite of state.sats) {
      satellite.vx += (satellite.k * (target.x - satellite.x) - 9 * satellite.vx) * dt;
      satellite.vy += (90 * (target.cy - satellite.y) - 7 * satellite.vy) * dt;
      satellite.x += satellite.vx * dt;
      satellite.y += satellite.vy * dt;
      satellite.x = Math.max(CANVAS_OVERHANG + 8 + satellite.r, Math.min(CANVAS_OVERHANG + state.w - 8 - satellite.r, satellite.x));
      satellite.y = Math.max(target.cy - target.r + satellite.r, Math.min(target.cy + target.r - satellite.r, satellite.y));
      if (Math.abs(target.x - satellite.x) < target.q + target.r * 0.5) satellite.r -= dt * 26;
      if (satellite.r > 0.6) state.sats[satelliteCount++] = satellite;
    }
    state.sats.length = satelliteCount;
    if (state.sats.length) resting = false;

    if (state.moving && resting) {
      state.moving = false;
      state.rips.push({ x: target.x, y: target.cy, age: 0, amp: state.split ? 1.2 : 0.7 });
    }

    let rippleCount = 0;
    for (const ripple of state.rips) {
      ripple.age += dt;
      if (ripple.age < 2.4) state.rips[rippleCount++] = ripple;
    }
    state.rips.length = rippleCount;

    const mouseTarget = state.mouse.on ? 1 : 0;
    state.mouse.s += (mouseTarget - state.mouse.s) * Math.min(1, dt * 7);
  }

  private render() {
    const state = this.state;
    if (!state.w || !state.h) return;
    const scene = state.glc;
    const target = state.t;

    if (scene) {
      const { gl, uniforms } = scene;
      const separation = Math.abs(state.a.x - state.b.x);
      const compression = Math.min(separation / (2 * (state.q + target.r) || 1), 1);
      const dpr = state.dpr;
      const lead = state.lead === 0 ? state.a : state.b;
      const trail = state.lead === 0 ? state.b : state.a;

      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.uniform2f(uniforms.uRes, state.w + CANVAS_OVERHANG * 2, state.h + CANVAS_OVERHANG * 2);
      gl.uniform1f(uniforms.uDpr, dpr);
      gl.uniform1f(uniforms.uTime, state.time);
      gl.uniform4f(uniforms.uPill, CANVAS_OVERHANG, CANVAS_OVERHANG, state.w, state.h);

      const blobs = this.blobData;
      const sy = this.squashData;
      blobs.fill(0);
      sy.fill(1);
      blobs[0] = lead.x;
      blobs[1] = target.cy;
      blobs[2] = state.q * (1 - 0.25 * compression);
      blobs[3] = target.r * (1 - 0.12 * compression);
      blobs[4] = trail.x;
      blobs[5] = target.cy;
      blobs[6] = state.q * (1 - 0.8 * compression);
      blobs[7] = target.r * (1 - 0.5 * compression);
      sy[0] = state.sy.s;
      sy[1] = state.sy.s;
      const satelliteLimit = Math.min(state.sats.length, 4);
      for (let index = 0; index < satelliteLimit; index += 1) {
        const satellite = state.sats[index];
        const offset = 8 + index * 4;
        blobs[offset] = satellite.x;
        blobs[offset + 1] = satellite.y;
        blobs[offset + 3] = satellite.r;
      }

      const ripples = this.rippleData;
      ripples.fill(0);
      const rippleStart = Math.max(0, state.rips.length - 6);
      for (let index = rippleStart; index < state.rips.length; index += 1) {
        const ripple = state.rips[index];
        const offset = (index - rippleStart) * 4;
        ripples[offset] = ripple.x;
        ripples[offset + 1] = ripple.y;
        ripples[offset + 2] = ripple.age;
        ripples[offset + 3] = ripple.amp;
      }

      gl.uniform4fv(uniforms.uBlob, blobs);
      gl.uniform1fv(uniforms.uSy, sy);
      gl.uniform4fv(uniforms.uRip, ripples);
      gl.uniform3f(uniforms.uMouse, state.mouse.x, state.mouse.y, state.mouse.s);
      gl.uniform1f(uniforms.uDark, 1);
      gl.uniform1f(uniforms.uAmb, 1);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return;
    }

    const min = Math.min(state.a.x, state.b.x);
    const max = Math.max(state.a.x, state.b.x);
    const left = min - state.q - target.r - CANVAS_OVERHANG;
    const width = max - min + 2 * (state.q + target.r);
    this.fallback.style.width = `${width}px`;
    this.fallback.style.transform = `translateX(${left}px) scaleY(${state.sy.s})`;
  }
}
