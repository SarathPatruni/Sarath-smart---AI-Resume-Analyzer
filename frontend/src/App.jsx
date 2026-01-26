import { useState } from 'react';
import axios from 'axios';

function App() {
  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
    setError(""); 
  };

  const handleAnalyze = async () => {
    if (!file || !jobDescription) {
      setError("Please upload a resume and enter a job description.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    const formData = new FormData();
    formData.append("resume_file", file);
    formData.append("job_description", jobDescription);

    try {
      const response = await axios.post("http://localhost:8000/analyze_resume", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setResult(response.data);
    } catch (err) {
      console.error(err);
      setError("Failed to connect to backend.");
    } finally {
      setLoading(false);
    }
  };

  // Explanation ni lines ga divide chese function
  const formatExplanation = (text) => {
    if (!text) return [];
    // Fullstop (.) daggara split chesi, empty lines remove chestundi
    return text.split('.').filter(line => line.trim().length > 0);
  };

  return (
    <div className="app-container">
      <div className="card">
        <div className="header">
          <p className="brand-text">Sarath Smart – AI Resume Analyzer</p>
          <h1 className="title">AI Resume Analyzer</h1>
        </div>

        <div className="input-group">
          <label className="label">Upload Resume (PDF)</label>
          <input type="file" accept=".pdf" onChange={handleFileChange} className="file-input" />
        </div>

        <div className="input-group">
          <label className="label">Job Description</label>
          <textarea 
            placeholder="Paste Job Description here..." 
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            className="textarea"
            rows="5"
          />
        </div>

        <button onClick={handleAnalyze} disabled={loading} className={`analyze-btn ${loading ? 'disabled' : ''}`}>
          {loading ? "Analyzing..." : "Analyze Resume"}
        </button>

        {error && <p className="error-msg">{error}</p>}

        {/* --- NEW UPDATED RESULT SECTION --- */}
        {result && (
          <div className={`result-card ${result.decision === "SHORTLIST" ? "success-border" : "reject-border"}`}>
            
            {/* 1. DECISION HEADER */}
            <div className={`decision-header ${result.decision === "SHORTLIST" ? "bg-success" : "bg-reject"}`}>
              {result.decision}
            </div>

            <div className="result-body">
              {/* 2. MATCH SCORE */}
              <div className="score-section">
                <div className="score-circle">
                  <span className="score-value">{result.match_score}%</span>
                </div>
                <span className="score-label">Matching Score</span>
              </div>

              {/* 3. LINE BY LINE EXPLANATION */}
              <div className="explanation-section">
                <h3>Analysis Report:</h3>
                <ul>
                  {formatExplanation(result.explanation).map((line, index) => (
                    <li key={index}>{line.trim()}.</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;