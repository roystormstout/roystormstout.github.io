export const profile = {
  name: 'Roy Guo',
  role: 'Full-stack engineer & creator',
  github: 'https://github.com/roystormstout',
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
    subtitle: 'From browsing to checkout',
    description: 'I build the Xbox console storefront and connect the screens players use to the services that process purchases. I also help design checkout across console, PC, and the web.',
    bullets: [
      'Lead technical reviews across teams and help shape the architecture of the next Xbox storefronts.',
      'Oversee the console store’s readiness for major launches, including checks against Xbox platform requirements.',
    ],
  },
  {
    id: 'azure',
    category: 'Work',
    title: 'Azure Commerce',
    year: '2020 - 2021',
    subtitle: 'From usage to invoice',
    description: 'I built the pipelines that turn Azure usage into charges at each customer’s rate. I also automated recovery so fewer billing failures needed a manual fix.',
    bullets: [
      'Designed how the billing system processes pricing and benefits for each customer.',
      'Adapted billing for global and sovereign clouds, including isolated environments with strict regulatory requirements.',
    ],
  },
  {
    id: 'ironman',
    category: 'Research',
    title: 'IRONMAN',
    year: '2020',
    subtitle: 'Remote driving in VR',
    description: 'I built a driving rig for Berkeley’s ROAR project. An Oculus headset shows what the car sees, and a Jetson Nano translates steering and pedal inputs into driving commands.',
    bullets: [
      'Built the driver’s view in Unity with RealSense and CSI camera feeds.',
      'Connected a Logitech wheel and pedals to the remote car.',
      'Demonstrated the rig for driver training, data collection, and autonomous driving tests.',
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
    description: 'Given a paragraph from a synopsis, our system finds the matching part of a film by comparing the order of events and how characters interact. I built a React and Flask app to review and annotate matches across 327 films.',
    bullets: [
      'Contributed to the matching system for the paper “A Graph-Based Framework to Bridge Movies and Synopses.”',
      'Calculated motion energy for film segments and keyframes before matching.',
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
    description: 'I used client-side prediction so players could move the instant they clicked, without waiting for the server. Simpler collision meshes also let the server process each tick faster.',
    bullets: [
      'Worked on physics and networking for our OpenGL arena game in UC San Diego’s CSE 125 course.',
      'Mapped mouse clicks to positions in the game world.',
      'Helped build character abilities, the in-game economy, the interface, and pre-match setup.',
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
    description: 'I built the movement controls and scripted the doors that take players between chapters. Our Oculus game won Most Polished and Best Sound Effects in a campus-wide competition.',
    bullets: [
      'Built the controls for interacting with objects in VR.',
      'Wrote the triggers that connect player actions to story events.',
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
    description: 'How do you choose a tile without seeing the other players’ hands? I built a Qt tool to step through game logs and study Suphx’s decisions one move at a time.',
    bullets: [
      'Studied how reinforcement learning could help a player make decisions with incomplete information.',
      'Contributed to early research on Suphx, which went on to play Mahjong at an expert level.',
    ],
    link: 'https://www.microsoft.com/en-us/research/project/suphx-mastering-mahjong-with-deep-reinforcement-learning/',
    linkLabel: 'Explore Suphx',
  },
];
