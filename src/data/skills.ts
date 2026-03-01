export type Skill = {
    name: string;
    level: number; // 0 - 100, 百分比
    category: string;
  };
  
  export const skills: Skill[] = [
    { name: 'C', level: 85, category: 'Programming Languages' },
    { name: 'C++', level: 90, category: 'Programming Languages' },
    { name: 'Python', level: 80, category: 'Programming Languages' },
    { name: 'Linux', level: 88, category: 'Operating Systems' },
    { name: 'Git', level: 75, category: 'Version Control' },
    // 以后随时增删
  ];