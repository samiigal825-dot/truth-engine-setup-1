import React, { useState } from 'react';
import { usePro } from '../contexts/ProContext';
import { CheckCircle, Zap, Shield, Globe, Brain, ArrowLeft, Sparkles, Lock } from 'lucide-react';
import { useLocation } from 'wouter';

const PLANS = [
  {
    id: 'free',
    name: 'Free',
    price: '$0',
    period: 'forever',
    color: 'var(--text-muted)',
    features: [
      'Quick Search (DuckDuckGo + Wikipedia)',
      '50 searches per day',
      'Local Browser AI (Transformers.js)',
      'Roman Urdu toggle',
      'Embeddable Widget',
    ],
    locked: [
      'Deep Research (multi-URL scrape)',
      'Cloud AI (Groq / GPT-4o)',
      'Unlimited daily searches',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '$4',
    period: 'per month',
    color: 'var(--accent)',
    badge: 'Most Popular',
    features: [
      'Everything in Free',
      '🔬 Deep Research (scrapes top URLs)',
      '☁️ Cloud AI — Groq Llama 3 (fast!)',
      'Unlimited daily searches',
      'Priority support',
    ],
    locked: [],
  },
];

export default function Upgrade() {
  const { isPro, upgradeToPro } = usePro();
  const [, navigate] = useLocation();
  const [paying, setPaying] = useState(false);
  const [done, setDone] = useState(false);

  const handleCheckout = async () => {
    setPaying(true);
    await new Promise((r) => setTimeout(r, 2200));
    upgradeToPro();
    setPaying(false);
    setDone(true);
  };

  return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg-app)', color: 'var(--text-primary)',
      fontFamily: 'var(--font-sans)', display: 'flex', flexDirection: 'column',
      alignItems: 'center', padding: '2rem 1rem',
    }}>
      <div style={{ width: '100%', maxWidth: 760 }}>
        <button
          onClick={() => navigate('/')}
          style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', marginBottom: '2rem', fontFamily: 'var(--font-sans)' }}
        >
          <ArrowLeft size={14} /> Back to TruthEngine
        </button>

        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'var(--accent-light)', border: '1px solid var(--accent)', borderRadius: 20, padding: '4px 14px', fontSize: '0.75rem', color: 'var(--accent)', fontWeight: 700, marginBottom: '1rem' }}>
            <Sparkles size={12} /> Upgrade to Pro
          </div>
          <h1 style={{ fontSize: '2.2rem', fontWeight: 800, letterSpacing: '-0.03em', margin: 0 }}>
            Unlock Deep Research & Cloud AI
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.75rem', fontSize: '0.95rem' }}>
            Everything you need for serious research. No hidden fees.
          </p>
        </div>

        {done || isPro ? (
          <div style={{ textAlign: 'center', padding: '3rem', background: 'var(--success-light)', border: '1px solid var(--success)', borderRadius: 'var(--radius-xl)' }}>
            <CheckCircle size={48} style={{ color: 'var(--success)', marginBottom: '1rem' }} />
            <h2 style={{ fontWeight: 800, fontSize: '1.5rem', color: 'var(--success)' }}>You're now Pro! 🎉</h2>
            <p style={{ color: 'var(--text-secondary)', margin: '0.75rem 0 1.5rem' }}>Deep Research and Cloud AI are now unlocked.</p>
            <button onClick={() => navigate('/')} style={{ background: 'var(--accent)', color: 'white', border: 'none', borderRadius: 'var(--radius-md)', padding: '0.75rem 2rem', fontWeight: 700, fontSize: '0.95rem', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
              Start Searching →
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
            {PLANS.map((plan) => (
              <div key={plan.id} style={{
                background: 'var(--bg-card)', border: `1px solid ${plan.id === 'pro' ? 'var(--accent)' : 'var(--border-color)'}`,
                borderRadius: 'var(--radius-xl)', padding: '1.75rem', position: 'relative',
                boxShadow: plan.id === 'pro' ? 'var(--shadow-glow)' : 'none',
              }}>
                {plan.badge && (
                  <div style={{ position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)', background: 'var(--accent)', color: 'white', borderRadius: 20, padding: '3px 14px', fontSize: '0.72rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {plan.badge}
                  </div>
                )}
                <div style={{ marginBottom: '1.5rem' }}>
                  <div style={{ fontWeight: 800, fontSize: '1.1rem', color: plan.color }}>{plan.name}</div>
                  <div style={{ fontSize: '2.5rem', fontWeight: 800, letterSpacing: '-0.04em', color: 'var(--text-primary)', marginTop: '0.25rem' }}>
                    {plan.price}
                    <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 400 }}> / {plan.period}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1.5rem' }}>
                  {plan.features.map((f, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.85rem' }}>
                      <CheckCircle size={14} style={{ color: 'var(--success)', flexShrink: 0, marginTop: 1 }} />
                      <span>{f}</span>
                    </div>
                  ))}
                  {plan.locked.map((f, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.85rem', opacity: 0.4 }}>
                      <Lock size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>

                {plan.id === 'pro' ? (
                  <button
                    onClick={handleCheckout}
                    disabled={paying}
                    style={{ width: '100%', background: paying ? 'var(--bg-input)' : 'var(--accent)', color: paying ? 'var(--text-secondary)' : 'white', border: 'none', borderRadius: 'var(--radius-md)', padding: '0.85rem', fontWeight: 700, fontSize: '0.95rem', cursor: paying ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                  >
                    {paying ? (
                      <><div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} /> Processing...</>
                    ) : (
                      <><Zap size={16} /> Upgrade to Pro — $4/mo</>
                    )}
                  </button>
                ) : (
                  <button
                    onClick={() => navigate('/')}
                    style={{ width: '100%', background: 'var(--bg-input)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '0.85rem', fontWeight: 600, fontSize: '0.9rem', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
                  >
                    Continue Free
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        <div style={{ marginTop: '2.5rem', display: 'flex', justifyContent: 'center', gap: '2rem', flexWrap: 'wrap' }}>
          {[
            { icon: <Shield size={16} />, text: 'No credit card required to stay free' },
            { icon: <Globe size={16} />, text: 'Zero personal data stored' },
            { icon: <Brain size={16} />, text: 'AI runs in your browser — private' },
          ].map((item, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {item.icon} {item.text}
            </div>
          ))}
        </div>

        <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.72rem', marginTop: '1.5rem' }}>
          This is a demo checkout. In production, Stripe Checkout would be integrated here.
        </p>
      </div>
    </div>
  );
}
