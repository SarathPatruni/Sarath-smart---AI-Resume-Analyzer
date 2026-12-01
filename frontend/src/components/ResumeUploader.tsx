import { CheckCircle2, FileText, RotateCcw, Upload, X } from 'lucide-react';
import type { DragEvent, RefObject } from 'react';

interface ResumeUploaderProps {
  file: File | null;
  inputRef: RefObject<HTMLInputElement>;
  dragging: boolean;
  onFile: (file: File) => void;
  onDragChange: (dragging: boolean) => void;
  onRemove: () => void;
}

function formatFileSize(size: number): string {
  return size < 1024 * 1024
    ? `${Math.max(1, Math.round(size / 1024))} KB`
    : `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ResumeUploader({
  file,
  inputRef,
  dragging,
  onFile,
  onDragChange,
  onRemove,
}: ResumeUploaderProps) {
  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    onDragChange(false);
    const droppedFile = event.dataTransfer.files[0];
    if (droppedFile) onFile(droppedFile);
  }

  return (
    <section className="card input-card" aria-labelledby="resume-heading">
      <div className="section-heading">
        <div className="section-icon blue-icon" aria-hidden="true">
          <FileText size={19} />
        </div>
        <div>
          <h2 id="resume-heading">Resume</h2>
          <p>Start with your most up-to-date resume</p>
        </div>
      </div>

      <div
        className={`drop-zone${dragging ? ' is-dragging' : ''}${file ? ' has-file' : ''}`}
        onDragEnter={(event) => {
          event.preventDefault();
          onDragChange(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = 'copy';
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            onDragChange(false);
          }
        }}
        onDrop={handleDrop}
      >
        {file ? (
          <div className="selected-file">
            <div className="upload-icon selected-icon" aria-hidden="true">
              <CheckCircle2 size={27} />
            </div>
            <div className="file-details">
              <strong title={file.name}>{file.name}</strong>
              <span>{formatFileSize(file.size)} · PDF document</span>
            </div>
            <span className="file-ready">
              <CheckCircle2 size={15} />
              Ready
            </span>
          </div>
        ) : (
          <div className="drop-prompt">
            <div className="upload-icon" aria-hidden="true">
              <Upload size={25} />
            </div>
            <h3>Drag &amp; Drop Resume</h3>
            <p>or click to select PDF (Max 10MB)</p>
            <button
              className="button button-outline upload-select"
              type="button"
              onClick={() => inputRef.current?.click()}
            >
              <Upload size={16} />
              Choose a PDF
            </button>
          </div>
        )}

        <button
          className="drop-zone-trigger"
          type="button"
          aria-label={file ? `Replace ${file.name}` : 'Choose a resume PDF'}
          onClick={() => inputRef.current?.click()}
        />
      </div>

      <div className="upload-footer">
        <span className="file-type-badge">
          <FileText size={13} />
          Supports PDF files only
        </span>
        {file && (
          <div className="file-actions">
            <button
              className="text-button"
              type="button"
              onClick={() => inputRef.current?.click()}
            >
              <RotateCcw size={14} />
              Replace
            </button>
            <button className="text-button remove-button" type="button" onClick={onRemove}>
              <X size={14} />
              Remove
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
