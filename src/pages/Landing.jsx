import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

const TopographicPattern = () => (
    <div className="landing-pattern-wrapper">
        <svg
            className="absolute top-0 right-0 h-full w-full"
            viewBox="0 0 400 800"
            xmlns="http://www.w3.org/2000/svg"
        >
            <filter id="noise">
                <feTurbulence type="fractalNoise" baseFrequency="0.015" numOctaves="3" result="noise" />
                <feDisplacementMap in="SourceGraphic" in2="noise" scale="40" />
            </filter>
            <g filter="url(#noise)" stroke="#000" strokeWidth="0.5" fill="none">
                {Array.from({ length: 40 }).map((_, i) => (
                    <path
                        key={i}
                        d={`M-50 ${i * 40} Q100 ${i * 40 - 20}, 200 ${i * 40} T450 ${i * 40}`}
                    />
                ))}
                {Array.from({ length: 20 }).map((_, i) => (
                    <path
                        key={i}
                        d={`M ${i * 40} -50 Q ${i * 40 - 20} 200, ${i * 40} 400 T ${i * 40} 850`}
                    />
                ))}
            </g>
        </svg>
        <div className="pattern-gradient-overlay"></div>
    </div>
);

export const Landing = ({ onGetStarted }) => {
    return (
        <div className="landing-hero-container">
            <TopographicPattern />

            {/* Header */}
            <nav className="landing-nav">
                <div className="landing-burger">
                    <div className="landing-burger-line"></div>
                    <div className="landing-burger-line"></div>
                </div>
                <div className="landing-logo">RESEARCH OPS</div>
                <div style={{ width: '24px' }}></div>
            </nav>

            {/* Main Content */}
            <main className="landing-main">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                >
                    <h1 className="landing-title">
                        The infrastructure <br />
                        <span>for modern</span> <br />
                        research <br />
                        operations.
                    </h1>

                    <p className="landing-description">
                        Streamline your research lifecycle. Secure dataset management,
                        automated audit trails, and collaborative project workspaces
                        built for high-integrity institutional research.
                    </p>

                    <div className="landing-input-group">
                        <input
                            type="email"
                            placeholder="Institutional email"
                            className="landing-input"
                        />
                        <button
                            onClick={onGetStarted}
                            className="landing-input-btn"
                        >
                            Access
                        </button>
                    </div>

                    <button
                        onClick={onGetStarted}
                        className="landing-cta"
                    >
                        Launch Dashboard
                        <div className="landing-cta-arrow">
                            <ArrowRight size={20} />
                        </div>
                    </button>
                </motion.div>
            </main>

            {/* Footer / Info */}
            <footer className="landing-footer">
                © 2026 ResearchOps Infrastructure • Version 1.4.2-LST
            </footer>
        </div>
    );
};
