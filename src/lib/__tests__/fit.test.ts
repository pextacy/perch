import type { FitJob, FitSeeker } from '../../types/domain';
import { computeFit, intersection, salaryScore, seniorityScore, skillOverlapScore } from '../fit';

const seeker: FitSeeker = {
  skills: ['react', 'typescript', 'node'],
  seniority: 'mid',
  work_pref: 'remote',
  desired_salary_min: 80000,
  desired_salary_max: 120000,
  salary_currency: 'TRY',
};

const job: FitJob = {
  skills: ['react', 'typescript', 'graphql', 'node'],
  seniority: 'mid',
  work_type: 'remote',
  salary_min: 90000,
  salary_max: 130000,
  salary_currency: 'TRY',
};

describe('intersection', () => {
  it('matches case-insensitively and counts only the job skills present', () => {
    expect(intersection(['React', 'TS'], ['react', 'node'])).toEqual(['react']);
  });
});

describe('skillOverlapScore', () => {
  it('is matched-skills over job-skill count', () => {
    expect(skillOverlapScore(seeker, job)).toBeCloseTo(3 / 4);
  });
  it('is 0 when the job lists no skills', () => {
    expect(skillOverlapScore(seeker, { ...job, skills: [] })).toBe(0);
  });
});

describe('seniorityScore', () => {
  it('exact = 1, adjacent = 0.5, otherwise 0', () => {
    expect(seniorityScore('mid', 'mid')).toBe(1);
    expect(seniorityScore('mid', 'senior')).toBe(0.5);
    expect(seniorityScore('junior', 'mid')).toBe(0.5);
    expect(seniorityScore('intern', 'lead')).toBe(0);
  });
});

describe('salaryScore', () => {
  it('overlapping ranges = 1', () => {
    expect(salaryScore(seeker, job)).toBe(1);
  });
  it('no seeker expectation = 1 (no constraint)', () => {
    expect(
      salaryScore({ ...seeker, desired_salary_min: null, desired_salary_max: null }, job),
    ).toBe(1);
  });
  it('job without a range = 0.5 (cannot assess)', () => {
    expect(salaryScore(seeker, { ...job, salary_min: null, salary_max: null })).toBe(0.5);
  });
  it('near miss within 15% = 0.5', () => {
    expect(
      salaryScore(
        { ...seeker, desired_salary_min: 100000, desired_salary_max: 110000 },
        { ...job, salary_min: 85000, salary_max: 95000 },
      ),
    ).toBe(0.5);
  });
  it('different currencies are not compared as raw numbers = 0.5', () => {
    expect(salaryScore(seeker, { ...job, salary_currency: 'USD' })).toBe(0.5);
  });
  it('open-ended seeker minimum ("100k+") matches a higher-paying job = 1', () => {
    expect(
      salaryScore(
        { ...seeker, desired_salary_min: 100000, desired_salary_max: null },
        { ...job, salary_min: 120000, salary_max: 150000 },
      ),
    ).toBe(1);
  });
  it('open-ended seeker maximum ("up to 80k") matches a lower-paying job = 1', () => {
    expect(
      salaryScore(
        { ...seeker, desired_salary_min: null, desired_salary_max: 80000 },
        { ...job, salary_min: 50000, salary_max: 70000 },
      ),
    ).toBe(1);
  });
  it('open-ended job minimum ("150k+") clears an overlapping seeker range = 1', () => {
    expect(
      salaryScore(
        { ...seeker, desired_salary_min: 140000, desired_salary_max: 180000 },
        { ...job, salary_min: 150000, salary_max: null },
      ),
    ).toBe(1);
  });
  it('far apart = 0', () => {
    expect(
      salaryScore(
        { ...seeker, desired_salary_min: 200000, desired_salary_max: 250000 },
        { ...job, salary_min: 40000, salary_max: 60000 },
      ),
    ).toBe(0);
  });
});

describe('computeFit', () => {
  it('combines the weighted parts into a 0–100 score', () => {
    // 0.45*0.75 + 0.20*1 + 0.20*1 + 0.15*1 = 0.8875 → 89
    expect(computeFit(seeker, job)).toBe(89);
  });

  it('drops with a work-type mismatch and weaker overlap', () => {
    const onsiteJob: FitJob = {
      skills: ['react', 'typescript'],
      seniority: 'senior',
      work_type: 'onsite',
      salary_min: 90000,
      salary_max: 130000,
      salary_currency: 'TRY',
    };
    // overlap 2/2=1 *0.45 + seniority adj 0.5*0.20 + work 0*0.20 + salary 1*0.15 = 0.70 → 70
    expect(computeFit(seeker, onsiteJob)).toBe(70);
  });

  it('is deterministic — same inputs, same output', () => {
    expect(computeFit(seeker, job)).toBe(computeFit(seeker, job));
  });
});
