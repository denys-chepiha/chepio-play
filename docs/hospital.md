# Hospital game design

## The child's route

The title screen opens onto the hospital garden. The Play button opens the doctor's card file. A new card needs a name and one of two doctor portraits. Returning players choose a card or edit its name. The in-game shift begins at the first-floor nursing station.

The doctor walks to a touched destination. Four poses per walking cycle show front, back and side views. A bell on a ward door means a patient needs help. In a ward, each occupied bed shows a request bubble and a time bar. Touch a patient for a close-up. The thought bubble shows the requested object, a ring marks the place to use it, and the bag at the top opens a drawer of eleven tools. Drag a tool onto the ring. A misplaced item returns to the bag and can be tried again. Children can also select an item and touch the target as two separate actions. Optional Russian voice hints complement the pictures.

The patient lifts a cup, drinks and lowers it when given water. A plaster sticks to the indicated joint or hand as its backing peels away. Other tools animate on the relevant body part. Finishing all steps of a case awards ten points.

## Floor plan

The player recognizes the same left-to-right sequence on each floor: west ward, lift, central nursing station, stairwell door and east ward. The station has a nurse, a computer, a handrail and daylight from high windows. Each ward holds two beds with call lights, a headwall, a bedside cabinet and curtains. Floor emblems, ward numbers and department colors support wayfinding.

| Floor | Department | West / east ward | Typical calls |
| --- | --- | --- | --- |
| 1 | Reception and observation | 101 Осмотр / 102 Наблюдение | First examinations, knee scrape, fever or headache. The reception control opens the ambulance bay. |
| 2 | General medicine | 201 Ласточка / 202 Облако | Temperature, cough, thirst, food and warmth |
| 3 | Orthopedics | 301 Клён / 302 Дуб | Sore arm, wrist, shoulder and ankle |
| 4 | Surgery and recovery | 401 Ромашка / 402 Лилия | Cast or dressing, post-operative comfort, rest. A scheduled stretcher occasionally reserves the lift for surgery. |
| 5 | Rehabilitation | 501 Сад / 502 Солнце | Food, water, rest and recovery from an ankle bruise |

Each floor has its own corridor, ward illustration and animated station nurse. Department details include reception seating, medicine cabinets, orthopedic models, surgical lights and a rehabilitation garden. The floor plan adapts patient wings around a central nursing station at Golisano Children's Hospital and the separation between arrival, emergency-vehicle access and inpatient units at Children's National. The five floors and two-bed rooms are a game design. [Golisano sixth-floor plan](https://www.rochester.edu/giving/new-golisano-building/modules/virtualtour/downloads/urmc-gchas-floor6.pdf) · [Children's National wayfinding guide](https://www.childrensnational.org/plan-your-visit/hospital-map)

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

The first request allows 105 seconds. Other patients wait 63–95 seconds. A new call is attempted every 13–19 seconds after the first 15 seconds, with a maximum of seven active calls across twenty beds. The case deck shuffles all fourteen requests. The scheduler prefers the corresponding department and keeps occupied and transferring beds reserved. Drinking takes 2.4 seconds, a plaster takes 1.9 seconds and another tool takes 1.55 seconds. Starting a correct action before expiry protects that action. An examination gives at least twelve seconds to choose the next item.

The stairwell connects adjacent floors in 3.2 seconds. A lift journey takes 1.4 seconds plus 0.48 seconds per floor. Transfer and surgery traffic wait until a doctor already in the lift has arrived. An expired request closes immediately and enters a FIFO transport queue. A stretcher goes to the lift, arrives at reception and meets the ambulance. The first eight seconds reserve the lift. The ambulance drives away by the end of the thirteen-second sequence. Other patients can still be helped during this time.

Two or three walking orderlies accompany a transfer. The gurney travels behind the doctor. An inset on the side opposite the doctor shows the ambulance approach, open its doors, receive the patient and leave. The first-floor reception button opens a full view of the ambulance bay.

At 18:00 the shift ends. The results count helped and transferred patients separately, and the doctor can start another shift. Unfinished open requests at shift end are handed over to the next shift and excluded from both counts.
