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

export const EXCLUSIVE = {
  name: 'Al Riyah Exclusive',
  handle: 'alriyah_exclusive',
  url: 'https://www.instagram.com/alriyah_exclusive/',
  category: 'Custom · Bridal · Formals',
  location: 'Bahria Town, Phase 3, Islamabad',
  bio: ['Where fashion meets your imagination', 'Formals, wedding & customized dresses'],
  stats: { posts: '103', followers: '123', following: '28' },
  posts: [
    {
      image: '/images/instagram-exclusive/01-DfWUZb5oWni.jpg',
      title: 'Rust silk with hand-embroidered lotus',
      meta: 'Custom piece',
      url: 'https://www.instagram.com/reel/DfWUZb5oWni/',
    },
    {
      image: '/images/instagram-exclusive/02-DfWUZqqoAHL.jpg',
      title: 'Rose-gold tissue with pearl buttons',
      meta: 'Bridal & formals',
      url: 'https://www.instagram.com/reel/DfWUZqqoAHL/',
    },
    {
      image: '/images/instagram-exclusive/03-Db88VlTINSU.jpg',
      title: 'Ice blue shaffoon with kora dabka',
      meta: 'USA client order',
      url: 'https://www.instagram.com/reel/Db88VlTINSU/',
    },
    {
      image: '/images/instagram-exclusive/04-DbbPa7-owwc.jpg',
      title: 'Embroidered lawn with block print',
      meta: 'UK client order',
      url: 'https://www.instagram.com/reel/DbbPa7-owwc/',
    },
    {
      image: '/images/instagram-exclusive/05-DbbOsQpIknf.jpg',
      title: 'Floral block print on pure shaffoon',
      meta: 'UK client order',
      url: 'https://www.instagram.com/reel/DbbOsQpIknf/',
    },
    {
      image: '/images/instagram-exclusive/06-Da7W52jIKHd.jpg',
      title: 'Hand-printing a client order',
      meta: 'In the atelier',
      url: 'https://www.instagram.com/reel/Da7W52jIKHd/',
    },
    {
      image: '/images/instagram-exclusive/07-Da7VOTzPeai.jpg',
      title: 'Carved block, stamped by hand',
      meta: 'In the atelier',
      url: 'https://www.instagram.com/reel/Da7VOTzPeai/',
    },
    {
      image: '/images/instagram-exclusive/08-DZxzMxMo-oG.jpg',
      title: 'Floral tulle with sequin & dabka',
      meta: 'Custom order in process',
      url: 'https://www.instagram.com/reel/DZxzMxMo-oG/',
    },
    {
      image: '/images/instagram-exclusive/09-DXty34ciNW9.jpg',
      title: 'Gold beadwork on black',
      meta: 'Hand embellishment',
      url: 'https://www.instagram.com/reel/DXty34ciNW9/',
    },
    {
      image: '/images/instagram-exclusive/10-DXtyqixCEEF.jpg',
      title: 'Sequin work, stitched by hand',
      meta: 'Wedding order in process',
      url: 'https://www.instagram.com/reel/DXtyqixCEEF/',
    },
    {
      image: '/images/instagram-exclusive/11-DXdZJQkAmWG.jpg',
      title: 'Emerald embroidery, block-print dupatta',
      meta: 'Client order',
      url: 'https://www.instagram.com/reel/DXdZJQkAmWG/',
    },
    {
      image: '/images/instagram-exclusive/12-DXdZHnLAuxY.jpg',
      title: 'Green on white, finished for a client',
      meta: 'Client order',
      url: 'https://www.instagram.com/reel/DXdZHnLAuxY/',
    },
  ],
};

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
