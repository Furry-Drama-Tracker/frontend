import React from 'react';

const Skeleton = ({ width = '100%', height = '20px', borderRadius = '8px', count = 1 }) => {
  const style = { width, height, borderRadius };
  if (count === 1) return <div className="skeleton" style={style} aria-hidden="true" />;

  return (
    <div className="skeleton-lines" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="skeleton" style={style} />
      ))}
    </div>
  );
};

export const EpisodeCardSkeleton = () => (
  <div className="episode-skeleton" aria-hidden="true">
    <div className="skeleton episode-skeleton-cover" />
    <div className="episode-skeleton-body skeleton-lines">
      <Skeleton width="78%" height="18px" />
      <Skeleton width="94%" height="13px" />
      <Skeleton width="65%" height="13px" />
      <div className="episode-skeleton-meta">
        <Skeleton width="36%" height="12px" />
        <Skeleton width="27%" height="12px" />
      </div>
    </div>
  </div>
);

export const EpisodeCardSkeletonFixed = EpisodeCardSkeleton;

export const ListSkeleton = ({ count = 5 }) => (
  <div className="list-skeleton" aria-hidden="true">
    {Array.from({ length: count }, (_, index) => (
      <div key={index} className="list-skeleton-item">
        <Skeleton width="60px" height="60px" />
        <div className="list-skeleton-description skeleton-lines">
          <Skeleton width="60%" height="16px" />
          <Skeleton width="100%" height="12px" />
          <Skeleton width="80%" height="12px" />
        </div>
      </div>
    ))}
  </div>
);

export default Skeleton;
