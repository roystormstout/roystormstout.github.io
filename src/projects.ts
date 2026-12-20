export const profile = {
  name: 'Roy Guo',
  role: 'Full-stack engineer & game maker',
  github: 'https://github.com/roystormstout',
  linkedin: 'https://www.linkedin.com/in/glfeng/',
};

export type Project = {
  id: 'xbox' | 'azure' | 'ironman' | 'paper' | 'killstreak' | 'happyEnding' | 'mahjong';
  category: 'Work' | 'Research' | 'Play';
  title: string;
  year: string;
  subtitle: string;
  description: string;
  bullets: readonly string[];
  link?: string;
  linkLabel?: string;
};

export const projects: readonly Project[] = [
  {
    id: 'xbox',
    category: 'Work',
    title: 'Xbox Store',
    year: '2021 - Present',
    subtitle: 'Store features and game launches',
    description: 'I build new features for the Xbox console storefront and lead technical reviews across teams. I work directly with publishers to showcase their games across Xbox.',
    bullets: [
      'Help shape the storefront architecture and prepare the store for major game launches.',
      'Also contribute to checkout design across console, PC, and the web.',
    ],
  },
  {
    id: 'azure',
    category: 'Work',
    title: 'Azure Commerce',
    year: '2020 - 2021',
    subtitle: 'From usage to invoice',
    description: 'I built Azure billing pipelines for global and sovereign clouds. I automated recovery so fewer billing failures needed a manual fix.',
    bullets: [
      'Designed how the pipelines apply each customer’s rates and benefits to their usage.',
      'Adapted billing to run in isolated environments with strict regulatory requirements.',
    ],
  },
  {
    id: 'ironman',
    category: 'Research',
    title: 'IRONMAN',
    year: '2020',
    subtitle: 'Remote driving in VR',
    description: 'I built a VR rig for Berkeley’s ROAR project. Drivers see through the car’s cameras and steer it with a physical wheel and pedals.',
    bullets: [
      'Built the Oculus driver’s view in Unity using RealSense and CSI camera feeds.',
      'Used a Jetson Nano to translate Logitech wheel and pedal inputs into driving commands.',
    ],
    link: 'https://roar.berkeley.edu/',
    linkLabel: 'Explore ROAR',
  },
  {
    id: 'paper',
    category: 'Research',
    title: 'Finding Scenes by Plot',
    year: '2019',
    subtitle: 'Oral presentation at ICCV 2019',
    description: 'Our system matches synopsis paragraphs to film scenes by comparing event order and character interactions. I built the annotation tool for a dataset of 327 films.',
    bullets: [
      'Used React and Flask to let reviewers check which scene matched each paragraph.',
      'Calculated motion energy for film segments and keyframes before graph matching.',
    ],
    link: 'https://openaccess.thecvf.com/content_ICCV_2019/papers/Xiong_A_Graph-Based_Framework_to_Bridge_Movies_and_Synopses_ICCV_2019_paper.pdf',
    linkLabel: 'Read the paper',
  },
  {
    id: 'killstreak',
    category: 'Play',
    title: 'KillStreak',
    year: '2019',
    subtitle: 'A multiplayer free-for-all',
    description: 'I used client-side prediction so players could move the instant they clicked. I also simplified collision meshes to speed up each server tick.',
    bullets: [
      'Mapped mouse clicks to positions in our 3D arena.',
      'Helped build character abilities and the in-game economy for our OpenGL game at UC San Diego.',
    ],
    link: 'https://github.com/roystormstout/cse125-sp19-group3',
    linkLabel: 'View source',
  },
  {
    id: 'happyEnding',
    category: 'Play',
    title: 'A Happy Ending',
    year: '2018',
    subtitle: 'A VR story behind closed doors',
    description: 'I built the VR movement controls and scripted the doors between chapters. Our Oculus game won Most Polished and Best Sound Effects in a campus-wide competition.',
    bullets: [
      'Implemented controls for interacting with objects in VR.',
      'Linked player actions to story events through scripted triggers.',
    ],
    link: 'https://github.com/roystormstout/A_Happy_Ending_VR_Game',
    linkLabel: 'View source',
  },
  {
    id: 'mahjong',
    category: 'Research',
    title: 'Suphx Mahjong AI',
    year: 'Summer 2017',
    subtitle: 'How an AI chooses what to discard',
    description: 'Keep the four to complete a run, or discard it? I built a Qt replay tool to inspect Suphx’s decisions one turn at a time.',
    bullets: [
      'Replayed game logs to examine which tiles Suphx kept or discarded.',
      'Studied how reinforcement learning could guide play without access to opponents’ hands.',
    ],
    link: 'https://www.microsoft.com/en-us/research/project/suphx-mastering-mahjong-with-deep-reinforcement-learning/',
    linkLabel: 'Explore Suphx',
  },
];
