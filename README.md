# Mumbai ReDev.AI — Redevelopment Deal Room & Underwriting Co-Pilot

An AI-assisted Mumbai Real Estate Business Development & Techno-Commercial Underwriting platform built for evaluating housing society redevelopment proposals under **DCPR 2034**.

**Live App:** https://mumbai-redev-ai.vercel.app

## Core Capabilities
- **Cross-Document Proposal & PDF Auditor:** Ingests multi-page Marathi/English Property Register (PR) cards, Lease Deeds, Court Orders, and BMC DP 2034 Remarks (up to 10 files / 50 MB) to detect legal/commercial contradictions and flag low-confidence items (`[NEEDS CLARIFICATION]`).
- **Deterministic Feasibility Stress-Tester & Excel Export:** Models live construction cost (`Rs./sq.ft`), sale realization (`Rs./sq.ft`), finance burn, and downside sensitivity (`-Sale Price %` & `+Approval Delay Months`), exporting formatted `.xlsx` workbooks.
- **Active Mumbai Deal Pipeline:** Tracks society deals from initial screening through Development Agreement execution with DCPR 2034 compliance checks and Investment Committee briefs.

## Tech Stack
- **Frontend:** React, Vite, Responsive CSS
- **Backend:** Java 17, Spring Boot, Apache PDFBox, Apache POI (`.xlsx`), Gemini Multimodal API
- **Database & Hosting:** MySQL (Aiven), Docker (Render), Vercel

---
**Built by:** [Prateek Chaudhari](https://github.com/Prateeek-555)
