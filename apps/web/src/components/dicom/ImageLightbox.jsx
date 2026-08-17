import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { fetchInstancePreviewUrl } from '../../services/orthancService';
import { Spinner } from '../common';
import './ImageLightbox.css';

function ImageLightbox({ instances, selectedIndex, studyId, onClose, onSelectIndex }) {
  const [src, setSrc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [scale, setScale] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const [windowCenter, setWindowCenter] = useState(128);
  const [windowWidth, setWindowWidth] = useState(256);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const dragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const wlDragging = useRef(false);
  const wlStart = useRef({ x: 0, y: 0, center: 128, width: 256 });
  const lightboxRef = useRef(null);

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
    setWindowCenter(128);
    setWindowWidth(256);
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

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await lightboxRef.current?.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen errors (e.g. iframe without allowfullscreen).
    }
  }, []);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        if (document.fullscreenElement) {
          document.exitFullscreen?.();
        } else {
          onClose();
        }
      }
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key.toLowerCase() === 'f') toggleFullscreen();
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, goNext, goPrev, toggleFullscreen]);

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = -e.deltaY * 0.001;
    setScale((prev) => {
      const next = prev + delta;
      return Math.min(Math.max(next, 0.25), 6);
    });
  };

  const handleMouseDown = (e) => {
    if (e.button !== 0) return;
    if (e.shiftKey || e.ctrlKey || e.metaKey) {
      wlDragging.current = true;
      wlStart.current = { x: e.clientX, y: e.clientY, center: windowCenter, width: windowWidth };
    } else {
      dragging.current = true;
      dragStart.current = { x: e.clientX - translate.x, y: e.clientY - translate.y };
    }
  };

  const handleMouseMove = (e) => {
    if (dragging.current) {
      setTranslate({
        x: e.clientX - dragStart.current.x,
        y: e.clientY - dragStart.current.y,
      });
    }
    if (wlDragging.current) {
      const dx = e.clientX - wlStart.current.x;
      const dy = e.clientY - wlStart.current.y;
      setWindowCenter(Math.round(Math.min(Math.max(wlStart.current.center - dy, -255), 510)));
      setWindowWidth(Math.round(Math.min(Math.max(wlStart.current.width + dx * 0.75, 1), 512)));
    }
  };

  const handleMouseUp = () => {
    dragging.current = false;
    wlDragging.current = false;
  };

  const imageFilter = useMemo(() => {
    // Approximate window/level on a JPEG preview using CSS filters.
    // DICOM pixel intensities are mapped from [center - width/2, center + width/2]
    // to display range. For an 8-bit preview we approximate:
    //   brightness adjusts the center offset
    //   contrast adjusts the width
    const brightness = 100 + (windowCenter - 128) * 0.6;
    const contrast = Math.max(20, (256 / Math.max(windowWidth, 1)) * 100);
    return `brightness(${brightness}%) contrast(${contrast}%)`;
  }, [windowCenter, windowWidth]);

  return (
    <div
      ref={lightboxRef}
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
          <div className="image-lightbox__wl">
            <label htmlFor="wl-center">Center</label>
            <input
              id="wl-center"
              type="range"
              min="-255"
              max="510"
              step="1"
              value={windowCenter}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setWindowCenter(Number(e.target.value))}
            />
            <span className="image-lightbox__wl-value">{windowCenter}</span>
          </div>
          <div className="image-lightbox__wl">
            <label htmlFor="wl-width">Width</label>
            <input
              id="wl-width"
              type="range"
              min="1"
              max="512"
              step="1"
              value={windowWidth}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setWindowWidth(Number(e.target.value))}
            />
            <span className="image-lightbox__wl-value">{windowWidth}</span>
          </div>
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
            className="image-lightbox__fullscreen"
            onClick={(e) => { e.stopPropagation(); toggleFullscreen(); }}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title="Toggle fullscreen (f)"
          >
            {isFullscreen ? '⛶' : '⛶'}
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
        className={`image-lightbox__stage ${dragging.current ? 'image-lightbox__stage--dragging' : ''} ${wlDragging.current ? 'image-lightbox__stage--wl' : ''}`}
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
              filter: imageFilter,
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
