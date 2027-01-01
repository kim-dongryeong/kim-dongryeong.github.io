// Sample notes of /chameleon-signal/obsidian/. The novel is in the public domain (Project Gutenberg, no. 1342); the people in the other notes are invented.
export interface Note { title: string; rows: string[]; body: string[] }
export interface LongNote extends Note { id: string; tab: string; lang: string }

export const HERO: Note = {
  "title": "Spring newsletter",
  "rows": [
    "Mina | Joon",
    "Friday | June",
    "budget | price | quote"
  ],
  "body": [
    "The draft is nearly there. Mina wants a shorter opening, and Joon will send photos by Friday.",
    "The budget is still open. Printing takes most of it, so Joon will ask for a second quote before Friday. If the price is higher than last year, we cut two pages.",
    "We are printing one long story instead of four small ones. If readers miss the old format, we can switch back in June.",
    "Mina sends the next draft on Friday. I check it against the budget, and the final draft goes to print."
  ]
};

export const LONG: LongNote[] = [
  {
    "id": "novel",
    "tab": "A novel",
    "lang": "en",
    "title": "Pride and Prejudice, chapter 1",
    "rows": [
      "Bennet",
      "Bingley | Netherfield",
      "daughter | girls | Lizzy | Jane | Lydia",
      "fortune | single | married | marrying"
    ],
    "body": [
      "It is a truth universally acknowledged, that a single man in possession of a good fortune must be in want of a wife.",
      "However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered as the rightful property of some one or other of their daughters.",
      "“My dear Mr. Bennet,” said his lady to him one day, “have you heard that Netherfield Park is let at last?”",
      "Mr. Bennet replied that he had not.",
      "“But it is,” returned she; “for Mrs. Long has just been here, and she told me all about it.”",
      "Mr. Bennet made no answer.",
      "“Do not you want to know who has taken it?” cried his wife, impatiently.",
      "“You want to tell me, and I have no objection to hearing it.”",
      "This was invitation enough.",
      "“Why, my dear, you must know, Mrs. Long says that Netherfield is taken by a young man of large fortune from the north of England; that he came down on Monday in a chaise and four to see the place, and was so much delighted with it that he agreed with Mr. Morris immediately; that he is to take possession before Michaelmas, and some of his servants are to be in the house by the end of next week.”",
      "“What is his name?”",
      "“Bingley.”",
      "“Is he married or single?”",
      "“Oh, single, my dear, to be sure! A single man of large fortune; four or five thousand a year. What a fine thing for our girls!”",
      "“How so? how can it affect them?”",
      "“My dear Mr. Bennet,” replied his wife, “how can you be so tiresome? You must know that I am thinking of his marrying one of them.”",
      "“Is that his design in settling here?”",
      "“Design? Nonsense, how can you talk so! But it is very likely that he may fall in love with one of them, and therefore you must visit him as soon as he comes.”",
      "“I see no occasion for that. You and the girls may go—or you may send them by themselves, which perhaps will be still better; for as you are as handsome as any of them, Mr. Bingley might like you the best of the party.”",
      "“My dear, you flatter me. I certainly have had my share of beauty, but I do not pretend to be anything extraordinary now. When a woman has five grown-up daughters, she ought to give over thinking of her own beauty.”",
      "“In such cases, a woman has not often much beauty to think of.”",
      "“But, my dear, you must indeed go and see Mr. Bingley when he comes into the neighbourhood.”",
      "“It is more than I engage for, I assure you.”",
      "“But consider your daughters. Only think what an establishment it would be for one of them. Sir William and Lady Lucas are determined to go, merely on that account; for in general, you know, they visit no new comers. Indeed you must go, for it will be impossible for us to visit him, if you do not.”",
      "“You are over scrupulous, surely. I dare say Mr. Bingley will be very glad to see you; and I will send a few lines by you to assure him of my hearty consent to his marrying whichever he chooses of the girls—though I must throw in a good word for my little Lizzy.”",
      "“I desire you will do no such thing. Lizzy is not a bit better than the others: and I am sure she is not half so handsome as Jane, nor half so good-humoured as Lydia. But you are always giving her the preference.”",
      "“They have none of them much to recommend them,” replied he: “they are all silly and ignorant like other girls; but Lizzy has something more of quickness than her sisters.”",
      "“Mr. Bennet, how can you abuse your own children in such a way? You take delight in vexing me. You have no compassion on my poor nerves.”",
      "“You mistake me, my dear. I have a high respect for your nerves. They are my old friends. I have heard you mention them with consideration these twenty years at least.”",
      "“Ah, you do not know what I suffer.”",
      "“But I hope you will get over it, and live to see many young men of four thousand a year come into the neighbourhood.”",
      "“It will be no use to us, if twenty such should come, since you will not visit them.”",
      "“Depend upon it, my dear, that when there are twenty, I will visit them all.”",
      "Mr. Bennet was so odd a mixture of quick parts, sarcastic humour, reserve, and caprice, that the experience of three-and-twenty years had been insufficient to make his wife understand his character. Her mind was less difficult to develope. She was a woman of mean understanding, little information, and uncertain temper. When she was discontented, she fancied herself nervous. The business of her life was to get her daughters married: its solace was visiting and news."
    ]
  },
  {
    "id": "lecture",
    "tab": "Lecture notes",
    "lang": "en",
    "title": "Photosynthesis",
    "rows": [
      "ATP | NADPH",
      "rubisco",
      "thylakoid | stroma",
      "exam question | review"
    ],
    "body": [
      "Photosynthesis happens in two stages. The light reactions catch energy, and the Calvin cycle spends it on building sugar.",
      "The light reactions take place in the thylakoid membrane. Chlorophyll absorbs light, mostly red and blue, and passes excited electrons down a chain of proteins. That is why leaves look green: green light is what is left over.",
      "Water is split to replace the lost electrons. Oxygen is released as a by-product. Exam question from last year: where does the oxygen come from? From water, not from carbon dioxide.",
      "As electrons move along the chain, protons collect inside the thylakoid. They flow back through ATP synthase, and that flow makes ATP. The electrons end up in NADPH.",
      "So at the end of stage one we have ATP and NADPH. Both are needed for stage two, and neither can be stored for long.",
      "The Calvin cycle runs in the stroma. It does not need light directly, but it stops soon after dark because ATP and NADPH run out.",
      "First step: the enzyme rubisco attaches carbon dioxide to a five-carbon sugar. Rubisco is slow, so leaves contain a lot of it. It is probably the most abundant protein on Earth.",
      "Second step: ATP and NADPH turn the product into G3P, a three-carbon sugar. One in six G3P molecules leaves the cycle and becomes glucose, starch or cellulose.",
      "Third step: the other five are rebuilt into the starting sugar, which costs more ATP. Then the cycle can take in carbon dioxide again.",
      "Rubisco sometimes grabs oxygen instead of carbon dioxide. This is photorespiration, and it wastes energy. It gets worse on hot, dry days when leaves close their pores.",
      "Corn and sugarcane avoid it by collecting carbon dioxide first and handing it to rubisco in separate cells. Cacti collect it at night. Exam question: compare the two.",
      "To review before Thursday: where each stage happens, what goes in and what comes out. Draw the thylakoid once from memory. Check why the Calvin cycle needs both ATP and NADPH."
    ]
  },
  {
    "id": "minutes",
    "tab": "한국어 회의록",
    "lang": "ko",
    "title": "봄 소식지 회의",
    "rows": [
      "민아 | 준호 | 서연",
      "결정",
      "예산 | 비용 | 견적",
      "수요일 | 목요일 | 금요일 | 마감"
    ],
    "body": [
      "참석자는 민아, 준호, 서연이다. 봄 소식지 일정과 예산을 한 시간 동안 이야기했다.",
      "민아가 표지 시안 세 개를 가져왔다. 두 번째 시안이 가장 읽기 쉽다는 데 모두 동의했다. 표지는 두 번째 시안으로 결정했다.",
      "준호는 인쇄 비용이 걱정이라고 했다. 종이값이 작년보다 올라서 지금 예산으로는 24쪽까지만 가능하다. 예산을 늘리거나 쪽수를 줄여야 한다.",
      "서연은 쪽수를 줄이자고 했다. 지난 호에서 독자들이 끝까지 읽은 글은 네 편뿐이었다. 긴 글 한 편과 짧은 글 세 편이면 충분하다는 의견이다.",
      "쪽수는 20쪽으로 결정했다. 남는 비용은 사진에 쓰기로 했다. 준호가 견적을 다시 받아 오기로 했다.",
      "마감은 다음 주 금요일이다. 민아는 수요일까지 사진을 고르고, 서연은 목요일까지 교정을 끝낸다. 금요일 오전에 인쇄소로 파일을 보낸다.",
      "배포 방법은 아직 정하지 못했다. 우편으로 보내면 비용이 늘고, 온라인으로만 내면 나이 많은 독자가 보기 어렵다. 다음 회의에서 결정하기로 했다.",
      "서연이 독자 설문을 제안했다. 질문은 다섯 개를 넘기지 않는다. 설문은 준호가 만들고 민아가 확인한다.",
      "할 일을 정리하면 이렇다. 준호는 견적과 설문, 민아는 사진, 서연은 교정이다. 예산이 바뀌면 바로 모두에게 알린다.",
      "다음 회의는 마감 다음 날인 토요일 오전 열 시다. 배포 방법과 여름호 주제를 함께 결정한다."
    ]
  }
];
