export type Continent = 
  | 'Asia' 
  | 'Africa' 
  | 'North America' 
  | 'South America' 
  | 'Europe' 
  | 'Australia' 
  | 'Antarctica';

export interface Country {
  code: string;
  nameEn: string;
  nameBn: string;
  continent: Continent;
}

export interface ContinentInfo {
  id: Continent;
  nameEn: string;
  nameBn: string;
  count: number;
}
