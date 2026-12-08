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
          <span>{EXPERIENCES.length} INTERACTIVE WEB PROTOTYPES · 2026</span>
        </div>
      </header>

      <main className="hub-main">
        <section className="hub-hero">
          <p className="hub-eyebrow">CURATED DIGITAL EXHIBITION</p>
          <h1 className="hub-title">
            Eight Distinct Worlds of <em>Christmas</em>
          </h1>
          <p className="hub-subtitle">
            从复古北极终端、16-bit 像素雪镇、透明掌机与暖冬 3DGS 木屋，到纯白建筑光影、黑白半调特刊、暗黑哥特圣殿与银盐黑白 3DGS 浮岛——任选一个展厅进入体验。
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
