import './InputField.css';

function InputField({
  label,
  id,
  type = 'text',
  name,
  value,
  onChange,
  placeholder,
  required = false,
  error,
}) {
  return (
    <div className="input-field">
      <label htmlFor={id} className="input-field__label">
        {label}
      </label>
      <input
        id={id}
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className={`input-field__input ${error ? 'input-field__input--error' : ''}`}
      />
      {error && <span className="input-field__error">{error}</span>}
    </div>
  );
}

export default InputField;
