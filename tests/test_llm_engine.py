import json
import unittest
from unittest.mock import Mock, patch

import httpx
from google.genai.errors import APIError

from llm_engine import (
    GeminiRateLimitError,
    GeminiServiceError,
    GeminiServiceUnavailableError,
    _score_analysis,
    _validate_model_analysis,
    analyze_with_gemini,
)


def model_analysis(
    requirements=None,
    *,
    skill="Python",
    status="supported",
    source_bullet="Built a Python service.",
):
    if requirements is None:
        requirements = [
            {
                "category": "technical_skills",
                "requirement": "Python development",
                "importance": "essential",
                "status": status,
                "resume_evidence": source_bullet,
                "reason": "The resume lists Python work.",
            }
        ]
    return {
        "explanation": f"The resume demonstrates evidence relevant to {skill}.",
        "requirements": requirements,
        "skills": {
            "demonstrated": [{"skill": skill, "evidence": source_bullet}],
            "underrepresented": [],
            "missing": [],
            "development_suggestions": [],
        },
        "recommendations": [
            {
                "area": "Experience",
                "resume_evidence": source_bullet,
                "job_requirement": f"Experience with {skill}",
                "action": f"Clarify the stated work using {skill} if accurate.",
            }
        ],
        "bullet_rewrites": [
            {
                "original": source_bullet,
                "suggested": source_bullet,
                "rationale": "This keeps the original factual claim.",
            }
        ],
        "uncertainties": [],
    }


class AnalysisValidationTests(unittest.TestCase):
    def test_scores_are_calculated_from_requirement_assessments(self):
        validated = _validate_model_analysis(
            model_analysis(status="supported"),
            "Built a Python service.",
        )
        scored = _score_analysis(validated)

        self.assertEqual(scored["score_breakdown"][0]["score"], 100)
        self.assertEqual(scored["match_score"], 100)
        self.assertEqual(scored["decision"], "SHORTLIST")

    def test_missing_evidence_is_a_gap_not_claim_of_lacking_skill(self):
        item = model_analysis(
            status="not_evidenced",
            source_bullet="No clear evidence in the readable resume.",
        )
        validated = _validate_model_analysis(item, "Built a Python service.")
        scored = _score_analysis(validated)

        self.assertEqual(scored["score_breakdown"][0]["score"], 0)
        self.assertEqual(validated["skills"]["demonstrated"][0]["skill"], "Python")
        self.assertEqual(
            validated["requirements"][0]["status"],
            "not_evidenced",
        )

    def test_partial_requirement_gets_half_credit(self):
        validated = _validate_model_analysis(
            model_analysis(status="partial"),
            "Built a Python service.",
        )

        self.assertEqual(_score_analysis(validated)["match_score"], 50)

    def test_essential_requirements_have_double_weight(self):
        requirements = [
            {
                "category": "technical_skills",
                "requirement": "Essential Python requirement",
                "importance": "essential",
                "status": "supported",
                "resume_evidence": "Built a Python service.",
                "reason": "Direct evidence.",
            },
            {
                "category": "technical_skills",
                "requirement": "Preferred database requirement",
                "importance": "preferred",
                "status": "not_evidenced",
                "resume_evidence": "No clear evidence in the readable resume.",
                "reason": "No database evidence in resume text.",
            },
        ]
        validated = _validate_model_analysis(
            model_analysis(requirements),
            "Built a Python service.",
        )

        self.assertEqual(_score_analysis(validated)["match_score"], 62)

    def test_unassessed_category_is_not_penalized(self):
        validated = _validate_model_analysis(
            model_analysis(status="partial"),
            "Built a Python service.",
        )
        scored = _score_analysis(validated)

        self.assertIsNone(scored["score_breakdown"][1]["score"])
        self.assertEqual(scored["match_score"], 50)

    def test_rejects_duplicate_score_or_unknown_status_data(self):
        data = model_analysis(status="invented")
        with self.assertRaises(GeminiServiceError):
            _validate_model_analysis(data, "Built a Python service.")

    def test_rejects_empty_requirement_result(self):
        with self.assertRaises(GeminiServiceError):
            _validate_model_analysis(model_analysis(requirements=[]), "resume")

    def test_rejects_duplicate_requirements(self):
        requirement = {
            "category": "technical_skills",
            "requirement": "Python development",
            "importance": "essential",
            "status": "supported",
            "resume_evidence": "Built a Python service.",
            "reason": "Direct evidence.",
        }
        with self.assertRaisesRegex(GeminiServiceError, "duplicate"):
            _validate_model_analysis(
                model_analysis(requirements=[requirement, requirement]),
                "Built a Python service.",
            )

    def test_omits_bullet_rewrite_if_source_cannot_be_verified(self):
        validated = _validate_model_analysis(
            model_analysis(source_bullet="A fabricated source bullet."),
            "Resume content that is different.",
        )

        self.assertEqual(validated["bullet_rewrites"], [])
        self.assertTrue(any("could not be verified" in item for item in validated["uncertainties"]))

    def test_rejects_malformed_json(self):
        response = Mock(text="not-json")
        client = Mock()
        client.models.generate_content.return_value = response

        with patch("llm_engine.get_client", return_value=client):
            with self.assertRaisesRegex(GeminiServiceError, "invalid JSON"):
                analyze_with_gemini("resume-specific text", "job-specific text", "request-1")

    def test_prompt_contains_both_current_inputs_on_each_call(self):
        client = Mock()
        client.models.generate_content.side_effect = [
            Mock(text=json.dumps(model_analysis(skill="DataScience"))),
            Mock(text=json.dumps(model_analysis(skill="DistributedSystems"))),
        ]
        resume_a = "DATASET_A resume content"
        job_a = "DATASET_A job requirements"
        resume_b = "DATASET_B resume content"
        job_b = "DATASET_B job requirements"

        with patch("llm_engine.get_client", return_value=client):
            analyze_with_gemini(resume_a, job_a, "request-a")
            analyze_with_gemini(resume_b, job_b, "request-b")

        first_prompt = client.models.generate_content.call_args_list[0].kwargs["contents"]
        second_prompt = client.models.generate_content.call_args_list[1].kwargs["contents"]
        self.assertIn(resume_a, first_prompt)
        self.assertIn(job_a, first_prompt)
        self.assertIn(resume_b, second_prompt)
        self.assertIn(job_b, second_prompt)
        self.assertNotEqual(first_prompt, second_prompt)
        self.assertEqual(client.models.generate_content.call_count, 2)

    def test_context_matrix_for_distinct_resume_and_job_pairs(self):
        matrix = [
            (
                "Data Science resume: pandas, Python, regression model.",
                "Data Scientist job: Python and statistical modeling.",
                "Python",
                "supported",
            ),
            (
                "Data Science resume: pandas, Python, regression model.",
                "SDE job: Java, distributed systems, API design.",
                "Java",
                "not_evidenced",
            ),
            (
                "SDE resume: Java services, distributed systems, API design.",
                "SDE job: Java, distributed systems, API design.",
                "Java",
                "supported",
            ),
            (
                "Data Analyst resume: SQL, Tableau, dashboard reporting.",
                "Data Analyst job: SQL and dashboard reporting.",
                "SQL",
                "supported",
            ),
            (
                "Data Analyst resume: SQL, Tableau, dashboard reporting.",
                "ML Engineer job: model training and deployment.",
                "model deployment",
                "not_evidenced",
            ),
        ]
        responses = [
            model_analysis(
                requirements=[
                    {
                        "category": "technical_skills",
                        "requirement": job.split(":", 1)[1].strip(),
                        "importance": "essential",
                        "status": status,
                        "resume_evidence": (
                            resume.split(":", 1)[1].strip()
                            if status == "supported"
                            else "No clear evidence in the readable resume."
                        ),
                        "reason": f"Compared {skill} to the supplied resume.",
                    }
                ],
                skill=skill,
                status=status,
                source_bullet=(
                    resume.split(":", 1)[1].strip()
                    if status == "supported"
                    else "No clear evidence in the readable resume."
                ),
            )
            for resume, job, skill, status in matrix
        ]
        client = Mock()
        client.models.generate_content.side_effect = [
            Mock(text=json.dumps(response)) for response in responses
        ]

        with patch("llm_engine.get_client", return_value=client):
            results = [
                analyze_with_gemini(resume, job, f"matrix-{index}")
                for index, (resume, job, _, _) in enumerate(matrix)
            ]

        prompts = [
            call.kwargs["contents"]
            for call in client.models.generate_content.call_args_list
        ]
        for index, (resume, job, skill, _) in enumerate(matrix):
            self.assertIn(resume, prompts[index])
            self.assertIn(job, prompts[index])
            self.assertEqual(results[index]["skills"]["demonstrated"][0]["skill"], skill)
        self.assertEqual([result["match_score"] for result in results], [100, 0, 100, 100, 0])
        self.assertEqual(client.models.generate_content.call_count, len(matrix))

    def test_maps_gemini_rate_limit(self):
        client = Mock()
        client.models.generate_content.side_effect = APIError(
            429,
            {"message": "rate limited"},
        )
        with patch("llm_engine.get_client", return_value=client):
            with self.assertRaises(GeminiRateLimitError):
                analyze_with_gemini("resume", "job", "rate-limit")

    def test_maps_gemini_server_error(self):
        client = Mock()
        client.models.generate_content.side_effect = APIError(
            503,
            {"message": "unavailable"},
        )
        with (
            patch("llm_engine.get_client", return_value=client),
            patch("llm_engine.time.sleep") as sleep,
        ):
            with self.assertRaises(GeminiServiceUnavailableError):
                analyze_with_gemini("resume", "job", "server-error")
        self.assertEqual(client.models.generate_content.call_count, 3)
        self.assertEqual([call.args[0] for call in sleep.call_args_list], [1, 2])

    def test_maps_network_error(self):
        client = Mock()
        client.models.generate_content.side_effect = httpx.ConnectError("offline")
        with patch("llm_engine.get_client", return_value=client):
            with self.assertRaisesRegex(GeminiServiceError, "network"):
                analyze_with_gemini("resume", "job", "network-error")


if __name__ == "__main__":
    unittest.main()
