
import React, { useEffect, useRef, useState } from 'react';
import type { TeacherText } from '../../../shared/types';


interface GazeReplayModalProps {
  open: boolean;
  onClose: () => void;
  text: TeacherText;
  gazeReplay: { x: number; y: number; timestamp: number }[];
}

// Simple animation: highlight a moving dot/word over the text

export const GazeReplayModal: React.FC<GazeReplayModalProps> = ({ open, onClose, text, gazeReplay }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [speed, setSpeed] = useState(1); // 1x, 2x, 0.5x
  const [showHeatmap, setShowHeatmap] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!open) return;
    setCurrentIdx(0);
    if (gazeReplay.length === 0) return;
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setCurrentIdx(idx => {
        if (idx < gazeReplay.length - 1) return idx + 1;
        clearInterval(intervalRef.current!);
        return idx;
      });
    }, 30 / speed); // vitesse ajustable
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
    // eslint-disable-next-line
  }, [open, gazeReplay, speed]);

  if (!open) return null;

  // For demo: just overlay a dot at the gaze position
  const { x, y } = gazeReplay[currentIdx] || { x: 0, y: 0 };

  // Simple heatmap: cumule les points (ronds semi-transparents)
  const heatmapPoints = showHeatmap
    ? gazeReplay.reduce<{ x: number; y: number; count: number }[]>((acc, pt) => {
        const found = acc.find(p => Math.abs(p.x - pt.x) < 16 && Math.abs(p.y - pt.y) < 16);
        if (found) found.count++;
        else acc.push({ x: pt.x, y: pt.y, count: 1 });
        return acc;
      }, [])
    : [];

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
      background: 'rgba(0,0,0,0.35)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{ background: '#fff', borderRadius: 12, padding: 32, minWidth: 400, minHeight: 300, position: 'relative', boxShadow: '0 4px 32px #0002' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 12, right: 16, background: 'none', border: 'none', fontSize: 22, cursor: 'pointer' }}>✕</button>
        <h3 style={{ color: '#085041', marginBottom: 16 }}>Replay du parcours oculaire</h3>
        <div style={{ marginBottom: 12, display: 'flex', gap: 12, alignItems: 'center' }}>
          <label style={{ fontSize: 13, color: '#444' }}>
            Vitesse&nbsp;
            <select value={speed} onChange={e => setSpeed(Number(e.target.value))} style={{ fontSize: 13 }}>
              <option value={0.5}>0.5x</option>
              <option value={1}>1x</option>
              <option value={2}>2x</option>
            </select>
          </label>
          <label style={{ fontSize: 13, color: '#444', display: 'flex', alignItems: 'center', gap: 4 }}>
            <input type="checkbox" checked={showHeatmap} onChange={e => setShowHeatmap(e.target.checked)} />
            Afficher heatmap
          </label>
        </div>
        <div style={{ position: 'relative', minHeight: 200, background: '#F8F7F4', borderRadius: 8, padding: 16 }}>
          <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', color: '#444', fontSize: 16 }}>{text.content}</pre>
          {/* Heatmap points */}
          {showHeatmap && heatmapPoints.map((pt, i) => (
            <div key={i} style={{
              position: 'absolute',
              left: pt.x,
              top: pt.y,
              width: 28,
              height: 28,
              background: `rgba(255,0,0,${0.08 + 0.12 * Math.min(pt.count, 8)})`,
              borderRadius: '50%',
              pointerEvents: 'none',
              transform: 'translate(-50%, -50%)',
              border: '1.5px solid #F88',
            }} />
          ))}
          {/* Gaze dot overlay */}
          <div style={{
            position: 'absolute',
            left: x,
            top: y,
            width: 18,
            height: 18,
            background: '#1D9E75',
            borderRadius: '50%',
            opacity: 0.7,
            pointerEvents: 'none',
            transform: 'translate(-50%, -50%)',
            transition: 'left 0.04s linear, top 0.04s linear',
            border: '2px solid #fff',
            boxShadow: '0 0 8px #1D9E7555',
          }} />
        </div>
        <div style={{ marginTop: 16, textAlign: 'center', color: '#888', fontSize: 13 }}>
          {currentIdx + 1} / {gazeReplay.length} points
        </div>
      </div>
    </div>
  );
};
