/**
 * Consistent title and subtitle header for authentication forms.
 */
export const AuthHeader = ({ title, subtitle }) => {
  return (
    <div className="mb-7">
      <h1 className="tf-page-title text-primary-text">{title}</h1>
      {subtitle && (
        <p className="mt-1.5 tf-secondary-text text-secondary-text">{subtitle}</p>
      )}
    </div>
  );
};
