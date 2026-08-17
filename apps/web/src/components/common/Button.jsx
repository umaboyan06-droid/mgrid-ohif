import './Button.css';

// A reusable Button component.
// Props are the inputs a parent passes to a child component, like function arguments.
// We destructure them directly so the component signature is self-documenting.
function Button({ children, onClick, type = 'button', variant = 'primary', disabled = false }) {
  const variantClass = ['primary', 'secondary', 'danger', 'warning', 'info'].includes(variant)
    ? `btn--${variant}`
    : 'btn--primary';

  return (
    <button
      type={type}
      className={`btn ${variantClass}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export default Button;
