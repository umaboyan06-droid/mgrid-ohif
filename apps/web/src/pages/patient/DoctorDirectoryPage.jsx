import useFetch from '../../hooks/useFetch';
import usePageTitle from '../../hooks/usePageTitle';
import { Spinner } from '../../components/common';
import DoctorCard from '../../components/patient/DoctorCard';
import { getAllDoctors } from '../../services/doctorService';
import './DoctorDirectoryPage.css';

function DoctorDirectoryPage() {
  usePageTitle('Find a doctor');

  const { data: doctors, isLoading, error } = useFetch(getAllDoctors, []);

  return (
    <div className="dashboard-page">
      <h1>Find a doctor</h1>
      <p className="dashboard-page__intro">
        Browse qualified specialists and book your next appointment.
      </p>

      {isLoading && (
        <div className="page-loading">
          <Spinner />
        </div>
      )}

      {error && <p className="data-error">{error}</p>}

      {!isLoading && !error && (
        <div className="doctor-list">
          {doctors.map((doctor) => (
            <DoctorCard key={doctor.id} doctor={doctor} />
          ))}
        </div>
      )}
    </div>
  );
}

export default DoctorDirectoryPage;
