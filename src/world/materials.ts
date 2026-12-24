import * as THREE from 'three'

/**
 * Everything is authored and blended directly in display space: no tone mapping, no light loop,
 * no shadow maps. One texture fetch per pixel at most (floor: two). That is the budget of an
 * integrated GPU at 1080p.
 */
export const shared = {
  uTime: { value: 0 },
  uFog: { value: new THREE.Color(0.86, 0.9, 0.95) },
  uFogRange: { value: new THREE.Vector2(24, 70) },
  uSky: { value: new THREE.Color(0.75, 0.88, 1) },
}

const fogV = 'varying float vFog; uniform vec2 uFogRange;'
const fogCalc = 'vFog = smoothstep(uFogRange.x, uFogRange.y, -mv.z);'
const fogF = 'varying float vFog; uniform vec3 uFog;'

export function worldMaterial(map: THREE.Texture, opt: { side?: THREE.Side } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uMap: { value: map }, uFog: shared.uFog, uFogRange: shared.uFogRange },
    vertexShader: `attribute vec3 aCol; varying vec3 vCol; varying vec2 vUv; ${fogV}
      void main(){ vCol = aCol; vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.); ${fogCalc} gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; varying vec3 vCol; varying vec2 vUv; ${fogF}
      void main(){ gl_FragColor = vec4(mix(texture2D(uMap, vUv).rgb * vCol, uFog, vFog), 1.); }`,
    side: opt.side ?? THREE.FrontSide,
  })
}

/** Repeating zellige; uv is in tile units. */
export const zelligeMaterial = (map: THREE.Texture) => worldMaterial(map)

/**
 * Polished floor. The reflection of the ceiling is computed analytically: reflect the view ray,
 * intersect the ceiling plane and evaluate the light strips there. Looks like a planar reflection,
 * costs a handful of instructions and no extra pass.
 */
export function floorMaterial(lightmap: THREE.Texture, bounds: THREE.Vector4, height: number, gloss: boolean) {
  return new THREE.ShaderMaterial({
    defines: gloss ? { GLOSS: 1 } : {},
    uniforms: {
      uLight: { value: lightmap }, uB: { value: bounds }, uH: { value: height },
      uSky: shared.uSky, uFog: shared.uFog, uFogRange: shared.uFogRange,
    },
    vertexShader: `varying vec3 vP; ${fogV}
      void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position,1.); ${fogCalc} gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uLight; uniform vec4 uB; uniform float uH; uniform vec3 uSky; varying vec3 vP; ${fogF}
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){
        vec2 g = vP.xz / .8;
        vec2 f = abs(fract(g) - .5);
        vec2 w = fwidth(g);
        float px = max(w.x, w.y);
        float line = max(smoothstep(.5 - w.x*1.2 - .006, .5, f.x), smoothstep(.5 - w.y*1.2 - .006, .5, f.y)) * (1. - smoothstep(.12,.5,px));
        float tone = hash(floor(g));
        vec3 col = mix(vec3(.90,.905,.90), vec3(.935,.935,.925), tone);
        col = mix(col, vec3(.70,.72,.74), line * .55);
        vec3 lm = texture2D(uLight, (vP.xz - uB.xy) / uB.zw).rgb * 1.25;
        col *= lm;
        #ifdef GLOSS
          vec3 v = vP - cameraPosition;
          float d = length(v); v /= d;
          float cosT = max(.02, -v.y);
          vec2 q = vP.xz + v.xz * (uH / cosT);
          float blur = .10 + .03 * d + .05 / cosT;
          float s = abs(mod(q.x + .5 + 2.5, 5.) - 2.5);
          float strip = 1. - smoothstep(.10, .16 + blur, s);
          strip *= step(abs(q.x), 26.) * step(abs(q.y), 20.) * (.8 + .2*lm.g);
          vec2 k = abs(q - vec2(0., 13.)) - vec2(7., 4.4);
          float sky = 1. - smoothstep(-.2 - blur, blur, max(k.x, k.y));
          strip *= 1. - sky;
          float fres = .10 + .55 * pow(1. - cosT, 3.);
          float ao = clamp(lm.g*1.5-.55, 0., 1.);
          col += (vec3(.95,.98,1.) * strip + uSky * sky * .85) * fres * ao * .62;
        #endif
        gl_FragColor = vec4(mix(col, uFog, vFog), 1.);
      }`,
  })
}

/** Instanced products. Labels come from one atlas; bodies are plain colours. */
export function productMaterial(atlas: THREE.Texture, sheen: boolean) {
  return new THREE.ShaderMaterial({
    defines: sheen ? { SHEEN: 1 } : {},
    uniforms: { uMap: { value: atlas }, uHover: { value: -1 }, uTime: shared.uTime, uFog: shared.uFog, uFogRange: shared.uFogRange },
    vertexShader: `
      attribute vec2 aPart; attribute vec3 iPos; attribute vec4 iRS; attribute vec4 iUv; attribute vec3 iA; attribute vec3 iB; attribute vec2 iMeta;
      uniform float uHover; uniform float uTime;
      varying vec2 vUv; varying vec3 vCol; varying float vLab; ${fogV}
      #ifdef SHEEN
      varying float vSheen;
      #endif
      void main(){
        float hov = 1. - step(.5, abs(iMeta.y - uHover));
        float c = cos(iRS.x), s = sin(iRS.x);
        vec3 p = position * iRS.yzw * (1. + hov * .07);
        p = vec3(c*p.x + s*p.z, p.y, -s*p.x + c*p.z) + iPos;
        vec3 n = normalize(normal / iRS.yzw);
        n = vec3(c*n.x + s*n.z, n.y, -s*n.x + c*n.z);
        vec3 v = normalize(cameraPosition - p);
        p += v * hov * .05;
        float f = max(dot(n, v), 0.);
        float l = (.52 + .34 * f + .20 * n.y) * aPart.y * iMeta.x + hov * (.16 + .06 * sin(uTime * 5.));
        vec3 base = aPart.x < .5 ? iA : aPart.x < 1.5 ? vec3(1.) : aPart.x < 2.5 ? iB : vec3(.84,.86,.88);
        vCol = base * l;
        vLab = step(.5, aPart.x) * step(aPart.x, 1.5);
        vUv = mix(iUv.xy, iUv.zw, uv);
        #ifdef SHEEN
        vec3 h = normalize(v + vec3(0., 1.2, 0.));
        vSheen = pow(max(dot(n, h), 0.), 18.) * .28 * iMeta.x;
        #endif
        vec4 mv = viewMatrix * vec4(p, 1.); ${fogCalc}
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; varying vec3 vCol; varying float vLab; ${fogF}
      #ifdef SHEEN
      varying float vSheen;
      #endif
      void main(){
        vec3 col = vCol * mix(vec3(1.), texture2D(uMap, vUv).rgb, vLab);
        #ifdef SHEEN
        col += vSheen;
        #endif
        gl_FragColor = vec4(mix(col, uFog, vFog), 1.);
      }`,
  })
}

/** People: one instanced draw, walk cycle in the vertex shader. */
export function peopleMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uFog: shared.uFog, uFogRange: shared.uFogRange },
    vertexShader: `attribute vec3 aCol; attribute vec2 aRig; attribute vec4 iPR; attribute vec2 iWalk; attribute vec3 iTint; attribute vec3 iTint2; varying vec3 vCol; ${fogV}
      void main(){
        vec3 p = position; float sw = sin(iWalk.x + aRig.y * 3.14159) * iWalk.y;
        if (aRig.x > .5 && aRig.x < 1.5) { p.z += sw * .22 * (1. - smoothstep(0., .8, p.y)); p.y += max(0., cos(iWalk.x + aRig.y*3.14159)) * iWalk.y * .05 * (1. - p.y); }
        if (aRig.x > 1.5 && aRig.x < 2.5) { p.z -= sw * .16 * (1.35 - p.y); }
        p.y += abs(sin(iWalk.x)) * .018 * iWalk.y;
        p.x += sin(iWalk.x) * .012 * iWalk.y;
        float c = cos(iPR.w), s = sin(iPR.w);
        p = vec3(c*p.x + s*p.z, p.y, -s*p.x + c*p.z) + iPR.xyz;
        vec3 n = vec3(c*normal.x + s*normal.z, normal.y, -s*normal.x + c*normal.z);
        vec3 v = normalize(cameraPosition - p);
        float l = .56 + .3 * max(dot(n, v), 0.) + .2 * n.y;
        l *= .74 + .26 * smoothstep(0., 1.1, p.y);
        vec3 base = aCol.x < 0.004 && aCol.y > .99 ? iTint : (aCol.x < 0.004 && aCol.z > .99 ? iTint2 : aCol);
        vCol = base * l;
        vec4 mv = viewMatrix * vec4(p,1.); ${fogCalc} gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vCol; ${fogF} void main(){ gl_FragColor = vec4(mix(vCol, uFog, vFog), 1.); }`,
  })
}

export function skyMaterial(top: THREE.Color, horizon: THREE.Color, sun: THREE.Vector3, glow: THREE.Color, stars = 0) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uTop: { value: top }, uHor: { value: horizon }, uSun: { value: sun }, uGlow: { value: glow }, uStars: { value: stars } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uTop, uHor, uSun, uGlow; uniform float uStars;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.98,78.23,37.71))) * 43758.54); }
      void main(){ vec3 d = normalize(vD); float t = pow(clamp(d.y, 0., 1.), .55);
        vec3 c = mix(uHor, uTop, t); float s = max(dot(d, uSun), 0.);
        c += uGlow * (pow(s, 6.) * .35 + smoothstep(.9992, .9996, s) * .9);
        if (uStars > 0.) { vec3 q = floor(d * 160.); c += step(.9975, h(q)) * uStars * smoothstep(.05,.4,d.y); }
        c += (h(d * 91.7) - .5) / 255.;
        gl_FragColor = vec4(c, 1.); }`,
  })
}

/** Plain unlit colour with optional pulse; used for guide stars, portals and glass. */
export function glowMaterial(color: THREE.Color, opacity: number, additive = false) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uC: { value: color }, uO: { value: opacity } },
    vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform vec3 uC; uniform float uO; void main(){ gl_FragColor = vec4(uC, uO); }',
  })
}
