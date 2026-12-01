import io
import unittest

from pypdf import PdfWriter

from pdf_parser import extract_text_from_pdf


class PdfParserTests(unittest.TestCase):
    def test_rejects_unreadable_pdf_bytes(self):
        with self.assertRaises(ValueError):
            extract_text_from_pdf(b"%PDF-not-a-valid-document")

    def test_returns_empty_text_for_scanned_or_blank_pdf(self):
        writer = PdfWriter()
        writer.add_blank_page(width=612, height=792)
        output = io.BytesIO()
        writer.write(output)

        self.assertEqual(extract_text_from_pdf(output.getvalue()), "")


if __name__ == "__main__":
    unittest.main()
