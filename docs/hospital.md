# Hospital game design

## The child's route

The title screen opens onto the hospital garden. The Play button opens the doctor's card file. A new card needs a name and one of two doctor portraits. Returning players choose a card or edit its name. The in-game shift begins at the first-floor nursing station.

The doctor walks to a touched destination. Four poses per walking cycle show front, back and side views. A bell on a ward door means a patient needs help. In a ward, each occupied bed shows a request bubble and a time bar. Touch a patient for a close-up. Their picture fills the left panel, with the requested object in a thought bubble and a ring on the body part. The right panel opens with all eleven illustrated items visible on an 11-inch tablet. Drag one across to the ring or tap the item and then the body part. The ring follows the proportions of the adult or child portrait. A misplaced item can be tried again. The bag can be closed and reopened. Optional Russian voice hints complement the pictures. Touch the illustrated door at the right edge of either ward to return to its corridor.

The patient lifts a cup, drinks and lowers it when given water. A plaster sticks to the indicated joint or hand as its backing peels away. Other tools animate on the relevant body part. Finishing all steps of a case awards ten points.

## Floor plan

From left to right, each corridor has a west ward, lift, central nursing station, stairwell door and east ward. The station has a nurse, a computer, a handrail and daylight from high windows. Each ward holds two beds with call lights, a headwall, a bedside cabinet and curtains. The mini-map at the upper right shows the doctor, five department emblems and the lift car's current position.

| Floor | Department | West / east ward | Typical calls |
| --- | --- | --- | --- |
| 1 | Reception and observation | 101 Осмотр / 102 Наблюдение | Ambulance arrivals and departures, scrapes on the knee, elbow or hand |
| 2 | General medicine | 201 Ласточка / 202 Облако | Fever, headache, cough, thirst and chills |
| 3 | Orthopedics | 301 Клён / 302 Дуб | Arm cast, wrist dressing and ankle care |
| 4 | Surgery | 401 Ромашка / 402 Лилия | Leg fracture or shoulder pain |
| 5 | Pediatrics and rehabilitation | 501 Детская палата / 502 Восстановление | Children's coughs, fever, minor scrapes and comfort requests in 501. Adult meals, drinks and rest in 502 |

Each floor has its own corridor, ward illustration and animated station nurse. Department details include reception seating, medicine cabinets, orthopedic models, surgical lights, a children's ward and a rehabilitation garden. The floor plan adapts patient wings around a central nursing station at Golisano Children's Hospital and the separation between arrival, emergency-vehicle access and inpatient units at Children's National. The five floors and two-bed rooms are a game design. [Golisano sixth-floor plan](https://www.rochester.edu/giving/new-golisano-building/modules/virtualtour/downloads/urmc-gchas-floor6.pdf) · [Children's National wayfinding guide](https://www.childrensnational.org/plan-your-visit/hospital-map)

The welcome desk, window light and room-based nursing welcome draw on CHOP's patient guide. Inpatient rooms and the nursing station can also be viewed in Cincinnati Children's virtual tour. [CHOP inpatient visit](https://www.chop.edu/philadelphia-campus-visit/your-childs-inpatient-visit) · [Cincinnati Children's tour](https://protontour.cincinnatichildrens.org/vr_tour.html?tour=cbdi_inpatient_tour)

## Illustrated cases

| Patient request | Play sequence |
| --- | --- |
| Scraped knee | Adhesive plaster |
| Scraped elbow | Adhesive plaster at the elbow |
| Scratched hand | Adhesive plaster at the hand |
| Feeling hot | Thermometer → water |
| Hunger | Bowl of soup |
| Injured arm | Cast |
| Fractured leg | Cast at the shin |
| Headache | Cool compress |
| Cough | Stethoscope → water |
| Thirst | Water |
| Sore wrist | Bandage |
| Feeling cold | Thermometer → blanket |
| Aching shoulder | Bring the patient's pain medicine |
| Tiredness | Pillow |
| Bruised ankle | Cool compress → bandage |

## Time, transport and scoring

The simulation runs for 300 seconds of active play. Two in-game minutes pass each second. The digital and analog clocks, moving sun, cloud cover, brief rain and evening light tell the story of a day. Pausing or leaving the browser stops the active clock. The names, finished-shift count and best score are saved locally. Reopening the game starts at the card file via Play.

The shift opens with four incoming patients. They visit reception, medicine, pediatrics and surgery in that order. Each arrival reserves a suitable bed before the ambulance appears and starts its care timer upon reaching the bed. The first patient gets 105 seconds and subsequent patients get 63–95 seconds. After 22 seconds the scheduler can reserve another admission every 13–19 seconds. It shuffles fifteen requests and allows up to seven booked, arriving or waiting patients across twenty beds. Adults use an eligible unit and children use the pediatric ward. Drinking takes 2.4 seconds, a plaster takes 1.9 seconds and another tool takes 1.55 seconds. Starting a correct action before expiry protects that action. An examination gives at least twelve seconds to choose the next item.

The stairwell connects adjacent floors in 3.2 seconds. A side window shows the doctor walking up or down. Calling an empty lift takes 0.4 seconds per floor to reach the doctor. Boarding and exiting take one second each. The ride takes 1.2 seconds plus 0.52 seconds per floor. The car moves on the mini-map and its destination is labeled with the department name. A crew waits for a doctor already riding. A cross-floor stretcher journey reserves the lift from its approach until the crew has exited. A first-floor-only journey leaves the lift available.

Two or three orderlies take each patient from the ambulance to the hospital entrance, through the lift when needed, and through their ward to the reserved bed. The same patient appears on the pillow under a white sheet throughout the trip. The first admission reaches room 101 after 9.4 seconds. When a request expires, treatment closes immediately. Departing patients take priority over new admissions after the active trip finishes. Their crew takes them from the ward to the first-floor ambulance and the vehicle drives away. Other patients can still be helped. The hallway inset shows the bay on the side opposite the doctor. The reception control opens a full view of the vehicle and its ramp.

At 18:00 the shift ends. The results count helped and transferred patients separately, and the doctor can start another shift. Unfinished open requests at shift end are handed over to the next shift and excluded from both counts.
