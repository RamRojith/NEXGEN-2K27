export type ProtocolCategory = 'Technical' | 'Non-Technical';

// Registrations store the original event names; these are the names shown to people.
const EVENT_DISPLAY_NAMES: Record<string, string> = {
  'Paper Presentation': 'HACKXPRESS',
  'Project Expo': 'PROJECT EXPO',
  'Duo Leveling': 'GLITCH HUNTERS',
  'Treasure Hunt': 'MYSTIQUE',
  'Food Frenzy': 'PIXEL BLEND',
  'Cursed Crown': 'FRAME FLIX',
  'Auction Arena': 'FUN FRENZY',
};

export const getEventDisplayName = (event: string) => EVENT_DISPLAY_NAMES[event] ?? event;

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

/** Shown once below the rules of every event by the event page. */
export const JUDGE_DECISION_NOTE = { label: 'Note', value: "Judge's decision is final." };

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
  studentCoordinators: EventCoordinator[];
  staffCoordinators: EventCoordinator[];
}



export const eventProtocols: EventProtocol[] = [
  {
    slug: 'hackxpress',
    title: 'HACKXPRESS',
    category: 'Technical',
    tagline: 'Showcase cutting-edge research in a clear, confident, and impactful presentation.',
    about:
      'HACKXPRESS is designed for students who want to present research ideas, innovative concepts, case studies, or solution-driven findings in AI, data science, and related domains.',
    venue: 'MECH Seminar Hall',
    teamSize: '2–4 Members (Minimum 2, Maximum 4)',
    format: 'PPT Presentation + Q&A',
    image: '/posters/HackXpress.jpg',
    rules: [],
    ruleSections: [
      {
        title: 'Rules and Regulations',
        rules: [
          {
            title: 'Hackathon Duration & Team Size',
            description:
              'The hackathon will run for 3 hours, including a short break. Each team must consist of 2–4 members.',
          },
          {
            title: 'Project Requirements',
            description:
              'Projects must focus on one of the six specified areas. Teams must bring their own IoT or hardware components, if required.',
          },
          {
            title: 'Development',
            description: 'Teams must develop their projects within the allotted time.',
          },
          {
            title: 'Three Stages',
            description: 'Idea & Thinking, Technology & Implementation, and Presentation & Demo.',
          },
          {
            title: 'Participant Guidelines',
            description:
              'Bring your own laptops and gadgets, and ensure their safety. Power sockets and network facilities will be provided.',
          },
        ],
      },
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
        name: 'Mrs. R. Angel Hepzibah, AP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
      {
        name: 'Mrs. S. Pradeepha, AP/AD',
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
    teamSize: '2–4 Members (Minimum 2, Maximum 4)',
    format: 'PPT Presentation + Prototype Demo',
    image: '/posters/project-expo.jpg',
    rules: [
      {
        title: 'Project Eligibility',
        description:
          'Projects must be technical, innovative or research-oriented. Any technology domain is allowed, and projects may be developed before the event.',
      },
      {
        title: 'Presentation Requirements',
        description:
          'PPT/PPTX format, maximum 10–12 slides recommended, covering problem statement, objectives, proposed solution, technology, future scope and conclusion.',
      },
      {
        title: 'Presentation & Q&A',
        description: '5–7 minutes for presentation and 2–3 minutes for Q&A.',
      },
      {
        title: 'Prototype Demonstration',
        description:
          "A working prototype is mandatory. Participants must clearly demonstrate the project's functionality, implementation and practical application.",
      },
      {
        title: 'Originality',
        description:
          'Plagiarism is strictly prohibited. Projects should demonstrate originality and meaningful problem-solving.',
      },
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
    slug: 'glitch-hunters',
    title: 'GLITCH HUNTERS',
    category: 'Technical',
    tagline: 'Think. Code. Debug.',
    about:
      'Glitch Hunter is a three-round technical competition designed to test participants’ programming knowledge, problem-solving skills and debugging abilities.',
    venue: 'Python Lab',
    teamSize: '2–4 Members (Minimum 2, Maximum 4)',
    format: 'Code Quiz + Coding Challenge + Ultimate Glitch Hunter',
    image: '/posters/Glitch%20Hunters.jpg',
    rules: [],
    ruleSections: [
      {
        title: 'Rules and Regulations',
        rules: [
          'Participants must complete each round within the allotted time.',
          'The use of AI tools and external assistance is strictly prohibited.',
          'Plagiarism or malpractice will result in immediate disqualification.',
          'Teams will be ranked based on accuracy and completion time.',
          'Participants must identify and correct the errors within the given time limit.',
        ],
      },
    ],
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
        name: 'Ms. B. Anitha, AP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
    ],
  },
  {
    slug: 'mystique',
    title: 'MYSTIQUE',
    category: 'Non-Technical',
    tagline: 'Follow clues, think fast, and work as a team to unlock the final target first.',
    about:
      'MYSTIQUE is an interactive campus challenge where participants decode clues, move through checkpoints, and combine observation with quick decision-making to reach the final destination.',
    venue: 'RIT Campus',
    teamSize: '2–4 Members (Minimum 2, Maximum 4)',
    format: 'Clue-Based Team Hunt',
    image: '/posters/Mystique.jpg',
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
        name: 'Ms. V. Logapriya, AP/AD',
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
    slug: 'pixel-blend',
    title: 'PIXEL BLEND',
    category: 'Non-Technical',
    tagline: 'Capture the Colour. Create the Collage!',
    about:
      'PIXEL BLEND is a campus photography event where teams capture original photographs that represent an assigned colour and turn them into a creative collage and a geotagged collage.',
    venue: 'C3L03,C3L04',
    teamSize: '2–4 Members (Minimum 2, Maximum 4)',
    format: 'Colour-Theme Photography + Collage Submission',
    image: '/posters/PixelBlend.jpg',
    rules: [],
    ruleSections: [
      {
        title: 'Event Guidelines & Rules',
        rules: [
          {
            title: 'Colour Identification',
            description:
              'Each team must identify the assigned colour and capture photographs that creatively represent it.',
          },
          {
            title: 'Photography & Collage Creation',
            description:
              'Teams must capture photographs and create their collages within the event guidelines and instructions provided by the organisers.',
          },
          {
            title: 'Originality & Location',
            description:
              'Only original photographs captured during the event within the college campus are permitted. AI-generated and previously captured images are strictly prohibited.',
          },
          {
            title: 'Collage Submission',
            description: 'Each team must submit two collages using the same set of photographs:',
            details: [
              'Creative collage featuring 6–9 photographs.',
              'Geotagged collage of the same photographs for location verification.',
            ],
          },
          {
            title: 'Evaluation Criteria',
            description: 'Photographs must maintain at least 70% representation of the assigned colour.',
          },
        ],
      },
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
        name: 'Dr. M. Mukesh Krishnan, ASP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
      {
        name: 'Dr. C. Usharani, AP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
    ],
  },
  {
    slug: 'frame-flix',
    title: 'FRAME FLIX',
    category: 'Non-Technical',
    tagline: 'Capture. Create. Inspire!',
    about:
      'FRAME FLIX is a video creation event where teams shoot and edit original videos on the theme announced for each round, judged on creativity, storytelling, cinematography and editing.',
    venue: 'Gen AI Lab',
    teamSize: '2–4 Members (Minimum 2, Maximum 4)',
    format: 'Theme-Based Video Creation Rounds',
    image: '/posters/Frame%20Flix.jpg',
    rules: [],
    ruleSections: [
      {
        title: 'Rules & Regulations',
        rules: [
          'Participants must follow the given theme for each round and ensure their videos are relevant to the announced topic.',
          'Only original videos created during the event are permitted. Previously recorded and AI-generated videos are strictly prohibited.',
          'Participants must bring their own devices for video recording and editing.',
          'Each team can submit one video per round in MP4 format.',
          "Videos must demonstrate creativity, originality, storytelling, cinematography, editing quality, and theme representation. Humour must be presented respectfully, and the college's name and reputation must be portrayed positively.",
        ],
      },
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
    slug: 'fun-frenzy',
    title: 'FUN FRENZY',
    category: 'Non-Technical',
    tagline: 'Squad up, survive, and outplay rival teams in Free Fire matches.',
    about:
      'FUN FRENZY is a Free Fire gaming event where teams compete in matches on the mode and map announced by the organisers, with winners decided on survival, kills and overall match performance.',
    venue: 'EEE Seminar Hall',
    teamSize: '2–4 Members (Minimum 2, Maximum 4)',
    format: 'Free Fire Team Matches',
    image: '/posters/Fun%20Frenzy.jpg',
    rules: [],
    ruleSections: [
      {
        title: 'Rules & Regulations',
        rules: [
          {
            title: 'Team Participation',
            description: 'Participants must register within the specified team size and report before the match begins.',
          },
          {
            title: 'Game Mode',
            description: 'All matches will be conducted in Free Fire using the mode and map announced by the organisers.',
          },
          {
            title: 'Fair Play',
            description: 'Hacking, cheating, third-party applications, and unfair gameplay are strictly prohibited.',
          },
          {
            title: 'Match Discipline',
            description:
              "Participants must follow the organisers' instructions. Any intentional disruption or misconduct may lead to disqualification.",
          },
          {
            title: 'Winner Selection',
            description:
              'Winners will be decided based on survival, kills, and overall match performance according to the tournament format.',
          },
          {
            title: 'Active Participation',
            description:
              'All participants must actively participate and follow the instructions given by the event coordinators.',
          },
          {
            title: 'Misconduct & Unfair Play',
            description: 'Any form of misconduct, cheating, or unfair play will lead to disqualification.',
          },
        ],
      },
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
        name: 'Ms. K. Dhanalakshmi, AP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
      {
        name: 'Mrs. G. Haritha, AP/AD',
        role: 'Faculty Incharge',
        contact: '',
      },
    ],
  },
];

export const getEventProtocol = (slug: string) =>
  eventProtocols.find((protocol) => protocol.slug === slug);
