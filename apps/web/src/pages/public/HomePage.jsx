import { Link } from 'react-router-dom';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import { ROUTES } from '../../utils/constants';

// A full landing page for unauthenticated visitors.
// Reuses Button, Card, and the existing hero asset to keep the UI consistent.
const FEATURES = [
  {
    title: 'For patients',
    description: 'Book appointments, view medical records, and track your imaging studies in one place.',
  },
  {
    title: 'For doctors',
    description: 'Manage your schedule, review patient records, and generate AI-powered study plans.',
  },
  {
    title: 'For radiologists',
    description: 'Review DICOM studies, accept work assignments, and submit structured reports.',
  },
  {
    title: 'For admins',
    description: 'Monitor assignment queues, balance radiologist workload, and keep reports moving.',
  },
];

function HomePage() {
  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="home-hero__content">
          <h1>Healthcare imaging, simplified</h1>
          <p>
            Mini SHealth connects patients, doctors, radiologists, and administrators around
            medical imaging studies and reports.
          </p>
          <div className="home-hero__actions">
            <Link to={ROUTES.REGISTER}>
              <Button>Get started</Button>
            </Link>
            <Link to={ROUTES.LOGIN}>
              <Button variant="secondary">Log in</Button>
            </Link>
          </div>
        </div>
        <div className="home-hero__image">
          <img src="/src/assets/hero.png" alt="Healthcare illustration" />
        </div>
      </section>

      <section className="home-features">
        <h2 className="home-features__title">Built for every role</h2>
        <div className="home-features__grid">
          {FEATURES.map((feature) => (
            <Card key={feature.title} title={feature.title}>
              <p>{feature.description}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="home-cta">
        <h2>Ready to streamline your workflow?</h2>
        <p>Create a free account and start managing studies today.</p>
        <Link to={ROUTES.REGISTER}>
          <Button>Create account</Button>
        </Link>
      </section>
    </div>
  );
}

export default HomePage;
