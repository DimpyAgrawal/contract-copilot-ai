"use client";

import { useState, useCallback, useRef } from "react";
import Link from "next/link";
import styles from "./analyze.module.css";

// ─── Types ───────────────────────────────────────────────────────────────────

interface AnalysisResult {
  fileName: string;
  fileSize: number;
  contractText: string;
  summary: {
    contractType: string;
    oneLinerSummary: string;
    parties: { name: string; role: string }[];
    duration: string;
    startDate: string;
    endDate: string;
    terminationNotice: string;
    financialTerms: string;
    penalties: string;
    jurisdiction: string;
    governingLaw: string;
    keyDates: string[];
  };
  risk: {
    riskScore: number;
    riskLevel: string;
    summary: string;
    riskFactors: {
      title: string;
      severity: "high" | "medium" | "low";
      category: string;
      description: string;
      clause: string;
    }[];
  };
  hiddenClauses: {
    totalFound: number;
    criticalCount: number;
    clauses: {
      type: string;
      title: string;
      severity: "high" | "medium" | "low";
      excerpt: string;
      explanation: string;
      recommendation: string;
      pageHint: string;
    }[];
  };
}

interface ChatMessage {
  role: "user" | "ai";
  content: string;
  timestamp: Date;
}

interface MonadResult {
  txHash: string;
  blockNumber: number;
  contractHash: string;
  explorerUrl: string;
  gasUsed: string;
  isMock: boolean;
  timestamp: number;
}

// ─── Helper Components ────────────────────────────────────────────────────────

function RiskGauge({ score, level }: { score: number; level: string }) {
  const color =
    score >= 80 ? "#dc2626" : score >= 60 ? "#ef4444" : score >= 40 ? "#f59e0b" : score >= 20 ? "#84cc16" : "#10b981";

  const circumference = 2 * Math.PI * 54;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className={styles.gauge}>
      <svg viewBox="0 0 120 120" className={styles.gaugeSvg}>
        <circle cx="60" cy="60" r="54" className={styles.gaugeTrack} />
        <circle
          cx="60" cy="60" r="54"
          className={styles.gaugeProgress}
          style={{
            stroke: color,
            strokeDasharray: circumference,
            strokeDashoffset: offset,
            filter: `drop-shadow(0 0 8px ${color}80)`,
          }}
        />
      </svg>
      <div className={styles.gaugeCenter}>
        <div className={styles.gaugeScore} style={{ color }}>{score}</div>
        <div className={styles.gaugeLabel}>/ 100</div>
        <div className={styles.gaugeLevel} style={{ color }}>{level}</div>
      </div>
    </div>
  );
}

function SeverityBadge({ severity }: { severity: "high" | "medium" | "low" }) {
  const map = {
    high: { label: "High Risk", cls: "badge-high", icon: "🔴" },
    medium: { label: "Medium Risk", cls: "badge-medium", icon: "🟡" },
    low: { label: "Low Risk", cls: "badge-low", icon: "🟢" },
  };
  const { label, cls, icon } = map[severity];
  return (
    <span className={`badge ${cls}`}>
      {icon} {label}
    </span>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AnalyzePage() {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisStep, setAnalysisStep] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"summary" | "risk" | "clauses" | "chat" | "blockchain">("summary");

  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Monad state
  const [monadResult, setMonadResult] = useState<MonadResult | null>(null);
  const [isMonadLoading, setIsMonadLoading] = useState(false);
  const [expandedClause, setExpandedClause] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((f: File) => {
    if (f.type !== "application/pdf" && !f.name.endsWith(".pdf")) {
      setError("Please upload a PDF file.");
      return;
    }
    if (f.size > 20 * 1024 * 1024) {
      setError("File too large. Max 20MB.");
      return;
    }
    setFile(f);
    setError(null);
    setResult(null);
    setMonadResult(null);
    setChatMessages([]);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const f = e.dataTransfer.files[0];
      if (f) handleFile(f);
    },
    [handleFile]
  );

  const runAnalysis = async () => {
    if (!file) return;
    setIsAnalyzing(true);
    setError(null);
    setAnalysisProgress(5);
    setAnalysisStep("📤 Uploading contract...");

    try {
      const formData = new FormData();
      formData.append("contract", file);

      setAnalysisProgress(15);
      setAnalysisStep("📄 Parsing PDF text...");

      await new Promise((r) => setTimeout(r, 500));
      setAnalysisProgress(30);
      setAnalysisStep("🤖 Running Summary Agent...");

      await new Promise((r) => setTimeout(r, 400));
      setAnalysisProgress(50);
      setAnalysisStep("⚠️ Running Risk Analysis Agent...");

      const progressInterval = setInterval(() => {
        setAnalysisProgress((p) => Math.min(p + 2, 85));
      }, 500);

      setAnalysisStep("🔍 Detecting Hidden Clauses...");

      const res = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      clearInterval(progressInterval);

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Analysis failed");
      }

      setAnalysisProgress(95);
      setAnalysisStep("✅ Finalizing results...");
      await new Promise((r) => setTimeout(r, 500));

      setResult(data);
      setAnalysisProgress(100);
      setActiveTab("summary");

      // Auto-trigger Monad fingerprint
      await storeOnMonad(file, data.summary?.contractType || "Contract");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed. Please try again.");
    } finally {
      setIsAnalyzing(false);
      setAnalysisProgress(0);
      setAnalysisStep("");
    }
  };

  const storeOnMonad = async (contractFile: File, contractType: string) => {
    setIsMonadLoading(true);
    try {
      const fd = new FormData();
      fd.append("contract", contractFile);
      fd.append("contractType", contractType);

      const res = await fetch("/api/monad", { method: "POST", body: fd });
      const data = await res.json();
      if (data.success) {
        setMonadResult(data);
      }
    } catch (e) {
      console.error("Monad error:", e);
    } finally {
      setIsMonadLoading(false);
    }
  };

  const sendChatMessage = async () => {
    if (!chatInput.trim() || !result || isChatLoading) return;

    const userMsg: ChatMessage = { role: "user", content: chatInput, timestamp: new Date() };
    setChatMessages((prev) => [...prev, userMsg]);
    setChatInput("");
    setIsChatLoading(true);

    setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: chatInput,
          contractText: result.contractText,
          chatHistory: chatMessages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      const aiMsg: ChatMessage = { role: "ai", content: data.response, timestamp: new Date() };
      setChatMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      const errMsg: ChatMessage = {
        role: "ai",
        content: "Sorry, I encountered an error. Please try again.",
        timestamp: new Date(),
      };
      setChatMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsChatLoading(false);
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    }
  };

  const suggestedQuestions = [
    "Can I terminate this agreement early?",
    "Who owns the intellectual property?",
    "What happens if I miss a payment?",
    "What are my main liabilities?",
    "Explain this contract like I'm 15",
    "What should I negotiate?",
  ];

  return (
    <div className={styles.page}>
      {/* ─── Top Bar ─── */}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/" className={styles.logo}>
            <span>⚖️</span>
            <span className={styles.logoText}>
              Contract <span className={styles.logoBrand}>Copilot</span>
            </span>
            <span className={styles.logoBadge}>AI</span>
          </Link>
          {result && (
            <div className={styles.headerFile}>
              <span className={styles.headerFileIcon}>📄</span>
              <span className={styles.headerFileName}>{result.fileName}</span>
              {monadResult && (
                <span className={styles.headerMonad}>
                  ⛓️ On-chain
                </span>
              )}
            </div>
          )}
          {result && (
            <button
              className="btn btn-secondary"
              onClick={() => {
                setResult(null);
                setFile(null);
                setMonadResult(null);
                setChatMessages([]);
              }}
            >
              + New Contract
            </button>
          )}
        </div>
      </header>

      <div className={styles.content}>
        {!result ? (
          /* ─── Upload View ─── */
          <div className={styles.uploadView}>
            <div className={styles.uploadHeader}>
              <h1>
                Analyze Your <span className="gradient-text">Contract</span>
              </h1>
              <p>Upload any PDF contract for instant AI-powered analysis</p>
            </div>

            {/* Drop Zone */}
            <div
              className={`${styles.dropZone} ${isDragging ? styles.dragging : ""} ${file ? styles.hasFile : ""}`}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => !file && fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
                style={{ display: "none" }}
              />

              {!file ? (
                <div className={styles.dropContent}>
                  <div className={styles.dropIcon}>📤</div>
                  <div className={styles.dropTitle}>Drop your contract here</div>
                  <div className={styles.dropSubtitle}>or click to browse</div>
                  <div className={styles.dropHint}>Supports PDF · Max 20MB</div>
                  <div className={styles.dropTypes}>
                    {["Employment", "NDA", "Rental", "Service", "Vendor"].map((t) => (
                      <span key={t} className={styles.dropType}>{t}</span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className={styles.filePreview}>
                  <div className={styles.fileIcon}>📄</div>
                  <div className={styles.fileInfo}>
                    <div className={styles.fileName}>{file.name}</div>
                    <div className={styles.fileSize}>{(file.size / 1024).toFixed(1)} KB · PDF</div>
                  </div>
                  <button
                    className={styles.fileRemove}
                    onClick={(e) => { e.stopPropagation(); setFile(null); }}
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>

            {error && (
              <div className={styles.errorBox}>
                ⚠️ {error}
              </div>
            )}

            {/* Analysis Progress */}
            {isAnalyzing && (
              <div className={`glass-card ${styles.progressCard}`}>
                <div className={styles.progressHeader}>
                  <div className={styles.progressStep}>{analysisStep}</div>
                  <div className={styles.progressPct}>{analysisProgress}%</div>
                </div>
                <div className={styles.progressBar}>
                  <div
                    className={styles.progressFill}
                    style={{ width: `${analysisProgress}%` }}
                  />
                </div>
                <div className={styles.progressAgents}>
                  {[
                    { label: "Summary Agent", done: analysisProgress > 40 },
                    { label: "Risk Agent", done: analysisProgress > 60 },
                    { label: "Clause Agent", done: analysisProgress > 75 },
                    { label: "Monad Fingerprint", done: analysisProgress >= 100 },
                  ].map((a) => (
                    <div key={a.label} className={`${styles.progressAgent} ${a.done ? styles.agentDone : ""}`}>
                      <span>{a.done ? "✓" : <span className={styles.agentSpinner} />}</span>
                      {a.label}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {file && !isAnalyzing && (
              <button className={`btn btn-primary ${styles.analyzeBtn}`} onClick={runAnalysis}>
                ⚡ Analyze Contract
              </button>
            )}

            {/* Sample contracts hint */}
            <div className={styles.sampleHint}>
              <span className={styles.sampleHintIcon}>💡</span>
              Try with any PDF contract: employment offer letters, NDAs, rental agreements, freelance contracts.
            </div>
          </div>
        ) : (
          /* ─── Results View ─── */
          <div className={styles.resultsView}>
            {/* Risk Score Banner */}
            <div className={`glass-card ${styles.riskBanner}`}>
              <RiskGauge score={result.risk.riskScore} level={result.risk.riskLevel} />
              <div className={styles.riskBannerInfo}>
                <div className={styles.riskBannerType}>{result.summary.contractType}</div>
                <div className={styles.riskBannerSummary}>{result.summary.oneLinerSummary}</div>
                <div className={styles.riskBannerMeta}>
                  <span>📅 {result.summary.duration}</span>
                  <span>👥 {result.summary.parties.length} parties</span>
                  <span>🔍 {result.hiddenClauses.totalFound} hidden clauses</span>
                  {monadResult && <span>⛓️ On Monad</span>}
                </div>
              </div>
              <div className={styles.riskBannerRight}>
                <div className={styles.riskBannerRisk}>
                  <div className={styles.riskBannerRiskLabel}>Risk Summary</div>
                  <p className={styles.riskBannerRiskText}>{result.risk.summary}</p>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className={styles.tabs}>
              {[
                { id: "summary", label: "📋 Summary", count: null },
                { id: "risk", label: "⚠️ Risk", count: result.risk.riskFactors.length },
                { id: "clauses", label: "🔍 Hidden Clauses", count: result.hiddenClauses.totalFound },
                { id: "chat", label: "💬 Ask Anything", count: null },
                { id: "blockchain", label: "⛓️ Blockchain", count: null },
              ].map((tab) => (
                <button
                  key={tab.id}
                  className={`${styles.tab} ${activeTab === tab.id ? styles.tabActive : ""}`}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                >
                  {tab.label}
                  {tab.count !== null && (
                    <span className={styles.tabCount}>{tab.count}</span>
                  )}
                </button>
              ))}
            </div>

            {/* ─── Tab Content ─── */}
            <div className={styles.tabContent}>

              {/* SUMMARY TAB */}
              {activeTab === "summary" && (
                <div className={`${styles.tabPanel} animate-fade-in`}>
                  <div className={styles.summaryGrid}>
                    {/* Parties */}
                    <div className={`glass-card ${styles.summaryCard}`}>
                      <div className={styles.summaryCardTitle}>👥 Parties Involved</div>
                      <div className={styles.partiesList}>
                        {result.summary.parties.map((p, i) => (
                          <div key={i} className={styles.party}>
                            <div className={styles.partyAvatar}>{p.name[0]?.toUpperCase() || "?"}</div>
                            <div>
                              <div className={styles.partyName}>{p.name}</div>
                              <div className={styles.partyRole}>{p.role}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Duration */}
                    <div className={`glass-card ${styles.summaryCard}`}>
                      <div className={styles.summaryCardTitle}>📅 Duration & Dates</div>
                      <div className={styles.infoRows}>
                        <div className={styles.infoRow}>
                          <span className={styles.infoLabel}>Duration</span>
                          <span className={styles.infoValue}>{result.summary.duration}</span>
                        </div>
                        <div className={styles.infoRow}>
                          <span className={styles.infoLabel}>Start Date</span>
                          <span className={styles.infoValue}>{result.summary.startDate}</span>
                        </div>
                        <div className={styles.infoRow}>
                          <span className={styles.infoLabel}>End Date</span>
                          <span className={styles.infoValue}>{result.summary.endDate}</span>
                        </div>
                        <div className={styles.infoRow}>
                          <span className={styles.infoLabel}>Notice Period</span>
                          <span className={styles.infoValue}>{result.summary.terminationNotice}</span>
                        </div>
                      </div>
                    </div>

                    {/* Financial */}
                    <div className={`glass-card ${styles.summaryCard}`}>
                      <div className={styles.summaryCardTitle}>💰 Financial Terms</div>
                      <div className={styles.infoRows}>
                        <div className={styles.infoRow}>
                          <span className={styles.infoLabel}>Payment Terms</span>
                          <span className={styles.infoValue}>{result.summary.financialTerms}</span>
                        </div>
                        <div className={styles.infoRow}>
                          <span className={styles.infoLabel}>Penalties</span>
                          <span className={styles.infoValue} style={{ color: result.summary.penalties !== "None mentioned" ? "#fca5a5" : "#6ee7b7" }}>
                            {result.summary.penalties}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Legal */}
                    <div className={`glass-card ${styles.summaryCard}`}>
                      <div className={styles.summaryCardTitle}>⚖️ Legal Framework</div>
                      <div className={styles.infoRows}>
                        <div className={styles.infoRow}>
                          <span className={styles.infoLabel}>Jurisdiction</span>
                          <span className={styles.infoValue}>{result.summary.jurisdiction}</span>
                        </div>
                        <div className={styles.infoRow}>
                          <span className={styles.infoLabel}>Governing Law</span>
                          <span className={styles.infoValue}>{result.summary.governingLaw}</span>
                        </div>
                      </div>
                    </div>

                    {/* Key Dates */}
                    {result.summary.keyDates.length > 0 && (
                      <div className={`glass-card ${styles.summaryCard} ${styles.summaryCardFull}`}>
                        <div className={styles.summaryCardTitle}>🗓️ Key Dates & Deadlines</div>
                        <div className={styles.keyDatesList}>
                          {result.summary.keyDates.map((d, i) => (
                            <div key={i} className={styles.keyDate}>
                              <span className={styles.keyDateDot} />
                              {d}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* RISK TAB */}
              {activeTab === "risk" && (
                <div className={`${styles.tabPanel} animate-fade-in`}>
                  <div className={styles.riskHeader}>
                    <div className={styles.riskGaugeLarge}>
                      <RiskGauge score={result.risk.riskScore} level={result.risk.riskLevel} />
                    </div>
                    <div className={styles.riskSummaryBox}>
                      <div className={styles.riskSummaryTitle}>Risk Overview</div>
                      <p className={styles.riskSummaryText}>{result.risk.summary}</p>
                      <div className={styles.riskBreakdown}>
                        {["high", "medium", "low"].map((s) => {
                          const count = result.risk.riskFactors.filter((f) => f.severity === s).length;
                          return count > 0 ? (
                            <div key={s} className={styles.riskBreakdownItem}>
                              <SeverityBadge severity={s as "high" | "medium" | "low"} />
                              <span className={styles.riskBreakdownCount}>{count} factor{count !== 1 ? "s" : ""}</span>
                            </div>
                          ) : null;
                        })}
                      </div>
                    </div>
                  </div>

                  <div className={styles.riskFactors}>
                    {result.risk.riskFactors.map((f, i) => (
                      <div key={i} className={`glass-card ${styles.riskFactor}`} style={{ animationDelay: `${i * 0.08}s` }}>
                        <div className={styles.riskFactorHeader}>
                          <div className={styles.riskFactorLeft}>
                            <SeverityBadge severity={f.severity} />
                            <span className={styles.riskFactorCategory}>{f.category}</span>
                          </div>
                          <h3 className={styles.riskFactorTitle}>{f.title}</h3>
                        </div>
                        <p className={styles.riskFactorDesc}>{f.description}</p>
                        {f.clause && (
                          <div className={styles.riskFactorClause}>
                            <span className={styles.riskFactorClauseLabel}>Relevant clause:</span>
                            <span className={styles.riskFactorClauseText}>"{f.clause}"</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* HIDDEN CLAUSES TAB */}
              {activeTab === "clauses" && (
                <div className={`${styles.tabPanel} animate-fade-in`}>
                  <div className={styles.clausesHeader}>
                    <div className={styles.clausesStat}>
                      <span className={styles.clausesStatNum}>{result.hiddenClauses.totalFound}</span>
                      <span className={styles.clausesStatLabel}>Hidden Clauses Found</span>
                    </div>
                    <div className={styles.clausesStat}>
                      <span className={styles.clausesStatNum} style={{ color: "#fca5a5" }}>
                        {result.hiddenClauses.criticalCount}
                      </span>
                      <span className={styles.clausesStatLabel}>Critical</span>
                    </div>
                    <div className={styles.clausesInfo}>
                      <span className={styles.clausesInfoIcon}>💡</span>
                      These are clauses most people miss when signing. Each one could significantly impact your rights.
                    </div>
                  </div>

                  <div className={styles.clausesList}>
                    {result.hiddenClauses.clauses.map((c, i) => (
                      <div
                        key={i}
                        className={`glass-card ${styles.clause} ${expandedClause === i ? styles.clauseExpanded : ""}`}
                        onClick={() => setExpandedClause(expandedClause === i ? null : i)}
                      >
                        <div className={styles.clauseHeader}>
                          <div className={styles.clauseLeft}>
                            <SeverityBadge severity={c.severity} />
                            <span className={styles.clauseType}>{c.type.replace(/-/g, " ")}</span>
                          </div>
                          <h3 className={styles.clauseTitle}>{c.title}</h3>
                          <span className={styles.clauseLocation}>{c.pageHint}</span>
                          <span className={styles.clauseChevron}>{expandedClause === i ? "▲" : "▼"}</span>
                        </div>

                        {expandedClause === i && (
                          <div className={styles.clauseBody}>
                            <div className={styles.clauseExcerpt}>
                              <div className={styles.clauseExcerptLabel}>Contract says:</div>
                              <blockquote className={styles.clauseExcerptText}>"{c.excerpt}"</blockquote>
                            </div>
                            <div className={styles.clauseExplain}>
                              <div className={styles.clauseExplainLabel}>What this means for you:</div>
                              <p>{c.explanation}</p>
                            </div>
                            <div className={styles.clauseRecommend}>
                              <div className={styles.clauseRecommendLabel}>💡 Recommendation</div>
                              <p>{c.recommendation}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* CHAT TAB */}
              {activeTab === "chat" && (
                <div className={`${styles.tabPanel} ${styles.chatPanel} animate-fade-in`}>
                  <div className={styles.chatContainer}>
                    <div className={styles.chatMessages}>
                      {chatMessages.length === 0 && (
                        <div className={styles.chatEmpty}>
                          <div className={styles.chatEmptyIcon}>💬</div>
                          <div className={styles.chatEmptyTitle}>Ask anything about your contract</div>
                          <p className={styles.chatEmptyDesc}>I&apos;ll answer based on the actual contract text.</p>
                          <div className={styles.suggestedQuestions}>
                            {suggestedQuestions.map((q, i) => (
                              <button
                                key={i}
                                className={styles.suggestedQuestion}
                                onClick={() => {
                                  setChatInput(q);
                                }}
                              >
                                {q}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {chatMessages.map((msg, i) => (
                        <div
                          key={i}
                          className={`${styles.chatMsg} ${msg.role === "user" ? styles.chatMsgUser : styles.chatMsgAi}`}
                        >
                          <div className={styles.chatMsgAvatar}>
                            {msg.role === "user" ? "👤" : "⚖️"}
                          </div>
                          <div className={styles.chatMsgContent}>
                            <div className={styles.chatMsgText}>
                              {msg.content.split("\n").map((line, j) => (
                                <span key={j}>{line}<br /></span>
                              ))}
                            </div>
                            <div className={styles.chatMsgTime}>
                              {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </div>
                          </div>
                        </div>
                      ))}

                      {isChatLoading && (
                        <div className={`${styles.chatMsg} ${styles.chatMsgAi}`}>
                          <div className={styles.chatMsgAvatar}>⚖️</div>
                          <div className={styles.chatTyping}>
                            <span /><span /><span />
                          </div>
                        </div>
                      )}

                      <div ref={chatEndRef} />
                    </div>

                    <div className={styles.chatInputArea}>
                      <input
                        className={`input ${styles.chatInput}`}
                        placeholder="Ask anything about your contract..."
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendChatMessage()}
                        disabled={isChatLoading}
                      />
                      <button
                        className={`btn btn-primary ${styles.chatSend}`}
                        onClick={sendChatMessage}
                        disabled={isChatLoading || !chatInput.trim()}
                      >
                        {isChatLoading ? <span className="spinner" /> : "Send →"}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* BLOCKCHAIN TAB */}
              {activeTab === "blockchain" && (
                <div className={`${styles.tabPanel} animate-fade-in`}>
                  <div className={styles.blockchainView}>
                    <div className={styles.blockchainHeader}>
                      <div className={styles.blockchainIcon}>⛓️</div>
                      <h2>Monad Blockchain Fingerprint</h2>
                      <p>Your contract hash has been permanently recorded on Monad blockchain</p>
                    </div>

                    {isMonadLoading && (
                      <div className={`glass-card ${styles.monadLoading}`}>
                        <div className="spinner spinner-lg" />
                        <div>Storing fingerprint on Monad testnet...</div>
                      </div>
                    )}

                    {monadResult && !isMonadLoading && (
                      <div className={styles.monadResult}>
                        <div className={`glass-card ${styles.monadResultCard}`}>
                          <div className={styles.monadResultStatus}>
                            <span className={styles.monadResultDot} />
                            <span style={{ color: "#10b981", fontWeight: 600 }}>
                              {monadResult.isMock ? "✓ Simulated (Add MONAD_PRIVATE_KEY for real tx)" : "✓ Confirmed on Monad Testnet"}
                            </span>
                          </div>

                          <div className={styles.monadResultRows}>
                            <div className={styles.monadResultRow}>
                              <span className={styles.monadResultLabel}>Contract Hash (SHA-256)</span>
                              <span className={`${styles.monadResultValue} mono`}>
                                {monadResult.contractHash}
                              </span>
                            </div>
                            <div className={styles.monadResultRow}>
                              <span className={styles.monadResultLabel}>Transaction Hash</span>
                              <span className={`${styles.monadResultValue} mono`}>
                                {monadResult.txHash.slice(0, 24)}...{monadResult.txHash.slice(-8)}
                              </span>
                            </div>
                            <div className={styles.monadResultRow}>
                              <span className={styles.monadResultLabel}>Block Number</span>
                              <span className={styles.monadResultValue}>#{monadResult.blockNumber.toLocaleString()}</span>
                            </div>
                            <div className={styles.monadResultRow}>
                              <span className={styles.monadResultLabel}>Gas Used</span>
                              <span className={styles.monadResultValue}>{parseInt(monadResult.gasUsed).toLocaleString()}</span>
                            </div>
                            <div className={styles.monadResultRow}>
                              <span className={styles.monadResultLabel}>Network</span>
                              <span className={styles.monadResultValue}>Monad Testnet (Chain ID: 10143)</span>
                            </div>
                            <div className={styles.monadResultRow}>
                              <span className={styles.monadResultLabel}>Timestamp</span>
                              <span className={styles.monadResultValue}>
                                {new Date(monadResult.timestamp).toLocaleString()}
                              </span>
                            </div>
                          </div>

                          <a
                            href={monadResult.explorerUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`btn btn-secondary ${styles.monadExplorerBtn}`}
                          >
                            🔗 View on Monad Explorer →
                          </a>
                        </div>

                        <div className={`glass-card ${styles.monadExplainCard}`}>
                          <h3>Why This Matters</h3>
                          <div className={styles.monadFeatures}>
                            {[
                              { icon: "🔒", title: "Tamper Detection", desc: "Any modification to the contract changes its SHA-256 hash, instantly detectable." },
                              { icon: "⏰", title: "Proof of Existence", desc: "The Monad block timestamp proves this contract existed at this exact moment in time." },
                              { icon: "📜", title: "Immutable Record", desc: "Once on Monad blockchain, this fingerprint cannot be deleted or altered. Ever." },
                              { icon: "⚡", title: "Monad Speed", desc: "10,000 TPS with instant finality — your contract is secured in milliseconds." },
                            ].map((f, i) => (
                              <div key={i} className={styles.monadFeature}>
                                <span className={styles.monadFeatureIcon}>{f.icon}</span>
                                <div>
                                  <div className={styles.monadFeatureTitle}>{f.title}</div>
                                  <div className={styles.monadFeatureDesc}>{f.desc}</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
