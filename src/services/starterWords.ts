import type { WordEntry } from '../types/vocab';

function makeId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createStarterWords(): WordEntry[] {
  const now = Date.now();
  const seeds = [
    {
      word: 'fabulous',
      partOfSpeech: 'adjective',
      phonetic: '/ˈfæb.jə.ləs/',
      meaning: 'Extraordinarily good, impressive, or wonderful.',
      nuance: 'Warm and enthusiastic — common in everyday conversation for praising food, ideas, or events.',
      sentences: [
        'The tiny neighborhood bakery makes a fabulous pistachio croissant on Sunday mornings.',
        'Maya gave a fabulous presentation that kept the whole room engaged from start to finish.',
        'We had a fabulous view of the coastline from the train window.',
        'Thank you for organizing everything—you did a fabulous job on short notice.',
        'Wearing that burnt-orange jacket was a fabulous choice for the concert.',
      ],
    },
    {
      word: 'ephemeral',
      partOfSpeech: 'adjective',
      phonetic: '/ɪˈfem.ər.əl/',
      meaning: 'Lasting for only a very short time; fleeting.',
      nuance: 'Often used poetically for moments, trends, or natural beauty that fades quickly.',
      sentences: [
        'Cherry blossoms are famous for their ephemeral beauty, lasting scarcely two weeks each spring.',
        'Most viral internet jokes are ephemeral, forgotten as quickly as they appear.',
        'The morning mist over the valley was ephemeral, vanishing as soon as the sun rose.',
        'He tried to capture the ephemeral glow of dusk with his pocket camera.',
        'Street chalk art feels special precisely because it is ephemeral.',
      ],
    },
    {
      word: 'resilient',
      partOfSpeech: 'adjective',
      phonetic: '/rɪˈzɪl.i.ənt/',
      meaning: 'Able to recover quickly from difficulties, stress, or setbacks.',
      nuance: 'Applies both to people bouncing back emotionally and to tough materials or systems.',
      sentences: [
        'Small coastal towns often prove remarkably resilient after fierce winter storms.',
        'Learning a language requires a resilient mindset when you stumble over unfamiliar words.',
        'Bamboo is prized by builders because it is lightweight yet surprisingly resilient.',
        'After two failed prototypes, the team stayed resilient and finally shipped a great design.',
        'Native wildflowers are more resilient to summer drought than delicate garden roses.',
      ],
    },
    {
      word: 'serendipity',
      partOfSpeech: 'noun',
      phonetic: '/ˌser.ənˈdɪp.ə.ti/',
      meaning: 'Finding something valuable or pleasant purely by happy accident.',
      nuance: 'Not just plain luck—it implies stumbling upon a welcome surprise while looking for something else.',
      sentences: [
        'Finding an out-of-print novel in a rainy-day bookshop felt like pure serendipity.',
        'By sheer serendipity, both old friends booked seats on the exact same midnight flight.',
        'Some of the best scientific breakthroughs happened through serendipity in the lab.',
        'Missing the early bus led to a moment of serendipity when she discovered a quiet café nearby.',
        'Their collaboration began with serendipity after a misdirected email sparked a long conversation.',
      ],
    },
    {
      word: 'lucid',
      partOfSpeech: 'adjective',
      phonetic: '/ˈluː.sɪd/',
      meaning: 'Clear, easy to understand, and expressed without confusion.',
      nuance: 'Used for crisp explanations, clear thinking, or vivid awareness.',
      sentences: [
        'Her lucid explanation turned a tangled tax rule into three simple steps.',
        'Despite running on little sleep, he gave a remarkably lucid summary of the meeting.',
        'Good technical writing aims to be lucid rather than overly formal.',
        'In a lucid moment, she realized the missing step had been right in front of her.',
        'The documentary offered a lucid overview of how ocean currents shape global weather.',
      ],
    },
  ];

  return seeds.map((item, idx) => ({
    id: makeId('word'),
    word: item.word,
    partOfSpeech: item.partOfSpeech,
    phonetic: item.phonetic,
    meaning: item.meaning,
    nuance: item.nuance,
    status: 'learning',
    createdAt: now - (seeds.length - idx) * 1000,
    reviewCount: 0,
    sentences: item.sentences.map((text) => ({
      id: makeId('sent'),
      text,
      seenCount: 0,
    })),
  }));
}
