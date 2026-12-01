import asyncio
import io
import unittest
from unittest.mock import patch

from fastapi import HTTPException, UploadFile
import httpx
from starlette.requests import Request
from starlette.responses import Response

from app import analyze_resume, app
from llm_engine import (
    GeminiRateLimitError,
    GeminiServiceError,
    GeminiServiceUnavailableError,
)


def make_request(request_id="test-request"):
    scope = {
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": "POST",
        "scheme": "http",
        "path": "/analyze_resume",
        "raw_path": b"/analyze_resume",
        "query_string": b"",
        "headers": [],
        "client": ("testclient", 123),
        "server": ("testserver", 80),
        "state": {"request_id": request_id},
    }
    return Request(scope)


def make_upload(content=b"%PDF-1.4 test content", filename="resume.pdf"):
    return UploadFile(file=io.BytesIO(content), filename=filename)


class AnalyzeResumeEndpointTests(unittest.IsolatedAsyncioTestCase):
    async def test_missing_form_field_is_rejected_by_api_schema(self):
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.post(
                "/analyze_resume",
                files={"resume_file": ("resume.pdf", b"%PDF-1.4", "application/pdf")},
                headers={"X-Request-ID": "60066de5-1689-4c70-b393-08bf5c45d10c"},
            )

        self.assertEqual(response.status_code, 422)
        self.assertEqual(
            response.headers["X-Request-ID"],
            "60066de5-1689-4c70-b393-08bf5c45d10c",
        )

    async def test_passes_extracted_resume_and_current_job_to_service(self):
        expected = {"match_score": 88, "decision": "SHORTLIST"}
        with (
            patch("app.Config.API_KEY", "test-api-key"),
            patch("app.extract_text_from_pdf", return_value=" Data Science resume\nPython experience ") as extract,
            patch("app.analyze_with_gemini", return_value=expected) as analyze,
        ):
            response = Response()
            result = await analyze_resume(
                make_request("flow-test"),
                response,
                make_upload(filename="data-science.pdf"),
                "  Data Science role requires Python.  ",
            )

        self.assertEqual(result, expected)
        extract.assert_called_once()
        analyze.assert_called_once_with(
            "Data Science resume Python experience",
            "Data Science role requires Python.",
            "flow-test",
        )
        self.assertEqual(response.headers["X-Request-ID"], "flow-test")

    async def test_rejects_missing_job_description(self):
        with self.assertRaises(HTTPException) as raised:
            await analyze_resume(
                make_request(),
                Response(),
                make_upload(),
                "   ",
            )

        self.assertEqual(raised.exception.status_code, 400)

    async def test_rejects_invalid_pdf_signature(self):
        with self.assertRaises(HTTPException) as raised:
            await analyze_resume(
                make_request(),
                Response(),
                make_upload(content=b"not a PDF"),
                "Engineer role",
            )

        self.assertEqual(raised.exception.status_code, 400)

    async def test_rejects_empty_extracted_text_without_calling_gemini(self):
        with (
            patch("app.extract_text_from_pdf", return_value=" \n\t "),
            patch("app.Config.API_KEY", "test-api-key"),
            patch("app.analyze_with_gemini") as analyze,
        ):
            with self.assertRaises(HTTPException) as raised:
                await analyze_resume(
                    make_request(),
                    Response(),
                    make_upload(),
                    "Engineer role",
                )

        self.assertEqual(raised.exception.status_code, 400)
        self.assertIn("Scanned or image-only", raised.exception.detail)
        analyze.assert_not_called()

    async def test_maps_rate_limit_to_retryable_api_error(self):
        with (
            patch("app.extract_text_from_pdf", return_value="Resume text"),
            patch("app.Config.API_KEY", "test-api-key"),
            patch("app.analyze_with_gemini", side_effect=GeminiRateLimitError("Rate limited")),
        ):
            with self.assertRaises(HTTPException) as raised:
                await analyze_resume(
                    make_request(),
                    Response(),
                    make_upload(),
                    "Engineer role",
                )

        self.assertEqual(raised.exception.status_code, 429)
        self.assertEqual(raised.exception.headers["Retry-After"], "30")

    async def test_maps_gemini_unavailable_to_retryable_api_error(self):
        with (
            patch("app.extract_text_from_pdf", return_value="Resume text"),
            patch("app.Config.API_KEY", "test-api-key"),
            patch(
                "app.analyze_with_gemini",
                side_effect=GeminiServiceUnavailableError("Gemini is temporarily unavailable."),
            ),
        ):
            with self.assertRaises(HTTPException) as raised:
                await analyze_resume(
                    make_request(),
                    Response(),
                    make_upload(),
                    "Engineer role",
                )

        self.assertEqual(raised.exception.status_code, 503)
        self.assertEqual(raised.exception.headers["Retry-After"], "5")

    async def test_maps_service_and_network_errors_without_fallback(self):
        for error in (
            GeminiServiceError("Malformed Gemini response"),
            GeminiServiceError("Network unavailable"),
        ):
            with (
                self.subTest(error=str(error)),
                patch("app.extract_text_from_pdf", return_value="Resume text"),
                patch("app.Config.API_KEY", "test-api-key"),
                patch("app.analyze_with_gemini", side_effect=error),
            ):
                with self.assertRaises(HTTPException) as raised:
                    await analyze_resume(
                        make_request(),
                        Response(),
                        make_upload(),
                        "Engineer role",
                    )

                self.assertEqual(raised.exception.status_code, 502)
                self.assertEqual(raised.exception.detail, str(error))


if __name__ == "__main__":
    unittest.main()
