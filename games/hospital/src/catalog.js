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
  { id: 'ankle', name: 'Ушиб лодыжки', wish: 'Я ушиб ногу. Она болит вот тут.', symptom: 'ankle', spot: [44, 87], steps: ['ice', 'wrap'] }
]

export const actors = ['doctor-rose', 'doctor-leo', 'nurse', 'patient-mint', 'patient-lilac', 'patient-gold', 'patient-coral', 'patient-sage']
export const wardsByCase = {
  knee: [0,2], fever: [0,1], hungry: [1,4], arm: [2,3], head: [0,1], cough: [0,1],
  thirst: [1,3,4], wrist: [2,3], chill: [1,3], ache: [2,3], tired: [3,4], ankle: [2,4]
}
export const actorImage = index => './art/' + actors[index] + '.webp'
export const roomNumber = (floor, room) => String(floor + 1) + '0' + (room + 1)
