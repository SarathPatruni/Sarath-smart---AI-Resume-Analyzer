import {
  ArrowUpRight,
  CheckCircle2,
  Download,
  Lightbulb,
  Target,
  TriangleAlert,
} from 'lucide-react';
import type { AnalysisRecord, ScoreBreakdown } from '../types/resume';

interface AnalysisResultsProps {
  result: AnalysisRecord;
  onNewAnalysis: () => void;
}

const CATEGORY_LABELS: Record<ScoreBreakdown['category'], string> = {
  technical_skills: 'Technical skills',
  relevant_experience: 'Relevant experience',
  projects: 'Projects',
  education_and_requirements: 'Education & requirements',
};

function downloadReport(result: AnalysisRecord) {
  const breakdown = result.score_breakdown ?? [];
  const skills = result.skills ?? {
    demonstrated: [],
    underrepresented: [],
    missing: [],
    development_suggestions: [],
  };
  const recommendations = result.recommendations ?? [];
  const bulletRewrites = result.bullet_rewrites ?? [];
  const uncertainties = result.uncertainties ?? [];
  const report = [
    'AI RESUME ANALYZER — ANALYSIS REPORT',
    '===================================',
    `Resume: ${result.fileName}`,
    `Date: ${new Date(result.createdAt).toLocaleString()}`,
    `Match score: ${result.match_score}%`,
    `Decision: ${result.decision}`,
    '',
    'Overall assessment',
    result.explanation,
    '',
    'Score breakdown',
    ...breakdown.flatMap((category) => [
      `${CATEGORY_LABELS[category.category]}: ${category.score === null ? 'Not assessed' : `${category.score}%`}`,
      ...category.evidence.map((item) => `  Evidence: ${item}`),
      ...category.gaps.map((item) => `  Gap: ${item}`),
      ...(category.requirements ?? []).map(
        (item) => `  Requirement (${item.status}, ${item.importance}): ${item.requirement}\n    Resume evidence: ${item.resume_evidence}\n    Reason: ${item.reason}`,
      ),
    ]),
    '',
    'Demonstrated skills',
    ...skills.demonstrated.map((item) => `  ${item.skill}: ${item.evidence}`),
    '',
    'Skills needing more evidence',
    ...skills.underrepresented.map((item) => `  ${item.skill}: ${item.evidence}; gap: ${item.gap}`),
    '',
    'Skill gaps',
    ...skills.missing.map((item) => `  ${item.skill}: ${item.job_requirement}`),
    '',
    'Development suggestions',
    ...skills.development_suggestions.map((item) => `  ${item.skill}: ${item.project_idea}`),
    '',
    'Recommendations',
    ...recommendations.map(
      (item) => `  ${item.area}: ${item.action}\n  Resume evidence: ${item.resume_evidence}\n  Job requirement: ${item.job_requirement}`,
    ),
    '',
    'Suggested bullet rewrites',
    ...bulletRewrites.map(
      (item) => `  Original: ${item.original}\n  Suggested: ${item.suggested}\n  Rationale: ${item.rationale}`,
    ),
    '',
    'Uncertainties',
    ...uncertainties.map((item) => `  ${item}`),
    '',
    'AI-generated guidance only. This is not an ATS score or a prediction of selection.',
  ].join('\n');
  const url = URL.createObjectURL(new Blob([report], { type: 'text/plain' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `resume-analysis-${result.fileName.replace(/\.pdf$/i, '')}.txt`;
  link.click();
  URL.revokeObjectURL(url);
}

function EvidenceList({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <p className="result-empty">{empty}</p>;
  return (
    <ul className="evidence-list">
      {items.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}
    </ul>
  );
}

function SkillCard({
  title,
  entries,
  empty,
  kind,
}: {
  title: string;
  entries: Array<{ title: string; details: string[] }>;
  empty: string;
  kind: string;
}) {
  return (
    <article className={`skill-card ${kind}`}>
      <h4>{title}</h4>
      {entries.length ? (
        <ul>
          {entries.map((entry, index) => (
            <li key={`${entry.title}-${index}`}>
              <strong>{entry.title}</strong>
              {entry.details.map((detail, detailIndex) => (
                <p className={detailIndex > 0 ? 'skill-gap' : undefined} key={`${detailIndex}-${detail}`}>
                  {detail}
                </p>
              ))}
            </li>
          ))}
        </ul>
      ) : (
        <p className="result-empty">{empty}</p>
      )}
    </article>
  );
}

export default function AnalysisResults({
  result,
  onNewAnalysis,
}: AnalysisResultsProps) {
  const breakdown = result.score_breakdown ?? [];
  const skills = result.skills ?? {
    demonstrated: [],
    underrepresented: [],
    missing: [],
    development_suggestions: [],
  };
  const recommendations = result.recommendations ?? [];
  const bulletRewrites = result.bullet_rewrites ?? [];
  const uncertainties = result.uncertainties ?? [];

  return (
    <section className="card results-card" aria-labelledby="results-heading">
      <div className="results-header">
        <div>
          <span className="eyebrow">JOB-SPECIFIC ANALYSIS</span>
          <h2 id="results-heading">Resume insights</h2>
          <p className="results-subtitle">{result.fileName}</p>
        </div>
        <div
          className="score-ring"
          style={{
            background: `conic-gradient(#4f46e5 ${result.match_score}%, #e8ecf5 ${result.match_score}% 100%)`,
          }}
          role="img"
          aria-label={`AI-generated match score ${result.match_score} percent`}
        >
          <div>
            <strong>{result.match_score}</strong>
            <span>% match</span>
          </div>
        </div>
      </div>

      {result.jobDescription && (
        <details className="role-context">
          <summary>Job description used for this comparison</summary>
          <p>{result.jobDescription}</p>
        </details>
      )}

      <div className={`decision-banner ${result.decision === 'SHORTLIST' ? 'decision-positive' : 'decision-review'}`}>
        <div className="decision-icon" aria-hidden="true">
          {result.decision === 'SHORTLIST' ? <CheckCircle2 size={19} /> : <Target size={19} />}
        </div>
        <div>
          <strong>{result.decision === 'SHORTLIST' ? 'Stronger alignment in this comparison' : 'More evidence of role alignment may be needed'}</strong>
          <span>AI assessment: {result.decision === 'SHORTLIST' ? 'Shortlist' : 'Review fit'}</span>
        </div>
      </div>

      <div className="explanation-panel">
        <h3>Overall assessment</h3>
        <p>{result.explanation}</p>
      </div>

      <section className="results-section" aria-labelledby="score-breakdown-heading">
        <div className="results-section-heading">
          <Target size={18} />
          <div>
            <h3 id="score-breakdown-heading">What contributes to the score</h3>
            <p>Category scores are AI-generated comparisons, not guaranteed ATS results.</p>
          </div>
        </div>
        <div className="score-breakdown-grid">
          {breakdown.map((category) => (
            <article className="breakdown-card" key={category.category}>
              <div className="breakdown-title">
                <strong>{CATEGORY_LABELS[category.category]}</strong>
                <span>{category.score === null ? 'Not assessed' : `${category.score}%`}</span>
              </div>
                {category.score !== null && (
                  <div
                    className="score-progress"
                    role="progressbar"
                    aria-label={`${CATEGORY_LABELS[category.category]} score`}
                    aria-valuenow={category.score}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <span style={{ width: `${category.score}%` }} />
                  </div>
                )}
                <h4>Resume evidence</h4>
                <EvidenceList items={category.evidence} empty="No specific evidence returned." />
                <h4>Gaps against the role</h4>
                <EvidenceList items={category.gaps} empty="No specific gaps returned." />
                {category.requirements && category.requirements.length > 0 && (
                  <div className="requirement-list">
                    <h4>Requirement-by-requirement review</h4>
                    {category.requirements.map((requirement, index) => (
                      <article
                        className={`requirement-row requirement-${requirement.status}`}
                        key={`${index}-${requirement.requirement}`}
                      >
                        <div>
                          <strong>{requirement.requirement}</strong>
                          <span>
                            {requirement.importance} · {requirement.status.replace('_', ' ')}
                          </span>
                        </div>
                        <p>{requirement.reason}</p>
                        <p><b>Resume evidence:</b> {requirement.resume_evidence}</p>
                      </article>
                    ))}
                  </div>
                )}
            </article>
          ))}
        </div>
      </section>

      <section className="results-section" aria-labelledby="skills-heading">
        <div className="results-section-heading">
          <Lightbulb size={18} />
          <div>
            <h3 id="skills-heading">Personalized skill gaps</h3>
            <p>Requirements are separated by how clearly the resume supports them.</p>
          </div>
        </div>
        <div className="skill-grid">
          <SkillCard
            title="Demonstrated"
            entries={skills.demonstrated.map((item) => ({ title: item.skill, details: [item.evidence] }))}
            empty="No demonstrated skills were returned."
            kind="skill-demonstrated"
          />
          <SkillCard
            title="Needs more evidence"
            entries={skills.underrepresented.map((item) => ({ title: item.skill, details: [item.evidence, item.gap] }))}
            empty="No underrepresented skills were returned."
            kind="skill-underrepresented"
          />
          <SkillCard
            title="Not evidenced"
            entries={skills.missing.map((item) => ({ title: item.skill, details: [item.job_requirement] }))}
            empty="No missing skills were returned."
            kind="skill-missing"
          />
        </div>
        <article className="development-card">
          <h4>Possible areas to develop</h4>
          {skills.development_suggestions.length ? (
            <ul>
              {skills.development_suggestions.map((item, index) => (
                <li key={`${item.skill}-${index}`}>
                  <strong>{item.skill}</strong>
                  <span>{item.project_idea}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="result-empty">No development suggestions were returned.</p>
          )}
        </article>
      </section>

      <section className="results-section" aria-labelledby="recommendations-heading">
        <div className="results-section-heading">
          <CheckCircle2 size={18} />
          <div>
            <h3 id="recommendations-heading">Evidence-based recommendations</h3>
            <p>Each action ties existing resume content to a specific job requirement.</p>
          </div>
        </div>
        {recommendations.length ? (
          <div className="recommendation-list">
            {recommendations.map((item, index) => (
              <article className="recommendation-card" key={`${item.area}-${index}`}>
                <span className="recommendation-index">{index + 1}</span>
                <div>
                  <h4>{item.area}</h4>
                  <p>{item.action}</p>
                  <div className="evidence-pair">
                    <span><b>Resume evidence</b>{item.resume_evidence}</span>
                    <span><b>Job requirement</b>{item.job_requirement}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="result-empty">No recommendations were returned.</p>
        )}
      </section>

      <section className="results-section" aria-labelledby="rewrites-heading">
        <div className="results-section-heading">
          <ArrowUpRight size={18} />
          <div>
            <h3 id="rewrites-heading">Resume improvement suggestions</h3>
            <p>Suggested rewrites are grounded in the original resume wording.</p>
          </div>
        </div>
        {bulletRewrites.length ? (
          <div className="rewrite-list">
            {bulletRewrites.map((item, index) => (
              <article className="rewrite-card" key={`${item.original}-${index}`}>
                <div><span>ORIGINAL</span><p>{item.original}</p></div>
                <div><span>SUGGESTED REWRITE</span><p>{item.suggested}</p></div>
                <p className="rewrite-rationale">{item.rationale}</p>
              </article>
            ))}
          </div>
        ) : (
          <p className="result-empty">No bullet rewrites were returned.</p>
        )}
      </section>

      {uncertainties.length > 0 && (
        <div className="uncertainty-panel">
          <TriangleAlert size={17} />
          <div>
            <strong>Unclear or unavailable evidence</strong>
            <EvidenceList items={uncertainties} empty="" />
          </div>
        </div>
      )}

      {(!result.score_breakdown ||
        !result.score_breakdown.some((category) => category.requirements?.length)) && (
        <p className="results-limitation">
          This saved analysis predates requirement-level scoring. Run a new
          analysis to see the detailed job requirement comparison.
        </p>
      )}

      <p className="results-limitation">
        This is AI-generated, job-specific guidance based on readable resume text
        and the supplied job description. It is not a guaranteed ATS result or a
        prediction of hiring decisions. Verify all suggestions before using them.
      </p>

      <div className="results-actions">
        <button className="button button-outline" type="button" onClick={onNewAnalysis}>
          Analyze another job
        </button>
        <button className="button button-outline download-button" type="button" onClick={() => downloadReport(result)}>
          <Download size={16} />
          Download report
          <ArrowUpRight className="download-arrow" size={14} />
        </button>
      </div>
    </section>
  );
}
