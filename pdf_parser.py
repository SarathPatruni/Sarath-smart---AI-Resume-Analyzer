from io import BytesIO

from pypdf import PdfReader
from pypdf.errors import PdfReadError, PdfStreamError


def extract_text_from_pdf(file_bytes: bytes) -> str:
    try:
        pdf_reader = PdfReader(BytesIO(file_bytes))
        if pdf_reader.is_encrypted:
            raise ValueError("Password-protected PDFs are not supported.")
        text = [
            page.extract_text() or ""
            for page in pdf_reader.pages
        ]
    except (PdfReadError, PdfStreamError) as exc:
        raise ValueError("The uploaded file is not a readable PDF.") from exc
    return "\n".join(text).strip()
