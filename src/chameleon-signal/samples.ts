// The short notes at the top of /chameleon-signal/obsidian/. All people in them are invented.
export interface Sample { id: string; tab: string; lang: string; title: string; body: string[] }

export const SAMPLES: Sample[] = [
  {
    id: 'bees', tab: 'Moving the bees', lang: 'en', title: 'Moving the bees', body: [
      'We are moving the bees on Saturday, before the lavender opens. Theo says the hive is heavier than it looks, so two people carry it and one person walks ahead with the lamp.',
      'Sara found a better spot behind the orchard. The orchard gets the morning sun, and the wall keeps the wind off the hive. The bees will need water there, so Theo is bringing the old stone trough.',
      'If it rains, we wait. Wet bees are angry bees. Close the hive after dark, and open it again in the orchard at first light. Sara wants a photo of the lavender.',
    ],
  },
  {
    id: 'meeting', tab: 'Spring newsletter', lang: 'en', title: 'Spring newsletter', body: [
      'The draft is nearly there. Mina wants a shorter opening, and Joon will send photos by Friday.',
      'The budget is still open. The printer takes most of it, so Joon will ask the printer for a second quote. If the budget stays the same, we cut two pages from the draft.',
      'Mina picks the photos on Monday. I check the draft against the budget, and then it goes to the printer.',
    ],
  },
  {
    id: 'garden', tab: '봄 텃밭', lang: 'ko', title: '봄 텃밭', body: [
      '이번 주말에 텃밭을 연다. 민아가 상추 모종을 가져오고, 준호는 퇴비를 섞는다. 텃밭은 작년보다 두 줄 넓다.',
      '루꼴라는 그늘에서도 잘 자란다. 루꼴라를 담장 옆에 심고, 상추는 햇빛이 드는 앞줄에 심는다. 퇴비가 모자라면 민아에게 부탁한다.',
      '물은 아침에 준다. 상추에 물이 고이면 잎이 무른다. 준호가 물뿌리개를 챙기고, 민아는 텃밭에 이름표를 꽂는다.',
    ],
  },
];
/** How many words the sentence at the top has room for. The plugin finds up to eight. */
export const ROOM = 6;
