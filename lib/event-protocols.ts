export type ProtocolCategory = 'Technical' | 'Non-Technical';

export interface EventCoordinator {
  name: string;
  role: string;
  contact: string;
}

/** A rule with its own heading, optional description and "Label: value" detail lines. */
export interface ProtocolRuleEntry {
  title: string;
  description?: string;
  details?: string[];
}

export type ProtocolRule = string | ProtocolRuleEntry;

/** A titled group of rules, e.g. "Event Rounds" or "Rules and Regulations". */
export interface ProtocolRuleSection {
  title: string;
  rules: ProtocolRule[];
}

export interface EventProtocol {
  slug: string;
  title: string;
  category: ProtocolCategory;
  tagline: string;
  about: string;
  venue: string;
  teamSize: string;
  format: string;
  image: string;
  rules: ProtocolRule[];
  /** Optional titled rule groups, shown after `rules`. */
  ruleSections?: ProtocolRuleSection[];
  /** Optional highlighted line at the end of the rules, e.g. total duration. */
  ruleSummary?: { label: string; value: string };
  studentCoordinators: EventCoordinator[];
  staffCoordinators: EventCoordinator[];
}



export const eventProtocols: EventProtocol[] = [
  {
    slug: 'paper-presentation',
    title: 'HACKXPRESS',
    category: 'Technical',
    tagline: 'Showcase cutting-edge research in a clear, confident, and impactful presentation.',
    about:
      'Paper Presentation is designed for students who want to present research ideas, innovative concepts, case studies, or solution-driven findings in AI, data science, and related domains.',
    venue: 'MECH Seminar Hall',
    teamSize: '1-4 participants per team',
    format: 'PPT Presentation + Q&A',
    image: '/flyers/paper-presentation.png',
    rules: [
      'Topics must be technical or research oriented.',
      'Participants may choose topics from AI and Data Science, Cyber Security, IoT, Machine Learning, Cloud Computing, Emerging Technologies, or related technical domains.',
      'The presentation must be prepared and presented using PowerPoint format (PPT or PPTX).',
      'A maximum of 10 to 12 slides is recommended.',
      'Each team will get 8 to 10 minutes for the presentation.',
      'An additional 2 to 3 minutes will be allotted for the Q&A session.',
      'Participants must report 30 minutes before the event starts.',
      'Plagiarism is strictly prohibited.',
      'Use of proper citations and references is mandatory.',
      'Judges decision will be final and binding.',
      'Recommended PPT format: Title, Abstract, Introduction, Methodology or Concept, Results or Discussion, Conclusion, and References.',
    ],
    studentCoordinators: [
      {
        name: 'Harshivram. G',
        role: 'Student Coordinator',
        contact: '',
      },
      {
        name: 'Manosri. E',
        role: 'Student Coordinator',
        contact: '',
      },
      {
        name: 'Vishnu. S',
        role: 'Student Coordinator',
        contact: '',
      },
      {
        name: 'Sree Abirami. S',
        role: 'Student Coordinator',
        contact: '',
      },
    ],
    staffCoordinators: [
      {
        name: 'Dr. R. M. Rajeshwari, ASP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
      {
        name: 'Mrs. S. Pradeepha, AP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
      {
        name: 'Mrs. R. Angel Hepzibah, AP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
    ],
  },
  {
    slug: 'project-expo',
    title: 'PROJECT EXPO',
    category: 'Technical',
    tagline: 'Present a working idea, prototype, or model that solves a meaningful problem.',
    about:
      'Project Expo gives participants a platform to demonstrate working prototypes, application concepts, hardware integrations, or deployable problem-solving models to the judges and audience.',
    venue: 'GEN AI Lab',
    teamSize: '1-4 participants per team',
    format: 'PPT Presentation + Prototype Demo',
    image: '/flyers/project-expo.png',
    rules: [
      'Projects must be technical, innovative, or research-oriented.',
      'Participants can develop projects in any technology domain under an open-technology approach.',
      'Projects and prototypes may be developed before the event.',
      'Presentation must be done using PowerPoint format (PPT or PPTX).',
      'A maximum of 10 to 12 slides is recommended.',
      'Each team will get 5 to 7 minutes for the presentation.',
      'An additional 2 to 3 minutes will be allotted for the Q&A session.',
      'Participants must report 30 minutes before the event starts.',
      'Internet connection will be provided by the college.',
      'A working prototype demonstration is required during the presentation.',
      'Plagiarism is strictly prohibited.',
      'Judges decision will be final and binding.',
      'Recommended PPT format: Title, Problem Statement, Objective, Proposed Solution, Technology Used, Future Scope, and Conclusion.',
    ],
    studentCoordinators: [
      {
        name: 'Unni Krishnan. M',
        role: 'Student Coordinator',
        contact: '',
      },
      {
        name: 'Yogadharshan. S',
        role: 'Student Coordinator',
        contact: '',
      },
      {
        name: 'Pradhul Kumar. K',
        role: 'Student Coordinator',
        contact: '',
      },
      {
        name: 'Selva Guru Karthikeyan. P',
        role: 'Student Coordinator',
        contact: '',
      },
    ],
    staffCoordinators: [
      {
        name: 'Dr. M. Ramnath, ASP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
      {
        name: 'Dr. S. V. Anandhi, ASP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
      {
        name: 'Mrs. B. Revathi, AP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
      {
        name: 'Mrs. B. Sankaralakshmi, AP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
    ],
  },
  {
    slug: 'duo-leveling',
    title: 'GLITCH HUNTERS',
    category: 'Technical',
    tagline: 'Think. Code. Debug.',
    about:
      'Glitch Hunter is a three-round technical competition designed to test participants’ programming knowledge, problem-solving skills and debugging abilities.',
    venue: 'Python Lab',
    teamSize: '2 or 4 participants',
    format: 'Code Quiz + Coding Challenge + Ultimate Glitch Hunter',
    image: '/flyers/duo-leveling.png',
    rules: [],
    ruleSections: [
      {
        title: 'Event Rounds',
        rules: [
          {
            title: 'Round 1 – Code Quiz',
            description:
              'An online MCQ-based quiz covering programming concepts, logical reasoning, output prediction and error identification.',
            details: ['Platform: pulse.ramcoad.com', 'Duration: 20 Minutes', 'Qualification: Top 20 Teams'],
          },
          {
            title: 'Round 2 – Coding Challenge',
            description:
              'Participants must solve three coding problems of varying difficulty using C, C++, Java or Python.',
            details: ['Duration: 40 Minutes', 'Qualification: Top 10 Teams'],
          },
          {
            title: 'Round 3 – Ultimate Glitch Hunter',
            description:
              'Participants will be given three programs containing intentional errors. Teams must identify and fix the bugs correctly within the shortest possible time.',
            details: ['Duration: 30 Minutes', 'Winners: Top 3 Teams'],
          },
        ],
      },
      {
        title: 'Rules and Regulations',
        rules: [
          'Participants must complete each round within the allotted time.',
          'The use of AI tools and external assistance is strictly prohibited.',
          'Plagiarism or malpractice will result in immediate disqualification.',
          'Teams will be ranked based on accuracy and completion time.',
          'The judges’ decision will be final.',
        ],
      },
    ],
    ruleSummary: { label: 'Total Duration', value: '90 Minutes' },
    studentCoordinators: [
      {
        name: 'Mathan Kumar. M',
        role: 'Student Coordinator',
        contact: '',
      },
      {
        name: 'Jeyaraj. R',
        role: 'Student Coordinator',
        contact: '',
      },
      {
        name: 'Rithish Krishna. A',
        role: 'Student Coordinator',
        contact: '',
      },
      {
        name: 'Roopa Dharshini. M',
        role: 'Student Coordinator',
        contact: '',
      },
    ],
    staffCoordinators: [
      {
        name: 'Dr. C. Karpagavalli, ASP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
      {
        name: 'Mrs. B. Anitha, AP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
    ],
  },
  {
    slug: 'treasure-hunt',
    title: 'MYSTIQUE',
    category: 'Non-Technical',
    tagline: 'Follow clues, think fast, and work as a team to unlock the final target first.',
    about:
      'Treasure Hunt is an interactive campus challenge where participants decode clues, move through checkpoints, and combine observation with quick decision-making to reach the final destination.',
    venue: 'RIT Campus',
    teamSize: '1-4 participants per team',
    format: 'Clue-Based Team Hunt',
    image: '/flyers/treasure-hunt.png',
    rules: [
      {
        title: 'UNLOCK THE FIRST CLUE',
        description: 'Receive your first mysterious clue. Decode it carefully to discover your starting destination.',
      },
      {
        title: 'REACH & CHALLENGE',
        description: 'Make your way to the destination, where an exciting mini-task awaits you.',
      },
      {
        title: 'COMPLETE & PROGRESS',
        description: 'Successfully complete the assigned task to earn your next clue, leading you to a new destination.',
      },
      {
        title: 'FACE NEW MYSTERIES',
        description:
          'Every destination brings a different challenge. Complete the mini-tasks and unlock clues to continue your journey.',
      },
      {
        title: 'THE FINAL REVELATION',
        description:
          'Follow the final clue to reach the ultimate destination. Complete the journey and prove your mystery-solving skills!',
      },
    ],
    studentCoordinators: [
      {
        name: 'Alagu Siva Sambath. A',
        role: 'Student Coordinator',
        contact: '',
      },
      {
        name: 'Pathma Priya. P',
        role: 'Student Coordinator',
        contact: '',
      },
      {
        name: 'Lokesh. P',
        role: 'Student Coordinator',
        contact: '',
      },
      {
        name: 'Muthukumari. S',
        role: 'Student Coordinator',
        contact: '',
      },
    ],
   staffCoordinators: [
      {
        name: 'Mrs. V. Logapriya, AP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
      {
        name: 'Mrs. C. Krishnakala, AP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
    ],
  },
  {
    slug: 'food-frenzy',
    title: 'PIXEL BLEND',
    category: 'Non-Technical',
    tagline: 'A fast, fun reaction challenge built around surprise food combos and high-energy rounds.',
    about:
      'Food Frenzy is a light-hearted entertainment event where participants face surprise combinations, mini-round tasks, and expression-based challenges designed to test confidence and composure.',
    venue: 'C3L03,C3L04',
    teamSize: '2-4 participants per team',
    format: '4 Rounds + Weird Food Challenge',
    image: '/flyers/food-frenzy.png',
    rules: [
      'Two teams will be selected randomly for the challenge.',
      'Each team must choose a team leader.',
      'Team leaders will perform the tasks during the game rounds.',
      'There will be 4 rounds, and the team that loses will take the Weird Food Challenge.',
      'Round 1 is Biscuit Slide: the player must move a biscuit from the forehead to the mouth without using hands within 1 minute.',
      'Round 2 is Water Word Guess: one player says a word with a mouth full of water, and the teammate must guess the word within 1 minute.',
      'Round 3 is Bottle Flip: the player must successfully flip a bottle and land it upright.',
      'Round 4 is a Surprise Task, which will be announced during the event.',
      'In Weird Food Challenge Option 1, participants must pick 2 to 3 random foods from the Mystery Box, mix them, and eat within 30 seconds or complete a dare.',
      'In Weird Food Challenge Option 2, the dice decides the task: 1 means choose any food to eat, 2 or 3 means eat half of the weird food, 4 or 5 means eat the full portion, and 6 means eat a mystery food.',
      'Participants must eat without reacting, or they must do a dare.',
      'All food items used in the event will be safe to eat.',
    ],
    studentCoordinators: [
      {
        name: 'Tveshin Saisundar. B',
        role: 'Student Coordinator',
        contact: '',
      },
      {
        name: 'Mahima. K',
        role: 'Student Coordinator',
        contact: '',
      },
      {
        name: 'Venkatesh. P',
        role: 'Student Coordinator',
        contact: '',
      },
      {
        name: 'Sri Viji. R',
        role: 'Student Coordinator',
        contact: '',
      },
    ],
    staffCoordinators: [
      {
        name: 'Dr. C. Usharani, AP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
      {
        name: 'Dr. M. Mukesh Krishnan, ASP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
    ],
  },
  {
    slug: 'cursed-crown',
    title: 'FRAME FLIX',
    category: 'Non-Technical',
    tagline: 'Claim the crown through online eliminator battles, sharp calculation, and bullet tie-break nerves.',
    about:
      'Cursed Crown is an online chess competition for teams of 2 to 4 members where participants advance through direct eliminator rounds under rapid time control, with bullet tie-breaks used to decide drawn matches.',
    venue: 'Gen AI Lab',
    teamSize: 'Individual',
    format: 'Online Eliminator Matches',
    image: '/flyers/cursed-crown.png',
    rules: [
      'Participation is team-based Individualy.',
      'Mode of play is online.',
      'All rounds will be conducted as eliminator matches.',
      'Group stage matches will be played with 5 minutes per player.',
      'Semi-finals and the final will be played with 10 minutes per player.',
      'The winner of each match will directly qualify for the next round.',
      'In case of any draw, including agreed draw, stalemate, repetition, or insufficient material, the winner will be decided by a bullet match with 1 minute per player.',
      'The decision of the coordinators will be final, and no disputes will be entertained.',
    ],
    studentCoordinators: [
      {
        name: 'Devaivaraj. S',
        role: 'Student Coordinator',
        contact: '',
      },
      {
        name: 'Venkateshwari. M',
        role: 'Student Coordinator',
        contact: '',
      },
      {
        name: 'Ganesh Ram. P S',
        role: 'Student Coordinator',
        contact: '',
      },
      {
        name: 'Subharna Rekha. S',
        role: 'Student Coordinator',
        contact: '',
      },
    ],
    staffCoordinators: [
      {
        name: 'Mrs. M. Santhikala, AP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
      {
        name: 'Mr. P. Esakki Raj, AP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
    ],
  },
  {
    slug: 'auction-arena',
    title: 'FUN FRENZY',
    category: 'Non-Technical',
    tagline: 'Test IPL knowledge, build a legal squad under a Rs75 Crore purse, and win through strategy-driven online rounds.',
    about:
      'Auction Arena is an online cricket strategy event inspired by professional league auctions. Teams begin with an IPL quiz screening round, move into a live player auction with a fixed purse, and then compete in online Super Over matches to decide the champions. Success depends on IPL knowledge, smart bidding, legal squad building, and quick tactical decisions.',
    venue: 'EEE Seminar Hall',
    teamSize: '4 participants per team',
    format: 'Online IPL Quiz + Player Auction ',
    image: '/flyers/auction-arena.png',
    rules: [
      'Each team must consist of 2 to 4 members, and the event will be conducted online.',
      'Round 1 is an online IPL quiz with 20 questions based only on IPL seasons from 2008 onward.',
      'Each team must submit only one quiz response and complete it within the announced time limit.',
      'The top 8 teams from the quiz round will qualify for the Player Auction round, and ties will be decided by the fastest submission time.',
      'Each shortlisted team will receive a purse of Rs75 Crore for the auction.',
      'Each team must purchase exactly 15 players during the auction.',
      'Players will be introduced with base prices, and teams must bid above the base price within the time limit fixed by the organizers.',
      'If two teams bid at the same time, the auctioneer will decide which bid was placed first, and teams must wait for the auctioneer confirmation before continuing.',
      'Only one member from each team is allowed to place bids, no team may exceed the Rs75 Crore purse limit, and the auctioneer decision will be final.',
      'Every final squad must contain 15 players in total: 10 Indian players, 5 foreign players, at least 3 uncapped Indian players, and at least 2 wicketkeepers.',
      'Any team that fails to satisfy the team-composition rules will be eliminated from the competition.',
      'After the auction, organizers will assign player points based on IPL performance and value, and the top 4 teams by total squad points will advance to the online Super Over round.',
      'The 4 qualified teams will be split into 2 matchups, each matchup will play one online Super Over, and the 2 winners will advance to the Grand Final.',
      'The Grand Final will be played as a final Super Over match, and if a Super Over ends in a tie, another Super Over may be played or the team with higher squad points will be declared the winner.',
      'Participants must maintain fair play and discipline at all times, and any unfair behavior may lead to disqualification.',
    ],
    studentCoordinators: [
      {
        name: 'Vijayaguru. S',
        role: 'Student Coordinator',
        contact: '',
      },
      {
        name: 'Nirmala Devi. P',
        role: 'Student Coordinator',
        contact: '',
      },
      {
        name: 'Gopikannan. K',
        role: 'Student Coordinator',
        contact: '',
      },
      {
        name: 'Vaishnavi. R J',
        role: 'Student Coordinator',
        contact: '',
      },
    ],
    staffCoordinators: [
      {
        name: 'Mrs. G. Haritha, AP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
      {
        name: 'Mrs. K. Dhanalakshmi, AP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
    ],
  },
];

export const getEventProtocol = (slug: string) =>
  eventProtocols.find((protocol) => protocol.slug === slug);
