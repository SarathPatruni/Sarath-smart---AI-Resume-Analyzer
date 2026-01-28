# 📄 AI Smart Resume Analyzer

> **A Next-Gen Resume Screening Tool powered by RAG & Google Gemini AI.**
> *Stop matching keywords. Start understanding context.* 🚀

![Project Status](https://img.shields.io/badge/Status-Active-green)
![Python](https://img.shields.io/badge/Backend-FastAPI-blue)
![React](https://img.shields.io/badge/Frontend-React.js-cyan)
![AI](https://img.shields.io/badge/AI-Google%20Gemini-orange)

## 🌟 Overview

Traditional Application Tracking Systems (ATS) rely on blind keyword matching, often rejecting good candidates or shortlisting irrelevant ones.

**AI Smart Resume Analyzer** solves this by using **Semantic Understanding**.
It uses **RAG (Retrieval-Augmented Generation)** to compare a Resume against a Job Description (JD) contextually. It understands the difference between a "2027 Graduate" and a "Professional with 2 years experience," providing a strict "Shortlist" or "Reject" decision with a detailed explanation.

---

## 🚀 Key Features

* **🧠 Context-Aware Analysis:** Doesn't just look for words; checks experience, education, and constraints.
* **📂 RAG Architecture:** Uses **ChromaDB** to embed Job Descriptions and retrieve relevant rules for accurate screening.
* **🤖 Google Gemini Powered:** Leverages the **Gemini 1.5 Pro/Flash** model for logical reasoning and decision-making.
* **⚡ Real-Time Feedback:** Instantly tells *why* a profile was shortlisted or rejected.
* **📊 Clean UI:** Built with **React + Vite** for a smooth user experience.

---

## 🛠️ Tech Stack

### Backend
* **Language:** Python 3.10+
* **Framework:** FastAPI
* **AI Engine:** Google Gemini API (`google-generativeai`)
* **Vector DB:** ChromaDB
* **PDF Parsing:** PDFPlumber

### Frontend
* **Library:** React.js
* **Build Tool:** Vite
* **Styling:** CSS / Tailwind (optional)

---

## ⚙️ Installation & Setup

Follow these steps to run the project locally.

### 1. Clone the Repository
```bash
git clone [https://github.com/your-username/ai-resume-analyzer.git](https://github.com/your-username/ai-resume-analyzer.git)
cd ai-resume-analyzer
