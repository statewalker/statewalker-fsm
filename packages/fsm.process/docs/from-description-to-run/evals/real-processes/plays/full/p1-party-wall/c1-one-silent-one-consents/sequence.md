```mermaid
sequenceDiagram
  participant P as Process
  participant Owner_of_number_14 as Owner of number 14
  participant Neighbour_on_the_left as Neighbour on the left
  participant Neighbour_on_the_right as Neighbour on the right
  participant Surveyor_of_the_owner as Surveyor of the owner
  Note over P: 2027-03-01 09:00
  P->>Owner_of_number_14: Plan the building work, in England or Wales. You must tell your neighbours about building on or at the boundar
  Note over P: 2027-03-01 10:00
  Owner_of_number_14->>P: Here are the details of my loft conversion and the start date, so that written notice can go to both neighbour
  P->>Owner_of_number_14: Give notice in writing to each of Neighbour on the left, Neighbour on the right, saying what you plan on doing
  Note over P: 2027-03-01 11:00
  Owner_of_number_14->>P: I have given written notice to both neighbours today, with a planned start of 14 June 2027. {"noticeDate":"202
  P->>Neighbour_on_the_left: Neighbour on the left: on 2027-03-01 Owner of number 14 gave you notice of building work from 2027-06-14: Loft
  P->>Neighbour_on_the_right: Neighbour on the right: on 2027-03-01 Owner of number 14 gave you notice of building work from 2027-06-14: Lof
  Note over P: 2027-03-10 11:00
  Neighbour_on_the_right->>P: I consent to the works as described. {"answer":"consent","addedWorks":"none"}
  Note over P: 2027-03-15 11:00
  P->>Owner_of_number_14: You and Neighbour on the left do not agree. The work: Loft conversion at number 14, a mid-terrace house in Lee
  Note over P: 2027-03-17 11:00
  Owner_of_number_14->>P: We have no agreement, so I am appointing my own surveyor, and I offer the neighbour on the left the choice of 
  P->>Neighbour_on_the_left: Neighbour on the left: Owner of number 14 appointed Surveyor of the owner and asks you to appoint the same sur
  Note over P: 2027-03-19 11:00
  Neighbour_on_the_left->>P: I want nothing to do with this and I will not appoint anybody. "decline"
  P->>Owner_of_number_14: Neighbour on the left has not appointed a surveyor. Appoint one on their behalf, it cannot be you, nor Surveyo
  Note over P: 2027-03-20 11:00
  Owner_of_number_14->>P: As the neighbour on the left will not appoint anybody, I am appointing a second surveyor on their behalf. {"su
  P->>Surveyor_of_the_owner: Surveyor of the owner and Surveyor for the neighbour on the left: select a third surveyor, who decides any poi
  Note over P: 2027-03-20 12:00
  Surveyor_of_the_owner->>P: The other surveyor and I have selected a third surveyor to decide any point we cannot agree. {"third":"Third s
  P->>Surveyor_of_the_owner: Surveyor of the owner and Surveyor for the neighbour on the left: make the party wall award. The work: Loft co
  Note over P: 2027-03-25 12:00
  Surveyor_of_the_owner->>P: Working from the drawings, I propose these terms for the award: the beams and the taller walls as planned, sta
  P->>Owner_of_number_14: Owner of number 14: the award of 2027-03-25 says: The work may go on as planned. Work: Cut holes for two steel
  P->>Neighbour_on_the_left: Neighbour on the left: the award of 2027-03-25 says: The work may go on as planned. Work: Cut holes for two st
  Note over P: 2027-03-29 12:00
  Owner_of_number_14->>P: I accept the award and will not appeal. "decline"
  Note over P: 2027-04-08 12:00
  P->>Owner_of_number_14: Start the work: Loft conversion at number 14, a mid-terrace house in Leeds: cutting holes for two steel beams 
  Note over P: 2027-04-08 13:00
  Owner_of_number_14->>P: I will start the work on 14 June 2027 as planned, and workmen will need to go into both neighbours' lofts. {"a
  P->>Owner_of_number_14: Own side: carry out this part of the work: Loft conversion at number 14, a mid-terrace house in Leeds: cutting
  P->>Owner_of_number_14: Give Neighbour on the left 14 days' notice that surveyors and workmen need access during usual working hours, 
  P->>Owner_of_number_14: Give Neighbour on the right 14 days' notice that surveyors and workmen need access during usual working hours,
  Note over P: 2027-05-24 13:00
  Owner_of_number_14->>P: I have given both neighbours written notice that workmen need to come in from 14 June 2027. {"accessReason":"W
  Owner_of_number_14->>P: I have given the neighbour on the right written notice that workmen need to come in from 14 June. {"accessReas
  Note over P: 2027-06-07 13:00
  P->>Neighbour_on_the_left: Neighbour on the left: surveyors and workmen need access to your property during usual working hours: Workmen 
  P->>Neighbour_on_the_right: Neighbour on the right: surveyors and workmen need access to your property during usual working hours: Workmen
  Note over P: 2027-06-08 13:00
  Neighbour_on_the_right->>P: Yes, I agree to let the surveyors and workmen into my loft. {"choice":"allow"}
  P->>Owner_of_number_14: Neighbour on the right: carry out this part of the work: Loft conversion at number 14, a mid-terrace house in 
  Note over P: 2027-06-08 14:00
  Owner_of_number_14->>P: The work goes ahead as planned, with no changes. {"choice":"finished"}
  Note over P: 2027-06-10 13:00
  Neighbour_on_the_left->>P: The workmen may come in during usual working hours. {"choice":"allow"}
  P->>Owner_of_number_14: Neighbour on the left: carry out this part of the work: Loft conversion at number 14, a mid-terrace house in L
  Note over P: 2027-06-10 14:00
  Owner_of_number_14->>P: The work goes ahead as planned, with no changes. {"choice":"finished"}
  Note over P: 2027-06-28 17:00
  Neighbour_on_the_left->>P: (unasked) To the owner: since the beam went in there is a long crack in my bedroom plaster, on the shared wall
  Note over P: 2027-07-05 10:00
  Owner_of_number_14->>P: The building work is finished, without unnecessary inconvenience and with the neighbours' property protected. 
  P->>Neighbour_on_the_left: Neighbour on the left: the building work has ended or stopped: Loft conversion at number 14, a mid-terrace hou
  P->>Neighbour_on_the_right: Neighbour on the right: the building work has ended or stopped: Loft conversion at number 14, a mid-terrace ho
  Note over P: 2027-07-05 11:00
  Neighbour_on_the_left->>P: Yes, since the beam went in there has been a long crack in my bedroom plaster on the shared wall, which was no
  Neighbour_on_the_right->>P: No, the work has not damaged my property. "decline"
  P->>Owner_of_number_14: Neighbour on the left claims damage from the work: Since the beam went in there is a long crack in my bedroom 
  Note over P: 2027-07-06 11:00
  Owner_of_number_14->>P: I accept the claim and will have the crack repaired at my own cost. {"choice":"accept"}
  P->>Owner_of_number_14: Fix or pay Neighbour on the left for the damage: Since the beam went in there is a long crack in my bedroom pl
  Note over P: 2027-07-09 11:00
  Owner_of_number_14->>P: The repair to the crack in the left neighbour's bedroom plaster is finished, at my own cost. {"remedy":"I had 
  P->>Neighbour_on_the_left: Neighbour on the left: the owner says the damage is made good: I had the crack in the neighbour on the left's 
  Note over P: 2027-07-09 12:00
  Neighbour_on_the_left->>P: The crack has been repaired properly. {"choice":"settled"}
  Note over P: ends done
```
