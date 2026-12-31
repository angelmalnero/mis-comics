/** Tomo, la caja de cartón que sabe dónde está todo. */
export function Mascota({ gesto = 'quieto', saca }: { gesto?: 'quieto' | 'contento' | 'duda'; saca?: string }) {
  return (
    <div className={`mascota ${gesto}`} key={gesto + (saca ?? '')}>
      {saca && <img className="saca" src={saca} alt="" />}
      <svg viewBox="0 0 160 150" role="img" aria-label="Tomo, tu caja ayudante">
        {!saca && <g className="libritos"><path d="M54 52V16h24v36z" fill="#ffd23f" /><path d="M54 16h6v36h-6z" fill="#d99a00" /><path d="M82 52V24h20v28z" fill="#0b7c8c" /><path d="M82 24h5v28h-5z" fill="#07505b" /></g>}
        <path className="oreja o1" d="M30 48 6 34l9-15 28 20z" fill="#e2ab6a" />
        <path className="oreja o2" d="M130 48l24-14-9-15-28 20z" fill="#c98742" />
        <path d="M22 46h116v82H22z" fill="#cf9250" /><path d="M118 46h20v82h-20z" fill="#b37738" /><path d="M22 46h116v7H22z" fill="#9c6229" />
        <path d="M70 46h20v82H70z" fill="#e8c593" />
        <circle cx="54" cy="82" r="14" fill="#fff" /><circle cx="106" cy="82" r="14" fill="#fff" />
        <g className="ojos" fill="#2a0811"><circle cx="57" cy="84" r="7.500" /><circle cx="103" cy="84" r="7.500" /><circle cx="59.500" cy="81" r="2.500" fill="#fff" /><circle cx="105.500" cy="81" r="2.500" fill="#fff" /></g>
        <path d={gesto === 'duda' ? 'M72 109q8-5 16 0' : gesto === 'contento' ? 'M68 103q12 14 24 0z' : 'M70 105q10 8 20 0'} stroke="#2a0811" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill={gesto === 'contento' ? '#cf3345' : 'none'} />
        <path d="M46 128v14h-10M114 128v14h10" stroke="#8a5423" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  )
}
