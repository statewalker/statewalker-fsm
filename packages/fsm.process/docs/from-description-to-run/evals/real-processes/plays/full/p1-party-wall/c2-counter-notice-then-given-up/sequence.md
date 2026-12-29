```mermaid
sequenceDiagram
  participant P as Process
  participant Owner_of_the_house as Owner of the house
  participant Neighbour_on_the_other_side_of_the_wall as Neighbour on the other side of the wall
  participant Surveyor_appointed_together as Surveyor appointed together
  participant somebody_not_in_the_list as somebody not in the list
  Note over P: 2027-04-06 09:00
  P->>Owner_of_the_house: Plan the building work, in England or Wales. You must tell your neighbours about building on or at the boundar
  Note over P: 2027-04-06 10:00
  Owner_of_the_house->>P: Here are the details for the written notice. {"kind":"partyWall","work":"Knock down and rebuild, at the same h
  P->>Owner_of_the_house: Give notice in writing to each of Neighbour on the other side of the wall, saying what you plan on doing: Knoc
  Note over P: 2027-04-06 11:00
  Owner_of_the_house->>P: I have given my neighbour the written notice today, 6 April 2027, for a start on 2 August 2027, asking them to
  P->>Neighbour_on_the_other_side_of_the_wall: Neighbour on the other side of the wall: on 2027-04-06 Owner of the semi-detached house in Cardiff gave you no
  Note over P: 2027-04-10 11:00
  Neighbour_on_the_other_side_of_the_wall->>P: Make the wall 40 cm taller along the 5 m by my terrace at the same time. The wall is sound, so I will not pay 
  P->>Owner_of_the_house: Neighbour on the other side of the wall served a counter notice for additional works: Make the wall 40 cm tall
  Note over P: 2027-04-15 11:00
  Owner_of_the_house->>P: I do not consent. I will only do the extra height if you pay for it, and you must also pay half of the rest, b
  P->>Owner_of_the_house: You and Neighbour on the other side of the wall do not agree. The work: Knock down and rebuild, at the same he
  Note over P: 2027-04-16 11:00
  Owner_of_the_house->>P: I propose that my neighbour and I appoint one surveyor together. {"surveyor":"Surveyor appointed together"}
  P->>Neighbour_on_the_other_side_of_the_wall: Neighbour on the other side of the wall: Owner of the semi-detached house in Cardiff appointed Surveyor appoin
  Note over P: 2027-04-18 11:00
  Neighbour_on_the_other_side_of_the_wall->>P: I will appoint my own. {"answer":"ownSurveyor"}
  P->>Neighbour_on_the_other_side_of_the_wall: Neighbour on the other side of the wall: Owner of the semi-detached house in Cardiff appointed Surveyor appoin
  Note over P: 2027-04-19 11:00
  Neighbour_on_the_other_side_of_the_wall->>P: I agree to one surveyor together and will join in appointing the one proposed. {"answer":"sameSurveyor"}
  P->>Surveyor_appointed_together: Surveyor appointed together: make the party wall award. The work: Knock down and rebuild, at the same height o
  Note over P: 2027-04-22 10:00
  Neighbour_on_the_other_side_of_the_wall->>P: (unasked) To the owner: I have thought again about the surveyor. I have not appointed anybody. One surveyor fo
  Note over P: 2027-05-03 11:00
  Surveyor_appointed_together->>P: Here is my award to both of you: the wall is to be rebuilt from 2 August 2027, 40 cm taller along 5 m by the t
  P->>Owner_of_the_house: Owner of the semi-detached house in Cardiff: the award of 2027-05-03 says: The work may go on only as this awa
  P->>Neighbour_on_the_other_side_of_the_wall: Neighbour on the other side of the wall: the award of 2027-05-03 says: The work may go on only as this award s
  Note over P: 2027-05-05 11:00
  Neighbour_on_the_other_side_of_the_wall->>P: I accept the award. "decline"
  Note over P: 2027-05-06 11:00
  Owner_of_the_house->>P: This is unfair, I am going to appeal. {"grounds":"This is unfair, I am going to appeal."}
  P->>somebody_not_in_the_list: Appeal against the award: The work may go on only as this award says, not as planned. Work: Rebuild the wall, 
  Note over P: 2027-05-06 12:00
  somebody_not_in_the_list->>P: The court upholds the award as it stands. {"decision":"uphold","terms":"The grounds given do not show a reason
  P->>Owner_of_the_house: The work is not allowed as you planned it: Knock down and rebuild, at the same height of 1.5 m, the leaning 12
  Note over P: 2027-05-11 11:00
  Owner_of_the_house->>P: I have changed my mind. I will not appeal, and I am giving up the whole work. The wall stays as it is. {"choic
  Note over P: ends notAllowedAsPlanned
```
