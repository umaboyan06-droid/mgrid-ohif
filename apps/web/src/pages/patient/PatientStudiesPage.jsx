import { Link } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import usePageTitle from '../../hooks/usePageTitle';
import { useAuth } from '../../hooks/useAuth';
import { Card, Button, Spinner } from '../../components/common';
import { DicomUploadForm, StudyCard } from '../../components/dicom';
import { getStudies, deleteStudy } from '../../services/studyService';
import { ROUTES } from '../../utils/constants';
import './PatientStudiesPage.css';

const PAGE_TITLE = 'My DICOM studies';

function PatientStudiesPage() {
  const { user } = useAuth();
  usePageTitle(PAGE_TITLE);

  const {
    data: studies,
    isLoading,
    error,
    refetch,
  } = useFetch(() => getStudies(user), [user]);

  const handleUpload = () => {
    refetch();
  };

  const handleDelete = async (studyId) => {
    if (!window.confirm('Are you sure you want to delete this study?')) {
      return;
    }

    try {
      await deleteStudy(studyId, user);
      refetch();
    } catch (err) {
      alert(err.message || 'Failed to delete study.');
    }
  };

  return (
    <div className="dashboard-page studies-page">
      <h1>My DICOM studies</h1>
      <p className="dashboard-page__intro">
        Upload and view your imaging studies.
      </p>

      <div className="studies-grid">
        <Card title="Upload new study">
          <DicomUploadForm currentUser={user} onUpload={handleUpload} />
        </Card>

        <Card
          title="My studies"
          action={
            <Link to={ROUTES.PATIENT_DASHBOARD}>
              <Button variant="secondary">Back to dashboard</Button>
            </Link>
          }
        >
          {isLoading ? (
            <div className="page-loading">
              <Spinner />
            </div>
          ) : error ? (
            <p className="data-error">{error}</p>
          ) : !studies || studies.length === 0 ? (
            <p>You have no imaging studies on file.</p>
          ) : (
            <ul className="study-list">
              {studies.map((study) => (
                <li key={study.id}>
                  <StudyCard
                    study={study}
                    currentUser={user}
                    onDelete={handleDelete}
                  />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

export default PatientStudiesPage;
