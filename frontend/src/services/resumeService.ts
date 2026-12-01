import axios from 'axios';
import type { ResumeAnalysis } from '../types/resume';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export async function analyzeResume(
  resumeFile: File,
  jobDescription: string,
  requestId: string,
  signal: AbortSignal,
): Promise<ResumeAnalysis> {
  const formData = new FormData();
  formData.append('resume_file', resumeFile);
  formData.append('job_description', jobDescription);

  const { data } = await axios.post<unknown>(
    `${API_URL}/analyze_resume`,
    formData,
    {
      headers: { 'X-Request-ID': requestId },
      signal,
    },
  );

  if (!isResumeAnalysis(data)) {
    throw new Error('The backend returned an invalid analysis response.');
  }

  return data;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function hasStringFields(value: unknown, fields: string[]): boolean {
  return isRecord(value) && fields.every(
    (field) => typeof value[field] === 'string' && !!value[field].trim(),
  );
}

function isResumeAnalysis(value: unknown): value is ResumeAnalysis {
  if (!isRecord(value)) return false;
  const categories = [
    'technical_skills',
    'relevant_experience',
    'projects',
    'education_and_requirements',
  ];
  const breakdown = value.score_breakdown;
  const skills = value.skills;
  return (
    typeof value.match_score === 'number' &&
    Number.isFinite(value.match_score) &&
    value.match_score >= 0 &&
    value.match_score <= 100 &&
    (value.decision === 'SHORTLIST' || value.decision === 'REJECT') &&
    typeof value.explanation === 'string' &&
    !!value.explanation.trim() &&
    Array.isArray(breakdown) &&
    breakdown.length === categories.length &&
    new Set(breakdown.map((item) => (isRecord(item) ? item.category : null))).size ===
      categories.length &&
    breakdown.every(
      (item) =>
        isRecord(item) &&
        typeof item.category === 'string' &&
        categories.includes(item.category) &&
        (item.score === null ||
          (typeof item.score === 'number' &&
            Number.isFinite(item.score) &&
            item.score >= 0 &&
            item.score <= 100)) &&
        isStringList(item.evidence) &&
        isStringList(item.gaps),
    ) &&
    breakdown.every((item) =>
      isRecord(item) &&
      Array.isArray(item.requirements) &&
      item.requirements.every((requirement) =>
        isRecord(requirement) &&
        typeof requirement.category === 'string' &&
        requirement.category === item.category &&
        typeof requirement.requirement === 'string' &&
        !!requirement.requirement.trim() &&
        ['essential', 'preferred', 'unspecified'].includes(requirement.importance as string) &&
        ['supported', 'partial', 'not_evidenced'].includes(requirement.status as string) &&
        typeof requirement.resume_evidence === 'string' &&
        typeof requirement.reason === 'string' &&
        !!requirement.reason.trim(),
      ),
    ) &&
    breakdown.every((item) => {
      const applicable = item.requirements.length > 0;
      return (item.score !== null) === applicable;
    }) &&
    isRecord(skills) &&
    Array.isArray(skills.demonstrated) &&
    skills.demonstrated.every((item) => hasStringFields(item, ['skill', 'evidence'])) &&
    Array.isArray(skills.underrepresented) &&
    skills.underrepresented.every((item) => hasStringFields(item, ['skill', 'evidence', 'gap'])) &&
    Array.isArray(skills.missing) &&
    skills.missing.every((item) => hasStringFields(item, ['skill', 'job_requirement'])) &&
    Array.isArray(skills.development_suggestions) &&
    skills.development_suggestions.every((item) => hasStringFields(item, ['skill', 'project_idea'])) &&
    Array.isArray(value.recommendations) &&
    value.recommendations.every((item) =>
      hasStringFields(item, ['area', 'resume_evidence', 'job_requirement', 'action']),
    ) &&
    Array.isArray(value.bullet_rewrites) &&
    value.bullet_rewrites.every((item) =>
      hasStringFields(item, ['original', 'suggested', 'rationale']),
    ) &&
    isStringList(value.uncertainties)
  );
}

export function getAnalysisError(error: unknown): string {
  if (axios.isAxiosError<{ detail?: unknown }>(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === 'string' && detail.trim()) return detail;
    if (Array.isArray(detail)) {
      const messages = detail
        .filter((item): item is { msg: string } =>
          isRecord(item) && typeof item.msg === 'string',
        )
        .map((item) => item.msg);
      if (messages.length) return messages.join(' ');
    }
    return 'Could not connect to the analysis service. Check that the API is running and try again.';
  }

  return error instanceof Error
    ? error.message
    : 'Analysis failed unexpectedly. Please try again.';
}
