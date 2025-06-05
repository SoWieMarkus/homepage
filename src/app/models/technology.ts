export type TechnologyCategory = 'frontend' | 'backend' | 'mobile' | 'database' | 'devops' | 'other';

export type Technology = {
  name: string;
  icon: string;
  experience: number;
  category: TechnologyCategory[];
}

