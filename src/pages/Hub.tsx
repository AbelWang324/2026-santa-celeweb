import React from 'react';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { EXPERIENCES, type ExperienceId } from '../experiences/types';
import './Hub.css';

interface HubProps {
  onSelect: (id: ExperienceId) => void;
}

export const Hub: React.FC<HubProps> = ({ onSelect }) => {
  return (
    <div className="hub-shell">
      <div className="hub-ambient" aria-hidden="true" />
      <header className="hub-header">
        <div className="hub-brand">
          <span className="hub-brand-dot" />
          <span className="hub-brand-code">SANTA // WINTER INTERACTIVE ARCHIVE</span>
        </div>
        <div className="hub-meta">
          <Sparkles size={14} />
          <span>4 INTERACTIVE WEB PROTOTYPES · 2026</span>
        </div>
      </header>

      <main className="hub-main">
        <section className="hub-hero">
          <p className="hub-eyebrow">CURATED DIGITAL EXHIBITION</p>
          <h1 className="hub-title">
            Four Distinct Worlds of <em>Christmas</em>
          </h1>
          <p className="hub-subtitle">
            从博朗工业复古雷达、16-bit 落雪像素电车、可插拔透明掌机到 3D 高斯泼溅冬夜木屋——任选一个展厅进入体验。
          </p>
        </section>

        <section className="hub-grid" aria-label="Christmas Experiences">
          {EXPERIENCES.map((item) => (
            <article
              key={item.id}
              className="hub-card"
              style={{ '--card-accent': item.accent } as React.CSSProperties}
              onClick={() => onSelect(item.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(item.id);
                }
              }}
              role="button"
              tabIndex={0}
            >
              <div className="hub-card-media">
                <img src={item.previewImage} alt={item.title} loading="lazy" />
                <div className="hub-card-scrim" />
                <span className="hub-card-badge">SCHEME {item.schemeNumber}</span>
                <span className="hub-card-launch">
                  ENTER <ArrowUpRight size={15} />
                </span>
              </div>

              <div className="hub-card-body">
                <div className="hub-card-heading">
                  <h2>{item.title}</h2>
                  <span className="hub-card-zh">{item.zhTitle}</span>
                </div>
                <p className="hub-card-tagline">{item.tagline}</p>
                <div className="hub-card-tags">
                  {item.tags.map((tag) => (
                    <span key={tag} className="hub-tag">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
};
