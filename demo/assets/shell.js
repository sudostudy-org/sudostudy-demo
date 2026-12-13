// A tiny simulated Linux shell for the demo's "Fix file permissions" lab. Nothing runs on a real machine.
// It models owners, groups and mode bits for a few files and checks access the way Linux does:
// owner bits if you own the file, else group bits if you're in the group, else "others".

const USERS = {
  root: { groups: ["root"] },
  learner: { groups: ["learner", "sudo"] },
  report: { groups: ["report", "reports"] },
  guest: { groups: ["guest"] },
};
const GROUPS = ["root", "learner", "sudo", "report", "reports", "guest"];

export function newWorld() {
  return {
    cwd: "/home/learner",
    files: {
      "/srv/reports/weekly.txt": { owner: "root", group: "root", mode: 0o600, size: 412, body: "Weekly security report\n- 3 failed SSH logins blocked\n- 2 hosts patched\n- 0 open incidents" },
      "/srv/reports/draft.txt": { owner: "root", group: "root", mode: 0o600, size: 96, body: "Draft notes. Not ready to share." },
      "/home/learner/notes.txt": { owner: "learner", group: "learner", mode: 0o644, size: 58, body: "Goal: the report account can read weekly.txt. guest can't." },
    },
    dirs: ["/", "/srv", "/srv/reports", "/home", "/home/learner"],
    flags: {},
  };
}

const modeString = (m) => "-" + [6, 3, 0].map((s) => ((m >> s) & 4 ? "r" : "-") + ((m >> s) & 2 ? "w" : "-") + ((m >> s) & 1 ? "x" : "-")).join("");

function can(file, user, bit) {
  if (user === "root") return true;
  const u = USERS[user];
  const shift = file.owner === user ? 6 : u.groups.includes(file.group) ? 3 : 0;
  return ((file.mode >> shift) & bit) !== 0;
}

function resolve(w, p) {
  if (!p) return w.cwd;
  if (p === "~") return "/home/learner";
  if (p.startsWith("~/")) p = "/home/learner" + p.slice(1);
  let abs = p.startsWith("/") ? p : (w.cwd === "/" ? "" : w.cwd) + "/" + p;
  const parts = [];
  for (const seg of abs.split("/")) {
    if (!seg || seg === ".") continue;
    if (seg === "..") parts.pop(); else parts.push(seg);
  }
  return "/" + parts.join("/");
}

function lsLine(path, f) {
  const name = path.split("/").pop();
  return `${modeString(f.mode)} 1 ${f.owner.padEnd(7)} ${f.group.padEnd(7)} ${String(f.size).padStart(4)} Nov 27 09:14 ${name}`;
}

function parseMode(spec, current) {
  if (/^[0-7]{3,4}$/.test(spec)) return parseInt(spec, 8) & 0o777;
  // Symbolic: [ugoa]*[+-=][rwx]*, comma separated
  let m = current;
  for (const part of spec.split(",")) {
    const match = /^([ugoa]*)([+\-=])([rwx]*)$/.exec(part);
    if (!match) return null;
    const who = match[1] || "a";
    const bits = (match[3].includes("r") ? 4 : 0) | (match[3].includes("w") ? 2 : 0) | (match[3].includes("x") ? 1 : 0);
    const shifts = [];
    if (who.includes("u") || who.includes("a")) shifts.push(6);
    if (who.includes("g") || who.includes("a")) shifts.push(3);
    if (who.includes("o") || who.includes("a")) shifts.push(0);
    for (const s of shifts) {
      if (match[2] === "+") m |= bits << s;
      else if (match[2] === "-") m &= ~(bits << s);
      else m = (m & ~(7 << s)) | (bits << s);
    }
  }
  return m;
}

const HELP = `Commands in this demo lab:
  ls -l [path]          list files with owner, group and mode
  cat FILE              print a file (as learner)
  id [USER]             show a user's groups
  whoami, pwd, cd DIR   the usual
  sudo -u USER cat FILE read a file as another user
  sudo chmod MODE FILE  change mode (640, g+r, o-rwx ...)
  sudo chgrp GROUP FILE change group
  sudo chown U[:G] FILE change owner and/or group
  clear                 clear the screen
Tab completes, Up/Down walk history. More commands: the Linux cheat sheet button.`;

/** If a relative path like srv/reports/x would exist from the root, explain the missing leading slash. */
function slashHint(w, arg, say) {
  if (!arg || arg.startsWith("/") || arg.startsWith("~") || arg.startsWith(".")) return;
  const abs = resolve(w, "/" + arg);
  if (w.files[abs] || w.dirs.includes(abs)) {
    say(`hint: did you mean /${arg} ? A path starting with / begins at the top of the file system. Without it, the shell looks inside your current folder (${w.cwd}).`, "dim");
  }
}

/** Runs one command line. Returns { out: [{text, cls}], clear? } and mutates the world. */
export function run(w, line) {
  const out = [];
  const say = (text, cls) => out.push({ text, cls });
  const args = line.trim().split(/\s+/).filter(Boolean);
  if (!args.length) return { out };
  let user = "learner";
  let sudo = false;
  if (args[0] === "sudo") {
    sudo = true; args.shift();
    if (args[0] === "-u") { args.shift(); user = args.shift() || ""; if (!USERS[user]) { say(`sudo: unknown user ${user}`, "err"); return { out }; } }
    else user = "root";
    if (!args.length) { say("usage: sudo [-u user] command", "err"); return { out }; }
  }
  const [cmd, ...rest] = args;
  const fileArg = (p) => {
    const path = resolve(w, p);
    if (w.dirs.includes(path)) return { path, dir: true };
    const f = w.files[path];
    return f ? { path, f } : { path, missing: true };
  };

  switch (cmd) {
    case "help": say(HELP, "dim"); break;
    case "clear": return { out, clear: true };
    case "whoami": say(user); break;
    case "pwd": say(w.cwd); break;
    case "cd": {
      const p = resolve(w, rest[0] || "~");
      if (w.dirs.includes(p)) w.cwd = p; else { say(`cd: ${rest[0]}: No such file or directory`, "err"); slashHint(w, rest[0], say); }
      break;
    }
    case "id": {
      const name = rest[0] || user;
      const u = USERS[name];
      if (!u) { say(`id: '${name}': no such user`, "err"); break; }
      say(`uid=${name} groups=${u.groups.join(",")}`);
      break;
    }
    case "ls": {
      const target = rest.filter((a) => !a.startsWith("-"))[0];
      const t = fileArg(target);
      if (t.missing) { say(`ls: cannot access '${target}': No such file or directory`, "err"); slashHint(w, target, say); break; }
      const long = rest.some((a) => /^-[a-z]*l/.test(a));
      if (t.dir) {
        const kids = Object.keys(w.files).filter((p) => p.slice(0, p.lastIndexOf("/")) === t.path);
        const subdirs = w.dirs.filter((d) => d !== t.path && d.slice(0, d.lastIndexOf("/") || 1) === t.path);
        if (long) { say(`total ${kids.length + subdirs.length}`); subdirs.forEach((d) => say(`drwxr-xr-x 2 root    root    4096 Nov 27 09:14 ${d.split("/").pop()}`)); kids.forEach((p) => say(lsLine(p, w.files[p]))); }
        else say([...subdirs, ...kids].map((p) => p.split("/").pop()).join("  "));
      } else say(long ? lsLine(t.path, t.f).replace(/ \S+$/, " " + t.path) : t.path);
      break;
    }
    case "cat": {
      if (!rest[0]) { say("cat: missing file operand", "err"); break; }
      const t = fileArg(rest[0]);
      if (t.missing) { say(`cat: ${rest[0]}: No such file or directory`, "err"); slashHint(w, rest[0], say); break; }
      if (t.dir) { say(`cat: ${rest[0]}: Is a directory`, "err"); break; }
      if (can(t.f, user, 4)) { say(t.f.body); w.flags[`read:${user}:${t.path}`] = true; }
      else {
        say(`cat: ${rest[0]}: Permission denied`, "err");
        const cls = t.f.owner === user ? "owner" : USERS[user].groups.includes(t.f.group) ? "group" : "others";
        const trip = modeString(t.f.mode).slice(cls === "owner" ? 1 : cls === "group" ? 4 : 7).slice(0, 3);
        const who = cls === "owner" ? `${user} owns the file` : cls === "group" ? `${user} is not the owner but is in the group (${t.f.group})` : `${user} is not the owner (${t.f.owner}) and not in the group (${t.f.group})`;
        say(`why: ${who}, so Linux uses the ${cls} bits: ${trip}. No r means no read.`, "dim");
        w.flags[`denied:${user}:${t.path}`] = true;
      }
      break;
    }
    case "chmod": case "chgrp": case "chown": {
      if (rest.length < 2) { say(`${cmd}: missing operand`, "err"); break; }
      const t = fileArg(rest[1]);
      if (t.missing || t.dir) { say(`${cmd}: cannot access '${rest[1]}': ${t.dir ? "demo lab only changes files" : "No such file or directory"}`, "err"); if (t.missing) slashHint(w, rest[1], say); break; }
      if (user !== "root" && t.f.owner !== user) { say(`${cmd}: changing ${cmd === "chmod" ? "permissions" : "ownership"} of '${rest[1]}': Operation not permitted`, "err"); if (!sudo) say("hint: the file belongs to root. Try sudo.", "dim"); break; }
      if (cmd === "chmod") {
        const m = parseMode(rest[0], t.f.mode);
        if (m === null) { say(`chmod: invalid mode: '${rest[0]}'`, "err"); break; }
        t.f.mode = m;
      } else if (cmd === "chgrp") {
        if (!GROUPS.includes(rest[0])) { say(`chgrp: invalid group: '${rest[0]}'`, "err"); break; }
        t.f.group = rest[0];
      } else {
        const [o, g] = rest[0].split(":");
        if (o && !USERS[o]) { say(`chown: invalid user: '${rest[0]}'`, "err"); break; }
        if (g && !GROUPS.includes(g)) { say(`chown: invalid group: '${rest[0]}'`, "err"); break; }
        if (o) t.f.owner = o;
        if (g) t.f.group = g;
      }
      // A change means earlier checks no longer prove anything: the learner has to test again.
      for (const k of Object.keys(w.flags)) if (k.startsWith("read:") || k.startsWith("denied:")) delete w.flags[k];
      w.flags.changed = true;
      break;
    }
    default: say(`${cmd}: command not found (type help)`, "err");
  }
  return { out };
}

export function complete(w, line) {
  const cmds = ["help", "clear", "whoami", "pwd", "cd", "id", "ls", "cat", "sudo", "chmod", "chgrp", "chown"];
  const parts = line.split(" ");
  const last = parts[parts.length - 1];
  let pool;
  if (parts.length === 1) pool = cmds;
  else {
    const base = last.includes("/") ? last.slice(0, last.lastIndexOf("/") + 1) : "";
    const dir = resolve(w, base || ".");
    const names = [
      ...Object.keys(w.files).filter((p) => p.slice(0, p.lastIndexOf("/")) === dir).map((p) => p.split("/").pop()),
      ...w.dirs.filter((d) => d !== dir && d.slice(0, d.lastIndexOf("/") || 1) === dir).map((d) => d.split("/").pop() + "/"),
    ];
    pool = [...names.map((n) => base + n), ...(["-u"].concat(Object.keys(USERS), GROUPS))];
  }
  const hits = [...new Set(pool.filter((c) => c.startsWith(last)))];
  if (hits.length === 1) { parts[parts.length - 1] = hits[0] + (hits[0].endsWith("/") ? "" : " "); return { line: parts.join(" "), options: [] }; }
  return { line, options: hits };
}

export const fileState = (w, path) => w.files[path];
