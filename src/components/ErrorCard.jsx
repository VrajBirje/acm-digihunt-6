import NeonButton from './NeonButton';

export default function ErrorCard({ title, message, action, actionText = 'Retry' }) {
  return (
    <div className="dh-card p-6 text-center">
      <div className="text-4xl mb-4">❌</div>
      <h3 className="text-lg font-semibold text-red-400 mb-2">{title || 'Something went wrong'}</h3>
      <p className="text-white/70 mb-4">{message || 'An unexpected error occurred'}</p>
      {action && (
        <NeonButton onClick={action} variant="secondary" size="sm">
          {actionText}
        </NeonButton>
      )}
    </div>
  );
}