export const contact = {
  email: 'yassirbenmoussa357@gmail.com',
  phone: '+212 619-334695',
  github: 'https://github.com/kratos606',
  linkedin: 'https://www.linkedin.com/in/yassir-benmoussa/',
}

export const projects = [
  {
    name: 'CodeKombat',
    tools: 'Node.js, Express, MongoDB, Docker, React',
    description:
      'A programming challenge platform with a live editor, isolated code execution in Docker containers, and multiple sign-in methods.',
    repo: 'codekombat',
  },
  {
    name: 'Portal',
    tools: 'Three.js, Cannon.js',
    description:
      'My original 3D browser experiment in first-person movement, rigid-body physics, and teleportation. I revisited those ideas in YB Labs with Ammo.js.',
    repo: 'portal',
    demo: 'https://kratos606.github.io/portal/',
  },
  {
    name: 'Chessboard Recognizer',
    tools: 'Python, OpenCV, PyTorch',
    description:
      'A computer vision pipeline that finds a chessboard in a photo, classifies the pieces and converts the position to FEN notation.',
    repo: 'chessboard-recogniser',
    demo: 'https://huggingface.co/spaces/salominavina/chessboard-recognizer',
  },
]

export const experience = [
  {
    company: 'ARDisplay',
    title: 'Full-Stack Developer',
    dates: 'Dec 2024 - Present',
    details: [
      'Rebuilt marketing and application frontends in Next.js, React and TypeScript, including authentication and an API portal.',
      'Built a reusable Three.js viewer, improved gesture controls and real-time shadows in AdvancedAR, and developed ILove3DM, a browser-based 3D editor with over 20 model utilities.',
      'Built a 3D asset community with Stripe payments and AI tools for text-to-3D, retexturing and remeshing.',
      'Integrated Shopify using Remix, Prisma and GraphQL, ported the app to WordPress and YouCan, and automated multilingual AI workflows with n8n for iloveai.',
    ],
  },
  {
    company: 'Hospitality client',
    title: 'Frontend Developer / Freelance',
    dates: 'Nov 2025 - Feb 2026',
    details: [
      'Built a multilingual, multi-currency reservation flow with service selection, payment and cancellation policies in three steps.',
      'Developed real-time room calendars, reports, inventory controls and guest registration forms with PDF export.',
    ],
  },
  {
    company: 'Prosoft Agency',
    title: 'Full-Stack Developer / Freelance',
    dates: 'Nov 2025 - Feb 2026',
    details: [
      'Delivered prosoft.agency, integrating Google Calendar and Meet for bookings and automatic French and Arabic translations for the blog.',
      'Designed AI Commerce, a Shopify and Stripe SaaS with an embeddable shopping assistant, a product recommendation widget and an npm package.',
    ],
  },
  {
    company: 'Edtrust',
    title: 'Full-Stack Developer / Freelance',
    dates: 'May 2025 - Aug 2025',
    details: [
      'Built a production RAG system with query routing and answer grading and developed asynchronous MCP servers for Playwright and MySQL.',
      'Reduced database migration batches from hours to under a minute. Shipped client-side OCR and a reusable Laravel 12 and Vue 3 store.',
    ],
  },
  {
    company: 'Perwork',
    title: 'Frontend Developer / Freelance',
    dates: 'Jun 2025',
    details: [
      'Delivered a multilingual business dashboard for projects, finance, HR, fleet and time tracking, with schema validation and over ten server-paginated data tables using Vue Query and Pinia.',
    ],
  },
  {
    company: 'Softcactus',
    title: 'Full-Stack Intern',
    dates: 'Oct 2024 - Jan 2025',
    details: [
      'Built multilingual healthcare websites and admin tools, managed deployment and provisioned databases.',
    ],
  },
]

export const skills = [
  ['Languages', 'JavaScript, TypeScript, Python, PHP, C++'],
  [
    'Frontend & 3D',
    'React, Next.js, Vue 3, React Native, Tailwind CSS, Material UI, shadcn/ui, Radix, Three.js, WebXR',
  ],
  ['Backend & APIs', 'Node.js, Express, Django, Laravel, REST, GraphQL'],
  ['Storage', 'MySQL, MongoDB, Prisma, SQLite, S3'],
  ['Machine learning', 'PyTorch, TensorFlow, OpenCV, LangGraph, ChromaDB, Gemini, retrieval-augmented generation'],
  ['Tools', 'Docker, Vercel, CI/CD, n8n, Git, Playwright'],
]

export const tabs = ['Profile', 'Projects', 'Experience', 'Skills', 'Contact']

export const chambers = [
  {
    name: 'Counterweight',
    objective: 'Carry the cube through a portal to the red switch.',
    intro: 'Welcome to YB Labs. I am Iris. The portals are linked. The cube would like a lift.',
    hint: 'Move near the cube and pick it up. Walk through the blue portal on the left, then drop the cube on the red switch across the gap.',
    solved: 'Excellent. You and the cube are now colleagues.',
    file: 'A problem worth solving',
    tab: 0,
    note: 'I am Yassir, a full-stack engineer in Morocco. I like projects where I have to learn something new. I start with the hardest unknown, test a small version, then build the real thing.',
  },
  {
    name: 'Line of sight',
    objective: 'Route the laser into the receiver.',
    intro: 'Two endpoints. One connection. A surprisingly accurate model of API integration.',
    hint: 'Fire one portal at the red laser impact on the left white wall. Fire the other at the target on the right white wall. Stay clear of the beam.',
    solved: 'Signal received. No documentation required. This time.',
    file: 'From photos to chess positions',
    tab: 1,
    note: 'For Chessboard Recognizer, I used OpenCV to isolate a board and PyTorch to identify its pieces. A photograph becomes a position that a chess engine can read.',
  },
  {
    name: 'Light span',
    objective: 'Build a light bridge and deliver the cube.',
    intro: 'This bridge is made of light. We checked the load rating just for you.',
    hint: 'Put one portal at the end of the light strip on the right. Turn around and fire the other at the white wall behind the start. Carry the cube over the new bridge to the switch.',
    solved: 'A bridge from a wall. Yassir calls that a reusable component.',
    file: 'Building for the browser',
    tab: 2,
    note: 'At ARDisplay, I built a reusable 3D viewer and an in-browser editor. The work ran from WebXR gestures and real-time shadows to Shopify integration and payments.',
  },
  {
    name: 'Updraft',
    objective: 'Power the lift and reach the upper gallery.',
    intro: 'The lift has no buttons. It does, however, have a ceiling. Look up.',
    hint: 'Drop the cube on the nearby switch. Shoot one portal into the white ceiling above the funnel and the other onto the white wall of the high ledge. Step into the spiral and let go of the controls.',
    solved: 'Altitude achieved. Your relationship with gravity is being reviewed.',
    file: 'Learning across the stack',
    tab: 3,
    note: 'My toolbox includes React, Laravel, Django, Three.js, and machine learning. At Edtrust I built RAG pipelines and cut database migration batches from hours to under a minute.',
  },
  {
    name: 'Feedback loop',
    objective: 'Deliver the cube, then reconnect the laser.',
    intro: 'Your last test needs two links. Unfortunately, we issued only one pair of portals.',
    hint: 'Link a near white wall to the far gallery. Take the cube through and drop it on the switch. From the gallery, replace both portals: link the red impact to the target behind the receiver.',
    solved: 'All tests passed. Please proceed to the totally unnecessary dessert department.',
    file: 'Your next challenge',
    tab: 4,
    note: 'The most interesting part of a brief is often the question nobody has answered yet. If you have one of those, I would love to hear it.',
  },
  {
    name: 'The cake is real',
    objective: 'Walk up to the cake to take a slice.',
    intro: 'The cake is real. I supervised the baking. Remotely. Thank you for visiting YB Labs.',
    hint: 'Approach the cake and interact with it to finish your visit.',
    solved: 'Enjoy your slice. I have already sent the crumbs to quality control.',
    file: 'Thanks for playing',
    tab: 4,
    note: 'You made it through every chamber. Have another challenge for me? Tell me what you want to build.',
  },
]

export const lastTest = chambers.length - 1
export const number = (n: number) => String(n).padStart(2, '0')
