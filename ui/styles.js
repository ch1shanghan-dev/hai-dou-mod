export const HDZ = {
    scene: 2147482000,
    panel: 2147483000,
    modal: 2147483040,
    toast: 2147483050,
    top: 2147483080
};

const CSS = `
.hdz-hidden { display: none !important; }

.hdz-overlay {
  position: fixed;
  inset: 0;
  z-index: ${HDZ.modal};
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(8, 12, 22, 0.86);
  font-family: system-ui, -apple-system, "Microsoft YaHei", sans-serif;
  color: #e8eef7;
  -webkit-user-select: none;
  user-select: none;
}

.hdz-title {
  font-size: 22px;
  font-weight: 500;
  letter-spacing: 2px;
  margin: 0 0 4px;
  color: #f0d9a0;
}

.hdz-subtitle {
  font-size: 13px;
  color: #9fb0c8;
  margin: 0 0 22px;
}

.hdz-row {
  display: flex;
  flex-direction: row;
  gap: 18px;
  align-items: stretch;
  justify-content: center;
  max-width: 96vw;
}

.hdz-card {
  position: relative;
  width: 190px;
  min-height: 250px;
  border-radius: 12px;
  padding: 16px 14px;
  box-sizing: border-box;
  cursor: pointer;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: transform 120ms ease, box-shadow 120ms ease;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: #1a2130;
}

.hdz-card:hover { transform: translateY(-3px); }

.hdz-card:active { transform: translateY(-1px) scale(0.99); }

.hdz-card.hdz-selected {
  transform: translateY(-8px);
  box-shadow: 0 0 0 3px rgba(240, 217, 160, 0.9), 0 12px 30px rgba(0, 0, 0, 0.55);
}

.hdz-card .hdz-badge {
  align-self: flex-start;
  font-size: 11px;
  letter-spacing: 1px;
  padding: 3px 8px;
  border-radius: 999px;
  margin-bottom: 12px;
}

.hdz-card .hdz-name {
  font-size: 18px;
  font-weight: 500;
  margin-bottom: 10px;
  line-height: 1.3;
}

.hdz-card .hdz-art {
  flex: 1;
  min-height: 96px;
  border-radius: 8px;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30px;
  font-weight: 500;
  opacity: 0.9;
}

.hdz-card .hdz-desc {
  font-size: 12px;
  line-height: 1.55;
  color: rgba(232, 238, 247, 0.82);
  max-height: 74px;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.hdz-card.hdz-silver {
  background: linear-gradient(160deg, #2b3546 0%, #1b2331 100%);
}
.hdz-card.hdz-silver .hdz-badge { background: #aab6c6; color: #10161f; }
.hdz-card.hdz-silver .hdz-art { background: rgba(170, 182, 198, 0.16); }

.hdz-card.hdz-gold {
  background: linear-gradient(160deg, #4a3c1f 0%, #26200f 100%);
  border-color: rgba(233, 190, 92, 0.5);
  box-shadow: inset 0 0 22px rgba(233, 190, 92, 0.12);
}
.hdz-card.hdz-gold .hdz-badge { background: #e9be5c; color: #241b05; }
.hdz-card.hdz-gold .hdz-art { background: rgba(233, 190, 92, 0.18); }

.hdz-card.hdz-prismatic {
  background: linear-gradient(135deg, #3a2450 0%, #1e2b4d 50%, #17453f 100%);
  border-color: rgba(140, 224, 255, 0.55);
  box-shadow: inset 0 0 26px rgba(140, 224, 255, 0.16);
}
.hdz-card.hdz-prismatic .hdz-badge { background: linear-gradient(90deg, #8ce0ff, #d8a2ff, #8effc8); color: #101522; }
.hdz-card.hdz-prismatic .hdz-art { background: rgba(140, 224, 255, 0.16); }

.hdz-actions {
  display: flex;
  gap: 14px;
  margin-top: 22px;
}

.hdz-btn {
  min-width: 132px;
  min-height: 46px;
  padding: 10px 22px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.28);
  background: rgba(255, 255, 255, 0.08);
  color: #e8eef7;
  font-size: 14px;
  cursor: pointer;
  touch-action: manipulation;
}

.hdz-btn:active { background: rgba(255, 255, 255, 0.16); }

.hdz-btn.hdz-primary {
  background: #c9a84c;
  color: #171205;
  border-color: #e9be5c;
  font-weight: 500;
}

.hdz-btn.hdz-primary:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.hdz-cities {
  display: flex;
  gap: 12px;
  margin-top: 16px;
  flex-wrap: wrap;
  justify-content: center;
}

.hdz-city {
  padding: 8px 14px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  font-size: 12px;
  color: #b9c6d8;
  background: rgba(255, 255, 255, 0.04);
}

.hdz-city.hdz-piltover { border-color: #e9be5c; color: #f0d9a0; }
.hdz-city.hdz-zaun { border-color: #9be08c; color: #bff0b6; }
.hdz-city.hdz-bilgewater { border-color: #6fa8dc; color: #a8ccf0; }

@media (max-height: 420px) {
  .hdz-card { width: 158px; min-height: 200px; padding: 12px; }
  .hdz-card .hdz-art { min-height: 60px; }
  .hdz-subtitle { margin-bottom: 12px; }
  .hdz-actions { margin-top: 12px; }
}
`;

export function installStyles(doc, id = "hdz-style") {
    if (doc.getElementById(id)) return;
    const style = doc.createElement("style");
    style.id = id;
    style.textContent = CSS;
    doc.documentElement.appendChild(style);
}
