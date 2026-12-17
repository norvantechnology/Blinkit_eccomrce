export interface RecipeIngredient {
  label: string;
  searchQuery: string;
  fallbackCategory: string;
}

export interface RecipeItem {
  slug: string;
  title: string;
  img: string;
  summary: string;
  cookTime: string;
  servings: string;
  calories: string;
  protein: string;
  fat: string;
  carbs: string;
  ingredients: RecipeIngredient[];
  steps: string[];
}

export const RECIPES: readonly RecipeItem[] = [
  {
    slug: 'poha',
    title: 'Poha',
    img: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/cooking/poha.png',
    summary:
      'Light, fluffy flattened rice tempered with mustard seeds, curry leaves, roasted peanuts, and fresh lemon juice.',
    cookTime: '15min',
    servings: '2',
    calories: '250',
    protein: '5 g',
    fat: '7 g',
    carbs: '42 g',
    ingredients: [
      { label: '150 g of Thick Poha', searchQuery: 'poha', fallbackCategory: 'breakfast-instant-food' },
      { label: '1 Medium Onion & Green Chilli', searchQuery: 'onion', fallbackCategory: 'fruits-vegetables' },
      { label: '2 tbsp of Roasted Peanuts', searchQuery: 'peanuts', fallbackCategory: 'snacks-munchies' },
      { label: '½ tsp of Mustard Seeds & Turmeric', searchQuery: 'turmeric', fallbackCategory: 'masala-oil-more' },
    ],
    steps: [
      'Rinse thick poha gently in a strainer under running water for 10 seconds and let it drain until soft.',
      'Heat oil in a pan, splutter mustard seeds, then add peanuts and roast until crunchy.',
      'Sauté chopped onions and green chillies until translucent, then stir in turmeric and salt.',
      'Fold in the drained poha, cover and steam on low heat for 2 minutes, then finish with lemon juice and coriander.',
    ],
  },
  {
    slug: 'lauki-thepla',
    title: 'Lauki Thepla',
    img: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/cooking/lauki-thepla.png',
    summary:
      'Soft spiced Gujarati flatbreads made with grated bottle gourd, whole wheat flour, and aromatic spices.',
    cookTime: '25min',
    servings: '4',
    calories: '290',
    protein: '8 g',
    fat: '9 g',
    carbs: '44 g',
    ingredients: [
      { label: '250 g of Whole Wheat Atta', searchQuery: 'atta', fallbackCategory: 'atta-rice-dal' },
      { label: '1 Cup Grated Bottle Gourd (Lauki)', searchQuery: 'lauki', fallbackCategory: 'fruits-vegetables' },
      { label: '2 tbsp of Curd & Oil', searchQuery: 'curd', fallbackCategory: 'dairy-bread-eggs' },
      { label: '1 tsp of Sesame Seeds & Turmeric', searchQuery: 'turmeric', fallbackCategory: 'masala-oil-more' },
    ],
    steps: [
      'Combine whole wheat flour, grated lauki, curd, turmeric, chilli powder, sesame seeds, and salt.',
      'Knead into a soft pliable dough without adding extra water unless needed.',
      'Roll thin circles on a dusted board and cook on a hot tawa with a little oil until golden spots appear.',
    ],
  },
  {
    slug: 'atta-dhokla',
    title: 'Atta Dhokla',
    img: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/cooking/atta-dhokla.png',
    summary:
      'Steamed savoury whole-wheat and besan dhokla tempered with mustard seeds, green chillies, and fresh coriander.',
    cookTime: '30min',
    servings: '4',
    calories: '220',
    protein: '7 g',
    fat: '6 g',
    carbs: '36 g',
    ingredients: [
      { label: '150 g of Besan & Whole Wheat Flour', searchQuery: 'besan', fallbackCategory: 'atta-rice-dal' },
      { label: '1 Cup Fresh Curd', searchQuery: 'curd', fallbackCategory: 'dairy-bread-eggs' },
      { label: '1 tsp of Mustard Seeds & Oil', searchQuery: 'oil', fallbackCategory: 'masala-oil-more' },
    ],
    steps: [
      'Whisk besan, atta, curd, ginger-chilli paste, turmeric, and salt into a smooth batter.',
      'Pour into a greased thali and steam for 15 minutes until a toothpick comes out clean.',
      'Temper with mustard seeds, curry leaves, and slit green chillies in hot oil, pour over, and cut into squares.',
    ],
  },
  {
    slug: 'dal-rice',
    title: 'Dal Rice',
    img: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/cooking/dal-rice.png',
    summary:
      'Comforting home-style yellow arhar dal tempered with ghee, cumin, and tomatoes, served with steamed basmati rice.',
    cookTime: '60min',
    servings: '4',
    calories: '420',
    protein: '15 g',
    fat: '8 g',
    carbs: '72 g',
    ingredients: [
      { label: '200 g of Arhar Dal', searchQuery: 'dal', fallbackCategory: 'atta-rice-dal' },
      { label: '200 g of Basmati Rice', searchQuery: 'rice', fallbackCategory: 'atta-rice-dal' },
      { label: '3 tbsp of Pure Ghee', searchQuery: 'ghee', fallbackCategory: 'dairy-bread-eggs' },
      { label: '1 Tomato, Onion & Green Chilli', searchQuery: 'tomato', fallbackCategory: 'fruits-vegetables' },
      { label: '½ tsp of Turmeric & Cumin Seeds', searchQuery: 'cumin', fallbackCategory: 'masala-oil-more' },
    ],
    steps: [
      'Wash arhar dal thoroughly and pressure cook with turmeric, salt, and water for 3–4 whistles.',
      'Rinse basmati rice, soak for 15 minutes, and cook until fluffy and separate.',
      'Heat ghee in a tadka pan, crackle cumin and mustard seeds, then sauté chopped onion, ginger, green chilli, and tomato.',
      'Pour the fragrant tadka over simmered dal and serve hot over steamed basmati rice.',
    ],
  },
  {
    slug: 'masoor-dal-tadka',
    title: 'Masoor Dal Tadka',
    img: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/cooking/masoor-dal-tadka.png',
    summary:
      'Creamy red lentil curry finished with a smoky garlic, cumin, and Kashmiri chilli ghee tadka.',
    cookTime: '35min',
    servings: '4',
    calories: '310',
    protein: '16 g',
    fat: '7 g',
    carbs: '46 g',
    ingredients: [
      { label: '200 g of Masoor Dal', searchQuery: 'masoor', fallbackCategory: 'atta-rice-dal' },
      { label: '2 tbsp of Ghee', searchQuery: 'ghee', fallbackCategory: 'dairy-bread-eggs' },
      { label: '1 Onion & Tomato', searchQuery: 'tomato', fallbackCategory: 'fruits-vegetables' },
      { label: '1 tsp of Red Chilli & Cumin', searchQuery: 'chilli', fallbackCategory: 'masala-oil-more' },
    ],
    steps: [
      'Pressure cook rinsed masoor dal with turmeric and salt until soft and creamy.',
      'Sauté onions, garlic, ginger, and tomatoes in ghee until soft.',
      'Simmer dal with the masala for 5 minutes and top with a sizzling cumin-chilli tadka.',
    ],
  },
  {
    slug: 'kadhi',
    title: 'Kadhi',
    img: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/cooking/kadhi.png',
    summary:
      'Tangy spiced yogurt and gram-flour kadhi simmered slowly with fenugreek, curry leaves, and whole red chillies.',
    cookTime: '40min',
    servings: '4',
    calories: '260',
    protein: '9 g',
    fat: '10 g',
    carbs: '32 g',
    ingredients: [
      { label: '4 tbsp of Besan', searchQuery: 'besan', fallbackCategory: 'atta-rice-dal' },
      { label: '400 g of Sour Curd', searchQuery: 'curd', fallbackCategory: 'dairy-bread-eggs' },
      { label: '1 tsp of Mustard & Fenugreek Seeds', searchQuery: 'turmeric', fallbackCategory: 'masala-oil-more' },
    ],
    steps: [
      'Whisk curd, besan, turmeric, and water into a lump-free mixture.',
      'Simmer on medium-low heat, stirring continuously until it thickens and loses raw besan taste.',
      'Temper with ghee, mustard seeds, fenugreek, asafoetida, curry leaves, and whole red chillies.',
    ],
  },
  {
    slug: 'matar-dal-curry',
    title: 'Matar Dal Curry',
    img: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/cooking/matar-dal-curry.png',
    summary:
      'Wholesome yellow lentil curry cooked with sweet green peas and warm Indian spices.',
    cookTime: '35min',
    servings: '3',
    calories: '330',
    protein: '14 g',
    fat: '8 g',
    carbs: '50 g',
    ingredients: [
      { label: '150 g of Yellow Dal', searchQuery: 'dal', fallbackCategory: 'atta-rice-dal' },
      { label: '100 g of Green Peas', searchQuery: 'peas', fallbackCategory: 'fruits-vegetables' },
      { label: '1 tsp of Garam Masala', searchQuery: 'masala', fallbackCategory: 'masala-oil-more' },
    ],
    steps: [
      'Cook yellow dal until tender and mash lightly.',
      'Sauté onions, tomatoes, ginger, and spices in oil, then add green peas.',
      'Combine with cooked dal, simmer for 8 minutes, and garnish with coriander.',
    ],
  },
  {
    slug: 'matar-pulao',
    title: 'Matar Pulao',
    img: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/cooking/matar-pulao.png',
    summary:
      'Fragrant one-pot basmati rice pilaf studded with sweet green peas and whole warming spices.',
    cookTime: '30min',
    servings: '3',
    calories: '360',
    protein: '8 g',
    fat: '9 g',
    carbs: '61 g',
    ingredients: [
      { label: '250 g of Basmati Rice', searchQuery: 'rice', fallbackCategory: 'atta-rice-dal' },
      { label: '150 g of Green Peas', searchQuery: 'peas', fallbackCategory: 'fruits-vegetables' },
      { label: '2 tbsp of Ghee', searchQuery: 'ghee', fallbackCategory: 'dairy-bread-eggs' },
    ],
    steps: [
      'Soak basmati rice for 20 minutes and drain.',
      'Heat ghee, sauté bay leaf, cumin, cloves, and cardamom, then add green peas.',
      'Stir in rice, add 2x hot water and salt, and cook covered on low heat for 12 minutes.',
    ],
  },
  {
    slug: 'lauki-sabzi',
    title: 'Lauki Sabzi',
    img: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/cooking/lauki-sabzi.png',
    summary:
      'Light, comforting bottle gourd stir-fry cooked with tomatoes, cumin, and mild turmeric.',
    cookTime: '25min',
    servings: '3',
    calories: '165',
    protein: '4 g',
    fat: '6 g',
    carbs: '24 g',
    ingredients: [
      { label: '500 g of Fresh Lauki', searchQuery: 'lauki', fallbackCategory: 'fruits-vegetables' },
      { label: '2 Ripe Tomatoes', searchQuery: 'tomato', fallbackCategory: 'fruits-vegetables' },
      { label: '1 tsp of Cumin & Turmeric', searchQuery: 'turmeric', fallbackCategory: 'masala-oil-more' },
    ],
    steps: [
      'Peel and dice fresh lauki into even cubes.',
      'Crackle cumin seeds in oil, add tomatoes and spices, and cook until soft.',
      'Add lauki and salt, cover and cook on low heat until tender.',
    ],
  },
  {
    slug: 'dal-palak',
    title: 'Dal Palak',
    img: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/cooking/dal-palak.png',
    summary:
      'Iron-rich spinach simmered with yellow lentils and a fragrant garlic-cumin tempering.',
    cookTime: '35min',
    servings: '4',
    calories: '295',
    protein: '15 g',
    fat: '7 g',
    carbs: '43 g',
    ingredients: [
      { label: '150 g of Toor / Moong Dal', searchQuery: 'dal', fallbackCategory: 'atta-rice-dal' },
      { label: '250 g of Fresh Spinach', searchQuery: 'spinach', fallbackCategory: 'fruits-vegetables' },
      { label: '2 tbsp of Ghee', searchQuery: 'ghee', fallbackCategory: 'dairy-bread-eggs' },
    ],
    steps: [
      'Cook dal with turmeric and salt until soft.',
      'Sauté garlic, cumin, onions, and chopped spinach in ghee until wilted.',
      'Fold into the dal, simmer for 5 minutes, and serve hot.',
    ],
  },
  {
    slug: 'aloo-beans-sabzi',
    title: 'Aloo Beans Sabzi',
    img: 'https://tapi-grocery.s3.ap-south-1.amazonaws.com/catalog/cooking/aloo-beans-sabzi.png',
    summary:
      'Crisp French beans and tender potatoes tossed in cumin, coriander, and amchur.',
    cookTime: '25min',
    servings: '3',
    calories: '210',
    protein: '5 g',
    fat: '7 g',
    carbs: '33 g',
    ingredients: [
      { label: '250 g of French Beans', searchQuery: 'beans', fallbackCategory: 'fruits-vegetables' },
      { label: '250 g of Potatoes', searchQuery: 'potato', fallbackCategory: 'fruits-vegetables' },
      { label: '1 tsp of Coriander & Turmeric', searchQuery: 'turmeric', fallbackCategory: 'masala-oil-more' },
    ],
    steps: [
      'Dice potatoes and trim/chop French beans into bite-sized pieces.',
      'Heat oil, crackle cumin, add potatoes and cook covered for 5 minutes.',
      'Add beans, turmeric, coriander powder, and salt; cook until tender-crisp.',
    ],
  },
];

export const RECIPE_BY_SLUG: Record<string, RecipeItem> = Object.fromEntries(
  RECIPES.map((r) => [r.slug, r]),
);

export const COOKING_SECTIONS: ReadonlyArray<{ title: string; slugs: string[] }> = [
  {
    title: "Today's recommendations",
    slugs: ['dal-rice', 'poha', 'lauki-thepla', 'atta-dhokla', 'masoor-dal-tadka', 'matar-pulao'],
  },
  {
    title: 'Breakfast Ideas',
    slugs: ['poha', 'lauki-thepla', 'atta-dhokla'],
  },
  {
    title: 'Main meals, quick decisions',
    slugs: ['dal-rice', 'masoor-dal-tadka', 'kadhi', 'matar-dal-curry', 'lauki-sabzi', 'dal-palak'],
  },
  {
    title: 'Rice & Everyday Sides',
    slugs: ['matar-pulao', 'dal-rice', 'aloo-beans-sabzi'],
  },
];

