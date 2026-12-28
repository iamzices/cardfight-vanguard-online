/**
 * The shapes light can take. All of them are drawn by one small program on the graphics chip, each from nothing but its
 * age and a few numbers, so they stay sharp at any size and cost no pictures. `tune` means something else for each
 * shape.
 */
export const SHAPES = {
  /** A soft ball of light. tune: how white its heart is. */
  glow: 0,
  /** A spark: bright at the front, with a tail. It points where it flies. */
  spark: 1,
  /** A shock wave. tune: radius at birth, thickness, how ragged it is. */
  wave: 2,
  /** Beams from the middle. tune: how far they turn, how many, how sharp. */
  rays: 3,
  /** A glint with four points. */
  star: 4,
  /**
   * The circle of a vanguard, drawn line by line. tune: how long drawing takes, thickness in pixels, how far it turns.
   */
  seal: 5,
  /** The cut of a blade. tune: how curved, how thick, how long the cut itself takes. */
  slash: 6,
  /** A shield of hexagons. tune: size of a hexagon in pixels, how fast a blow runs through it. */
  shield: 7,
  /** Smoke and dust. The only shape that darkens what is behind it. */
  smoke: 8,
  /** A splinter that tumbles. tune: how fast. */
  shard: 9,
  /** A column of light. tune: how wide its heart is, how fast it rises. */
  pillar: 10,
  /** Fire that eats a card from one side to the other. */
  burn: 11,
  /** One hexagon of a wall, a little taller than wide. tune: when it locks into place, which makes its edge flash. */
  hexagon: 12,
} as const;
export type Shape = keyof typeof SHAPES;

export const VERTEX = `#version 300 es
layout(location = 0) in vec2 corner;
layout(location = 1) in vec4 place;  // middle, half width and half height, in pixels
layout(location = 2) in vec4 look;   // turned by, shape, age from 0 to 1, a number of its own
layout(location = 3) in vec4 tone;   // colour, strength
layout(location = 4) in vec4 tune;
uniform vec2 view;
out vec2 q;
flat out vec2 extent;
flat out vec4 l;
flat out vec4 c;
flat out vec4 k;
void main() {
  float s = sin(look.x), o = cos(look.x);
  vec2 p = corner * place.zw;
  vec2 at = place.xy + vec2(p.x * o - p.y * s, p.x * s + p.y * o);
  gl_Position = vec4(at.x / view.x * 2.0 - 1.0, 1.0 - at.y / view.y * 2.0, 0.0, 1.0);
  q = corner;
  extent = place.zw;
  l = look;
  c = tone;
  k = tune;
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
in vec2 q;
flat in vec2 extent;
flat in vec4 l;
flat in vec4 c;
flat in vec4 k;
out vec4 colour;

const float TURN = 6.2831853;

float hash(float n) { return fract(sin(n * 127.1 + 11.7) * 43758.5453); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float clouds(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.3) * 0.3 + noise(p * 4.3 + 1.9) * 0.15; }
/* Noise around a circle that meets itself again after n steps. */
float around(float x, float n, float seed) {
  float i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(hash(mod(i, n) + seed), hash(mod(i + 1.0, n) + seed), f);
}
float line(float d, float w) { return smoothstep(w, w * 0.3, abs(d)) + 0.3 * exp(-abs(d) / (w * 3.5)); }
vec2 turned(vec2 p, float a) { float s = sin(a), o = cos(a); return vec2(p.x * o - p.y * s, p.x * s + p.y * o); }
float square(vec2 p, float half_) { vec2 d = abs(p); return max(d.x, d.y) - half_; }
/* Where in its cell of the honeycomb a point lies, and which cell that is. */
vec3 honeycomb(vec2 p) {
  const vec2 r = vec2(1.0, 1.7320508);
  vec2 a = mod(p, r) - r * 0.5, b = mod(p - r * 0.5, r) - r * 0.5;
  vec2 g = dot(a, a) < dot(b, b) ? a : b;
  vec2 d = abs(g);
  return vec3(0.5 - max(dot(d, vec2(0.5, 0.8660254)), d.x), p - g);
}

void main() {
  int shape = int(l.y + 0.5);
  float t = l.z, seed = l.w * 61.0, r = length(q);
  float light = 0.0;   // how bright, in its own colour
  float heat = 0.0;    // how much of it is white
  float cover = 0.35;  // how much it hides of what is behind it: light hardly does

  if (shape == 0) {
    float f = max(0.0, 1.0 - r * r);
    light = f * f * f;
    heat = pow(f, 16.0) * k.x;
  } else if (shape == 1) {
    float along = q.x * 0.5 + 0.5;
    float body = max(0.0, 1.0 - abs(q.y) / mix(0.2, 1.0, along));
    light = body * along * along * smoothstep(1.0, 0.88, along);
    heat = light * light * light * 1.6;
  } else if (shape == 2) {
    float R = mix(k.x, 0.94, 1.0 - pow(1.0 - t, 3.2));
    vec2 d = q / max(r, 0.001);
    float n = noise(d * 3.1 + seed + r * 2.0) * 0.6 + noise(d * 9.0 - seed + t * 3.0) * 0.4;
    float e = (r - R) / (k.y * (1.15 - 0.75 * t));
    light = exp(-e * e * 3.0) + 0.32 * smoothstep(R - 0.42, R, r) * step(r, R);
    light *= mix(1.0, 0.15 + 1.6 * n, k.z);
    heat = exp(-e * e * 14.0) * (1.0 - t) * 0.8;
  } else if (shape == 3) {
    float u = atan(q.y, q.x) / TURN + 0.5 + k.x * t;
    float n = k.y;
    /* Beams of all widths, evenly spread: one every step around the circle, and finer ones between them. */
    float wide = around(u * n, n, seed), fine = around(u * n * 2.7 - t * 2.0, n * 2.7, seed + 5.0);
    float comb = 0.5 + 0.5 * cos(u * n * TURN + wide * 4.0);
    float beam = pow(comb * (0.35 + 0.65 * wide), k.z) + 0.5 * pow(fine, k.z + 1.5);
    float reach = 0.6 + 0.4 * around(u * n * 2.0 + t, n * 2.0, seed + 9.0);
    light = beam * 1.7 * pow(max(0.0, 1.0 - r / reach), 1.3) * smoothstep(0.03, 0.22, r);
    heat = light * smoothstep(0.5, 0.0, r) * 0.4;
  } else if (shape == 4) {
    vec2 d = abs(q);
    float points = exp(-d.y * 34.0) * pow(max(0.0, 1.0 - d.x), 3.0) + exp(-d.x * 34.0) * pow(max(0.0, 1.0 - d.y), 3.0);
    float f = max(0.0, 1.0 - r * r);
    light = points + pow(f, 9.0) * 0.5;
    heat = points * points + pow(f, 40.0);
  } else if (shape == 5) {
    float w = k.y / extent.x;
    float u = fract(atan(q.x, -q.y) / TURN + 1.0);
    float drawn = min(1.0, t / max(k.x, 0.001)) * 1.08;
    float turn = k.z * (t + 0.15);
    float tick = abs(fract((u + turn * 0.05) * 60.0) - 0.5) * TURN * r / 60.0;
    vec2 a = turned(q, turn), b = turned(q, -turn * 0.7 + 0.7853982);
    float glyph = line(r - 0.96, w * 1.3) + line(r - 0.845, w) + line(r - 0.592, w * 0.8) + line(r - 0.30, w * 0.7) * 0.6;
    glyph += smoothstep(w * 1.2, w * 0.4, tick) * smoothstep(0.868, 0.876, r) * smoothstep(0.936, 0.928, r) * 0.9;
    glyph += (line(square(a, 0.597), w) + line(square(b, 0.597), w)) * step(r, 0.85);
    float done = smoothstep(drawn, drawn - 0.02, u);
    float tip = smoothstep(0.04, 0.0, abs(u - drawn)) * step(drawn, 1.02);
    glyph *= done + tip * 1.5;
    light = glyph + 0.10 * done * smoothstep(0.97, 0.8, r) * smoothstep(0.2, 0.9, r);
    heat = glyph * tip + glyph * 0.35 * (1.0 - t);
  } else if (shape == 6) {
    float head = min(1.0, t / max(k.z, 0.001));
    head = (1.0 - pow(1.0 - head, 2.0)) * 2.3 - 1.0;
    float taper = max(0.0, 1.0 - q.x * q.x);
    float y = q.y - k.x * (taper - 0.5);
    float w = k.y * pow(taper, 1.3) * (1.0 - 0.6 * smoothstep(k.z, 1.0, t)) + 0.001;
    float e = y / w;
    float edge = e > 0.0 ? exp(-e * e * 9.0) : exp(-e * e * 1.1) * (0.6 + 0.6 * noise(vec2(q.x * 5.0 + seed, e * 3.0)));
    light = edge * smoothstep(head, head - 0.22, q.x) * smoothstep(0.0, 0.12, taper) * 1.5;
    heat = exp(-e * e * 16.0) * light * 1.3;
  } else if (shape == 7) {
    vec3 cell = honeycomb(q * extent / k.x + seed);
    vec2 centre = (cell.yz - seed) * k.x / extent;
    float near = length(centre);
    float blow = exp(-pow((near - t * k.y) * 5.0, 2.0));
    float dome = smoothstep(1.0, 0.97, r);
    float rim = smoothstep(0.72, 1.0, r) * dome;
    float edges = smoothstep(0.10, 0.02, cell.x);
    float flicker = hash(cell.yz) * 0.5 + 0.5;
    light = (edges * (0.28 + 1.5 * blow) + flicker * (0.06 + 0.5 * blow)) * dome * (0.35 + 0.65 * smoothstep(0.0, 0.8, r) + blow) + rim * 0.9 + line(r - 0.965, 1.6 / extent.x) * 0.9;
    heat = edges * blow * 0.8 * dome + rim * rim * 0.25;
  } else if (shape == 8) {
    float n = clouds(q * 1.7 + seed + vec2(0.0, t * 0.7));
    light = smoothstep(0.34, 0.8, n * (1.15 - 0.4 * t)) * pow(max(0.0, 1.0 - r), 1.1) * 1.6;
    cover = 1.0;
  } else if (shape == 9) {
    float swing = cos(seed + t * k.x);
    vec2 p = vec2(q.x / max(0.10, abs(swing)), q.y);
    float d = max(max(-p.y - 0.55 - 0.3 * hash(seed), dot(p, vec2(0.82, 0.5)) - 0.36), dot(p, vec2(-0.86, 0.42)) - 0.38);
    float body = smoothstep(0.04, -0.04, d);
    light = body * (0.35 + 0.75 * abs(swing)) + body * smoothstep(-0.16, 0.0, d) * 0.6;
    heat = body * pow(abs(swing), 12.0) * 0.9;
    cover = 0.7;
  } else if (shape == 10) {
    float x = abs(q.x);
    float up = 0.5 - q.y * 0.5;
    float streaks = noise(vec2(q.x * 7.0 + seed, up * 2.0 - t * k.y)) * 0.6 + noise(vec2(q.x * 19.0 - seed, up * 3.0 - t * k.y * 1.7)) * 0.5;
    float body = exp(-x * x * k.x) * smoothstep(1.0, 0.7, x);
    light = body * (0.35 + 0.9 * streaks) * smoothstep(1.0, 0.25, up) * smoothstep(0.0, 0.04, up);
    heat = exp(-x * x * k.x * 7.0) * (1.0 - up) * 0.7 * light;
  } else if (shape == 11) {
    float n = clouds(q * extent / 17.0 + seed) * 0.34 + (0.5 - q.y * 0.5) * 0.66;
    float at = mix(0.04, 1.02, t);
    float edge = smoothstep(0.055, 0.0, abs(n - at));
    float ember = smoothstep(0.16, 0.0, at - n) * step(n, at) * noise(q * extent / 2.6 + seed) * 0.8;
    vec2 b = smoothstep(1.0, 0.95, abs(q));
    light = (edge * 1.5 + ember) * b.x * b.y;
    heat = edge * edge * edge * 0.9 * b.x * b.y;
    float gone = smoothstep(at + 0.015, at - 0.03, n) * b.x * b.y;
    colour = vec4((c.rgb * light + heat) * c.a, max(gone * 0.94, light * 0.5) * c.a);
    return;
  } else {
    vec2 d = abs(vec2(q.x, q.y * 1.1547));
    float e = max(d.x, dot(d, vec2(0.5, 0.8660254)));
    float inside = smoothstep(0.98, 0.95, e);
    float rim = smoothstep(0.78, 0.96, e) * inside;
    float lock = exp(-pow((t - k.x) * 16.0, 2.0));
    light = rim * (0.75 + 1.5 * lock) + inside * (0.13 + 0.35 * lock) * (0.6 + 0.4 * noise(q * 3.0 + seed));
    heat = rim * lock;
  }
  vec3 rgb = (c.rgb * light + heat) * c.a;
  colour = vec4(rgb, shape == 8 ? min(1.0, light) * c.a : min(1.0, max(rgb.r, max(rgb.g, rgb.b)) * cover));
}`;
