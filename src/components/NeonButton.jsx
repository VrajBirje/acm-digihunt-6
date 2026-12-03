export default function NeonButton({ 
  children, 
  className = '', 
  variant = 'primary', 
  size = 'md', 
  ...props 
}) {
  const baseClasses = 'neon rounded-full font-semibold transition hover:brightness-110 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed';
  
  const variants = {
    primary: 'bg-dh-primary text-white',
    secondary: 'bg-white/10 text-white border border-white/20',
    danger: 'bg-red-500/80 text-white',
    success: 'bg-green-500/80 text-white'
  };
  
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-6 py-3',
    lg: 'px-8 py-4 text-lg'
  };
  
  const variantClass = variants[variant] || variants.primary;
  const sizeClass = sizes[size] || sizes.md;
  
  return (
    <button
      type="button"
      className={`${baseClasses} ${variantClass} ${sizeClass} ${className}`}
      {...props}
    >
      {children}
    </button>  );
}
