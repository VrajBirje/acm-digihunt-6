export default function LoadingSpinner({ size = 'md', text = 'Loading...' }) {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12'
  };

  return (
    <div className="flex flex-col items-center justify-center space-y-3">
      <div className={`${sizes[size]} animate-spin rounded-full border-2 border-white/20 border-t-dh-primary`}></div>
      <p className="text-sm text-white/70">{text}</p>
    </div>
  );
}