export const Loading = ({ label = 'Loading' }) => <p className="muted" role="status">{label}…</p>;

export const ErrorNote = ({ children }) => (children ? <p className="error" role="alert">{children}</p> : null);

export const StatusBadge = ({ status }) => <span className={`badge ${status}`}>{status}</span>;

export const Empty = ({ children }) => <p className="empty">{children}</p>;
