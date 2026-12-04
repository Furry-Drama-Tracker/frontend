import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { assetUrl } from '../utils/apiBase';
import useMediaQuery from '../hooks/useMediaQuery';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronLeft, faChevronRight, faArrowDown, faArrowUpRightFromSquare, faPause, faPlay } from '@fortawesome/free-solid-svg-icons';
import axios from 'axios';

/** 机械计数式数字滚动：每一位是一列 0-9 竖条，滚到目标刻度，位与位错峰 */
const DigitRoll = ({ value, reduced, delay = 0, duration = 720 }) => {
  const target = Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
  const text = target.toLocaleString();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (reduced) return undefined;
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, [reduced, target]);

  const digits = text.split('');
  const digitPositions = digits.map((ch, i) => (/\d/.test(ch) ? i : -1)).filter((i) => i >= 0);
  const orderByIndex = new Map(
    digitPositions.map((charIndex, p2) => [charIndex, digitPositions.length - 1 - p2])
  );

  return (
    <span className="odometer" aria-label={text}>
      {digits.map((ch, i) => {
        if (!/\d/.test(ch)) {
          return <span key={'sep-' + i} className="odometer-sep" aria-hidden="true">{ch}</span>;
        }
        const digit = Number(ch);
        const order = orderByIndex.get(i) || 0;
        return (
          <span key={'d-' + i} className="odometer-digit" aria-hidden="true">
            <span
              className="odometer-strip"
              style={{
                transform: 'translateY(' + ((ready || reduced) ? -digit * 10 : 0) + '%)',
                transitionDuration: reduced ? '0ms' : duration + 'ms',
                transitionDelay: reduced ? '0ms' : (delay + order * 70) + 'ms',
              }}
            >
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <span key={n}>{n}</span>)}
            </span>
          </span>
        );
      })}
    </span>
  );
};

const slideDuration = 7500;

const BannerCarousel = React.memo(({ guest, bannerImages, welcomeTitle, welcomeSubtitle, siteStats, t, getLocalizedTitle, getLocalizedSubtitle, onBrowseClick }) => {
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [playing, setPlaying] = useState(!reduced);
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(true);
  const [slide, setSlide] = useState(0);
  const [direction, setDirection] = useState(1);
  const stage = useRef(null);
  const scene = useRef(null);
  const [welcomeImage, setWelcomeImage] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    axios.get('/api/banners/welcome', { signal: controller.signal })
      .then(res => setWelcomeImage(res.data.image || ''))
      .catch(() => {});
    return () => controller.abort();
  }, []);
  const track = useRef(null);
  const touch = useRef(null);
  const count = bannerImages.length + 1;
  const current = slide % count;
  const running = count > 1 && playing && !hovered && visible;
  const greeting = welcomeTitle.match(/^(欢迎来到|Welcome to\s+)(.+)$/i);

  useEffect(() => {
    const rail = track.current;
    if (!rail || rail.scrollWidth <= rail.clientWidth) return;
    const marker = rail.querySelector('[aria-current]');
    rail.scrollLeft = marker.offsetLeft - (rail.clientWidth - marker.offsetWidth) / 2;
  }, [current, count]);

  useEffect(() => {
    if (reduced) setPlaying(false);
  }, [reduced]);

  useEffect(() => {
    let onScreen = true;
    const update = () => setVisible(onScreen && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      update();
    });
    observer.observe(stage.current);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => {
      setDirection(1);
      setSlide((current + 1) % count);
    }, slideDuration);
    return () => clearTimeout(id);
  }, [running, count, current]);

  const select = (index) => {
    setDirection(index < current ? -1 : 1);
    setSlide((index + count) % count);
  };

  const panScene = (event) => {
    if (!scene.current || current !== 0 || reduced || event.pointerType !== 'mouse') return;
    const rect = stage.current.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    scene.current.style.translate = (1 - 2 * x) + '% 0';
  };

  const onTouchEnd = (event) => {
    if (!touch.current) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - touch.current.clientX;
    const dy = end.clientY - touch.current.clientY;
    touch.current = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      select(current + (dx < 0 ? 1 : -1));
    }
  };

  const dot = (index, title) => (
    <button key={index} type="button" onClick={() => select(index)}
      className="bc-dot" aria-label={title || String(index + 1)}
      aria-current={index === current ? 'true' : undefined}
    />
  );

  return (
    <section ref={stage} className="bc-wrap" aria-label={t('home.slides')}
      style={{ '--direction': direction, '--duration': slideDuration + 'ms' }}
      data-running={running}
      onPointerMove={panScene}
      onPointerLeave={() => { if (scene.current) scene.current.style.translate = ''; }}
      onFocus={(e) => {
        if (e.target.matches(':focus-visible') && !e.target.classList.contains('bc-play')) {
          setPlaying(false);
        }
      }}
    >
      {welcomeImage && current === 0 && (
        <img ref={scene} className="bc-scene" src={assetUrl(welcomeImage)} alt=""
          fetchPriority="high" decoding="async" onError={() => setWelcomeImage('')} />
      )}
      <div className="bc-stage" aria-live={running ? 'off' : 'polite'}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHovered(true); }}
        onPointerLeave={() => setHovered(false)}
        onTouchStart={e => { touch.current = e.touches.length === 1 ? e.touches[0] : null; }}
        onTouchEnd={onTouchEnd}
        onTouchCancel={() => { touch.current = null; }}
      >
        <div className="bc-welcome" aria-hidden={current !== 0} inert={current !== 0}>
          <div>
            <h1 className="bc-welcome-title">
              {greeting ? <><span className="bc-greeting">{greeting[1]}</span>{greeting[2]}</> : welcomeTitle}
            </h1>
            <p className="bc-welcome-sub">{welcomeSubtitle}</p>
            {guest && <Link className="bc-register" to="/register">{t('home.registerToTrack')} <FontAwesomeIcon icon={faChevronRight} aria-hidden="true" /></Link>}
          </div>
          {siteStats && (
            <dl className="bc-stats">
              {['users', 'episodes', 'online'].map((key, idx) => (
                <div className="bc-stat" key={key}>
                  <dt>{t(['home.statUsers', 'home.statEpisodes', 'home.statOnline'][idx])}</dt>
                  <dd><DigitRoll value={siteStats[key]} reduced={reduced} delay={idx * 90} /></dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        {bannerImages.map((banner, idx) => {
          const distance = Math.abs(current - (idx + 1));
          if (distance > 1 && distance !== count - 1) return null;
          const active = current === idx + 1;
          const title = getLocalizedTitle(banner);
          const external = banner.link && !banner.link.startsWith('/');
          const Slide = !banner.link ? 'div' : external ? 'a' : Link;
          const linkProps = !banner.link ? {} : external
            ? { href: banner.link, target: '_blank', rel: 'noopener noreferrer' }
            : { to: banner.link };
          return (
            <Slide {...linkProps} key={banner._id || idx} aria-hidden={!active} inert={!active}
              className={active ? 'bc-slide bc-slide--active' : 'bc-slide'}>
              <img className="bc-img" src={assetUrl(banner.image)} alt={title}
                fetchPriority={active ? 'high' : 'low'} decoding="async" />
              <div className="bc-info">
                <h2 className="bc-info-title">{title}
                  {banner.link && <FontAwesomeIcon icon={external ? faArrowUpRightFromSquare : faChevronRight} aria-hidden="true" />}
                </h2>
                {banner.subtitle && <p className="bc-info-sub">{getLocalizedSubtitle(banner)}</p>}
              </div>
            </Slide>
          );
        })}
      </div>

      <div className="bc-controls">
        <button type="button" className="bc-browse" onClick={() => onBrowseClick(reduced)}>
          {t(guest && current === 0 ? 'home.guestBrowse' : 'home.browseShows')} <FontAwesomeIcon icon={faArrowDown} aria-hidden="true" />
        </button>
        {count > 1 && (
          <div className="bc-transport">
            <button type="button" className="bc-play" aria-label={t(playing ? 'home.pauseSlides' : 'home.playSlides')}
              onClick={() => setPlaying(!playing)}>
              <FontAwesomeIcon icon={playing ? faPause : faPlay} aria-hidden="true" />
            </button>
            <div ref={track} className="bc-track">
              {dot(0, welcomeTitle)}
              <div className="bc-dots">
                {bannerImages.map((banner, idx) => dot(idx + 1, getLocalizedTitle(banner)))}
              </div>
            </div>
            <button type="button" className="bc-nav bc-nav-prev" onClick={() => select(current - 1)} aria-label={t('nav.previous')}>
              <FontAwesomeIcon icon={faChevronLeft} aria-hidden="true" />
            </button>
            <button type="button" className="bc-nav bc-nav-next" onClick={() => select(current + 1)} aria-label={t('nav.next')}>
              <FontAwesomeIcon icon={faChevronRight} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
});

export default BannerCarousel;
