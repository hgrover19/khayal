/**
 * One tap is one portion, and every portion is about 7 g of protein.
 * India's recommended intake for a 55 kg woman is about 46 g a day (ICMR-NIN 2020).
 * Four portions, plus the protein already in roti and rice, gets close without counting anything.
 * Everything on the other shelves is there to complete the plate and never counts.
 */
export type FoodLook =
  | { shape: 'bowl'; fill: string; dots?: string }
  | { shape: 'cubes' | 'egg' | 'glass' | 'round' | 'handful' | 'fruit' | 'rice' | 'roti' | 'folded' | 'rolled' | 'bread' | 'salad'; fill: string }

export interface Food {
  id: string
  name: string
  portion: string
  look: FoodLook
  /** Left out for protein foods and her own. */
  shelf?: 'grain' | 'veg'
  /** Set on foods she added and later removed. Days that used them still show them. */
  removed?: boolean
}

export const FOODS: Food[] = [
  { id: 'dal', name: 'Dal', portion: '1 bowl', look: { shape: 'bowl', fill: '#f2b632' } },
  { id: 'yogurt', name: 'Yogurt', portion: '1 big bowl', look: { shape: 'bowl', fill: '#ffffff' } },
  { id: 'paneer', name: 'Paneer', portion: '4 small cubes', look: { shape: 'cubes', fill: '#ffffff' } },
  { id: 'egg', name: 'Egg', portion: '1 egg', look: { shape: 'egg', fill: '#f5a31a' } },
  { id: 'rajma', name: 'Rajma', portion: '1 bowl', look: { shape: 'bowl', fill: '#b4492d', dots: '#7a2718' } },
  { id: 'chole', name: 'Chole', portion: '1 bowl', look: { shape: 'bowl', fill: '#c98336', dots: '#f0cf94' } },
  { id: 'milk', name: 'Milk', portion: '1 glass', look: { shape: 'glass', fill: '#ffffff' } },
  { id: 'roti', name: 'Roti', portion: '1 roti', shelf: 'grain', look: { shape: 'roti', fill: '#e9c48a' } },
  { id: 'rice', name: 'Rice', portion: '1 small bowl', shelf: 'grain', look: { shape: 'rice', fill: '#ffffff' } },
  { id: 'paratha', name: 'Paratha', portion: '1 paratha', shelf: 'grain', look: { shape: 'folded', fill: '#e0a550' } },
  { id: 'bread', name: 'Bread', portion: '1 slice', shelf: 'grain', look: { shape: 'bread', fill: '#f6dfb2' } },
  { id: 'dosa', name: 'Dosa', portion: '1 dosa', shelf: 'grain', look: { shape: 'rolled', fill: '#f0b95a' } },
  { id: 'sabzi', name: 'Sabzi', portion: '1 bowl', shelf: 'veg', look: { shape: 'bowl', fill: '#7fa34a', dots: '#e58a2e' } },
  { id: 'salad', name: 'Salad', portion: '1 bowl', shelf: 'veg', look: { shape: 'salad', fill: '#6fa045' } },
  { id: 'fruit', name: 'Fruit', portion: '1 fruit', shelf: 'veg', look: { shape: 'fruit', fill: '#d9503f' } },
]

/** The shelves on the Eat page, in order. */
export const SHELVES = [
  { id: 'protein', label: 'Protein' },
  { id: 'grain', label: 'Roti and rice' },
  { id: 'veg', label: 'Vegetables and fruit' },
  { id: 'other', label: 'Something else' },
] as const

export const foodById = (id: string) => FOODS.find((food) => food.id === id)

/** Her own foods carry their kind in the id, so a day can be added up without looking them up. */
const OWN_PROTEIN = 'my-'
const OWN_OTHER = 'side-'
export const newFoodId = (protein: boolean) => `${protein ? OWN_PROTEIN : OWN_OTHER}${Date.now().toString(36)}`
export const isProtein = (id: string) => {
  const food = foodById(id)
  return food ? !food.shelf : id.startsWith(OWN_PROTEIN)
}
export const isKnownFood = (id: string) => isProtein(id) || id.startsWith(OWN_OTHER) || foodById(id) !== undefined
export const shelfOf = (food: Food) => food.shelf ?? (isProtein(food.id) ? 'protein' : 'other')

/** Pictures to pick from for her own foods. `match` picks one from the name, and the first is the fallback. */
export const LOOKS: { label: string; look: FoodLook; match?: RegExp }[] = [
  { label: 'Yellow bowl', look: { shape: 'bowl', fill: '#f2b632' }, match: /dal|kadhi|khichdi|soup|sambar|curry/ },
  { label: 'White bowl', look: { shape: 'bowl', fill: '#ffffff' }, match: /yogh?urt|curd|dahi|raita|kheer|shrikhand|hummus|cottage/ },
  { label: 'Green bowl', look: { shape: 'bowl', fill: '#a9c66c', dots: '#5d8a3a' }, match: /sprout|moong|palak|spinach|peas|matar|sabzi|bean|edamame|gobi|bhindi/ },
  { label: 'Red bowl', look: { shape: 'bowl', fill: '#b4492d', dots: '#7a2718' }, match: /rajma|kidney|tomato|chilli/ },
  { label: 'Brown bowl', look: { shape: 'bowl', fill: '#a8703f', dots: '#d3a46f' }, match: /soya|oat|daliya|cereal|granola|muesli|quinoa|keema|lentil/ },
  { label: 'Cubes', look: { shape: 'cubes', fill: '#f6e7c4' }, match: /tofu|cheese|paneer|dhokla|barfi/ },
  { label: 'Topped flat bread', look: { shape: 'round', fill: '#eebb4d' }, match: /chilla|cheela|pancake|uttapam|besan|pizza/ },
  { label: 'Roti', look: { shape: 'roti', fill: '#e9c48a' }, match: /dosa|roti|paratha|thepla|naan|puri|kulcha|papad/ },
  { label: 'Rice', look: { shape: 'rice', fill: '#ffffff' }, match: /rice|chawal|pulao|biryani|idli|upma|pasta|noodle/ },
  { label: 'Bread', look: { shape: 'bread', fill: '#f6dfb2' }, match: /bread|toast|sandwich|cake|biscuit|cookie|rusk/ },
  { label: 'Salad', look: { shape: 'salad', fill: '#6fa045' }, match: /salad|kachumber|leaves|lettuce/ },
  { label: 'Nuts', look: { shape: 'handful', fill: '#cf9150' }, match: /nut|almond|badam|cashew|kaju|makhana|seed|chana|trail/ },
  { label: 'Egg', look: { shape: 'egg', fill: '#f5a31a' }, match: /egg(?!plant)|omelet|bhurji/ },
  { label: 'White glass', look: { shape: 'glass', fill: '#ffffff' }, match: /milk|chaas|lassi|kefir/ },
  { label: 'Brown glass', look: { shape: 'glass', fill: '#b9834f' }, match: /tea|chai|coffee/ },
  { label: 'Pink glass', look: { shape: 'glass', fill: '#e79a9a' }, match: /shake|smoothie|protein|whey|juice|drink/ },
  { label: 'Fruit', look: { shape: 'fruit', fill: '#d9503f' }, match: /fruit|apple|banana|guava|berr|mango/ },
]

export function guessLook(name: string): FoodLook {
  const text = name.toLowerCase()
  // The longest matching word wins when a name matches several.
  const hits = LOOKS.flatMap((l) => {
    const found = l.match?.exec(text)
    return found ? [{ look: l.look, length: found[0].length }] : []
  }).sort((a, b) => b.length - a.length)
  return hits[0]?.look ?? LOOKS[0].look
}
