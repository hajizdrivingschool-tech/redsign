import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Home } from './Home';
import { Quiz } from './Quiz';
import { Category, link, parse } from './quiz';

// Each part has its own address, so the phone's Back button works
export function App({ categories }: { categories: Category[] }) {
  const [place, setPlace] = useState(() => parse(location.hash, categories));
  const homeScroll = useRef(0);
  const moved = useRef(false);

  useEffect(() => {
    const change = () => {
      moved.current = true;
      setPlace(parse(location.hash, categories));
    };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, [categories]);

  useEffect(() => {
    if (place) return;
    const remember = () => (homeScroll.current = window.scrollY);
    window.addEventListener('scroll', remember, { passive: true });
    return () => window.removeEventListener('scroll', remember);
  }, [place]);

  // A new page starts at its heading. Home opens where people left it
  useLayoutEffect(() => {
    if (!moved.current) return;
    window.scrollTo(0, place ? 0 : homeScroll.current);
    document.querySelector('h1')?.focus({ preventScroll: true });
  }, [place]);

  return place ? <Quiz key={link(place)} place={place} /> : <Home categories={categories} />;
}
