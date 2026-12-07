const ink = '#24483f', mint = '#85d6b7', jade = '#318d80', gold = '#ffc65e', ivory = '#fff6db', coral = '#ef8574', blue = '#8ed2dd'
const p = (d, fill = 'currentColor') => '<path d="' + d + '" fill="' + fill + '"/>'
const line = (d, color = ink, width = 2) => '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + width + '" stroke-linecap="square" stroke-linejoin="round"/>'
const box = (x,y,w,h,fill) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'"/>'
const plus = (x,y,color) => p('M'+(x+2)+' '+y+'h3v2h2v3h-2v2h-3v-2h-2v-3h2z',color)
const spark = p('M12 2h2v6h-2zM19 6h2v2h-2v2h-2V8h2zM17 13h5v2h-5z',coral)
const face = p('M6 4h3V2h7v2h3v3h2v8h-3v3h-3v2h-6v-2H6v-3H4V7h2z',ink)+p('M7 6h3V4h5v2h3v7h-2v3h-3v2h-3v-2H8v-3H6V7h1z','#ffc494')+box(8,9,2,2,ink)+box(15,9,2,2,ink)
const drawings = {
  bear: '<circle cx="5" cy="6" r="4" fill="#79573d"/><circle cx="19" cy="6" r="4" fill="#79573d"/><ellipse cx="12" cy="13" rx="10" ry="9" fill="#cf9668" stroke="#674f3e" stroke-width="2"/><ellipse cx="12" cy="16" rx="5" ry="3.5" fill="#ffe4ad"/><path d="M10 14h4l-2 2z" fill="#594a3c"/>'+box(7,10,2,2,ink)+box(15,10,2,2,ink),
  gamepad: p('M6 4h12v2h3v3h1v9h-2v2h-3v-2h-2v-2H9v2H7v2H4v-2H2V9h1V6h3z',ink)+p('M6 6h12v2h2v9h-2v-2h-2v-1H8v1H6v2H4V9h2z',mint)+p('M7 8h2v2h2v2H9v2H7v-2H5v-2h2z',ink)+box(15,10,2,2,ink)+box(17,8,2,2,ivory),
  play: p('M5 2h3v2h3v2h3v2h3v2h3v4h-3v2h-3v2h-3v2H8v2H5z'),
  book: p('M2 4h7v1h3v1h1V5h3V4h6v15h-6v1h-3v1h-2v-1H8v-1H2z',ink)+p('M4 6h4v1h3v11H9v-1H4z',gold)+p('M14 8h3V6h3v11h-4v1h-2z',ivory)+box(5,9,3,1,ink)+box(5,12,4,1,ink),
  sound: p('M2 9h5l5-5h2v16h-2l-5-5H2z')+line('M17 8l2 2v4l-2 2M20 5l3 4v6l-3 4','currentColor',1.8),
  mute: p('M2 9h5l5-5h2v16h-2l-5-5H2z')+line('M17 9l5 6m0-6l-5 6','currentColor',2),
  full: p('M2 2h8v3H5v5H2zm12 0h8v8h-3V5h-5zM2 14h3v5h5v3H2zm17 0h3v8h-8v-3h5z'),
  close: line('M5 5l14 14m0-14L5 19','currentColor',3),
  back: p('M11 3h3v3h-3v3H8v2h14v3H8v2h3v3h3v3h-3v-2H8v-3H5v-2H2v-4h3V8h3V5h3z'),
  up: p('M10 3h4v3h3v3h3v3h2v3h-4v-2h-3v-3h-1v12h-4V10H9v3H6v2H2v-3h2V9h3V6h3z'),
  down: '<g transform="rotate(180 12 12)">'+p('M10 3h4v3h3v3h3v3h2v3h-4v-2h-3v-3h-1v12h-4V10H9v3H6v2H2v-3h2V9h3V6h3z')+'</g>',
  add: p('M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z'),
  edit: p('M16 2h3v2h2v3h-2v2h-2v2h-2v2h-2v2h-2v2H9v2H3v-6h2v-2h2V9h2V7h2V5h2V3h3z',ink)+p('M14 6l3 3-9 9-3-3z',gold)+p('M16 4l3 3-1 1-3-3z',coral),
  pause: p('M5 3h5v18H5zm9 0h5v18h-5z'),
  heart: p('M3 4h6v2h2v2h2V6h2V4h6v2h2v7h-2v2h-2v2h-2v2h-2v2h-2v2h-2v-2H9v-2H7v-2H5v-2H3v-2H1V6h2z',ink)+p('M4 6h4v2h2v2h4V8h2V6h4v2h1v4h-2v2h-2v2h-2v2h-2v2h-2v-2H9v-2H7v-2H5v-2H3V8h1z',coral)+box(5,7,3,2,'#ffd7af'),
  star: p('M10 1h4v3h2v4h6v4h-2v2h-2v3h1v5h-4v-2h-2v-1h-2v1H9v2H5v-5h1v-3H4v-2H2V8h6V4h2z',ink)+p('M11 4h2v3h2v3h5v1h-2v2h-2v4h1v2h-2v-2H9v2H7v-2h1v-4H6v-2H4v-1h5V7h2z',gold)+box(10,9,2,3,ivory),
  sun: p('M10 0h4v4h-4zm0 20h4v4h-4zM0 10h4v4H0zm20 0h4v4h-4zM3 3h3v3H3zm15 0h3v3h-3zM3 18h3v3H3zm15 0h3v3h-3z','#c58a38')+p('M9 5h6v2h2v2h2v6h-2v2h-2v2H9v-2H7v-2H5V9h2V7h2z','#df9a43')+p('M9 7h6v2h2v5h-2v2H9v-2H7V9h2z',gold)+box(9,8,4,2,ivory),
  building: p('M8 1h9v4h4v16h2v2H1v-2h2V8h5z',ink)+p('M10 3h5v4h4v14h-4v-5H9v5H5V10h5z','#ead4a6')+plus(9,3,jade)+box(6,12,2,2,jade)+box(11,12,2,2,jade)+box(16,12,2,2,jade)+box(10,17,4,4,jade),
  clock: p('M7 1h10v2h3v3h2v12h-2v3h-3v2H7v-2H4v-3H2V6h2V3h3z',ink)+p('M8 3h8v2h3v3h1v8h-2v3h-3v2H9v-2H6v-3H4V8h2V5h2z',ivory)+line('M12 6v6l5 2',jade,2.4),
  lift: box(3,2,18,21,ink)+box(5,5,14,16,'#a5c9c1')+box(11,6,2,15,jade)+p('M7 1h3v2H7zm7 0h3v2h-3z',coral),
  stairs: p('M2 17h5v-5h5V7h5V2h5v20H2z',ink)+p('M4 19h5v-5h5V9h5V4h2v16H4z',mint),
  bell: p('M10 2h4v3h3v2h2v8h3v3H2v-3h3V8h2V5h3z',ink)+p('M9 7h6v2h2v6h2v1H5v-1h2V9h2z',gold)+box(9,19,6,3,ink),
  bed: p('M2 6h3v6h3V8h5v2h7v2h2v9h-3v-3H5v3H2z',ink)+box(5,14,14,2,mint)+box(8,10,3,2,ivory),
  case: p('M8 2h8v4h4v2h2v12h-2v2H4v-2H2V8h2V6h4z',ink)+box(10,4,4,2,ivory)+box(4,8,16,11,coral)+plus(9,10,ivory),
  scope: line('M3 3v6l3 3h3l3-3V3M7 12v4l3 5h5l3-3v-5',ink,3)+line('M4 4v4l2 2m4-6v4l-2 2',mint,2)+p('M16 7h5v2h2v4h-2v2h-5v-2h-2V9h2z',ink)+box(17,9,3,3,blue),
  thermometer: p('M10 2h6v2h1v10h2v2h1v4h-2v2h-8v-2H8v-5h2z',ink)+p('M12 4h3v12h2v3h-2v1h-3v-1h-2v-2h2z',ivory)+box(13,9,2,9,coral)+box(12,17,4,2,coral),
  patch: '<g transform="rotate(-42 12 12)">'+p('M3 6h18v2h2v8h-2v2H3v-2H1V8h2z',ink)+box(3,8,18,8,'#e6a970')+box(8,8,8,8,ivory)+box(10,10,4,4,'#e3bf87')+box(4,10,2,1,ink)+box(18,13,2,1,ink)+'</g>',
  wrap: p('M7 3h9v2h3v3h2v9h-3v3h-4v2H3v-5h5v-2H5V6h2z',ink)+p('M8 5h7v2h3v7h-2v3h-4v2H5v-1h5v-4H8z',ivory)+line('M11 5v8m4-7v6M7 10h3',jade,1.5),
  cast: p('M6 2h8v11h5v2h3v5h-2v2H5v-2H3v-5h3z',ink)+p('M8 4h4v11h6v2h2v2H6v-4h2z',ivory)+line('M8 6l3 2m-4 3l4 2m0 4l3 2','#88b8b2',2),
  ice: p('M4 6h3V3h10v3h3v2h2v11h-2v2H4v-2H2V8h2z',ink)+box(4,8,16,10,blue)+box(8,5,8,2,ivory)+line('M12 9v8m-4-4h8m-7-3l6 6m0-6l-6 6',ivory,1.4),
  medicine: p('M7 1h10v5h-1v2h3v2h1v11h-2v2H6v-2H4V10h1V8h3V6H7z',ink)+box(9,3,6,2,mint)+box(7,10,10,10,'#c38b65')+box(7,12,10,6,ivory)+plus(9,11,jade),
  food: p('M3 11h18v-1h2v5h-2v3h-3v2h-3v2H9v-2H6v-2H3v-3H1v-5h2z',ink)+p('M3 12h18v2H3z',gold)+p('M5 15h14v2h-3v2H9v-2H5z',coral)+line('M7 8V6l2-2V2m4 6V6l2-2V2','#d69b58',1.8),
  water: p('M4 3h16v6h-1v7h-1v5H6v-5H5V9H4z',ink)+p('M6 5h12v4h-1v7h-1v3H8v-3H7V9H6z',ivory)+p('M7 10h10v5h-1v3H8v-3H7z',blue)+box(9,11,2,4,ivory),
  blanket: p('M4 3h16v2h2v15H4v2H2V5h2z',ink)+box(4,5,16,13,'#c0a7d6')+box(5,7,14,2,ivory)+box(5,14,14,2,ivory)+box(7,6,2,11,'#8175a6'),
  pillow: p('M3 5h3v1h12V5h3v2h1v3h-1v5h1v4h-4v-1H6v1H2v-4h1v-5H2V7h1z',ink)+p('M5 8h14v7h-2v1H7v-1H5z',ivory)+box(7,13,10,2,blue),
  ambulance: p('M1 7h12V5h6v3h2v4h2v7h-3v3h-4v-3H8v3H4v-3H1z',ink)+box(3,9,10,8,ivory)+box(14,7,4,4,blue)+box(14,13,7,4,ivory)+box(3,15,17,2,coral)+plus(5,8,coral)+box(14,3,4,2,coral),
  leaf: p('M3 13V9h3V6h5V4h6V2h5v5h-2v6h-3v4h-4v2H7l-4 4-2-2 4-4z',ink)+p('M6 12V9h4V7h6V5h3v3h-2v5h-3v3H8z',mint),
  knee: p('M5 2h8v6h5v2h2v6h-3v6h-8v-8H6v-2H4V4h1z',ink)+p('M7 4h4v6h6v4h-2v6h-4v-8H7z','#f7bd91')+plus(12,8,coral),
  arm: p('M5 2h6v3h2v8h5v-2h4v7h-3v2H8v-3H6V8H4V4h1z',ink)+p('M7 4h3v3h1v8h8v2H9v-2H8V8H7z','#f7bd91')+box(11,11,5,4,coral),
  fever: face+box(8,5,10,3,coral)+line('M17 16l5-4',ivory,3),
  head: face+spark, ache: face+plus(16,15,coral),
  wrist: p('M3 10h9V6h2V3h4v2h3v6h2v4h-3v3h-8v2H3z',ink)+p('M5 12h9V8h2V5h1v3h3v5h-2v3h-7v2H5z','#f7bd91')+box(10,11,3,6,coral),
  cough: face+line('M17 15l4 1m-4 2l3 2',jade,2),
  chill: face+line('M2 4L1 7l2 3m18-6l2 3-2 3',jade,2),
  sleep: face+line('M7 10h4m3 0h4',ink,2)+p('M17 1h6v2l-3 3h3v2h-6V6l3-3h-3z',jade),
  ankle: p('M8 2h8v12h4v2h2v5H5v-2H3v-4h4V3z',ink)+p('M10 4h4v12h5v3H6v-3h4z','#f7bd91')+plus(8,11,coral),
  cloud: p('M1 13h2V9h4V6h3V4h6v2h2v3h3v3h2v5h-2v2H3v-2H1z',ink)+p('M3 13h2v-3h4V8h2V6h4v2h2v3h3v3h1v3H3z',ivory),
  rain: line('M5 17l-2 4m9-4l-2 4m9-4l-2 4',jade,2)+p('M2 10h3V6h4V4h6v2h3v3h3v2h2v4H2z',blue),
  home: p('M10 2h4v2h3v3h3v3h3v3h-4v9h-6v-7h-3v7H5v-9H1v-3h3V7h3V4h3z'),
  check: p('M19 4h4v4h-3v3h-3v3h-3v3h-3v3H7v-3H4v-3H1v-4h4v2h3v3h2v-2h3v-3h3V7h3z'),
  hand: p('M9 1h5v9h5v2h3v7h-2v3H9v-2H7v-3H5v-3H3v-4h4v1h2z',ink)+p('M11 3h1v10h2v-1h4v2h2v4h-2v2h-8v-2H8v-3H6v-2h2v2h3z','#ffcf9f'),
  medal: p('M4 2h6l2 5 2-5h6l-5 10 3 2v5l-3 3H9l-3-3v-5l3-2z',ink)+p('M6 4h3l3 7-2 1z',coral)+p('M15 4h3l-5 8-1-2z',jade)+p('M10 13h4v1h2v4h-2v2h-4v-2H8v-4h2z',gold)
}

export function icon(name, cls = '') {
  return '<svg class="icon '+cls+'" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+(drawings[name] || drawings.case)+'</svg>'
}

const letters = {
  H: ['110011','110011','110011','111111','110011','110011','110011','110011'],
  o: ['00000','00000','01110','11011','11011','11011','11011','01110'],
  s: ['00000','00000','01111','11000','01110','00011','00011','11110'],
  p: ['00000','00000','11110','11011','11011','11011','11110','11000','11000','11000'],
  i: ['11','00','11','11','11','11','11','11'],
  t: ['0100','1100','1111','1100','1100','1100','1100','0111'],
  a: ['00000','00000','01110','00011','01111','11011','11011','01111'],
  l: ['110','110','110','110','110','110','110','011']
}
export function titleArt() {
  let x = 2, shape = ''
  for (const char of 'Hospital') {
    const rows = letters[char]
    rows.forEach((row,y) => [...row].forEach((on,i) => { if (on === '1') shape += 'M'+(x+i)+' '+(y+2)+'h1v1h-1z' }))
    x += rows[0].length + 1
  }
  const layer = (fill,stroke,width,dy) => '<path d="'+shape+'" transform="translate(0 '+dy+')" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linejoin="miter"/>'
  return '<svg class="hospital-title" viewBox="0 0 '+(x+1)+' 15" role="img" aria-label="Hospital">'+layer('#1e443c','#1e443c',2.4,1.1)+layer('#88a58a','#254d42',1.6,.38)+layer('#fff6d8','#fff6d8',.22,0)+'</svg>'
}
