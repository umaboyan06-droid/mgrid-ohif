import { Link } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import usePageTitle from '../../hooks/usePageTitle';
import { useAuth } from '../../hooks/useAuth';
import { Card, Button, Spinner } from '../../components/common';
import { DicomUploadForm, StudyCard } from '../../components/dicom';
import { getStudies, deleteStudy } from '../../services/studyService';
import { getAllDoctors } from '../../services/doctorService';
import { ROUTES } from '../../utils/constants';
import './AdminStudiesPage.css';

// Simulated patient list for admin uploads (production would query a user directory).
const PATIENTS = [
  { id: 'patient@example.com', email: 'patient@example.com', fullName: 'John Smith' },
  { id: 'emily@example.com', email: 'emily@example.com', fullName: 'Emily Davis' },
  { id: 'robert@example.com', email: 'robert@example.com', fullName: 'Robert Brown' },
];

const PAGE_TITLE = 'DICOM study administration';

function AdminStudiesPage() {
  const { user } = useAuth();
  usePageTitle(PAGE_TITLE);

  const {
    data: studies,
    isLoading,
    error,
    refetch,
  } = useFetch(() => getStudies(user), [user]);

  const { isLoading: doctorsLoading } = useFetch(() => getAllDoctors(), []);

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
      <h1>DICOM study administration</h1>
      <p className="dashboard-page__intro">
        Manage and ingest imaging studies for any patient.
      </p>

      <div className="studies-grid">
        <Card title="Upload new study">
          <DicomUploadForm
            currentUser={user}
            patients={PATIENTS}
            onUpload={handleUpload}
          />
        </Card>

        <Card
          title="All studies"
          action={
            <Link to={ROUTES.ADMIN_DASHBOARD}>
              <Button variant="secondary">Back to dashboard</Button>
            </Link>
          }
        >
          {isLoading || doctorsLoading ? (
            <div className="page-loading">
              <Spinner />
            </div>
          ) : error ? (
            <p className="data-error">{error}</p>
          ) : !studies || studies.length === 0 ? (
            <p>No studies on file.</p>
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

export default AdminStudiesPage;
