import { useState } from 'react';
import useFetch from '../../hooks/useFetch';
import usePageTitle from '../../hooks/usePageTitle';
import { Card, Button, Spinner } from '../../components/common';
import { getAssignmentDashboard } from '../../services/adminService';
import './AdminAssignmentsDashboardPage.css';

const PAGE_TITLE = 'Assignment dashboard';

function AdminAssignmentsDashboardPage() {
  usePageTitle(PAGE_TITLE);
  const [refresh, setRefresh] = useState(0);
  const { data, isLoading, error } = useFetch(() => getAssignmentDashboard(), [refresh]);

  return (
    <div className="dashboard-page">
      <div className="dashboard-page__header">
        <div>
          <h1>Assignment dashboard</h1>
          <p className="dashboard-page__intro">
            Monitor radiologist workload, assignment health, and SLA compliance.
          </p>
        </div>
        <Button variant="secondary" onClick={() => setRefresh((n) => n + 1)}>
          Refresh
        </Button>
      </div>

      {isLoading ? (
        <div className="page-loading">
          <Spinner />
        </div>
      ) : error ? (
        <p className="data-error">{error}</p>
      ) : (
        <div className="assignments-dashboard-grid">
          <MetricCard title="Active radiologists" value={data.activeRadiologists} />
          <MetricCard title="Pending assignments" value={data.pendingAssignments} />
          <MetricCard title="Accepted assignments" value={data.acceptedAssignments} />
          <MetricCard title="Completed studies" value={data.completedStudies} />
          <MetricCard
            title="Average TAT"
            value={data.averageTurnaroundMinutes != null ? `${data.averageTurnaroundMinutes} min` : '—'}
          />
          <MetricCard title="SLA breaches" value={data.slaBreaches} variant={data.slaBreaches > 0 ? 'danger' : 'success'} />

          <Card title="Configuration" className="assignments-dashboard-config">
            <div className="assignments-dashboard-row">
              <strong>Strategy:</strong>
              <span>{data.currentStrategy}</span>
            </div>
            <div className="assignments-dashboard-row">
              <strong>Timeout:</strong>
              <span>{data.assignmentTimeoutMinutes} minutes</span>
            </div>
          </Card>

          <Card title="Workload distribution" className="assignments-dashboard-workload">
            {data.workloadDistribution.length === 0 ? (
              <p>No radiologists or workload data.</p>
            ) : (
              <table className="assignments-dashboard-table">
                <thead>
                  <tr>
                    <th>Radiologist</th>
                    <th>Pending</th>
                    <th>Accepted</th>
                    <th>Completed</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {data.workloadDistribution.map((rad) => (
                    <tr key={rad.radiologistId}>
                      <td>{rad.fullName}</td>
                      <td>{rad.pending}</td>
                      <td>{rad.accepted}</td>
                      <td>{rad.completed}</td>
                      <td>{rad.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

function MetricCard({ title, value, variant = 'neutral' }) {
  return (
    <Card title={title} className={`assignments-dashboard-metric assignments-dashboard-metric--${variant}`}>
      <div className="assignments-dashboard-metric__value">{value}</div>
    </Card>
  );
}

export default AdminAssignmentsDashboardPage;
