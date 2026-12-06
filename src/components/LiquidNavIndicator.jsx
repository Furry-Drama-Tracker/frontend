import { useLayoutEffect, useRef } from 'react';

// The red and green channels encode horizontal and vertical surface normals.
// 50% is flat. Bend the image progressively near each rim.
function lensMap(inset) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="96" preserveAspectRatio="none">
    <linearGradient id="x">
      <stop stop-color="red"/><stop offset="${inset}" stop-color="#800000"/>
      <stop offset="${1 - inset}" stop-color="#800000"/><stop offset="1" stop-color="black"/>
    </linearGradient>
    <linearGradient id="y" x2="0" y2="1">
      <stop stop-color="lime"/><stop offset=".24" stop-color="#008000"/>
      <stop offset=".76" stop-color="#008000"/><stop offset="1" stop-color="black"/>
    </linearGradient>
    <rect width="100%" height="100%" fill="url(#x)"/>
    <rect width="100%" height="100%" fill="url(#y)" style="mix-blend-mode:screen"/>
  </svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

const barMap = lensMap(.04);
const capsuleMap = lensMap(.22);

function Optics() {
  return (
    <svg width="0" height="0" focusable="false" style={{ position: 'absolute' }}>
      <defs>
        <filter id="nav-rim" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feImage href={barMap} preserveAspectRatio="none" result="map" />
          <feDisplacementMap in="SourceGraphic" in2="map" xChannelSelector="R" yChannelSelector="G" scale="20" />
        </filter>
        <filter id="nav-lens" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feImage href={capsuleMap} preserveAspectRatio="none" result="map" />
          <feDisplacementMap in="SourceGraphic" in2="map" xChannelSelector="R" yChannelSelector="G" scale="14" />
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="warm" />
          <feDisplacementMap in="SourceGraphic" in2="map" xChannelSelector="R" yChannelSelector="G" scale="16" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="cool" />
          <feBlend in="warm" in2="cool" mode="screen" />
        </filter>
      </defs>
    </svg>
  );
}

export default function LiquidNavIndicator({ pathname, mobileOpen, moreActive }) {
  const indicator = useRef(null);
  const motion = useRef(null);

  useLayoutEffect(() => {
    const lens = indicator.current;
    const menu = lens.parentElement;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const phone = matchMedia('(max-width: 768px)');
    let frame;
    let last;
    let target;

    function draw() {
      const { position: [x, y, width, height], velocity, vertical } = motion.current;
      const stretch = Math.min(.16, Math.abs(velocity[vertical ? 1 : 0]) / 6500);
      const along = 1 + stretch;
      const across = 1 - stretch * .42;
      lens.style.width = width + 'px';
      lens.style.height = height + 'px';
      lens.style.transform = `translate3d(${x - width / 2}px,${y - height / 2}px,0) scale(${vertical ? across : along},${vertical ? along : across})`;
    }

    function animate(now) {
      const { position, velocity } = motion.current;
      // Bounded integration steps keep the spring stable across dropped frames.
      let elapsed = Math.min(.04, Math.max(0, (now - last) / 1000));
      last = now;
      while (elapsed > 0) {
        const dt = Math.min(elapsed, 1 / 120);
        for (let i = 0; i < target.length; i++) {
          velocity[i] += (450 * (target[i] - position[i]) - 32 * velocity[i]) * dt;
          position[i] += velocity[i] * dt;
        }
        elapsed -= dt;
      }
      const settled = target.every((v, i) => Math.abs(v - position[i]) < .1 && Math.abs(velocity[i]) < 1);
      if (settled) {
        motion.current.position = target.slice();
        velocity.fill(0);
      }
      draw();
      frame = settled ? null : requestAnimationFrame(animate);
    }

    function measure() {
      const vertical = phone.matches;
      const link = moreActive
        ? menu.querySelector(vertical ? '.mobile-more-toggle > button' : '.desktop-more-btn')
        : menu.querySelector(':scope > li > a[aria-current="page"]');
      if (!link) {
        lens.style.opacity = '0';
        cancelAnimationFrame(frame);
        frame = null;
        motion.current = null;
        return;
      }
      const box = link.getBoundingClientRect();
      const origin = menu.getBoundingClientRect();
      target = [
        box.left - origin.left - menu.clientLeft + menu.scrollLeft + box.width / 2,
        box.top - origin.top - menu.clientTop + menu.scrollTop + box.height / 2,
        box.width, Math.max(40, box.height),
      ];
      lens.style.opacity = '1';
      if (!motion.current || vertical !== motion.current.vertical || reduced.matches || (vertical && !mobileOpen)) {
        cancelAnimationFrame(frame);
        frame = null;
        motion.current = { position: target.slice(), velocity: [0, 0, 0, 0], vertical };
        draw();
      } else if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(animate);
      }
    }

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(menu);
    for (const item of menu.children) {
      if (item !== lens) observer.observe(item);
    }
    reduced.addEventListener('change', measure);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      reduced.removeEventListener('change', measure);
    };
  }, [pathname, mobileOpen, moreActive]);

  return <li ref={indicator} className="liquid-indicator" aria-hidden="true"><Optics /></li>;
}
