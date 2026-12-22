import { SKY_VERTEX, SKY_FRAGMENT } from './ditherShader';
import { sphereLayout, sphereRect } from './heroSphere';

function createPass(
  gl: WebGL2RenderingContext,
  vertex: string,
  fragment: string,
) {
  const program = gl.createProgram();
  if (!program) throw new Error('WebGL program unavailable');

  function attach(type: number, source: string) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('WebGL shader unavailable');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(
        gl.getShaderInfoLog(shader) ?? 'Shader compilation failed',
      );
    }
  }

  try {
    attach(gl.VERTEX_SHADER, vertex);
    attach(gl.FRAGMENT_SHADER, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) ?? 'WebGL link failed');
    }
  } catch (error) {
    gl.deleteProgram(program);
    throw error;
  }

  const location = (name: string) => gl.getUniformLocation(program, name);
  return {
    program,
    sphere: location('uSphere'),
    hover: location('uHover'),
    pulse: location('uPulse'),
    fieldPointer: location('uFieldPointer'),
    paper: location('uPaper'),
    accent: location('uAccent'),
    hot: location('uHot'),
    time: location('uTime'),
    scroll: location('uScroll'),
    entrance: location('uEntrance'),
    pointer: location('uPointer'),
    resolution: location('uResolution'),
  };
}

function readColor(style: CSSStyleDeclaration, name: string) {
  const value = parseInt(style.getPropertyValue(name).trim().slice(1), 16);
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

export interface SceneMotion {
  time: number;
  x: number;
  y: number;
  fieldX: number;
  fieldY: number;
  fieldStrength: number;
  pullX: number;
  pullY: number;
  scroll: number;
  hover: number;
  pulse: number;
  entrance: number;
}

export function createRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
  });
  if (!gl) return;

  let layout = sphereLayout(0, 0);
  let sceneHeight = 1;
  const scene = createPass(gl, SKY_VERTEX, SKY_FRAGMENT);
  gl.useProgram(scene.program);

  return {
    applyTheme() {
      const style = getComputedStyle(document.documentElement);
      gl.uniform3fv(scene.paper, readColor(style, '--color-surface-950'));
      gl.uniform3fv(scene.accent, readColor(style, '--color-primary-500'));
      gl.uniform3fv(scene.hot, readColor(style, '--color-surface-50'));
    },
    resize() {
      const { clientWidth: width, clientHeight: height } = canvas;
      const pixel = Math.max(width < 640 ? 1.5 : 2, width / 1100, height / 720);
      canvas.width = Math.round(width / pixel);
      canvas.height = Math.round(height / pixel);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(scene.resolution, canvas.width, canvas.height);
      layout = sphereLayout(width, height);
      sceneHeight = Math.max(1, height);
      return sphereRect(layout, width, height);
    },
    draw(motion: SceneMotion) {
      gl.uniform1f(scene.time, motion.time);
      gl.uniform1f(scene.scroll, motion.scroll);
      gl.uniform1f(scene.entrance, motion.entrance);
      gl.uniform2f(scene.pointer, motion.x, motion.y);
      gl.uniform3f(
        scene.fieldPointer,
        motion.fieldX,
        motion.fieldY,
        motion.fieldStrength,
      );
      gl.uniform3f(
        scene.sphere,
        layout.centerX + motion.pullX / sceneHeight,
        layout.centerY - motion.pullY / sceneHeight,
        layout.radius,
      );
      gl.uniform1f(scene.hover, motion.hover);
      gl.uniform1f(scene.pulse, motion.pulse);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() {
      gl.deleteProgram(scene.program);
    },
  };
}
