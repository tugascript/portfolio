import opensourceData from "./opensource.json";
import {
  Database,
  OpenSourceProjectRole,
  OpenSourceProjectStatus,
  ProgrammingFramework,
  ProgrammingLanguage,
  type ContributionUrls,
  type CvDataDate,
  type OpenSourceProject,
  type OpenSourceProjectUrls,
} from "../types";

const statusValues = new Set<string>(Object.values(OpenSourceProjectStatus));
const roleValues = new Set<string>(Object.values(OpenSourceProjectRole));
const languageValues = new Set<string>(Object.values(ProgrammingLanguage));
const frameworkValues = new Set<string>(Object.values(ProgrammingFramework));
const databaseValues = new Set<string>(Object.values(Database));

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assertString(value: unknown, field: string): string {
  if (typeof value !== "string") {
    throw new Error(`Expected string for ${field}`);
  }
  return value;
}

function assertOptionalString(
  value: unknown,
  field: string,
): string | undefined {
  if (value === undefined) return undefined;
  return assertString(value, field);
}

function assertBoolean(value: unknown, field: string): boolean {
  if (typeof value !== "boolean") {
    throw new Error(`Expected boolean for ${field}`);
  }
  return value;
}

function assertStringArray(value: unknown, field: string): string[] {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new Error(`Expected string[] for ${field}`);
  }
  return value;
}

function assertEnum<T extends string>(
  value: unknown,
  allowed: ReadonlySet<string>,
  field: string,
): T {
  const str = assertString(value, field);
  if (!allowed.has(str)) {
    throw new Error(`Invalid enum value "${str}" for ${field}`);
  }
  return str as T;
}

function assertEnumArray<T extends string>(
  value: unknown,
  allowed: ReadonlySet<string>,
  field: string,
): T[] {
  const items = assertStringArray(value, field);
  return items.map((item, idx) =>
    assertEnum<T>(item, allowed, `${field}[${idx}]`),
  );
}

function parseDate(value: unknown, field: string): CvDataDate {
  if (!isRecord(value) || typeof value.year !== "number") {
    throw new Error(`Invalid date object for ${field}`);
  }
  if (value.month !== undefined && typeof value.month !== "number") {
    throw new Error(`Invalid month for ${field}`);
  }
  return {
    year: value.year,
    ...(value.month !== undefined ? { month: value.month } : {}),
  };
}

function parseContributionUrls(
  value: unknown,
  field: string,
): ContributionUrls[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) {
    throw new Error(`Expected array for ${field}`);
  }
  return value.map((item, idx) => {
    if (!isRecord(item)) {
      throw new Error(`Expected object for ${field}[${idx}]`);
    }
    const issueUrl = assertOptionalString(
      item.issueUrl,
      `${field}[${idx}].issueUrl`,
    );
    return {
      pullRequestUrl: assertString(
        item.pullRequestUrl,
        `${field}[${idx}].pullRequestUrl`,
      ),
      ...(issueUrl !== undefined ? { issueUrl } : {}),
    };
  });
}

function parseUrls(value: unknown, field: string): OpenSourceProjectUrls {
  if (!isRecord(value)) {
    throw new Error(`Expected object for ${field}`);
  }
  const repositoryUrl = assertOptionalString(
    value.repositoryUrl,
    `${field}.repositoryUrl`,
  );
  const packageUrl = assertOptionalString(
    value.packageUrl,
    `${field}.packageUrl`,
  );
  const documentationUrl = assertOptionalString(
    value.documentationUrl,
    `${field}.documentationUrl`,
  );
  const websiteUrl = assertOptionalString(
    value.websiteUrl,
    `${field}.websiteUrl`,
  );
  const internalSeriesBlogPath = assertOptionalString(
    value.internalSeriesBlogPath,
    `${field}.internalSeriesBlogPath`,
  );
  const devToSeriesUrl = assertOptionalString(
    value.devToSeriesUrl,
    `${field}.devToSeriesUrl`,
  );
  const hackathonUrl = assertOptionalString(
    value.hackathonUrl,
    `${field}.hackathonUrl`,
  );
  const contributionUrls = parseContributionUrls(
    value.contributionUrls,
    `${field}.contributionUrls`,
  );
  const issueUrl = assertOptionalString(value.issueUrl, `${field}.issueUrl`);

  return {
    ...(repositoryUrl !== undefined ? { repositoryUrl } : {}),
    ...(packageUrl !== undefined ? { packageUrl } : {}),
    ...(documentationUrl !== undefined ? { documentationUrl } : {}),
    ...(websiteUrl !== undefined ? { websiteUrl } : {}),
    ...(internalSeriesBlogPath !== undefined ? { internalSeriesBlogPath } : {}),
    ...(devToSeriesUrl !== undefined ? { devToSeriesUrl } : {}),
    ...(hackathonUrl !== undefined ? { hackathonUrl } : {}),
    ...(contributionUrls !== undefined ? { contributionUrls } : {}),
    ...(issueUrl !== undefined ? { issueUrl } : {}),
  };
}

function validateProject(raw: unknown, index: number): OpenSourceProject {
  const prefix = `opensource.json[${index}]`;
  if (!isRecord(raw)) {
    throw new Error(`Expected object at ${prefix}`);
  }

  const endDate =
    raw.endDate !== undefined
      ? parseDate(raw.endDate, `${prefix}.endDate`)
      : undefined;

  return {
    name: assertString(raw.name, `${prefix}.name`),
    summary: assertString(raw.summary, `${prefix}.summary`),
    highlighted: assertBoolean(raw.highlighted, `${prefix}.highlighted`),
    startDate: parseDate(raw.startDate, `${prefix}.startDate`),
    ...(endDate !== undefined ? { endDate } : {}),
    status: assertEnum<OpenSourceProjectStatus>(
      raw.status,
      statusValues,
      `${prefix}.status`,
    ),
    role: assertEnum<OpenSourceProjectRole>(
      raw.role,
      roleValues,
      `${prefix}.role`,
    ),
    primaryLanguage: assertEnum<ProgrammingLanguage>(
      raw.primaryLanguage,
      languageValues,
      `${prefix}.primaryLanguage`,
    ),
    languages: assertEnumArray<ProgrammingLanguage>(
      raw.languages,
      languageValues,
      `${prefix}.languages`,
    ),
    frameworks: assertEnumArray<ProgrammingFramework>(
      raw.frameworks,
      frameworkValues,
      `${prefix}.frameworks`,
    ),
    databases: assertEnumArray<Database>(
      raw.databases,
      databaseValues,
      `${prefix}.databases`,
    ),
    libraries: assertStringArray(raw.libraries, `${prefix}.libraries`),
    tools: assertStringArray(raw.tools, `${prefix}.tools`),
    urls: parseUrls(raw.urls, `${prefix}.urls`),
    tags: assertStringArray(raw.tags, `${prefix}.tags`),
  };
}

function loadValidatedProjects(data: unknown): OpenSourceProject[] {
  if (!Array.isArray(data)) {
    throw new Error("opensource.json must export an array of projects");
  }
  return data.map((entry, index) => validateProject(entry, index));
}

export const allProjects: readonly OpenSourceProject[] = loadValidatedProjects(
  opensourceData,
).toSorted((a, b) =>
  b.startDate.year === a.startDate.year
    ? (b.startDate.month ?? 0) - (a.startDate.month ?? 0)
    : b.startDate.year - a.startDate.year,
);

export const featuredProjects: readonly OpenSourceProject[] =
  allProjects.filter((project) => project.highlighted);

export const activeProjects: readonly OpenSourceProject[] = allProjects.filter(
  (project) =>
    project.status === OpenSourceProjectStatus.Ongoing ||
    project.status === OpenSourceProjectStatus.Maintenance,
);

export const projectLanguages: ReadonlySet<ProgrammingLanguage> = new Set(
  allProjects.flatMap((project) => project.languages),
);
