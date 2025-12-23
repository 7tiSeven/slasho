interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
}

export default function StepIndicator({ currentStep, totalSteps }: StepIndicatorProps) {
  return (
    <div className="flex items-center justify-center gap-3" role="progressbar" aria-valuenow={currentStep} aria-valuemin={1} aria-valuemax={totalSteps}>
      {Array.from({ length: totalSteps }, (_, i) => i + 1).map((step) => {
        const isCompleted = step < currentStep;
        const isCurrent = step === currentStep;

        return (
          <div key={step} className="flex items-center gap-3">
            {/* Step Circle */}
            <div
              className="w-3 h-3 rounded-full border-2 transition-all duration-200"
              style={{
                backgroundColor: isCompleted || isCurrent ? 'var(--accent)' : 'transparent',
                borderColor: isCompleted || isCurrent ? 'var(--accent)' : 'var(--border)',
                boxShadow: isCurrent ? '0 0 8px var(--glow)' : 'none',
              }}
              aria-label={`Step ${step}${isCurrent ? ' (current)' : isCompleted ? ' (completed)' : ''}`}
            />

            {/* Connector Line */}
            {step < totalSteps && (
              <div
                className="w-8 h-0.5 transition-all duration-200"
                style={{
                  backgroundColor: step < currentStep ? 'var(--accent)' : 'var(--border)',
                }}
                aria-hidden="true"
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
