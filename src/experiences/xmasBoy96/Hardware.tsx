import { useId, type SVGProps } from 'react';
import { cartridges, type Cartridge } from './model';

const screws = [[15, 16], [303, 16], [15, 280], [302, 275], [22, 407], [135, 368], [213, 411], [299, 384], [23, 501], [258, 493]];
const boardTraces = [
  'M25 295H94L119 320V409L140 430V506', 'M36 309H83L109 335V413L128 433V485',
  'M40 316H85L101 332V432L119 452V479', 'M25 388H120L139 370H213L239 344H296',
  'M38 401H126L146 381H202L234 350H302', 'M50 411H129L148 393H213L248 359H304',
  'M138 499V462L158 442V399L176 382', 'M149 501V468L167 450V418L189 398',
  'M161 495V473L179 456V420L199 401', 'M42 454H119L148 425H218',
  'M201 489V458L215 444H260L296 407', 'M205 502V471L219 456H269L300 425',
  'M171 315H218L248 287H302', 'M171 322H226L251 296H305', 'M178 330H234L253 307H304',
  'M37 24V52L45 60H100L117 45V20', 'M217 22V42L232 57H281L296 42V20',
];

export function Internals() {
  const id = useId();
  return (
    <svg className="xb-internals" viewBox="0 0 320 520" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-pcb`} x2="0.9" y2="1">
          <stop stopColor="#638674" />
          <stop offset="1" stopColor="#326255" />
        </linearGradient>
        <linearGradient id={`${id}-battery`} x2="0" y2="1">
          <stop stopColor="#343b3c" />
          <stop offset=".13" stopColor="#a5a9a2" />
          <stop offset=".25" stopColor="#c8c0a9" />
          <stop offset=".55" stopColor="#a4a19a" />
          <stop offset=".84" stopColor="#666761" />
          <stop offset="1" stopColor="#353b41" />
        </linearGradient>
        <radialGradient id={`${id}-screw`} cx=".4" cy=".35" r=".65">
          <stop stopColor="#f3f2e7" />
          <stop offset=".55" stopColor="#a1a49f" />
          <stop offset="1" stopColor="#565e61" />
        </radialGradient>
        <pattern id={`${id}-pin`} width="4" height="9" patternUnits="userSpaceOnUse">
          <path d="M1 0v9" stroke="#dac097" strokeWidth="1.5" />
        </pattern>
      </defs>
      <path d="M18 45Q18 19 42 17H278Q302 17 302 47V440Q301 498 255 503H21Z" fill="#bac8c5" fillOpacity=".58" stroke="#657873" strokeOpacity=".44" strokeWidth="2" />
      <path d="M24 226H296V293L279 313H248L226 335H157V366H118L96 392H41L23 373Z" fill={`url(#${id}-pcb)`} opacity=".77" />
      <path d="M27 420L36 410H87L101 423V496H27Z" fill={`url(#${id}-pcb)`} stroke="#60796d" strokeWidth="2" />
      <path d="M103 435H212V498H103Z" fill="#b9bbaf" fillOpacity=".48" />
      <rect x="44" y="286" width="228" height="15" rx="4" fill={`url(#${id}-battery)`} />
      <rect x="54" y="289" width="203" height="9" rx="2" fill="#d2a891" />
      <path d="M72 289H245" stroke="#f4d0b1" strokeWidth="3" />
      <g fill="none" stroke="#d7bb8a" strokeOpacity=".75" strokeWidth="1">
        {boardTraces.map((path) => <path key={path} d={path} />)}
      </g>
      <rect x="108" y="19" width="104" height="13" rx="3" fill="#363c3c" />
      <rect x="116" y="20" width="78" height="9" fill={`url(#${id}-pin)`} />
      <rect x="42" y="432" width="37" height="32" rx="3" fill="#314448" stroke="#96a29c" />
      <rect x="40" y="429" width="39" height="5" fill={`url(#${id}-pin)`} />
      <rect x="40" y="462" width="39" height="5" fill={`url(#${id}-pin)`} />
      <rect x="117" y="469" width="19" height="29" rx="2" fill="#293033" />
      <rect x="122" y="478" width="13" height="17" rx="1" fill="#a5aaa2" />
      <rect x="151" y="458" width="49" height="47" rx="6" fill="#343a3b" stroke="#858a85" strokeWidth="2" />
      <path d="M159 460v40m32-40v40" stroke="#585e5e" />
      <g fill="#e1cf9d">
        {Array.from({ length: 42 }, (_, i) => <rect key={i} x={32 + i % 8 * 8} y={416 + Math.floor(i / 8) * 13 + i % 3 * 2} width={i % 3 + 2} height={i % 4 + 2} rx="1" />)}
        {Array.from({ length: 30 }, (_, i) => <circle key={i} cx={110 + i % 8 * 20} cy={311 + Math.floor(i / 8) * 20 + i % 4 * 3} r={i % 3 ? 1.65 : 2.4} />)}
        <circle cx="158" cy="483" r="2" /><circle cx="189" cy="494" r="2" />
      </g>
      <g fill="#778783" fillOpacity=".58">
        {Array.from({ length: 28 }, (_, i) => <rect key={i} x={107 + i % 9 * 21} y={330 + Math.floor(i / 9) * 23 + i % 4 * 2} width={i % 4 + 3} height={i % 3 + 2} rx="1" />)}
      </g>
      <path d="M11 70V490Q11 508 30 509H247Q306 509 309 449V74M28 311H289M41 506V492M210 506V492" fill="none" stroke="#f8fbf2" strokeOpacity=".63" strokeWidth="2" />
      {screws.map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <circle r="8" fill="#f3f7ef" fillOpacity=".34" stroke="#6b7978" strokeOpacity=".42" />
          <circle r="4.3" fill={`url(#${id}-screw)`} />
          <path d="M-2 0h4M0-2v4" stroke="#3a4548" strokeWidth=".8" />
        </g>
      ))}
    </svg>
  );
}

export function DpadPlate() {
  const id = useId();
  const shape = 'M36 9Q36 5 41 5H57Q62 5 62 9V34H86Q91 34 91 39V57Q91 62 86 62H62V86Q62 92 57 92H41Q36 92 36 86V62H11Q6 62 6 57V39Q6 34 11 34H36Z';
  return (
    <svg viewBox="0 0 98 99" aria-hidden="true" className="xb-dpad-plate">
      <defs>
        <linearGradient id={`${id}-pad`} x2=".15" y2="1">
          <stop stopColor="#444b51" />
          <stop offset=".54" stopColor="#30373d" />
          <stop offset="1" stopColor="#252b31" />
        </linearGradient>
        <radialGradient id={`${id}-pivot`} cx=".3" cy=".78" r=".73">
          <stop stopColor="#586069" />
          <stop offset=".64" stopColor="#343b42" />
          <stop offset="1" stopColor="#262d31" />
        </radialGradient>
      </defs>
      <path d={shape} fill="#151c21" stroke="#070e12" strokeWidth="4" />
      <path d={shape} fill={`url(#${id}-pad)`} stroke="#60666a" strokeWidth="1.7" />
      <path className="xb-pad-up" d="M40 10H58V36H40Z" fill="#1e252b" />
      <path className="xb-pad-down" d="M40 60H58V86H40Z" fill="#1e252b" />
      <path className="xb-pad-left" d="M11 38H37V58H11Z" fill="#1e252b" />
      <path className="xb-pad-right" d="M61 38H86V58H61Z" fill="#1e252b" />
      <path d="M44 21l5-6 5 6m-10 55 5 6 5-6M22 44l-6 5 6 5m53-10 6 5-6 5" fill="none" stroke="#a9b0ad" strokeOpacity=".31" strokeWidth="1.4" />
      <circle cx="49" cy="48" r="12" fill={`url(#${id}-pivot)`} opacity=".84" />
    </svg>
  );
}

function StickerArt({ cartridge }: { cartridge: Cartridge }) {
  if (cartridge === 'snowman') {
    return (
      <>
        <path fill="#79919c" d="M16 48h4v5h3v7h4v6H9v-6h4v-7h3Zm94-1h4v6h3v8h4v5h-18v-5h4v-8h3Z" />
        <path fill="#111c26" d="M46 63v-9h7v-6h-4V36h7V25h19v10h6v5h-4v8h5v9h5v12h-7v5H53v-5h-7Z" />
        <path fill="#e9ecd9" d="M54 55h6v-5h12v4h7v5h4v8h-6v4H55v-4h-5V59h4ZM55 37h18v5h2v5H55v-4h-4v-4h4Z" />
        <path fill="#d55540" d="M57 30h16v6H57ZM56 47h19v4h5v9h-5v-8H56Z" />
        <path fill="#1c2936" d="M56 39h3v3h-3Zm11 0h3v3h-3Zm-4 16h3v3h-3Zm0 7h3v3h-3Zm-14-6-9-5v-3h3v3l7 3Zm32-3 9-5v-3h3v5l-10 6Z" />
        <path fill="#d55540" d="M61 43h8v2h-8Z" />
      </>
    );
  }
  if (cartridge === 'carol') {
    return (
      <>
        <path fill="#f2eddb" d="M15 43v14h-5v5h9V46l8-2v10h-5v5h8V39Zm82-8v13h-5v5h8V39h4v-4Zm9 19v13h-5v5h8V59l5 3v-4Z" />
        <path fill="#111c26" d="M42 65h6v-7h6V43h5V33h13v9h5v15h6v8h6v7H71v5h-9v-5H42Z" />
        <path fill="#8399a2" d="M47 64h7v-7h5V43h5v-5h7v7h3v14h5v6h5v4H47Zm16 7h7v4h-7Z" />
        <path fill="#eee9d9" d="M58 62V48h3v-6h4v5h-2v15Zm-7 3h29v3H51Z" />
        <path fill="#111c26" d="M40 24h9v3h10v4h10v-4h9v-3h10v15h-9l7 10v7h-7L67 40 56 56h-8v-6l7-11H40Z" />
        <path fill="#d55540" d="M43 27h6v4h10v4H43Zm31 4h6v-4h5v8H74Zm-14 3h12v6H60Zm-4 5h6v3l-9 10h-4v-4Zm15 0h5l7 10v3h-4l-8-10Z" />
      </>
    );
  }
  if (cartridge === 'gift') {
    return (
      <>
        <path fill="#e9ecd9" d="M44 33v-7h4v-4h9v4h7v8h-3v-5h-5v-4h-7v5h9v4Zm21 1v-8h5v-4h9v4h5v7H70v-4h10v-4h-8v5h-4v4Z" />
        <path fill="#111c26" d="M37 37h8v-5h35v3h9v6h3v11h-5v15h-5v5H37V54h-4V43h4Z" />
        <path fill="#d55540" d="M37 44h43v9H37Zm4 12h36v13H41Zm42-11 5-3v9l-5 3Zm-3 12 4-3v11l-4 3Z" />
        <path fill="#e9ecd9" d="M59 44h9v9h-9Zm0 12h9v13h-9Zm-15-17h11v-4h8v4h14l4-3h5l-8 6H39Z" />
      </>
    );
  }
  return (
    <>
      <path fill="#7a8160" d="M6 57h18v-4h15v-7h16v-6h21v4h14v6h19v4h14v4h-16v-4H86v-5H77v-4H57v5H43v7H27v5H6Z" />
      <path fill="#eac874" d="M60 26h6v10h5v6h9v5h-9v6h-5v10h-6V53h-5v-6h-9v-5h9v-6h5Zm-30 4h3v5h5v3h-5v5h-3v-5h-5v-3h5Zm71 1h3v4h4v3h-4v4h-3v-4h-4v-3h4Z" />
      <path fill="#f4e3a8" d="M61 39h4v13h-4Zm-5 5h14v3H56ZM20 47h2v2h-2Zm70-3h2v2h-2Zm-4 16h2v2h-2Zm-48 3h2v2h-2Z" />
    </>
  );
}

export function CartridgeLabel({ cartridge, className }: { cartridge: Cartridge; className?: string }) {
  const { number, name } = cartridges[cartridge];
  return (
    <span className={`xb-sticker ${className ?? ''}`} aria-hidden="true">
      <span>{number} {name}</span>
      <svg viewBox="0 0 128 80" shapeRendering="crispEdges">
        {cartridge !== 'carol' && <path fill={cartridge === 'starlight' ? '#b29351' : '#e9ecd9'} d="M0 64h12v-2h18v2h67v-3h19v3h12v16H0Z" />}
        <StickerArt cartridge={cartridge} />
      </svg>
    </span>
  );
}

export function SlotGuide(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 500 20" fill="none" preserveAspectRatio="none" aria-hidden="true" {...props}>
      <path d="m9 4-7 6 7 6" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      <path d="M3 10h495" stroke="currentColor" strokeWidth="1.2" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
