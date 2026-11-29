// Loading spinner

interface SpinnerProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeMap = { sm: "w-4 h-4", md: "w-6 h-6", lg: "w-10 h-10" };
const borderMap = { sm: "border-2", md: "border-2", lg: "border-4" };

export function Spinner({ size = "md", className = "" }: SpinnerProps) {
  return (
    <span
      role="status"
      className={`inline-block rounded-full border-navy-200 border-t-navy-600 animate-spin ${sizeMap[size]} ${borderMap[size]} ${className}`}
    />
  );
}

export function FullPageSpinner() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-surface-100 z-50">
      <div className="flex flex-col items-center gap-4">
        <Spinner size="lg" />
        <p className="text-sm text-navy-500 font-medium">Loading…</p>
      </div>
    </div>
  );
}
