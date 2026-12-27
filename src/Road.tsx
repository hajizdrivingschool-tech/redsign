import { useEffect, useMemo, useRef, useState } from 'react';
import { Category, keep, read, shuffle } from './quiz';
import type { SignModel } from './sign3d';
import { t } from './text';

const farLane = ['trucks', 'car-white', 'motorcycles'];
const nearLane = ['practical', 'small-bus', 'car-blue'];
const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

// All the signs of the site, with the meaning from their own question. The first one is the stop sign
function signsOf(categories: Category[]) {
  const signs = categories.flatMap((c) =>
    c.questions.flatMap((q) => (q.image ? [{ image: q.image, meaning: q.options[q.answer] }] : [])),
  );
  const isStop = (image: string) => Number(image.includes('/124 - '));
  return shuffle(signs).sort((a, b) => isStop(b.image) - isStop(a.image));
}

// The road on the home page: cars go both ways, hills go by, and one sign stands beside it
export function Road({ categories }: { categories: Category[] }) {
  const signs = useMemo(() => signsOf(categories), [categories]);
  const [at, setAt] = useState(0);
  const [back, setBack] = useState(false);
  const [moving, setMoving] = useState(() => read('localStorage', 'dq-moving') !== 'no');
  const [model, setModel] = useState<SignModel | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const shown = useRef(0);

  // The picture is there at once. The 3D sign takes its place only when it comes quickly
  useEffect(() => {
    const net = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (!signs.length || calm() || net?.saveData || (net?.effectiveType && net.effectiveType !== '4g')) return;
    let left = false;
    let made: SignModel | null = null;
    void (async () => {
      try {
        // The page itself comes first
        if (document.readyState !== 'complete')
          await new Promise((done) => window.addEventListener('load', done, { once: true }));
        const since = Date.now();
        // The back of the sign is written with this font
        await import('./fonts.css');
        const { startSign } = await import('./sign3d');
        if (left || !box.current || Date.now() - since > 8000) return;
        made = startSign(box.current, setBack);
        await made.show(signs[shown.current], true);
        if (!left) setModel(made);
      } catch {
        // No 3D on this device: the picture stays
        made?.stop();
        made = null;
      }
    })();
    return () => {
      left = true;
      made?.stop();
      setModel(null);
    };
  }, [signs]);
  useEffect(() => model?.move(moving), [model, moving]);

  if (!signs.length) return null;
  const flip = () => (model ? model.flip() : setBack(!back));
  const another = () => {
    const next = (at + 1) % signs.length;
    shown.current = next;
    setAt(next);
    setBack(false);
    void model?.show(signs[next]).catch(() => {});
  };
  const move = () => {
    keep('localStorage', 'dq-moving', moving ? 'no' : 'yes');
    setMoving(!moving);
  };

  return (
    <>
      <div className={`scene relative h-76 overflow-hidden md:h-88 ${moving ? '' : 'still'}`}>
        <i className="hills far" />
        <i className="hills" />
        <div ref={box} className={`stand ${model ? 'ready' : ''}`}>
          <img src={signs[at].image} alt="" />
        </div>
        <div className="lanes">
          {farLane.map((name) => (
            <img key={name} className="vehicle away" src={`/images/categories/${name}.svg`} alt="" />
          ))}
          <i className="middle" />
          {nearLane.map((name) => (
            <img key={name} className="vehicle" src={`/images/categories/${name}.svg`} alt="" />
          ))}
        </div>
      </div>
      <div className="road">
        <div className="wrap flex flex-wrap items-center gap-2 pt-3 pb-5">
          <p role="status" className="flex-[1_1_100%] font-semibold md:me-2 md:flex-initial">
            {back ? signs[at].meaning : t.guess}
          </p>
          <button type="button" className="chip" onClick={flip}>
            {t.flip}
          </button>
          <button type="button" className="chip" onClick={another}>
            {t.another}
          </button>
          {!calm() && (
            <button type="button" className="chip" onClick={move}>
              {moving ? t.pause : t.play}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
