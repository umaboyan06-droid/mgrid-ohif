import './Badge.css';

const VARIANTS = {
  confirmed: 'badge--success',
  pending: 'badge--warning',
  cancelled: 'badge--danger',
  beginner: 'badge--success',
  intermediate: 'badge--warning',
  advanced: 'badge--danger',
  created: 'badge--neutral',
  queued: 'badge--info',
  ai_processing: 'badge--warning',
  ai_complete: 'badge--success',
  radiologist_review: 'badge--accent',
  radiologist_accepted: 'badge--success',
  report_generated: 'badge--success',
  failed: 'badge--danger',
  success: 'badge--success',
  warning: 'badge--warning',
  info: 'badge--info',
  danger: 'badge--danger',
  default: 'badge--neutral',
};

function Badge({ children, variant = 'default' }) {
  const className = VARIANTS[variant] || VARIANTS.default;
  return <span className={`badge ${className}`}>{children}</span>;
}

export default Badge;
