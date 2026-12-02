import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useI18n } from '../contexts/I18nContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faXmark } from '@fortawesome/free-solid-svg-icons';

const TagCloud = ({ selectedTag, onTagClick }) => {
  const { t } = useI18n();
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get('/api/episodes/popular-tags')
      .then(res => {
        setTags(res.data || []);
      })
      .catch(() => {
        setTags([]);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || tags.length === 0) return null;

  const maxCount = Math.max(...tags.map(t => t.count), 1);
  const minCount = Math.min(...tags.map(t => t.count), 1);

  const getFontSize = (count) => {
    const range = maxCount - minCount || 1;
    const ratio = (count - minCount) / range;
    return 13 + ratio * 4;
  };

  return (
    <div className="catalog-tags" role="group" aria-label={t('search.popularTags')}>
      <span className="catalog-tags-label">
        {t('search.popularTags')}
      </span>
      <div className="catalog-tag-list">
        {tags.map(tag => {
          const isSelected = selectedTag === tag.name;
          return (
            <button
              key={tag.name}
              type="button"
              className="catalog-tag"
              aria-pressed={isSelected}
              onClick={() => onTagClick?.(tag.name)}
              style={{ fontSize: `${getFontSize(tag.count)}px` }}
            >
              {isSelected ? <><FontAwesomeIcon icon={faCheck} aria-hidden="true" />{' '}</> : ''}{tag.name}
            </button>
          );
        })}
        {selectedTag && (
          <button
            type="button"
            className="catalog-tag catalog-tag-clear"
            onClick={() => onTagClick?.(selectedTag)}
          >
            <FontAwesomeIcon icon={faXmark} aria-hidden="true" /> {t('common.cancel')}
          </button>
        )}
      </div>
    </div>
  );
};

export default TagCloud;
