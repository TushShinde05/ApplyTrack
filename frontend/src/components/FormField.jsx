import { useId } from 'react';

/**
 * Label + control + error message. `as` can be 'input' (default), 'select' or 'textarea'.
 * Children are the <option>s when as="select".
 */
export default function FormField({ label, name, error, required, as: Tag = 'input', full, children, ...props }) {
  const id = useId();
  const errId = `${id}-err`;
  return (
    <div className={`field${error ? ' invalid' : ''}${full ? ' full' : ''}`}>
      <label htmlFor={id}>
        {label}
        {required && <span className="req"> *</span>}
      </label>
      <Tag id={id} name={name} aria-invalid={Boolean(error)} aria-describedby={error ? errId : undefined} {...props}>
        {children}
      </Tag>
      {error && <span className="field-error" id={errId}>{error}</span>}
    </div>
  );
}
