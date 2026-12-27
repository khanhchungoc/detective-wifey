import React from 'react';
import type { WebPageIllustration } from '../data';

interface WebPageGraphicProps {
  type: WebPageIllustration;
}

const CONTAINER_STYLES: Record<WebPageIllustration, string> = {
  dress: 'bg-gradient-to-br from-[#FFF1EE] to-[#FFE0D6] border-[#FDBA74]/50',
  weather: 'bg-gradient-to-br from-[#E0F2FE] to-[#DBEAFE] border-sky-200/80',
  pomelo: 'bg-gradient-to-br from-[#ECFDF5] to-[#FEF9C3] border-emerald-200/75',
  grid: 'bg-gradient-to-br from-[#EEF2FF] to-[#E0F2FE] border-indigo-200/75',
  motorbike: 'bg-gradient-to-br from-[#F1F5F9] to-[#FEF3C7] border-amber-200/80',
  keyboard: 'bg-gradient-to-br from-[#ECFEFF] to-[#EFF6FF] border-cyan-200/80',
  heater: 'bg-gradient-to-br from-[#ECFEFF] to-[#E0F2FE] border-teal-200/80',
};

const renderIllustration = (type: WebPageIllustration): React.ReactNode => {
  switch (type) {
    case 'dress':
      return (
        <svg viewBox="0 0 320 96" className="w-full h-full" aria-hidden="true">
          <circle cx="54" cy="48" r="34" fill="#FFFFFF" fillOpacity="0.48" />
          <circle cx="268" cy="24" r="20" fill="#FB923C" fillOpacity="0.14" />
          <circle cx="242" cy="74" r="14" fill="#EE4D2D" fillOpacity="0.1" />

          {/* Stylized silk dress silhouette */}
          <path d="M106 16 L106 28 M130 16 L130 28" stroke="#EE4D2D" strokeWidth="2.5" strokeLinecap="round" />
          <path
            d="M102 27 C109 33, 127 33, 134 27 L131 44 L105 44 Z"
            fill="#FB7185"
          />
          <path
            d="M105 44 L131 44 L148 80 C134 85, 102 85, 88 80 Z"
            fill="#EE4D2D"
            fillOpacity="0.88"
          />
          <rect x="103" y="42" width="30" height="4" rx="2" fill="#FFF7ED" />
          <path d="M114 46 L110 78 M124 46 L128 77" stroke="#FFE4E6" strokeOpacity="0.65" strokeWidth="1.5" strokeLinecap="round" />

          {/* Measuring tape arcs */}
          <path
            d="M174 62 C196 32, 232 30, 260 52"
            fill="none"
            stroke="#EE4D2D"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="4 6"
          />
          <path
            d="M182 70 C206 46, 234 45, 256 62"
            fill="none"
            stroke="#FB923C"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="174" cy="62" r="4" fill="#EE4D2D" />
          <circle cx="260" cy="52" r="4" fill="#FB923C" />

          {/* Sparkles */}
          <path d="M64 26 L66 31 L71 33 L66 35 L64 40 L62 35 L57 33 L62 31 Z" fill="#FB923C" />
          <path d="M276 58 L277.5 61.5 L281 63 L277.5 64.5 L276 68 L274.5 64.5 L271 63 L274.5 61.5 Z" fill="#EE4D2D" fillOpacity="0.7" />
        </svg>
      );

    case 'weather':
      return (
        <svg viewBox="0 0 320 96" className="w-full h-full" aria-hidden="true">
          <circle cx="256" cy="24" r="24" fill="#FFFFFF" fillOpacity="0.4" />
          <circle cx="64" cy="76" r="22" fill="#BAE6FD" fillOpacity="0.45" />

          {/* Golden sun peeking behind cloud */}
          <circle cx="132" cy="34" r="15" fill="#FDE68A" fillOpacity="0.75" />
          <circle cx="132" cy="34" r="11" fill="#FBBF24" />
          <path
            d="M132 14 V19 M116 20 L120 24 M112 34 H117 M148 20 L144 24"
            stroke="#F59E0B"
            strokeWidth="2.2"
            strokeLinecap="round"
          />

          {/* Fluffy white cloud */}
          <path
            d="M126 60 H188 C196 60, 202 54, 202 47 C202 40, 196 34, 189 34 C187 24, 178 18, 168 18 C158 18, 150 24, 148 33 C145 31, 141 30, 137 30 C128 30, 121 37, 121 46 C121 54, 124 60, 126 60 Z"
            fill="#FFFFFF"
          />
          <path d="M132 58 H188" stroke="#BAE6FD" strokeWidth="2.5" strokeLinecap="round" />

          {/* Three tilted raindrops */}
          <rect x="136" y="67" width="4" height="12" rx="2" transform="rotate(14 138 73)" fill="#0284C7" />
          <rect x="156" y="70" width="4" height="13" rx="2" transform="rotate(14 158 76)" fill="#38BDF8" />
          <rect x="176" y="66" width="4" height="12" rx="2" transform="rotate(14 178 72)" fill="#0284C7" />

          {/* Gentle wind curl */}
          <path
            d="M224 44 H256 C262 44, 265 40, 263 36 C261 33, 256 33, 254 36"
            fill="none"
            stroke="#0284C7"
            strokeOpacity="0.45"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path d="M230 53 H248" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'pomelo':
      return (
        <svg viewBox="0 0 320 96" className="w-full h-full" aria-hidden="true">
          <circle cx="88" cy="50" r="32" fill="#FFFFFF" fillOpacity="0.5" />
          <circle cx="242" cy="48" r="30" fill="#FEF08A" fillOpacity="0.45" />

          {/* Round pomelo fruit */}
          <path d="M130 22 C131 16, 134 14, 138 14" fill="none" stroke="#15803D" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M132 22 C143 13, 156 15, 160 24 C150 28, 139 27, 132 22 Z" fill="#22C55E" />
          <path d="M135 22 C144 21, 151 21, 156 23" stroke="#15803D" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="130" cy="52" r="26" fill="#A3E635" />
          <circle cx="130" cy="52" r="23" fill="#BEF264" />
          <path d="M115 39 C112 45, 112 53, 116 59" fill="none" stroke="#ECFCCB" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="141" cy="43" r="1.5" fill="#65A30D" />
          <circle cx="145" cy="49" r="1.3" fill="#65A30D" />
          <circle cx="139" cy="53" r="1.2" fill="#65A30D" />

          {/* Sliced pomelo wedge */}
          <path
            d="M174 56 A26 26 0 0 0 224 56 Z"
            fill="#84CC16"
          />
          <path
            d="M178 56 A22 22 0 0 0 220 56 Z"
            fill="#FEF9C3"
          />
          <path
            d="M183 57 L197 57 L193 69 C188 67, 185 63, 183 57 Z"
            fill="#FDE047"
          />
          <path
            d="M201 57 L215 57 C213 63, 210 67, 205 69 Z"
            fill="#FACC15"
          />
          <circle cx="80" cy="34" r="3" fill="#84CC16" fillOpacity="0.45" />
          <circle cx="244" cy="32" r="2.5" fill="#16A34A" fillOpacity="0.4" />
        </svg>
      );

    case 'grid':
      return (
        <svg viewBox="0 0 320 96" className="w-full h-full" aria-hidden="true">
          <circle cx="64" cy="24" r="22" fill="#FFFFFF" fillOpacity="0.5" />
          <circle cx="268" cy="70" r="24" fill="#C7D2FE" fillOpacity="0.45" />

          {/* Mini CSS Grid card frame */}
          <rect x="74" y="13" width="172" height="70" rx="12" fill="#FFFFFF" fillOpacity="0.92" stroke="#C7D2FE" strokeWidth="1.5" />

          {/* Header span row */}
          <rect x="84" y="22" width="152" height="12" rx="4" fill="#6366F1" fillOpacity="0.85" />
          <circle cx="91" cy="28" r="2" fill="#FFFFFF" />
          <circle cx="98" cy="28" r="2" fill="#FFFFFF" fillOpacity="0.7" />

          {/* 3-column grid cells */}
          <rect x="84" y="42" width="44" height="32" rx="6" fill="#38BDF8" fillOpacity="0.28" stroke="#0EA5E9" strokeWidth="1.4" />
          <rect x="138" y="42" width="44" height="32" rx="6" fill="#818CF8" fillOpacity="0.25" stroke="#6366F1" strokeWidth="1.4" />
          <rect x="192" y="42" width="44" height="32" rx="6" fill="#38BDF8" fillOpacity="0.28" stroke="#0EA5E9" strokeWidth="1.4" />

          {/* Inner content lines */}
          <rect x="91" y="49" width="24" height="4" rx="2" fill="#0284C7" fillOpacity="0.75" />
          <rect x="91" y="57" width="30" height="3.5" rx="1.75" fill="#0284C7" fillOpacity="0.4" />
          <rect x="145" y="49" width="24" height="4" rx="2" fill="#4F46E5" fillOpacity="0.75" />
          <rect x="145" y="57" width="30" height="3.5" rx="1.75" fill="#4F46E5" fillOpacity="0.4" />
          <rect x="199" y="49" width="24" height="4" rx="2" fill="#0284C7" fillOpacity="0.75" />
          <rect x="199" y="57" width="30" height="3.5" rx="1.75" fill="#0284C7" fillOpacity="0.4" />

          {/* Gap indicator dashed guides */}
          <path d="M133 40 V76 M187 40 V76" stroke="#6366F1" strokeOpacity="0.55" strokeWidth="1.4" strokeDasharray="2.5 2.5" />
        </svg>
      );

    case 'motorbike':
      return (
        <svg viewBox="0 0 320 96" className="w-full h-full" aria-hidden="true">
          <circle cx="244" cy="36" r="24" fill="#FFFFFF" fillOpacity="0.6" />

          {/* Road baseline */}
          <path d="M44 76 H276" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M62 82 H112 M146 82 H188 M218 82 H256" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" strokeDasharray="6 6" />

          {/* Minimal scooter silhouette */}
          <circle cx="102" cy="64" r="12" fill="#334155" />
          <circle cx="102" cy="64" r="5" fill="#E2E8F0" />
          <circle cx="182" cy="64" r="12" fill="#334155" />
          <circle cx="182" cy="64" r="5" fill="#E2E8F0" />

          {/* Scooter chassis */}
          <path
            d="M98 48 C108 42, 126 42, 134 52 L156 52 L166 34 L175 34 L182 62 L162 62 L152 64 L106 64 C96 64, 92 54, 98 48 Z"
            fill="#F59E0B"
          />
          {/* Seat */}
          <path d="M102 45 C112 41, 124 42, 131 46 L105 48 Z" fill="#1E293B" />
          {/* Handlebar & headlight */}
          <path d="M167 34 L161 26 H154" fill="none" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="176" cy="36" r="4.5" fill="#FEF08A" stroke="#D97706" strokeWidth="1.5" />

          {/* Speedometer / gear accent */}
          <circle cx="244" cy="36" r="15" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.8" />
          <path d="M234 40 A11 11 0 0 1 254 40" fill="none" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M244 36 L251 29" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
          <circle cx="244" cy="36" r="2.2" fill="#334155" />
        </svg>
      );

    case 'keyboard':
      return (
        <svg viewBox="0 0 320 96" className="w-full h-full" aria-hidden="true">
          <circle cx="62" cy="28" r="20" fill="#FFFFFF" fillOpacity="0.65" />
          <circle cx="262" cy="70" r="20" fill="#BAE6FD" fillOpacity="0.45" />

          {/* Mechanical keyboard deck */}
          <rect x="68" y="20" width="184" height="58" rx="12" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.8" />
          <rect x="75" y="26" width="170" height="46" rx="8" fill="#F1F5F9" />

          {/* Row 1 keycaps */}
          <rect x="81" y="30" width="18" height="10" rx="2.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="103" y="30" width="18" height="10" rx="2.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="125" y="30" width="18" height="10" rx="2.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="147" y="30" width="18" height="10" rx="2.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="169" y="30" width="18" height="10" rx="2.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="191" y="30" width="18" height="10" rx="2.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="213" y="30" width="26" height="10" rx="2.5" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="1" />

          {/* Row 2 keycaps with highlighted accent key */}
          <rect x="81" y="44" width="22" height="10" rx="2.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="107" y="44" width="18" height="10" rx="2.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="129" y="44" width="18" height="10" rx="2.5" fill="#06B6D4" />
          <rect x="151" y="44" width="18" height="10" rx="2.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="173" y="44" width="18" height="10" rx="2.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="195" y="44" width="18" height="10" rx="2.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="217" y="44" width="22" height="10" rx="2.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />

          {/* Row 3 keycaps with spacebar */}
          <rect x="81" y="58" width="24" height="10" rx="2.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="109" y="58" width="18" height="10" rx="2.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="131" y="58" width="60" height="10" rx="2.5" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="195" y="58" width="18" height="10" rx="2.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="217" y="58" width="22" height="10" rx="2.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />

          {/* Soft sparkle lines above highlighted keycap */}
          <path d="M138 11 L139.5 14.5 L143 16 L139.5 17.5 L138 21 L136.5 17.5 L133 16 L136.5 14.5 Z" fill="#0284C7" />
          <path d="M262 24 L263 26.5 L265.5 27.5 L263 28.5 L262 31 L261 28.5 L258.5 27.5 L261 26.5 Z" fill="#06B6D4" />
        </svg>
      );

    case 'heater':
      return (
        <svg viewBox="0 0 320 96" className="w-full h-full" aria-hidden="true">
          <circle cx="82" cy="48" r="28" fill="#FFFFFF" fillOpacity="0.55" />
          <circle cx="246" cy="30" r="20" fill="#A5F3FC" fillOpacity="0.45" />

          {/* Minimal 20L horizontal water heater unit */}
          <rect x="86" y="22" width="112" height="44" rx="12" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.6" />
          <rect x="94" y="30" width="96" height="8" rx="4" fill="#0EA5E9" fillOpacity="0.18" />
          <circle cx="104" cy="48" r="3" fill="#10B981" />
          <rect x="114" y="46" width="38" height="4" rx="2" fill="#CBD5E1" />
          <circle cx="176" cy="48" r="4" fill="#0284C7" fillOpacity="0.2" stroke="#0284C7" strokeWidth="1.5" />

          {/* Hot & cool pipe stubs */}
          <rect x="118" y="66" width="6" height="12" rx="2" fill="#FB923C" />
          <rect x="160" y="66" width="6" height="12" rx="2" fill="#38BDF8" />

          {/* Warm and cool water droplets */}
          <path
            d="M226 24 C226 24, 236 36, 236 43 C236 48.5, 231.5 53, 226 53 C220.5 53, 216 48.5, 216 43 C216 36, 226 24, 226 24 Z"
            fill="#FB923C"
          />
          <path
            d="M248 42 C248 42, 256 52, 256 57.5 C256 62, 252.4 65.5, 248 65.5 C243.6 65.5, 240 62, 240 57.5 C240 52, 248 42, 248 42 Z"
            fill="#0284C7"
          />
          <path
            d="M214 74 C224 70, 232 78, 242 74 C250 71, 256 75, 264 73"
            fill="none"
            stroke="#0EA5E9"
            strokeOpacity="0.5"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
  }
};

export const WebPageGraphic: React.FC<WebPageGraphicProps> = ({ type }) => (
  <div
    aria-hidden="true"
    className={`h-24 w-full rounded-2xl border overflow-hidden ${CONTAINER_STYLES[type]}`}
  >
    {renderIllustration(type)}
  </div>
);
