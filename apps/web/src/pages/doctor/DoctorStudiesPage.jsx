import { Link } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import usePageTitle from '../../hooks/usePageTitle';
import { useAuth } from '../../hooks/useAuth';
import { Card, Button, Spinner } from '../../components/common';
import { DicomUploadForm, StudyCard } from '../../components/dicom';
import { getStudies, deleteStudy } from '../../services/studyService';
import { getPatientsByDoctor } from '../../services/patientService';
import { ROUTES } from '../../utils/constants';
import './DoctorStudiesPage.css';

const PAGE_TITLE = 'DICOM studies';

function DoctorStudiesPage() {
  const { user } = useAuth();
  usePageTitle(PAGE_TITLE);

  const {
    data: studies,
    isLoading: studiesLoading,
    error: studiesError,
    refetch: refetchStudies,
  } = useFetch(() => getStudies(user), [user]);

  const { data: patients, isLoading: patientsLoading } = useFetch(
    () => getPatientsByDoctor(user.email),
    [user.email],
  );

  const handleUpload = () => {
    refetchStudies();
  };

  const handleDelete = async (studyId) => {
    if (!window.confirm('Are you sure you want to delete this study?')) {
      return;
    }

    try {
      await deleteStudy(studyId, user);
      refetchStudies();
    } catch (err) {
      alert(err.message || 'Failed to delete study.');
    }
  };

  return (
    <div className="dashboard-page studies-page">
      <h1>DICOM studies</h1>
      <p className="dashboard-page__intro">
        Upload and review imaging studies for your patients.
      </p>

      <div className="studies-grid">
        <Card title="Upload new study">
          <DicomUploadForm
            currentUser={user}
            patients={patients || []}
            onUpload={handleUpload}
          />
        </Card>

        <Card
          title="Study management"
          action={
            <Link to={ROUTES.DOCTOR_DASHBOARD}>
              <Button variant="secondary">Back to dashboard</Button>
            </Link>
          }
        >
          {studiesLoading || patientsLoading ? (
            <div className="page-loading">
              <Spinner />
            </div>
          ) : studiesError ? (
            <p className="data-error">{studiesError}</p>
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

export default DoctorStudiesPage;
