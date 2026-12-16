/**
 * Shared GLSL chunks. Both the mesh sculptures and the raymarched liquid use
 * the same analytic studio environment, so every reflection in CHROME is lit
 * by one consistent (and scroll-animated) light room.
 */

// Ashima Arts / Stefan Gustavson 3D simplex noise (MIT)
export const simplex3 = /* glsl */ `
vec3 mod289(vec3 x){ return x - floor(x * (1.0/289.0)) * 289.0; }
vec4 mod289(vec4 x){ return x - floor(x * (1.0/289.0)) * 289.0; }
vec4 permute(vec4 x){ return mod289(((x*34.0)+1.0)*x); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
            i.z + vec4(0.0, i1.z, i2.z, 1.0))
          + i.y + vec4(0.0, i1.y, i2.y, 1.0))
          + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
`;

/**
 * Analytic HDR studio: graphite room, a razor horizon line, tall strip lights,
 * an overhead softbox and a thin rim. Uniforms let scroll rotate and dim it.
 */
export const studioEnv = /* glsl */ `
uniform float uEnv;
uniform float uEnvRot;

vec3 envRotY(vec3 d, float a){
  float c = cos(a), s = sin(a);
  return vec3(c*d.x - s*d.z, d.y, s*d.x + c*d.z);
}

float stripLight(float az, float el, float center, float width, float e0, float e1){
  float da = abs(atan(sin(az - center), cos(az - center)));
  float a = 1.0 - smoothstep(width * 0.45, width, da);
  float e = smoothstep(e0, e0 + 0.12, el) * (1.0 - smoothstep(e1 - 0.12, e1, el));
  return a * e;
}

vec3 chromeEnv(vec3 dir){
  vec3 d = envRotY(normalize(dir), uEnvRot);
  float az = atan(d.z, d.x);
  float el = d.y;

  // graphite room with depth
  vec3 col = mix(vec3(0.006, 0.006, 0.007), vec3(0.05, 0.052, 0.058), smoothstep(-0.3, 0.85, el));
  // dark floor
  col *= mix(0.45, 1.0, smoothstep(-0.32, 0.0, el));
  // razor horizon - the signature line every chrome object carries
  float hz = exp(-pow((el - 0.015) * 22.0, 2.0));
  col += vec3(0.62, 0.63, 0.66) * hz * 0.9;
  // soft haze above horizon
  col += vec3(0.10, 0.105, 0.115) * exp(-max(el, 0.0) * 5.0) * smoothstep(-0.05, 0.02, el);

  // key strip (warm white), fill strip (cool), thin rim (neutral, hot)
  col += vec3(1.00, 0.96, 0.90) * stripLight(az, el, 0.55, 0.20, -0.05, 0.95) * 5.5;
  col += vec3(0.78, 0.86, 1.00) * stripLight(az, el, 2.55, 0.42, 0.05, 0.80) * 1.35;
  col += vec3(1.0) * stripLight(az, el, -1.85, 0.06, -0.10, 0.90) * 9.0;
  col += vec3(0.9, 0.92, 1.0) * stripLight(az, el, -0.70, 0.035, 0.10, 0.70) * 4.0;

  // overhead softbox
  col += vec3(1.0, 0.99, 0.97) * smoothstep(0.80, 0.93, el) * 2.6;

  // subtle floor bounce
  col += vec3(0.16, 0.155, 0.15) * smoothstep(-0.95, -0.55, el) * (1.0 - smoothstep(-0.55, -0.25, el));
  col += vec3(0.5, 0.5, 0.52) * exp(-pow((el + 0.62) * 9.0, 2.0)) * 0.35;

  return col * uEnv;
}

vec3 acesFilm(vec3 x){
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

vec3 shadeChrome(vec3 N, vec3 V, float cavity, float iri){
  vec3 R = reflect(-V, N);
  float NdV = clamp(dot(N, V), 0.0, 1.0);
  vec3 F0 = vec3(0.80, 0.81, 0.84);
  vec3 F = F0 + (1.0 - F0) * pow(1.0 - NdV, 5.0);
  vec3 refl = chromeEnv(R);
  // a whisper of the blurred environment to soften micro-aliasing
  vec3 soft = chromeEnv(normalize(R + N * 0.35));
  vec3 col = mix(refl, soft, 0.18) * F;
  // cavities hold less light
  col *= mix(0.42, 1.0, smoothstep(-0.55, 0.45, cavity));
  // restrained thin-film tint at grazing angles
  float g = pow(1.0 - NdV, 2.0);
  vec3 film = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + (1.0 - NdV) * 1.1 + cavity * 0.25));
  col *= mix(vec3(1.0), 0.75 + film * 0.5, 0.12 * g * iri);
  return col;
}
`;
