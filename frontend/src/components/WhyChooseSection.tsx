import {
  BrainCircuit,
  ChartColumnIncreasing,
  ClipboardCheck,
  GitCompareArrows,
  Lightbulb,
  PencilLine,
} from 'lucide-react';

const features = [
  {
    icon: BrainCircuit,
    title: 'Context-Aware Matching',
    description: 'Compare skills, experience, projects, education, and the full role requirements.',
  },
  {
    icon: ChartColumnIncreasing,
    title: 'Explainable Match Score',
    description: 'See category-level scores with resume evidence and job-specific gaps.',
  },
  {
    icon: Lightbulb,
    title: 'Personalized Skill Gaps',
    description: 'Separate demonstrated, underrepresented, and unevidenced requirements.',
  },
  {
    icon: ClipboardCheck,
    title: 'Evidence-Based Feedback',
    description: 'Connect each improvement action to resume content and a role requirement.',
  },
  {
    icon: PencilLine,
    title: 'Resume Improvement Suggestions',
    description: 'Review bullet rewrites that preserve the facts in the original resume.',
  },
  {
    icon: GitCompareArrows,
    title: 'Multi-Job Comparison',
    description: 'Run the same resume against different roles and compare saved job-specific scores.',
  },
];

export default function WhyChooseSection() {
  return (
    <section className="why-section" aria-labelledby="why-choose-heading">
      <div className="why-heading">
        <span className="eyebrow">MORE THAN A SINGLE SCORE</span>
        <h2 id="why-choose-heading">Why Choose Our AI Resume Analyzer?</h2>
        <p>Understand the match, see the evidence, and decide what to improve next.</p>
      </div>
      <div className="feature-grid">
        {features.map(({ icon: Icon, title, description }) => (
          <article className="feature-card" key={title}>
            <div className="feature-icon" aria-hidden="true"><Icon size={19} /></div>
            <h3>{title}</h3>
            <p>{description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
