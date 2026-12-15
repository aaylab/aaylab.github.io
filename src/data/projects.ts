export interface ProjectItem {
  slug: string;
  title: string;
  description: string;
  fullStory: string;
  tags: string[];
  coverImage?: string;
  liveUrl?: string;
  githubUrl?: string;
  year: string;
  status: "Active" | "Completed" | "Research";
}

export const PROJECTS: ProjectItem[] = [
  {
    slug: "smolwam-robot-manipulation",
    title: "SmolWAM — Latent World-Action Model",
    year: "2026",
    status: "Research",
    description:
      "Co-developed a latent world-action model for robotic manipulation on edge devices (NeurIPS 2026 Workshop), running 11× faster with 18.5× fewer operations.",
    tags: ["Python", "PyTorch", "MuJoCo", "World Models", "INT8 Quantisation"],
    githubUrl: "https://github.com/PontentialProgrammer",
    fullStory: `
      <h2>Overview</h2>
      <p>Co-authored and presented at the <strong>NeurIPS 2026 Workshop on Robot Learning with World Models</strong> (with T. Owolabi, H. Olawore, and F. Adelakun), SmolWAM brings world-action robotic manipulation policies to resource-constrained edge hardware.</p>
      
      <h2>Key Results</h2>
      <ul>
        <li><strong>95.5% Success Rate</strong> on LIBERO simulated robot-manipulation tasks (compared to 98.2% full baseline).</li>
        <li><strong>11× Faster Inference</strong> with <strong>18.5× fewer operations</strong>, unlocking real-time edge deployment.</li>
        <li>Tested INT8 quantisation and layer-pruning experiments on a 2-billion-parameter World Action Model (Cosmos Policy).</li>
      </ul>
    `,
  },
  {
    slug: "6dof-robotic-manipulator",
    title: "Low-Cost 6-DOF Robotic Manipulator",
    year: "2025",
    status: "Completed",
    description:
      "Designed and prototyped an autonomous 6-DOF robotic arm for object sorting, matching the $4,000 Widow 250X at <60% of the cost.",
    tags: ["Python", "MuJoCo", "Inverse Kinematics", "Arduino/STM32", "Fusion 360"],
    githubUrl: "https://github.com/PontentialProgrammer",
    fullStory: `
      <h2>Engineering &amp; Software Architecture</h2>
      <p>Led the software team to design and prototype a full 6-DOF robotic arm capable of autonomous object sorting and live pick-and-place execution—demonstrated live at Google Developers Group's Tech Fest to 50+ attendees.</p>
      
      <h2>Highlights</h2>
      <ul>
        <li>Implemented custom forward and inverse kinematics algorithms for accurate end-effector positioning and smooth trajectory planning.</li>
        <li>Simulated and validated control loops in MuJoCo before deploying to embedded STM32/Arduino hardware.</li>
        <li>Achieved performance comparable to the $4,000 Widow 250X manipulator at under 60% of the build cost.</li>
      </ul>
    `,
  },
  {
    slug: "clive-climate-planner",
    title: "CLIVE — Neighbourhood Climate Resilience Planner",
    year: "2026",
    status: "Completed",
    description:
      "AI-assisted interactive climate risk & flood mitigation planner built with React, Vite, Tailwind CSS, and Gemini API (Hult Prize entry).",
    tags: ["React", "Vite", "Tailwind CSS", "Gemini API", "Vercel"],
    githubUrl: "https://github.com/PontentialProgrammer",
    fullStory: `
      <h2>Purpose</h2>
      <p>Entered in the Hult Prize competition, CLIVE analyses local neighbourhoods via an interactive map to highlight hyper-local climate risks and recommend actionable urban interventions.</p>
      
      <h2>Modules Built</h2>
      <ul>
        <li><strong>Flood Mitigation:</strong> Uses high-resolution terrain data to identify runoff risks and recommend optimal bioswale placements.</li>
        <li><strong>Carbon Sink Analysis:</strong> Quantifies neighbourhood sequestration, modelling high-efficiency vegetation at up to 0.31 kg C/m²/yr.</li>
        <li><strong>Urban Cooling Estimator:</strong> Estimates cooling benefits (~2.5°C) across different greening scenarios.</li>
      </ul>
    `,
  },
  {
    slug: "usumm",
    title: "USUMM — YouTube-to-Blog AI Converter",
    year: "2025",
    status: "Completed",
    description:
      "Full-stack Python & Flask platform converting YouTube video feeds into structured, creator-voiced blog articles via Gemini 1.5/2.5 Flash.",
    tags: ["Python", "Flask", "Gemini API", "OAuth 2.0", "YouTube Data API"],
    githubUrl: "https://github.com/PontentialProgrammer",
    fullStory: `
      <h2>Architecture &amp; Resilience</h2>
      <p>USUMM transforms YouTube subscriptions into clean, readable articles while preserving the creator's original voice.</p>
      
      <h2>Engineering Highlights</h2>
      <ul>
        <li>Integrated YouTube Data API v3 with OAuth 2.0 session tokens for a personalised dashboard supporting 100+ channel subscriptions.</li>
        <li>Implemented exponential backoff algorithms to handle 429 rate limits and transient failures, boosting stability by 30%.</li>
        <li>Engineered structured prompting pipelines outputting clean, injectable HTML.</li>
      </ul>
    `,
  },
  {
    slug: "byit",
    title: "BYIT — E-Commerce Platform",
    year: "2025",
    status: "Completed",
    description:
      "Full-stack e-commerce web application built with PHP, CodeIgniter, MySQL, and RESTful APIs during my internship at VAS2NETS Technologies.",
    tags: ["PHP", "CodeIgniter", "MySQL", "JavaScript", "REST APIs"],
    githubUrl: "https://github.com/PontentialProgrammer",
    fullStory: `
      <h2>Overview</h2>
      <p>Developed a full-stack e-commerce web application (BYIT) with RESTful APIs for product loading, carts, and checkout flows, alongside optimised MySQL queries and responsive front-end interfaces.</p>
    `,
  },
];
