
export enum Category {
  TOP = 'Top',
  BOTTOM = 'Bottom',
  SHOES = 'Shoes',
  ACCESSORY = 'Accessory'
}

export enum Occasion {
  CASUAL = 'Casual',
  OFFICE = 'Office',
  PARTY = 'Party'
}

export enum Weather {
  HOT = 'Hot',
  COLD = 'Cold',
  RAINY = 'Rainy'
}

export interface WardrobeItem {
  id: string;
  url: string;
  category: Category;
  occasions: Occasion[];
  weather: Weather[];
  name: string;
}

export interface Outfit {
  id: string;
  items: WardrobeItem[];
  timestamp: number;
}

export interface Filters {
  occasion: Occasion | 'All';
  weather: Weather | 'All';
}
