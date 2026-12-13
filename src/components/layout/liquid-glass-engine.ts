import { LENS_BASE_HEIGHT, LENS_BASE_WIDTH } from "@/components/layout/lens-constants";

const DEFAULT_OVERHANG = 14;
const COMPACT_OVERHANG = 16;
const COMPACT_LENS_HEIGHT_SCALE = 1.1;
const DROPLET_POSITIONS = [0.3, 0.5, 0.72] as const;
const UNIFORM_NAMES = ["uRes", "uDpr", "uTime", "uPill", "uBlob", "uSy", "uRip", "uDark", "uAmb", "uHold"] as const;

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
  moving: boolean;
  split: boolean;
  ready: boolean;
  held: boolean;
  dragging: boolean;
  travel: boolean;
  dragOriginX: number;
  dragOriginClientX: number;
  dragScale: number;
  form: Spring;
  motion: number;
  stretch: number;
  baseQ: number;
  baseR: number;
  baseCy: number;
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
uniform vec4 uBlob[6];uniform float uSy[6];uniform vec4 uRip[6];uniform float uDark;uniform float uAmb;uniform float uHold;
float sdRB(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float sdEllipticBox(vec2 p,vec2 h,vec2 r){vec2 q=p/r;return sdRB(q,h/r,1.)*min(r.x,r.y);}
float sdCap(vec2 p,vec4 B,float sy,float rounded){p-=B.xy;p.y/=sy;vec2 h=vec2(B.z+B.w,B.w);if(rounded>.5){vec2 r=vec2(.4*(B.z+B.w),.727*B.w);return sdEllipticBox(p,h,r)*min(1.,sy);}return sdRB(p,h,B.w)*min(1.,sy);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float dropD(vec2 p){float d=1e4;for(int i=0;i<6;i++){if(uBlob[i].w>.5){float rounded=i==0?1.:0.;d=smin(d,sdCap(p,uBlob[i],uSy[i],rounded),13.);}}return d;}
float pillD(vec2 p){vec2 h=uPill.zw*.5;return sdRB(p-uPill.xy-h,h,h.y);}
float lens(float d,float w){float t=clamp(-d/w,0.,1.);return sqrt(1.-(1.-t)*(1.-t));}
float waves(vec2 p){float w=0.;
 for(int i=0;i<6;i++){vec4 R=uRip[i];if(R.w>0.){float x=length(p-R.xy)-R.z*240.;w+=R.w*exp(-R.z*1.7)*sin(x*.3)*exp(-x*x/700.);}}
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
 float cool=.5+.5*sin(6.2831*(fres*.85+p.x*.0028+uTime*.035));
 vec3 irid=mix(vec3(.84,.91,1.),vec3(.99,1.,1.),cool);
 float barClip=smoothstep(1.,-2.,dp);
 float hold=clamp(uHold,0.,1.);
 float lensClip=mix(barClip,1.,hold);
 float dm=smoothstep(1.,-1.,dd)*lensClip;
 float inside=max(-dd,0.);
 float sh=smoothstep(8.,-4.,dropD(p-vec2(0.,6.)))*smoothstep(0.,6.,p.y-uBlob[0].y)*(1.-dm)*hold*.06;
 vec3 c=vec3(.008,.012,.018)*sh;float a=sh;
 float th=lens(dd,11.);
 float cs=caus((p+n.xy*th*18.)*.085,uTime*.9);
 float edgeMask=smoothstep(0.,.9,-dd)*lensClip;
 float edgeBand=edgeMask*(1.-smoothstep(.2,.75,inside));
 float edgeGlow=edgeMask*smoothstep(.6,0.,inside);
 float cres=edgeMask*smoothstep(.18,.62,dot(n.xy,normalize(vec2(.55,.85))))*smoothstep(0.,1.2,inside);
 float da=dm*mix(.145,.06,hold);
 vec3 dc=mix(vec3(.008,.012,.018),vec3(.04,.05,.06),hold)*da;
 vec3 contour=mix(vec3(.9,.93,.97),vec3(.52,.56,.62),uDark);
 float ca=edgeBand*hold*.2;dc=contour*ca+dc*(1.-ca);da=ca+da*(1.-ca);
 float sa=edgeGlow*hold*mix(.015,.03,uDark);dc=vec3(.005,.008,.012)*sa+dc*(1.-sa);da=sa+da*(1.-sa);
 float specA=clamp(edgeMask*(spec*.08+spec2*.03)*hold,0.,1.);dc=vec3(1.)*specA+dc*(1.-specA);da=specA+da*(1.-specA);
 float centerD=length(p-uBlob[0].xy);
 float glowA=dm*(1.-smoothstep(0.,max(10.,uBlob[0].z+uBlob[0].w),centerD))*.008*hold;
 dc=vec3(.95,.97,1.)*glowA+dc*(1.-glowA);da=glowA+da*(1.-glowA);
 float cresA=clamp((cres*.02+smoothstep(.65,1.,cs)*.008*th)*hold,0.,1.);
 dc=vec3(1.)*cresA+dc*(1.-cresA);da=cresA+da*(1.-cresA);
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
    moving: false,
    split: false,
    ready: false,
    held: false,
    dragging: false,
    travel: false,
    dragOriginX: 0,
    dragOriginClientX: 0,
    dragScale: 1,
    form: { x: 0, v: 0 },
    motion: 0,
    stretch: 0,
    baseQ: 0,
    baseR: 0,
    baseCy: 0,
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
  if (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent)) return null;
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
    private readonly refraction: HTMLElement | null = null,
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

  private get compact() {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(max-width: 520px)").matches;
  }

  private get overhang() {
    return this.compact ? COMPACT_OVERHANG : DEFAULT_OVERHANG;
  }

  measureActive(nav: HTMLElement, item: HTMLElement | null) {
    if (!item?.offsetWidth || !nav.offsetWidth || !nav.offsetHeight) return;

    const state = this.state;
    state.w = nav.offsetWidth;
    state.h = nav.offsetHeight;
    const lensItemWidth = this.compact ? Math.min(item.offsetWidth, 48) : item.offsetWidth;
    const lensItemHeight = this.compact ? Math.min(item.offsetHeight, 46) : item.offsetHeight;
    state.baseR = lensItemHeight / 2;
    state.baseQ = Math.max(0, lensItemWidth / 2 - state.baseR);
    state.baseCy = this.overhang + item.offsetTop + item.offsetHeight / 2;
    this.updateTargetPose();

    const center = this.overhang + item.offsetLeft + item.offsetWidth / 2;
    if (state.ready) {
      if (Math.abs(center - state.t.x) > 0.5) {
        state.lead = Math.abs(center - state.a.x) <= Math.abs(center - state.b.x) ? 0 : 1;
        state.lagFrom = performance.now() + 50;
        state.moving = true;
        state.split = false;
        state.travel = true;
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

  setHeld(held: boolean) {
    this.state.held = held;
    this.state.moving = true;
    this.start();
  }

  targetItem(item: HTMLElement) {
    const center = this.overhang + item.offsetLeft + item.offsetWidth / 2;
    if (Math.abs(center - this.state.t.x) > 0.5) this.state.travel = true;
    this.state.t.x = center;
    this.state.moving = true;
    this.start();
  }

  beginDrag(clientX: number, rect: DOMRect) {
    const state = this.state;
    state.dragOriginX = state.a.x;
    state.dragOriginClientX = clientX;
    state.dragScale = rect.width / this.nav.offsetWidth || 1;
    state.dragging = true;
    state.held = true;
    state.moving = true;
    state.split = false;
    state.sats.length = 0;
    this.start();
  }

  dragTo(clientX: number, velocityX: number) {
    const state = this.state;
    const scale = state.dragScale;
    const x = this.clampTargetX(state.dragOriginX + (clientX - state.dragOriginClientX) / scale);
    state.a.x = x;
    state.b.x = x;
    state.a.v = velocityX / scale;
    state.b.v = velocityX / scale;
    state.t.x = x;
    state.dragging = true;
    state.held = true;
    state.moving = true;
    state.split = false;
    state.sats.length = 0;
    this.start();
  }

  releaseToItem(item: HTMLElement, velocityX: number) {
    const state = this.state;
    const rect = this.nav.getBoundingClientRect();
    const scale = rect.width / this.nav.offsetWidth || 1;
    state.dragging = false;
    state.held = false;
    state.travel = true;
    state.t.x = this.overhang + item.offsetLeft + item.offsetWidth / 2;
    state.a.v = velocityX / scale;
    state.b.v = velocityX / scale;
    state.moving = true;
    this.start();
  }

  rippleAt(clientX: number, clientY: number, rect: DOMRect, amplitude: number) {
    this.addRipple(clientX - rect.left + this.overhang, clientY - rect.top + this.overhang, amplitude);
  }

  rippleAtElement(element: HTMLElement, amplitude: number) {
    const rect = this.nav.getBoundingClientRect();
    const icon = element.getBoundingClientRect();
    this.addRipple(icon.left + icon.width / 2 - rect.left + this.overhang, icon.top + icon.height / 2 - rect.top + this.overhang, amplitude);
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

  private updateTargetPose() {
    const state = this.state;
    const form = state.form.x;
    const halfWidth = state.baseQ + state.baseR + 10.5 * form;
    const halfHeight = state.baseR + 3 * form;
    state.t.r = halfHeight;
    state.t.q = Math.max(0, halfWidth - halfHeight);
    state.t.cy = state.baseCy;
  }

  private clampLensX(x: number, form = this.state.form.x) {
    const state = this.state;
    const stretch = this.compact ? state.stretch : 0;
    const halfWidth = (state.q + state.t.r) * (1 + stretch);
    if (this.compact) {
      const minX = halfWidth;
      const maxX = this.overhang + state.w - halfWidth;
      return Math.max(minX, Math.min(maxX, x));
    }
    const overflow = 12 * form;
    const minX = this.overhang + 6 + halfWidth - 3 - overflow;
    const maxX = this.overhang + state.w - 6 - halfWidth + 3 + overflow;
    return Math.max(minX, Math.min(maxX, x));
  }

  private clampTargetX(x: number) {
    return this.clampLensX(x);
  }

  private resizeCanvas() {
    const state = this.state;
    if (!state.w || !state.h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.dpr = dpr;
    const width = state.w + this.overhang * 2;
    const height = state.h + this.overhang * 2;
    this.nav.style.setProperty("--liquid-overhang", `${this.overhang}px`);
    this.nav.dataset.compact = this.compact ? "true" : "false";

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

      const active = state.moving || state.rips.length > 0 || state.sats.length > 0 || state.motion > 0.002;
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
    const form = state.form;
    const lensActive = state.held || state.travel;
    const formTarget = lensActive ? 1 : 0;
    const formStiffness = lensActive ? 420 : 110;
    const formDamping = lensActive ? 34 : 18;
    form.v += (formStiffness * (formTarget - form.x) - formDamping * form.v) * dt;
    form.x += form.v * dt;
    const formMoving = Math.abs(form.x - formTarget) > 0.002 || Math.abs(form.v) > 0.02;
    this.updateTargetPose();
    state.q += (target.q - state.q) * Math.min(1, dt * 12);

    const springs = this.springs;
    let resting = true;
    let travelSettled = true;
    if (formMoving) resting = false;

    if (state.dragging) {
      resting = false;
    } else {
      for (let index = 0; index < springs.length; index += 1) {
        const spring = springs[index];
        const isLead = index === state.lead;
        const stiffness = isLead ? 240 : this.compact ? 200 : 150;
        const damping = isLead ? 28 : this.compact ? 24 : 19;
        const delay = !isLead && !this.compact && now < state.lagFrom ? 0.08 : 1;

        spring.v += (stiffness * (target.x - spring.x) - damping * spring.v) * dt * delay;
        spring.x += spring.v * dt;

        const clamped = this.clampLensX(spring.x, form.x);
        if (clamped !== spring.x) {
          state.sy.v -= Math.min(Math.abs(spring.v), 900) * 0.0016;
          spring.x = clamped;
          spring.v *= -0.25;
        }

        if (Math.abs(target.x - spring.x) > 0.3 || Math.abs(spring.v) > 3) resting = false;
        if (Math.abs(target.x - spring.x) > 1.5 || Math.abs(spring.v) > 30) travelSettled = false;
      }
    }

    const lead = springs[state.lead];
    const targetMotion = Math.min(1, Math.abs(lead.v) / 900 + Math.abs(form.v) * 0.22);
    state.motion += (targetMotion - state.motion) * Math.min(1, dt * 14);
    const movingLens = state.dragging || state.travel;
    const targetStretch = this.compact && movingLens
      ? 0.28 + 0.06 * Math.min(1, Math.abs(lead.v) / 1200)
      : 0;
    if (this.compact && movingLens) {
      state.stretch = Math.max(state.stretch, targetStretch);
    } else {
      state.stretch += (targetStretch - state.stretch) * Math.min(1, dt * 14);
    }
    if (state.motion > 0.002) resting = false;
    const squash = 1 - 0.08 * Math.min(Math.abs(lead.v) / 1500, 1);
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
      satellite.x = Math.max(this.overhang + 8 + satellite.r, Math.min(this.overhang + state.w - 8 - satellite.r, satellite.x));
      satellite.y = Math.max(target.cy - target.r + satellite.r, Math.min(target.cy + target.r - satellite.r, satellite.y));
      if (Math.abs(target.x - satellite.x) < target.q + target.r * 0.5) satellite.r -= dt * 26;
      if (satellite.r > 0.6) state.sats[satelliteCount++] = satellite;
    }
    state.sats.length = satelliteCount;
    if (state.sats.length) resting = false;

    if (state.travel && !state.held && travelSettled && !formMoving && state.sats.length === 0) {
      state.travel = false;
      resting = false;
    }

    if (state.moving && resting) {
      if (state.travel && !state.held) {
        state.travel = false;
        resting = false;
      } else {
        state.moving = false;
        state.rips.push({ x: target.x, y: target.cy, age: 0, amp: state.split ? 1.2 : 0.7 });
      }
    }

    let rippleCount = 0;
    for (const ripple of state.rips) {
      ripple.age += dt;
      if (ripple.age < 2.4) state.rips[rippleCount++] = ripple;
    }
    state.rips.length = rippleCount;

  }

  private render() {
    const state = this.state;
    if (!state.w || !state.h) return;
    const lensState = state.form.x < 0.04 ? "rest" : state.motion > 0.1 ? "moving" : "held";
    if (this.nav.dataset.lens !== lensState) this.nav.dataset.lens = lensState;
    const scene = state.glc;
    const target = state.t;
    const separation = Math.abs(state.a.x - state.b.x);
    const compression = Math.min(separation / (2 * (state.q + target.r) || 1), 1);
    const stretch = this.compact ? state.stretch : 0;
    const stretchedHalfWidth = (state.q + target.r) * (1 + stretch);
    const stretchedR = target.r * (1 - 0.22 * stretch);
    const stretchedQ = stretchedHalfWidth - stretchedR;
    const leadQ = stretchedQ * (1 - 0.25 * compression);
    const leadR = stretchedR * (1 - 0.12 * compression);
    const lensHeightScale = this.compact ? COMPACT_LENS_HEIGHT_SCALE : 1;
    const lead = state.lead === 0 ? state.a : state.b;

    if (this.refraction) {
      const width = Math.max(1, 2 * (leadQ + leadR) - 2);
      const height = Math.max(1, 2 * leadR * state.sy.s * lensHeightScale - 2);
      const opacity = scene ? Math.min(1, state.form.x * 1.15) : 0;
      this.refraction.style.transform = `translate3d(${(lead.x - LENS_BASE_WIDTH / 2).toFixed(2)}px, ${(target.cy - LENS_BASE_HEIGHT / 2).toFixed(2)}px, 0) scale(${(width / LENS_BASE_WIDTH).toFixed(4)}, ${(height / LENS_BASE_HEIGHT).toFixed(4)})`;
      this.refraction.style.opacity = opacity.toFixed(3);
    }

    if (scene) {
      const { gl, uniforms } = scene;
      const dpr = state.dpr;
      const trail = state.lead === 0 ? state.b : state.a;

      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.uniform2f(uniforms.uRes, state.w + this.overhang * 2, state.h + this.overhang * 2);
      gl.uniform1f(uniforms.uDpr, dpr);
      gl.uniform1f(uniforms.uTime, state.time);
      gl.uniform4f(uniforms.uPill, this.overhang, this.overhang, state.w, state.h);

      const blobs = this.blobData;
      const sy = this.squashData;
      blobs.fill(0);
      sy.fill(1);
      blobs[0] = lead.x;
      blobs[1] = target.cy;
      blobs[2] = leadQ;
      blobs[3] = leadR;
      blobs[4] = trail.x;
      blobs[5] = target.cy;
      blobs[6] = state.q * (1 - 0.8 * compression);
      blobs[7] = target.r * (1 - 0.5 * compression);
      sy[0] = state.sy.s * lensHeightScale;
      sy[1] = state.sy.s * lensHeightScale;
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
      gl.uniform1f(uniforms.uDark, 1);
      gl.uniform1f(uniforms.uAmb, 1);
      gl.uniform1f(uniforms.uHold, state.form.x);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return;
    }

    const min = Math.min(state.a.x, state.b.x);
    const max = Math.max(state.a.x, state.b.x);
    const left = min - state.q - target.r - this.overhang;
    const width = max - min + 2 * (state.q + target.r);
    this.fallback.style.width = `${width}px`;
    this.fallback.style.transform = `translateX(${left}px) scaleY(${state.sy.s})`;
  }
}
