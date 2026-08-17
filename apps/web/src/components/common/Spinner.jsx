import './Spinner.css';

function Spinner({ size = 'md' }) {
  return <span className={`spinner spinner--${size}`} aria-label="Loading" />;
}

export default Spinner;
