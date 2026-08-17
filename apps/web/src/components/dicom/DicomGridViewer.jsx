import { useEffect, useState } from 'react';
import ImageLightbox from './ImageLightbox';
import { Spinner } from '../common';
import { getStudySeries, getSeriesInstances, fetchInstancePreviewUrl } from '../../services/orthancService';
import './DicomGridViewer.css';

function DicomGridViewer({ studyId, className = '' }) {
  const [seriesList, setSeriesList] = useState([]);
  const [selectedSeriesId, setSelectedSeriesId] = useState(null);
  const [instances, setInstances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(null);

  // Load series list on mount / studyId change.
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      setSelectedSeriesId(null);
      setInstances([]);
      setSelectedIndex(null);

      try {
        const data = await getStudySeries(studyId);
        const list = Array.isArray(data) ? data : [];
        if (!cancelled) setSeriesList(list);
      } catch (err) {
        if (!cancelled) setError(err?.message || 'Failed to load DICOM series');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [studyId]);

  // Load instances when a series is selected.
  useEffect(() => {
    if (!selectedSeriesId) return;

    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      setInstances([]);
      setSelectedIndex(null);

      try {
        const data = await getSeriesInstances(studyId, selectedSeriesId);
        const list = Array.isArray(data) ? data : [];
        if (!cancelled) setInstances(list);
      } catch (err) {
        if (!cancelled) setError(err?.message || 'Failed to load series instances');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [studyId, selectedSeriesId]);

  const handleSelectSeries = (seriesId) => {
    setSelectedSeriesId(seriesId);
  };

  const handleBackToSeries = () => {
    setSelectedSeriesId(null);
    setInstances([]);
    setSelectedIndex(null);
  };

  if (loading && !selectedSeriesId && seriesList.length === 0) {
    return (
      <div className={`dicom-grid-viewer dicom-grid-viewer--loading ${className}`}>
        <Spinner />
        <p>Loading scan series...</p>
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

  if (seriesList.length === 0) {
    return (
      <div className={`dicom-grid-viewer ${className}`}>
        <p>No DICOM series found for this study.</p>
      </div>
    );
  }

  // Series selection view.
  if (!selectedSeriesId) {
    return (
      <div className={`dicom-grid-viewer ${className}`}>
        <p className="dicom-grid-viewer__count">
          {seriesList.length} series{seriesList.length === 1 ? '' : 'es'} — select a series to view
        </p>

        <div className="dicom-grid-viewer__grid">
          {seriesList.map((series, index) => (
            <SeriesTile
              key={series.ID}
              series={series}
              index={index}
              onClick={() => handleSelectSeries(series.ID)}
            />
          ))}
        </div>
      </div>
    );
  }

  // Instance grid view for selected series.
  const selectedSeries = seriesList.find((s) => s.ID === selectedSeriesId);

  return (
    <div className={`dicom-grid-viewer ${className}`}>
      <div className="dicom-grid-viewer__series-header">
        <button
          type="button"
          className="dicom-grid-viewer__back"
          onClick={handleBackToSeries}
        >
          ← Back to series
        </button>
        <p className="dicom-grid-viewer__count">
          {selectedSeries?.SeriesDescription || `Series ${selectedSeriesId}`}
          {instances.length > 0 ? ` — ${instances.length} instance${instances.length === 1 ? '' : 's'}` : ''}
        </p>
      </div>

      {loading ? (
        <div className="dicom-grid-viewer dicom-grid-viewer--loading">
          <Spinner />
          <p>Loading instances...</p>
        </div>
      ) : instances.length === 0 ? (
        <p>No instances found for this series.</p>
      ) : (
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
      )}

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

function SeriesTile({ series, index, onClick }) {
  const description = series.SeriesDescription || `Series ${index + 1}`;
  const modality = series.MainDicomTags?.Modality || series.Modality || '';
  const instanceCount = series.Instances?.length || series.InstanceCount || '';

  return (
    <button
      type="button"
      onClick={onClick}
      className="dicom-grid-viewer__thumb dicom-grid-viewer__series-tile"
      aria-label={`Open ${description}`}
    >
      <div className="dicom-grid-viewer__series-icon">
        {modality ? modality : <span className="dicom-grid-viewer__series-placeholder">SERIES</span>}
      </div>
      <div className="dicom-grid-viewer__thumb-label dicom-grid-viewer__series-label">
        <span className="dicom-grid-viewer__series-title">{description}</span>
        {instanceCount ? (
          <span className="dicom-grid-viewer__series-meta">{instanceCount} images</span>
        ) : null}
      </div>
    </button>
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
      } catch {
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
