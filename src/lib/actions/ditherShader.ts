import { BAYER_4X4 } from './bayer';

const palette = `
uniform vec3 uPaper;
uniform vec3 uAccent;
uniform vec3 uHot;

out vec4 fragColor;

float threshold() {
  const int bayer[16] = int[16](${BAYER_4X4.flat().join(', ')});
  ivec2 p = ivec2(gl_FragCoord.xy) & 3;
  return (float(bayer[p.y * 4 + p.x]) + 0.5) / 16.;
}

vec3 ink(float value) {
  float level = floor(max(0., value) * 4. + threshold()) * 0.25;
  return mix(mix(uPaper, uAccent, min(1., level)), uHot, clamp(level - 1., 0., 1.));
}
`;

const motion = `
uniform float uTime;
uniform float uScroll;
uniform vec2 uPointer;
uniform vec2 uResolution;
uniform float uEntrance;
`;

export const SKY_VERTEX = `#version 300 es
void main() {
  vec2 point = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  gl_Position = vec4(point, 0., 1.);
}`;

export const SKY_FRAGMENT = `#version 300 es
precision highp float;
${palette}
${motion}
uniform vec3 uSphere;
uniform vec3 uFieldPointer;
uniform float uPulse;
uniform float uHover;

mat2 rotate(float angle) {
  float c = cos(angle), s = sin(angle);
  return mat2(c, s, -s, c);
}

float hash(vec2 p) {
  vec3 v = fract(p.xyx * vec3(.1031, .103, .0973));
  v += dot(v, v.yzx + 33.33);
  return fract((v.x + v.y) * v.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f*f*(3. - 2.*f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
             mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}

float stars(vec2 p, float cellSize, float depth) {
  vec2 pos = p + vec2(uTime * 0.55, -uScroll * 48.) * depth - uPointer * 6. * depth;
  vec2 cell = floor(pos / cellSize);
  float seed = hash(cell + depth);
  vec2 center = .12 + .76 * vec2(hash(cell + 3.2), hash(cell + 5.4));
  vec2 d = abs(floor(mod(pos, cellSize)) - floor(center * cellSize));
  float size = seed > .925 ? 2. : (seed > .81 ? 1. : 0.);
  if (min(d.x, d.y) > 0. || max(d.x,d.y) > size) return 0.;
  float twinkle = .8 + .2 * sin(uTime * (1. + seed) + seed * 128.);
  return (.16 + seed * seed) * twinkle * depth / (1. + .38 * length(d));
}

float volumeNoise(vec3 p) {
  vec2 offset = vec2(37., 17.);
  vec2 slice = p.xy + floor(p.z) * offset;
  return mix(noise(slice), noise(slice + offset), smoothstep(0., 1., fract(p.z)));
}

float clouds(vec3 surface) {
  vec3 storm = (surface - vec3(0., .42, .9075)) / vec3(.24, .103, .24);
  float eye = length(storm);
  float swirl = exp(-.86 * eye * eye);
  surface.y += .092 * swirl * (storm.x * 2. - storm.y);
  float flow = volumeNoise(surface * vec3(3.7, 7., 3.7));
  float eddies = volumeNoise(surface * vec3(10., 19., 10.));
  surface.y += .083 * (flow - .5) + .028 * (eddies - .5);
  float belts = volumeNoise(surface * vec3(2.8, 13., 2.8));
  float streaks = volumeNoise(surface * vec3(7., 48., 7.));
  float bands = .86 * (belts - .5) + .34 * (streaks - .5) + .11 * sin(surface.y * 62.);
  return bands - .68 * swirl * cos(eye * 4.8 + eddies * .6);
}

float planet(vec2 p, float sky) {
  float angle = .34 + .012 * sin(uTime * .28) + uPointer.x * .12
    + .105 * uHover + .55 * uScroll - .65 * uEntrance - .22 * uPulse;
  p = rotate(-angle) * p;
  float tilt = .29 + .018 * cos(uTime * .24) + uPointer.y * .13
    + .076 * uHover + uPulse * .14 + .32 * uEntrance;
  tilt = clamp(tilt, .12, .92);
  float axis = sqrt(1. - tilt * tilt);
  float spin = .27 * uTime + 1.8 * uScroll - .84;
  float r = length(p);
  vec2 orbit = vec2(p.x, p.y / tilt);
  float ring = length(orbit);
  vec3 light = normalize(vec3(rotate(-angle) * vec2(-.73, .63), .32));
  float shade = sky;
  if (r < 1.) {
    vec3 n = vec3(p, sqrt(1. - r*r));
    vec3 surface = vec3(n.x, axis * n.y + tilt * n.z, axis * n.z - tilt * n.y);
    surface.xz = rotate(spin) * surface.xz;
    float latitude = surface.y;
    float bands = clouds(surface);
    float diffuse = smoothstep(-.25, 1., dot(n, light));
    float rim = pow(1. - n.z, 3.);
    float shadow = smoothstep(-.36, -.23, latitude) * (1. - smoothstep(-.09, -.065, latitude));
    shade = .065 + diffuse * 1.05 + rim * .68 + bands * (.22 + .85 * diffuse);
    shade *= (1. - .78 * shadow);
    shade += .13 * uHover + .28 * uPulse;
  }
  if (ring > 1.18 && ring < 2.06 && (r >= 1. || p.y < 0.)) {
    float radius = ring - .05 * uPulse;
    vec2 material = rotate(-.64 * spin) * orbit;
    float dust = noise(material * 48.);
    float grain = noise(vec2(radius * 95., .4)) + .24 * (noise(material * 8.) - .5);
    float density = .14 + .62 * grain + .36 * dust;
    if (radius < 1.35) density *= .38;
    if (radius > 1.66) density *= .6;
    if (abs(radius - 1.45) < .065 || abs(radius - 1.84) < .018) density += .54;
    if (abs(radius - 1.62) < .034 || abs(radius - 1.75) < .016) density = 0.;
    if (radius > 1.88) density = smoothstep(.72, .93, dust) * .65;
    vec3 point = vec3(p, -orbit.y * axis);
    float penumbra = length(cross(point, light));
    if (dot(point, light) < 0.) density *= .18 + .82 * smoothstep(.8, 1.1, penumbra);
    shade = mix(shade, density * (1. + .35 * uHover), smoothstep(0., .12, density));
  }
  return shade;
}

float contours(vec2 uv) {
  float aspect = uResolution.x / uResolution.y;
  vec2 delta = uv - uFieldPointer.xy;
  float influence = exp(-dot(delta, delta) * 42.) * uFieldPointer.z;
  vec2 p = uv + vec2(0., .5) + (delta * .85 - vec2(0., .052)) * influence;
  float swell = .0045 * sin(.54 * uTime) * cos(5.2 * uv.x + 3. * uv.y)
              + .0025 * sin(.79 * uTime) * sin(8.3 * uv.x - 4. * uv.y);
  p.y += swell * (1. - influence);
  float side = smoothstep(.05, .52, abs(p.x) / aspect);
  vec2 q = p * vec2(3.6, 5.1) + vec2(4.7, 1.8);
  q = rotate(.47) * q;
  float relief = noise(q) + .34 * noise(q * 2.15) + .095 * noise(q * 4.3);
  float height = p.y + .32 * (relief - .68) - .065 * side;
  float level = height * 28.;
  float distanceToLine = abs(fract(level + .5) - .5) / max(.01, fwidth(level));
  float line = 1. - smoothstep(.14, .92, distanceToLine);
  float envelope = 1. - smoothstep(.018, .18, height);
  envelope *= 1. - smoothstep(.10, .32, uv.y + .5);
  float light = .12 + .14 * side + .85 * influence;
  float fade = (1. - uEntrance) * (1. - smoothstep(.38, .84, uScroll));
  return line * light * max(envelope, .85 * influence) * fade;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - .5 * uResolution) / uResolution.y;
  float sky = stars(gl_FragCoord.xy, 38., .46) + stars(gl_FragCoord.xy, 79., 1.);
  sky *= (.2 + .8 * smoothstep(.09, .26, abs(uv.y))) * (1. - uEntrance);
  if (uv.y < -.12) {
    sky = max(sky, contours(uv) * (1. - smoothstep(-.23, -.13, uv.y)));
  }
  vec2 p = (uv - uSphere.xy) / max(.001, uSphere.z);
  p.y -= .024 * sin(uTime * .88) + uScroll * .16 - uEntrance * .19;
  p /= 1. + .04 * uHover + .08 * uPulse - .2 * uEntrance;
  float value = sky;
  if (uSphere.z > 0. && length(p) < 2.2) {
    float reveal = 1. - smoothstep(.08, .86, uEntrance * (1. - p.y * .3));
    value = mix(sky, planet(p, sky), reveal);
  }
  fragColor = vec4(ink(value), 1.);
}`;
