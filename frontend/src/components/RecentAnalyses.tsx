import { ArrowUpRight, FileText, History } from 'lucide-react';
import type { AnalysisRecord } from '../types/resume';

interface RecentAnalysesProps {
  records: AnalysisRecord[];
  onOpen: (record: AnalysisRecord) => void;
}

export default function RecentAnalyses({ records, onOpen }: RecentAnalysesProps) {
  return (
    <section className="card history-card" aria-labelledby="history-heading">
      <div className="card-title-row">
        <div className="title-with-icon">
          <History size={19} />
          <h2 id="history-heading">Recent Analyses</h2>
        </div>
        {records.length > 0 && (
          <span className="history-count">{records.length} saved</span>
        )}
      </div>
      {records.length === 0 ? (
        <div className="empty-history">
          <div className="empty-icon" aria-hidden="true">
            <FileText size={22} />
          </div>
          <strong>No analyses yet.</strong>
          <p>Start by uploading a resume!</p>
        </div>
      ) : (
        <ul className="history-list">
          {records.map((record) => (
            <li key={record.id}>
              <button
                className="history-item"
                type="button"
                onClick={() => onOpen(record)}
              >
                <span className="history-file-icon" aria-hidden="true">
                  <FileText size={17} />
                </span>
                <span className="history-item-copy">
                  <strong title={record.fileName}>{record.fileName}</strong>
                  <span>{new Date(record.createdAt).toLocaleDateString()}</span>
                  {record.jobDescription && (
                    <span className="history-role" title={record.jobDescription}>
                      {record.jobDescription.replace(/\s+/g, ' ').slice(0, 90)}
                      {record.jobDescription.length > 90 ? '…' : ''}
                    </span>
                  )}
                </span>
                <span className="history-score">{record.match_score}%</span>
                <ArrowUpRight className="history-open-icon" size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="history-storage-note">
        Saved comparison scores and job descriptions stay in this browser.
      </p>
    </section>
  );
}
