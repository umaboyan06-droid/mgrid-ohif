import { Link } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import usePageTitle from '../../hooks/usePageTitle';
import { useAuth } from '../../hooks/useAuth';
import { getRecordsByPatient } from '../../services/recordService';
import { Card, Button, Spinner } from '../../components/common';
import RecordCard from '../../components/record/RecordCard';
import { ROUTES } from '../../utils/constants';
import './MedicalRecordsPage.css';

function MedicalRecordsPage() {
  const { user } = useAuth();
  usePageTitle('My medical records');

  const { data: records, isLoading, error } = useFetch(
    () => getRecordsByPatient(user.email, user),
    [user.email],
  );

  if (isLoading) {
    return (
      <div className="page-loading">
        <Spinner />
      </div>
    );
  }

  if (error) {
    return <p className="data-error">{error}</p>;
  }

  return (
    <div className="dashboard-page">
      <h1>My medical records</h1>
      <p className="dashboard-page__intro">
        Records shared by your healthcare providers.
      </p>

      <Card
        title="All records"
        action={
          <Link to={ROUTES.PATIENT_DASHBOARD}>
            <Button variant="secondary">Back to dashboard</Button>
          </Link>
        }
      >
        {records.length === 0 ? (
          <p>You have no medical records on file.</p>
        ) : (
          <ul className="record-list">
            {records.map((record) => (
              <li key={record.id}>
                <RecordCard record={record} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default MedicalRecordsPage;
