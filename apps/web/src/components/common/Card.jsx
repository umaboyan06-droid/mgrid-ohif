import './Card.css';

function Card({ children, title, action, className = '' }) {
  return (
    <section className={`card ${className}`}>
      <header className="card__header">
        {title && <h2 className="card__title">{title}</h2>}
        {action && <div className="card__action">{action}</div>}
      </header>
      <div className="card__body">{children}</div>
    </section>
  );
}

export default Card;
