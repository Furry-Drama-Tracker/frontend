import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import API from '../utils/apiEndpoints';
import { assetUrl } from '../utils/apiBase';
import { EpisodeCardSkeletonFixed as EpisodeCardSkeleton } from './Skeleton';
import { useI18n } from '../contexts/I18nContext';
import { useAuth } from '../contexts/AuthContext';
import { useSiteSettings } from '../contexts/SiteSettingsContext';
import useTranslation from '../hooks/useTranslation';
import '../styles/home.css';
import BannerCarousel from './BannerCarousel';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronLeft, faChevronRight, faPlay, faStar, faWandMagicSparkles } from '@fortawesome/free-solid-svg-icons';
import EmptyState from './EmptyState';
import EpisodeFilters, { EpisodeSort } from './EpisodeFilters';
import TagCloud from './TagCloud';
import EpisodeCard from './EpisodeCard';
import TransitionLink from './TransitionLink';

function EpisodeShelf({ title, children }) {
  const { t } = useI18n();
  const track = useRef(null);
  const [edges, setEdges] = useState({ previous: false, next: false });
  const count = React.Children.count(children);

  useEffect(() => {
    const el = track.current;
    const update = () => {
      const previous = el.scrollLeft > 1;
      const next = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
      setEdges(old => old.previous === previous && old.next === next ? old : { previous, next });
    };
    const observer = new ResizeObserver(update);
    observer.observe(el);
    el.addEventListener('scroll', update);
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', update);
    };
  }, [count]);

  function move(direction) {
    const el = track.current;
    const step = el.firstElementChild.offsetWidth + parseFloat(getComputedStyle(el).columnGap);
    el.scrollBy({ left: direction * step });
  }

  return (
    <section className="episode-shelf" aria-label={title}>
      <div className="shelf-heading">
        <h2>{title}</h2>
        {(edges.previous || edges.next) && (
          <div>
            <button type="button" disabled={!edges.previous} aria-label={t('nav.previous')} onClick={() => move(-1)}>
              <FontAwesomeIcon icon={faChevronLeft} aria-hidden="true" />
            </button>
            <button type="button" disabled={!edges.next} aria-label={t('nav.next')} onClick={() => move(1)}>
              <FontAwesomeIcon icon={faChevronRight} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      <div className="shelf-track" ref={track}>{children}</div>
    </section>
  );
}

const Home = () => {
  const { t } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { getLocalizedTitle, getLocalizedSubtitle, getLocalizedName, getLocalizedDescription, getLocalizedContent } = useTranslation();
  const { settings: siteSettingsData, loading: siteSettingsLoading } = useSiteSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const [episodes, setEpisodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [banners, setBanners] = useState([]);
  const [siteStats, setSiteStats] = useState(null);
  const [skeletonFading, setSkeletonFading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [recommendations, setRecommendations] = useState([]);
  const [recLoading, setRecLoading] = useState(false);
  const [continueWatching, setContinueWatching] = useState([]);
  const [cwLoading, setCwLoading] = useState(false);

  const filters = React.useMemo(() => ({
    category: searchParams.get('category') || '',
    sort: searchParams.get('sort') || 'latest',
    status: searchParams.get('status') || '',
    tag: searchParams.get('tag') || '',
    rating: searchParams.get('rating') || '',
    year: searchParams.get('year') || '',
  }), [searchParams]);
  const sortOrder = searchParams.get('order') || 'desc';

  const categoriesRef = useRef(null);

  const searchQuery = searchParams.get('search') || '';

  const highlightText = (text, query) => {
    if (!query || !text) return text;
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === query.toLowerCase()
        ? <mark key={i} style={{background:'var(--primary)',color:'var(--btn-text)',padding:'0 2px',borderRadius:'2px'}}>{part}</mark>
        : part
    );
  };

  const scrollRestoredRef = useRef(false);
  const loadMoreRef = useRef(null);
  const catalogRequest = useRef(null);

  const welcomeTitle = siteSettingsLoading ? '' : (getLocalizedContent(siteSettingsData || {}, 'welcomeTitle') || t('home.welcomeTitle'));
  const welcomeSubtitle = siteSettingsLoading ? '' : (getLocalizedContent(siteSettingsData || {}, 'welcomeSubtitle') || t('home.welcomeSubtitle'));

  useEffect(() => {
    if (!loading && !scrollRestoredRef.current) {
      const saved = sessionStorage.getItem('home_scroll_pos');
      if (saved) {
        requestAnimationFrame(() => {
          window.scrollTo(0, parseInt(saved, 10));
        });
      }
      scrollRestoredRef.current = true;
    }
  }, [loading]);

  useEffect(() => {
    let timer = null;
    const handleScroll = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        sessionStorage.setItem('home_scroll_pos', String(window.scrollY));
      }, 100);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (timer) clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    axios.get('/api/categories').then(res => setCategories(res.data)).catch(() => {});
    axios.get('/api/banners').then(res => setBanners(res.data)).catch(() => {});
    axios.get('/api/site-stats')
      .then(res => {
        const d = res.data || {};
        setSiteStats({
          users: Number(d.users) || 0,
          episodes: Number(d.episodes) || 0,
          online: Number(d.online) || 0,
        });
      })
      .catch(() => setSiteStats({ users: 0, episodes: 0, online: 0 }));
  }, []);

  useEffect(() => {
    if (!user) {
      setRecommendations([]);
      setContinueWatching([]);
      return;
    }
    setRecLoading(true);
    setCwLoading(true);
    axios.get(API.STATS.RECOMMENDATIONS('personalized'))
      .then(res => setRecommendations(res.data))
      .catch(() => setRecommendations([]))
      .finally(() => setRecLoading(false));
    axios.get('/api/histories/continue-watching')
      .then(res => setContinueWatching((res.data || []).filter(item => item.episodeId)))
      .catch(() => setContinueWatching([]))
      .finally(() => setCwLoading(false));
  }, [user]);

  useEffect(() => {
    const request = new AbortController();
    catalogRequest.current = request;
    setLoading(true);
    setLoadingMore(false);
    setPage(1);
    const params = new URLSearchParams();
    if (searchQuery) params.set('search', searchQuery);
    if (filters.category) params.set('category', filters.category);
    if (filters.sort) params.set('sort', filters.sort);
    if (filters.status) params.set('status', filters.status);
    if (filters.tag) params.set('tag', filters.tag);
    if (filters.rating) params.set('minRating', filters.rating);
    if (filters.year) params.set('year', filters.year);
    if (sortOrder) params.set('order', sortOrder);
    params.set('page', '1');
    params.set('limit', '24');

    axios.get(`${API.EPISODES}?${params.toString()}`, { signal: request.signal })
      .then(res => {
        if (request.signal.aborted) return;
        const data = res.data;
        if (data.episodes) {
          setEpisodes(data.episodes);
          setTotal(data.total || 0);
          setHasMore(data.episodes.length < (data.total || 0));
        } else if (Array.isArray(data)) {
          setEpisodes(data);
          setTotal(data.length);
          setHasMore(false);
        }
      })
      .catch(() => {
        if (request.signal.aborted) return;
        setEpisodes([]);
        setTotal(0);
        setHasMore(false);
      })
      .finally(() => { if (!request.signal.aborted) setLoading(false); });
    return () => request.abort();
  }, [searchQuery, filters, sortOrder]);

  const loadMore = useCallback(() => {
    if (loading || loadingMore || !hasMore) return;
    const { signal } = catalogRequest.current;
    setLoadingMore(true);
    const nextPage = page + 1;
    const params = new URLSearchParams();
    if (searchQuery) params.set('search', searchQuery);
    if (filters.category) params.set('category', filters.category);
    if (filters.sort) params.set('sort', filters.sort);
    if (filters.status) params.set('status', filters.status);
    if (filters.tag) params.set('tag', filters.tag);
    if (filters.rating) params.set('minRating', filters.rating);
    if (filters.year) params.set('year', filters.year);
    if (sortOrder) params.set('order', sortOrder);
    params.set('page', String(nextPage));
    params.set('limit', '24');

    axios.get(`${API.EPISODES}?${params.toString()}`, { signal })
      .then(res => {
        if (signal.aborted) return;
        const data = res.data;
        if (data.episodes) {
          setEpisodes(prev => [...prev, ...data.episodes]);
          setTotal(data.total || 0);
          setHasMore(data.episodes.length >= 24);
        }
        setPage(nextPage);
      })
      .catch(() => {
        if (!signal.aborted) setHasMore(false);
      })
      .finally(() => { if (!signal.aborted) setLoadingMore(false); });
  }, [page, loading, loadingMore, hasMore, searchQuery, filters, sortOrder]);

  // IntersectionObserver 自动加载更多
  useEffect(() => {
    if (!loadMoreRef.current || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          loadMore();
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, loadMore]);

  const handleFilterChange = useCallback((key, value) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    setSearchParams(newParams);
  }, [searchParams, setSearchParams]);

  const handleSortClick = useCallback((sortValue) => {
    if (filters.sort === sortValue) {
      const newOrder = sortOrder === 'desc' ? 'asc' : 'desc';
      const newParams = new URLSearchParams(searchParams);
      newParams.set('order', newOrder);
      setSearchParams(newParams);
    } else {
      const newParams = new URLSearchParams(searchParams);
      newParams.set('sort', sortValue);
      newParams.set('order', 'desc');
      setSearchParams(newParams);
    }
  }, [filters.sort, sortOrder, searchParams, setSearchParams]);

  const handleTagClick = useCallback((tag) => {
    // 点一下选中，再点一下取消
    const next = filters.tag === tag ? '' : tag;
    handleFilterChange('tag', next);
  }, [handleFilterChange, filters.tag]);

  // 是否存在生效中的筛选/搜索（用于空状态文案与「清空筛选」按钮）
  const hasActiveFilter = Boolean(
    searchQuery || filters.category || filters.status || filters.tag || filters.rating || filters.year
  );

  const resetFilters = useCallback(() => {
    setSearchParams(new URLSearchParams());
  }, [setSearchParams]);

  // 骨架屏与内容交叉淡入：内容出现后让骨架屏再淡出 190ms
  useEffect(() => {
    let hide;
    const show = setTimeout(() => setSkeletonFading(!loading), 0);
    if (!loading) hide = setTimeout(() => setSkeletonFading(false), 190);
    return () => {
      clearTimeout(show);
      if (hide) clearTimeout(hide);
    };
  }, [loading]);

  return (
    <div className="catalog-home">
      <BannerCarousel
        guest={!user}
        bannerImages={banners}
        welcomeTitle={welcomeTitle}
        welcomeSubtitle={welcomeSubtitle}
        siteStats={siteStats}
        t={t}
        getLocalizedTitle={getLocalizedTitle}
        getLocalizedSubtitle={getLocalizedSubtitle}
        onBrowseClick={(reduced) => {
          categoriesRef.current?.focus({ preventScroll: true });
          categoriesRef.current?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' });
        }}
      />
      {user && (
        <div className="personal-shelves" aria-busy={cwLoading || recLoading}>
          {continueWatching.length > 0 && (
            <EpisodeShelf title={t('home.continueWatching')}>
              {continueWatching.map(item => {
                const ep = item.episodeId;
                const watched = item.watchedEpisodes.length;
                const count = ep.totalEpisodes > 0
                  ? t('home.watchedCount', { n: watched, total: ep.totalEpisodes })
                  : t('home.watchedCountUnknown', { n: watched });
                return (
                  <TransitionLink className="shelf-card shelf-resume" key={item._id} to={`/episode/${ep._id}`}>
                    <img src={assetUrl(ep.coverImage)} alt="" loading="lazy" decoding="async" />
                    <div className="shelf-copy">
                      <strong>{getLocalizedTitle(ep)}</strong>
                      <span>{count}</span>
                      {ep.totalEpisodes > 0 && (
                        <progress value={watched} max={ep.totalEpisodes} aria-label={count} />
                      )}
                      <span className="shelf-play">
                        <FontAwesomeIcon icon={faPlay} aria-hidden="true" />
                        {item.lastWatchedEpisodeNumber
                          ? t('home.continueFromEp', { n: item.lastWatchedEpisodeNumber })
                          : t('home.continueWatching')}
                      </span>
                    </div>
                  </TransitionLink>
                );
              })}
            </EpisodeShelf>
          )}
          <EpisodeShelf title={t('home.guessYouLike')}>
            {recLoading ? (
              <div className="shelf-placeholder" aria-hidden="true" />
            ) : recommendations.length > 0 ? recommendations.map(rec => (
              <TransitionLink className="shelf-card" key={rec._id} to={`/episode/${rec._id}`}>
                <img src={assetUrl(rec.coverImage)} alt="" loading="lazy" decoding="async" />
                <div className="shelf-copy">
                  <strong>{getLocalizedTitle(rec)}</strong>
                  {rec.averageRating > 0 && (
                    <span className="shelf-rating">
                      <FontAwesomeIcon icon={faStar} aria-hidden="true" /> {rec.averageRating.toFixed(1)}
                    </span>
                  )}
                  {rec.reason && (
                    <span className="shelf-reason">
                      {rec.reason === 'becauseYouFollow'
                        ? t('home.becauseYouFollow', { name: rec.reasonName })
                        : rec.reason === 'popularInCategory'
                          ? t('home.popularInCategory')
                          : t('home.similarUsersLiked')}
                    </span>
                  )}
                </div>
              </TransitionLink>
            )) : <div className="shelf-empty">{t('home.noRecommendations')}</div>}
          </EpisodeShelf>
        </div>
      )}

      <section className="catalog-tools" ref={categoriesRef} tabIndex={-1} aria-label={t('home.discover')}>
        <EpisodeFilters
          filters={filters}
          onFilterChange={handleFilterChange}
          categories={categories}
          t={t}
          getLocalizedName={getLocalizedName}
        />
        <TagCloud selectedTag={filters.tag} onTagClick={handleTagClick} />
      </section>

      <div className="catalog-toolbar">
        <EpisodeSort filters={filters} t={t} onSortClick={handleSortClick} sortOrder={sortOrder} />
        {!user && (
          <button type="button" className="catalog-recommendation-invite" onClick={() => navigate('/login')}>
            <FontAwesomeIcon icon={faWandMagicSparkles} aria-hidden="true" /> {t('home.loginForRecommendations')}
          </button>
        )}
      </div>

      {searchQuery && (
        <div style={{ marginBottom: '16px', fontSize: '14px', color: 'var(--text-secondary)' }}>
          {t('home.searchResult', { query: searchQuery, count: total })}
        </div>
      )}

      <div className="episode-grid-stack" aria-busy={loading ? 'true' : 'false'}>
        {(loading || skeletonFading) && (
          <div className={`stack-layer${loading ? '' : ' grid-leaving'}`} aria-hidden={!loading ? 'true' : undefined}>
            <div className="episode-grid episode-grid--loading">
              {Array.from({ length: 8 }, (_, i) => (
                <EpisodeCardSkeleton key={i} />
              ))}
            </div>
          </div>
        )}
        {!loading && (
          <div className="stack-layer grid-enter">
            {episodes.length === 0 ? (
              <EmptyState
                variant="film"
                title={t('home.noResults')}
                description={hasActiveFilter ? t('home.emptyFilterHint') : t('home.emptyLibraryHint')}
                action={hasActiveFilter ? (
                  <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                    {t('home.clearFilters')}
                  </button>
                ) : null}
              />
            ) : (
              <div className="episode-grid">
                {episodes.map(episode => (
                  <EpisodeCard
                    key={episode._id}
                    episode={episode}
                    highlightQuery={searchQuery}
                    t={t}
                    getLocalizedTitle={getLocalizedTitle}
                    getLocalizedDescription={getLocalizedDescription}
                    onTagClick={handleTagClick}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {hasMore && !loading && episodes.length > 0 && (
        <div style={{ textAlign: 'center', padding: '24px' }}>
          <div ref={loadMoreRef} style={{ height: '1px' }} />
          <button
            onClick={loadMore}
            disabled={loadingMore}
            style={{
              padding: '10px 32px',
              borderRadius: '8px',
              background: 'var(--btn-gradient)',
              color: 'var(--btn-text)',
              border: 'none',
              cursor: loadingMore ? 'wait' : 'pointer',
              fontSize: '14px',
              fontWeight: 500,
              opacity: loadingMore ? 0.7 : 1,
            }}
          >
            {loadingMore ? t('common.loading') : t('home.loadMore')}
          </button>
        </div>
      )}
    </div>
  );
};

export default Home;
