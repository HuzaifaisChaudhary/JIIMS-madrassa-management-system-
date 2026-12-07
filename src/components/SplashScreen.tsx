import { useEffect, useState } from 'react';
import logoImg from '../assets/logo.png';
import nameImg from '../assets/name-urdu.jpeg';

interface SplashScreenProps {
  onFinished: () => void;
}

export default function SplashScreen({ onFinished }: SplashScreenProps) {
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const timer1 = setTimeout(() => setFadeOut(true), 2200);
    const timer2 = setTimeout(() => onFinished(), 2800);
    return () => { clearTimeout(timer1); clearTimeout(timer2); };
  }, [onFinished]);

  return (
    <div
      className={`fixed inset-0 z-[200] flex flex-col items-center justify-center bg-white transition-opacity duration-500
        ${fadeOut ? 'opacity-0' : 'opacity-100'}`}
    >
      {/* Logo */}
      <div className="w-48 h-48 mb-6 animate-[scaleIn_0.6s_ease-out]">
        <img src={logoImg} alt="Jamia Logo" className="w-full h-full object-contain" />
      </div>

      {/* Urdu Name */}
      <div className="mb-4 animate-[fadeIn_0.8s_ease-out_0.3s_both]">
        <img src={nameImg} alt="Jamia Name" className="h-12 object-contain" />
      </div>

      {/* English Name */}
      <p className="text-sm text-gray-500 font-medium animate-[fadeIn_0.8s_ease-out_0.6s_both]">
        Management System
      </p>

      {/* Loading Bar */}
      <div className="mt-8 w-48 h-1 bg-gray-200 rounded-full overflow-hidden animate-[fadeIn_0.8s_ease-out_0.9s_both]">
        <div
          className="h-full bg-gradient-to-r from-[#2F7F7F] to-[#3D9494] rounded-full"
          style={{
            animation: 'loadingBar 2s ease-in-out forwards',
          }}
        />
      </div>

      <style>{`
        @keyframes scaleIn {
          from { transform: scale(0.7); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes loadingBar {
          from { width: 0%; }
          to { width: 100%; }
        }
      `}</style>
    </div>
  );
}
