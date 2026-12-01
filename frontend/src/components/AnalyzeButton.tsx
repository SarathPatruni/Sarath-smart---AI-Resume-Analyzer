import { LoaderCircle, Sparkles } from 'lucide-react';

interface AnalyzeButtonProps {
  disabled: boolean;
  loading: boolean;
  onClick: () => void;
}

export default function AnalyzeButton({
  disabled,
  loading,
  onClick,
}: AnalyzeButtonProps) {
  return (
    <button
      className="button analyze-button"
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-busy={loading}
    >
      {loading ? <LoaderCircle className="spin" size={19} /> : <Sparkles size={19} />}
      {loading ? 'Analyzing Resume...' : 'Analyze Resume'}
    </button>
  );
}
