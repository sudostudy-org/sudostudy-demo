// Teaching text for the demo's "Fix file permissions" lab: the steps, the commands it uses,
// and a general Linux cheat sheet. Original wording. Kept apart from demo.js so the UI code stays short.

/** Each step: what to do, the command, how to read the result, and why it matters. */
export const labSteps = [
  {
    title: "Look at the file",
    cmd: "ls -l /srv/reports",
    read: "In -rw------- 1 root root … weekly.txt, read the 10 characters left to right: the first is the type (- file, d folder), then three sets of rwx for the owner, the group and others. After them come the owner (root) and the group (root).",
    why: "Here only the owner has rw-. The group and others get ---, so nobody but root can read it.",
  },
  {
    title: "Find out who report is",
    cmd: "id report",
    read: "groups= lists every group the account belongs to: report and reports.",
    why: "Linux checks one set of bits: the owner's if you own the file, else the group's if you're in its group, else others. report is neither root nor in group root, so it gets the others bits: ---.",
  },
  {
    title: "Prove it's refused",
    cmd: "sudo -u report cat /srv/reports/weekly.txt",
    read: "Permission denied. The terminal also prints a why: line naming the set of bits Linux used.",
    why: "sudo -u USER runs one command as that user, so you can test what they can do without their password.",
  },
  {
    title: "Fix it with least privilege",
    cmd: "sudo chgrp reports /srv/reports/weekly.txt",
    cmd2: "sudo chmod 640 /srv/reports/weekly.txt",
    read: "Check with ls -l: you want -rw-r----- root reports.",
    why: "report is in the reports group, so group read lets it in and keeps guest out. 644 would let everyone read it, and 777 would let anyone edit it.",
  },
  {
    title: "Test both sides",
    cmd: "sudo -u report cat /srv/reports/weekly.txt",
    cmd2: "sudo -u guest cat /srv/reports/weekly.txt",
    read: "report prints the report. guest still gets Permission denied.",
    why: "A fix is only done when you've checked that the right user gets in and the wrong one stays out.",
  },
];

/** Commands this lab uses: syntax, what it does and why you'd use it, one example. */
export const labCommands = [
  { syntax: "ls -l PATH", what: "Lists files with their type, permission bits, owner and group. Use it to see who can do what.", ex: "ls -l /srv/reports" },
  { syntax: "id USER", what: "Shows the groups an account is in, which tells you if the group bits apply to it.", ex: "id report" },
  { syntax: "sudo -u USER COMMAND", what: "Runs one command as another user, to test their access.", ex: "sudo -u guest cat /srv/reports/weekly.txt" },
  { syntax: "cat FILE", what: "Prints a file. The quickest way to test read access.", ex: "cat ~/notes.txt" },
  { syntax: "chgrp GROUP FILE", what: "Changes a file's group. root's files need sudo.", ex: "sudo chgrp reports /srv/reports/weekly.txt" },
  { syntax: "chmod MODE FILE", what: "Changes permission bits. In numbers, r=4, w=2 and x=1 are added for owner, group and others, so 640 = rw- r-- ---. Letters also work: g+r, o-rwx.", ex: "sudo chmod 640 /srv/reports/weekly.txt" },
  { syntax: "chown USER:GROUP FILE", what: "Changes the owner and group in one step.", ex: "sudo chown root:reports /srv/reports/weekly.txt" },
];

/** General cheat sheet. `demo: true` marks commands this demo's terminal understands. */
export const cheatSheet = [
  { group: "Find your way around", items: [
    { cmd: "pwd", what: "Print the folder you're in", demo: true },
    { cmd: "ls -la", what: "List all files, including hidden ones, with details" },
    { cmd: "cd /path", what: "Go to a folder (cd .. goes up one, cd ~ goes home)", demo: true },
    { cmd: "tree", what: "Show folders as a tree (often needs installing)" },
  ] },
  { group: "Work with files", items: [
    { cmd: "cat file", what: "Print a file", demo: true },
    { cmd: "less file", what: "Read a long file page by page (q quits)" },
    { cmd: "head -n 20 file / tail -n 20 file", what: "First or last 20 lines" },
    { cmd: "tail -f file", what: "Follow a log as new lines arrive" },
    { cmd: "cp src dst / mv src dst", what: "Copy, or move and rename" },
    { cmd: "rm file / rm -r folder", what: "Delete. There is no recycle bin" },
    { cmd: "mkdir name / touch file", what: "Make a folder, or an empty file" },
  ] },
  { group: "Permissions and users", items: [
    { cmd: "ls -l file", what: "See permission bits, owner and group", demo: true },
    { cmd: "chmod 640 file", what: "Set permission bits (u/g/o, r=4 w=2 x=1)", demo: true },
    { cmd: "chown user:group file", what: "Change owner and group", demo: true },
    { cmd: "chgrp group file", what: "Change group", demo: true },
    { cmd: "whoami / id user", what: "Who you are, and a user's groups", demo: true },
    { cmd: "sudo command", what: "Run as root (sudo -u user runs as someone else)", demo: true },
    { cmd: "sudo -l", what: "List what you're allowed to run with sudo" },
  ] },
  { group: "Search", items: [
    { cmd: "grep 'text' file", what: "Find lines containing text (-i ignores case, -r searches folders)" },
    { cmd: "find / -name '*.conf'", what: "Find files by name" },
    { cmd: "find / -perm -4000", what: "Find SUID programs, a common privilege escalation check" },
  ] },
  { group: "Processes, services and logs", items: [
    { cmd: "ps aux", what: "List running processes" },
    { cmd: "top", what: "Live process view (q quits)" },
    { cmd: "systemctl status name", what: "Is a service running? (start, stop, restart, enable)" },
    { cmd: "journalctl -u name", what: "Read a service's logs" },
  ] },
  { group: "Network", items: [
    { cmd: "ip a", what: "Your IP addresses" },
    { cmd: "ss -tulpn", what: "Which ports are listening, and by which program" },
    { cmd: "ping host", what: "Can you reach a host?" },
    { cmd: "ssh user@host", what: "Log in to another machine" },
  ] },
  { group: "Packages and help", items: [
    { cmd: "sudo apt update && sudo apt install name", what: "Install software (Debian and Ubuntu)" },
    { cmd: "man command", what: "The manual for a command (q quits)" },
    { cmd: "command --help", what: "Quick usage summary" },
    { cmd: "history", what: "Commands you've run" },
    { cmd: "clear", what: "Clear the screen", demo: true },
  ] },
];
