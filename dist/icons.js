const icons={
 panda:'<circle cx="6.5" cy="6.2" r="2.3" fill="currentColor"/><circle cx="17.5" cy="6.2" r="2.3" fill="currentColor"/><circle cx="12" cy="13" r="7.5" fill="none"/><ellipse cx="9.2" cy="12.2" rx="1.6" ry="2.1" transform="rotate(-18 9.2 12.2)" fill="currentColor"/><ellipse cx="14.8" cy="12.2" rx="1.6" ry="2.1" transform="rotate(18 14.8 12.2)" fill="currentColor"/><path d="M10.8 15.8q1.2 1.3 2.4 0"/>',
 safari:'<path d="M4 17h15l2-5-4-3h-6L8 6H4v11Zm3 0a2.2 2.2 0 1 0 4.4 0M14.6 17a2.2 2.2 0 1 0 4.4 0M4 12h16M11 9v3"/>',
 coaster:'<path d="M2 19c4 0 5-13 10-13s6 13 10 13M2 19h20M7 19v-7.5M12 19V6m5 13v-7.5"/><rect x="9.5" y="3" width="5" height="2.8" rx="1" fill="currentColor"/>',
 cable:'<path d="M2 7 22 4M12 5.5V10m-4.5 0h9a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 16.5 19h-9A1.5 1.5 0 0 1 6 17.5v-6A1.5 1.5 0 0 1 7.5 10Zm0 4.5h9"/>',
 flower:'<path d="M12 21v-8m0 0c-3.5 0-5.5-2.7-5.5-6.2 2.3 1.4 3.7.7 5.5-2.3 1.8 3 3.2 3.7 5.5 2.3 0 3.5-2 6.2-5.5 6.2Zm0 4c2.8 0 4.8-1.5 5.5-3.8-2.4.2-4.2.9-5.5 3.8Zm0 0c-2.8 0-4.8-1.5-5.5-3.8 2.4.2 4.2.9 5.5 3.8Z"/>',
 spark:'<path d="M12 2v4m0 12v4M2 12h4m12 0h4M4.9 4.9l2.9 2.9m8.4 8.4 2.9 2.9M19.1 4.9l-2.9 2.9M7.8 16.2l-2.9 2.9"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/>',
 car:'<path d="M3 11l2-6h14l2 6v8H3v-8Zm0 0h18M6 15h2m8 0h2M5 19v2m14-2v2"/>',
 back:'<path d="M16 4l-8 8 8 8"/>',
 view:'<path d="M2 12Q12 -2 22 12Q12 26 2 12Z"/><circle cx="12" cy="12" r="3.6"/>',
 tune:'<path d="M3 6h4m5 0h9M3 12h9m5 0h4M3 18h3m5 0h10"/><circle cx="9.5" cy="6" r="2.35"/><circle cx="14.5" cy="12" r="2.35"/><circle cx="8.5" cy="18" r="2.35"/>',
 more:'<g fill="currentColor" stroke="none"><circle cx="4.5" cy="12" r="1.95"/><circle cx="12" cy="12" r="1.95"/><circle cx="19.5" cy="12" r="1.95"/></g>',
 bench:'<path d="M4 6h16v6H4zM2 14h20v2H2zM5 16v4m14-4v4M7 4v2m10-2v2M4 9h16"/>',
 wheel:'<circle cx="12" cy="10" r="8"/><path d="M7 21l5-11 5 11M4 10h16M12 2v8M6 4l6 6 6-6m-12 17h12"/>',
 info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5.5M12 7.4v.3" stroke-width="2.2"/>',
 link:'<path d="M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11.2 4.72"/><path d="M14 11a5 5 0 0 0-7.07 0L4.1 13.83a5 5 0 1 0 7.07 7.07l1.62-1.62"/>',
 soundOff:'<path d="M11 5 6 9H3v6h3l5 4V5ZM22 9l-6 6m0-6 6 6"/>',
 soundOn:'<path d="M11 5 6 9H3v6h3l5 4V5Zm4.5 3.5a5 5 0 0 1 0 7m3-9.8a9 9 0 0 1 0 12.6"/>',
 question:'<path d="M6.7 7a5.25 5.25 0 0 1 10.5.4c0 4.6-5.2 4-5.2 7.6M12 20v.15" stroke-width="2.5"/>',
 expand:'<path d="M3 9V4a1 1 0 0 1 1-1h5m6 0h5a1 1 0 0 1 1 1v5m0 6v5a1 1 0 0 1-1 1h-5m-6 0H4a1 1 0 0 1-1-1v-5"/>',
 collapse:'<path d="M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3"/>',
 close:'<path d="M5 5l14 14M19 5 5 19"/>',
 pin:'<path d="M19.7 10c0 5-7.7 12-7.7 12S4.3 15 4.3 10a7.7 7.7 0 1 1 15.4 0Z"/><circle cx="12" cy="10" r="2.6"/>',
 plus:'<path d="M4 12h16M12 4v16" stroke-width="2.1"/>',
 minus:'<path d="M4 12h16" stroke-width="2.1"/>',
 panorama:'<path d="M3.5 4a32 32 0 0 0 17 0Q22 3.5 22 5v14q0 1.4-1.5 1a32 32 0 0 0-17 0Q2 20.4 2 19V5q0-1.5 1.5-1ZM2 16l5-5 4 4 4.5-5 6.5 6"/><circle cx="11.1" cy="8.9" r=".8"/>',
 trees:'<path d="M7.5 17v4M5.4 17C1 17 1 12.6 3.3 11c-2.6-3.2.6-6.2 2-6.1C6 1 11 2 11.7 5.2c1.7.7 2.1 3.2.8 5.3C16 14 13 17 11 17ZM16 10l2-5 4 9h-2l2 4h-7m3 0v3"/>',
 castle:'<path d="M3 21V11l-1-1V7h2v2h2V7h2v3l-1 1v2h10v-2l-1-1V7h2v2h2V7h2v3l-1 1v10H3Zm5-8 4-9 4 9M12 4V2h3M10 21v-3a2 2 0 0 1 4 0v3"/>',
 walk:'<circle cx="13.8" cy="3.6" r="1.9"/><path d="m5.5 12 1-3 5-2 3.5 5 4 1m-7.5-6-2 7 5.5 2 2 5m-7-8-1.5 5-4 3"/>',
 play:'<path d="M6 4.4Q6 2.8 7.6 3.7l12 7.4q1.5.9 0 1.8l-12 7.4Q6 21.2 6 19.6Z" fill="currentColor"/>',
 pause:'<path d="M8 4v16m8-16v16" stroke-width="4.5"/>',
 sun:'<circle cx="12" cy="12" r="4.5" fill="#ffbd42"/><path stroke-width="2.1" d="M12 1.5V4m0 16v2.5M1.5 12H4m16 0h2.5M4.5 4.5l1.8 1.8m11.4 11.4 1.8 1.8M4.5 19.5l1.8-1.8M17.7 6.3l1.8-1.8"/>',
 moon:'<path d="M20.5 15A9 9 0 0 1 9 3.5 9 9 0 1 0 20.5 15Z" fill="#899ad5"/><path d="M17 3v5m-2.5-2.5h5"/>',
 spring:Array.from({length:5},(_,i)=>'<path transform="rotate('+i*72+' 12 12)" d="M12 12C2.6 7.2 9 .2 11 1l1 1.6 1-1.6c2-.8 8.4 6.2-1 11" stroke="none" fill="#f47fab"/>').join('')+'<circle fill="#fff3ae" stroke="none" cx="12" cy="12" r="2.65"/>',
 summer:'<path d="M20 2C15 6 7 2 4 10 0 21 23 25 20 2Z" stroke="#42a55f" fill="#65b965"/><path d="M3 21 15 9" stroke="#398856"/>',
 fall:'<path d="m12 1 2.1 5.8 2.7-1-1 5.4 4-3.7.4 2.7 3 .5-5.1 5.2 1.1 2.1-6.8-.5-.4 5-.5-5-6.8.5 1.1-2.1-5.1-5.2 3-.5L4 7.5l4 3.7-1-5.4 2.7 1Z" fill="#f18842" stroke="#ed7b37" stroke-width="1"/>',
 winter:Array.from({length:6},(_,i)=>'<path transform="rotate('+i*60+' 12 12)" d="M12 12V1.5M9.2 4l2.8 3 2.8-3" stroke="#60a7e7"/>').join('')
}
export function icon(btn,name){
  btn.querySelector('svg')?.remove()
  btn.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(icons[name]||icons.pin)+'</svg>')
}
document.querySelectorAll('[data-icon]').forEach(b=>icon(b,b.dataset.icon))
