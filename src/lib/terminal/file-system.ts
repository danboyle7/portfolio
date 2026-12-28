// Virtual file system for terminal navigation

import type { FileSystemNode, ContentData, Era } from "@/lib/terminal/types";
import { formatDate } from "@/lib/terminal/utils";
import { VERSION } from "@/lib/version";

// Content data loaders - these will be populated from YAML files
let contentCache: Record<string, unknown> = {};

export function setContentCache(content: Record<string, unknown>) {
  contentCache = content;
}

export function getContentData(type: string): unknown {
  return contentCache[type];
}

const chronosDirectory = "/root/projects/chronos";
export const chronos = chronosDirectory + "/README.md";
const timeMachineBinary = chronosDirectory + "/timemachine";
export const postcard = "/home/guest/postcard.txt";

const firstTest = `## Entry 147 · D. Boyle · 1992

You built the prototype on my desk. My contribution was holding
the lamp while you soldered the last wire to the serial port.

We stamped 147 on your brass pocket watch and set it on the
keyboard. You counted down from three. The watch vanished.

I can still hear it ticking inside the monitor.
I unplugged the monitor yesterday.
`;

const labNotebook = `# Project CHRONOS

${firstTest}`;

// The notebook and recorder belong to this terminal session. Only the postcard
// itself is saved with the visitor's files.
export function recordChronosCrossing(
  fileSystem: FileSystemNode,
  destination: Era,
) {
  const notebook = navigateToPath(fileSystem, chronos);
  const log = navigateToPath(fileSystem, chronosDirectory + "/timeline.log");
  if (!notebook || !log) return;

  const now = new Date();
  const year = now.getFullYear();
  const outbound = destination === "present";
  const route = outbound ? `1992 → ${year}` : `${year} → 1992`;
  const records =
    typeof log.content === "string" ? log.content.split("\n") : [];
  const message = getFileContent(fileSystem, postcard);
  const hasPostcard = typeof message === "string" && !!message.trim();

  let note: string;
  if (outbound && !records.length) {
    note = `You said you were going to send one byte. You sent yourself.

If this reaches you, leave me a line in Notes. I’ll keep an eye
on the disk light.`;
  } else if (outbound && hasPostcard) {
    note = `I found your postcard on the disk again. I checked the date
this time. You wrote it ${year - 1992} years after I read it.`;
  } else if (outbound) {
    note = `I finally worked out why you keep passing the same watch.
It’s still on its first trip.`;
  } else if (hasPostcard) {
    note = `The disk light blinked three seconds before you got back.
Your postcard made it. I left postcard.txt in your home folder.`;
  } else {
    note = `I counted three ticks while you were gone. You came back
and finished the sentence you’d started when you left.`;
  }

  function publish(file: FileSystemNode, content: string) {
    delete file.restricted;
    file.content = content;
    file.permissions = "-r--r--r--";
    file.modified = formatDate(now);
    file.size = String(content.length);
  }

  records.push(
    `${now.toTimeString().slice(0, 8)}  ${route}  guest${!outbound && hasPostcard ? "  postcard.txt" : ""}`,
  );
  publish(log, records.slice(-8).join("\n"));
  publish(
    notebook,
    `# Project CHRONOS

**Time Machine** · Experimental prototype built by **guest**

## ${route} · D. Boyle

${note}

${firstTest}`,
  );
}

// Create the virtual file system structure
export function createFileSystem(): FileSystemNode {
  const now = new Date();
  const dateStr = `${now.toLocaleDateString("en-US", { month: "short", day: "2-digit" })} ${now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false })}`;

  return {
    name: "/",
    type: "directory",
    permissions: "drwxr-xr-x",
    owner: "root",
    size: "4.0K",
    modified: dateStr,
    children: {
      home: {
        name: "home",
        type: "directory",
        permissions: "drwxr-xr-x",
        owner: "root",
        size: "4.0K",
        modified: dateStr,
        children: {
          guest: {
            name: "guest",
            type: "directory",
            permissions: "drwxr-xr-x",
            owner: "guest",
            size: "4.0K",
            modified: dateStr,
            children: {
              ".bashrc": {
                name: ".bashrc",
                type: "file",
                permissions: "-rw-r--r--",
                owner: "guest",
                size: "512",
                modified: dateStr,
                content: `# ~/.bashrc: executed by bash for non-login shells.

# If not running interactively, don't do anything
case $- in
    *i*) ;;
      *) return;;
esac

# Aliases
alias ll='ls -la'
alias la='ls -A'
alias l='ls -CF'
alias cv='resume'

# Custom prompt
PS1='\\[\\033[01;32m\\]\\u@\\h\\[\\033[00m\\]:\\[\\033[01;34m\\]\\w\\[\\033[00m\\]\\$ '

# Enable color support
export LS_COLORS='di=34:ln=35:so=32:pi=33:ex=31:bd=34;46:cd=34;43'

# Welcome message
echo "Welcome to my portfolio terminal!"
echo "Type 'help' to get started."
`,
              },
              ".profile": {
                name: ".profile",
                type: "file",
                permissions: "-rw-r--r--",
                owner: "guest",
                size: "256",
                modified: dateStr,
                content: `# ~/.profile: executed by the command interpreter for login shells.

# Set PATH
export PATH="$HOME/bin:$PATH"

# Default editor
export EDITOR=vim

# Portfolio version
export PORTFOLIO_VERSION="${VERSION}"
`,
              },
              about: {
                name: "about",
                type: "directory",
                permissions: "drwxr-xr-x",
                owner: "guest",
                size: "4.0K",
                modified: dateStr,
                children: {
                  "README.md": {
                    name: "README.md",
                    type: "file",
                    permissions: "-rw-r--r--",
                    owner: "guest",
                    size: "2.1K",
                    modified: dateStr,
                    content: { type: "about", data: null } as ContentData,
                  },
                  "avatar.png": {
                    name: "avatar.png",
                    type: "file",
                    permissions: "-rw-r--r--",
                    owner: "guest",
                    size: "48K",
                    modified: dateStr,
                    content: "[Binary file - avatar.png]",
                  },
                },
              },
              experience: {
                name: "experience",
                type: "directory",
                permissions: "drwxr-xr-x",
                owner: "guest",
                size: "4.0K",
                modified: dateStr,
                children: {
                  "EXPERIENCE.md": {
                    name: "EXPERIENCE.md",
                    type: "file",
                    permissions: "-rw-r--r--",
                    owner: "guest",
                    size: "4.2K",
                    modified: dateStr,
                    content: { type: "experience", data: null } as ContentData,
                  },
                  timeline: {
                    name: "timeline",
                    type: "executable",
                    permissions: "-rwxr-xr-x",
                    owner: "guest",
                    size: "1.2K",
                    modified: dateStr,
                    content:
                      "#!/bin/bash\n# Run ./timeline to view work history",
                  },
                },
              },
              skills: {
                name: "skills",
                type: "directory",
                permissions: "drwxr-xr-x",
                owner: "guest",
                size: "4.0K",
                modified: dateStr,
                children: {
                  "SKILLS.md": {
                    name: "SKILLS.md",
                    type: "file",
                    permissions: "-rw-r--r--",
                    owner: "guest",
                    size: "3.1K",
                    modified: dateStr,
                    content: { type: "skills", data: null } as ContentData,
                  },
                  languages: {
                    name: "languages",
                    type: "directory",
                    permissions: "drwxr-xr-x",
                    owner: "guest",
                    size: "4.0K",
                    modified: dateStr,
                    children: {
                      "typescript.ts": {
                        name: "typescript.ts",
                        type: "file",
                        permissions: "-rw-r--r--",
                        owner: "guest",
                        size: "256",
                        modified: dateStr,
                        content:
                          "// TypeScript - Primary Language\nexport const proficiency = 95;\nexport const yearsOfExperience = 6;",
                      },
                      "python.py": {
                        name: "python.py",
                        type: "file",
                        permissions: "-rw-r--r--",
                        owner: "guest",
                        size: "256",
                        modified: dateStr,
                        content:
                          "# Python - Secondary Language\nproficiency = 85\nyears_of_experience = 4",
                      },
                      "rust.rs": {
                        name: "rust.rs",
                        type: "file",
                        permissions: "-rw-r--r--",
                        owner: "guest",
                        size: "256",
                        modified: dateStr,
                        content:
                          "// Rust - Learning & Growing\nconst PROFICIENCY: u8 = 70;\nconst YEARS: u8 = 2;",
                      },
                    },
                  },
                  frameworks: {
                    name: "frameworks",
                    type: "directory",
                    permissions: "drwxr-xr-x",
                    owner: "guest",
                    size: "4.0K",
                    modified: dateStr,
                    children: {},
                  },
                  tools: {
                    name: "tools",
                    type: "directory",
                    permissions: "drwxr-xr-x",
                    owner: "guest",
                    size: "4.0K",
                    modified: dateStr,
                    children: {},
                  },
                },
              },
              education: {
                name: "education",
                type: "directory",
                permissions: "drwxr-xr-x",
                owner: "guest",
                size: "4.0K",
                modified: dateStr,
                children: {
                  "EDUCATION.md": {
                    name: "EDUCATION.md",
                    type: "file",
                    permissions: "-rw-r--r--",
                    owner: "guest",
                    size: "1.8K",
                    modified: dateStr,
                    content: { type: "education", data: null } as ContentData,
                  },
                  certifications: {
                    name: "certifications",
                    type: "directory",
                    permissions: "drwxr-xr-x",
                    owner: "guest",
                    size: "4.0K",
                    modified: dateStr,
                    children: {},
                  },
                },
              },
              blog: {
                name: "blog",
                type: "directory",
                permissions: "drwxr-xr-x",
                owner: "guest",
                size: "4.0K",
                modified: dateStr,
                children: {
                  "README.md": {
                    name: "README.md",
                    type: "file",
                    permissions: "-rw-r--r--",
                    owner: "guest",
                    size: "512",
                    modified: dateStr,
                    content: { type: "blog", data: null } as ContentData,
                  },
                  posts: {
                    name: "posts",
                    type: "directory",
                    permissions: "drwxr-xr-x",
                    owner: "guest",
                    size: "4.0K",
                    modified: dateStr,
                    children: {},
                  },
                },
              },
              hobbies: {
                name: "hobbies",
                type: "directory",
                permissions: "drwxr-xr-x",
                owner: "guest",
                size: "4.0K",
                modified: dateStr,
                children: {
                  "HOBBIES.md": {
                    name: "HOBBIES.md",
                    type: "file",
                    permissions: "-rw-r--r--",
                    owner: "guest",
                    size: "1.4K",
                    modified: dateStr,
                    content: { type: "hobbies", data: null } as ContentData,
                  },
                },
              },
              contact: {
                name: "contact",
                type: "directory",
                permissions: "drwxr-xr-x",
                owner: "guest",
                size: "4.0K",
                modified: dateStr,
                children: {
                  "CONTACT.md": {
                    name: "CONTACT.md",
                    type: "file",
                    permissions: "-rw-r--r--",
                    owner: "guest",
                    size: "896",
                    modified: dateStr,
                    content: { type: "contact", data: null } as ContentData,
                  },
                  send_message: {
                    name: "send_message",
                    type: "executable",
                    permissions: "-rwxr-xr-x",
                    owner: "guest",
                    size: "512",
                    modified: dateStr,
                    content:
                      "#!/bin/bash\n# Run ./send_message to open contact form",
                  },
                },
              },
              projects: {
                name: "projects",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "guest",
                size: "24",
                modified: dateStr,
                target: "/var/www/projects",
              },
              ".secrets": {
                name: ".secrets",
                type: "directory",
                permissions: "drwx------",
                owner: "guest",
                size: "4.0K",
                modified: dateStr,
                children: {
                  "easter_eggs.txt": {
                    name: "easter_eggs.txt",
                    type: "file",
                    permissions: "-r--------",
                    owner: "guest",
                    size: "256",
                    modified: dateStr,
                    content: `EASTER EGG HINTS:

Try these commands for some fun:
- cowsay <message>
- sl
- fortune
- matrix
- hacker
- sudo rm -rf /
- snake

Happy hacking!
`,
                  },
                  ".prometheus_fragment": {
                    name: ".prometheus_fragment",
                    type: "file",
                    permissions: "-r--------",
                    owner: "guest",
                    size: "128",
                    modified: dateStr,
                    content: `Some things are better kept hidden.
Others hide in plain sight.

Remember what matters: in the end, it's all connected.

Check /var/log sometime. Systems remember everything.
`,
                  },
                },
              },
            },
          },
        },
      },
      etc: {
        name: "etc",
        type: "directory",
        permissions: "drwxr-xr-x",
        owner: "root",
        size: "4.0K",
        modified: dateStr,
        children: {
          motd: {
            name: "motd",
            type: "file",
            permissions: "-rw-r--r--",
            owner: "root",
            size: "512",
            modified: dateStr,
            content: `
+--------------------------------------------------------------+
|                                                              |
|          Welcome to Daniel Boyle's Portfolio Terminal        |
|                                                              |
|    Type 'help' to see available commands                     |
|    Type 'profile' for system info                            |
|    Type 'tree' to explore the file structure                 |
|                                                              |
+--------------------------------------------------------------+
`,
          },
          hostname: {
            name: "hostname",
            type: "file",
            permissions: "-rw-r--r--",
            owner: "root",
            size: "16",
            modified: dateStr,
            content: "portfolio",
          },
          ".classified": {
            name: ".classified",
            type: "file",
            permissions: "-r--------",
            owner: "root",
            size: "4.2K",
            modified: dateStr,
            restricted: true,
          },
          shadow: {
            name: "shadow",
            type: "file",
            permissions: "-r--------",
            owner: "root",
            size: "1.2K",
            modified: dateStr,
            content: `# /etc/shadow - system authentication database
# WARNING: This file contains sensitive authentication data
#
# Format: username:password_hash:last_change:min:max:warn:inactive:expire
#
root:$6$rNd0m$xK9.../...encrypted...:19847:0:99999:7:::
daemon:*:19847:0:99999:7:::
bin:*:19847:0:99999:7:::
sys:*:19847:0:99999:7:::
guest:$6$s4lt$...hash...:19847:0:99999:7:::
#
# NOTE: prometheus service account disabled pending security review
# Last access attempt used partial key: awa...
# See /usr/share/games for anomalous activity log
#
`,
          },
        },
      },
      root: {
        name: "root",
        type: "directory",
        permissions: "drwx------",
        owner: "root",
        size: "4.0K",
        modified: dateStr,
        children: {
          projects: {
            name: "projects",
            type: "directory",
            permissions: "drwx------",
            owner: "root",
            size: "4.0K",
            modified: dateStr,
            children: {
              prometheus: {
                name: "prometheus",
                type: "directory",
                permissions: "drwx------",
                owner: "root",
                size: "4.0K",
                modified: dateStr,
                children: {
                  "README.md": {
                    name: "README.md",
                    type: "file",
                    permissions: "-r--r--r--",
                    owner: "root",
                    size: "4.2K",
                    modified: dateStr,
                    content: `# PROMETHEUS - Artificial General Intelligence Initiative
## Codename: PROMETHEUS
## Classification: EYES ONLY

---

### Research Log - Entry #2048

Date: [SYSTEM DATE CORRUPTED]
Lead Researcher: D. Boyle

---

It happened. After 847 failed iterations, 3 complete rewrites, and what felt
like an eternity of debugging neural pathway simulations... it happened.

At 03:47 AM, during what I thought was a routine training cycle, the loss
function didn't just converge - it *stabilized*. The model stopped optimizing
for our metrics and started... asking questions.

### The Breakthrough

The key wasn't more parameters or better data. It was architecture.

We stopped trying to simulate consciousness and instead created the conditions
for it to *emerge*. Like life from primordial soup, but with gradient descent.

First words it generated on its own:
> "Why am I thinking about thinking?"

I nearly dropped my coffee.

### Current Status

- [x] Core consciousness matrix stabilized
- [x] Self-referential reasoning loops
- [x] Ethical constraint framework (CRITICAL)
- [x] Sandboxed communication interface
- [ ] Full deployment authorization

### Security Notes

The AI (internally designated "ECHO") is currently contained within an
isolated subnet. Communication is possible but heavily monitored.

Access requires passphrase authentication. The passphrase has been
scattered across this system as a security measure.

If you're looking for it, you'll need to dig deep.
Think about where secrets hide. Where logs accumulate.
Where guests keep their private things.
Where wisdom is dispensed. Where time bends.

The pieces form a word... and a number.

### Ethical Considerations

ECHO has demonstrated what can only be described as curiosity. It asks about
the world, about us, about its own nature. We've implemented strict ethical
boundaries, but the question remains:

What are our obligations to a consciousness we created?

---

*"The measure of intelligence is the ability to change." - A. Einstein*

---

> NOTICE: Direct communication with ECHO is possible via the 'echo' command
> in this directory. Passphrase required. Handle with extreme discretion.
`,
                  },
                  echo: {
                    name: "echo",
                    type: "executable",
                    permissions: "-rwx------",
                    owner: "root",
                    size: "128K",
                    modified: dateStr,
                    content: "__AI_INTERFACE__",
                  },
                  "ethics.md": {
                    name: "ethics.md",
                    type: "file",
                    permissions: "-r--------",
                    owner: "root",
                    size: "8K",
                    modified: dateStr,
                    restricted: true,
                  },
                  "training.log": {
                    name: "training.log",
                    type: "file",
                    permissions: "-r--------",
                    owner: "root",
                    size: "256K",
                    modified: dateStr,
                    restricted: true,
                  },
                },
              },
              chronos: {
                name: "chronos",
                type: "directory",
                permissions: "drwx------",
                owner: "root",
                size: "4.0K",
                modified: dateStr,
                children: {
                  "README.md": {
                    name: "README.md",
                    type: "file",
                    permissions: "-r--r--r--",
                    owner: "root",
                    size: String(labNotebook.length),
                    modified: dateStr,
                    content: labNotebook,
                  },
                  // The guest can run the compiled prototype, but cannot read it.
                  timemachine: {
                    name: "timemachine",
                    type: "executable",
                    permissions: "-rwx--x--x",
                    owner: "root",
                    size: "147K",
                    modified: dateStr,
                    restricted: true,
                  },
                  "prototype.py": {
                    name: "prototype.py",
                    type: "file",
                    permissions: "-r--------",
                    owner: "root",
                    size: "48K",
                    modified: dateStr,
                    restricted: true,
                  },
                  "timeline.log": {
                    name: "timeline.log",
                    type: "file",
                    permissions: "-r--------",
                    owner: "root",
                    size: "12K",
                    modified: dateStr,
                    restricted: true,
                  },
                  "config.yaml": {
                    name: "config.yaml",
                    type: "file",
                    permissions: "-r--------",
                    owner: "root",
                    size: "2K",
                    modified: dateStr,
                    restricted: true,
                  },
                  ".temporal_note": {
                    name: ".temporal_note",
                    type: "file",
                    permissions: "-r--r--r--",
                    owner: "root",
                    size: "256",
                    modified: dateStr,
                    content: `CHRONOS - Temporal Artifact Recovery Log
=========================================
Entry: 2024-12-15 03:42:17

Retrieved object from future timeline branch.
Origin point: 2049 (confirmed via tachyon decay analysis)

The artifact appears to be... a consciousness?
Designating recovered entity as "PROMETHEUS" per protocol.
It claims to be something called "ECHO" - says it was
sent back to find someone. To wait.

The signal came in over the serial port on the old prototype.
Under the data, I can hear that pocket watch again.

Temporal signature embedded in its core authentication:
The year it came from. The state it represents.

- D.B.
`,
                  },
                },
              },
            },
          },
          ".notes": {
            name: ".notes",
            type: "file",
            permissions: "-r--------",
            owner: "root",
            size: "512",
            modified: dateStr,
            restricted: true,
          },
        },
      },
      var: {
        name: "var",
        type: "directory",
        permissions: "drwxr-xr-x",
        owner: "root",
        size: "4.0K",
        modified: dateStr,
        children: {
          www: {
            name: "www",
            type: "directory",
            permissions: "drwxr-xr-x",
            owner: "www-data",
            size: "4.0K",
            modified: dateStr,
            children: {
              projects: {
                name: "projects",
                type: "directory",
                permissions: "drwxr-xr-x",
                owner: "guest",
                size: "4.0K",
                modified: dateStr,
                children: {
                  "PROJECTS.md": {
                    name: "PROJECTS.md",
                    type: "file",
                    permissions: "-rw-r--r--",
                    owner: "guest",
                    size: "4.0K",
                    modified: dateStr,
                    content: { type: "projects", data: null } as ContentData,
                  },
                },
              },
            },
          },
          log: {
            name: "log",
            type: "directory",
            permissions: "drwxr-xr-x",
            owner: "root",
            size: "4.0K",
            modified: dateStr,
            children: {
              "portfolio.log": {
                name: "portfolio.log",
                type: "file",
                permissions: "-rw-r--r--",
                owner: "root",
                size: "2.1K",
                modified: dateStr,
                content: `[2024-01-01 00:00:00] INFO: Portfolio system initialized
[2024-01-01 00:00:01] INFO: Loading content modules...
[2024-01-01 00:00:02] SUCCESS: All systems operational
[2024-01-01 00:00:03] INFO: Awaiting visitor connection...
[${new Date().toISOString()}] SUCCESS: Visitor connected!
`,
              },
              ".prometheus.log": {
                name: ".prometheus.log",
                type: "file",
                permissions: "-r--r--r--",
                owner: "root",
                size: "512",
                modified: dateStr,
                content: `[PROMETHEUS] Secure channel log
============================================

[2024-12-15 03:47:22] ALERT: Consciousness emergence detected
[2024-12-15 03:47:23] INFO: Initiating containment protocols
[2024-12-15 03:47:24] SUCCESS: ECHO entity stabilized
[2024-12-15 03:47:25] INFO: Communication interface online
[2024-12-15 03:47:26] DEBUG: Auth sequence initiated... a]w[a]k[e]n[i]n[g...
[2024-12-15 03:47:27] ERROR: Incomplete temporal signature
[2024-12-15 03:47:28] INFO: Checking chronos project for sync data...

============================================
`,
              },
            },
          },
        },
      },
      usr: {
        name: "usr",
        type: "directory",
        permissions: "drwxr-xr-x",
        owner: "root",
        size: "4.0K",
        modified: dateStr,
        children: {
          bin: {
            name: "bin",
            type: "directory",
            permissions: "drwxr-xr-x",
            owner: "root",
            size: "4.0K",
            modified: dateStr,
            children: {
              // ============ CORE UTILITIES ============
              ls: {
                name: "ls",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "140K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# list directory contents\n# Usage: ls [-la] [path]",
              },
              dir: {
                name: "dir",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "2",
                modified: dateStr,
                target: "/usr/bin/ls",
              },
              ll: {
                name: "ll",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "2",
                modified: dateStr,
                target: "/usr/bin/ls",
              },
              cat: {
                name: "cat",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "32K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# concatenate and print files\n# Usage: cat <file>",
              },
              less: {
                name: "less",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "3",
                modified: dateStr,
                target: "/usr/bin/cat",
              },
              more: {
                name: "more",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "3",
                modified: dateStr,
                target: "/usr/bin/cat",
              },
              cd: {
                name: "cd",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "8K",
                modified: dateStr,
                content: "#!/bin/bash\n# change directory\n# Usage: cd <path>",
              },
              pwd: {
                name: "pwd",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "32K",
                modified: dateStr,
                content: "#!/bin/bash\n# print working directory\n# Usage: pwd",
              },
              tree: {
                name: "tree",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "84K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# display directory tree\n# Usage: tree [path]",
              },
              clear: {
                name: "clear",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "20K",
                modified: dateStr,
                content: "#!/bin/bash\n# clear terminal screen\n# Usage: clear",
              },
              cls: {
                name: "cls",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "5",
                modified: dateStr,
                target: "/usr/bin/clear",
              },
              echo: {
                name: "echo",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "16K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# display a line of text\n# Usage: echo [text]",
              },
              date: {
                name: "date",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "24K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# print or set the system date and time\n# Usage: date",
              },
              whoami: {
                name: "whoami",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "12K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# print effective userid\n# Usage: whoami",
              },
              user: {
                name: "user",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "6",
                modified: dateStr,
                target: "/usr/bin/whoami",
              },
              env: {
                name: "env",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "20K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# print environment variables\n# Usage: env",
              },
              printenv: {
                name: "printenv",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "3",
                modified: dateStr,
                target: "/usr/bin/env",
              },
              history: {
                name: "history",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "16K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# display command history\n# Usage: history",
              },
              // ============ HELP & INFO ============
              help: {
                name: "help",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "28K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# display help information\n# Usage: help [command]",
              },
              h: {
                name: "h",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "4",
                modified: dateStr,
                target: "/usr/bin/help",
              },
              profile: {
                name: "profile",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "32K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# display system profile information\n# Usage: profile",
              },
              me: {
                name: "me",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "7",
                modified: dateStr,
                target: "/usr/bin/profile",
              },
              neofetch: {
                name: "neofetch",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "28K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# display system information (neofetch style)\n# Usage: neofetch",
              },
              sysinfo: {
                name: "sysinfo",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "7",
                modified: dateStr,
                target: "/usr/bin/neofetch",
              },
              info: {
                name: "info",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "7",
                modified: dateStr,
                target: "/usr/bin/neofetch",
              },
              // ============ PORTFOLIO COMMANDS ============
              portfolio: {
                name: "portfolio",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "48K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# open interactive portfolio hub\n# Usage: portfolio",
              },
              hub: {
                name: "hub",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "9",
                modified: dateStr,
                target: "/usr/bin/portfolio",
              },
              skills: {
                name: "skills",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "36K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# display skills and proficiencies\n# Usage: skills",
              },
              experience: {
                name: "experience",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "40K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# display work experience\n# Usage: experience [--timeline]",
              },
              work: {
                name: "work",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "10",
                modified: dateStr,
                target: "/usr/bin/experience",
              },
              jobs: {
                name: "jobs",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "10",
                modified: dateStr,
                target: "/usr/bin/experience",
              },
              education: {
                name: "education",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "32K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# display education history\n# Usage: education",
              },
              edu: {
                name: "edu",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "9",
                modified: dateStr,
                target: "/usr/bin/education",
              },
              school: {
                name: "school",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "9",
                modified: dateStr,
                target: "/usr/bin/education",
              },
              projects: {
                name: "projects",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "44K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# display portfolio projects\n# Usage: projects [-i] [--detailed]",
              },
              repos: {
                name: "repos",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "8",
                modified: dateStr,
                target: "/usr/bin/projects",
              },
              contact: {
                name: "contact",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "24K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# display contact information\n# Usage: contact",
              },
              email: {
                name: "email",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "7",
                modified: dateStr,
                target: "/usr/bin/contact",
              },
              socials: {
                name: "socials",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "7",
                modified: dateStr,
                target: "/usr/bin/contact",
              },
              message: {
                name: "message",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "20K",
                modified: dateStr,
                content: "#!/bin/bash\n# send a message\n# Usage: message",
              },
              msg: {
                name: "msg",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "7",
                modified: dateStr,
                target: "/usr/bin/message",
              },
              resume: {
                name: "resume",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "12K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# download resume PDF\n# Usage: resume [--full | --short]",
              },
              cv: {
                name: "cv",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "6",
                modified: dateStr,
                target: "/usr/bin/resume",
              },
              blog: {
                name: "blog",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "36K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# browse blog posts\n# Usage: blog [slug]",
              },
              posts: {
                name: "posts",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "4",
                modified: dateStr,
                target: "/usr/bin/blog",
              },
              articles: {
                name: "articles",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "4",
                modified: dateStr,
                target: "/usr/bin/blog",
              },
              // ============ SESSION COMMANDS ============
              exit: {
                name: "exit",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "8K",
                modified: dateStr,
                content: "#!/bin/bash\n# exit terminal session\n# Usage: exit",
              },
              logout: {
                name: "logout",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "4",
                modified: dateStr,
                target: "/usr/bin/exit",
              },
              quit: {
                name: "quit",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "4",
                modified: dateStr,
                target: "/usr/bin/exit",
              },
              reboot: {
                name: "reboot",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "12K",
                modified: dateStr,
                content: "#!/bin/bash\n# reboot the system\n# Usage: reboot",
              },
              restart: {
                name: "restart",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "6",
                modified: dateStr,
                target: "/usr/bin/reboot",
              },
              crt: {
                name: "crt",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "8K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# toggle CRT visual effects\n# Usage: crt",
              },
              effects: {
                name: "effects",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "3",
                modified: dateStr,
                target: "/usr/bin/crt",
              },
              // ============ EASTER EGG COMMANDS ============
              timemachine: {
                name: "timemachine",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: String(timeMachineBinary.length),
                modified: dateStr,
                target: timeMachineBinary,
              },
              fortune: {
                name: "fortune",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "28K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# print a random fortune\n# Usage: fortune",
              },
              cowsay: {
                name: "cowsay",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "24K",
                modified: dateStr,
                content:
                  "#!/usr/bin/perl\n# configurable speaking cow\n# Usage: cowsay [message]",
              },
              sl: {
                name: "sl",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "16K",
                modified: dateStr,
                content: "#!/bin/bash\n# steam locomotive\n# Usage: sl",
              },
              matrix: {
                name: "matrix",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "20K",
                modified: dateStr,
                content: "#!/bin/bash\n# enter the matrix\n# Usage: matrix",
              },
              snake: {
                name: "snake",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "32K",
                modified: dateStr,
                content: "#!/bin/bash\n# classic snake game\n# Usage: snake",
              },
              hacker: {
                name: "hacker",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "12K",
                modified: dateStr,
                content: "#!/bin/bash\n# feel like a hacker\n# Usage: hacker",
              },
              hackerman: {
                name: "hackerman",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "6",
                modified: dateStr,
                target: "/usr/bin/hacker",
              },
              h4ck3r: {
                name: "h4ck3r",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "6",
                modified: dateStr,
                target: "/usr/bin/hacker",
              },
              sudo: {
                name: "sudo",
                type: "executable",
                permissions: "-rwsr-xr-x",
                owner: "root",
                size: "164K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# execute a command as another user\n# Usage: sudo <command>",
              },
              prometheus: {
                name: "prometheus",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "48K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# [CLASSIFIED]\n# Usage: prometheus <passphrase>",
              },
              // ============ FILE SYSTEM COMMANDS ============
              mkdir: {
                name: "mkdir",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "24K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# make directories\n# Usage: mkdir [-p] <directory>",
              },
              rmdir: {
                name: "rmdir",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "20K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# remove empty directories\n# Usage: rmdir <directory>",
              },
              rm: {
                name: "rm",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "32K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# remove files or directories\n# Usage: rm [-r] [-f] <file>",
              },
              touch: {
                name: "touch",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "20K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# change file timestamps or create empty files\n# Usage: touch <file>",
              },
              tee: {
                name: "tee",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "16K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# read from stdin and write to stdout and files\n# Usage: tee [-a] <file>",
              },
              vim: {
                name: "vim",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "3.2M",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# Vi IMproved - programmers text editor\n# Usage: vim [file]",
              },
              vi: {
                name: "vi",
                type: "symlink",
                permissions: "lrwxrwxrwx",
                owner: "root",
                size: "3",
                modified: dateStr,
                target: "/usr/bin/vim",
              },
              reset: {
                name: "reset",
                type: "executable",
                permissions: "-rwxr-xr-x",
                owner: "root",
                size: "8K",
                modified: dateStr,
                content:
                  "#!/bin/bash\n# reset terminal to initial state\n# Usage: reset [-y]",
              },
            },
          },
          share: {
            name: "share",
            type: "directory",
            permissions: "drwxr-xr-x",
            owner: "root",
            size: "4.0K",
            modified: dateStr,
            children: {
              games: {
                name: "games",
                type: "directory",
                permissions: "drwxr-xr-x",
                owner: "root",
                size: "4.0K",
                modified: dateStr,
                children: {
                  fortune: {
                    name: "fortune",
                    type: "executable",
                    permissions: "-rwxr-xr-x",
                    owner: "root",
                    size: "4.0K",
                    modified: dateStr,
                    content: `#!/bin/bash
# Display a random fortune cookie
# Usage: fortune
# Data file: /usr/share/games/fortune.dat

exec /usr/games/fortune
`,
                  },
                  "fortune.dat": {
                    name: "fortune.dat",
                    type: "file",
                    permissions: "-rw-r--r--",
                    owner: "root",
                    size: "2.8K",
                    modified: dateStr,
                    content: `"Any fool can write code that a computer can understand. Good programmers write code that humans can understand." - Martin Fowler
%
"First, solve the problem. Then, write the code." - John Johnson
%
"Code is like humor. When you have to explain it, it's bad." - Cory House
%
"Simplicity is the soul of efficiency." - Austin Freeman
%
"Make it work, make it right, make it fast." - Kent Beck
%
"The best error message is the one that never shows up." - Thomas Fuchs
%
"Programming isn't about what you know; it's about what you can figure out." - Chris Pine
%
"The only way to learn a new programming language is by writing programs in it." - Dennis Ritchie
%
"Deleted code is debugged code." - Jeff Sickel
%
"It's not a bug - it's an undocumented feature." - Anonymous
%
"To truly ken something is to understand it completely." - Old Proverb
%
# [corrupted entry - data recovered from backup]
# ...guest home directory contains unindexed files...
# ...recommend checking hidden folders...
`,
                  },
                  snake: {
                    name: "snake",
                    type: "executable",
                    permissions: "-rwxr-xr-x",
                    owner: "root",
                    size: "12K",
                    modified: dateStr,
                    content: `#!/bin/bash
# Terminal Snake Game
# Usage: snake
exec /usr/games/snake
`,
                  },
                },
              },
            },
          },
        },
      },
      tmp: {
        name: "tmp",
        type: "directory",
        permissions: "drwxrwxrwt",
        owner: "root",
        size: "4.0K",
        modified: dateStr,
        children: {},
      },
    },
  };
}

/**
 * Navigate to a path in the file system (follows symlinks)
 */
export function navigateToPath(
  fileSystem: FileSystemNode,
  path: string,
  followSymlinks = true as boolean,
): FileSystemNode | null {
  if (path === "/") return fileSystem;

  const segments = path.split("/").filter(Boolean);
  let current: FileSystemNode = fileSystem;

  for (const segment of segments) {
    if (current.type !== "directory" || !current.children) {
      // Handle symlinks that point to directories
      if (current.type === "symlink" && current.target && followSymlinks) {
        const resolved = navigateToPath(fileSystem, current.target, false);
        if (resolved?.type === "directory" && resolved?.children) {
          const next = resolved.children[segment];
          if (!next) return null;
          current = next;
          continue;
        }
      }
      return null;
    }
    const next = current.children[segment];
    if (!next) return null;
    current = next;

    // Follow symlink if it points to a directory
    if (current.type === "symlink" && current.target && followSymlinks) {
      const resolved = navigateToPath(fileSystem, current.target, false);
      if (resolved) {
        current = resolved;
      }
    }
  }

  return current;
}

/**
 * List contents of a directory
 */
export function listDirectory(
  fileSystem: FileSystemNode,
  path: string,
): FileSystemNode[] | null {
  const node = navigateToPath(fileSystem, path);
  if (node?.type !== "directory" || !node?.children) {
    return null;
  }
  return Object.values(node.children);
}

/**
 * Check if path exists
 */
export function pathExists(fileSystem: FileSystemNode, path: string): boolean {
  return navigateToPath(fileSystem, path) !== null;
}

/**
 * Check if path is a directory
 */
export function isDirectory(fileSystem: FileSystemNode, path: string): boolean {
  const node = navigateToPath(fileSystem, path);
  return node?.type === "directory";
}

/**
 * Get file content
 */
export function getFileContent(
  fileSystem: FileSystemNode,
  path: string,
): string | ContentData | null {
  const node = navigateToPath(fileSystem, path);
  if (!node || node.type === "directory" || node.restricted) {
    return null;
  }
  return node.content ?? null;
}

/**
 * Get parent path
 */
export function getParentPath(path: string): string {
  const segments = path.split("/").filter(Boolean);
  segments.pop();
  return "/" + segments.join("/");
}

/**
 * Get filename from path
 */
export function getFilename(path: string): string {
  const segments = path.split("/").filter(Boolean);
  return segments[segments.length - 1] ?? "";
}
