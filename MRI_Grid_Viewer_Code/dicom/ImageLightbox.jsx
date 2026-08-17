import { useEffect, useRef, useState, useCallback } from 'react';
import { fetchInstancePreviewUrl } from '../../services/orthancService';
import { Spinner } from '../common';
import './ImageLightbox.css';

function ImageLightbox({ instances, selectedIndex, studyId, onClose, onSelectIndex }) {
  const [src, setSrc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [scale, setScale] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const dragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });

  const currentInstance = instances[selectedIndex];
  const total = instances.length;

  useEffect(() => {
    let objectUrl = null;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      setSrc(null);
      try {
        objectUrl = await fetchInstancePreviewUrl(studyId, currentInstance.ID, { size: 1024, quality: 90 });
        if (!cancelled) setSrc(objectUrl);
      } catch (err) {
        if (!cancelled) setError(err?.message || 'Preview failed');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [studyId, currentInstance.ID]);

  const resetView = useCallback(() => {
    setScale(1);
    setTranslate({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    resetView();
  }, [selectedIndex, resetView]);

  const goNext = useCallback(() => {
    if (selectedIndex < total - 1) {
      onSelectIndex(selectedIndex + 1);
    }
  }, [selectedIndex, total, onSelectIndex]);

  const goPrev = useCallback(() => {
    if (selectedIndex > 0) {
      onSelectIndex(selectedIndex - 1);
    }
  }, [selectedIndex, onSelectIndex]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, goNext, goPrev]);

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = -e.deltaY * 0.001;
    setScale((prev) => {
      const next = prev + delta;
      return Math.min(Math.max(next, 0.25), 6);
    });
  };

  const handleMouseDown = (e) => {
    dragging.current = true;
    dragStart.current = { x: e.clientX - translate.x, y: e.clientY - translate.y };
  };

  const handleMouseMove = (e) => {
    if (!dragging.current) return;
    setTranslate({
      x: e.clientX - dragStart.current.x,
      y: e.clientY - dragStart.current.y,
    });
  };

  const handleMouseUp = () => {
    dragging.current = false;
  };

  return (
    <div
      className="image-lightbox"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Image viewer"
    >
      <div className="image-lightbox__toolbar">
        <div className="image-lightbox__toolbar-left">
          Instance {selectedIndex + 1} of {total}
        </div>

        <div className="image-lightbox__toolbar-right">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setScale((s) => Math.min(s + 0.25, 6)); }}
            aria-label="Zoom in"
          >
            +
          </button>
          <span className="image-lightbox__zoom-level">{Math.round(scale * 100)}%</span>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setScale((s) => Math.max(s - 0.25, 0.25)); }}
            aria-label="Zoom out"
          >
            -
          </button>
          <button
            type="button"
            className="image-lightbox__reset"
            onClick={(e) => { e.stopPropagation(); resetView(); }}
          >
            Reset
          </button>
          <button
            type="button"
            className="image-lightbox__close"
            onClick={(e) => { e.stopPropagation(); onClose(); }}
            aria-label="Close"
          >
            ×
          </button>
        </div>
      </div>

      <div
        className={`image-lightbox__stage ${dragging.current ? 'image-lightbox__stage--dragging' : ''}`}
        onClick={(e) => e.stopPropagation()}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {loading && (
          <div className="image-lightbox__loader">
            <Spinner size="lg" />
          </div>
        )}
        {error && (
          <div className="image-lightbox__error">
            <p>Could not load preview.</p>
            <p className="image-lightbox__error-message">{error}</p>
          </div>
        )}
        {src && (
          <img
            src={src}
            alt={`DICOM instance ${selectedIndex + 1}`}
            draggable={false}
            style={{
              transform: `translate(${translate.x}px, ${translate.y}px) scale(${scale})`,
            }}
          />
        )}
      </div>

      {selectedIndex > 0 && (
        <button
          type="button"
          className="image-lightbox__nav image-lightbox__nav--prev"
          onClick={(e) => { e.stopPropagation(); goPrev(); }}
          aria-label="Previous"
        >
          ‹
        </button>
      )}

      {selectedIndex < total - 1 && (
        <button
          type="button"
          className="image-lightbox__nav image-lightbox__nav--next"
          onClick={(e) => { e.stopPropagation(); goNext(); }}
          aria-label="Next"
        >
          ›
        </button>
      )}
    </div>
  );
}

export default ImageLightbox;
