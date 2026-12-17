import { forwardRef } from 'react';
import { Lock } from 'lucide-react';
import { Input } from '../ui/Input.jsx';

/**
 * Reusable password field wrapping the shared Input component with a Lock icon
 * and independent show/hide toggle for React Hook Form integration.
 */
export const PasswordField = forwardRef(
  ({ label, placeholder, autoComplete, error, required = true, ...props }, ref) => {
    return (
      <Input
        ref={ref}
        type="password"
        label={label}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        leftIcon={<Lock className="h-4 w-4" />}
        error={error}
        {...props}
      />
    );
  }
);

PasswordField.displayName = 'PasswordField';
