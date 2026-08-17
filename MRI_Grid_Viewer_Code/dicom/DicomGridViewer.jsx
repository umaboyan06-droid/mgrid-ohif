import { useEffect, useState } from 'react';
import ImageLightbox from './ImageLightbox';
import { Spinner } from '../common';
import { getStudyInstances, fetchInstancePreviewUrl } from '../../services/orthancService';
import './DicomGridViewer.css';

function DicomGridViewer({ studyId, className = '' }) {
  const [instances, setInstances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getStudyInstances(studyId);
        const list = Array.isArray(data) ? data : [];
        if (!cancelled) setInstances(list);
      } catch (err) {
        if (!cancelled) setError(err?.message || 'Failed to load DICOM instances');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [studyId]);

  if (loading) {
    return (
      <div className={`dicom-grid-viewer dicom-grid-viewer--loading ${className}`}>
        <Spinner />
        <p>Loading scan slices...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`dicom-grid-viewer dicom-grid-viewer--error ${className}`}>
        <p className="dicom-grid-viewer__error-title">Could not load images</p>
        <p className="dicom-grid-viewer__error-message">{error}</p>
      </div>
    );
  }

  if (instances.length === 0) {
    return (
      <div className={`dicom-grid-viewer ${className}`}>
        <p>No DICOM instances found for this study.</p>
      </div>
    );
  }

  return (
    <div className={`dicom-grid-viewer ${className}`}>
      <p className="dicom-grid-viewer__count">
        {instances.length} instance{instances.length === 1 ? '' : 's'} — click to expand
      </p>

      <div className="dicom-grid-viewer__grid">
        {instances.map((instance, index) => (
          <DicomThumb
            key={instance.ID}
            studyId={studyId}
            instance={instance}
            index={index}
            total={instances.length}
            onClick={() => setSelectedIndex(index)}
          />
        ))}
      </div>

      {selectedIndex !== null && (
        <ImageLightbox
          instances={instances}
          selectedIndex={selectedIndex}
          studyId={studyId}
          onClose={() => setSelectedIndex(null)}
          onSelectIndex={setSelectedIndex}
        />
      )}
    </div>
  );
}

function DicomThumb({ studyId, instance, index, total, onClick }) {
  const [src, setSrc] = useState(null);
  const [thumbError, setThumbError] = useState(false);

  useEffect(() => {
    let objectUrl = null;
    let cancelled = false;

    const load = async () => {
      try {
        objectUrl = await fetchInstancePreviewUrl(studyId, instance.ID, { size: 256, quality: 80 });
        if (!cancelled) setSrc(objectUrl);
      } catch (err) {
        if (!cancelled) setThumbError(true);
      }
    };

    load();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [studyId, instance.ID]);

  return (
    <button
      type="button"
      onClick={onClick}
      className="dicom-grid-viewer__thumb"
      aria-label={`Open instance ${index + 1} of ${total}`}
    >
      {src ? (
        <img src={src} alt={`Slice ${index + 1}`} loading="lazy" />
      ) : (
        <div className="dicom-grid-viewer__placeholder">
          {thumbError ? 'Preview unavailable' : <Spinner size="sm" />}
        </div>
      )}
      <div className="dicom-grid-viewer__thumb-label">
        <span>#{index + 1}</span>
      </div>
    </button>
  );
}

export default DicomGridViewer;
