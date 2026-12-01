import { useEffect, useRef, useState } from 'react';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import AIAnalysisCard from '../components/AIAnalysisCard';
import AnalysisResults from '../components/AnalysisResults';
import AnalyzeButton from '../components/AnalyzeButton';
import Header from '../components/Header';
import HelpModal from '../components/HelpModal';
import JobDescriptionInput from '../components/JobDescriptionInput';
import RecentAnalyses from '../components/RecentAnalyses';
import ResumeUploader from '../components/ResumeUploader';
import WhyChooseSection from '../components/WhyChooseSection';
import { analyzeResume, getAnalysisError } from '../services/resumeService';
import type { AnalysisRecord, ResumeAnalysis } from '../types/resume';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const HISTORY_KEY = 'analysisHistory';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasTextFields(value: unknown, fields: string[]): boolean {
  return isObject(value) && fields.every(
    (field) => typeof value[field] === 'string' && !!value[field].trim(),
  );
}

function isTextList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function hasValidDetailedResult(record: Partial<AnalysisRecord>): boolean {
  const detailFields = [
    record.score_breakdown,
    record.skills,
    record.recommendations,
    record.bullet_rewrites,
    record.uncertainties,
  ];
  if (detailFields.every((field) => field === undefined)) return true;

  const categories = [
    'technical_skills',
    'relevant_experience',
    'projects',
    'education_and_requirements',
  ];
  const skills = record.skills;
  return (
    Array.isArray(record.score_breakdown) &&
    record.score_breakdown.length === categories.length &&
    record.score_breakdown.every(
      (item) =>
        categories.includes(item.category) &&
        (item.score === null ||
          (Number.isFinite(item.score) && item.score >= 0 && item.score <= 100)) &&
        isTextList(item.evidence) &&
        isTextList(item.gaps) &&
          (!item.requirements ||
            (Array.isArray(item.requirements) &&
              item.requirements.every((requirement) =>
                hasTextFields(requirement, ['requirement', 'resume_evidence', 'reason']) &&
                ['essential', 'preferred', 'unspecified'].includes(requirement.importance) &&
                ['supported', 'partial', 'not_evidenced'].includes(requirement.status),
              ) &&
              (item.score !== null) === (item.requirements.length > 0))),
    ) &&
    isObject(skills) &&
    Array.isArray(skills.demonstrated) &&
    skills.demonstrated.every((item) => hasTextFields(item, ['skill', 'evidence'])) &&
    Array.isArray(skills.underrepresented) &&
    skills.underrepresented.every((item) => hasTextFields(item, ['skill', 'evidence', 'gap'])) &&
    Array.isArray(skills.missing) &&
    skills.missing.every((item) => hasTextFields(item, ['skill', 'job_requirement'])) &&
    Array.isArray(skills.development_suggestions) &&
    skills.development_suggestions.every((item) => hasTextFields(item, ['skill', 'project_idea'])) &&
    Array.isArray(record.recommendations) &&
    record.recommendations.every((item) =>
      hasTextFields(item, ['area', 'resume_evidence', 'job_requirement', 'action']),
    ) &&
    Array.isArray(record.bullet_rewrites) &&
    record.bullet_rewrites.every((item) =>
      hasTextFields(item, ['original', 'suggested', 'rationale']),
    ) &&
    isTextList(record.uncertainties)
  );
}

function isAnalysisRecord(value: unknown): value is AnalysisRecord {
  if (!isObject(value)) return false;
  const record = value as Partial<AnalysisRecord>;
  return (
    typeof record.id === 'string' &&
    typeof record.fileName === 'string' &&
    typeof record.createdAt === 'string' &&
    (record.jobDescription === undefined || typeof record.jobDescription === 'string') &&
    typeof record.match_score === 'number' &&
    Number.isFinite(record.match_score) &&
    record.match_score >= 0 &&
    record.match_score <= 100 &&
    (record.decision === 'SHORTLIST' || record.decision === 'REJECT') &&
    typeof record.explanation === 'string' &&
    (record.score_breakdown === undefined || Array.isArray(record.score_breakdown)) &&
    hasValidDetailedResult(record)
  );
}

function readHistory(): AnalysisRecord[] {
  try {
    const stored = localStorage.getItem(HISTORY_KEY);
    if (!stored) return [];
    const parsed: unknown = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed.filter(isAnalysisRecord).slice(0, 10) : [];
  } catch (error) {
    console.warn('Could not read saved analysis history.', error);
    return [];
  }
}

function getRecordId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
      const random = Math.floor(Math.random() * 16);
      return (character === 'x' ? random : (random & 0x3) | 0x8).toString(16);
    });
}

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [history, setHistory] = useState<AnalysisRecord[]>(readHistory);
  const [result, setResult] = useState<AnalysisRecord | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const requestSequenceRef = useRef(0);
  const requestControllerRef = useRef<AbortController | null>(null);
  const requestInFlightRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch (storageError) {
      console.warn('Could not save analysis history.', storageError);
    }
  }, [history]);

  useEffect(() => {
    if (result) resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [result]);

  function handleFile(selectedFile: File) {
    invalidateCurrentRequest();
    const isPdf = selectedFile.name.toLowerCase().endsWith('.pdf') &&
      (!selectedFile.type || selectedFile.type === 'application/pdf');
    if (!isPdf) {
      setFile(null);
      setError('Please choose a PDF file. Other file types are not supported.');
      return;
    }
    if (selectedFile.size > MAX_FILE_SIZE) {
      setFile(null);
      setError('This resume is larger than 10MB. Please choose a smaller PDF.');
      return;
    }

    setFile(selectedFile);
    setError('');
    setResult(null);
  }

  function handleFileInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) handleFile(selectedFile);
    event.target.value = '';
  }

  function invalidateCurrentRequest() {
    requestSequenceRef.current += 1;
    requestControllerRef.current?.abort();
    requestControllerRef.current = null;
    requestInFlightRef.current = false;
    setLoading(false);
    setResult(null);
  }

  function handleJobDescriptionChange(value: string) {
    invalidateCurrentRequest();
    setJobDescription(value);
    setError('');
  }

  async function handleAnalyze() {
    if (requestInFlightRef.current) return;
    if (!file) {
      setError('Upload a resume PDF before starting the analysis.');
      return;
    }
    if (!jobDescription.trim()) {
      setError('Add a job description before starting the analysis.');
      textareaRef.current?.focus();
      return;
    }
    if (jobDescription.length > 5000) {
      setError('The job description must be 5,000 characters or fewer.');
      return;
    }

    const submittedFile = file;
    const submittedJobDescription = jobDescription.trim();
    const requestId = getRecordId();
    const requestSequence = ++requestSequenceRef.current;
    const controller = new AbortController();
    requestControllerRef.current = controller;
    requestInFlightRef.current = true;
    setLoading(true);
    setError('');
    try {
      const analysis: ResumeAnalysis = await analyzeResume(
        submittedFile,
        submittedJobDescription,
        requestId,
        controller.signal,
      );
      if (requestSequence !== requestSequenceRef.current) return;
      const record: AnalysisRecord = {
        ...analysis,
        id: requestId,
        fileName: submittedFile.name,
        createdAt: new Date().toISOString(),
        jobDescription: submittedJobDescription,
      };
      setResult(record);
      setHistory((records) => [record, ...records.filter((item) => item.id !== record.id)].slice(0, 10));
    } catch (analysisError) {
      if (requestSequence === requestSequenceRef.current && !controller.signal.aborted) {
        setError(getAnalysisError(analysisError));
      }
    } finally {
      if (requestSequence === requestSequenceRef.current) {
        requestInFlightRef.current = false;
        requestControllerRef.current = null;
        setLoading(false);
      }
    }
  }

  function openHistoryRecord(record: AnalysisRecord) {
    invalidateCurrentRequest();
    setResult(record);
    setError('');
  }

  function startNewAnalysis() {
    invalidateCurrentRequest();
    setResult(null);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="app-shell">
      <Header />
      <main className="dashboard">
        <div className="dashboard-intro">
          <div>
            <span className="eyebrow">SMARTER HIRING STARTS WITH THE RIGHT FIT</span>
            <h2>Find the right match, faster.</h2>
            <p>Compare a candidate’s resume with your role requirements in seconds.</p>
          </div>
          <div className="privacy-pill"><ShieldCheck size={16} /> Private by design</div>
        </div>

        <div className="dashboard-grid">
          <section className="form-column" aria-label="Resume and job description inputs">
            <ResumeUploader
              file={file}
              inputRef={inputRef}
              dragging={dragging}
              onFile={handleFile}
              onDragChange={setDragging}
              onRemove={() => {
                invalidateCurrentRequest();
                setFile(null);
                setError('');
              }}
            />
            <input
              ref={inputRef}
              className="visually-hidden"
              type="file"
              accept="application/pdf,.pdf"
              aria-label="Choose resume PDF"
              onChange={handleFileInputChange}
            />
            <JobDescriptionInput
              value={jobDescription}
              textareaRef={textareaRef}
              onChange={handleJobDescriptionChange}
              onHelp={() => setHelpOpen(true)}
            />
            {error && (
              <div className="error-message" role="alert">
                <AlertCircle size={18} />
                <span>{error}</span>
                <button
                  type="button"
                  className="icon-button error-dismiss"
                  aria-label="Dismiss error"
                  onClick={() => setError('')}
                >
                  ×
                </button>
              </div>
            )}
            <AnalyzeButton
              loading={loading}
              disabled={loading || !file || !jobDescription.trim()}
              onClick={handleAnalyze}
            />
            <p className="form-footnote">Your resume and job description are used only to generate this analysis.</p>
          </section>

          <aside className="sidebar" aria-label="Analysis information and history">
            <AIAnalysisCard
              onBrowse={() => inputRef.current?.click()}
              onAddDescription={() => {
                textareaRef.current?.focus();
                textareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
            />
            <RecentAnalyses
              records={history}
              onOpen={openHistoryRecord}
            />
          </aside>
        </div>

        {result && (
          <div ref={resultsRef}>
            <AnalysisResults
              result={result}
              onNewAnalysis={startNewAnalysis}
            />
            <p className="result-date">
              Analysis from {new Date(result.createdAt).toLocaleString()}
            </p>
          </div>
        )}
        <WhyChooseSection />
      </main>
      <footer className="site-footer">
        <span>AI Resume Analyzer</span>
        <span>Powered by Google Generative AI</span>
      </footer>
      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
