export const SITE = {
  brand: 'Al Riyah',
  tagline: 'Hand-block Ajrak, reimagined.',
  instagramHandle: 'al_riyah',
  instagramUrl: 'https://www.instagram.com/al_riyah/',
  whatsappNumber: '923219885516',
  whatsappDisplay: '+92 321 9885516',
  location: 'Islamabad, Pakistan',
  origin: 'Made from Thar',
  stats: {
    posts: '4,393',
    followers: '11.9K',
    following: '1,198',
  },
  category: 'Clothing (brand)',
  bio: [
    'We focus on the revival of our culture',
    '#Ajrak hand block prints, healing fabric, natural dyes',
    'Worldwide shipping',
    'Made from Thar',
  ],
};

export function whatsappLink(text = '') {
  const base = `https://wa.me/${SITE.whatsappNumber}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export const HIGHLIGHTS = [
  { label: 'Dispatch', image: '/images/instagram/highlight-01.jpg', id: '17915251059249937' },
  { label: 'Client Orders', image: '/images/instagram/highlight-02.jpg', id: '18079899845238306' },
  { label: 'Eid Edit', image: '/images/instagram/highlight-03.jpg', id: '18047716355737866' },
  { label: 'Bestsellers', image: '/images/instagram/highlight-04.jpg', id: '18129271978631732' },
  { label: 'Ajrak Saree', image: '/images/instagram/highlight-05.jpg', id: '17999416586745686' },
  { label: 'Happy Clients', image: '/images/instagram/highlight-06.jpg', id: '18150583570372034' },
  { label: 'Vlogs', image: '/images/instagram/highlight-07.jpg', id: '18053925344154236' },
  { label: 'Printing Process', image: '/images/instagram/highlight-08.jpg', id: '18041438033621266' },
  { label: 'Exclusive', image: '/images/instagram/highlight-09.jpg', id: '17867198868529382' },
  { label: 'Silk Edit', image: '/images/instagram/highlight-10.jpg', id: '18082435090652570' },
];

export function highlightUrl(id) {
  return `https://www.instagram.com/stories/highlights/${id}/`;
}

export const CATEGORY_ORDER = ['Shawls', 'Suits & Sets', 'Sarees', 'Kaftans', 'Fabrics'];

export const CRAFT_PILLARS = [
  {
    number: '01',
    title: 'Carved blocks, stamped by hand',
    body: 'Every Ajrak motif begins as a wooden block. Printers work the length of the cloth block by block, matching each repeat by eye, so no two metres are ever quite identical.',
  },
  {
    number: '02',
    title: 'Colour from the earth',
    body: 'Turmeric, indigo and other natural dyes are prepared in traditional baths. The colour breathes with the cloth, deepens with wear and carries the warmth of the hands that made it.',
  },
  {
    number: '03',
    title: 'Finished like an heirloom',
    body: 'Gotta edging, kamdani sparkle, hand-knotted tassels and hand-appliqué panels are added slowly at the end, the details that turn a length of fabric into something to keep.',
  },
];

export const LOOKBOOK = [
  {
    image: '/images/instagram/06-DhJKAksT-RE.jpg',
    title: 'Eid morning, styled by a client',
    meta: 'Client Review',
    url: 'https://www.instagram.com/reel/DhJKAksT-RE/',
    size: 'tall',
  },
  {
    image: '/images/instagram/03-DZXOhkwo1x6.jpg',
    title: 'Turmeric dye, hand-block detail',
    meta: 'Haldi Edit',
    url: 'https://www.instagram.com/reel/DZXOhkwo1x6/',
    size: 'wide',
  },
  {
    image: '/images/instagram/09-DhGUk7toKhA.jpg',
    title: 'Raat Ajrak Kurta, at home',
    meta: 'Everyday Ajrak',
    url: 'https://www.instagram.com/reel/DhGUk7toKhA/',
    size: 'normal',
  },
  {
    image: '/images/instagram/05-DhNxskOoOBo.jpg',
    title: 'Buttons and marigold, finished by hand',
    meta: 'Raat Ajrak Kurta',
    url: 'https://www.instagram.com/reel/DhNxskOoOBo/',
    size: 'tall',
  },
  {
    image: '/images/instagram/01-DcloBuDI14J.jpg',
    title: 'Ajrak Heritage Saree, made to order',
    meta: 'Heritage Saree',
    url: 'https://www.instagram.com/reel/DcloBuDI14J/',
    size: 'normal',
  },
  {
    image: '/images/instagram/02-Db9Y92IobcN-hero.jpg',
    title: 'Mehr Ajrak Silk Shawl in the USA',
    meta: 'Worn across the world',
    url: 'https://www.instagram.com/reel/Db9Y92IobcN/',
    size: 'wide',
  },
];

export const CONCIERGE_INTERESTS = [
  'Ajrak shawl',
  'Lawn suit',
  'Silk kaftan',
  'Saree',
  'Applique set',
  'Unstitched fabric',
  'Custom order',
  'Something else',
];
