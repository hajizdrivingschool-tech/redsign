import {
  AmbientLight,
  CanvasTexture,
  CylinderGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';

type SignInfo = { image: string; meaning: string };
export type SignModel = {
  show: (sign: SignInfo, first?: boolean) => Promise<void>;
  flip: () => void;
  move: (on: boolean) => void;
  stop: () => void;
};
type Frame = [number, number, number, number];
type Drawing = [HTMLCanvasElement, CanvasRenderingContext2D];

const SIZE = 512;
const LAYERS = 9;
const THICK = 0.09;

function picture(src: string) {
  return new Promise<HTMLImageElement>((done, fail) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = fail;
    img.src = src;
  });
}
function canvas(): Drawing {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  return [c, c.getContext('2d')!];
}
// The outline of the sign, filled with one color
function plate(img: HTMLImageElement, box: Frame, color: string): Drawing {
  const [c, x] = canvas();
  x.drawImage(img, ...box);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = color;
  x.fillRect(0, 0, SIZE, SIZE);
  x.globalCompositeOperation = 'source-over';
  return [c, x];
}
// The biggest text whose lines all stay inside the outline
function writeBack(img: HTMLImageElement, box: Frame, text: string) {
  const [c, x] = plate(img, box, '#c9d0d8');
  const alpha = x.getImageData(0, 0, SIZE, SIZE).data;
  const inside = (px: number, py: number) =>
    px >= 0 && py >= 0 && px < SIZE && py < SIZE && alpha[(Math.round(py) * SIZE + Math.round(px)) * 4 + 3] > 200;
  const words = text.split(' ');
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.direction = 'rtl';
  for (let size = 160; size >= 22; size -= 4) {
    x.font = `700 ${size}px 'Noto Kufi Arabic Variable', Tahoma, sans-serif`;
    const high = size * 1.45;
    for (let count = 1; count <= words.length; count++) {
      const lines = Array.from({ length: count }, (_, i) =>
        words.slice(Math.floor((i * words.length) / count), Math.floor(((i + 1) * words.length) / count)).join(' '),
      );
      // The center first, then a little higher or lower, for triangles
      for (const away of [0, 24, -24, 48, -48, 72, -72, 96, -96]) {
        const middle = SIZE / 2 + away;
        const rows = lines.map((line, i) => [line, middle + (i - (count - 1) / 2) * high] as const);
        const fits = rows.every(([line, y]) => {
          const half = x.measureText(line).width / 2 + 26;
          return [-high / 2, high / 2].every((d) => inside(SIZE / 2 - half, y + d) && inside(SIZE / 2 + half, y + d));
        });
        if (!fits) continue;
        x.fillStyle = '#1b2027';
        rows.forEach(([line, y]) => x.fillText(line, SIZE / 2, y));
        return c;
      }
    }
  }
  return c;
}

// Draws the sign in the box. onSide says when the back is in front
export function startSign(box: HTMLElement, onSide: (back: boolean) => void): SignModel {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  box.append(renderer.domElement);
  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 0.1, 50);
  scene.add(new AmbientLight(0xffffff, 2));
  const sun = new DirectionalLight(0xffffff, 1.2);
  sun.position.set(-2, 3, 5);
  scene.add(sun);

  const flat = new PlaneGeometry(2, 2);
  const material = () => new MeshLambertMaterial({ alphaTest: 0.5 });
  const front = new Mesh(flat, material());
  const back = new Mesh(flat, material());
  const rim = material();
  const sign = new Group();
  front.position.z = THICK / 2;
  back.position.z = -THICK / 2;
  back.rotation.y = Math.PI;
  sign.add(front, back);
  // Thin slices of the outline make the edge, so any shape of sign works
  for (let i = 1; i < LAYERS; i++) {
    const slice = new Mesh(flat, rim);
    slice.position.z = -THICK / 2 + (THICK * i) / LAYERS;
    sign.add(slice);
  }
  const post = new Mesh(new CylinderGeometry(0.055, 0.055, 3, 16), new MeshLambertMaterial({ color: 0x8b96a3 }));
  post.position.y = -2.42;
  sign.add(post);
  scene.add(sign);

  let angle = -0.5;
  let target = 0;
  // Half turns so far. An odd number shows the back
  let turned = 0;
  let idle = true;
  let seen = true;
  let frame = 0;
  let last = 0;
  let clock = 0;
  let wanted = 0;
  let gone = false;
  let drag: { x: number; from: number; moved: number } | null = null;
  let swap: { maps: CanvasTexture[]; from: number } | null = null;

  async function load(item: SignInfo) {
    const my = ++wanted;
    const img = await picture(item.image);
    await document.fonts.load("700 40px 'Noto Kufi Arabic Variable'", item.meaning);
    if (gone || my !== wanted) return null;
    const scale = Math.min(SIZE / img.width, SIZE / img.height) * 0.98;
    const w = img.width * scale,
      h = img.height * scale;
    const place: Frame = [(SIZE - w) / 2, SIZE - h, w, h];
    const [face, x] = canvas();
    x.drawImage(img, ...place);
    return [face, writeBack(img, place, item.meaning), plate(img, place, '#ffffff')[0]].map((c) => {
      const t = new CanvasTexture(c);
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    });
  }
  function dress(maps: CanvasTexture[]) {
    [front.material, back.material, rim].forEach((m, i) => {
      m.map?.dispose();
      m.map = maps[i];
      m.needsUpdate = true;
    });
    rim.color.set(0x9aa5b1);
  }

  function draw(now: number) {
    frame = 0;
    const step = Math.min((now - last) / 1000 || 0, 0.05);
    last = now;
    if (idle) clock += step;
    const goal = target + (idle ? Math.sin(clock * 0.9) * 0.28 : 0);
    if (!drag) angle += (goal - angle) * Math.min(1, step * 7);
    // The next sign is put on while the old one shows only its edge
    if (swap && Math.abs(angle - swap.from) >= Math.PI / 2) {
      dress(swap.maps);
      swap = null;
    }
    sign.rotation.y = angle;
    renderer.render(scene, camera);
    if (seen && (idle || drag || swap || Math.abs(goal - angle) > 0.002)) wake();
  }
  function wake() {
    if (!frame && !gone) frame = requestAnimationFrame(draw);
  }
  function tell() {
    onSide(Math.cos(target) < 0);
  }
  function flip() {
    target = ++turned * Math.PI;
    tell();
    wake();
  }
  function resize() {
    const w = box.clientWidth,
      h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // The width of the sign always fits. Its post stands on the bottom edge
    const far = 1.12 / Math.tan((camera.fov * Math.PI) / 360) / camera.aspect;
    camera.position.set(0, 1.12 - 1.12 / camera.aspect, far);
    camera.updateProjectionMatrix();
    wake();
  }

  const el = renderer.domElement;
  el.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, from: angle, moved: 0 };
    el.setPointerCapture(e.pointerId);
    wake();
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag) return;
    drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.x));
    angle = drag.from + (e.clientX - drag.x) * 0.018;
    wake();
  });
  const drop = (e: PointerEvent) => {
    if (!drag) return;
    const tap = drag.moved < 6 && e.type === 'pointerup';
    drag = null;
    if (tap) return flip();
    turned = Math.round(angle / Math.PI);
    target = turned * Math.PI;
    tell();
    wake();
  };
  el.addEventListener('pointerup', drop);
  el.addEventListener('pointercancel', drop);
  const size = new ResizeObserver(resize);
  size.observe(box);
  const eye = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) wake();
  });
  eye.observe(box);

  return {
    async show(item, first) {
      const maps = await load(item);
      if (!maps) return;
      if (first) dress(maps);
      else {
        if (swap) swap.maps.forEach((m) => m.dispose());
        // Always ends on its front side
        turned += Math.cos(target) < 0 ? 1 : 2;
        target = turned * Math.PI;
        swap = { maps, from: angle };
        tell();
      }
      wake();
    },
    flip,
    move(on) {
      idle = on;
      wake();
    },
    stop() {
      gone = true;
      cancelAnimationFrame(frame);
      size.disconnect();
      eye.disconnect();
      [front.material, back.material, rim].forEach((m) => {
        m.map?.dispose();
        m.dispose();
      });
      flat.dispose();
      post.geometry.dispose();
      post.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      el.remove();
    },
  };
}
