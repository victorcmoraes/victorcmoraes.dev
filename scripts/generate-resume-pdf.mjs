// Generates public/victor-moraes-cv-{en,pt}.pdf from the same sources the site renders:
//   src/data/cv-data.json        profile, headline, summary, sections to include
//   src/content/work/<locale>    experience
//   src/content/projects/<locale> entries with cvOrder (cvTitle, cvBullets)
//   src/content/skills/<locale>  skill groups, sorted by `order`
//   src/content/education/<locale>
//
// The PDFs are committed. Hosts without LaTeX (e.g. Cloudflare builds) keep the committed
// PDFs, but only if they were generated from the current sources: a hash of every input is
// stored in scripts/resume-inputs.sha256, and a mismatch fails the build. Regenerate locally
// with `npm run build:resume` (needs pdflatex or tectonic; TECTONIC=<path> also works).
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const contentDir = path.join(root, "src/content");
const cvDataPath = path.join(root, "src/data/cv-data.json");
const stampPath = path.join(root, "scripts/resume-inputs.sha256");
const outBaseDir = path.join(root, ".tmp/latex");

const variants = [
  {
    id: "en",
    templatePath: path.join(root, "src/lib/latex/resume.tex"),
    outputPdfPath: path.join(root, "public/victor-moraes-cv-en.pdf"),
    dateLocale: "en-US",
    presentLabel: "Present",
    pdfTitle: "Resume",
    sections: {
      skills: "Technical Skills",
      experience: "Experience",
      projects: "Selected Engineering Projects",
      education: "Education",
    },
  },
  {
    id: "pt",
    templatePath: path.join(root, "src/lib/latex/curriculo.tex"),
    outputPdfPath: path.join(root, "public/victor-moraes-cv-pt.pdf"),
    dateLocale: "pt-BR",
    presentLabel: "Atual",
    pdfTitle: "Currículo",
    sections: {
      skills: "Competências Técnicas",
      experience: "Experiência",
      projects: "Projetos de Engenharia",
      education: "Educação",
    },
  },
];

// ---------- reading sources ----------

function listMarkdown(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listMarkdown(full);
    return /\.mdx?$/.test(entry.name) ? [full] : [];
  });
}

function parseScalar(raw) {
  const value = raw.trim();
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    return value.slice(1, -1).replace(/\\"/g, '"');
  }
  if (value === "true") return true;
  if (value === "false") return false;
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  return value;
}

// Frontmatter here is flat: scalars and lists of scalars. Anything else is a mistake.
function parseFrontmatter(file) {
  const text = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  const match = text.match(/^---\n([\s\S]*?)\n---/);
  if (!match) throw new Error(`No frontmatter in ${file}`);
  const data = {};
  let listKey = null;
  for (const line of match[1].split("\n")) {
    if (!line.trim()) continue;
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item && listKey) {
      data[listKey].push(parseScalar(item[1]));
      continue;
    }
    const kv = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (!kv) throw new Error(`Unsupported frontmatter line in ${file}: ${line}`);
    if (kv[2] === "") {
      data[kv[1]] = [];
      listKey = kv[1];
    } else {
      data[kv[1]] = parseScalar(kv[2]);
      listKey = null;
    }
  }
  return data;
}

function readLocaleCollection(name, locale) {
  return listMarkdown(path.join(contentDir, name, locale)).map(parseFrontmatter);
}

function need(value, label) {
  if (typeof value !== "string" || value.trim() === "") throw new Error(`Missing ${label}`);
  return value;
}

function loadSources(variant) {
  const data = JSON.parse(readFileSync(cvDataPath, "utf8"));
  const profile = data.PROFILE ?? {};
  const cv = data.CV?.[variant.id] ?? {};
  const sections = { experience: true, projects: true, skills: true, education: true, ...(data.CV_SECTIONS ?? {}) };

  const byStartDesc = (a, b) => new Date(b.dateStart) - new Date(a.dateStart);
  const work = readLocaleCollection("work", variant.id).sort(byStartDesc);
  const education = readLocaleCollection("education", variant.id).sort(byStartDesc);
  const skills = readLocaleCollection("skills", variant.id).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

  const projects = listMarkdown(path.join(contentDir, "projects", variant.id))
    .map(parseFrontmatter)
    .filter((p) => !p.draft && typeof p.cvOrder === "number")
    .sort((a, b) => a.cvOrder - b.cvOrder)
    .map((p) => ({
      title: p.cvTitle || p.title,
      bullets: p.cvBullets || [],
      repoURL: p.repoURL,
    }));

  return {
    profile: {
      name: need(profile.NAME, "PROFILE.NAME"),
      email: need(profile.EMAIL, "PROFILE.EMAIL"),
      location: need(cv.LOCATION ?? profile.LOCATION, `CV.${variant.id}.LOCATION`),
      linkedin: profile.SOCIALS?.LINKEDIN ?? "",
      github: profile.SOCIALS?.GITHUB ?? "",
    },
    headline: need(cv.HEADLINE, `CV.${variant.id}.HEADLINE`),
    summary: need(cv.SUMMARY, `CV.${variant.id}.SUMMARY`),
    sections,
    work,
    education,
    skills,
    projects,
  };
}

// ---------- rendering ----------

function tex(value) {
  return String(value ?? "")
    .replace(/\\/g, "\\textbackslash{}")
    .replace(/&/g, "\\&")
    .replace(/%/g, "\\%")
    .replace(/\$/g, "\\$")
    .replace(/#/g, "\\#")
    .replace(/_/g, "\\_")
    .replace(/{/g, "\\{")
    .replace(/}/g, "\\}")
    .replace(/~/g, "\\textasciitilde{}")
    .replace(/\^/g, "\\textasciicircum{}")
    .replace(/→/g, "$\\rightarrow$");
}

function monthYear(value, variant) {
  if (!value || /^(current|present|atual)$/i.test(String(value))) return variant.presentLabel;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error(`Invalid date: ${value}`);
  const text = new Intl.DateTimeFormat(variant.dateLocale, { month: "short", year: "numeric", timeZone: "UTC" }).format(date);
  return text.replace(/\./g, "").replace(/ de /, " ").replace(/^./, (c) => c.toUpperCase());
}

const range = (start, end, variant) => `${monthYear(start, variant)} -- ${monthYear(end, variant)}`;
const bullets = (items) =>
  items.length ? `\\begin{itemize}\n${items.map((i) => `    \\item ${tex(i)}`).join("\n")}\n\\end{itemize}` : "";
const link = (url) => `\\href{${url}}{${tex(url.replace(/^https?:\/\//, ""))}}`;

function renderBody(src, variant) {
  const { profile } = src;
  const contact = [
    tex(profile.location),
    `\\href{mailto:${profile.email}}{${tex(profile.email)}}`,
    profile.linkedin && link(profile.linkedin),
    profile.github && link(profile.github),
  ].filter(Boolean).join(" |\n    ");

  const parts = [
    `\\small\n\n\\begin{center}\n    {\\LARGE \\textbf{${tex(profile.name)}}}\\\\\n    ${contact}\n\\end{center}`,
    `\\textbf{${tex(src.headline)}}`,
    tex(src.summary),
  ];

  if (src.sections.skills && src.skills.length) {
    parts.push(`\\section{${variant.sections.skills}}\n\\begin{itemize}\n${src.skills
      .map((s) => `    \\item \\textbf{${tex(s.category)}:} ${s.items.map(tex).join(", ")}.`)
      .join("\n")}\n\\end{itemize}`);
  }

  if (src.sections.experience && src.work.length) {
    parts.push(`\\section{${variant.sections.experience}}\n${src.work
      .map((w) => `\\textbf{${tex(w.company)} | ${tex(w.location)}}\\\\\n\\textit{${tex(w.role)} | ${range(w.dateStart, w.dateEnd, variant)}}\n${bullets(w.highlights ?? [])}`)
      .join("\n\n")}`);
  }

  if (src.sections.projects && src.projects.length) {
    parts.push(`\\section{${variant.sections.projects}}\n${src.projects
      .map((p) => `\\textbf{${tex(p.title)}}${p.repoURL ? ` -- ${link(p.repoURL)}` : ""}\n${bullets(p.bullets)}`)
      .join("\n\n")}`);
  }

  if (src.sections.education && src.education.length) {
    parts.push(`\\section{${variant.sections.education}}\n${src.education
      .map((e) => `\\textbf{${tex(e.institution)} | ${tex(e.location)}}\\\\\n\\textit{${tex(e.degree)} | ${range(e.dateStart, e.dateEnd, variant)}}\n${bullets(e.highlights ?? [])}`)
      .join("\n\n")}`);
  }

  return parts.join("\n\n");
}

function buildDocument(variant) {
  const src = loadSources(variant);
  const template = readFileSync(variant.templatePath, "utf8");
  const marker = "\\begin{document}";
  if (!template.includes(marker)) throw new Error(`${variant.templatePath} has no \\begin{document}`);
  const preamble = template
    .slice(0, template.indexOf(marker))
    .replace(/pdftitle=\{[^}]*\}/, `pdftitle={${tex(src.profile.name)} - ${variant.pdfTitle}}`)
    .replace(/pdfauthor=\{[^}]*\}/, `pdfauthor={${tex(src.profile.name)}}`);
  return `${preamble}${marker}\n${renderBody(src, variant)}\n\n\\end{document}\n`;
}

// ---------- staleness check ----------

function inputsHash() {
  // Hash relative, forward-slash paths in a fixed order so Windows and Linux builds agree.
  const files = [
    cvDataPath,
    fileURLToPathSafe(import.meta.url),
    ...variants.map((v) => v.templatePath),
    ...["work", "education", "skills", "projects"].flatMap((c) => listMarkdown(path.join(contentDir, c))),
  ]
    .map((file) => ({ file, rel: path.relative(root, file).split(path.sep).join("/") }))
    .sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));
  const hash = createHash("sha256");
  for (const { file, rel } of files) {
    hash.update(rel);
    hash.update(readFileSync(file, "utf8").replace(/\r\n/g, "\n"));
  }
  return hash.digest("hex");
}

function fileURLToPathSafe(url) {
  return decodeURIComponent(new URL(url).pathname).replace(/^\/([A-Za-z]:)/, "$1");
}

// ---------- compiling ----------

function findCompiler() {
  const candidates = [
    process.env.TECTONIC && { kind: "tectonic", bin: process.env.TECTONIC },
    { kind: "pdflatex", bin: "pdflatex" },
    { kind: "tectonic", bin: "tectonic" },
  ].filter(Boolean);
  return candidates.find((c) => spawnSync(c.bin, ["--version"], { stdio: "ignore" }).status === 0) ?? null;
}

function compile(compiler, outDir, texPath) {
  const args = compiler.kind === "pdflatex"
    ? ["-interaction=nonstopmode", "-halt-on-error", "-output-directory", outDir, texPath]
    : ["--outdir", outDir, texPath];
  const result = spawnSync(compiler.bin, args, { encoding: "utf8" });
  if (result.status !== 0) throw new Error(`${compiler.kind} failed:\n${result.stdout}\n${result.stderr}`);
}

function main() {
  const hash = inputsHash();
  const compiler = findCompiler();

  if (!compiler) {
    const stamp = existsSync(stampPath) ? readFileSync(stampPath, "utf8").trim() : "";
    const pdfsExist = variants.every((v) => existsSync(v.outputPdfPath));
    if (stamp === hash && pdfsExist) {
      console.log("[resume] No LaTeX compiler; committed PDFs match the current sources.");
      return;
    }
    const message = "[resume] Committed PDFs are out of date with the CV sources. Run `npm run build:resume` locally (needs pdflatex or tectonic) and commit the PDFs.";
    if (process.env.RESUME_ALLOW_STALE === "1") {
      console.warn(`${message} Continuing because RESUME_ALLOW_STALE=1.`);
      return;
    }
    throw new Error(message);
  }

  rmSync(outBaseDir, { recursive: true, force: true });
  for (const variant of variants) {
    const outDir = path.join(outBaseDir, variant.id);
    mkdirSync(outDir, { recursive: true });
    const texPath = path.join(outDir, "cv.tex");
    writeFileSync(texPath, buildDocument(variant), "utf8");
    compile(compiler, outDir, texPath);
    copyFileSync(path.join(outDir, "cv.pdf"), variant.outputPdfPath);
    console.log(`[resume] Generated ${path.relative(root, variant.outputPdfPath)} with ${compiler.kind}`);
  }
  writeFileSync(stampPath, `${hash}\n`, "utf8");
}

main();
