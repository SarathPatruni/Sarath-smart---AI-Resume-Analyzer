export interface ResumeAnalysis {
  match_score: number;
  decision: 'SHORTLIST' | 'REJECT';
  explanation: string;
  score_breakdown: ScoreBreakdown[];
  skills: SkillAnalysis;
  recommendations: Recommendation[];
  bullet_rewrites: BulletRewrite[];
  uncertainties: string[];
}

export interface ScoreBreakdown {
  category: 'technical_skills' | 'relevant_experience' | 'projects' | 'education_and_requirements';
  score: number | null;
  evidence: string[];
  gaps: string[];
  requirements?: RequirementAssessment[];
}

export interface RequirementAssessment {
  category: ScoreBreakdown['category'];
  requirement: string;
  importance: 'essential' | 'preferred' | 'unspecified';
  status: 'supported' | 'partial' | 'not_evidenced';
  resume_evidence: string;
  reason: string;
}

export interface SkillAnalysis {
  demonstrated: Array<{ skill: string; evidence: string }>;
  underrepresented: Array<{ skill: string; evidence: string; gap: string }>;
  missing: Array<{ skill: string; job_requirement: string }>;
  development_suggestions: Array<{ skill: string; project_idea: string }>;
}

export interface Recommendation {
  area: string;
  resume_evidence: string;
  job_requirement: string;
  action: string;
}

export interface BulletRewrite {
  original: string;
  suggested: string;
  rationale: string;
}

export interface AnalysisRecord {
  match_score: number;
  decision: 'SHORTLIST' | 'REJECT';
  explanation: string;
  score_breakdown?: ScoreBreakdown[];
  skills?: SkillAnalysis;
  recommendations?: Recommendation[];
  bullet_rewrites?: BulletRewrite[];
  uncertainties?: string[];
  id: string;
  fileName: string;
  createdAt: string;
  jobDescription?: string;
}
