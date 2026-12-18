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
    subtitle: 'How players find and buy games',
    description: "I'm responsible for the store on Xbox consoles, from the services behind it to the screens players see. I also help shape how the store works on PC and the web.",
    bullets: [
      'Build the console store interface and connect it to Xbox services.',
      'Help design how Xbox processes purchases on console, PC, and the web.',
      'Lead technical reviews and help teams get the store ready for major launches.',
      'Check that the store meets platform requirements before release.',
    ],
  },
  {
    id: 'azure',
    category: 'Work',
    title: 'Azure Commerce',
    year: '2020 - 2021',
    subtitle: 'From cloud usage to an invoice',
    description: "Two customers can use the same Azure service and pay different rates. I built billing systems that applied the right prices and benefits to each customer's usage.",
    bullets: [
      'Built the pipelines that applied customer pricing and benefits to usage records.',
      'Adapted billing for global and sovereign clouds, including isolated environments with strict regulatory requirements.',
      'Automated recovery so fewer billing failures needed manual intervention.',
    ],
  },
  {
    id: 'ironman',
    category: 'Research',
    title: 'IRONMAN',
    year: '2020',
    subtitle: "A driver's seat in VR",
    description: "Put on the headset and you see what the car sees. For Berkeley's ROAR project, I built a prototype that lets you drive the car remotely with a steering wheel and pedals.",
    bullets: [
      'Streamed RealSense and CSI camera feeds into an Oculus headset using Unity.',
      'Used a Jetson Nano to turn input from a Logitech wheel and pedals into driving commands.',
      'Showed how researchers could use the rig for training, data collection, and autonomous driving tests.',
    ],
    link: 'https://roar.berkeley.edu/',
    linkLabel: 'Explore ROAR',
  },
  {
    id: 'paper',
    category: 'Research',
    title: 'ICCV Oral Paper',
    year: '2019',
    subtitle: 'A Graph-Based Framework to Bridge Movies and Synopses',
    description: 'Can you find a scene in a movie from a paragraph in its synopsis? Our team studied that question across 328 films. I built tools to help researchers check the matches.',
    bullets: [
      "Helped build the graph-based system that matched passages to scenes on a film's timeline.",
      'Built a React and Flask app for reviewing and annotating those matches.',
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
    subtitle: 'A multiplayer free-for-all built in OpenGL',
    description: "Click to move and your character responds right away, even while the server catches up. I worked on the physics and networking for this arena game in UC San Diego's CSE 125 course.",
    bullets: [
      'Mapped mouse clicks to positions in the game world and used client-side prediction to show movement immediately.',
      'Simplified collision meshes so the server could process each tick faster.',
      'Worked on character abilities, the in-game economy, the interface, and pre-match setup.',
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
    description: 'In this Oculus game, opening a door can move the story forward. The game won Most Polished and Best Sound Effects in a campus-wide competition.',
    bullets: [
      'Built the controls for moving through the world and interacting with objects in VR.',
      'Scripted the doors and story events that connect one chapter to the next.',
    ],
    link: 'https://github.com/roystormstout/A_Happy_Ending_VR_Game',
    linkLabel: 'View source',
  },
  {
    id: 'mahjong',
    category: 'Research',
    title: 'Suphx Mahjong AI',
    year: 'Summer 2017',
    subtitle: 'Learning to play with hidden information',
    description: "In Mahjong, you have to decide what to discard without seeing anyone else's hand. I worked on early research for Suphx, a Mahjong AI that went on to play at an expert level.",
    bullets: [
      'Studied how reinforcement learning could help a player make decisions with incomplete information.',
      "Built a Qt tool to inspect game logs and review the AI's decisions move by move.",
    ],
    link: 'https://www.microsoft.com/en-us/research/project/suphx-mastering-mahjong-with-deep-reinforcement-learning/',
    linkLabel: 'Explore Suphx',
  },
];
