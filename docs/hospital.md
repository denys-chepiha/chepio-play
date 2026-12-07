# Hospital game design

## The child's route

The title screen opens onto the hospital garden. The Play button opens the doctor's card file. A new card needs a name and one of two doctor portraits. Returning players choose a card or edit its name. The in-game shift begins at the first-floor nursing station.

The doctor walks to a touched destination. A bell on a ward door means a patient needs help. Inside a room, each occupied bed displays a symptom picture and a remaining-time bar. Touching a patient opens a larger view of the affected area. The thought bubble pairs a symptom with a tool. Three illustrated choices are available at a time. A correct choice places the tool on the patient, a wrong choice highlights the requested tool, and a completed visit earns ten stars. Voice hints use the browser's Russian speech service when available. Every action can be completed using pictures and touch.

## Floor plan

The player recognizes the same left-to-right sequence on each floor: west ward, lift, central nursing station, stairwell door and east ward. The station has a nurse, a computer, a handrail and daylight from high windows. Each ward holds two beds with call lights, a headwall, a bedside cabinet and curtains. Floor emblems, ward numbers and department colors support wayfinding.

| Floor | Department | West / east ward | Typical calls |
| --- | --- | --- | --- |
| 1 | Reception and observation | 101 Осмотр / 102 Наблюдение | First examinations, knee scrape, fever or headache. The reception control opens the ambulance bay. |
| 2 | General medicine | 201 Ласточка / 202 Облако | Temperature, cough, thirst, food and warmth |
| 3 | Orthopedics | 301 Клён / 302 Дуб | Sore arm, wrist, shoulder and ankle |
| 4 | Surgery and recovery | 401 Ромашка / 402 Лилия | Cast or dressing, post-operative comfort, rest. A scheduled stretcher occasionally reserves the lift for surgery. |
| 5 | Rehabilitation | 501 Сад / 502 Солнце | Food, water, rest and recovery from an ankle bruise |

The floor plan adapts patient wings around a central nurse station at Golisano Children's Hospital and the separation between arrival, emergency vehicle access and inpatient units at Children's National. The five floors and two-bed rooms are a game design. [Golisano sixth-floor plan](https://www.rochester.edu/giving/new-golisano-building/modules/virtualtour/downloads/urmc-gchas-floor6.pdf) · [Children's National wayfinding guide](https://www.childrensnational.org/plan-your-visit/hospital-map)

The welcome desk, window light and room-based nursing welcome draw on CHOP's patient guide. Inpatient rooms and the nursing station can also be viewed in Cincinnati Children's virtual tour. [CHOP inpatient visit](https://www.chop.edu/philadelphia-campus-visit/your-childs-inpatient-visit) · [Cincinnati Children's tour](https://protontour.cincinnatichildrens.org/vr_tour.html?tour=cbdi_inpatient_tour)

## Illustrated cases

| Patient request | Play sequence |
| --- | --- |
| Scraped knee | Adhesive plaster |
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

The first request allows 105 seconds. Other patients wait 63–95 seconds. A new call is attempted every 13–19 seconds after the first 15 seconds, with a maximum of seven active calls across twenty beds. The case deck shuffles all twelve requests. The scheduler prefers the corresponding department and keeps occupied and transferring beds reserved. Treatment lasts 1.25 seconds per action. Starting a correct action before expiry protects the current action. An examination gives at least twelve seconds to choose the next item.

The stairwell connects adjacent floors in 3.2 seconds. A lift journey takes 1.4 seconds plus 0.48 seconds per floor. Transfer and surgery traffic wait until a doctor already in the lift has arrived. An expired request closes immediately and enters a FIFO transport queue. A stretcher goes to the lift, arrives at reception and meets the ambulance. The first eight seconds reserve the lift. The ambulance drives away by the end of the thirteen-second sequence. Other patients can still be helped during this time.

Each completed case awards ten points once. At 18:00 the shift ends, the results count helped and transferred patients separately, and the doctor can start another shift. Unfinished open requests at shift end are handed over to the next shift and excluded from both counts.
