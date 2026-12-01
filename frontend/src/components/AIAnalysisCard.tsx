import { ClipboardList, Sparkles, Upload } from 'lucide-react';

interface AIAnalysisCardProps {
  onBrowse: () => void;
  onAddDescription: () => void;
}

export default function AIAnalysisCard({
  onBrowse,
  onAddDescription,
}: AIAnalysisCardProps) {
  return (
    <section className="card ai-card" aria-labelledby="ai-card-heading">
      <div className="ai-icon" aria-hidden="true">
        <Sparkles size={25} />
      </div>
      <span className="eyebrow">YOUR CAREER COPILOT</span>
      <h2 id="ai-card-heading">AI-Powered Analysis</h2>
      <p>
        Upload a resume and paste a job description to get detailed, relevant
        insights powered by Google Generative AI.
      </p>
      <div className="ai-actions">
        <button className="button button-outline" type="button" onClick={onBrowse}>
          <Upload size={16} />
          Browse Resume
        </button>
        <button className="button button-outline" type="button" onClick={onAddDescription}>
          <ClipboardList size={16} />
          Add Job Description
        </button>
      </div>
      <div className="privacy-note">
        <span className="privacy-dot" />
        Resume text and job description are sent to Google Gemini
      </div>
    </section>
  );
}
