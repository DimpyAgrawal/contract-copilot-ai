"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import styles from "./page.module.css";

const features = [
  {
    icon: "📋",
    title: "Contract Summary",
    desc: "15-page contracts summarized in 30 seconds. Parties, duration, terms — all extracted instantly.",
    color: "#6366f1",
  },
  {
    icon: "⚠️",
    title: "Risk Analyzer",
    desc: "AI-powered risk score from 0–100. Know exactly how dangerous your contract is before you sign.",
    color: "#ef4444",
  },
  {
    icon: "🔍",
    title: "Hidden Clause Detector",
    desc: "Auto-renewal, arbitration, IP ownership — find the clauses lawyers charge ₹5000/hr to find.",
    color: "#f59e0b",
  },
  {
    icon: "💬",
    title: "Ask Anything",
    desc: "Chat with your contract. Ask 'Can I leave early?' and get an answer grounded in the actual document.",
    color: "#06b6d4",
  },
  {
    icon: "⛓️",
    title: "Monad Fingerprint",
    desc: "SHA-256 contract hash stored on Monad blockchain. Tamper-proof proof of existence, forever.",
    color: "#8b5cf6",
  },
  {
    icon: "🗣️",
    title: "Explain Like I'm 15",
    desc: 'Dense legal language converted to simple English. "The employee shall indemnify..." → plain English.',
    color: "#10b981",
  },
];

const contractTypes = [
  "Employment Contract",
  "NDA",
  "Rental Agreement",
  "Service Agreement",
  "Vendor Contract",
  "Freelance Agreement",
];

export default function HomePage() {
  const [typeIdx, setTypeIdx] = useState(0);
  const [displayText, setDisplayText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const current = contractTypes[typeIdx];
    let timeout: ReturnType<typeof setTimeout>;

    if (!isDeleting && displayText === current) {
      timeout = setTimeout(() => setIsDeleting(true), 1800);
    } else if (isDeleting && displayText === "") {
      setIsDeleting(false);
      setTypeIdx((i) => (i + 1) % contractTypes.length);
    } else {
      const speed = isDeleting ? 40 : 80;
      timeout = setTimeout(() => {
        setDisplayText((t) =>
          isDeleting ? t.slice(0, -1) : current.slice(0, t.length + 1)
        );
      }, speed);
    }

    return () => clearTimeout(timeout);
  }, [displayText, isDeleting, typeIdx]);

  return (
    <main className={styles.main}>
      {/* ─── Navbar ─── */}
      <nav className={styles.nav}>
        <div className={styles.navInner}>
          <div className={styles.logo}>
            <span className={styles.logoIcon}>⚖️</span>
            <span className={styles.logoText}>
              Contract <span className={styles.logoBrand}>Copilot</span>
            </span>
            <span className={styles.logoBadge}>AI</span>
          </div>
          <div className={styles.navLinks}>
            <a href="#features" className={styles.navLink}>Features</a>
            <a href="#how-it-works" className={styles.navLink}>How It Works</a>
            <a href="#monad" className={styles.navLink}>Monad</a>
          </div>
          <Link href="/analyze" className="btn btn-primary">
            Try Now — Free →
          </Link>
        </div>
      </nav>

      {/* ─── Hero ─── */}
      <section className={styles.hero}>
        <div className={styles.heroBadge}>
          <span className={styles.heroBadgeDot} />
          Powered by Gemini AI + Monad Blockchain
        </div>
        <h1 className={styles.heroTitle}>
          Your AI-Powered
          <br />
          <span className="gradient-text">Legal Co-Pilot</span>
        </h1>
        <div className={styles.heroSubtitle}>
          Analyzing your{" "}
          <span className={styles.typewriter}>
            {displayText}
            <span className={styles.cursor}>|</span>
          </span>
        </div>
        <p className={styles.heroDesc}>
          Upload any contract. Get a risk score, hidden clause detection, plain-English
          summary, and a chat interface — all in under 30 seconds. Contract hash
          immutably stored on Monad blockchain.
        </p>
        <div className={styles.heroCTA}>
          <Link href="/analyze" className="btn btn-primary" style={{ fontSize: "1rem", padding: "14px 32px" }}>
            ⚡ Analyze My Contract
          </Link>
          <a href="#how-it-works" className="btn btn-secondary" style={{ fontSize: "1rem", padding: "14px 32px" }}>
            See How It Works
          </a>
        </div>
        <div className={styles.heroStats}>
          <div className={styles.stat}>
            <span className={styles.statNum}>30s</span>
            <span className={styles.statLabel}>Analysis Time</span>
          </div>
          <div className={styles.statDivider} />
          <div className={styles.stat}>
            <span className={styles.statNum}>5+</span>
            <span className={styles.statLabel}>Contract Types</span>
          </div>
          <div className={styles.statDivider} />
          <div className={styles.stat}>
            <span className={styles.statNum}>100%</span>
            <span className={styles.statLabel}>On-Chain Proof</span>
          </div>
        </div>
      </section>

      {/* ─── Feature Cards ─── */}
      <section id="features" className={styles.section}>
        <div className={styles.sectionLabel}>What It Does</div>
        <h2 className={styles.sectionTitle}>
          Everything a lawyer does.
          <br />
          <span className="gradient-text">In 30 seconds. For free.</span>
        </h2>
        <div className={styles.featuresGrid}>
          {features.map((f, i) => (
            <div
              key={i}
              className={`glass-card ${styles.featureCard}`}
              style={{ animationDelay: `${i * 0.1}s` }}
            >
              <div
                className={styles.featureIcon}
                style={{ background: `${f.color}20`, border: `1px solid ${f.color}40` }}
              >
                {f.icon}
              </div>
              <h3 className={styles.featureTitle}>{f.title}</h3>
              <p className={styles.featureDesc}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ─── How It Works ─── */}
      <section id="how-it-works" className={styles.section}>
        <div className={styles.sectionLabel}>The Process</div>
        <h2 className={styles.sectionTitle}>
          Three steps.
          <span className="gradient-text"> Infinite insights.</span>
        </h2>
        <div className={styles.stepsContainer}>
          {[
            {
              step: "01",
              title: "Upload Your Contract",
              desc: "Drag & drop any PDF. Employment contracts, NDAs, rental agreements — we handle them all.",
              icon: "📤",
            },
            {
              step: "02",
              title: "AI Analyzes Everything",
              desc: "Our AI agents run in parallel: Summary Agent, Risk Agent, Clause Agent — all in under 30 seconds.",
              icon: "🤖",
            },
            {
              step: "03",
              title: "Insights + Blockchain Proof",
              desc: "Get full analysis + your contract hash is permanently recorded on Monad for tamper-proof verification.",
              icon: "⛓️",
            },
          ].map((s, i) => (
            <div key={i} className={styles.step}>
              <div className={styles.stepNumber}>{s.step}</div>
              <div className={`glass-card ${styles.stepCard}`}>
                <div className={styles.stepIcon}>{s.icon}</div>
                <h3 className={styles.stepTitle}>{s.title}</h3>
                <p className={styles.stepDesc}>{s.desc}</p>
              </div>
              {i < 2 && <div className={styles.stepArrow}>→</div>}
            </div>
          ))}
        </div>
      </section>

      {/* ─── Monad Section ─── */}
      <section id="monad" className={styles.monadSection}>
        <div className={`glass-card ${styles.monadCard}`}>
          <div className={styles.monadLeft}>
            <div className={styles.sectionLabel}>Blockchain Integration</div>
            <h2 className={styles.monadTitle}>
              Why Monad?
            </h2>
            <p className={styles.monadDesc}>
              Not just another "blockchain for blockchain's sake" feature.
              Contract Copilot stores a SHA-256 fingerprint of every uploaded contract
              on Monad testnet — giving you cryptographic proof the contract existed
              at a specific point in time, unchanged.
            </p>
            <ul className={styles.monadList}>
              <li>🔒 <strong>Tamper Detection</strong> — Any modification changes the hash</li>
              <li>⏰ <strong>Timestamp Proof</strong> — Block timestamp = legal timestamp</li>
              <li>📜 <strong>Version History</strong> — Track contract V1 → V2 → V3 on-chain</li>
              <li>⚡ <strong>Monad Speed</strong> — 10,000 TPS means instant finality</li>
            </ul>
          </div>
          <div className={styles.monadRight}>
            <div className={styles.monadDemo}>
              <div className={styles.monadDemoHeader}>
                <span className={styles.monadDemoDot} style={{ background: "#ef4444" }} />
                <span className={styles.monadDemoDot} style={{ background: "#f59e0b" }} />
                <span className={styles.monadDemoDot} style={{ background: "#10b981" }} />
                <span className={styles.monadDemoTitle}>Monad Testnet</span>
              </div>
              <div className={styles.monadDemoBody}>
                <div className={styles.monadDemoRow}>
                  <span className={styles.monadDemoLabel}>Contract Hash</span>
                  <span className={styles.monadDemoValue + " mono"}>0x8f3a1b2c...</span>
                </div>
                <div className={styles.monadDemoRow}>
                  <span className={styles.monadDemoLabel}>Block</span>
                  <span className={styles.monadDemoValue}>#4,287,391</span>
                </div>
                <div className={styles.monadDemoRow}>
                  <span className={styles.monadDemoLabel}>Status</span>
                  <span className={styles.monadDemoValue}>
                    <span style={{ color: "#10b981" }}>✓ Confirmed</span>
                  </span>
                </div>
                <div className={styles.monadDemoRow}>
                  <span className={styles.monadDemoLabel}>Gas Used</span>
                  <span className={styles.monadDemoValue}>24,312</span>
                </div>
                <div className={styles.monadDemoRow}>
                  <span className={styles.monadDemoLabel}>Network</span>
                  <span className={styles.monadDemoValue}>Monad Testnet</span>
                </div>
                <div className={styles.monadDemoVerify}>
                  <span>🔗 View on Explorer</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── CTA Banner ─── */}
      <section className={styles.ctaSection}>
        <div className={styles.ctaGlow} />
        <h2 className={styles.ctaTitle}>Ready to stop signing blind?</h2>
        <p className={styles.ctaDesc}>
          Upload your contract now. Free, instant, no signup required.
        </p>
        <Link href="/analyze" className="btn btn-primary" style={{ fontSize: "1.1rem", padding: "16px 40px" }}>
          ⚡ Analyze My Contract — Free
        </Link>
      </section>

      {/* ─── Footer ─── */}
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.logo}>
            <span className={styles.logoIcon}>⚖️</span>
            <span className={styles.logoText}>
              Contract <span className={styles.logoBrand}>Copilot</span>
            </span>
            <span className={styles.logoBadge}>AI</span>
          </div>
          <p className={styles.footerNote}>
            Built for Monad Blitz Bangalore Hackathon · AI analysis is not legal advice
          </p>
        </div>
      </footer>
    </main>
  );
}
