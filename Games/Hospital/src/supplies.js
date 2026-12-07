const supplies = {
  scope: 'Стетоскоп', thermometer: 'Градусник', patch: 'Пластырь', wrap: 'Бинт',
  cast: 'Гипс', ice: 'Компресс', medicine: 'Лекарство', food: 'Суп',
  water: 'Вода', blanket: 'Одеяло', pillow: 'Подушка', bag: 'Сумка'
}

export function supplyPicture(id) {
  const index = Object.keys(supplies).indexOf(id)
  return '<span class="supply-picture" aria-hidden="true" style="background-position:' +
    (index % 4 * 100 / 3) + '% ' + (Math.floor(index / 4) * 50) + '%"></span>'
}

export const supplyName = id => supplies[id]
