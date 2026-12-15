export function Credit({ className = '' }: { className?: string }) {
  return (
    <p className={`text-xs text-subtle ${className}`}>
      Built by <span className="font-medium text-muted">Team Elaviqo</span> · Infinity Hack ’26
    </p>
  );
}
