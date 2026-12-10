export const anatomyStyles = `
.iron-anatomy {
  --anatomy-primary: #ff7315;
  --anatomy-secondary: #ffc107;
  --anatomy-stabilizer: #4fc3f7;
  --anatomy-inactive: #444444;
  --anatomy-bg: #0b0d0f;
  --anatomy-surface: #1c2025;
  --anatomy-text: #f1f3f5;
}

.iron-anatomy.light {
  --anatomy-bg: #f1f3f5;
  --anatomy-surface: #ffffff;
  --anatomy-text: #0b0d0f;
}

.iron-anatomy {
  background: var(--anatomy-bg);
  color: var(--anatomy-text);
  padding: 20px;
  border-radius: 12px;
  min-height: 600px;
}

.anatomy-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.anatomy-header h2 {
  margin: 0;
  font-family: 'Barlow Condensed', sans-serif;
  font-weight: 700;
  font-size: 28px;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.anatomy-controls {
  display: flex;
  gap: 12px;
}

.view-modes {
  display: flex;
  background: var(--anatomy-surface);
  border-radius: 8px;
  padding: 4px;
}

.view-modes button {
  background: transparent;
  border: none;
  color: var(--anatomy-text);
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-family: 'Manrope', sans-serif;
  font-weight: 600;
  transition: all 0.2s;
}

.view-modes button.active {
  background: var(--anatomy-primary);
  color: #0b0d0f;
}

.anatomy-viewport {
  position: relative;
  height: 400px;
  background: linear-gradient(180deg, var(--anatomy-surface) 0%, var(--anatomy-bg) 100%);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  margin-bottom: 20px;
}

.anatomy-canvas {
  position: relative;
  width: 200px;
  height: 380px;
  transition: transform 0.5s ease;
  transform-style: preserve-3d;
}

.anatomy-figure {
  position: relative;
  width: 100%;
  height: 100%;
}

/* Head */
.anatomy-head {
  position: absolute;
  width: 50px;
  height: 60px;
  border-radius: 50% 50% 45% 45%;
  left: 50%;
  transform: translateX(-50%);
  top: 0;
  z-index: 10;
}

/* Neck */
.anatomy-neck {
  position: absolute;
  width: 20px;
  height: 20px;
  left: 50%;
  transform: translateX(-50%);
  top: 55px;
  z-index: 5;
}

/* Chest */
.anatomy-chest {
  position: absolute;
  width: 90px;
  height: 70px;
  left: 50%;
  transform: translateX(-50%);
  top: 70px;
  border-radius: 10px 10px 5px 5px;
  z-index: 4;
}

/* Abs */
.anatomy-abs {
  position: absolute;
  width: 70px;
  height: 60px;
  left: 50%;
  transform: translateX(-50%);
  top: 135px;
  border-radius: 5px;
  z-index: 3;
}

/* Shoulders/Traps */
.anatomy-traps {
  position: absolute;
  width: 130px;
  height: 25px;
  left: 50%;
  transform: translateX(-50%);
  top: 68px;
  border-radius: 50% 50% 0 0;
  z-index: 2;
}

/* Deltoids */
.anatomy-deltoid {
  position: absolute;
  width: 30px;
  height: 35px;
  top: 70px;
  border-radius: 50% 50% 30% 30%;
  z-index: 3;
}

.anatomy-deltoid-l { left: 20px; }
.anatomy-deltoid-r { right: 20px; }

/* Biceps */
.anatomy-bicep {
  position: absolute;
  width: 22px;
  height: 45px;
  top: 100px;
  border-radius: 10px;
  z-index: 3;
}

.anatomy-bicep-l { left: 25px; }
.anatomy-bicep-r { right: 25px; }

/* Triceps */
.anatomy-tricep {
  position: absolute;
  width: 20px;
  height: 40px;
  top: 100px;
  border-radius: 10px;
  z-index: 2;
}

.anatomy-tricep-l { left: 8px; }
.anatomy-tricep-r { right: 8px; }

/* Forearms */
.anatomy-forearm {
  position: absolute;
  width: 18px;
  height: 50px;
  top: 140px;
  border-radius: 8px;
  z-index: 2;
}

.anatomy-forearm-l { left: 28px; }
.anatomy-forearm-r { right: 28px; }

/* Lats */
.anatomy-lats {
  position: absolute;
  width: 100px;
  height: 60px;
  left: 50%;
  transform: translateX(-50%);
  top: 85px;
  border-radius: 5px 5px 20px 20px;
  z-index: 1;
}

/* Lower Back */
.anatomy-lowerback {
  position: absolute;
  width: 50px;
  height: 40px;
  left: 50%;
  transform: translateX(-50%);
  top: 145px;
  z-index: 1;
}

/* Hips */
.anatomy-hips {
  position: absolute;
  width: 80px;
  height: 30px;
  left: 50%;
  transform: translateX(-50%);
  top: 180px;
  border-radius: 5px 5px 10px 10px;
  z-index: 2;
}

/* Quadriceps */
.anatomy-quad {
  position: absolute;
  width: 35px;
  height: 80px;
  top: 205px;
  border-radius: 10px;
  z-index: 2;
}

.anatomy-quad-l { left: 55px; }
.anatomy-quad-r { right: 55px; }

/* Hamstrings */
.anatomy-hamstring {
  position: absolute;
  width: 32px;
  height: 75px;
  top: 210px;
  border-radius: 10px;
  z-index: 1;
}

.anatomy-hamstring-l { left: 58px; }
.anatomy-hamstring-r { right: 58px; }

/* Glutes */
.anatomy-glute {
  position: absolute;
  width: 70px;
  height: 35px;
  top: 185px;
  border-radius: 10px 10px 5px 5px;
  z-index: 1;
}

.anatomy-glute-l { left: 35px; }
.anatomy-glute-r { right: 35px; }

/* Calves */
.anatomy-calf {
  position: absolute;
  width: 25px;
  height: 70px;
  top: 285px;
  border-radius: 8px 8px 12px 12px;
  z-index: 1;
}

.anatomy-calf-l { left: 60px; }
.anatomy-calf-r { right: 60px; }

/* Rotation controls */
.rotation-controls {
  position: absolute;
  bottom: 15px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 8px;
  z-index: 20;
}

.rotation-controls button {
  background: var(--anatomy-surface);
  border: 1px solid #333;
  color: var(--anatomy-text);
  padding: 8px 12px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
}

.rotation-controls button:hover {
  background: var(--anatomy-primary);
  color: #0b0d0f;
}

/* Exercise selector */
.exercise-selector {
  margin-bottom: 15px;
}

.exercise-btn {
  background: var(--anatomy-surface);
  border: 2px solid var(--anatomy-primary);
  color: var(--anatomy-text);
  padding: 12px 24px;
  border-radius: 8px;
  cursor: pointer;
  font-family: 'Barlow Condensed', sans-serif;
  font-weight: 700;
  font-size: 16px;
  text-transform: uppercase;
  letter-spacing: 1px;
  width: 100%;
  transition: all 0.2s;
}

.exercise-btn:hover {
  background: var(--anatomy-primary);
  color: #0b0d0f;
}

/* Animation controls */
.animation-controls {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 20px;
  padding: 12px;
  background: var(--anatomy-surface);
  border-radius: 8px;
}

.animation-controls button {
  background: var(--anatomy-primary);
  border: none;
  color: #0b0d0f;
  padding: 10px 20px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 700;
  font-size: 14px;
}

.animation-controls button.playing {
  background: #ff4444;
}

.speed-control {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-left: auto;
}

.speed-control label {
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.speed-control input[type="range"] {
  width: 80px;
  accent-color: var(--anatomy-primary);
}

.speed-control span {
  font-size: 12px;
  min-width: 30px;
}

/* Muscle info panel */
.muscle-info {
  background: var(--anatomy-surface);
  border: 2px solid var(--anatomy-primary);
  border-radius: 8px;
  padding: 15px;
  margin-bottom: 20px;
  animation: slideIn 0.3s ease;
}

@keyframes slideIn {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

.muscle-info h3 {
  margin: 0 0 8px 0;
  color: var(--anatomy-primary);
  font-family: 'Barlow Condensed', sans-serif;
  font-weight: 700;
  text-transform: uppercase;
}

.muscle-info p {
  margin: 0;
  font-size: 14px;
  color: var(--anatomy-text);
}

/* Legend */
.anatomy-legend {
  display: flex;
  justify-content: center;
  gap: 20px;
  padding: 12px;
  background: var(--anatomy-surface);
  border-radius: 8px;
  flex-wrap: wrap;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.legend-color {
  width: 16px;
  height: 16px;
  border-radius: 4px;
}

.legend-color.primary { background: var(--anatomy-primary); }
.legend-color.secondary { background: var(--anatomy-secondary); }
.legend-color.stabilizer { background: var(--anatomy-stabilizer); }
.legend-color.inactive { background: var(--anatomy-inactive); }

/* Responsive */
@media (max-width: 600px) {
  .anatomy-header {
    flex-direction: column;
    gap: 15px;
    align-items: flex-start;
  }
  
  .anatomy-viewport {
    height: 350px;
  }
  
  .anatomy-canvas {
    transform: scale(0.85);
  }
  
  .anatomy-legend {
    gap: 10px;
  }
  
  .legend-item {
    font-size: 10px;
  }
}
`;