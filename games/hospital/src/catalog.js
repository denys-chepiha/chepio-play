export const floors = [
  { name: 'Приёмное отделение', icon: 'ambulance', color: '#b7e5cd', wing: ['Осмотр', 'Наблюдение'] },
  { name: 'Терапия', icon: 'scope', color: '#addbea', wing: ['Ласточка', 'Облако'] },
  { name: 'Ортопедия', icon: 'wrap', color: '#f4c392', wing: ['Клён', 'Дуб'] },
  { name: 'Хирургия', icon: 'case', color: '#d6c6ea', wing: ['Ромашка', 'Лилия'] },
  { name: 'Восстановление', icon: 'leaf', color: '#d4e5a2', wing: ['Сад', 'Солнце'] }
]

export const tools = {
  scope: 'Послушать стетоскопом', thermometer: 'Измерить температуру',
  patch: 'Наклеить пластырь', wrap: 'Наложить повязку', cast: 'Наложить гипс',
  ice: 'Приложить прохладный компресс', medicine: 'Дать лекарство от боли',
  food: 'Покормить', water: 'Дать воды', blanket: 'Укрыть одеялом', pillow: 'Поправить подушку'
}

export const cases = [
  { id: 'knee', name: 'Ссадина на колене', wish: 'У меня ссадина на колене.', symptom: 'knee', spot: [52, 77], steps: ['patch'] },
  { id: 'fever', name: 'Жарко', wish: 'Потрогай мой лоб. Мне жарко!', symptom: 'fever', spot: [52, 20], steps: ['thermometer', 'water'] },
  { id: 'hungry', name: 'Хочется есть', wish: 'Я проголодался. Можно мне суп?', symptom: 'food', spot: [49, 58], steps: ['food'] },
  { id: 'arm', name: 'Болит рука', wish: 'Моей руке нужен гипс.', symptom: 'arm', spot: [74, 54], steps: ['cast'] },
  { id: 'head', name: 'Болит голова', wish: 'У меня болит голова.', symptom: 'head', spot: [53, 24], steps: ['ice'] },
  { id: 'cough', name: 'Кашель', wish: 'Я кашляю. Послушай, как я дышу.', symptom: 'cough', spot: [53, 41], steps: ['scope', 'water'] },
  { id: 'thirst', name: 'Хочется пить', wish: 'Очень хочется воды!', symptom: 'water', spot: [53, 31], steps: ['water'] },
  { id: 'wrist', name: 'Болит запястье', wish: 'Помоги перевязать запястье.', symptom: 'wrist', spot: [74, 59], steps: ['wrap'] },
  { id: 'chill', name: 'Холодно', wish: 'Я замёрз. Укрой меня, пожалуйста.', symptom: 'chill', spot: [45, 50], steps: ['thermometer', 'blanket'] },
  { id: 'ache', name: 'Ноет плечо', wish: 'Плечо ноет. Принеси моё лекарство.', symptom: 'ache', spot: [70, 38], steps: ['medicine'] },
  { id: 'tired', name: 'Хочется отдохнуть', wish: 'Хочу прилечь на мягкую подушку.', symptom: 'sleep', spot: [53, 23], steps: ['pillow'] },
  { id: 'ankle', name: 'Ушиб лодыжки', wish: 'Я ушиб ногу. Она болит вот тут.', symptom: 'ankle', spot: [44, 87], steps: ['ice', 'wrap'] },
  { id: 'elbow', name: 'Ссадина на локте', wish: 'Вот мой локоть. Наклей сюда пластырь!', symptom: 'arm', spot: [78, 55], steps: ['patch'] },
  { id: 'scrape', name: 'Царапина на кисти', wish: 'На руке царапина. Поможешь с пластырем?', symptom: 'wrist', spot: [80, 63], steps: ['patch'] }
]

export const actors = ['doctor-rose', 'doctor-leo', 'nurse', 'patient-mint', 'patient-lilac', 'patient-gold', 'patient-coral', 'patient-sage']
export const wardsByCase = {
  knee: [0,2], fever: [0,1], hungry: [1,4], arm: [2,3], head: [0,1], cough: [0,1],
  thirst: [1,3,4], wrist: [2,3], chill: [1,3], ache: [2,3], tired: [3,4], ankle: [2,4], elbow:[0,2], scrape:[0,2]
}
export const floorScenes=['hall-lobby','hall-medicine','hall-ortho','hall-surgery','hall-rehab']
export const bodySites={
  mouth:{label:'Рот',x:56,y:31}, forehead:{label:'Лоб',x:53,y:17}, chest:{label:'Грудь',x:51,y:45},
  knee:{label:'Колено',x:43,y:82}, elbow:{label:'Локоть',x:79,y:54}, hand:{label:'Кисть',x:80,y:62},
  wrist:{label:'Запястье',x:78,y:60}, ankle:{label:'Лодыжка',x:45,y:89}, arm:{label:'Рука',x:76,y:53},
  torso:{label:'Туловище',x:50,y:57}, head:{label:'Голова',x:52,y:23}
}
export function careSite(patient) {
  const c=cases[patient.condition], tool=c.steps[patient.step]
  if(['water','food','medicine'].includes(tool))return 'mouth'
  if(tool==='thermometer')return 'forehead'
  if(tool==='scope')return 'chest'
  if(tool==='blanket')return 'torso'
  if(tool==='pillow')return 'head'
  return ({knee:'knee',elbow:'elbow',scrape:'hand',arm:'arm',head:'forehead',wrist:'wrist',ankle:'ankle'})[c.id]
}
export const actorImage = index => './art/' + actors[index] + '.webp'
export const roomNumber = (floor, room) => String(floor + 1) + '0' + (room + 1)
