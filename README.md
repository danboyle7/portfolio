# Terminal Portfolio

A Next.js portfolio with a keyboard-driven green terminal in a Three.js workstation and a separate modern view.

![Terminal Portfolio](./private/preview.png)

## Features

### Interactive Terminal
- Fully functional command-line interface with tab completion
- Command history navigation (↑/↓ arrows)
- Environment variables support
- File system navigation (`cd`, `ls`, `cat`, `pwd`)

### Interactive Applications
- **Portfolio Hub** - Browse experience, skills, projects, education, and hobbies
- **Blog** - Interactive searchable blog with full post viewing
- **Contact** - Look up contact details and social profiles
- **Snake** - Classic snake game, playable in the terminal
- **Hidden Easter Eggs** - Discover secrets hidden throughout the system

### Visual Effects
- Authentic CRT monitor display with scanlines and vignette
- Matrix rain animation
- Glitch effects
- Boot sequence animation
- Modeled CRT with mechanical power and zoom switches and a brightness thumbwheel
- Animated lava lamp, steaming coffee, working keyboard and a local-time clock

### 📱 Responsive Design
- Scales gracefully from desktop to mobile
- Focus mode enlarges the CRT on desktop and uses a full-width terminal on small screens
- Text-only fallback for browsers without WebGL 2
- Font scaling optimized for readability at all sizes

## Commands

| Command | Description |
|---------|-------------|
| `help` | Display available commands |
| `portfolio` | Open the interactive portfolio hub |
| `skills` | View technical skills |
| `experience` | View work history |
| `education` | View academic background |
| `projects` | View portfolio projects |
| `contact` | Open contact information app |
| `blog` | Interactive blog viewer |
| `about` | About this terminal |
| `clear` | Clear the terminal |
| `snake` | Play snake game |

## Getting Started

### Prerequisites
- Node.js 23+
- pnpm (recommended) or npm

### Installation

```bash
# Clone the repository
git clone https://gitlab.com/public-danboyle7/portfolio.git
cd portfolio

# Install dependencies
pnpm install

# Generate content from YAML files
pnpm run generate-content

# Start development server
pnpm dev
```

Open [the terminal](http://localhost:3000/#terminal) or [choose a portfolio view](http://localhost:3000).

Use the physical keyboard or the modeled keys to enter a command or a menu number. Enter skips the Linux boot sequence. F1 opens help, F2 switches between desk and focus views, and Escape closes help or leaves focus. Drag the desk to change the camera angle and double-click to reset it. On phones, the keyboard control outside the CRT opens the device keyboard.

### Building for Production

```bash
pnpm run build
pnpm start
```

## Content Management

All portfolio content is managed through YAML files in the `/content` directory:

- `experience.yaml` - Work history and roles
- `skills.yaml` - Technical skills with proficiency levels
- `education.yaml` - Academic background
- `contact.yaml` - Contact information
- `blog/` - Blog posts in Markdown
- `projects.yaml` - Portfolio projects
- `hobbies.yaml` - Interests and passions

After editing content files, regenerate the content:

```bash
pnpm run generate-content
```

## Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Language**: TypeScript
- **Content**: YAML + Markdown
- **Database**: Drizzle ORM (optional, for dynamic features)
- **Deployment**: Vercel-ready

## Project Structure

```
├── content/           # YAML content files
├── public/            # Static assets
├── src/
│   ├── app/           # Next.js app router
│   ├── components/
│   │   └── terminal/  # Terminal components
│   ├── lib/
│   │   └── terminal/  # Terminal logic & commands
│   └── styles/        # Global styles
└── scripts/           # Build scripts
```

## Customization

### Adding New Commands

Create a new command file in `src/lib/terminal/commands/`:

```typescript
import type { Command, CommandResult } from '@/lib/terminal/types';
import { createLine } from '@/lib/terminal/utils';

export const myCommand: Command = {
  name: 'mycommand',
  description: 'Description of my command',
  usage: 'mycommand [args]',
  execute: (args): CommandResult => {
    return {
      output: [createLine('Hello from my command!', 'output')],
    };
  },
};
```

Then register it in `src/lib/terminal/commands/index.ts`.

### Modifying the workstation

The Three.js scene lives under `src/components/terminal/scene/`. The screen is a live HTML terminal projected onto the glass using the camera matrix in `camera.ts`. The case and physical controls are modeled in `monitor.ts`. Pointer picking and render scheduling live in `workstation.ts`. The prints in `public/workstation/` are textures for individual objects on the wall.

### CRT Effects

Toggle and customize CRT effects in `src/components/terminal/CRTEffect.tsx`.

## License

MIT © Daniel Boyle

## Author

**Daniel W. Boyle**
- Email: dan.boyle7@gmail.com
- LinkedIn: [daniel-w-boyle](https://linkedin.com/in/daniel-w-boyle)
