/**
 * The crop lists on the Crops tab, from Hazel's "Simplifying the Crops
 * Module" (Dec 2026, appendix). Four categories; each has group chips
 * (Vegetables, Fruits, ...) and a "Popular" starting list.
 *
 * "Popular", the days to harvest and the yields are starting guesses for the
 * agronomists to confirm. Everything they may want to change is in this file.
 *
 * Writing a crop as "Maize (corn)" shows "(corn)" in the list and lets search
 * find "corn", but the crop is saved as "Maize".
 *
 * The same file is in agrivus-mobile/src/utils: change both together.
 */

export type CropCategoryKey = "agronomy" | "horticulture" | "plantation" | "pasture";

/** tree / garden crops get extra jobs under "More jobs". */
export type CropKind = "crop" | "tree" | "garden";

export interface CropGrowth {
  /** Days from planting to the (first) harvest; null when nothing is harvested. */
  days: number | null;
  /** Usual harvest per hectare, in kg (per season, or per year when `repeat`). */
  yieldKgHa: number | null;
  /** Keeps giving harvests after the first (trees, grass, bananas...). */
  repeat?: boolean;
}

export interface CropSection {
  label?: string;
  crops: string[];
  growth?: CropGrowth;
  kind?: CropKind;
}

export interface CropGroup {
  key: string;
  label: string;
  popular: string[];
  sections: CropSection[];
  growth: CropGrowth;
  kind?: CropKind;
}

export interface CropCategory {
  key: CropCategoryKey;
  label: string;
  /** Plain examples under the name on the first Crops screen. */
  examples: string;
  groups: CropGroup[];
}

const NONE: CropGrowth = { days: null, yieldKgHa: null };
const year = (years: number) => Math.round(years * 365);

export const CROP_CATEGORIES: CropCategory[] = [
  {
    key: "agronomy",
    label: "Agronomy",
    examples: "Maize, soya beans, wheat, cotton",
    groups: [
      {
        key: "cereals",
        label: "Cereals",
        popular: ["Maize", "Wheat", "Sorghum", "Pearl millet", "Rice", "Barley"],
        growth: { days: 120, yieldKgHa: 2000 },
        sections: [
          {
            crops: [
              "Maize (corn)", "Wheat", "Rice", "Sorghum", "Pearl millet", "Finger millet",
              "Foxtail millet", "Proso millet", "Barnyard millet", "Kodo millet", "Teff",
              "Oats", "Barley", "Rye", "Triticale", "Fonio", "Canary seed", "Job's tears",
            ],
          },
        ],
      },
      {
        key: "pulses",
        label: "Pulses (beans and peas)",
        popular: ["Common beans", "Cowpeas", "Bambara groundnuts", "Pigeon peas", "Chickpeas"],
        growth: { days: 100, yieldKgHa: 1000 },
        sections: [
          {
            crops: [
              "Common beans", "Cowpeas", "Chickpeas", "Pigeon peas", "Lentils", "Dry peas",
              "Bambara groundnuts", "Mung beans (green gram)", "Black gram", "Lima beans",
              "Moth beans", "Horse gram", "Faba beans (broad beans)", "Lupins", "Grass peas",
              "Adzuki beans", "Hyacinth beans (lablab beans)", "Velvet beans",
            ],
          },
        ],
      },
      {
        key: "oilseeds",
        label: "Oilseeds",
        popular: ["Soybeans", "Sunflower", "Groundnuts", "Sesame"],
        growth: { days: 120, yieldKgHa: 1200 },
        sections: [
          {
            crops: [
              "Sunflower", "Soybeans", "Groundnuts", "Sesame", "Rapeseed (canola)", "Castor",
              "Linseed (flaxseed)", "Safflower", "Mustard seed", "Niger seed", "Camelina",
              "Poppy seed", "Perilla", "Jatropha", "Oil palm", "Coconut",
            ],
          },
        ],
      },
      {
        key: "fibre",
        label: "Fibre crops",
        popular: ["Cotton", "Sisal", "Hemp", "Kenaf"],
        growth: { days: 140, yieldKgHa: 1200 },
        sections: [
          {
            crops: [
              "Cotton", "Flax", "Hemp", "Jute", "Sisal", "Kenaf", "Ramie",
              "Abaca (Manila hemp)", "Coir (from coconut husk)", "Kapok",
              "Roselle (fibre-producing varieties)", "Sunn hemp",
            ],
          },
        ],
      },
      {
        key: "sugar",
        label: "Sugar crops",
        popular: ["Sugarcane", "Sweet sorghum", "Stevia"],
        growth: { days: 150, yieldKgHa: 20000 },
        sections: [
          {
            crops: [
              "Sugarcane", "Sugar beet", "Sweet sorghum", "Sugar palm", "Sugar maple", "Stevia",
            ],
          },
        ],
      },
    ],
  },
  {
    key: "horticulture",
    label: "Horticulture",
    examples: "Vegetables, fruit, flowers, herbs",
    groups: [
      {
        key: "vegetables",
        label: "Vegetables",
        popular: ["Tomato", "Cabbage", "Onion", "Rape", "Butternut squash", "Green beans"],
        growth: { days: 90, yieldKgHa: 12000 },
        sections: [
          {
            label: "Leafy",
            growth: { days: 60, yieldKgHa: 10000 },
            crops: [
              "Cabbage", "Spinach", "Rape", "Kale", "Lettuce", "Swiss chard", "Amaranth",
              "Pumpkin leaves", "Sweet potato leaves", "Mustard greens", "Chinese cabbage",
              "Celery", "Coriander leaves", "Watercress", "African nightshade",
            ],
          },
          {
            label: "Fruiting",
            growth: { days: 100, yieldKgHa: 15000 },
            crops: [
              "Tomato", "Eggplant (brinjal)", "Okra", "Cucumber", "Pumpkin", "Butternut squash",
              "Zucchini", "Gem squash", "Watermelon", "Sweet pepper", "Hot pepper", "Chilli",
              "Baby marrow", "Bitter melon", "Chayote",
            ],
          },
          {
            label: "Root",
            growth: { days: 110, yieldKgHa: 15000 },
            crops: [
              "Carrot", "Beetroot", "Radish", "Turnip", "Parsnip", "Sweet potato", "Cassava",
              "Irish potato", "Yam", "Taro", "Horseradish", "Rutabaga (swede)",
            ],
          },
          {
            label: "Onion family",
            growth: { days: 120, yieldKgHa: 15000 },
            crops: ["Onion", "Garlic", "Shallots", "Leeks", "Spring onions", "Fennel bulb"],
          },
          {
            label: "Stem",
            growth: { days: 90, yieldKgHa: 5000 },
            crops: ["Asparagus", "Kohlrabi", "Bamboo shoots", "Rhubarb"],
          },
          {
            label: "Flower",
            growth: { days: 90, yieldKgHa: 12000 },
            crops: ["Cauliflower", "Broccoli", "Globe artichoke", "Broccolini"],
          },
          {
            label: "Pods and seeds",
            growth: { days: 65, yieldKgHa: 6000 },
            crops: [
              "Green beans", "Sugar snap peas", "Snow peas", "Garden peas", "Broad beans",
              "Cowpeas (green pods)", "Runner beans", "Edamame",
            ],
          },
        ],
      },
      {
        key: "fruits",
        label: "Fruits",
        popular: ["Mango", "Banana", "Orange", "Avocado", "Lemon", "Macadamia"],
        growth: { days: year(3), yieldKgHa: 10000, repeat: true },
        kind: "tree",
        sections: [
          {
            label: "Tropical",
            crops: [
              "Mango", "Banana", "Pineapple", "Papaya (pawpaw)", "Avocado", "Guava",
              "Passion fruit", "Jackfruit", "Breadfruit", "Coconut", "Cashew apple", "Lychee",
              "Rambutan", "Mangosteen", "Durian", "Soursop", "Custard apple", "Star fruit",
              "Dragon fruit", "Tamarind",
            ],
          },
          {
            label: "Subtropical",
            crops: [
              "Orange", "Lemon", "Lime", "Grapefruit", "Mandarin", "Naartjie", "Pomegranate",
              "Fig", "Loquat", "Macadamia", "Persimmon", "Olive", "Kiwifruit", "Feijoa",
            ],
          },
          {
            label: "Temperate",
            crops: [
              "Apple", "Pear", "Peach", "Plum", "Apricot", "Cherry", "Nectarine", "Quince",
              "Strawberry", "Raspberry", "Blackberry", "Blueberry", "Cranberry", "Gooseberry",
              "Currant",
            ],
          },
          {
            label: "Indigenous African",
            growth: { days: year(5), yieldKgHa: 3000, repeat: true },
            crops: [
              "Baobab", "Marula", "Masau", "Uapaca (muzhanje)", "Monkey orange",
              "Mobola plum (mubola)", "Kei apple", "Wild medlar", "African ebony fruit",
              "Waterberry",
            ],
          },
          {
            label: "More fruit and nut trees",
            growth: { days: year(4), yieldKgHa: 3000, repeat: true },
            crops: ["Citrus", "Pecan", "Walnut", "Mulberry"],
          },
        ],
      },
      {
        key: "flowers",
        label: "Flowers",
        popular: ["Roses", "Carnations", "Chrysanthemums", "Gerbera daisies", "Lilies"],
        growth: NONE,
        kind: "garden",
        sections: [
          {
            label: "Cut flowers",
            kind: "crop",
            growth: { days: 100, yieldKgHa: null, repeat: true },
            crops: [
              "Roses", "Carnations", "Chrysanthemums", "Gerbera daisies", "Lilies", "Gladiolus",
              "Tulips", "Orchids", "Lisianthus", "Alstroemeria", "Gypsophila (baby's breath)",
              "Sunflowers", "Snapdragons", "Statice", "Proteas", "Anthuriums",
              "Birds of paradise", "Peonies",
            ],
          },
          {
            label: "Garden flowers",
            crops: [
              "Petunias", "Marigolds", "Pansies", "Violets", "Impatiens", "Begonias", "Zinnias",
              "Asters", "Cosmos", "Salvia", "Verbena", "Portulaca", "Sweet alyssum", "Celosia",
              "Dianthus", "Nasturtiums", "Calendula", "Gazania", "Lobelia", "Phlox",
            ],
          },
          {
            label: "Foliage plants",
            crops: [
              "Crotons", "Dieffenbachia", "Dracaena", "Aglaonema", "Monstera", "Philodendron",
              "Pothos", "Snake plant", "Spider plant", "Peace lily", "Ficus", "Calathea",
              "Alocasia", "Ferns", "Rubber plant", "ZZ plant",
            ],
          },
          {
            label: "Shrubs",
            crops: [
              "Hibiscus", "Bougainvillea", "Gardenia", "Azalea", "Camellia", "Ixora", "Oleander",
              "Lantana", "Plumbago", "Duranta", "Hydrangea", "Jasmine",
              "Yesterday-today-and-tomorrow (Brunfelsia)", "Cape honeysuckle (Tecomaria)",
            ],
          },
          {
            label: "Bulbs and tubers",
            crops: [
              "Amaryllis", "Dahlias", "Cannas", "Tuberous begonias", "Calla lilies", "Freesias",
              "Hippeastrum", "Ranunculus",
            ],
          },
        ],
      },
      {
        key: "herbs",
        label: "Herbs and medicinal plants",
        popular: ["Basil", "Mint", "Parsley", "Moringa", "Aloe vera", "Lemongrass"],
        growth: { days: 90, yieldKgHa: null, repeat: true },
        sections: [
          {
            label: "Cooking herbs",
            growth: { days: 70, yieldKgHa: 5000, repeat: true },
            crops: [
              "Basil", "Rosemary", "Thyme", "Mint", "Parsley", "Coriander", "Oregano", "Sage",
              "Dill", "Chives", "Tarragon", "Marjoram", "Lemongrass", "Bay leaf", "Fennel",
              "Chervil", "Lavender", "Curry leaf", "Spearmint", "Peppermint",
            ],
          },
          {
            label: "Medicinal",
            crops: [
              "Aloe vera", "Moringa", "Echinacea", "Chamomile", "Calendula", "Feverfew",
              "Comfrey", "St John's wort", "Valerian", "Turmeric", "Ginger", "Garlic",
              "African wormwood", "Devil's claw", "African potato", "Artemisia annua",
              "Holy basil", "Ashwagandha", "Gotu kola", "Ginseng", "Cannabis (licence needed)",
            ],
          },
          {
            label: "Aromatic",
            growth: { days: 180, yieldKgHa: null, repeat: true },
            crops: [
              "Citronella", "Eucalyptus", "Geranium", "Vetiver", "Patchouli", "Ylang-ylang",
              "Jasmine", "Rose", "Clary sage", "Melissa (lemon balm)", "Tea tree",
              "Vetiver grass",
            ],
          },
        ],
      },
      {
        key: "grapes",
        label: "Grapes",
        popular: ["Thompson Seedless", "Crimson Seedless", "Red Globe"],
        growth: { days: year(3), yieldKgHa: 15000, repeat: true },
        sections: [
          {
            label: "Table grapes",
            crops: [
              "Thompson Seedless", "Crimson Seedless", "Red Globe", "Flame Seedless",
              "Autumn Royal", "Sugraone (Superior Seedless)", "Prime Seedless", "Sweet Globe",
              "Midnight Beauty", "Black Seedless",
            ],
          },
          {
            label: "Red wine grapes",
            growth: { days: year(3), yieldKgHa: 8000, repeat: true },
            crops: [
              "Cabernet Sauvignon", "Merlot", "Shiraz (Syrah)", "Pinot Noir", "Cabernet Franc",
              "Malbec", "Grenache", "Petit Verdot", "Mourvèdre", "Cinsault", "Pinotage",
              "Tempranillo",
            ],
          },
          {
            label: "White wine grapes",
            growth: { days: year(3), yieldKgHa: 8000, repeat: true },
            crops: [
              "Chardonnay", "Sauvignon Blanc", "Chenin Blanc", "Semillon", "Riesling", "Muscat",
              "Viognier", "Pinot Gris", "Gewürztraminer", "Colombard",
            ],
          },
          {
            label: "Raisin grapes",
            growth: { days: year(3), yieldKgHa: 10000, repeat: true },
            crops: ["Sultana", "Black Corinth", "Muscat of Alexandria"],
          },
        ],
      },
      {
        key: "trees",
        label: "Trees",
        popular: ["Jacaranda", "Msasa", "Mopane", "Baobab", "Marula"],
        growth: NONE,
        kind: "tree",
        sections: [
          {
            label: "Ornamental",
            crops: [
              "Jacaranda", "Frangipani", "Royal poinciana (flamboyant)",
              "Pride of India (Lagerstroemia)", "Bottlebrush", "Coral tree (Erythrina)",
              "Magnolia", "Golden shower tree", "Weeping willow", "African tulip tree",
              "Tabebuia", "Cassia",
            ],
          },
          {
            label: "Shade",
            crops: [
              "Neem", "Ficus", "Rain tree", "African mahogany", "Sycamore", "Plane tree", "Oak",
              "Maple", "Albizia", "Umbrella thorn",
            ],
          },
          {
            label: "Avenue and street",
            crops: [
              "Peltophorum", "Yellowwood", "Combretum", "Celtis", "Pod mahogany", "Fever tree",
            ],
          },
          {
            label: "Indigenous African",
            crops: [
              "Baobab", "Marula", "Mopane", "Musasa", "Mukwa", "Munondo", "Leadwood",
              "African teak", "Mahogany", "Msasa", "Camel thorn", "Monkey thorn",
              "African ebony", "Sausage tree",
            ],
          },
        ],
      },
      {
        key: "garden",
        label: "Garden and lawn plants",
        popular: ["Kikuyu grass", "Bermuda grass", "Bougainvillea", "Duranta"],
        growth: NONE,
        kind: "garden",
        sections: [
          {
            label: "Lawn grasses",
            crops: [
              "Kikuyu grass", "Bermuda grass", "Zimbabwe grass", "Buffalo grass", "Carpet grass",
              "Zoysia grass", "St Augustine grass", "Centipede grass", "Fescue grass",
              "Perennial ryegrass",
            ],
          },
          {
            label: "Ground covers",
            crops: [
              "Wedelia", "Aptenia", "Gazania", "Vinca", "Dymondia", "Dichondra",
              "Creeping thyme", "Alternanthera",
            ],
          },
          {
            label: "Hedges and screens",
            crops: [
              "Duranta", "Murraya (orange jasmine)", "Eugenia", "Ficus", "Hibiscus", "Dodonaea",
              "Photinia", "Tecoma", "Syzygium", "Bougainvillea",
            ],
          },
          {
            label: "Climbers",
            crops: [
              "Jasmine", "Passion flower", "Wisteria", "Ivy", "Clematis", "Thunbergia",
              "Honeysuckle", "Allamanda", "Pyrostegia",
            ],
          },
          {
            label: "Palms",
            crops: [
              "Royal palm", "Queen palm", "Date palm", "Phoenix palm", "Washingtonia palm",
              "Areca palm", "Bottle palm", "Bismarck palm", "Coconut palm", "Fan palm",
            ],
          },
        ],
      },
    ],
  },
  {
    key: "plantation",
    label: "Plantation",
    examples: "Tea, coffee, sugar cane",
    groups: [
      {
        key: "plantation",
        label: "Plantation crops",
        popular: ["Tea", "Coffee", "Sugarcane", "Macadamia"],
        growth: { days: year(3), yieldKgHa: 3000, repeat: true },
        kind: "tree",
        sections: [
          {
            crops: ["Tea", "Coffee", "Sugarcane", "Macadamia", "Oil palm", "Coconut", "Citrus"],
          },
        ],
      },
    ],
  },
  {
    key: "pasture",
    label: "Pasture and Grassland",
    examples: "Grazing grass and hay",
    groups: [
      {
        key: "grasses",
        label: "Forage grasses",
        popular: ["Rhodes grass", "Napier grass", "Kikuyu grass", "Star grass"],
        growth: { days: 90, yieldKgHa: 6000, repeat: true },
        sections: [
          {
            crops: [
              "Rhodes grass", "Napier grass (elephant grass)", "Kikuyu grass", "Guinea grass",
              "Star grass", "Buffel grass", "Sudan grass", "Forage sorghum", "Setaria grass",
              "Smuts finger grass", "Eragrostis grasses", "Tall fescue", "Italian ryegrass",
              "Timothy grass", "Bermuda grass",
            ],
          },
        ],
      },
      {
        key: "legumes",
        label: "Forage legumes",
        popular: ["Lucerne", "Lablab", "Clover", "Desmodium"],
        growth: { days: 100, yieldKgHa: 4000, repeat: true },
        sections: [
          {
            crops: [
              "Lucerne (alfalfa)", "Lablab", "Desmodium", "Stylo", "Forage cowpeas", "Centro",
              "Siratro", "Sunn hemp", "Mucuna (velvet bean)", "Vetch", "Clover",
              "Forage soybean",
            ],
          },
        ],
      },
      {
        key: "fodder",
        label: "Fodder crops",
        popular: ["Fodder maize", "Fodder sorghum", "Fodder beet", "Oats"],
        growth: { days: 100, yieldKgHa: 8000 },
        sections: [
          {
            crops: [
              "Fodder maize", "Fodder sorghum", "Fodder millet", "Oats", "Fodder beet",
              "Fodder turnips", "Forage rape", "Forage kale",
            ],
          },
        ],
      },
    ],
  },
];

/**
 * Days and yields for single crops (estimates for the agronomists to confirm).
 * "category:Name" wins over "Name" where the same crop differs by use.
 */
const GROWTH_OVERRIDES: Record<string, CropGrowth> = {
  // Cereals
  Maize: { days: 140, yieldKgHa: 4000 },
  Wheat: { days: 120, yieldKgHa: 5000 },
  Rice: { days: 120, yieldKgHa: 3000 },
  Sorghum: { days: 120, yieldKgHa: 1500 },
  "Pearl millet": { days: 90, yieldKgHa: 1000 },
  "Finger millet": { days: 120, yieldKgHa: 1000 },
  Barley: { days: 110, yieldKgHa: 4000 },
  "agronomy:Oats": { days: 110, yieldKgHa: 2500 },
  Teff: { days: 90, yieldKgHa: 1200 },
  // Pulses
  "Common beans": { days: 90, yieldKgHa: 1200 },
  Cowpeas: { days: 80, yieldKgHa: 900 },
  "Bambara groundnuts": { days: 120, yieldKgHa: 800 },
  "Pigeon peas": { days: 150, yieldKgHa: 1000 },
  Chickpeas: { days: 100, yieldKgHa: 1200 },
  "Mung beans": { days: 70, yieldKgHa: 900 },
  "Faba beans": { days: 120, yieldKgHa: 2000 },
  // Oilseeds
  Soybeans: { days: 120, yieldKgHa: 2500 },
  Sunflower: { days: 110, yieldKgHa: 1500 },
  Groundnuts: { days: 120, yieldKgHa: 1500 },
  Sesame: { days: 100, yieldKgHa: 600 },
  Rapeseed: { days: 120, yieldKgHa: 1800 },
  "Oil palm": { days: year(3), yieldKgHa: 10000, repeat: true },
  Coconut: { days: year(6), yieldKgHa: 5000, repeat: true },
  Jatropha: { days: year(2), yieldKgHa: 1500, repeat: true },
  // Fibre
  Cotton: { days: 160, yieldKgHa: 1200 },
  Sisal: { days: year(3), yieldKgHa: 1500, repeat: true },
  Hemp: { days: 110, yieldKgHa: 1500 },
  Kenaf: { days: 120, yieldKgHa: 2500 },
  // Sugar
  Sugarcane: { days: 365, yieldKgHa: 100000, repeat: true },
  "Sugar beet": { days: 180, yieldKgHa: 50000 },
  "Sweet sorghum": { days: 120, yieldKgHa: 30000 },
  Stevia: { days: 120, yieldKgHa: 2000, repeat: true },
  "Sugar palm": { days: year(8), yieldKgHa: null, repeat: true },
  "Sugar maple": { days: year(30), yieldKgHa: null, repeat: true },
  // Vegetables
  Tomato: { days: 110, yieldKgHa: 20000 },
  Cabbage: { days: 90, yieldKgHa: 30000 },
  Onion: { days: 120, yieldKgHa: 20000 },
  Rape: { days: 60, yieldKgHa: 15000 },
  Kale: { days: 60, yieldKgHa: 15000 },
  Spinach: { days: 50, yieldKgHa: 10000 },
  Lettuce: { days: 60, yieldKgHa: 15000 },
  "Butternut squash": { days: 100, yieldKgHa: 15000 },
  "Green beans": { days: 60, yieldKgHa: 8000 },
  Carrot: { days: 90, yieldKgHa: 25000 },
  Beetroot: { days: 70, yieldKgHa: 20000 },
  "Irish potato": { days: 100, yieldKgHa: 20000 },
  "Sweet potato": { days: 120, yieldKgHa: 12000 },
  Cassava: { days: 300, yieldKgHa: 15000 },
  Garlic: { days: 150, yieldKgHa: 6000 },
  "Sweet pepper": { days: 90, yieldKgHa: 15000 },
  Chilli: { days: 100, yieldKgHa: 6000 },
  "Hot pepper": { days: 100, yieldKgHa: 6000 },
  Okra: { days: 60, yieldKgHa: 6000 },
  Cucumber: { days: 55, yieldKgHa: 20000 },
  Watermelon: { days: 90, yieldKgHa: 20000 },
  Pumpkin: { days: 110, yieldKgHa: 12000 },
  "Garden peas": { days: 70, yieldKgHa: 5000 },
  Asparagus: { days: year(2), yieldKgHa: 3000, repeat: true },
  Rhubarb: { days: 365, yieldKgHa: 15000, repeat: true },
  // Fruit
  Mango: { days: year(4), yieldKgHa: 10000, repeat: true },
  Banana: { days: 365, yieldKgHa: 25000, repeat: true },
  Orange: { days: year(3), yieldKgHa: 20000, repeat: true },
  Lemon: { days: year(3), yieldKgHa: 20000, repeat: true },
  Avocado: { days: year(4), yieldKgHa: 8000, repeat: true },
  Macadamia: { days: year(5), yieldKgHa: 3000, repeat: true },
  Pineapple: { days: 540, yieldKgHa: 40000 },
  Papaya: { days: 270, yieldKgHa: 30000, repeat: true },
  "Passion fruit": { days: 270, yieldKgHa: 10000, repeat: true },
  Strawberry: { days: 120, yieldKgHa: 15000, repeat: true },
  Blueberry: { days: year(2), yieldKgHa: 8000, repeat: true },
  Raspberry: { days: year(1), yieldKgHa: 6000, repeat: true },
  Citrus: { days: year(3), yieldKgHa: 20000, repeat: true },
  // Herbs and medicinal
  Moringa: { days: 240, yieldKgHa: 3000, repeat: true },
  "Aloe vera": { days: year(2), yieldKgHa: null, repeat: true },
  Ginger: { days: 240, yieldKgHa: 15000 },
  Turmeric: { days: 270, yieldKgHa: 15000 },
  "horticulture:Garlic": { days: 150, yieldKgHa: 6000 },
  // Plantation
  Tea: { days: year(3), yieldKgHa: 10000, repeat: true },
  Coffee: { days: year(3), yieldKgHa: 1000, repeat: true },
  // Pasture
  "Rhodes grass": { days: 90, yieldKgHa: 8000, repeat: true },
  "Napier grass": { days: 120, yieldKgHa: 20000, repeat: true },
  "pasture:Kikuyu grass": { days: 90, yieldKgHa: 8000, repeat: true },
  "Star grass": { days: 90, yieldKgHa: 8000, repeat: true },
  "pasture:Bermuda grass": { days: 90, yieldKgHa: 8000, repeat: true },
  Lucerne: { days: 90, yieldKgHa: 10000, repeat: true },
  Lablab: { days: 90, yieldKgHa: 4000 },
  Desmodium: { days: 120, yieldKgHa: 6000, repeat: true },
  "Fodder maize": { days: 100, yieldKgHa: 30000 },
  "Fodder sorghum": { days: 90, yieldKgHa: 25000, repeat: true },
  "Fodder beet": { days: 180, yieldKgHa: 60000 },
  "pasture:Oats": { days: 90, yieldKgHa: 6000 },
};

/** Fruit that isn't a tree (no "Tree jobs" for these). */
const NOT_TREES = new Set([
  "Banana", "Pineapple", "Papaya", "Passion fruit", "Strawberry", "Raspberry",
  "Blackberry", "Blueberry", "Cranberry", "Gooseberry", "Currant", "Dragon fruit",
  "Tea", "Coffee", "Sugarcane",
]);

// ── Reading the catalog ───────────────────────────────────────────────────

export interface CropChoice {
  /** Saved as the crop, e.g. "Maize". */
  name: string;
  /** The extra words shown after the name, e.g. "corn". */
  hint: string | null;
  groupKey: string;
  groupLabel: string;
  sectionLabel: string | null;
}

/** "Maize (corn)" -> { name: "Maize", hint: "corn" }. */
export function splitCropLabel(label: string): { name: string; hint: string | null } {
  const match = /^(.*?)\s*\((.+)\)\s*$/.exec(label);
  return match ? { name: match[1], hint: match[2] } : { name: label, hint: null };
}

const nameKey = (name: string) => name.trim().toLowerCase();

export const categoryFor = (key: string | null | undefined): CropCategory | null =>
  CROP_CATEGORIES.find((category) => category.key === key) ?? null;

/** Every crop in a category, each name once (a crop in two groups shows once). */
export function cropChoices(categoryKey: CropCategoryKey, groupKey?: string): CropChoice[] {
  const category = categoryFor(categoryKey);
  if (!category) return [];
  const seen = new Set<string>();
  const out: CropChoice[] = [];
  for (const group of category.groups) {
    if (groupKey && group.key !== groupKey) continue;
    for (const section of group.sections) {
      for (const label of section.crops) {
        const { name, hint } = splitCropLabel(label);
        if (seen.has(nameKey(name))) continue;
        seen.add(nameKey(name));
        out.push({
          name,
          hint,
          groupKey: group.key,
          groupLabel: group.label,
          sectionLabel: section.label ?? null,
        });
      }
    }
  }
  return out;
}

/** The category's "Popular" list: each group's popular crops, in order. */
export function popularChoices(categoryKey: CropCategoryKey): CropChoice[] {
  const all = cropChoices(categoryKey);
  const byName = new Map(all.map((choice) => [nameKey(choice.name), choice]));
  const seen = new Set<string>();
  const out: CropChoice[] = [];
  for (const group of categoryFor(categoryKey)?.groups ?? []) {
    for (const name of group.popular) {
      const choice = byName.get(nameKey(name));
      if (!choice || seen.has(nameKey(name))) continue;
      seen.add(nameKey(name));
      out.push(choice);
    }
  }
  return out;
}

/** Search by name or hint ("corn" finds Maize), starts-with first. */
export function searchCrops(categoryKey: CropCategoryKey, query: string): CropChoice[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const matches = cropChoices(categoryKey).filter(
    (choice) =>
      choice.name.toLowerCase().includes(q) || (choice.hint ?? "").toLowerCase().includes(q),
  );
  const starts = (choice: CropChoice) =>
    choice.name.toLowerCase().startsWith(q) ||
    (choice.hint ?? "").toLowerCase().startsWith(q);
  return [...matches.filter(starts), ...matches.filter((choice) => !starts(choice))];
}

interface FoundCrop {
  group: CropGroup;
  section: CropSection;
}

function findCrop(categoryKey: string | null | undefined, name: string): FoundCrop | null {
  const key = nameKey(name);
  const categories = categoryKey
    ? CROP_CATEGORIES.filter((category) => category.key === categoryKey)
    : CROP_CATEGORIES;
  for (const category of categories) {
    for (const group of category.groups) {
      for (const section of group.sections) {
        if (section.crops.some((label) => nameKey(splitCropLabel(label).name) === key)) {
          return { group, section };
        }
      }
    }
  }
  return null;
}

/** Days to harvest and usual yield; nothing known for a typed-in crop. */
export function cropGrowth(categoryKey: string | null | undefined, name: string): CropGrowth {
  const clean = name.trim();
  const override =
    (categoryKey ? GROWTH_OVERRIDES[`${categoryKey}:${clean}`] : undefined) ??
    GROWTH_OVERRIDES[clean];
  if (override) return override;
  const found = findCrop(categoryKey, clean);
  if (!found) return NONE;
  return found.section.growth ?? found.group.growth;
}

/** Whether "More jobs" adds tree or garden jobs for this crop. */
export function cropKind(categoryKey: string | null | undefined, name: string): CropKind {
  const clean = name.trim();
  const found = findCrop(categoryKey, clean);
  if (!found) return "crop";
  const kind = found.section.kind ?? found.group.kind ?? "crop";
  if (kind === "tree" && NOT_TREES.has(clean)) return "crop";
  return kind;
}

/** The category a crop is listed under, for crops saved before categories. */
export function guessCategory(name: string): CropCategoryKey | null {
  const key = nameKey(name);
  for (const category of CROP_CATEGORIES) {
    for (const group of category.groups) {
      for (const section of group.sections) {
        if (section.crops.some((label) => nameKey(splitCropLabel(label).name) === key)) {
          return category.key;
        }
      }
    }
  }
  return null;
}
