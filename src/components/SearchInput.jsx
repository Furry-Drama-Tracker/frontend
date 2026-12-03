import React, { useState, useEffect, useRef, useCallback, useId } from 'react';
import axios from 'axios';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useI18n } from '../contexts/I18nContext';
import { assetUrl } from '../utils/apiBase';
import useTranslation from '../hooks/useTranslation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMagnifyingGlass, faStar } from '@fortawesome/free-solid-svg-icons';

const SearchInput = () => {
  const { t } = useI18n();
  const { getLocalizedTitle } = useTranslation();
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const [query, setQuery] = useState(search);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const suggestionsRef = useRef(null);
  const listId = useId();
  const debounceTimer = useRef(null);
  const abortControllerRef = useRef(null);
  const expanded = showSuggestions && suggestions.length > 0 && debouncedQuery === query;

  useEffect(() => {
    setQuery(search);
    setShowSuggestions(false);
  }, [search]);

  const submitSearch = () => {
    const next = new URLSearchParams(params);
    if (query.trim()) next.set('search', query.trim());
    else next.delete('search');
    setParams(next);
    setShowSuggestions(false);
  };

  useEffect(() => {
    if (expanded && activeIndex >= 0) {
      suggestionsRef.current?.children[activeIndex]?.scrollIntoView({ block: 'nearest' });
    }
  }, [expanded, activeIndex]);

  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => { if (debounceTimer.current) clearTimeout(debounceTimer.current); };
  }, [query]);

  useEffect(() => {
    setSuggestions([]);
    if (!debouncedQuery.trim()) return;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;
    axios.get(`/api/episodes/search?q=${encodeURIComponent(debouncedQuery)}&limit=10`, {
      signal: controller.signal
    })
      .then(res => {
        const data = res.data;
        const list = Array.isArray(data) ? data : (data.episodes || data.results || []);
        setSuggestions(list.slice(0, 10));
        setActiveIndex(-1);
      })
      .catch((err) => {
        if (axios.isCancel(err) || err.name === 'AbortError' || err.code === 'ERR_CANCELED') return;
        setSuggestions([]);
      });
    return () => { controller.abort(); };
  }, [debouncedQuery]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(e.target) &&
          inputRef.current && !inputRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = useCallback((episode) => {
    navigate(`/episode/${episode._id}`);
    setQuery('');
    setShowSuggestions(false);
    setSuggestions([]);
  }, [navigate]);

  const handleKeyDown = (e) => {
    // 输入法正在确认候选字时，Enter 应交给输入法。
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (!expanded) {
      if (e.key === 'Enter' && (query.trim() || search)) submitSearch();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(prev => prev < suggestions.length - 1 ? prev + 1 : 0);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(prev => prev > 0 ? prev - 1 : suggestions.length - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && activeIndex < suggestions.length) {
        handleSelect(suggestions[activeIndex]);
      } else if (query.trim()) {
        submitSearch();
      }
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
      setActiveIndex(-1);
    }
  };

  const highlightText = (text, highlight) => {
    if (!highlight.trim()) return text;
    const regex = new RegExp(`(${highlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, i) =>
      i % 2 === 1 ? (
        <mark key={i} style={{ background: 'var(--primary-bg)', color: 'var(--primary)', padding: '0 2px', borderRadius: '2px' }}>{part}</mark>
      ) : part
    );
  };

  return (
    <div className="catalog-search">
      <FontAwesomeIcon icon={faMagnifyingGlass} className="catalog-search-icon" aria-hidden="true" />
      <input
        ref={inputRef}
        type="text"
        className="catalog-search-input"
        role="combobox"
        aria-label={t('home.searchPlaceholder')}
        aria-expanded={expanded}
        aria-autocomplete="list"
        aria-controls={expanded ? listId : undefined}
        aria-activedescendant={expanded && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
        autoComplete="off"
        placeholder={t('home.searchPlaceholder')}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          if (e.target.value.trim()) {
            setShowSuggestions(true);
          }
        }}
        onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
        onKeyDown={handleKeyDown}
      />
      {expanded && (
        <div ref={suggestionsRef} id={listId} role="listbox" aria-label={t('home.searchPlaceholder')} className="catalog-search-results">
          {suggestions.map((episode, index) => (
            <div
              key={episode._id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              className="catalog-search-option"
              onClick={() => handleSelect(episode)}
              onMouseEnter={() => setActiveIndex(index)}
            >
              {episode.coverImage && (
                <img src={assetUrl(episode.coverImage)} alt="" style={{
                  width: '36px', height: '48px', borderRadius: '4px',
                  objectFit: 'cover', flexShrink: 0
                }} />
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 500, fontSize: '14px', color: 'var(--foreground)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {highlightText(getLocalizedTitle(episode) || '', query)}
                </div>
                {episode.category && (
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{episode.category}</span>
                )}
              </div>
              {episode.rating && (
                <span style={{ fontSize: '12px', color: 'var(--warning-text)', flexShrink: 0 }}><FontAwesomeIcon icon={faStar} aria-hidden="true" /> {episode.rating?.average?.toFixed(1) || episode.rating}</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SearchInput;
