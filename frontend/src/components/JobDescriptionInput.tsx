import { FileText, HelpCircle } from 'lucide-react';
import type { RefObject } from 'react';

const MAX_LENGTH = 5000;

interface JobDescriptionInputProps {
  value: string;
  textareaRef: RefObject<HTMLTextAreaElement>;
  onChange: (value: string) => void;
  onHelp: () => void;
}

export default function JobDescriptionInput({
  value,
  textareaRef,
  onChange,
  onHelp,
}: JobDescriptionInputProps) {
  const remaining = MAX_LENGTH - value.length;

  return (
    <section className="card input-card" aria-labelledby="job-description-heading">
      <div className="section-heading job-heading">
        <div className="section-icon violet-icon" aria-hidden="true">
          <FileText size={19} />
        </div>
        <div>
          <h2 id="job-description-heading">Job Description</h2>
          <p>What are you looking for in your next hire?</p>
        </div>
        <button className="help-link" type="button" onClick={onHelp}>
          <HelpCircle size={15} />
          <span>How to write a good job description?</span>
        </button>
      </div>

      <label className="visually-hidden" htmlFor="job-description">
        Job description
      </label>
      <textarea
        id="job-description"
        ref={textareaRef}
        className="job-textarea"
        value={value}
        onChange={(event) => onChange(event.target.value.slice(0, MAX_LENGTH))}
        placeholder="Paste the job description here..."
        maxLength={MAX_LENGTH}
        aria-required="true"
        rows={7}
      />
      <div className="character-count" aria-live="polite">
        <span>{value.length.toLocaleString()} / 5,000 characters</span>
        <span>{remaining.toLocaleString()} remaining</span>
      </div>
      {!value.trim() && (
        <p className="field-hint">A job description is required to compare your resume.</p>
      )}
    </section>
  );
}
