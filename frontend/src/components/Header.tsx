import { FileText } from 'lucide-react';

export default function Header() {
  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="brand-mark" aria-hidden="true">
          <FileText size={23} strokeWidth={2.1} />
        </div>
        <div className="brand-copy">
          <h1>
            AI Resume <span>Analyzer</span>
          </h1>
          <p>Intelligent Resume Screening with Google Generative AI</p>
        </div>
        <div className="header-status">
          <span className="status-dot" />
          AI-powered insights
        </div>
      </div>
    </header>
  );
}
