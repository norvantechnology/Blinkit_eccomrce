/**
 * Directory used by blinkit.com/categories (SEO page).
 * Links map to our closest catalog routes.
 */
export type DirectoryLink = { name: string; href: string };
export type DirectoryGroup = { name: string; href: string; children: DirectoryLink[] };

const c = (slug: string) => `/c/${slug}`;
const s = (q: string) => `/search?q=${encodeURIComponent(q)}`;

export const BLINKIT_CATEGORIES_DIRECTORY: DirectoryGroup[] = [
  {
    name: 'Bath & Body',
    href: c('personal-care'),
    children: [
      { name: 'Bathing Soaps', href: s('bathing soaps') },
      { name: 'Shower Gels & Scrubs', href: s('shower gel') },
      { name: 'Oral Care', href: s('oral care') },
      { name: 'Handwash', href: s('handwash') },
      { name: 'Fragrance & Talc', href: s('fragrance') },
      { name: 'Bath Accessories', href: s('bath accessories') },
      { name: 'Shampoo', href: s('shampoo') },
      { name: 'Conditioner', href: s('conditioner') },
      { name: 'Face Cleaning', href: s('face wash') },
      { name: 'Body Lotions & Oils', href: s('body lotion') },
      { name: 'Body Treatment & Roll On', href: s('deodorant') },
      { name: 'Bath & Beauty Gifts', href: s('beauty gifts') },
    ],
  },
  {
    name: 'Hair',
    href: c('personal-care'),
    children: [
      { name: 'Shampoo', href: s('shampoo') },
      { name: 'Conditioner', href: s('conditioner') },
      { name: 'Hair Colour', href: s('hair colour') },
      { name: 'Hair Oil & Cream', href: s('hair oil') },
      { name: 'Hair Serums', href: s('hair serum') },
      { name: 'Hair Styling', href: s('hair styling') },
      { name: 'Appliances', href: s('hair appliances') },
      { name: 'Hair Accessories', href: s('hair accessories') },
    ],
  },
  {
    name: 'Skin & Face',
    href: c('personal-care'),
    children: [
      { name: 'Face Moisturisers', href: s('face moisturiser') },
      { name: 'Body Lotions & Oils', href: s('body lotion') },
      { name: 'Sunscreen', href: s('sunscreen') },
      { name: 'Face Cleaning', href: s('face wash') },
      { name: 'Face Oil', href: s('face oil') },
      { name: 'Lip & Eye Care', href: s('lip care') },
      { name: 'Serum & Essence', href: s('face serum') },
    ],
  },
  {
    name: 'Beauty & Cosmetics',
    href: c('personal-care'),
    children: [
      { name: 'Lipstick & Gloss', href: s('lipstick') },
      { name: 'Makeup Remover', href: s('makeup remover') },
      { name: 'Foundation & Concealer', href: s('foundation') },
      { name: 'Nail Care', href: s('nail polish') },
      { name: 'Eye Makeup', href: s('mascara') },
      { name: 'Makeup Kits', href: s('makeup kit') },
    ],
  },
  {
    name: 'Feminine Hygiene',
    href: c('personal-care'),
    children: [
      { name: 'Sanitary Pads', href: s('sanitary pads') },
      { name: 'Intimate Care', href: s('intimate care') },
      { name: 'Panty Liners', href: s('panty liners') },
      { name: 'Hair Removal', href: s('hair removal') },
      { name: 'Tampons & Menstrual Cups', href: s('tampons') },
    ],
  },
  {
    name: 'Baby Care',
    href: c('baby-care'),
    children: [
      { name: 'Diapers & Wipes', href: s('diapers') },
      { name: 'Baby Bath', href: s('baby bath') },
      { name: 'Baby Food', href: s('baby food') },
      { name: 'Baby Skin Care', href: s('baby lotion') },
      { name: 'Baby Accessories', href: s('baby accessories') },
      { name: 'Nursing', href: s('nursing') },
    ],
  },
  {
    name: 'Health & Pharma',
    href: c('pharma-wellness'),
    children: [
      { name: 'Fever & Pain Relief', href: s('pain relief') },
      { name: 'Cough & Cold', href: s('cough syrup') },
      { name: 'Digestive Care', href: s('digestive') },
      { name: 'Vitamins & Supplements', href: s('vitamins') },
      { name: 'First Aid', href: s('first aid') },
      { name: 'Healthcare Devices', href: s('thermometer') },
    ],
  },
  {
    name: 'Sexual Wellness',
    href: c('pharma-wellness'),
    children: [
      { name: 'Condoms', href: s('condoms') },
      { name: 'Massagers', href: s('massagers') },
      { name: 'Lubricants', href: s('lubricants') },
      { name: 'Sexual Health Supplements', href: s('sexual health') },
    ],
  },
  {
    name: 'Vegetables & Fruits',
    href: c('fruits-vegetables'),
    children: [
      { name: 'Fresh Vegetables', href: c('fresh-vegetables') },
      { name: 'Fresh Fruits', href: c('fresh-fruits') },
      { name: 'Exotics & Premium', href: c('exotics-premium') },
      { name: 'Leafy & Herbs', href: c('leafy-herbs') },
      { name: 'Cuts & Sprouts', href: s('sprouts') },
      { name: 'Organic Fruits & Vegetables', href: c('organic-healthy-living') },
    ],
  },
  {
    name: 'Atta, Rice & Dal',
    href: c('atta-rice-dal'),
    children: [
      { name: 'Atta', href: c('atta') },
      { name: 'Rice', href: c('rice') },
      { name: 'Dal & Pulses', href: c('dal-pulses') },
      { name: 'Besan & Sooji', href: c('besan-sooji') },
      { name: 'Poha & Daliya', href: s('poha') },
      { name: 'Flour & Millets', href: s('millets') },
    ],
  },
  {
    name: 'Oil, Ghee & Masala',
    href: c('masala-oil-more'),
    children: [
      { name: 'Oil', href: c('oil-ghee') },
      { name: 'Ghee', href: s('ghee') },
      { name: 'Masala & Spices', href: c('masala-spices') },
      { name: 'Salt & Sugar', href: c('salt-sugar') },
      { name: 'Dry Fruits', href: c('dry-fruits') },
      { name: 'Whole Spices', href: s('whole spices') },
    ],
  },
  {
    name: 'Dairy, Bread & Eggs',
    href: c('dairy-bread-eggs'),
    children: [
      { name: 'Milk', href: c('milk') },
      { name: 'Bread & Buns', href: c('bread-buns') },
      { name: 'Curd & Yogurt', href: c('curd-yogurt') },
      { name: 'Butter & Cheese', href: c('butter-cheese') },
      { name: 'Eggs', href: c('eggs') },
      { name: 'Paneer & Cream', href: c('paneer-cream') },
    ],
  },
  {
    name: 'Bakery & Biscuits',
    href: c('bakery-biscuits'),
    children: [
      { name: 'Cookies & Biscuits', href: c('cookies-biscuits') },
      { name: 'Rusks & Khari', href: c('rusks-khari') },
      { name: 'Cakes & Rolls', href: c('cakes-rolls') },
      { name: 'Breads & Buns', href: c('breads-buns') },
      { name: 'Gourmet Bakery', href: s('bakery') },
    ],
  },
  {
    name: 'Dry Fruits & Cereals',
    href: c('organic-healthy-living'),
    children: [
      { name: 'Dry Fruits', href: s('dry fruits') },
      { name: 'Nuts & Seeds', href: s('nuts') },
      { name: 'Cereals & Oats', href: s('oats') },
      { name: 'Muesli & Granola', href: s('muesli') },
    ],
  },
  {
    name: 'Chicken, Meat & Fish',
    href: c('chicken-meat-fish'),
    children: [
      { name: 'Chicken', href: c('chicken') },
      { name: 'Mutton', href: c('mutton') },
      { name: 'Fish & Seafood', href: c('fish-seafood') },
      { name: 'Sausages & Salami', href: c('sausages-salami') },
    ],
  },
  {
    name: 'Kitchenware & Appliances',
    href: c('home-office'),
    children: [
      { name: 'Cookware', href: s('cookware') },
      { name: 'Kitchen Tools', href: c('kitchen-tools') },
      { name: 'Storage', href: s('kitchen storage') },
      { name: 'Appliances', href: c('electronics') },
    ],
  },
  {
    name: 'Chips & Namkeen',
    href: c('snacks-munchies'),
    children: [
      { name: 'Chips & Crisps', href: c('chips-crisps') },
      { name: 'Namkeen', href: c('namkeen') },
      { name: 'Popcorn & Nachos', href: c('popcorn-nachos') },
      { name: 'Bhujia & Mixtures', href: c('bhujia-mixtures') },
    ],
  },
  {
    name: 'Sweets & Chocolates',
    href: c('sweet-tooth'),
    children: [
      { name: 'Chocolates', href: c('chocolates') },
      { name: 'Candies & Gums', href: c('candies-gums') },
      { name: 'Indian Sweets', href: c('indian-sweets') },
      { name: 'Ice Cream Cups', href: c('ice-cream-cups') },
    ],
  },
  {
    name: 'Drinks & Juices',
    href: c('cold-drinks-juices'),
    children: [
      { name: 'Soft Drinks', href: c('soft-drinks') },
      { name: 'Fruit Juices', href: c('fruit-juices') },
      { name: 'Energy Drinks', href: c('energy-drinks') },
      { name: 'Soda & Water', href: c('soda-water') },
    ],
  },
  {
    name: 'Tea, Coffee & Milk Drinks',
    href: c('tea-coffee-milk-drinks'),
    children: [
      { name: 'Tea', href: c('tea') },
      { name: 'Coffee', href: c('coffee') },
      { name: 'Health Drinks', href: c('health-drinks') },
      { name: 'Milk Drinks', href: c('milk-drinks') },
    ],
  },
  {
    name: 'Instant Food',
    href: c('breakfast-instant-food'),
    children: [
      { name: 'Noodles & Pasta', href: c('noodles-pasta') },
      { name: 'Breakfast Cereals', href: c('breakfast-cereals') },
      { name: 'Ready to Eat', href: c('ready-to-eat') },
      { name: 'Batter & Mixes', href: c('batter-mixes') },
    ],
  },
  {
    name: 'Sauces & Spreads',
    href: c('sauces-spreads'),
    children: [
      { name: 'Ketchup & Sauces', href: c('ketchup-sauces') },
      { name: 'Spreads & Jams', href: c('spreads-jams') },
      { name: 'Pickles & Chutney', href: c('pickles-chutney') },
      { name: 'Honey & Peanut Butter', href: c('honey-peanut-butter') },
    ],
  },
  {
    name: 'Paan Corner',
    href: c('paan-corner'),
    children: [
      { name: 'Paan', href: c('paan') },
      { name: 'Mouth Fresheners', href: c('mouth-fresheners') },
      { name: 'Smoking Accessories', href: c('smoking-accessories') },
    ],
  },
  {
    name: 'Ice Creams & More',
    href: c('sweet-tooth'),
    children: [
      { name: 'Tubs & Cups', href: s('ice cream') },
      { name: 'Sticks & Cones', href: s('ice cream stick') },
      { name: 'Ice Cream Cakes', href: s('ice cream cake') },
    ],
  },
  {
    name: 'Home & Lifestyle',
    href: c('home-office'),
    children: [
      { name: 'Home Decor', href: c('home-decor') },
      { name: 'Kitchen Tools', href: c('kitchen-tools') },
      { name: 'Stationery', href: c('stationery') },
      { name: 'Electronics', href: c('electronics') },
    ],
  },
  {
    name: 'Cleaners & Repellents',
    href: c('cleaning-essentials'),
    children: [
      { name: 'Detergents', href: c('detergents') },
      { name: 'Floor & Bathroom Cleaners', href: c('floor-bathroom-cleaners') },
      { name: 'Dishwashing', href: c('dishwashing') },
      { name: 'Repellents', href: c('repellents') },
    ],
  },
  {
    name: 'Electronics',
    href: c('home-office'),
    children: [
      { name: 'Batteries & Chargers', href: s('batteries') },
      { name: 'Headphones', href: s('headphones') },
      { name: 'Smart Devices', href: s('smart devices') },
    ],
  },
  {
    name: 'Stationery & Games',
    href: c('home-office'),
    children: [
      { name: 'Notebooks & Pens', href: s('notebooks') },
      { name: 'Art & Craft', href: s('art craft') },
      { name: 'Toys & Games', href: s('toys') },
    ],
  },
];
