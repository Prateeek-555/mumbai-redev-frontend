import { useEffect, useState } from "react";
import "./App.css";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
const DEALS_API = `${API_BASE}/api/deals`;
const AUDIT_API = `${API_BASE}/api/audit`;


const GHATKOPAR_SAMPLE_TEXT = `Broker Proposal: Joint Redevelopment of Swami Lilashah CHS (9 Bldgs, ~7,000 sq.m) & Sukh Shantiniketan CHS (5 Bldgs, ~8,000 sq.m), Ghatkopar West near R City Mall. Combined Plot: ~15,000 sq.m.
Asking Terms: ₹15 Cr Deposit combined + ₹50 Cr to Landowner (Negotiable), 30% Extra Carpet Area, ₹75/sq.ft Transit Rent, ₹1,000/sq.ft Corpus, ₹50,000 shifting.
Data Room Findings Attached:
1. Swami Lilashah PR Card (CTS 211): C-1 Society Freehold since 1975, but adjacent CTS 2265/A/1/A & 133 show Agricultural/Court Administrator names & third-party builder carve-outs (Enrich Construction, Dombivli Properties). BMC RG shortfall caps FSI to 1.93; CTS 211 missing on DP 2034 sheet.
2. Sukh Shantiniketan (CTS 2266): 99-year Lease (56 yrs elapsed), 1963 Agreement for Lease subject to Court minor sanction & non-veg/F&B retail restriction. Bombay HC WP 2683/2020 withdrawn to City Civil Court (pending suit with Kothari family). Society handwritten sheet asks ₹80/sq.ft rent + Jain Temple & notes 2 DP roads cutting through plot + CSMIA Air Funnel height restriction. Tentative working assumes 30m road FSI (31,911 sq.m saleable) vs alternate sheet showing 16,738 sq.m.`;

const PRESETS = {
  OSHIWARA: {
    projectName: "Oshiwara One Universe (DCPR 33(5) - 8 MHADA Societies)",
    saleableCarpetSqft: 455989,
    saleRatePerSqft: 43500,
    otherRevenueCr: 589.32,
    totalConstructionSqft: 1786815,
    constructionRatePerSqft: 5500,
    approvalsAndTdrCr: 413.14,
    landownerAndDepositCr: 0,
    memberRentAndCorpusCr: 163.52,
    adminMarketingMiscCr: 341.47,
    interestRatePercent: 18,
    baseDurationMonths: 36,
    priceDropStressPercent: 10,
    approvalDelayMonths: 12,
    brokerClaimedSurplusCr: 539.27,
  },
  GHATKOPAR: {
    projectName: "Sukh Shantiniketan & Swami Lilashah (Ghatkopar West)",
    saleableCarpetSqft: 324244,
    saleRatePerSqft: 23000,
    otherRevenueCr: 27.0,
    totalConstructionSqft: 679197,
    constructionRatePerSqft: 5200,
    approvalsAndTdrCr: 124.0,
    landownerAndDepositCr: 65.0,
    memberRentAndCorpusCr: 41.0,
    adminMarketingMiscCr: 103.0,
    interestRatePercent: 18,
    baseDurationMonths: 42,
    priceDropStressPercent: 10,
    approvalDelayMonths: 12,
    brokerClaimedSurplusCr: 320.0,
  },
  SOBO_LUXURY: {
    projectName: "Worli Sea-Face Ultra-Luxury Tower (DCPR 33(7)(B))",
    saleableCarpetSqft: 145000,
    saleRatePerSqft: 95000,
    otherRevenueCr: 65.0,
    totalConstructionSqft: 340000,
    constructionRatePerSqft: 9500,
    approvalsAndTdrCr: 185.0,
    landownerAndDepositCr: 0,
    memberRentAndCorpusCr: 78.0,
    adminMarketingMiscCr: 140.0,
    interestRatePercent: 16,
    baseDurationMonths: 48,
    priceDropStressPercent: 10,
    approvalDelayMonths: 12,
    brokerClaimedSurplusCr: 490.0,
  },
};

const STAGES = [
  "LEAD_IDENTIFIED",
  "SOCIETY_79A_AND_CONSENT",
  "ARCHITECT_FEASIBILITY",
  "LEGAL_AND_LIAISON_CLEARANCE",
  "TENDER_AND_OFFER_SUBMITTED",
  "DEVELOPMENT_AGREEMENT_SIGNED",
];

const formatLabel = (str) => str.replace(/_/g, " ");

const cleanStatusLabel = (status) => {
  if (status === "GREEN_DA_READY" || status === "DA Ready") return "DA Ready";
  if (status === "RED_DEAL_BLOCKER" || status === "Deal Blocker") return "Deal Blocker";
  return "Action Required";
};

const badgeClass = (status) => {
  const lbl = cleanStatusLabel(status);
  if (lbl === "DA Ready") return "badge badge-ready";
  if (lbl === "Deal Blocker") return "badge badge-blocker";
  return "badge badge-action";
};
const renderFormattedReport = (text) =>
    text.split("\n").map((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return <div key={idx} style={{ height: "6px" }} />;
      if (/^[1-4]\.\s+[A-Z\s&-]+$/.test(trimmed) || trimmed.endsWith(":")) {
        return <div key={idx} className="report-heading">{trimmed}</div>;
      }
      return <div key={idx} className="report-line">{trimmed}</div>;
    });

export default function App() {
  const [activeTab, setActiveTab] = useState("AUDITOR");

  // Tab 1: PDF & Cross-Document Auditor + Integrated Follow-Up Q&A
  const [brokerText, setBrokerText] = useState(GHATKOPAR_SAMPLE_TEXT);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditReport, setAuditReport] = useState("");
  const [auditedFileNames, setAuditedFileNames] = useState([]);
  const [followupQuestion, setFollowupQuestion] = useState("");
  const [followupLoading, setFollowupLoading] = useState(false);
  const [followupHistory, setFollowupHistory] = useState([]);

  // Tab 2: Feasibility Stress-Tester & .xlsx Export
  const [stressInputs, setStressInputs] = useState(PRESETS.OSHIWARA);
  const [stressResult, setStressResult] = useState(null);
  const [excelLoading, setExcelLoading] = useState(false);

  // Tab 3: Active Mumbai Pipeline
  const [deals, setDeals] = useState([]);
  const [selectedDeal, setSelectedDeal] = useState(null);
  const [stageNotice, setStageNotice] = useState("");
  const [briefLoading, setBriefLoading] = useState(false);
  const [briefOutput, setBriefOutput] = useState(null);

  const [showAddDeal, setShowAddDeal] = useState(false);
  const [newDeal, setNewDeal] = useState({
    societyName: "", locality: "", zone: "Suburbs", dcprScheme: "REG_33_7_B",
    plotAreaSqm: 2500, frontRoadWidthMeters: 12.2, rearRoadWidthMeters: 9.0,
    totalMembers: 40, existingCarpetAreaSqft: 32000, memberConsentPercent: 72,
    conveyanceDeedComplete: true, section79ACompliant: true, titleClear: true,
    reservationRemark: "None", currentStage: "LEAD_IDENTIFIED",
  });

  const handleAddDeal = async (e) => {
    e.preventDefault();
    const res = await fetch(DEALS_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newDeal),
    });
    const created = await res.json();
    setShowAddDeal(false);
    setNewDeal({ ...newDeal, societyName: "", locality: "" });
    setSelectedDeal(created);
    setStageNotice(`Added ${created.societyName} to Mumbai pipeline.`);
    fetchDeals(created.id);
  };

  const handleDeleteDeal = async (id) => {
    await fetch(`${DEALS_API}/${id}`, { method: "DELETE" });
    setSelectedDeal(null);
    setStageNotice("Deal removed from pipeline.");
    fetchDeals();
  };


  const runStressTest = async (payload = stressInputs) => {
    const res = await fetch(`${AUDIT_API}/stress-test`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    setStressResult(data);
  };

  const fetchDeals = async (selectId = null) => {
    const res = await fetch(DEALS_API);
    const data = await res.json();
    setDeals(data);
    if (selectId) {
      const found = data.find((d) => d.id === selectId);
      if (found) setSelectedDeal(found);
    } else if (data.length > 0 && !selectedDeal) {
      setSelectedDeal(data[0]);
    }
  };

  useEffect(() => {
    runStressTest(PRESETS.OSHIWARA);
    fetchDeals();
  }, []);

  const handleRunAudit = async () => {
    setAuditLoading(true);
    setFollowupHistory([]);
    const formData = new FormData();
    formData.append("brokerText", brokerText);
    uploadedFiles.forEach((f) => formData.append("files", f));

    const res = await fetch(`${AUDIT_API}/cross-check`, {
      method: "POST",
      body: formData,
    });
    const data = await res.json();
    setAuditReport(data.auditReport || data.message || "Audit complete.");
    setAuditedFileNames(data.filesAudited || []);
    setAuditLoading(false);
  };

  const handleAskFollowup = async (e) => {
    e.preventDefault();
    if (!followupQuestion.trim() || !auditReport) return;
    const q = followupQuestion.trim();
    setFollowupQuestion("");
    setFollowupLoading(true);

    const formData = new FormData();
    formData.append(
        "brokerText",
        `PREVIOUS AUDIT REPORT:\n${auditReport}\n\nORIGINAL PROPOSAL CONTEXT:\n${brokerText}\n\nEXECUTIVE FOLLOW-UP QUESTION TO ANSWER CONCISELY & ACCURATELY:\n${q}`
    );
    const res = await fetch(`${AUDIT_API}/cross-check`, { method: "POST", body: formData });
    const data = await res.json();
    setFollowupHistory((prev) => [...prev, { q, a: data.auditReport || data.message }]);
    setFollowupLoading(false);
  };

  const handleDownloadExcel = async () => {
    setExcelLoading(true);
    const res = await fetch(`${AUDIT_API}/export-excel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(stressInputs),
    });
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Mumbai_ReDev_Underwriting.xlsx";
    a.click();
    window.URL.revokeObjectURL(url);
    setExcelLoading(false);
  };

  const handleSaveAuditedDeal = async () => {
    if (!auditReport) return;
    const res = await fetch(`${AUDIT_API}/save-to-pipeline`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ auditReport }),
    });
    const saved = await res.json();
    await fetchDeals(saved.id);
    setStageNotice(`Saved "${saved.societyName}" from PDF Audit into Active Pipeline!`);
    setActiveTab("PIPELINE");
  };

  const handleStageChange = async (newStage) => {
    const res = await fetch(`${DEALS_API}/${selectedDeal.id}/stage`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: newStage }),
    });
    const updated = await res.json();
    setSelectedDeal(updated);
    setStageNotice(`Stage updated to ${formatLabel(newStage)} — compliance gates verified.`);
    fetchDeals(updated.id);
  };

  const handleGenerateBrief = async (documentType, title) => {
    setBriefLoading(true);
    const res = await fetch(`${DEALS_API}/${selectedDeal.id}/ai-deliverable`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ documentType }),
    });
    const data = await res.json();
    setBriefOutput({ title, content: data.generatedContent });
    setBriefLoading(false);
  };
  return (
      <div>
        <header className="topbar">
          <div className="topbar-inner">
            <div className="brand-box">
              <svg width="34" height="34" viewBox="0 0 36 36" fill="none">
                <rect width="36" height="36" rx="9" fill="#EA580C" />
                <path d="M10 25V13L18 9L26 13V25H21V17H15V25H10Z" fill="#FFFFFF" />
              </svg>
              <div>
                <div className="brand-title">Mumbai ReDev.AI</div>
              </div>
              <span className="brand-tag">Mumbai BD &amp; Underwriting</span>
            </div>

            <nav className="top-tabs">
              <button
                  className={`tab-btn ${activeTab === "AUDITOR" ? "active" : ""}`}
                  onClick={() => setActiveTab("AUDITOR")}
              >
                Proposal &amp; PDF Auditor
              </button>
              <button
                  className={`tab-btn ${activeTab === "STRESS" ? "active" : ""}`}
                  onClick={() => setActiveTab("STRESS")}
              >
                Feasibility Stress-Tester
              </button>
              <button
                  className={`tab-btn ${activeTab === "PIPELINE" ? "active" : ""}`}
                  onClick={() => setActiveTab("PIPELINE")}
              >
                Active Deal Pipeline ({deals.length})
              </button>
            </nav>
          </div>
        </header>

        <main className="main-wrap">
          {activeTab === "AUDITOR" && (
              <div>
                <div className="section-head">
                  <div>
                    <h1>Cross-Document Proposal &amp; Data-Room Auditor</h1>
                    <p>Drop raw Marathi/English PR cards, lease deeds, court orders, or broker proposals to catch contradictions in seconds.</p>
                  </div>
                  <div style={{ display: "flex", gap: "10px" }}>
                    <button
                        className="btn-outline"
                        onClick={() => {
                          setBrokerText(GHATKOPAR_SAMPLE_TEXT);
                          setUploadedFiles([]);
                          setAuditReport("");
                          setFollowupHistory([]);
                        }}
                    >
                      Load Ghatkopar West Case Study
                    </button>
                    <button
                        className="btn-outline"
                        onClick={() => {
                          setBrokerText("");
                          setUploadedFiles([]);
                          setAuditReport("");
                          setFollowupHistory([]);
                        }}
                    >
                      Clear Workspace
                    </button>
                  </div>
                </div>

                <div className="card">
                  <label className="dropzone" style={{ display: "block" }}>
                    <input
                        type="file"
                        multiple
                        accept=".pdf,image/*"
                        style={{ display: "none" }}
                        onChange={(e) => {
                          const picked = Array.from(e.target.files);
                          if (picked.length > 10) {
                            alert("Maximum 10 files allowed per audit batch. Only the first 10 files were selected.");
                            setUploadedFiles(picked.slice(0, 10));
                          } else {
                            setUploadedFiles(picked);
                          }
                        }}
                    />
                    <div style={{ fontWeight: 700, fontSize: "14px", color: "#111827" }}>
                      Click to Attach Data-Room PDFs or Scans (PR Cards, Lease Deeds, Court Orders, DP Remarks)
                    </div>
                    <div style={{ fontSize: "12.5px", color: "#6b7280", marginTop: "4px" }}>
                      Upload up to 10 files (50 MB max) &bull; Reads Marathi &amp; English scans natively &bull; Flags low-confidence items automatically
                    </div>

                    {uploadedFiles.length > 0 && (
                        <div style={{ marginTop: "10px", fontSize: "12.5px", fontWeight: 700, color: "#ea580c" }}>
                          Attached ({uploadedFiles.length}): {uploadedFiles.map((f) => f.name).join(", ")}
                        </div>
                    )}
                  </label>

                  <div className="field-box">
                    <label>Broker WhatsApp Forward / Proposal Notes (Optional if PDFs attached)</label>
                    <textarea
                        className="textarea-box"
                        placeholder="Paste broker WhatsApp message, society asking terms, or working notes here..."
                        value={brokerText}
                        onChange={(e) => setBrokerText(e.target.value)}
                    />
                  </div>

                  <button className="btn-orange" disabled={auditLoading} onClick={handleRunAudit}>
                    {auditLoading ? "Auditing Documents & Cross-Checking Terms..." : "Run Cross-Document Audit"}
                  </button>

                  {auditReport && (
                      <div className="report-card">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <strong style={{ fontSize: "15px", color: "#111827" }}>
                            Executive Due-Diligence &amp; Contradiction Report
                            {auditedFileNames.length > 0 ? ` (${auditedFileNames.length} Files Audited)` : ""}
                          </strong>
                          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                            <button className="btn-orange" style={{ padding: "8px 14px", fontSize: "12.5px" }} onClick={handleSaveAuditedDeal}>
                              + Save Deal to Pipeline
                            </button>
                            <button className="btn-outline" onClick={() => navigator.clipboard.writeText(auditReport)}>
                              Copy Report
                            </button>
                          </div>
                        </div>

                        <div className="report-text">{renderFormattedReport(auditReport)}</div>


                        {followupHistory.map((item, i) => (
                            <div key={i} className="followup-card">
                              <div style={{ fontSize: "13px", fontWeight: 800, color: "#ea580c" }}>Q: {item.q}</div>
                              <div className="report-text" style={{ marginTop: "8px" }}>{renderFormattedReport(item.a)}</div>
                            </div>
                        ))}


                        <form className="followup-box" onSubmit={handleAskFollowup}>
                          <input
                              className="followup-input"
                              placeholder="Ask a follow-up doubt on this audit (e.g., What if we exclude Shantiniketan and bid only on Swami Lilashah?)"
                              value={followupQuestion}
                              onChange={(e) => setFollowupQuestion(e.target.value)}
                          />
                          <button type="submit" className="btn-orange" disabled={followupLoading}>
                            {followupLoading ? "Analyzing..." : "Ask Doubt"}
                          </button>
                        </form>
                      </div>
                  )}
                </div>
              </div>
          )}

          {activeTab === "STRESS" && (
            <div>
                <div className="section-head">
                  <div>
                    <h1>Techno-Commercial Feasibility Stress-Tester</h1>
                    <p>Adjust construction cost, sale rate, and delay timelines live to stress-test broker projections and export to Excel / Google Sheets.</p>
                  </div>
                  <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                    <button
                        className="btn-outline"
                        onClick={() => {
                          setStressInputs(PRESETS.OSHIWARA);
                          runStressTest(PRESETS.OSHIWARA);
                        }}
                    >
                      Oshiwara 33(5)
                    </button>
                    <button
                        className="btn-outline"
                        onClick={() => {
                          setStressInputs(PRESETS.GHATKOPAR);
                          runStressTest(PRESETS.GHATKOPAR);
                        }}
                    >
                      Ghatkopar West
                    </button>
                    <button
                        className="btn-outline"
                        onClick={() => {
                          setStressInputs(PRESETS.SOBO_LUXURY);
                          runStressTest(PRESETS.SOBO_LUXURY);
                        }}
                    >
                      SoBo Ultra-Luxury
                    </button>
                    <button className="btn-orange" disabled={excelLoading} onClick={handleDownloadExcel}>
                      {excelLoading ? "Preparing Workbook..." : "Export Excel (.xlsx)"}
                    </button>
                  </div>
                </div>

                {stressResult && (
                    <div>
                      <div className={`banner ${stressResult.underwritingVerdict === "Deal Blocker" ? "banner-blocker" : stressResult.underwritingVerdict === "DA Ready" ? "banner-ready" : "banner-action"}`}>
                  <span>
                    Underwriting Verdict: <strong>{stressResult.underwritingVerdict}</strong> &mdash; Stressed Net Surplus is{" "}
                    <strong>&#8377;{stressResult.stressedSurplusCr} Cr ({stressResult.stressedMarginPercent}% margin)</strong> vs. Broker Claimed &#8377;{stressResult.brokerClaimedSurplusCr} Cr
                  </span>
                        <span className={badgeClass(stressResult.underwritingVerdict)}>{stressResult.underwritingVerdict}</span>
                      </div>

                      <div className="grid-4">
                        <div className="metric-card">
                          <div className="m-label">Broker Claimed Surplus</div>
                          <div className="m-val">&#8377;{stressResult.brokerClaimedSurplusCr} Cr</div>
                        </div>
                        <div className="metric-card">
                          <div className="m-label">Adjusted Base Surplus</div>
                          <div className="m-val" style={{ color: "#ea580c" }}>
                            &#8377;{stressResult.baseSurplusCr} Cr ({stressResult.baseMarginPercent}%)
                          </div>
                        </div>
                        <div className="metric-card">
                          <div className="m-label">Stressed Surplus (-Price &amp; +Delay)</div>
                          <div className="m-val" style={{ color: stressResult.stressedSurplusCr < 0 ? "#dc2626" : "#111827" }}>
                            &#8377;{stressResult.stressedSurplusCr} Cr ({stressResult.stressedMarginPercent}%)
                          </div>
                        </div>
                        <div className="metric-card">
                          <div className="m-label">Delay Interest Burn (+{stressInputs.approvalDelayMonths}m)</div>
                          <div className="m-val" style={{ color: "#b45309" }}>+&#8377;{stressResult.delayInterestBurnCr} Cr</div>
                        </div>
                      </div>

                      <div className="card">
                        <div style={{ fontWeight: 700, fontSize: "15px", marginBottom: "16px" }}>
                          Editable Project &amp; Execution Assumptions ({stressInputs.projectName})
                        </div>
                        <div className="grid-3">
                          <div className="field-box">
                            <label>Saleable RERA Carpet (sq.ft)</label>
                            <input type="number" value={stressInputs.saleableCarpetSqft} onChange={(e) => setStressInputs({ ...stressInputs, saleableCarpetSqft: Number(e.target.value) })} />
                          </div>
                          <div className="field-box">
                            <label>Expected Sale Rate (Rs./sq.ft)</label>
                            <input type="number" value={stressInputs.saleRatePerSqft} onChange={(e) => setStressInputs({ ...stressInputs, saleRatePerSqft: Number(e.target.value) })} />
                          </div>
                          <div className="field-box">
                            <label>Commercial &amp; Parking Rev (Rs. Cr)</label>
                            <input type="number" step="0.1" value={stressInputs.otherRevenueCr} onChange={(e) => setStressInputs({ ...stressInputs, otherRevenueCr: Number(e.target.value) })} />
                          </div>
                          <div className="field-box">
                            <label>Total Construction BUA (sq.ft)</label>
                            <input type="number" value={stressInputs.totalConstructionSqft} onChange={(e) => setStressInputs({ ...stressInputs, totalConstructionSqft: Number(e.target.value) })} />
                          </div>
                          <div className="field-box">
                            <label>Construction &amp; Luxury Spec Cost (Rs./sq.ft)</label>
                            <input type="number" value={stressInputs.constructionRatePerSqft} onChange={(e) => setStressInputs({ ...stressInputs, constructionRatePerSqft: Number(e.target.value) })} />
                          </div>
                          <div className="field-box">
                            <label>Approvals, Premium &amp; TDR (Rs. Cr)</label>
                            <input type="number" step="0.1" value={stressInputs.approvalsAndTdrCr} onChange={(e) => setStressInputs({ ...stressInputs, approvalsAndTdrCr: Number(e.target.value) })} />
                          </div>
                        </div>
                        <div className="grid-3" style={{ marginTop: "14px" }}>
                          <div className="field-box">
                            <label>Landowner Payout &amp; Deposit (Rs. Cr)</label>
                            <input type="number" step="0.1" value={stressInputs.landownerAndDepositCr} onChange={(e) => setStressInputs({ ...stressInputs, landownerAndDepositCr: Number(e.target.value) })} />
                          </div>
                          <div className="field-box">
                            <label>Member Rent &amp; Corpus (Rs. Cr)</label>
                            <input type="number" step="0.1" value={stressInputs.memberRentAndCorpusCr} onChange={(e) => setStressInputs({ ...stressInputs, memberRentAndCorpusCr: Number(e.target.value) })} />
                          </div>
                          <div className="field-box">
                            <label>Finance Interest Rate (% p.a.)</label>
                            <input type="number" step="0.5" value={stressInputs.interestRatePercent} onChange={(e) => setStressInputs({ ...stressInputs, interestRatePercent: Number(e.target.value) })} />
                          </div>
                          <div className="field-box">
                            <label>Base Timeline (Months)</label>
                            <input type="number" value={stressInputs.baseDurationMonths} onChange={(e) => setStressInputs({ ...stressInputs, baseDurationMonths: Number(e.target.value) })} />
                          </div>
                          <div className="field-box">
                            <label>Sale Price Drop Stress (-%)</label>
                            <input type="number" value={stressInputs.priceDropStressPercent} onChange={(e) => setStressInputs({ ...stressInputs, priceDropStressPercent: Number(e.target.value) })} />
                          </div>
                          <div className="field-box">
                            <label>Approval Delay Stress (+Months)</label>
                            <input type="number" value={stressInputs.approvalDelayMonths} onChange={(e) => setStressInputs({ ...stressInputs, approvalDelayMonths: Number(e.target.value) })} />
                          </div>
                        </div>
                        <div style={{ marginTop: "18px" }}>
                          <button className="btn-orange" onClick={() => runStressTest(stressInputs)}>
                            Recalculate Underwriting &amp; Stress Test
                          </button>
                        </div>
                      </div>
                    </div>
                )}
              <div className="card" style={{ marginTop: "20px" }}>
                <div style={{ fontWeight: 700, fontSize: "15px", marginBottom: "6px" }}>
                  Negotiation Benchmark: Broker Asking Terms vs. Risk-Adjusted Counter-Offer
                </div>
                <div style={{ fontSize: "12.5px", color: "#6b7280" }}>
                  Protects developer margin against approval delays, unverified FSI assumptions, and upfront landowner exposure.
                </div>
                <table className="compare-table">
                  <thead>
                  <tr>
                    <th>Commercial / Legal Term</th>
                    <th>Typical Broker / Society Ask</th>
                    <th>Recommended Developer Counter-Stance</th>
                  </tr>
                  </thead>
                  <tbody>
                  <tr>
                    <td><strong>Upfront Landowner / Corpus Payout</strong></td>
                    <td>100% upfront at DA signing (e.g., Rs.{stressInputs.landownerAndDepositCr} Cr exposure)</td>
                    <td><strong>Milestone-linked Escrow:</strong> 15% on Title/Litigation clearance, 35% on IOD, 50% on CC</td>
                  </tr>
                  <tr>
                    <td><strong>Construction &amp; Finish Specification</strong></td>
                    <td>Assumes basic suburban cost (Rs.3,500–4,500/sq.ft)</td>
                    <td><strong>Institutional Grade:</strong> Underwritten at <strong>Rs.{stressInputs.constructionRatePerSqft.toLocaleString()}/sq.ft</strong></td>
                  </tr>
                  <tr>
                    <td><strong>Transit Rent &amp; Escalation</strong></td>
                    <td>Immediate rent from vacating + 10% annual escalation</td>
                    <td><strong>Capped Escalation:</strong> Rent starts strictly post-vacant possession; 5% escalation post-36m</td>
                  </tr>
                  <tr>
                    <td><strong>Downside Margin Protection</strong></td>
                    <td>Zero buffer for price dip or BMC/MHADA delay</td>
                    <td><strong>Stress-Tested:</strong> Audited for -{stressInputs.priceDropStressPercent}% price dip &amp; +{stressInputs.approvalDelayMonths}m delay</td>
                  </tr>
                  </tbody>
                </table>
              </div>
              </div>
          )}

          {activeTab === "PIPELINE" && (
              <div>
                <div className="section-head">
                    <div>
                      <h1>Active Mumbai Redevelopment Pipeline</h1>
                      <p>Track society deals from initial screening through Development Agreement execution.</p>
                    </div>
                    <button className="btn-orange" onClick={() => setShowAddDeal(!showAddDeal)}>
                      {showAddDeal ? "Close Form" : "+ Add Society Deal"}
                    </button>
                  </div>

                  {showAddDeal && (
                      <form className="card" style={{ marginBottom: "20px" }} onSubmit={handleAddDeal}>
                        <div style={{ fontWeight: 700, fontSize: "15px", marginBottom: "14px" }}>Add New Society to Pipeline</div>
                        <div className="grid-3">
                          <div className="field-box"><label>Society Name</label><input required value={newDeal.societyName} onChange={(e) => setNewDeal({ ...newDeal, societyName: e.target.value })} /></div>
                          <div className="field-box"><label>Locality (e.g. Worli, Juhu, Ghatkopar)</label><input required value={newDeal.locality} onChange={(e) => setNewDeal({ ...newDeal, locality: e.target.value })} /></div>
                          <div className="field-box"><label>Zone</label><select value={newDeal.zone} onChange={(e) => setNewDeal({ ...newDeal, zone: e.target.value })}><option value="Island City">Island City</option><option value="Suburbs">Suburbs</option></select></div>
                          <div className="field-box">
                            <label>DCPR 2034 Regulation</label>
                            <select value={newDeal.dcprScheme} onChange={(e) => setNewDeal({ ...newDeal, dcprScheme: e.target.value })}>
                              <option value="REG_33_7_B">DCPR 33(7)(B) - Private Society</option>
                              <option value="REG_33_5">DCPR 33(5) - MHADA Layout</option>
                              <option value="REG_33_7">DCPR 33(7) - Cessed Building</option>
                              <option value="REG_33_9">DCPR 33(9) - Cluster Redevelopment</option>
                              <option value="REG_33_10">DCPR 33(10) - Slum (SRA)</option>
                            </select>
                          </div>

                          <div className="field-box"><label>Plot Area (sq.m)</label><input type="number" required value={newDeal.plotAreaSqm} onChange={(e) => setNewDeal({ ...newDeal, plotAreaSqm: Number(e.target.value) })} /></div>
                          <div className="field-box"><label>Front Road (m)</label><input type="number" step="0.1" required value={newDeal.frontRoadWidthMeters} onChange={(e) => setNewDeal({ ...newDeal, frontRoadWidthMeters: Number(e.target.value) })} /></div>
                          <div className="field-box"><label>Member Consent (%)</label><input type="number" required value={newDeal.memberConsentPercent} onChange={(e) => setNewDeal({ ...newDeal, memberConsentPercent: Number(e.target.value) })} /></div>
                          <div className="field-box" style={{ gridColumn: "span 2" }}>
                            <label>DP / RG Reservation or Setback Remark</label>
                            <input
                                placeholder="e.g., None, RG Shortfall, DP Road Setback, Nalla Buffer"
                                value={newDeal.reservationRemark}
                                onChange={(e) => setNewDeal({ ...newDeal, reservationRemark: e.target.value })}
                            />
                          </div>
                        </div>

                        <div style={{ display: "flex", gap: "20px", flexWrap: "wrap", marginTop: "14px", fontSize: "13px", fontWeight: 600 }}>
                          <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                            <input type="checkbox" checked={newDeal.titleClear} onChange={(e) => setNewDeal({ ...newDeal, titleClear: e.target.checked })} />
                            Clear Title
                          </label>
                          <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                            <input type="checkbox" checked={newDeal.conveyanceDeedComplete} onChange={(e) => setNewDeal({ ...newDeal, conveyanceDeedComplete: e.target.checked })} />
                            Conveyance / Deemed Conveyance
                          </label>
                          <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                            <input type="checkbox" checked={newDeal.section79ACompliant} onChange={(e) => setNewDeal({ ...newDeal, section79ACompliant: e.target.checked })} />
                            Section 79A Resolution Done
                          </label>
                        </div>

                        <div style={{ marginTop: "14px", display: "flex", gap: "10px" }}>
                          <button type="submit" className="btn-orange">Save &amp; Run Audit</button>
                        </div>
                      </form>
                  )}

                <div className="pipeline-grid">
                  <div>
                    {deals.map((deal) => (
                        <div
                            key={deal.id}
                            className={`deal-tile ${selectedDeal?.id === deal.id ? "selected" : ""}`}
                            onClick={() => {
                              setSelectedDeal(deal);
                              setStageNotice("");
                              setBriefOutput(null);
                            }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
                            <strong style={{ fontSize: "14.5px", color: "#111827" }}>{deal.societyName}</strong>
                            <span className={badgeClass(deal.triageStatus)}>{cleanStatusLabel(deal.triageStatus)}</span>
                          </div>
                          <div style={{ fontSize: "12.5px", color: "#6b7280", marginTop: "5px" }}>
                            {deal.locality} ({deal.zone}) &bull; {deal.plotAreaSqm} sq.m &bull; Consent {deal.memberConsentPercent}%
                          </div>
                        </div>
                    ))}
                  </div>

                  {selectedDeal && (
                      <div className="card">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", paddingBottom: "16px", borderBottom: "1px solid #e5e7eb" }}>
                          <div>
                            <h2 style={{ fontSize: "19px", fontWeight: 800 }}>{selectedDeal.societyName}</h2>
                            <div style={{ fontSize: "13px", color: "#6b7280", marginTop: "4px" }}>
                              {selectedDeal.locality} ({selectedDeal.zone}) &bull; {formatLabel(selectedDeal.dcprScheme)}
                            </div>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <span className={badgeClass(selectedDeal.triageStatus)}>{cleanStatusLabel(selectedDeal.triageStatus)}</span>
                            <button className="btn-outline" style={{ color: "#dc2626", borderColor: "#fecaca" }} onClick={() => handleDeleteDeal(selectedDeal.id)}>
                              Delete
                            </button>
                          </div>

                        </div>

                        <div className="grid-3" style={{ marginTop: "16px" }}>
                          <div className="metric-card" style={{ padding: "12px 14px" }}>
                            <div className="m-label">Plot Area</div>
                            <div style={{ fontSize: "16px", fontWeight: 700, marginTop: "4px" }}>{selectedDeal.plotAreaSqm.toLocaleString()} sq.m</div>
                          </div>
                          <div className="metric-card" style={{ padding: "12px 14px" }}>
                            <div className="m-label">Front / Rear Road</div>
                            <div style={{ fontSize: "16px", fontWeight: 700, marginTop: "4px" }}>{selectedDeal.frontRoadWidthMeters}m / {selectedDeal.rearRoadWidthMeters}m</div>
                          </div>
                          <div className="metric-card" style={{ padding: "12px 14px" }}>
                            <div className="m-label">Member Consent</div>
                            <div style={{ fontSize: "16px", fontWeight: 700, marginTop: "4px" }}>{selectedDeal.memberConsentPercent}% ({selectedDeal.totalMembers} Members)</div>
                          </div>
                        </div>

                        <div style={{ marginTop: "18px" }}>
                          <div style={{ fontSize: "12px", fontWeight: 700, color: "#6b7280", textTransform: "uppercase", marginBottom: "8px" }}>
                            Deal Stage Progression
                          </div>
                          <select
                              value={selectedDeal.currentStage}
                              onChange={(e) => handleStageChange(e.target.value)}
                              style={{ padding: "10px 12px", borderRadius: "9px", border: "1px solid #e5e7eb", fontFamily: "inherit", fontWeight: 600, fontSize: "13.5px" }}
                          >
                            {STAGES.map((st) => (
                                <option key={st} value={st}>{formatLabel(st)}</option>
                            ))}
                          </select>
                        </div>

                        <div style={{ marginTop: "18px" }}>
                          <div style={{ fontSize: "12px", fontWeight: 700, color: "#6b7280", textTransform: "uppercase", marginBottom: "8px" }}>
                            Regulatory &amp; Liaison Audit Findings
                          </div>
                          {selectedDeal.regulatoryAlerts.map((alert, idx) => {
                            const isBlocker = alert.includes("BLOCKER") || alert.includes("VIOLATION") || alert.includes("ELIGIBILITY");
                            const isClear = alert.includes("CLEAR TRIAGE");
                            return (
                                <div key={idx} className={`alert-pill-row ${isBlocker ? "blocker" : isClear ? "clear" : ""}`}>
                                  {alert}
                                </div>
                            );
                          })}
                        </div>

                        <div style={{ marginTop: "20px", paddingTop: "16px", borderTop: "1px solid #e5e7eb" }}>
                          <div style={{ fontSize: "12px", fontWeight: 700, color: "#6b7280", textTransform: "uppercase", marginBottom: "10px" }}>
                            Executive Deal Brief &amp; Negotiation Co-Pilot
                          </div>
                          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                            <button className="btn-orange" disabled={briefLoading} onClick={() => handleGenerateBrief("IC_MEMO", "Investment Committee Preliminary Deal Note")}>
                              {briefLoading ? "Drafting..." : "Investment Committee Note"}
                            </button>
                            <button className="btn-outline" disabled={briefLoading} onClick={() => handleGenerateBrief("LEGAL_LIAISON_CHECKLIST", "Legal & Liaison Due-Diligence Checklist")}>
                              Legal &amp; Liaison Checklist
                            </button>
                            <button className="btn-outline" disabled={briefLoading} onClick={() => handleGenerateBrief("SOCIETY_PITCH", "Managing Committee Outreach Letter")}>
                              Managing Committee Pitch
                            </button>
                          </div>

                          {briefOutput && (
                              <div className="report-card">
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                  <strong>{briefOutput.title}</strong>
                                  <button className="btn-outline" onClick={() => navigator.clipboard.writeText(briefOutput.content)}>
                                    Copy Brief
                                  </button>
                                </div>
                                <div className="report-text">{renderFormattedReport(briefOutput.content)}</div>

                              </div>
                          )}
                        </div>
                      </div>
                  )}
                </div>
              </div>
          )}
        </main>
      </div>
  );
}
