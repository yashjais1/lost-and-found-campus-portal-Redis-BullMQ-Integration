type StatusBadgeProps = {
  status: string;
  label?: string;
};

function toStatusClassName(status: string) {
  return status.toLowerCase().replace(/_/g, '-');
}

function toStatusLabel(status: string) {
  return status.replace(/_/g, ' ');
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
  return (
    <span className={`status-badge status-${toStatusClassName(status)}`}>
      {label || toStatusLabel(status)}
    </span>
  );
}
